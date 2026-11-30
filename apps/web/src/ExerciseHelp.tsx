import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCheck,
  Info,
  Lightbulb,
  LoaderCircle,
} from "lucide-react";
import type {
  Exercise,
  HintResult,
  ReferenceSolution,
} from "../../../packages/contracts/src/index";
import { api } from "./api";
import { Modal } from "./Modal";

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

export function ExerciseHelp({ exercise }: { exercise: Exercise }) {
  const [hints, setHints] = useState(() => readHints(exercise.id));
  const [hintPending, setHintPending] = useState(false);
  const [solutionPending, setSolutionPending] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [solution, setSolution] = useState<ReferenceSolution | null>(null);
  const hintController = useRef<AbortController | null>(null);
  const solutionController = useRef<AbortController | null>(null);
  const hintLock = useRef(false);
  const solutionLock = useRef(false);
  const solutionRef = useRef<HTMLElement>(null);
  useEffect(
    () => () => {
      hintController.current?.abort();
      solutionController.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (solution) solutionRef.current?.focus();
  }, [solution]);

  async function requestHint() {
    if (hintLock.current || hints.length >= 3) return;
    hintLock.current = true;
    setHintPending(true);
    setError("");
    const controller = new AbortController();
    hintController.current = controller;
    try {
      const data = await api<HintResult>(`/exercises/${exercise.id}/hints`, {
        method: "POST",
        body: JSON.stringify({ level: hints.length + 1 }),
        signal: controller.signal,
      });
      setHints(data.hints);
      try {
        localStorage.setItem(
          `faxininha:hints:${exercise.id}`,
          JSON.stringify(data.hints),
        );
      } catch {
        /* Hints remain available during this visit. */
      }
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          failure instanceof Error
            ? failure.message
            : "Não foi possível abrir a dica.",
        );
    } finally {
      hintLock.current = false;
      if (!controller.signal.aborted) setHintPending(false);
    }
  }

  async function reveal() {
    if (solutionLock.current) return;
    solutionLock.current = true;
    setConfirmOpen(false);
    setSolutionPending(true);
    setError("");
    const controller = new AbortController();
    solutionController.current = controller;
    try {
      const data = await api<{ solution: ReferenceSolution }>(
        `/exercises/${exercise.id}/reveal`,
        {
          method: "POST",
          body: JSON.stringify({ confirm: true }),
          signal: controller.signal,
        },
      );
      setSolution(data.solution);
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          failure instanceof Error
            ? failure.message
            : "Não foi possível consultar a solução.",
        );
    } finally {
      solutionLock.current = false;
      if (!controller.signal.aborted) setSolutionPending(false);
    }
  }

  return (
    <section className="exercise-help" aria-labelledby="help-title">
      <div className="help-toolbar">
        <div>
          <h2 id="help-title">
            <Lightbulb size={18} /> Precisa de uma direção?
          </h2>
          <p>Abra uma dica por vez e experimente antes de continuar.</p>
        </div>
        <div className="help-actions">
          <button
            className="button secondary"
            onClick={requestHint}
            disabled={hintPending || hints.length >= 3}
          >
            {hintPending ? (
              <LoaderCircle size={16} className="spin" />
            ) : (
              <Lightbulb size={16} />
            )}
            {hintPending
              ? "Abrindo dica…"
              : hints.length >= 3
                ? "Todas as dicas abertas"
                : `Pedir dica ${hints.length + 1} de 3`}
          </button>
          <button
            className="text-button"
            onClick={() => setConfirmOpen(true)}
            disabled={solutionPending || Boolean(solution)}
          >
            {solutionPending ? (
              <LoaderCircle size={16} className="spin" />
            ) : solution ? (
              <CheckCheck size={16} />
            ) : (
              <BookOpen size={16} />
            )}
            {solutionPending
              ? "Buscando solução…"
              : solution
                ? "Solução consultada"
                : "Ver solução de referência"}
          </button>
        </div>
      </div>
      {hints.length > 0 && (
        <ol
          className="hint-list"
          aria-label="Dicas reveladas"
          aria-live="polite"
        >
          {hints.map((hint, index) => (
            <li key={index}>
              <span>Dica {index + 1}</span>
              <p>{hint}</p>
            </li>
          ))}
        </ol>
      )}
      {error && (
        <p className="inline-error" role="alert">
          {error} Seu rascunho foi preservado.
        </p>
      )}
      {solution && (
        <section
          className="reference-panel"
          ref={solutionRef}
          tabIndex={-1}
          aria-labelledby="reference-title"
        >
          <div className="reference-heading">
            <div>
              <span className="topic-label">
                UMA POSSIBILIDADE DE REFATORAÇÃO
              </span>
              <h2 id="reference-title">Solução de referência</h2>
            </div>
            <span className="level-badge">{solution.filename}</span>
          </div>
          <div className="notice">
            <Info size={17} />
            <p>
              Compare as decisões com sua tentativa. Há outras soluções válidas.
              Seu rascunho continua no editor; esta referência não foi executada
              pela aplicação.
            </p>
          </div>
          <pre
            className="reference-code"
            tabIndex={0}
            aria-label="Código da solução de referência"
          >
            <code>{solution.code}</code>
          </pre>
          <h3>
            {solution.explanationKind === "changes"
              ? "As decisões desta referência"
              : "Critérios para comparar esta referência"}
          </h3>
          {solution.explanationKind === "checklist" && (
            <p className="reference-legacy">
              Este exercício foi criado antes dos comentários de solução. Os
              critérios abaixo ajudam a comparar as alternativas.
            </p>
          )}
          <div className="checkpoint-grid">
            {solution.explanation.map((item, index) => (
              <div className="checkpoint" key={index}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      {confirmOpen && (
        <Modal
          title="Consultar a solução de referência?"
          onClose={() => setConfirmOpen(false)}
        >
          <p>
            Você verá o código refatorado e seus comentários. Seu rascunho será
            mantido para que possa comparar as decisões e continuar praticando.
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setConfirmOpen(false)}
            >
              Continuar tentando
            </button>
            <button className="button primary" onClick={reveal}>
              Consultar solução
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
