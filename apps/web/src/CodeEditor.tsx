import Editor, { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import editorWorker from "monaco-editor/editor/editor.worker.js?worker";
import tsWorker from "monaco-editor/language/typescript/ts.worker.js?worker";

Object.assign(self, {
  MonacoEnvironment: {
    getWorker(_moduleId: string, label: string) {
      return label === "typescript" || label === "javascript"
        ? new tsWorker()
        : new editorWorker();
    },
  },
});
loader.config({ monaco });

export default function CodeEditor({
  code,
  onChange,
  readOnly,
  filename,
}: {
  code: string;
  onChange: (code: string) => void;
  readOnly: boolean;
  filename: string;
}) {
  return (
    <Editor
      height="100%"
      language="typescript"
      path={`${readOnly ? "original" : "draft"}/${filename}`}
      value={code}
      onChange={(value) => {
        if (!readOnly) onChange(value ?? "");
      }}
      loading={<div className="editor-loading">Carregando editor…</div>}
      options={{
        readOnly,
        ariaLabel: readOnly
          ? "Código original do exercício"
          : "Editor da sua refatoração",
        fontSize: 14,
        lineHeight: 24,
        fontFamily: '"SFMono-Regular", Consolas, "Liberation Mono", monospace',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        padding: { top: 20, bottom: 20 },
        tabSize: 2,
        automaticLayout: true,
        renderLineHighlight: "gutter",
        overviewRulerBorder: false,
        hideCursorInOverviewRuler: true,
        wordWrap: "on",
      }}
    />
  );
}
