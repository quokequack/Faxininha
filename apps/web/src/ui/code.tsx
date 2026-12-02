import type { ReactNode } from "react";
import { IconFile, IconLock, IconRestore, IconCheck, IconAlert } from "./icons";
import { SegmentedControl, cx } from "./primitives";

/* ---------- Destaque de sintaxe leve (somente leitura) ---------- */

export type TokenKind =
  "plain" | "keyword" | "string" | "number" | "type" | "constant" | "comment";
export interface Token {
  text: string;
  kind: TokenKind;
}

const KEYWORDS = new Set([
  "abstract",
  "as",
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "default",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "from",
  "function",
  "if",
  "implements",
  "import",
  "in",
  "interface",
  "let",
  "new",
  "null",
  "of",
  "private",
  "protected",
  "public",
  "readonly",
  "return",
  "static",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "type",
  "undefined",
  "void",
  "while",
]);

/**
 * Tokenizador simples de TypeScript para trechos de leitura
 * (código enviado, referência, observações do feedback).
 * O editor de verdade continua sendo o Monaco.
 */
export function highlightTs(source: string): Token[][] {
  return source.split("\n").map((line) => {
    const tokens: Token[] = [];
    const re =
      /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      const text = m[0];
      let kind: TokenKind = "plain";
      if (m[1]) kind = "comment";
      else if (m[2]) kind = "string";
      else if (m[3]) kind = "number";
      else if (m[4]) {
        if (KEYWORDS.has(text)) kind = "keyword";
        else if (/^[A-Z][A-Z0-9_]+$/.test(text)) kind = "constant";
        else if (/^[A-Z]/.test(text)) kind = "type";
      }
      tokens.push({ text, kind });
    }
    return tokens;
  });
}

export interface CodeViewProps {
  code: string;
  /** Linhas destacadas (1-based), ex.: a linha citada numa observação. */
  highlightLines?: number[];
  /** Primeira linha exibida, para trechos. */
  startLine?: number;
  showLineNumbers?: boolean;
  size?: "sm" | "md";
  label?: string;
  className?: string;
}

export function CodeView({
  code,
  highlightLines = [],
  startLine = 1,
  showLineNumbers = true,
  size = "md",
  label,
  className,
}: CodeViewProps) {
  const lines = highlightTs(code);
  return (
    <div
      className={cx("fx-code", `fx-code--${size}`, className)}
      role="region"
      aria-label={label ?? "Código"}
      tabIndex={0}
    >
      <pre className="fx-code__pre">
        <code>
          {lines.map((tokens, i) => {
            const n = startLine + i;
            return (
              <span
                key={i}
                className={cx(
                  "fx-code__line",
                  highlightLines.includes(n) && "fx-code__line--active",
                )}
              >
                {showLineNumbers && (
                  <span
                    className="fx-code__gutter"
                    aria-hidden="true"
                    data-line-number={n}
                  />
                )}
                <span className="fx-code__content">
                  {tokens.map((t, j) => (
                    <span key={j} className={`fx-tok-${t.kind}`}>
                      {t.text}
                    </span>
                  ))}
                  {i < lines.length - 1 ? "\n" : ""}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

/* ---------- Moldura do editor ---------- */

export type EditorView = "draft" | "original";
export type DraftSaveState = "saved" | "unavailable" | "idle";

export interface EditorFrameProps {
  fileName: string;
  view: EditorView;
  onViewChange: (view: EditorView) => void;
  onRestoreRequest: () => void;
  lineCount: number;
  saveState: DraftSaveState;
  /** Mostra o aviso de editor simplificado (fallback do Monaco). */
  simplified?: boolean;
  /** Ação de copiar o rascunho, mostrada quando o armazenamento falha. */
  onCopyDraft?: () => void;
  /** O Monaco (ou o textarea de fallback) entra aqui. */
  children: ReactNode;
}

export function EditorFrame({
  fileName,
  view,
  onViewChange,
  onRestoreRequest,
  lineCount,
  saveState,
  simplified,
  onCopyDraft,
  children,
}: EditorFrameProps) {
  return (
    <section className="fx-editor" aria-label="Editor de código">
      <div className="fx-editor__toolbar">
        <span className="fx-editor__file">
          <IconFile size={16} />
          {fileName}
        </span>
        <SegmentedControl
          label="Versão exibida"
          tone="dark"
          size="sm"
          value={view}
          onChange={onViewChange}
          options={[
            { value: "draft", label: "Seu código" },
            { value: "original", label: "Original" },
          ]}
        />
        {view === "original" && (
          <span className="fx-editor__readonly">
            <IconLock size={14} />
            Somente leitura · seu rascunho está preservado
          </span>
        )}
        <button
          type="button"
          className="fx-btn fx-btn--outline-inverse fx-btn--sm fx-editor__restore"
          onClick={onRestoreRequest}
        >
          <IconRestore size={15} />
          <span>Restaurar código original</span>
        </button>
      </div>
      {simplified && (
        <p className="fx-editor__banner">
          O editor avançado não carregou. Você pode continuar aqui, sem destaque
          de sintaxe.
        </p>
      )}
      <div className="fx-editor__surface">{children}</div>
      <div className="fx-editor__status">
        <span>{lineCount} linhas</span>
        {saveState === "saved" && (
          <span className="fx-editor__saved">
            <IconCheck size={14} />
            Rascunho salvo neste navegador
          </span>
        )}
        {saveState === "unavailable" && (
          <span className="fx-editor__unsaved" role="alert">
            <IconAlert size={14} />O rascunho não está sendo salvo neste
            navegador. Copie o código antes de sair.
            {onCopyDraft && (
              <button
                type="button"
                className="fx-link-btn"
                onClick={onCopyDraft}
              >
                Copiar rascunho
              </button>
            )}
          </span>
        )}
        <span className="fx-editor__lang">TypeScript</span>
      </div>
    </section>
  );
}

/** Painel de código somente leitura com cabeçalho (código enviado, referência). */
export function CodePanel({
  fileName,
  note,
  lineCount,
  code,
  highlightLines,
}: {
  fileName: string;
  note?: ReactNode;
  lineCount?: number;
  code: string;
  highlightLines?: number[];
}) {
  return (
    <section className="fx-editor" aria-label={`Código ${fileName}`}>
      <div className="fx-editor__toolbar">
        <span className="fx-editor__file">{fileName}</span>
        {note && (
          <span className="fx-editor__readonly">
            <IconLock size={14} />
            {note}
          </span>
        )}
        {lineCount !== undefined && (
          <span className="fx-editor__lang">{lineCount} linhas</span>
        )}
      </div>
      <CodeView
        code={code}
        highlightLines={highlightLines}
        label={`Código ${fileName}`}
      />
    </section>
  );
}
