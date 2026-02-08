import { Node, Edge } from '@xyflow/react';
import { OtelConfig, SignalType } from './types';

type NodeType = 'receiver' | 'processor' | 'exporter';

export function getSignalType(pipelineName: string): SignalType {
  if (/^traces(\/.*)?$/i.test(pipelineName)) return 'traces';
  if (/^metrics(\/.*)?$/i.test(pipelineName)) return 'metrics';
  if (/^logs(\/.*)?$/i.test(pipelineName)) return 'logs';
  return 'unknown';
}

const NODE_WIDTH = 120;
const NODE_HEIGHT = 60;
const NODE_GAP = 50;
const PADDING = 25;
const PIPELINE_GAP = 40;

export function configToFlow(config: OtelConfig): {
  nodes: Node[];
  edges: Edge[];
} {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  if (!config.service?.pipelines) {
    return { nodes, edges };
  }

  let yOffset = 0;

  for (const [pipelineName, pipeline] of Object.entries(
    config.service.pipelines
  )) {
    const signalType = getSignalType(pipelineName);
    const receivers = pipeline.receivers ?? [];
    const processors = pipeline.processors ?? [];
    const exporters = pipeline.exporters ?? [];

    const maxVerticalNodes = Math.max(receivers.length, exporters.length, 1);
    const processorCount = processors.length || 0;

    const hasReceivers = receivers.length > 0;
    const hasExporters = exporters.length > 0;
    const groupWidth =
      PADDING * 2 +
      (hasReceivers ? NODE_WIDTH + NODE_GAP : 0) +
      processorCount * (NODE_WIDTH + NODE_GAP) +
      (hasExporters ? NODE_WIDTH : 0);

    const groupHeight =
      PADDING * 2 +
      maxVerticalNodes * NODE_HEIGHT +
      (maxVerticalNodes - 1) * 20;

    nodes.push({
      id: pipelineName,
      type: 'pipelineGroup',
      position: { x: 0, y: yOffset },
      data: {
        label: pipelineName.charAt(0).toUpperCase() + pipelineName.slice(1),
        pipelineName,
        signalType,
        width: groupWidth,
        height: groupHeight,
      },
      draggable: false,
    });

    let xOffset = PADDING;

    receivers.forEach((name, index) => {
      const yPos = PADDING + index * (NODE_HEIGHT + 20);
      nodes.push({
        id: `${pipelineName}-receiver-${name}`,
        type: 'receiver',
        position: { x: xOffset, y: yPos },
        parentId: pipelineName,
        extent: 'parent',
        data: {
          label: name,
          nodeType: 'receiver' as NodeType,
          componentName: name,
          pipelineName,
        },
        draggable: false,
      });
    });
    if (hasReceivers) xOffset += NODE_WIDTH + NODE_GAP;

    const processorY =
      PADDING + ((maxVerticalNodes - 1) * (NODE_HEIGHT + 20)) / 2;
    processors.forEach((name, index) => {
      nodes.push({
        id: `${pipelineName}-processor-${name}`,
        type: 'processor',
        position: {
          x: xOffset + index * (NODE_WIDTH + NODE_GAP),
          y: processorY,
        },
        parentId: pipelineName,
        extent: 'parent',
        data: {
          label: name,
          nodeType: 'processor' as NodeType,
          componentName: name,
          pipelineName,
        },
        draggable: false,
      });
    });
    if (processorCount > 0) xOffset += processorCount * (NODE_WIDTH + NODE_GAP);

    exporters.forEach((name, index) => {
      const yPos = PADDING + index * (NODE_HEIGHT + 20);
      nodes.push({
        id: `${pipelineName}-exporter-${name}`,
        type: 'exporter',
        position: { x: xOffset, y: yPos },
        parentId: pipelineName,
        extent: 'parent',
        data: {
          label: name,
          nodeType: 'exporter' as NodeType,
          componentName: name,
          pipelineName,
        },
        draggable: false,
      });
    });

    const firstProcessor = processors[0]
      ? `${pipelineName}-processor-${processors[0]}`
      : null;
    const lastProcessor = processors[processors.length - 1]
      ? `${pipelineName}-processor-${processors[processors.length - 1]}`
      : null;

    receivers.forEach((receiver) => {
      const sourceId = `${pipelineName}-receiver-${receiver}`;
      if (firstProcessor) {
        edges.push({
          id: `${sourceId}-${firstProcessor}`,
          source: sourceId,
          target: firstProcessor,
          animated: true,
        });
      } else {
        exporters.forEach((exporter) => {
          const targetId = `${pipelineName}-exporter-${exporter}`;
          edges.push({
            id: `${sourceId}-${targetId}`,
            source: sourceId,
            target: targetId,
            animated: true,
          });
        });
      }
    });

    for (let i = 0; i < processors.length - 1; i++) {
      const sourceId = `${pipelineName}-processor-${processors[i]}`;
      const targetId = `${pipelineName}-processor-${processors[i + 1]}`;
      edges.push({
        id: `${sourceId}-${targetId}`,
        source: sourceId,
        target: targetId,
        animated: true,
      });
    }

    if (lastProcessor) {
      exporters.forEach((exporter) => {
        const targetId = `${pipelineName}-exporter-${exporter}`;
        edges.push({
          id: `${lastProcessor}-${targetId}`,
          source: lastProcessor,
          target: targetId,
          animated: true,
        });
      });
    }

    yOffset += groupHeight + PIPELINE_GAP;
  }

  return { nodes, edges };
}
