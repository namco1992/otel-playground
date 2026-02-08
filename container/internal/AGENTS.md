# Go Backend Internals

HTTP wrapper managing OTel Collector subprocess. Handles config updates, tap data aggregation, graceful shutdown. See root `AGENTS.md` for Go conventions and build commands.

## Structure

```
internal/
├── server/       # HTTP handlers: health, run, tap
├── supervisor/   # Collector process management
├── tap/          # Tap data aggregation + tests
├── collector/    # Config transformation + tests
└── types/        # Shared type definitions
```

## Key Flows

### /run Endpoint

1. Receive config + input data
2. Transform config (inject httptapprocessor at each pipeline stage)
3. Supervisor starts/restarts collector with new config
4. Send input data to collector OTLP endpoint
5. Wait for tap data aggregation
6. Return aggregated results

### Supervisor Lifecycle

1. Compare config SHA256 with previous
2. If changed: stop old collector, start new
3. Poll health endpoint until ready
4. On shutdown: graceful stop with timeout

## Known Issues

- `time.Sleep(500ms)` in run handler — should poll or use channels
- `time.Sleep(100ms)` in supervisor — brittle timing
- Hardcoded `localhost:4318` — should be configurable
