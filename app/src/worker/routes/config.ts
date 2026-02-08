import { Hono } from 'hono';

const config = new Hono<{ Bindings: Env }>();

const CONFIG_TTL = 7 * 24 * 60 * 60; // 7 days

// Get config by ID
config.get('/:id', async (c) => {
  const id = c.req.param('id');

  const value = await c.env.CONFIGS.get(id, 'json');
  if (!value) {
    return c.json({ error: 'Config not found' }, 404);
  }

  return c.json(value);
});

// Save new config
config.post('/', async (c) => {
  const body = await c.req.json<{ config: string }>();

  if (!body.config) {
    return c.json({ error: 'Config is required' }, 400);
  }

  const id = crypto.randomUUID();
  const record = {
    id,
    config: body.config,
    createdAt: new Date().toISOString(),
  };

  await c.env.CONFIGS.put(id, JSON.stringify(record), {
    expirationTtl: CONFIG_TTL,
  });

  return c.json({ id });
});

// Update existing config
config.put('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<{ config: string }>();

  if (!body.config) {
    return c.json({ error: 'Config is required' }, 400);
  }

  const existing = await c.env.CONFIGS.get(id);
  if (!existing) {
    return c.json({ error: 'Config not found' }, 404);
  }

  const record = {
    id,
    config: body.config,
    createdAt: new Date().toISOString(),
  };

  await c.env.CONFIGS.put(id, JSON.stringify(record), {
    expirationTtl: CONFIG_TTL,
  });

  return c.json({ id });
});

export { config };
