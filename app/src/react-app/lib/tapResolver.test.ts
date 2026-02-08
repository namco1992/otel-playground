import { describe, it, expect } from 'vitest';
import {
  parseNodeId,
  getInputOutputTapKeys,
  buildTapKey,
  NodeInfo,
} from './tapResolver';
import { OtelConfig } from './types';

describe('parseNodeId', () => {
  it('parses receiver node id', () => {
    const result = parseNodeId('traces-receiver-otlp');
    expect(result).toEqual({
      pipelineName: 'traces',
      nodeType: 'receiver',
      componentName: 'otlp',
    });
  });

  it('parses processor node id', () => {
    const result = parseNodeId('logs-processor-batch');
    expect(result).toEqual({
      pipelineName: 'logs',
      nodeType: 'processor',
      componentName: 'batch',
    });
  });

  it('parses exporter node id', () => {
    const result = parseNodeId('metrics-exporter-debug');
    expect(result).toEqual({
      pipelineName: 'metrics',
      nodeType: 'exporter',
      componentName: 'debug',
    });
  });

  it('handles pipeline names with slashes', () => {
    const result = parseNodeId('traces/custom-processor-filter');
    expect(result).toEqual({
      pipelineName: 'traces/custom',
      nodeType: 'processor',
      componentName: 'filter',
    });
  });

  it('handles component names with slashes', () => {
    const result = parseNodeId('logs-processor-attributes/example');
    expect(result).toEqual({
      pipelineName: 'logs',
      nodeType: 'processor',
      componentName: 'attributes/example',
    });
  });

  it('returns null for invalid node id', () => {
    const result = parseNodeId('invalid');
    expect(result).toBeNull();
  });

  it('returns null for pipeline group node', () => {
    const result = parseNodeId('traces');
    expect(result).toBeNull();
  });
});

describe('buildTapKey', () => {
  it('builds tap key for receiver', () => {
    const result = buildTapKey('traces', 'receiver', 'otlp');
    expect(result).toBe('traces-receiver-otlp');
  });

  it('builds tap key for processor', () => {
    const result = buildTapKey('logs', 'processor', 'batch');
    expect(result).toBe('logs-processor-batch');
  });

  it('handles component names with slashes', () => {
    const result = buildTapKey('logs', 'processor', 'attributes/example');
    expect(result).toBe('logs-processor-attributes/example');
  });
});

describe('getInputOutputTapKeys', () => {
  const config: OtelConfig = {
    receivers: { otlp: {} },
    processors: { batch: {}, filter: {} },
    exporters: { debug: {} },
    service: {
      pipelines: {
        traces: {
          receivers: ['otlp'],
          processors: ['batch', 'filter'],
          exporters: ['debug'],
        },
      },
    },
  };

  it('returns output only for receiver', () => {
    const nodeInfo: NodeInfo = {
      pipelineName: 'traces',
      nodeType: 'receiver',
      componentName: 'otlp',
    };
    const result = getInputOutputTapKeys(config, nodeInfo);
    expect(result).toEqual({
      inputKey: null,
      outputKey: 'traces-receiver-otlp',
    });
  });

  it('returns input and output for first processor', () => {
    const nodeInfo: NodeInfo = {
      pipelineName: 'traces',
      nodeType: 'processor',
      componentName: 'batch',
    };
    const result = getInputOutputTapKeys(config, nodeInfo);
    expect(result).toEqual({
      inputKey: 'traces-receiver-otlp',
      outputKey: 'traces-processor-batch',
    });
  });

  it('returns input and output for second processor', () => {
    const nodeInfo: NodeInfo = {
      pipelineName: 'traces',
      nodeType: 'processor',
      componentName: 'filter',
    };
    const result = getInputOutputTapKeys(config, nodeInfo);
    expect(result).toEqual({
      inputKey: 'traces-processor-batch',
      outputKey: 'traces-processor-filter',
    });
  });

  it('returns input only for exporter (last processor output)', () => {
    const nodeInfo: NodeInfo = {
      pipelineName: 'traces',
      nodeType: 'exporter',
      componentName: 'debug',
    };
    const result = getInputOutputTapKeys(config, nodeInfo);
    expect(result).toEqual({
      inputKey: 'traces-processor-filter',
      outputKey: null,
    });
  });

  it('returns receiver output for exporter when no processors', () => {
    const configNoProcessors: OtelConfig = {
      receivers: { otlp: {} },
      exporters: { debug: {} },
      service: {
        pipelines: {
          traces: {
            receivers: ['otlp'],
            exporters: ['debug'],
          },
        },
      },
    };
    const nodeInfo: NodeInfo = {
      pipelineName: 'traces',
      nodeType: 'exporter',
      componentName: 'debug',
    };
    const result = getInputOutputTapKeys(configNoProcessors, nodeInfo);
    expect(result).toEqual({
      inputKey: 'traces-receiver-otlp',
      outputKey: null,
    });
  });

  it('returns null for both when pipeline not found', () => {
    const nodeInfo: NodeInfo = {
      pipelineName: 'nonexistent',
      nodeType: 'receiver',
      componentName: 'otlp',
    };
    const result = getInputOutputTapKeys(config, nodeInfo);
    expect(result).toEqual({
      inputKey: null,
      outputKey: null,
    });
  });

  it('returns null for both when processor not in pipeline', () => {
    const nodeInfo: NodeInfo = {
      pipelineName: 'traces',
      nodeType: 'processor',
      componentName: 'nonexistent',
    };
    const result = getInputOutputTapKeys(config, nodeInfo);
    expect(result).toEqual({
      inputKey: null,
      outputKey: null,
    });
  });
});
