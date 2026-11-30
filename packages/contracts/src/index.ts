import { z } from "zod";

export const focusSchema = z.enum([
  "clean-code",
  "srp",
  "ocp",
  "lsp",
  "isp",
  "dip",
]);
export type Focus = z.infer<typeof focusSchema>;
export const difficultySchema = z.enum(["Iniciante", "Intermediário"]);
export type Difficulty = z.infer<typeof difficultySchema>;
export const domainSchema = z.enum([
  "pedidos",
  "pagamentos",
  "notificacoes",
  "estoque",
]);
export type Domain = z.infer<typeof domainSchema>;
export const domainLabels: Record<Domain, string> = {
  pedidos: "Pedidos e entregas",
  pagamentos: "Pagamentos e descontos",
  notificacoes: "Notificações",
  estoque: "Controle de estoque",
};
export const generationRequestSchema = z
  .object({
    focus: focusSchema,
    difficulty: difficultySchema,
    domain: domainSchema,
  })
  .strict();
export type GenerationRequest = z.infer<typeof generationRequestSchema>;
export interface Capabilities {
  generation: { available: boolean };
  review: { available: boolean };
}

export interface ExerciseSummary {
  id: string;
  title: string;
  description: string;
  focus: Focus;
  difficulty: Difficulty;
  filename: string;
  lineCount: number;
  source: "fixture" | "openai";
}

export interface Exercise extends ExerciseSummary {
  context: string;
  requirements: string[];
  examples: { input: string; output: string }[];
  initialCode: string;
}

export interface Feedback {
  mode: "fixture" | "checklist" | "ai";
  notice: string;
  summary: string;
  checkpoints: { title: string; description: string; status?: ReviewStatus }[];
  nextStep: string;
  strengths?: string[];
  findings?: ReviewFinding[];
}

export type ReviewStatus = "improved" | "partial" | "needs_work" | "uncertain";
export const reviewStatusLabels: Record<ReviewStatus, string> = {
  improved: "Melhorou",
  partial: "Parcial",
  needs_work: "Rever",
  uncertain: "Não comprovado",
};
export interface ReviewFinding {
  title: string;
  description: string;
  suggestion: string;
  lineStart: number;
  lineEnd: number;
  excerpt: string;
}
export interface HintResult {
  hints: string[];
  total: number;
}
export interface ReferenceSolution {
  filename: string;
  code: string;
  explanation: { title: string; description: string }[];
  explanationKind: "changes" | "checklist";
}
export const hintRequestSchema = z
  .object({ level: z.number().int().min(1).max(3) })
  .strict();
export const revealRequestSchema = z
  .object({ confirm: z.literal(true) })
  .strict();

export const submissionSchema = z
  .object({
    code: z
      .string()
      .min(1, "Escreva algum código antes de enviar.")
      .max(30000, "O código deve ter até 30.000 caracteres.")
      .refine(
        (code) => code.trim().length > 0,
        "Escreva algum código antes de enviar.",
      ),
  })
  .strict();

export interface SubmissionResult {
  id: string;
  exerciseId: string;
  submittedAt: string;
  unchanged: boolean;
  feedback: Feedback;
}

export const focusLabels: Record<Focus, string> = {
  "clean-code": "Código limpo",
  srp: "Responsabilidade única",
  ocp: "Aberto / fechado",
  lsp: "Substituição de Liskov",
  isp: "Segregação de interfaces",
  dip: "Inversão de dependência",
};
