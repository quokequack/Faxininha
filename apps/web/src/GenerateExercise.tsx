import { useEffect, useRef, useState } from "react";
import type {
  Capabilities,
  DailyUsage,
  Domain,
  Exercise,
  GenerationRequest,
} from "../../../packages/contracts/src/index";
import { api } from "./api";
import { quotaExhausted } from "./presentation";
import {
  GenerateExercisePanel,
  type GenerationState,
  type GenerationValues,
} from "./ui";

const domains: Record<Exclude<GenerationValues["context"], "">, Domain> = {
  orders: "pedidos",
  payments: "pagamentos",
  notifications: "notificacoes",
  inventory: "estoque",
};
export function GenerateExercise({
  capabilities,
  usage,
  onCreated,
  onSettled,
}: {
  capabilities: Capabilities | null;
  usage: DailyUsage | null;
  onCreated: (exercise: Exercise) => void;
  onSettled: () => void;
}) {
  const [values, setValues] = useState<GenerationValues>({
    topic: "clean-code",
    difficulty: "beginner",
    context: "orders",
  });
  const [operation, setOperation] = useState<GenerationState | null>(null);
  const controller = useRef<AbortController | null>(null);
  const lock = useRef(false);
  const identity = useRef<{ fingerprint: string; key: string } | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  let state: GenerationState = operation ?? { kind: "available" };
  if (!capabilities) state = { kind: "checking" };
  else if (!capabilities.generation.available) state = { kind: "unavailable" };
  else if (
    state.kind !== "generating" &&
    usage &&
    quotaExhausted(usage, "generation")
  )
    state = {
      kind: "quota",
      used: usage.generation.used,
      limit: usage.generation.limit,
      resetsAt: new Date(usage.resetsAt),
    };
  async function generate() {
    if (
      !capabilities?.generation.available ||
      lock.current ||
      !values.topic ||
      !values.difficulty ||
      !values.context ||
      quotaExhausted(usage, "generation")
    )
      return;
    const input: GenerationRequest = {
      focus: values.topic,
      difficulty:
        values.difficulty === "beginner" ? "Iniciante" : "Intermediário",
      domain: domains[values.context],
    };
    const fingerprint = JSON.stringify(input);
    if (identity.current?.fingerprint !== fingerprint)
      identity.current = { fingerprint, key: crypto.randomUUID() };
    const abort = new AbortController();
    controller.current = abort;
    const timeout = window.setTimeout(() => abort.abort("timeout"), 90000);
    lock.current = true;
    setOperation({ kind: "generating" });
    try {
      const data = await api<{ exercise: Exercise }>("/exercises", {
        method: "POST",
        body: JSON.stringify(input),
        signal: abort.signal,
        headers: { "Idempotency-Key": identity.current.key },
      });
      setOperation({ kind: "success" });
      onCreated(data.exercise);
    } catch (error) {
      if (abort.signal.reason === "timeout") setOperation({ kind: "timeout" });
      else if (!abort.signal.aborted)
        setOperation({
          kind: "error",
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível gerar o exercício.",
        });
    } finally {
      window.clearTimeout(timeout);
      lock.current = false;
      if (!abort.signal.aborted || abort.signal.reason === "timeout")
        onSettled();
    }
  }
  return (
    <GenerateExercisePanel
      state={state}
      values={values}
      onChange={(next) => {
        setValues(next);
        setOperation(null);
      }}
      onSubmit={generate}
    />
  );
}
