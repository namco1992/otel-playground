import { useMemo } from 'react';
import { diffJson, Change } from 'diff';
import { TapResult, OtelConfig } from '@/lib/types';
import { parseNodeId, getInputOutputTapKeys } from '@/lib/tapResolver';

interface DetailPanelProps {
  selectedNode: string | null;
  tapResults: Record<string, TapResult> | null;
  config: OtelConfig | null;
  error: string | null;
}

/**
 * Render JSON with diff highlighting.
 * - Added lines get green background
 * - Removed lines get red background
 * - Unchanged lines are normal
 */
function DiffView({
  changes,
  showAdded,
  showRemoved,
}: {
  changes: Change[];
  showAdded: boolean;
  showRemoved: boolean;
}) {
  return (
    <pre className="text-xs font-mono whitespace-pre-wrap break-words">
      {changes.map((change, index) => {
        // Skip parts we don't want to show
        if (change.added && !showAdded) return null;
        if (change.removed && !showRemoved) return null;

        let className = '';
        if (change.added) {
          className = 'diff-added';
        } else if (change.removed) {
          className = 'diff-removed';
        }

        return (
          <span key={index} className={className}>
            {change.value}
          </span>
        );
      })}
    </pre>
  );
}

export function DetailPanel({
  selectedNode,
  tapResults,
  config,
  error,
}: DetailPanelProps) {
  const { nodeInfo, inputData, outputData, changes } = useMemo(() => {
    if (!selectedNode || !config) {
      return { nodeInfo: null, inputData: null, outputData: null, changes: null };
    }

    const nodeInfo = parseNodeId(selectedNode);
    if (!nodeInfo) {
      return { nodeInfo: null, inputData: null, outputData: null, changes: null };
    }

    const tapKeys = getInputOutputTapKeys(config, nodeInfo);

    const inputData = (tapKeys.inputKey && tapResults?.[tapKeys.inputKey]?.data?.[0]) || null;
    const outputData = (tapKeys.outputKey && tapResults?.[tapKeys.outputKey]?.data?.[0]) || null;

    // Compute diff if we have both input and output
    let changes: Change[] | null = null;
    if (inputData && outputData) {
      changes = diffJson(inputData, outputData);
    }

    return { nodeInfo, inputData, outputData, changes };
  }, [selectedNode, config, tapResults]);

  // Error state
  if (error) {
    return (
      <div className="h-full flex flex-col p-4">
        <h3 className="font-semibold text-destructive mb-2">Error</h3>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  // No node selected
  if (!selectedNode || !nodeInfo) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground p-4">
        <p className="text-sm">Select a node to view data</p>
      </div>
    );
  }

  // No results yet
  if (!tapResults) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground p-4">
        <p className="text-sm">Run the pipeline to see results</p>
      </div>
    );
  }

  const hasInput = inputData !== null;
  const hasOutput = outputData !== null;
  const hasBoth = hasInput && hasOutput;
  const hasNeither = !hasInput && !hasOutput;

  // No data for this node
  if (hasNeither) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground p-4">
        <p className="text-sm">No data captured for {nodeInfo.componentName}</p>
      </div>
    );
  }

  // Render header with node info
  const nodeTypeLabel = nodeInfo.nodeType.charAt(0).toUpperCase() + nodeInfo.nodeType.slice(1);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="shrink-0 px-3 py-2 border-b bg-muted/30">
        <span className="font-medium">{nodeInfo.componentName}</span>
        <span className="text-muted-foreground text-sm ml-2">({nodeTypeLabel})</span>
      </div>

      {/* Content */}
      <div className={`flex-1 flex min-h-0 ${hasBoth ? 'divide-x' : ''}`}>
        {/* Input Panel - shows removed (red) and unchanged */}
        {hasInput && (
          <div className={`diff-panel ${hasBoth ? 'w-1/2' : 'w-full'}`}>
            <div className="diff-panel-header">Input</div>
            <div className="diff-content overflow-auto">
              {hasBoth && changes ? (
                <DiffView changes={changes} showAdded={false} showRemoved={true} />
              ) : (
                <pre className="text-xs font-mono whitespace-pre-wrap break-words">
                  {JSON.stringify(inputData, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}

        {/* Output Panel - shows added (green) and unchanged */}
        {hasOutput && (
          <div className={`diff-panel ${hasBoth ? 'w-1/2' : 'w-full'}`}>
            <div className="diff-panel-header">Output</div>
            <div className="diff-content overflow-auto">
              {hasBoth && changes ? (
                <DiffView changes={changes} showAdded={true} showRemoved={false} />
              ) : (
                <pre className="text-xs font-mono whitespace-pre-wrap break-words">
                  {JSON.stringify(outputData, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
