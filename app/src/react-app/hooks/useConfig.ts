import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

const DEFAULT_CONFIG = `receivers:
  otlp:
    protocols:
      http:

processors:
  batch:

exporters:
  debug:

service:
  pipelines:
    logs:
      receivers: [otlp]
      processors: [batch]
      exporters: [debug]
`;

export function useConfig(initialId?: string) {
  const [configYaml, setConfigYaml] = useState(DEFAULT_CONFIG);
  const [configId, setConfigId] = useState<string | null>(initialId ?? null);
  const [isDirty, setIsDirty] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load config from URL param on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('c');
    if (id) {
      setIsLoading(true);
      api
        .getConfig(id)
        .then((response) => {
          setConfigYaml(response.config);
          setConfigId(id);
          setIsDirty(false);
        })
        .catch((err) => {
          console.error('Failed to load config:', err);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, []);

  const handleChange = useCallback((value: string) => {
    setConfigYaml(value);
    setIsDirty(true);
  }, []);

  const save = useCallback(async () => {
    setIsSaving(true);
    try {
      const response = configId
        ? await api.updateConfig(configId, configYaml)
        : await api.saveConfig(configYaml);

      setConfigId(response.id);
      setIsDirty(false);

      // Update URL
      const url = new URL(window.location.href);
      url.searchParams.set('c', response.id);
      window.history.pushState({}, '', url.toString());

      return response.id;
    } finally {
      setIsSaving(false);
    }
  }, [configId, configYaml]);

  const shareUrl = configId ? `${window.location.origin}?c=${configId}` : null;

  return {
    configYaml,
    setConfigYaml: handleChange,
    configId,
    isDirty,
    isLoading,
    isSaving,
    save,
    shareUrl,
  };
}
