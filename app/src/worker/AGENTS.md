# Cloudflare Worker

Hono-based edge worker. Serves React frontend, handles config CRUD via KV, routes pipeline execution to Container. See root `AGENTS.md` for TypeScript conventions and build commands.

## Structure

```
worker/
├── index.ts          # Entry point, OtelRunner class, Hono app
├── routes/
│   ├── config.ts     # Config CRUD endpoints
│   └── run.ts        # Pipeline execution endpoint
└── types.ts          # Re-exports shared types + worker-specific types
```

## Cloudflare Bindings (wrangler.jsonc)

| Binding | Type | Usage |
|---------|------|-------|
| `CONFIGS` | KV Namespace | Config persistence |
| `OTEL_RUNNER` | Durable Object | Container lifecycle |

## Container Pattern

```typescript
export class OtelRunner extends Container {
  defaultPort = 8080;
}

// In route handler:
const container = await getContainer(c.env.OTEL_RUNNER, sessionId);
const response = await container.fetch('/run', { method: 'POST', body });
```

## Routes

| Method | Path | Handler | Notes |
|--------|------|---------|-------|
| GET | `/api/health` | inline | Health check |
| POST | `/api/config` | config.ts | Save config to KV |
| GET | `/api/config/:id` | config.ts | Load config from KV |
| POST | `/api/run` | run.ts | Execute pipeline |

## Notes

- Run `pnpm cf-typegen` after changing `wrangler.jsonc` to regenerate `worker-configuration.d.ts`
- Worker uses relative imports only (no `@/` path alias)
