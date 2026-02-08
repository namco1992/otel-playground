# HTTPTAPPROCESSOR

## OVERVIEW

Custom OpenTelemetry processor. Captures telemetry at pipeline stage, POSTs to HTTP endpoint for inspection.

## STRUCTURE

```
httptapprocessor/
├── processor.go          # Core processing logic
├── factory.go            # Component factory (OTel pattern)
├── config.go             # Processor configuration
├── doc.go                # Package documentation
├── metadata.yaml         # Component metadata for OCB
├── go.mod                # Module definition
└── internal/metadata/    # Generated status code
```

## WHERE TO LOOK

| Task | File | Notes |
|------|------|-------|
| Modify tap logic | `processor.go` | ConsumeLogs/Traces/Metrics |
| Change config options | `config.go` | Add fields, update validation |
| Update metadata | `metadata.yaml` | Regenerate with `go generate` |

## OTEL PROCESSOR PATTERN

```go
// Factory creates processor instances
func NewFactory() processor.Factory {
    return processor.NewFactory(
        metadata.Type,
        createDefaultConfig,
        processor.WithLogs(createLogsProcessor, metadata.LogsStability),
        // ...traces, metrics
    )
}

// Processor implements consumer interfaces
type httptapProcessor struct {
    config    *Config
    logger    *zap.Logger
    nextLogs  consumer.Logs
    // ...
}

func (p *httptapProcessor) ConsumeLogs(ctx context.Context, ld plog.Logs) error {
    // 1. Capture data
    // 2. POST to tap endpoint
    // 3. Pass to next consumer
    return p.nextLogs.ConsumeLogs(ctx, ld)
}
```

## CONFIG (config.go)

```go
type Config struct {
    TapEndpoint string `mapstructure:"tap_endpoint"`  // HTTP endpoint to POST data
    TapID       string `mapstructure:"tap_id"`        // Identifier for this tap point
}
```

## INTEGRATION

1. Built into custom collector via OCB (`builder-config.yaml`)
2. Config transformation injects processor into each pipeline stage
3. Each tap processor has unique `tap_id` for stage identification
4. Data POSTed to container wrapper's `/tap/{tapId}` endpoint

## CONVENTIONS

- Follow OTel Collector component patterns
- Use `mapstructure` tags for config
- Implement all three signal types (logs, traces, metrics)
