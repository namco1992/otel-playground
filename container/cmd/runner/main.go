// main.go
package main

import (
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"otel-playground-container/internal/server"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	collectorBinary := os.Getenv("COLLECTOR_BINARY")
	if collectorBinary == "" {
		collectorBinary = "./otelcol"
	}

	srv := server.New(collectorBinary, logger)

	// Handle graceful shutdown
	go func() {
		sigCh := make(chan os.Signal, 1)
		signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
		<-sigCh
		logger.Info("shutting down")
		srv.Shutdown()
		os.Exit(0)
	}()

	logger.Info("starting server", "port", port, "collector", collectorBinary)
	if err := srv.Start(":" + port); err != nil {
		logger.Error("server failed", "error", err)
		os.Exit(1)
	}
}
