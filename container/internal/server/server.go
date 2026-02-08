// server.go
package server

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"time"

	"otel-playground-container/internal/supervisor"
	"otel-playground-container/internal/tap"
	"otel-playground-container/internal/types"
)

type Server struct {
	mux        *http.ServeMux
	supervisor *supervisor.Supervisor
	tap        *tap.Collector
	logger     *slog.Logger
}

func New(collectorBinary string, logger *slog.Logger) *Server {
	s := &Server{
		mux:        http.NewServeMux(),
		supervisor: supervisor.New(collectorBinary, logger),
		tap:        tap.NewCollector(),
		logger:     logger,
	}
	s.routes()
	return s
}

func (s *Server) routes() {
	// Go 1.22+ enhanced routing: "METHOD /path" and "{wildcard}" patterns
	s.mux.HandleFunc("GET /health", s.handleHealth)
	s.mux.HandleFunc("POST /run", s.handleRun)
	s.mux.HandleFunc("POST /tap/{tapId}", s.handleTap)
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	s.mux.ServeHTTP(w, r)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
}

func (s *Server) handleTap(w http.ResponseWriter, r *http.Request) {
	tapId := r.PathValue("tapId")
	if tapId == "" {
		http.Error(w, "Tap ID required", http.StatusBadRequest)
		return
	}

	body, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Failed to read body", http.StatusInternalServerError)
		return
	}

	s.tap.HandleTap(tapId, body)
	w.WriteHeader(http.StatusOK)
}

func (s *Server) handleRun(w http.ResponseWriter, r *http.Request) {
	var req types.RunRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		s.respondError(w, "INVALID_REQUEST", "Invalid JSON body", err.Error())
		return
	}

	if req.Config == "" {
		s.respondError(w, "INVALID_REQUEST", "Config is required", "")
		return
	}

	// 1. Ensure collector is running with correct config
	if err := s.supervisor.EnsureRunning(req.Config); err != nil {
		s.respondError(w, "COLLECTOR_ERROR", "Failed to start collector", err.Error())
		return
	}

	// 2. Clear tap buffers
	s.tap.Clear()

	// 3. Inject test data
	inputData, err := json.Marshal(req.Input.Data)
	if err != nil {
		s.respondError(w, "INVALID_REQUEST", "Failed to marshal input data", err.Error())
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	if err := s.supervisor.InjectData(ctx, req.Input.Type, inputData); err != nil {
		s.respondError(w, "INJECTION_ERROR", "Failed to inject data", err.Error())
		return
	}

	// 4. Wait for data to flow through pipeline
	time.Sleep(500 * time.Millisecond)

	// 5. Collect and return tap results
	results := s.tap.GetResults()
	response := types.RunResponse{
		Success:    true,
		TapResults: results,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (s *Server) respondError(w http.ResponseWriter, code, message, details string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusBadRequest)
	json.NewEncoder(w).Encode(types.RunResponse{
		Success: false,
		Error: &types.ErrorInfo{
			Code:    code,
			Message: message,
			Details: details,
		},
	})
}

func (s *Server) Start(addr string) error {
	s.logger.Info("starting server", "addr", addr)
	return http.ListenAndServe(addr, s)
}

func (s *Server) Shutdown() {
	s.supervisor.Stop()
}
