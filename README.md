# OTel Playground

An interactive web application for learning and experimenting with
[OpenTelemetry Collector](https://opentelemetry.io/docs/collector/)
configurations. Edit YAML configs, visualize your pipeline as an interactive
diagram, run sample telemetry through it, and inspect the data at each
processing stage.

## Architecture

The application is a three-tier edge application deployed on Cloudflare:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Cloudflare Edge Network                       │
│                                                                 │
│   Browser (React)  ──>  Worker (Hono)  ──>  Container (Go)     │
│   YAML editor           Config KV           OTel Collector      │
│   Pipeline viz          API routing         httptapprocessor    │
│   Data inspection                           Data capture        │
└─────────────────────────────────────────────────────────────────┘
```

- **`app/`** — React 19 frontend + Cloudflare Worker. Monaco YAML editor, React
  Flow pipeline visualization, resizable panels for input/output inspection.
- **`container/`** — Go HTTP wrapper that manages an OTel Collector subprocess.
  Transforms user configs to inject tap points, runs telemetry through the
  pipeline, and collects data at each stage.
- **`component/`** — Custom OTel Collector components. The `httptapprocessor`
  captures telemetry at each pipeline stage and sends it back to the wrapper for
  inspection.

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [pnpm](https://pnpm.io/)
- [Go](https://go.dev/) 1.24+
- [Docker](https://www.docker.com/)

## Quick Start

### Frontend

```bash
cd app
pnpm install
pnpm dev              # http://localhost:5173
```

The frontend works standalone for config editing and pipeline visualization.
Full pipeline execution requires the container backend.

### Container (local)

```bash
cd container
docker build -t otel-runner .
./scripts/test-local.sh
```

## Testing

```bash
# Frontend (from app/)
pnpm test             # Vitest watch mode
pnpm test:run         # Single run

# Go (from container/)
go test ./...

# Go (from component/processor/httptapprocessor/)
go test ./...
```

## Project Structure

```
otel-playground-project/
├── app/                        # React frontend + Cloudflare Worker
│   ├── src/react-app/          # React 19, Vite, Tailwind CSS 4
│   ├── src/worker/             # Hono edge worker (KV, Container binding)
│   └── src/shared/             # Shared types
├── container/                  # Go HTTP wrapper + OTel Collector
│   ├── cmd/runner/             # Entry point
│   ├── internal/               # server, supervisor, tap, collector
│   └── otelcol/                # Collector builder config
├── component/                  # Custom OTel components
│   └── processor/httptapprocessor/
└── docs/plans/                 # Design documents
```

## How It Works

1. You write an OTel Collector YAML config in the editor
2. The config is parsed and rendered as an interactive pipeline diagram
3. When you run the pipeline, the backend transforms your config to inject
   `httptapprocessor` instances at each stage
4. Sample telemetry is sent through the collector
5. Each tap processor captures the data passing through it and reports back
6. Results are displayed in the UI so you can inspect data at every pipeline
   stage

## Deployment

Deploys to Cloudflare using Workers, Containers, and KV. Requires a Cloudflare
account with Containers access.

```bash
cd app
pnpm deploy
```

See `app/wrangler.jsonc` for deployment configuration.

## Contributing

See `AGENTS.md` for code conventions, build commands, and architecture details.

## License

Apache License 2.0
