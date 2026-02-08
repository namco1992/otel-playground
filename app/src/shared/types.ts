// API contract types shared between frontend and worker

export type SignalType = 'traces' | 'logs' | 'metrics' | 'unknown';

export interface RunRequest {
  sessionId: string;
  config: string;
  input: {
    type: SignalType;
    data: unknown;
  };
}

export interface TapResult {
  type: SignalType;
  data: unknown[];
}

export interface RunResponse {
  success: boolean;
  tapResults?: Record<string, TapResult>;
  error?: {
    code: string;
    message: string;
    details?: string;
  };
}
