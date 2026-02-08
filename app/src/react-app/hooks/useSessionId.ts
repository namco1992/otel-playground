// useSessionId.ts
import { useMemo } from 'react';

const SESSION_KEY = 'otel-playground-session';

export function useSessionId(): string {
  return useMemo(() => {
    let sessionId = sessionStorage.getItem(SESSION_KEY);
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, sessionId);
    }
    return sessionId;
  }, []);
}
