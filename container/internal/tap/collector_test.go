// collector_test.go
package tap

import (
	"testing"
)

func TestCollector_HandleTap(t *testing.T) {
	c := NewCollector()

	// Simulate logs data
	logsData := []byte(`{"resourceLogs":[{"scopeLogs":[{"logRecords":[{"body":{"stringValue":"test"}}]}]}]}`)
	c.HandleTap("after_receiver_otlp", logsData)

	results := c.GetResults()
	if len(results) != 1 {
		t.Errorf("Expected 1 result, got %d", len(results))
	}

	tap, ok := results["after_receiver_otlp"]
	if !ok {
		t.Fatal("Expected after_receiver_otlp tap result")
	}

	if tap.Type != "logs" {
		t.Errorf("Expected type 'logs', got '%s'", tap.Type)
	}

	if len(tap.Data) != 1 {
		t.Errorf("Expected 1 data item, got %d", len(tap.Data))
	}
}

func TestCollector_Clear(t *testing.T) {
	c := NewCollector()

	c.HandleTap("test", []byte(`{"resourceLogs":[]}`))
	if len(c.GetResults()) != 1 {
		t.Error("Expected 1 result before clear")
	}

	c.Clear()
	if len(c.GetResults()) != 0 {
		t.Error("Expected 0 results after clear")
	}
}

func TestCollector_DetectSignalType(t *testing.T) {
	c := NewCollector()

	tests := []struct {
		name     string
		data     []byte
		expected string
	}{
		{"logs", []byte(`{"resourceLogs":[]}`), "logs"},
		{"traces", []byte(`{"resourceSpans":[]}`), "traces"},
		{"metrics", []byte(`{"resourceMetrics":[]}`), "metrics"},
		{"unknown", []byte(`{"foo":"bar"}`), "unknown"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c.Clear()
			c.HandleTap("test", tt.data)
			result := c.GetResults()["test"]
			if result.Type != tt.expected {
				t.Errorf("Expected type '%s', got '%s'", tt.expected, result.Type)
			}
		})
	}
}
