import { describe, it, expect } from 'vitest';
import { configToFlow, getSignalType } from './configToFlow';
import { OtelConfig } from './types';

describe('getSignalType', () => {
  it('detects traces signal type', () => {
    expect(getSignalType('traces')).toBe('traces');
    expect(getSignalType('traces/custom')).toBe('traces');
    expect(getSignalType('Traces')).toBe('traces');
  });

  it('detects metrics signal type', () => {
    expect(getSignalType('metrics')).toBe('metrics');
    expect(getSignalType('metrics/prometheus')).toBe('metrics');
  });

  it('detects logs signal type', () => {
    expect(getSignalType('logs')).toBe('logs');
    expect(getSignalType('logs/application')).toBe('logs');
  });

  it('returns unknown for unrecognized types', () => {
    expect(getSignalType('custom')).toBe('unknown');
    expect(getSignalType('spans')).toBe('unknown');
  });
});

describe('configToFlow', () => {
  it('creates parent node for each pipeline', () => {
    const config: OtelConfig = {
      receivers: { otlp: {} },
      processors: { batch: {} },
      exporters: { debug: {} },
      service: {
        pipelines: {
          logs: {
            receivers: ['otlp'],
            processors: ['batch'],
            exporters: ['debug'],
          },
        },
      },
    };

    const { nodes } = configToFlow(config);

    // Find parent node
    const parentNode = nodes.find((n) => n.id === 'logs');
    expect(parentNode).toBeDefined();
    expect(parentNode?.type).toBe('pipelineGroup');
    expect(parentNode?.data.signalType).toBe('logs');
  });

  it('creates child nodes with parentId', () => {
    const config: OtelConfig = {
      receivers: { otlp: {} },
      processors: { batch: {} },
      exporters: { debug: {} },
      service: {
        pipelines: {
          logs: {
            receivers: ['otlp'],
            processors: ['batch'],
            exporters: ['debug'],
          },
        },
      },
    };

    const { nodes } = configToFlow(config);

    // Find child nodes
    const receiverNode = nodes.find((n) => n.id === 'logs-receiver-otlp');
    const processorNode = nodes.find((n) => n.id === 'logs-processor-batch');
    const exporterNode = nodes.find((n) => n.id === 'logs-exporter-debug');

    expect(receiverNode).toBeDefined();
    expect(receiverNode?.parentId).toBe('logs');
    expect(processorNode?.parentId).toBe('logs');
    expect(exporterNode?.parentId).toBe('logs');
  });

  it('creates separate nodes for same component in different pipelines', () => {
    const config: OtelConfig = {
      receivers: { otlp: {} },
      processors: { batch: {} },
      exporters: { debug: {} },
      service: {
        pipelines: {
          traces: {
            receivers: ['otlp'],
            processors: ['batch'],
            exporters: ['debug'],
          },
          logs: {
            receivers: ['otlp'],
            processors: ['batch'],
            exporters: ['debug'],
          },
        },
      },
    };

    const { nodes } = configToFlow(config);

    // Should have 2 parent nodes + 3 child nodes each = 8 total
    expect(nodes).toHaveLength(8);

    // Each pipeline should have its own receiver node
    expect(nodes.find((n) => n.id === 'traces-receiver-otlp')).toBeDefined();
    expect(nodes.find((n) => n.id === 'logs-receiver-otlp')).toBeDefined();
  });

  it('creates edges within pipeline boundaries', () => {
    const config: OtelConfig = {
      receivers: { otlp: {} },
      processors: { batch: {} },
      exporters: { debug: {} },
      service: {
        pipelines: {
          logs: {
            receivers: ['otlp'],
            processors: ['batch'],
            exporters: ['debug'],
          },
        },
      },
    };

    const { edges } = configToFlow(config);

    expect(edges).toHaveLength(2);
    expect(
      edges.find(
        (e) =>
          e.source === 'logs-receiver-otlp' &&
          e.target === 'logs-processor-batch'
      )
    ).toBeDefined();
    expect(
      edges.find(
        (e) =>
          e.source === 'logs-processor-batch' &&
          e.target === 'logs-exporter-debug'
      )
    ).toBeDefined();
  });

  it('handles pipeline with no processors', () => {
    const config: OtelConfig = {
      receivers: { otlp: {} },
      exporters: { debug: {} },
      service: {
        pipelines: {
          logs: {
            receivers: ['otlp'],
            exporters: ['debug'],
          },
        },
      },
    };

    const { nodes, edges } = configToFlow(config);

    // 1 parent + 2 children = 3 nodes
    expect(nodes).toHaveLength(3);

    // Direct edge from receiver to exporter
    expect(edges).toHaveLength(1);
    expect(edges[0].source).toBe('logs-receiver-otlp');
    expect(edges[0].target).toBe('logs-exporter-debug');
  });

  it('handles multiple processors in chain', () => {
    const config: OtelConfig = {
      receivers: { otlp: {} },
      processors: { batch: {}, transform: {}, filter: {} },
      exporters: { debug: {} },
      service: {
        pipelines: {
          logs: {
            receivers: ['otlp'],
            processors: ['batch', 'transform', 'filter'],
            exporters: ['debug'],
          },
        },
      },
    };

    const { nodes, edges } = configToFlow(config);

    // 1 parent + 5 children = 6 nodes
    expect(nodes).toHaveLength(6);

    // 4 edges: receiver->batch, batch->transform, transform->filter, filter->exporter
    expect(edges).toHaveLength(4);
  });

  it('returns empty arrays for empty config', () => {
    const { nodes, edges } = configToFlow({});
    expect(nodes).toHaveLength(0);
    expect(edges).toHaveLength(0);
  });

  it('handles multiple receivers and exporters', () => {
    const config: OtelConfig = {
      receivers: { otlp: {}, filelog: {} },
      processors: { batch: {} },
      exporters: { debug: {}, otlp: {} },
      service: {
        pipelines: {
          logs: {
            receivers: ['otlp', 'filelog'],
            processors: ['batch'],
            exporters: ['debug', 'otlp'],
          },
        },
      },
    };

    const { nodes, edges } = configToFlow(config);

    // 1 parent + 2 receivers + 1 processor + 2 exporters = 6 nodes
    expect(nodes).toHaveLength(6);

    // 2 receivers -> batch (2 edges)
    // batch -> 2 exporters (2 edges)
    expect(edges).toHaveLength(4);
  });
});
