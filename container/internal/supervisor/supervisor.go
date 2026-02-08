// supervisor.go
package supervisor

import (
	"bytes"
	"context"
	"crypto/sha256"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"sync/atomic"
	"time"

	"otel-playground-container/internal/collector"
)

// Supervisor manages the OTel Collector subprocess lifecycle.
type Supervisor struct {
	mu                sync.Mutex
	cmd               *exec.Cmd
	cancelFunc        context.CancelFunc
	running           atomic.Bool
	currentConfigHash []byte
	configPath        string
	collectorBinary   string
	logger            *slog.Logger
}

// New creates a new supervisor.
func New(collectorBinary string, logger *slog.Logger) *Supervisor {
	return &Supervisor{
		collectorBinary: collectorBinary,
		configPath:      filepath.Join(os.TempDir(), "otel-config.yaml"),
		logger:          logger,
	}
}

// EnsureRunning starts or restarts the collector if config changed.
func (s *Supervisor) EnsureRunning(configYAML string) error {
	hash := sha256.Sum256([]byte(configYAML))

	s.mu.Lock()
	defer s.mu.Unlock()

	// If same config and collector is running, no action needed
	if bytes.Equal(hash[:], s.currentConfigHash) && s.isRunning() {
		s.logger.Debug("config unchanged, collector already running")
		return nil
	}

	// Config changed - stop existing collector
	if s.isRunning() {
		s.logger.Info("config changed, restarting collector")
		if err := s.stop(); err != nil {
			s.logger.Warn("failed to stop collector", "error", err)
		}
	}

	// Transform config
	transformedConfig, err := collector.TransformConfig(configYAML)
	if err != nil {
		return fmt.Errorf("failed to transform config: %w", err)
	}

	// Write config to temp file
	if err := os.WriteFile(s.configPath, []byte(transformedConfig), 0644); err != nil {
		return fmt.Errorf("failed to write config: %w", err)
	}

	// Start collector
	if err := s.start(); err != nil {
		return fmt.Errorf("failed to start collector: %w", err)
	}

	// Wait for collector to be ready
	if err := s.waitForReady(5 * time.Second); err != nil {
		s.stop()
		return fmt.Errorf("collector failed to start: %w", err)
	}

	s.currentConfigHash = hash[:]
	return nil
}

// Stop stops the collector subprocess.
func (s *Supervisor) Stop() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.stop()
}

func (s *Supervisor) start() error {
	ctx, cancel := context.WithCancel(context.Background())
	s.cancelFunc = cancel

	s.cmd = exec.CommandContext(ctx, s.collectorBinary, "--config", s.configPath)
	s.cmd.Stderr = os.Stderr
	s.cmd.Stdout = os.Stdout

	if err := s.cmd.Start(); err != nil {
		cancel()
		s.cancelFunc = nil
		return err
	}

	s.logger.Info("collector started", "pid", s.cmd.Process.Pid)

	// Start healthcheck goroutine
	go s.healthcheck(ctx)

	// Wait for process exit in background and update running state
	go func() {
		s.cmd.Wait()
		s.running.Store(false)
	}()

	return nil
}

func (s *Supervisor) healthcheck(ctx context.Context) {
	client := &http.Client{Timeout: 2 * time.Second}
	ticker := time.NewTicker(1 * time.Second)
	defer ticker.Stop()

	// Do an immediate check first
	s.doHealthcheck(client)

	for {
		select {
		case <-ctx.Done():
			s.running.Store(false)
			return
		case <-ticker.C:
			s.doHealthcheck(client)
		}
	}
}

func (s *Supervisor) doHealthcheck(client *http.Client) {
	resp, err := client.Get("http://localhost:4318/")
	if err == nil {
		resp.Body.Close()
		s.running.Store(true)
	} else {
		s.running.Store(false)
	}
}

func (s *Supervisor) stop() error {
	if s.cancelFunc != nil {
		s.cancelFunc()
		s.cancelFunc = nil
	}

	// Wait briefly for process to exit
	time.Sleep(100 * time.Millisecond)

	s.cmd = nil
	s.currentConfigHash = nil
	s.running.Store(false)
	return nil
}

func (s *Supervisor) isRunning() bool {
	return s.running.Load()
}

func (s *Supervisor) waitForReady(timeout time.Duration) error {
	deadline := time.Now().Add(timeout)

	for time.Now().Before(deadline) {
		if s.isRunning() {
			s.logger.Debug("collector ready")
			return nil
		}
		time.Sleep(100 * time.Millisecond)
	}

	return fmt.Errorf("collector not ready after %v", timeout)
}

// InjectData sends test data to the collector's OTLP receiver.
func (s *Supervisor) InjectData(ctx context.Context, inputType string, data []byte) error {
	var endpoint string
	switch inputType {
	case "logs":
		endpoint = "http://localhost:4318/v1/logs"
	case "traces":
		endpoint = "http://localhost:4318/v1/traces"
	case "metrics":
		endpoint = "http://localhost:4318/v1/metrics"
	default:
		return fmt.Errorf("unsupported input type: %s", inputType)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(data))
	if err != nil {
		return fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return fmt.Errorf("failed to inject data: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("OTLP receiver returned %d: %s", resp.StatusCode, string(body))
	}

	return nil
}
