import { RunRequest, RunResponse, ConfigResponse } from './types';

const API_BASE = '/api';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: 'Unknown error' }));
    throw new ApiError(
      response.status,
      error.message ?? error.error ?? 'Request failed'
    );
  }
  return response.json();
}

export const api = {
  // Config operations
  async getConfig(id: string): Promise<ConfigResponse> {
    const response = await fetch(`${API_BASE}/config/${id}`);
    return handleResponse<ConfigResponse>(response);
  },

  async saveConfig(config: string): Promise<{ id: string }> {
    const response = await fetch(`${API_BASE}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config }),
    });
    return handleResponse<{ id: string }>(response);
  },

  async updateConfig(id: string, config: string): Promise<{ id: string }> {
    const response = await fetch(`${API_BASE}/config/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config }),
    });
    return handleResponse<{ id: string }>(response);
  },

  // Run operations
  async runPipeline(request: RunRequest): Promise<RunResponse> {
    const response = await fetch(`${API_BASE}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    return handleResponse<RunResponse>(response);
  },
};

export { ApiError };
