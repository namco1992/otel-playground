// processor.go
package httptapprocessor

import (
	"bytes"
	"context"
	"io"
	"net/http"
	"net/url"
	"time"

	"go.opentelemetry.io/collector/pdata/plog"
	"go.opentelemetry.io/collector/pdata/pmetric"
	"go.opentelemetry.io/collector/pdata/ptrace"
	"go.opentelemetry.io/collector/processor"
	"go.uber.org/zap"
)

var (
	logMarshaler    = &plog.JSONMarshaler{}
	metricMarshaler = &pmetric.JSONMarshaler{}
	traceMarshaler  = &ptrace.JSONMarshaler{}
)

type httpTapProcessor struct {
	endpoint string
	client   *http.Client
	logger   *zap.Logger
}

func newProcessor(set processor.Settings, cfg *Config) (*httpTapProcessor, error) {
	// Construct full endpoint URL by appending processor name
	// set.ID.Name() returns e.g., "after_receiver_otlp"
	fullEndpoint, err := url.JoinPath(cfg.Endpoint, url.PathEscape(set.ID.Name()))
	if err != nil {
		return nil, err
	}

	return &httpTapProcessor{
		endpoint: fullEndpoint,
		client: &http.Client{
			Timeout: 1 * time.Second, // 1 sec should be enough for a local HTTP call
		},
		logger: set.Logger,
	}, nil
}

func (p *httpTapProcessor) processLogs(ctx context.Context, ld plog.Logs) (plog.Logs, error) {
	b, err := logMarshaler.MarshalLogs(ld)
	if err != nil {
		p.logger.Warn("failed to marshal logs", zap.Error(err))
		return ld, nil
	}
	go p.postTap(b)
	return ld, nil
}

func (p *httpTapProcessor) processMetrics(ctx context.Context, md pmetric.Metrics) (pmetric.Metrics, error) {
	b, err := metricMarshaler.MarshalMetrics(md)
	if err != nil {
		p.logger.Warn("failed to marshal metrics", zap.Error(err))
		return md, nil
	}
	go p.postTap(b)
	return md, nil
}

func (p *httpTapProcessor) processTraces(ctx context.Context, td ptrace.Traces) (ptrace.Traces, error) {
	b, err := traceMarshaler.MarshalTraces(td)
	if err != nil {
		p.logger.Warn("failed to marshal traces", zap.Error(err))
		return td, nil
	}
	go p.postTap(b)
	return td, nil
}

func (p *httpTapProcessor) postTap(data []byte) {
	resp, err := p.client.Post(p.endpoint, "application/json", bytes.NewReader(data))
	if err != nil {
		p.logger.Error("tap post failed", zap.Error(err))
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		respBody, _ := io.ReadAll(resp.Body)
		p.logger.Error("tap post failed", zap.Int("status_code", resp.StatusCode), zap.String("body", string(respBody)))
	}
}
