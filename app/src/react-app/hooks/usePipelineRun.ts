import { useState, useCallback } from 'react';
import { api, ApiError } from '@/lib/api';
import { RunResponse, SignalType } from '@/lib/types';

interface PipelineRunState {
  isRunning: boolean;
  results: RunResponse['tapResults'] | null;
  error: string | null;
}

export function usePipelineRun(sessionId: string) {
  const [state, setState] = useState<PipelineRunState>({
    isRunning: false,
    results: null,
    error: null,
  });

  const run = useCallback(
    async (config: string, inputType: SignalType, inputData: unknown) => {
      setState({ isRunning: true, results: null, error: null });

      try {
        const response = await api.runPipeline({
          sessionId,
          config,
          input: { type: inputType, data: inputData },
        });

        if (response.success) {
          setState({
            isRunning: false,
            results: response.tapResults ?? null,
            error: null,
          });
        } else {
          setState({
            isRunning: false,
            results: null,
            error: response.error?.message ?? 'Unknown error',
          });
        }

        return response;
      } catch (e) {
        const message = e instanceof ApiError ? e.message : 'Network error';
        setState({
          isRunning: false,
          results: null,
          error: message,
        });
        throw e;
      }
    },
    [sessionId]
  );

  const reset = useCallback(() => {
    setState({ isRunning: false, results: null, error: null });
  }, []);

  return {
    run,
    reset,
    isRunning: state.isRunning,
    results: state.results,
    error: state.error,
  };
}
