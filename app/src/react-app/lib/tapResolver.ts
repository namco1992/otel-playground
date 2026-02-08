import { OtelConfig } from './types';

export interface NodeInfo {
  pipelineName: string;
  nodeType: 'receiver' | 'processor' | 'exporter';
  componentName: string;
}

export interface TapKeys {
  inputKey: string | null;
  outputKey: string | null;
}

/**
 * Parse a node ID into its components.
 * Node ID format: {pipelineName}-{nodeType}-{componentName}
 * Example: "traces-receiver-otlp" or "traces/custom-processor-batch"
 * 
 * Note: Component names may contain slashes (e.g., "attributes/example")
 */
export function parseNodeId(nodeId: string): NodeInfo | null {
  // Match pattern: {anything}-{receiver|processor|exporter}-{componentName}
  const match = nodeId.match(/^(.+)-(receiver|processor|exporter)-(.+)$/);
  if (!match) {
    return null;
  }

  const [, pipelineName, nodeType, componentName] = match;
  return {
    pipelineName,
    nodeType: nodeType as NodeInfo['nodeType'],
    componentName,
  };
}

/**
 * Build a tap key from components.
 * Tap key format: {pipelineName}-{nodeType}-{componentName}
 */
export function buildTapKey(
  pipelineName: string,
  nodeType: 'receiver' | 'processor',
  componentName: string
): string {
  return `${pipelineName}-${nodeType}-${componentName}`;
}

/**
 * Get the input and output tap keys for a given node.
 * 
 * Tap placement:
 * - after_receiver_{name} → receiver's output
 * - after_processor_{name} → processor's output
 * 
 * Input/Output mapping:
 * - Receiver: output only (input is raw user data)
 * - Processor: input = previous component's output, output = this processor's output
 * - Exporter: input only (output goes to nop)
 */
export function getInputOutputTapKeys(
  config: OtelConfig,
  nodeInfo: NodeInfo
): TapKeys {
  const { pipelineName, nodeType, componentName } = nodeInfo;

  // Find the pipeline
  const pipeline = config.service?.pipelines?.[pipelineName];
  if (!pipeline) {
    return { inputKey: null, outputKey: null };
  }

  const receivers = pipeline.receivers ?? [];
  const processors = pipeline.processors ?? [];

  switch (nodeType) {
    case 'receiver': {
      // Receivers only have output
      return {
        inputKey: null,
        outputKey: buildTapKey(pipelineName, 'receiver', componentName),
      };
    }

    case 'processor': {
      // Find processor index
      const processorIndex = processors.indexOf(componentName);
      if (processorIndex === -1) {
        return { inputKey: null, outputKey: null };
      }

      let inputKey: string | null = null;
      if (processorIndex === 0) {
        // First processor: input is from first receiver
        if (receivers.length > 0) {
          inputKey = buildTapKey(pipelineName, 'receiver', receivers[0]);
        }
      } else {
        // Later processor: input is from previous processor
        inputKey = buildTapKey(pipelineName, 'processor', processors[processorIndex - 1]);
      }

      return {
        inputKey,
        outputKey: buildTapKey(pipelineName, 'processor', componentName),
      };
    }

    case 'exporter': {
      // Exporters only have input
      let inputKey: string | null = null;
      if (processors.length > 0) {
        // Input from last processor
        inputKey = buildTapKey(pipelineName, 'processor', processors[processors.length - 1]);
      } else if (receivers.length > 0) {
        // No processors: input directly from first receiver
        inputKey = buildTapKey(pipelineName, 'receiver', receivers[0]);
      }

      return {
        inputKey,
        outputKey: null,
      };
    }

    default:
      return { inputKey: null, outputKey: null };
  }
}
