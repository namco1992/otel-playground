package collector

import (
	"strings"
	"testing"

	"gopkg.in/yaml.v3"
)

func TestTransformConfig(t *testing.T) {
	input := `
receivers:
  otlp:
    protocols:
      http:
processors:
  batch:
  transform:
    log_statements:
      - set(body, "modified")
exporters:
  debug:
service:
  pipelines:
    logs:
      receivers: [otlp]
      processors: [batch, transform]
      exporters: [debug]
`

	result, err := TransformConfig(input)
	if err != nil {
		t.Fatalf("TransformConfig failed: %v", err)
	}

	// Parse result to verify structure
	var config map[string]interface{}
	if err := yaml.Unmarshal([]byte(result), &config); err != nil {
		t.Fatalf("Failed to parse result: %v", err)
	}

	// Check processors were injected
	processors, ok := config["processors"].(map[string]interface{})
	if !ok {
		t.Fatal("processors not found in config")
	}

	// Should have original processors plus httptap processors
	// Tap key format: {pipelineName}-{nodeType}-{componentName}
	if _, ok := processors["batch"]; !ok {
		t.Error("batch processor missing")
	}
	if _, ok := processors["httptap/logs-receiver-otlp"]; !ok {
		t.Error("httptap/logs-receiver-otlp processor missing")
	}
	if _, ok := processors["httptap/logs-processor-batch"]; !ok {
		t.Error("httptap/logs-processor-batch processor missing")
	}

	// Check exporter was replaced with nop
	exporters, ok := config["exporters"].(map[string]interface{})
	if !ok {
		t.Fatal("exporters not found in config")
	}
	if _, ok := exporters["nop"]; !ok {
		t.Error("nop exporter missing")
	}

	// Check pipeline was updated
	service := config["service"].(map[string]interface{})
	pipelines := service["pipelines"].(map[string]interface{})
	logs := pipelines["logs"].(map[string]interface{})
	pipelineProcessors := logs["processors"].([]interface{})

	// First processor should be httptap after receiver
	if pipelineProcessors[0] != "httptap/logs-receiver-otlp" {
		t.Errorf("Expected first processor to be httptap/logs-receiver-otlp, got %v", pipelineProcessors[0])
	}

	// Check all taps use same endpoint
	if !strings.Contains(result, "endpoint: http://localhost:8080/tap") {
		t.Error("Expected all taps to use http://localhost:8080/tap")
	}
}

func TestTransformConfigNoProcessors(t *testing.T) {
	input := `
receivers:
  otlp:
exporters:
  debug:
service:
  pipelines:
    logs:
      receivers: [otlp]
      exporters: [debug]
`

	result, err := TransformConfig(input)
	if err != nil {
		t.Fatalf("TransformConfig failed: %v", err)
	}

	// Verify nop exporter
	if !strings.Contains(result, "nop:") {
		t.Error("Expected nop exporter in output")
	}
}
