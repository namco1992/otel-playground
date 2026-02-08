.PHONY: build install-builder clean

BUILDER_VERSION := 0.142.0

install-builder:
	go install go.opentelemetry.io/collector/cmd/builder@v$(BUILDER_VERSION)

build: install-builder
	builder --config=builder-config.yaml

clean:
	rm -rf build/
