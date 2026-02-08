import { useRef } from 'react';
import Editor, { OnMount, OnChange, Monaco } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

interface ConfigEditorProps {
  value: string;
  onChange: (value: string) => void;
  errors?: Array<{ line: number; message: string }>;
}

export function ConfigEditor({
  value,
  onChange,
  errors = [],
}: ConfigEditorProps) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    updateMarkers(errors);
  };

  const handleChange: OnChange = (value) => {
    onChange(value ?? '');
  };

  const updateMarkers = (errors: Array<{ line: number; message: string }>) => {
    if (!editorRef.current || !monacoRef.current) return;

    const model = editorRef.current.getModel();
    if (!model) return;

    const markers = errors.map((err) => ({
      severity: monacoRef.current!.MarkerSeverity.Error,
      startLineNumber: err.line,
      startColumn: 1,
      endLineNumber: err.line,
      endColumn: model.getLineMaxColumn(err.line),
      message: err.message,
    }));

    monacoRef.current.editor.setModelMarkers(model, 'yaml', markers);
  };

  // Update markers when errors change
  if (monacoRef.current && editorRef.current) {
    updateMarkers(errors);
  }

  return (
    <Editor
      height="100%"
      defaultLanguage="yaml"
      value={value}
      onChange={handleChange}
      onMount={handleEditorDidMount}
      theme="vs-dark"
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        wordWrap: 'on',
      }}
    />
  );
}
