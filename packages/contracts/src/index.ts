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
export type Difficulty = "Iniciante" | "Intermediário";

export interface ExerciseSummary {
  id: string;
  title: string;
  description: string;
  focus: Focus;
  difficulty: Difficulty;
  filename: string;
  lineCount: number;
}

export interface Exercise extends ExerciseSummary {
  context: string;
  requirements: string[];
  examples: { input: string; output: string }[];
  initialCode: string;
}

export interface Feedback {
  mode: "fixture";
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
