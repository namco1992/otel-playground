# Stage 1: Build the custom collector
FROM golang:1.25-alpine AS collector-builder
RUN apk add --no-cache make git
RUN go install go.opentelemetry.io/collector/cmd/builder@v0.142.0
WORKDIR /build

# Copy httptap processor
COPY component/processor/httptapprocessor /component/processor/httptapprocessor

# Copy and build collector
COPY container/otelcol/builder-config.yaml .
RUN builder --config=builder-config.yaml

# Stage 2: Build the HTTP wrapper
FROM golang:1.25-alpine AS wrapper-builder
WORKDIR /app
COPY container/go.mod container/go.sum ./
RUN go mod download
COPY container/ .
RUN CGO_ENABLED=0 go build -o runner ./cmd/runner

# Stage 3: Final image
FROM alpine:3.20
RUN apk add --no-cache ca-certificates
WORKDIR /app
COPY --from=collector-builder /build/build/otel-playground-collector ./otelcol
COPY --from=wrapper-builder /app/runner ./runner
ENV COLLECTOR_BINARY=/app/otelcol
EXPOSE 8080
CMD ["./runner"]
