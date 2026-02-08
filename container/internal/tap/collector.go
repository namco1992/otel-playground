// collector.go
package tap

import (
	"encoding/json"
	"sync"

	"otel-playground-container/internal/types"
)

// Collector receives and buffers tap data from httptap processors.
type Collector struct {
	mu      sync.RWMutex
	results map[string]*types.TapResult
}

// NewCollector creates a new tap collector.
func NewCollector() *Collector {
	return &Collector{
		results: make(map[string]*types.TapResult),
	}
}

// HandleTap stores tap data from a processor.
// tapId is the processor name (e.g., "after_receiver_otlp")
// data is the JSON-encoded telemetry data
func (c *Collector) HandleTap(tapId string, data []byte) {
	c.mu.Lock()
	defer c.mu.Unlock()

	// Parse the JSON data to extract it
	var parsed map[string]interface{}
	var signalType string
	if err := json.Unmarshal(data, &parsed); err != nil {
		// If parsing fails, store as raw string and mark as unknown
		if existing, ok := c.results[tapId]; ok {
			existing.Data = append(existing.Data, string(data))
		} else {
			c.results[tapId] = &types.TapResult{
				Type: "unknown",
				Data: []interface{}{string(data)},
			}
		}
		return
	}

	// Determine signal type from the already-parsed data
	signalType = detectSignalType(parsed)

	if existing, ok := c.results[tapId]; ok {
		existing.Data = append(existing.Data, parsed)
	} else {
		c.results[tapId] = &types.TapResult{
			Type: signalType,
			Data: []interface{}{parsed},
		}
	}
}

// GetResults returns all collected tap results.
func (c *Collector) GetResults() map[string]*types.TapResult {
	c.mu.RLock()
	defer c.mu.RUnlock()

	// Return a copy to avoid race conditions
	copy := make(map[string]*types.TapResult)
	for k, v := range c.results {
		copy[k] = &types.TapResult{
			Type: v.Type,
			Data: v.Data,
		}
	}
	return copy
}

// Clear resets the tap buffer.
func (c *Collector) Clear() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.results = make(map[string]*types.TapResult)
}

// detectSignalType examines the parsed JSON structure to determine the signal type.
func detectSignalType(obj map[string]interface{}) string {
	if _, ok := obj["resourceLogs"]; ok {
		return "logs"
	}
	if _, ok := obj["resourceSpans"]; ok {
		return "traces"
	}
	if _, ok := obj["resourceMetrics"]; ok {
		return "metrics"
	}
	return "unknown"
}
