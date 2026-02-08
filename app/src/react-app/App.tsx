import { useState, useEffect } from 'react';
import { MainLayout } from './components/layout/MainLayout';
import { ConfigEditor } from './components/editor/ConfigEditor';
import { PipelineView } from './components/pipeline/PipelineView';
import { InputPanel } from './components/input/InputPanel';
import { DetailPanel } from './components/detail/DetailPanel';
import { useConfig } from './hooks/useConfig';
import { useConfigValidation } from './hooks/useConfigValidation';
import { usePipelineRun } from './hooks/usePipelineRun';
import { useSessionId } from './hooks/useSessionId';
import { SignalType } from './lib/types';

function App() {
  const {
    configYaml,
    setConfigYaml,
    isDirty,
    isSaving,
    save,
    shareUrl,
    isLoading,
  } = useConfig();

  const sessionId = useSessionId();
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const { validate, errors, config } = useConfigValidation();
  const { run, isRunning, results, error: runError } = usePipelineRun(sessionId);

  useEffect(() => {
    validate(configYaml);
  }, [configYaml, validate]);

  const handleRun = async (type: SignalType, data: unknown) => {
    await run(configYaml, type, data);
  };

  const hasValidationErrors = errors.length > 0;
  const hasResults = results !== null;

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading config...</p>
      </div>
    );
  }

  return (
    <MainLayout
      editor={
        <ConfigEditor
          value={configYaml}
          onChange={setConfigYaml}
          errors={errors}
        />
      }
      input={
        <InputPanel
          onRun={handleRun}
          isRunning={isRunning}
          disabled={hasValidationErrors}
        />
      }
      pipeline={<PipelineView config={config} selectedNodeId={selectedNode} onNodeSelect={setSelectedNode} />}
      detail={
        <DetailPanel
          selectedNode={selectedNode}
          tapResults={results ?? null}
          config={config}
          error={runError}
        />
      }
      hasResults={hasResults}
      selectedNode={selectedNode}
      onSave={save}
      isSaving={isSaving}
      isDirty={isDirty}
      shareUrl={shareUrl}
    />
  );
}

export default App;
