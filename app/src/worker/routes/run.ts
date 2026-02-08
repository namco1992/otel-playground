import { Hono } from 'hono';
import { getContainer } from '@cloudflare/containers';
import { RunRequest, RunResponse } from '../types';

const run = new Hono<{ Bindings: Env }>();

run.post('/', async (c) => {
  const body = await c.req.json<RunRequest>();

  if (!body.sessionId) {
    return c.json<RunResponse>(
      {
        success: false,
        error: {
          code: 'INVALID_REQUEST',
          message: 'Session ID is required',
        },
      },
      400
    );
  }

  if (!body.config) {
    return c.json<RunResponse>(
      {
        success: false,
        error: {
          code: 'INVALID_REQUEST',
          message: 'Config is required',
        },
      },
      400
    );
  }

  if (!body.input?.type || !body.input?.data) {
    return c.json<RunResponse>(
      {
        success: false,
        error: {
          code: 'INVALID_REQUEST',
          message: 'Input type and data are required',
        },
      },
      400
    );
  }

  try {
    // Get or create container instance for this session
    const container = getContainer(c.env.OTEL_RUNNER, body.sessionId);

    // Forward request to container (without sessionId)
    const containerResponse = await container.fetch('http://container/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        config: body.config,
        input: body.input,
      }),
    });

    if (!containerResponse.ok) {
      const errorText = await containerResponse.text();
      return c.json<RunResponse>(
        {
          success: false,
          error: {
            code: 'CONTAINER_ERROR',
            message: `Container error: ${containerResponse.status}`,
            details: errorText,
          },
        },
        500
      );
    }

    const result = await containerResponse.json<RunResponse>();
    return c.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return c.json<RunResponse>(
      {
        success: false,
        error: {
          code: 'CONTAINER_ERROR',
          message: 'Failed to communicate with container',
          details: message,
        },
      },
      500
    );
  }
});

export { run };
