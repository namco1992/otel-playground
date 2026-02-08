#!/bin/bash
# test-local.sh - Test the container locally

set -e

echo "=== Building container image ==="
docker build -t otel-playground-runner .

echo ""
echo "=== Starting container ==="
docker run -d --name otel-test -p 8080:8080 otel-playground-runner
sleep 2

echo ""
echo "=== Testing health endpoint ==="
curl -s http://localhost:8080/health | jq .

echo ""
echo "=== Testing run endpoint ==="
curl -s -X POST http://localhost:8080/run \
  -H "Content-Type: application/json" \
  -d '{
    "config": "receivers:\n  otlp:\n    protocols:\n      http:\nexporters:\n  debug:\nservice:\n  pipelines:\n    logs:\n      receivers: [otlp]\n      exporters: [debug]",
    "input": {
      "type": "logs",
      "data": {
        "resourceLogs": [{
          "scopeLogs": [{
            "logRecords": [{
              "body": {"stringValue": "test log message"},
              "timeUnixNano": "1234567890000000000"
            }]
          }]
        }]
      }
    }
  }' | jq .

echo ""
echo "=== Cleaning up ==="
docker stop otel-test
docker rm otel-test

echo ""
echo "=== Test complete ==="
