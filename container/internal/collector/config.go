package collector

import (
	"fmt"

	"gopkg.in/yaml.v3"
)

const httpTapEndpoint = "http://localhost:8080/tap"

// TransformConfig takes a user config and injects httptap processors.
// Returns the transformed config YAML and any error.
func TransformConfig(configYAML string) (string, error) {
	var config map[string]interface{}
	if err := yaml.Unmarshal([]byte(configYAML), &config); err != nil {
		return "", fmt.Errorf("failed to parse config: %w", err)
	}

	// Ensure processors map exists
	if config["processors"] == nil {
		config["processors"] = make(map[string]interface{})
	}
	processors := config["processors"].(map[string]interface{})

	// Replace exporters with nop
	config["exporters"] = map[string]interface{}{
		"nop": map[string]interface{}{},
	}

	// Process each pipeline
	service, ok := config["service"].(map[string]interface{})
	if !ok {
		return "", fmt.Errorf("service section not found")
	}

	pipelines, ok := service["pipelines"].(map[string]interface{})
	if !ok {
		return "", fmt.Errorf("pipelines section not found")
	}

	for pipelineName, pipelineVal := range pipelines {
		pipeline, ok := pipelineVal.(map[string]interface{})
		if !ok {
			continue
		}

		var newProcessors []string

		// Get receivers
		receivers := toStringSlice(pipeline["receivers"])
		originalProcessors := toStringSlice(pipeline["processors"])

		// Add tap after each receiver
		// Tap key format: {pipelineName}-receiver-{componentName}
		for _, receiver := range receivers {
			tapName := fmt.Sprintf("httptap/%s-receiver-%s", pipelineName, receiver)
			processors[tapName] = map[string]interface{}{
				"endpoint": httpTapEndpoint,
			}
			newProcessors = append(newProcessors, tapName)
		}

		// Add original processors with taps after each
		// Tap key format: {pipelineName}-processor-{componentName}
		for _, proc := range originalProcessors {
			newProcessors = append(newProcessors, proc)

			tapName := fmt.Sprintf("httptap/%s-processor-%s", pipelineName, proc)
			processors[tapName] = map[string]interface{}{
				"endpoint": httpTapEndpoint,
			}
			newProcessors = append(newProcessors, tapName)
		}

		// Update pipeline
		pipeline["processors"] = newProcessors
		pipeline["exporters"] = []string{"nop"}
		pipelines[pipelineName] = pipeline
	}

	// Marshal back to YAML
	result, err := yaml.Marshal(config)
	if err != nil {
		return "", fmt.Errorf("failed to marshal config: %w", err)
	}

	return string(result), nil
}

func toStringSlice(val interface{}) []string {
	if val == nil {
		return nil
	}

	slice, ok := val.([]interface{})
	if !ok {
		return nil
	}

	result := make([]string, 0, len(slice))
	for _, v := range slice {
		if s, ok := v.(string); ok {
			result = append(result, s)
		}
	}
	return result
}
