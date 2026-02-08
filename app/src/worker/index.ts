import { Hono } from 'hono';
import { Container } from '@cloudflare/containers';
import { config } from './routes/config';
import { run } from './routes/run';

// Container class definition - must be exported
export class OtelRunner extends Container {
  defaultPort = 8080;
  sleepAfter = '5m';
}

const app = new Hono<{ Bindings: Env }>();

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok' }));

// Mount routes
app.route('/api/config', config);
app.route('/api/run', run);

export default app;
