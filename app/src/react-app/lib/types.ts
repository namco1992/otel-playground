export type {
  RunRequest,
  RunResponse,
  TapResult,
  SignalType,
} from '../../shared/types';

export interface OtelConfig {
  receivers?: Record<string, unknown>;
  processors?: Record<string, unknown>;
  exporters?: Record<string, unknown>;
  extensions?: Record<string, unknown>;
  service?: {
    pipelines?: Record<string, Pipeline>;
    extensions?: string[];
  };
}

export interface Pipeline {
  receivers?: string[];
  processors?: string[];
  exporters?: string[];
}

export interface ConfigResponse {
  id: string;
  config: string;
  createdAt: string;
}
