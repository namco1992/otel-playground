import { useCallback, useEffect, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  NodeTypes,
  Node,
  useStore,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { OtelConfig } from '@/lib/types';
import { configToFlow } from '@/lib/configToFlow';
import {
  ReceiverNode,
  ProcessorNode,
  ExporterNode,
  PipelineGroupNode,
} from './nodes';

interface PipelineViewProps {
  config: OtelConfig | null;
  selectedNodeId?: string | null;
  onNodeSelect?: (nodeId: string | null) => void;
}

const nodeTypes: NodeTypes = {
  receiver: ReceiverNode,
  processor: ProcessorNode,
  exporter: ExporterNode,
  pipelineGroup: PipelineGroupNode,
};

function PipelineViewInner({
  config,
  selectedNodeId,
  onNodeSelect,
}: PipelineViewProps) {
  const { fitView } = useReactFlow();

  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => configToFlow(config ?? {}),
    [config]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const widthSelector = (state: { width: number }) => state.width;
  const heightSelector = (state: { height: number }) => state.height;
  const reactFlowWidth = useStore(widthSelector);
  const reactFlowHeight = useStore(heightSelector);

  useEffect(() => {
    fitView();
  }, [reactFlowWidth, reactFlowHeight, fitView]);

  // Update nodes/edges when config changes and re-fit view
  useEffect(() => {
    const { nodes: newNodes, edges: newEdges } = configToFlow(config ?? {});
    setNodes(newNodes);
    setEdges(newEdges);
    // Delay fitView to allow React Flow to process new nodes
    const timeoutId = setTimeout(() => {
      fitView();
    }, 50);
    return () => clearTimeout(timeoutId);
  }, [config, setNodes, setEdges, fitView]);

  // Zoom and focus on parent pipeline group when a node is selected
  useEffect(() => {
    if (selectedNodeId) {
      // Find the selected node and its parent
      const selectedNode = nodes.find((n) => n.id === selectedNodeId);
      const parentId = selectedNode?.parentId;

      // Focus on parent pipeline group if it exists, otherwise the selected node
      const focusNodeId = parentId || selectedNodeId;

      // Delay to ensure nodes are rendered
      const timeoutId = setTimeout(() => {
        fitView({
          nodes: [{ id: focusNodeId }],
        });
      }, 50);
      return () => clearTimeout(timeoutId);
    } else {
      // When deselected, fit all nodes
      const timeoutId = setTimeout(() => {
        fitView();
      }, 50);
      return () => clearTimeout(timeoutId);
    }
  }, [selectedNodeId, nodes, fitView]);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      // Only select child nodes, not pipeline groups
      if (node.type !== 'pipelineGroup') {
        onNodeSelect?.(node.id);
      }
    },
    [onNodeSelect]
  );

  const handlePaneClick = useCallback(() => {
    onNodeSelect?.(null);
  }, [onNodeSelect]);

  if (!config || !config.service?.pipelines) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        <p>No valid pipeline configuration</p>
      </div>
    );
  }

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={handleNodeClick}
      onPaneClick={handlePaneClick}
      nodeTypes={nodeTypes}
      fitView
      proOptions={{ hideAttribution: true }}
    >
      <Background />
      <Controls />
    </ReactFlow>
  );
}

// Wrap with ReactFlowProvider to enable useReactFlow hook
export function PipelineView(props: PipelineViewProps) {
  return (
    <ReactFlowProvider>
      <PipelineViewInner {...props} />
    </ReactFlowProvider>
  );
}
