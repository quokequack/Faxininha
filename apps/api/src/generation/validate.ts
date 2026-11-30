import { parse } from "@babel/parser";
import { generatedContentSchema, type GeneratedContent } from "./schema.js";

export class InvalidGeneratedContent extends Error {
  constructor(readonly issues: string[]) {
    super("Conteúdo gerado inválido");
  }
}

function checkCode(code: string, filename: string, label: string): string[] {
  const problems: string[] = [];
  let file: ReturnType<typeof parse>;
  try {
    file = parse(code, {
      sourceType: "module",
      sourceFilename: filename,
      plugins: ["typescript"],
      attachComment: false,
    });
  } catch {
    return [`${label}: o arquivo TypeScript contém um erro de sintaxe.`];
  }
  function visit(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== "object") return;
    const node = value as Record<string, unknown>;
    const callee = node.callee as Record<string, unknown> | undefined;
    if (
      node.type === "ImportDeclaration" ||
      node.type === "TSImportEqualsDeclaration" ||
      node.type === "TSImportType" ||
      node.type === "ImportExpression" ||
      ((node.type === "ExportNamedDeclaration" ||
        node.type === "ExportAllDeclaration") &&
        node.source) ||
      (node.type === "CallExpression" &&
        (callee?.type === "Import" ||
          (callee?.type === "Identifier" && callee.name === "require")))
    ) {
      problems.push(
        `${label}: o arquivo deve ser independente, sem imports ou require.`,
      );
    }
    Object.values(node).forEach(visit);
  }
  visit(file);
  if (code.trimEnd().split("\n").length > 160)
    problems.push(`${label}: use no máximo 160 linhas.`);
  return problems;
}

export function validateGeneratedContent(value: unknown): GeneratedContent {
  const parsed = generatedContentSchema.safeParse(value);
  if (!parsed.success) {
    throw new InvalidGeneratedContent(
      parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .slice(0, 6),
    );
  }
  const data = parsed.data;
  const issues = [
    ...checkCode(data.initialCode, data.filename, "Código inicial"),
    ...checkCode(
      data.referenceSolution,
      data.filename,
      "Solução de referência",
    ),
  ];
  if (data.initialCode.trim() === data.referenceSolution.trim())
    issues.push("A solução de referência deve refatorar o código inicial.");
  if (issues.length) throw new InvalidGeneratedContent(issues.slice(0, 6));
  return data;
}
