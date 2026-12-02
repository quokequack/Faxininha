/**
 * Faxininha — design tokens em TypeScript.
 * Mesmos valores de tokens.css, para uso em JS (Monaco, gráficos, testes).
 */
export const color = {
  bg: "#ECECEC",
  surface: "#FFFFFF",
  surfaceMuted: "#F3F3F3",
  track: "#F1F1F1",
  field: "#F7F7F7",
  border: "#E6E6E6",
  borderStrong: "#D4D4D4",
  ink: "#111111",
  text: "#262626",
  textSecondary: "#3F3F3F",
  textMuted: "#666666",
  textDisabled: "#6B6B6B",
  inverse: "#111111",
  inverseRaised: "#242424",
  inverseBorder: "#3A3A3A",
  inverseText: "#FFFFFF",
  inverseTextSecondary: "#D6D6D6",
  inverseTextMuted: "#BDBDBD",
  primary: "#111111",
  primaryHover: "#000000",
  onPrimary: "#FFFFFF",
  danger: "#A3261C",
  focus: "#2563EB",
} as const;

export const status = {
  good: { bg: "#E3EFE9", fg: "#15513E" },
  warn: { bg: "#FBEFD3", fg: "#6B4500" },
  danger: { bg: "#FBE6E3", fg: "#8E2118" },
  info: { bg: "#E7EBF0", fg: "#2C3A4B" },
} as const;

export const code = {
  bg: "#161616",
  border: "#2A2A2A",
  lineActive: "#262626",
  gutter: "#8A8A8A",
  text: "#E8E8E8",
  keyword: "#FFFFFF",
  string: "#9FDCB8",
  number: "#F5A37F",
  type: "#8CC8FF",
  constant: "#F0B8E0",
  comment: "#8A8A8A",
} as const;

export const font = {
  sans: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;

export const radius = { sm: 12, md: 18, lg: 24, xl: 28, pill: 999 } as const;
export const control = { sm: 36, md: 44, lg: 48 } as const;

/**
 * Tema do Monaco alinhado ao CodeView.
 * Uso: monaco.editor.defineTheme('faxininha', monacoTheme); depois theme: 'faxininha'.
 */
export const monacoTheme = {
  base: "vs-dark" as const,
  inherit: true,
  rules: [
    { token: "keyword", foreground: "FFFFFF", fontStyle: "bold" },
    { token: "string", foreground: "9FDCB8" },
    { token: "number", foreground: "F5A37F" },
    { token: "type", foreground: "8CC8FF" },
    { token: "type.identifier", foreground: "8CC8FF" },
    { token: "comment", foreground: "8A8A8A", fontStyle: "italic" },
  ],
  colors: {
    "editor.background": "#161616",
    "editor.foreground": "#E8E8E8",
    "editorLineNumber.foreground": "#8A8A8A",
    "editorLineNumber.activeForeground": "#FFFFFF",
    "editor.lineHighlightBackground": "#262626",
    "editorCursor.foreground": "#FFFFFF",
    "editor.selectionBackground": "#3A3A3A",
  },
};
