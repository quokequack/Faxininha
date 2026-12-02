/**
 * Tipos de apresentação usados pelos componentes.
 * Os nomes seguem o briefing; alinhe-os a packages/contracts/src/index.ts
 * (um mapeamento simples no app costuma bastar).
 */

export type Topic = "clean-code" | "srp" | "ocp" | "lsp" | "isp" | "dip";
export type Difficulty = "beginner" | "intermediate";
export type ExerciseContext =
  "orders" | "payments" | "notifications" | "inventory";
export type ExerciseOrigin = "library" | "generated";

export const topicLabel: Record<Topic, string> = {
  "clean-code": "Código limpo",
  srp: "SOLID · SRP",
  ocp: "SOLID · OCP",
  lsp: "SOLID · LSP",
  isp: "SOLID · ISP",
  dip: "SOLID · DIP",
};

/** Rótulos longos usados no formulário de geração. */
export const topicOptionLabel: Record<Topic, string> = {
  "clean-code": "Código limpo",
  srp: "SRP — Responsabilidade única",
  ocp: "OCP — Aberto / fechado",
  lsp: "LSP — Substituição de Liskov",
  isp: "ISP — Segregação de interfaces",
  dip: "DIP — Inversão de dependência",
};

export const difficultyLabel: Record<Difficulty, string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
};

export const contextLabel: Record<ExerciseContext, string> = {
  orders: "Pedidos e entregas",
  payments: "Pagamentos e descontos",
  notifications: "Notificações",
  inventory: "Controle de estoque",
};

export interface ExerciseSummary {
  id: string;
  title: string;
  description: string;
  topic: Topic;
  difficulty: Difficulty;
  fileName: string;
  /** Linhas do código inicial. */
  lineCount: number;
  origin: ExerciseOrigin;
}

export type SubjectFilter = "all" | "clean-code" | "solid";
export type DifficultyFilter = "all" | Difficulty;

export type AttemptStatus =
  "processing" | "completed" | "failed" | "interrupted";
export const attemptStatusLabel: Record<AttemptStatus, string> = {
  processing: "Em processamento",
  completed: "Concluída",
  failed: "Falhou",
  interrupted: "Interrompida",
};

/** "ai-review" = Revisão por IA; "review-guide" = Roteiro de revisão (sem IA). */
export type FeedbackKind = "ai-review" | "review-guide";
export const feedbackKindLabel: Record<FeedbackKind, string> = {
  "ai-review": "Revisão por IA",
  "review-guide": "Roteiro de revisão",
};

export type CriterionStatus = "improved" | "partial" | "revisit" | "unproven";
export const criterionStatusLabel: Record<CriterionStatus, string> = {
  improved: "Melhorou",
  partial: "Parcial",
  revisit: "Rever",
  unproven: "Não comprovado",
};

export interface FeedbackCriterion {
  title: string;
  explanation: string;
  /** Opcional: os modos sem IA podem omitir. */
  status?: CriterionStatus;
}

export interface FeedbackObservation {
  title: string;
  explanation: string;
  snippet?: string;
  /** Linhas do código enviado, ex.: [15] ou [12, 14]. */
  lines?: number[];
  suggestion?: string;
}

export interface Feedback {
  kind: FeedbackKind;
  /**
   * Sem IA configurada: "demo" (exercício fixo) ou "self-assessment" (exercício gerado).
   * Ausente = revisão individual por IA.
   */
  fallbackMode?: "demo" | "self-assessment";
  /** O código enviado é igual ao original. */
  unchangedFromOriginal?: boolean;
  summary: string;
  positives?: string[];
  criteria: FeedbackCriterion[];
  observations?: FeedbackObservation[];
  nextStep: string;
}

export interface AttemptSummary {
  id: string;
  number: number;
  exerciseTitle: string;
  topic: Topic;
  submittedAt: Date;
  status: AttemptStatus;
  feedbackKind?: FeedbackKind;
  errorMessage?: string;
}

export interface Quota {
  used: number;
  limit: number;
}

export interface QuotaSnapshot {
  generations: Quota;
  reviews: Quota;
  /** Próxima renovação (o dia de consumo é contado em UTC). */
  resetsAt: Date;
}
