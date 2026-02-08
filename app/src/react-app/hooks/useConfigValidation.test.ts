import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useConfigValidation } from './useConfigValidation';

describe('useConfigValidation', () => {
  it('returns no errors for valid config', () => {
    const { result } = renderHook(() => useConfigValidation());

    act(() => {
      result.current.validate(`
receivers:
  otlp:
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
`);
    });

    expect(result.current.errors).toHaveLength(0);
    expect(result.current.config).toBeDefined();
  });

  it('returns parse error for invalid YAML', () => {
    const { result } = renderHook(() => useConfigValidation());

    act(() => {
      result.current.validate('invalid: yaml: :');
    });

    expect(result.current.errors.length).toBeGreaterThan(0);
  });
});
