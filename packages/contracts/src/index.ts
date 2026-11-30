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
  mode: "fixture" | "checklist";
  notice: string;
  summary: string;
  checkpoints: { title: string; description: string }[];
  nextStep: string;
}

export const submissionSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, "Escreva algum código antes de enviar.")
      .max(30000, "O código deve ter até 30.000 caracteres."),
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
