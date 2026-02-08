import { describe, it, expect } from 'vitest';
import { parseConfig } from './configParser';

describe('parseConfig', () => {
  it('parses valid YAML config', () => {
    const yaml = `
receivers:
  otlp:
    protocols:
      http:
processors:
  batch:
exporters:
  debug:
service:
  pipelines:
    logs:
      receivers: [otlp]
      processors: [batch]
      exporters: [debug]
`;
    const result = parseConfig(yaml);
    expect(result.success).toBe(true);
    expect(result.config?.receivers).toHaveProperty('otlp');
    expect(result.config?.processors).toHaveProperty('batch');
    expect(result.config?.service?.pipelines?.logs?.receivers).toContain(
      'otlp'
    );
  });

  it('returns error for invalid YAML', () => {
    const yaml = `
receivers:
  otlp
    invalid: indentation
`;
    const result = parseConfig(yaml);
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('handles empty config', () => {
    const result = parseConfig('');
    expect(result.success).toBe(true);
    expect(result.config).toEqual({});
  });
});
