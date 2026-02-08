export type {
  RunRequest,
  RunResponse,
  TapResult,
  SignalType,
} from '../shared/types';

export interface ConfigRecord {
  id: string;
  config: string;
  createdAt: string;
}
