import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SignalType } from '@/lib/types';
import { sampleLogData, sampleTraceData } from './sampleData';

interface InputPanelProps {
  onRun: (type: SignalType, data: unknown) => void;
  isRunning: boolean;
  disabled?: boolean;
}

export function InputPanel({ onRun, isRunning, disabled }: InputPanelProps) {
  const [signalType, setSignalType] = useState<SignalType>('logs');
  const [inputJson, setInputJson] = useState(
    JSON.stringify(sampleLogData, null, 2)
  );
  const [parseError, setParseError] = useState<string | null>(null);

  const handleSignalTypeChange = (type: SignalType) => {
    setSignalType(type);
    setInputJson(
      JSON.stringify(type === 'logs' ? sampleLogData : sampleTraceData, null, 2)
    );
    setParseError(null);
  };

  const handleRun = () => {
    try {
      const data = JSON.parse(inputJson);
      setParseError(null);
      onRun(signalType, data);
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 p-2 border-b">
        <span className="text-sm font-medium">Signal:</span>
        <button
          className={`px-2 py-1 text-sm rounded ${
            signalType === 'logs'
              ? 'bg-primary text-primary-foreground'
              : 'bg-secondary'
          }`}
          onClick={() => handleSignalTypeChange('logs')}
        >
          Logs
        </button>
        <button
          className={`px-2 py-1 text-sm rounded ${
            signalType === 'traces'
              ? 'bg-primary text-primary-foreground'
              : 'bg-secondary'
          }`}
          onClick={() => handleSignalTypeChange('traces')}
        >
          Traces
        </button>
        <div className="flex-1" />
        <Button size="sm" onClick={handleRun} disabled={disabled || isRunning}>
          {isRunning ? 'Running...' : 'Run'}
        </Button>
      </div>

      <div className="flex-1 min-h-0">
        <textarea
          className="w-full h-full p-2 font-mono text-sm bg-background resize-none focus:outline-none"
          value={inputJson}
          onChange={(e) => {
            setInputJson(e.target.value);
            setParseError(null);
          }}
          placeholder="Enter OTLP JSON data..."
        />
      </div>

      {parseError && (
        <div className="p-2 text-sm text-destructive border-t">
          {parseError}
        </div>
      )}
    </div>
  );
}
