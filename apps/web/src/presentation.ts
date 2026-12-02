import type {
  DailyUsage,
  ExerciseSummary,
  Feedback,
  ReviewStatus,
  SubmissionSummary,
} from "../../../packages/contracts/src/index";
import type {
  AttemptSummary,
  CriterionStatus,
  ExerciseSummary as UIExercise,
  Feedback as UIFeedback,
  QuotaSnapshot,
} from "./ui";

export function presentExercise(exercise: ExerciseSummary): UIExercise {
  return {
    id: exercise.id,
    title: exercise.title,
    description: exercise.description,
    topic: exercise.focus,
    difficulty:
      exercise.difficulty === "Iniciante" ? "beginner" : "intermediate",
    fileName: exercise.filename,
    lineCount: exercise.lineCount,
    origin: exercise.source === "openai" ? "generated" : "library",
  };
}
const criterionStatus: Record<ReviewStatus, CriterionStatus> = {
  improved: "improved",
  partial: "partial",
  needs_work: "revisit",
  uncertain: "unproven",
};
export function presentFeedback(
  feedback: Feedback,
  unchanged: boolean,
): UIFeedback {
  return {
    kind: feedback.mode === "ai" ? "ai-review" : "review-guide",
    fallbackMode:
      feedback.mode === "fixture"
        ? "demo"
        : feedback.mode === "checklist"
          ? "self-assessment"
          : undefined,
    unchangedFromOriginal: unchanged,
    summary: feedback.summary,
    positives: feedback.strengths,
    criteria: feedback.checkpoints.map((item) => ({
      title: item.title,
      explanation: item.description,
      status: item.status ? criterionStatus[item.status] : undefined,
    })),
    observations: feedback.findings?.map((item) => ({
      title: item.title,
      explanation: item.description,
      snippet: item.excerpt,
      lines:
        item.lineStart === item.lineEnd
          ? [item.lineStart]
          : [item.lineStart, item.lineEnd],
      suggestion: item.suggestion,
    })),
    nextStep: feedback.nextStep,
  };
}
export function presentAttempt(attempt: SubmissionSummary): AttemptSummary {
  return {
    id: attempt.id,
    number: attempt.attemptNumber,
    exerciseTitle: attempt.exerciseTitle,
    topic: attempt.focus,
    submittedAt: new Date(attempt.createdAt),
    status: attempt.status === "pending" ? "processing" : attempt.status,
    feedbackKind: attempt.feedbackMode
      ? attempt.feedbackMode === "ai"
        ? "ai-review"
        : "review-guide"
      : undefined,
    errorMessage: attempt.errorMessage ?? undefined,
  };
}
export function presentUsage(usage: DailyUsage): QuotaSnapshot {
  return {
    generations: usage.generation,
    reviews: usage.review,
    resetsAt: new Date(usage.resetsAt),
  };
}
export function quotaExhausted(
  usage: DailyUsage | null,
  kind: "generation" | "review",
) {
  return Boolean(
    usage &&
    Date.now() < new Date(usage.resetsAt).getTime() &&
    usage[kind].used >= usage[kind].limit,
  );
}
