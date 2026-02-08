import yaml from 'js-yaml';
import { OtelConfig } from './types';

export interface ParseResult {
  success: boolean;
  config?: OtelConfig;
  error?: string;
}

export function parseConfig(yamlString: string): ParseResult {
  if (!yamlString.trim()) {
    return { success: true, config: {} };
  }

  try {
    const config = yaml.load(yamlString) as OtelConfig;
    return { success: true, config: config ?? {} };
  } catch (e) {
    const error = e instanceof Error ? e.message : 'Unknown parse error';
    return { success: false, error };
  }
}


