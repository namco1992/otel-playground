import { useState, useCallback } from 'react';
import { parseConfig } from '@/lib/configParser';
import { OtelConfig } from '@/lib/types';

export interface ValidationError {
  line: number;
  message: string;
}

export function useConfigValidation() {
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [config, setConfig] = useState<OtelConfig | null>(null);

  const validate = useCallback((yamlString: string) => {
    const result = parseConfig(yamlString);

    if (!result.success) {
      // Try to extract line number from YAML parse error
      const lineMatch = result.error?.match(/at line (\d+)/);
      const line = lineMatch ? parseInt(lineMatch[1], 10) : 1;

      setErrors([{ line, message: result.error ?? 'Parse error' }]);
      setConfig(null);
    } else {
      setErrors([]);
      setConfig(result.config ?? null);
    }
  }, []);

  return { validate, errors, config };
}
