# OTel Playground — App

React frontend and Cloudflare Worker for the OTel Playground. This directory contains both the browser UI and the edge worker that serves it.

## Tech Stack

- **React 19** + TypeScript + Vite 6
- **Hono** — edge worker framework on Cloudflare Workers
- **Tailwind CSS 4** — utility-first styling
- **React Flow** (`@xyflow/react`) — pipeline visualization
- **Monaco Editor** — YAML config editing
- **Vitest** + Testing Library — tests

## Structure

```
app/
├── src/
│   ├── react-app/          # Frontend application
│   │   ├── components/     # Feature-organized: editor/, pipeline/, detail/, input/, layout/, ui/
│   │   ├── hooks/          # useConfig, usePipelineRun, useConfigValidation, useSessionId
│   │   └── lib/            # configParser, configToFlow, tapResolver, api, types, utils
│   ├── worker/             # Cloudflare Worker (Hono routes, KV, Container binding)
│   │   └── routes/         # config.ts, run.ts
│   └── shared/             # Types shared between frontend and worker
├── eslint.config.js        # Flat ESLint config (no Prettier)
├── tsconfig.json           # Project references (app, worker, node)
├── vitest.config.ts
└── wrangler.jsonc          # Cloudflare deployment config
```

## Development

```bash
pnpm install          # Install dependencies
pnpm dev              # Start Vite dev server at http://localhost:5173
```

> Full pipeline execution requires the container backend. The frontend works standalone for config editing and visualization.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Vite dev server with HMR |
| `pnpm build` | TypeScript compile + Vite production build |
| `pnpm lint` | ESLint check |
| `pnpm check` | Full validation: `tsc` + `vite build` + `wrangler deploy --dry-run` |
| `pnpm test` | Vitest in watch mode |
| `pnpm test:run` | Vitest single run |
| `pnpm deploy` | Deploy to Cloudflare Workers |
| `pnpm cf-typegen` | Regenerate worker type definitions from `wrangler.jsonc` |

### Running a Single Test

```bash
pnpm test:run src/react-app/lib/configParser.test.ts
pnpm test:run -t "parses valid YAML"
```

## Deployment

Requires a Cloudflare account with Workers, KV, and Containers enabled.

```bash
pnpm build && pnpm deploy
```

Update `wrangler.jsonc` with your own KV namespace ID before deploying.
