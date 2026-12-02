import { useEffect, useRef, useState } from "react";
import type {
  Exercise,
  HintResult,
  ReferenceSolution,
} from "../../../packages/contracts/src/index";
import { api } from "./api";
import {
  HintsPanel,
  ReferencePanel,
  ReferenceTeaser,
  RevealReferenceDialog,
  type ReferenceState,
} from "./ui";

function readHints(id: string): string[] {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(`faxininha:hints:${id}`) ?? "[]",
    );
    return Array.isArray(value) &&
      value.length <= 3 &&
      value.every((hint) => typeof hint === "string" && hint.length <= 500)
      ? value
      : [];
  } catch {
    return [];
  }
}
export function useExerciseHelp(
  exercise: Exercise,
  onShowReference: () => void,
) {
  const [hints, setHints] = useState(() => readHints(exercise.id));
  const [hintStatus, setHintStatus] = useState<"idle" | "loading" | "error">(
    "idle",
  );
  const [reference, setReference] = useState<ReferenceState>({
    kind: "closed",
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const hintController = useRef<AbortController | null>(null);
  const referenceController = useRef<AbortController | null>(null);
  const hintLock = useRef(false);
  const referenceLock = useRef(false);
  useEffect(
    () => () => {
      hintController.current?.abort();
      referenceController.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (reference.kind !== "open") return;
    const frame = requestAnimationFrame(() => {
      const panel = document.getElementById("fx-reference-panel");
      panel?.focus({ preventScroll: true });
      panel?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [reference]);
  async function requestHint() {
    if (hintLock.current || hints.length >= 3) return;
    hintLock.current = true;
    setHintStatus("loading");
    const controller = new AbortController();
    hintController.current = controller;
    try {
      const data = await api<HintResult>(
        `/exercises/${encodeURIComponent(exercise.id)}/hints`,
        {
          method: "POST",
          body: JSON.stringify({ level: hints.length + 1 }),
          signal: controller.signal,
        },
      );
      setHints(data.hints);
      setHintStatus("idle");
      try {
        localStorage.setItem(
          `faxininha:hints:${exercise.id}`,
          JSON.stringify(data.hints),
        );
      } catch {
        /* Keep hints for this visit. */
      }
    } catch {
      if (!controller.signal.aborted) setHintStatus("error");
    } finally {
      hintLock.current = false;
    }
  }
  async function reveal() {
    if (referenceLock.current) return;
    referenceLock.current = true;
    setConfirmOpen(false);
    setReference({ kind: "loading" });
    onShowReference();
    const controller = new AbortController();
    referenceController.current = controller;
    try {
      const { solution } = await api<{ solution: ReferenceSolution }>(
        `/exercises/${encodeURIComponent(exercise.id)}/reveal`,
        {
          method: "POST",
          body: JSON.stringify({ confirm: true }),
          signal: controller.signal,
        },
      );
      setReference({
        kind: "open",
        fileName: solution.filename,
        code: solution.code,
        notesKind:
          solution.explanationKind === "changes" ? "decisions" : "comparison",
        notes: solution.explanation.map(
          (item) => `${item.title}: ${item.description}`,
        ),
      });
    } catch {
      if (!controller.signal.aborted) setReference({ kind: "error" });
    } finally {
      referenceLock.current = false;
    }
  }
  return {
    help: (
      <div className="fx-stack">
        <HintsPanel
          opened={hints}
          status={hintStatus}
          onRequestNext={requestHint}
        />
        <ReferenceTeaser
          opened={reference.kind !== "closed"}
          onRequest={() => {
            if (reference.kind === "closed") setConfirmOpen(true);
            else {
              onShowReference();
              requestAnimationFrame(() =>
                document.getElementById("fx-reference-panel")?.scrollIntoView(),
              );
            }
          }}
        />
      </div>
    ),
    reference: <ReferencePanel state={reference} onRetry={reveal} />,
    dialog: (
      <RevealReferenceDialog
        open={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={reveal}
      />
    ),
  };
}
