// config.go
package httptapprocessor

import "fmt"

// Config defines the configuration for the httptap processor.
type Config struct {
	// Endpoint is the base URL to POST tap data to.
	// The processor name is appended automatically.
	// Example: "http://localhost:8080/tap" → POSTs to "http://localhost:8080/tap/after_receiver_otlp"
	Endpoint string `mapstructure:"endpoint"`
}

// Validate checks if the configuration is valid.
func (c *Config) Validate() error {
	if c.Endpoint == "" {
		return fmt.Errorf("endpoint is required")
	}
	return nil
}
