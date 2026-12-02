import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  DailyUsage,
  Exercise,
  SubmissionResult,
} from "../../../packages/contracts/src/index";
import { ApiError, api, readDraft, writeDraft } from "./api";
import { FeedbackPanel } from "./FeedbackPanel";
import { useExerciseHelp } from "./ExerciseHelp";
import { presentExercise, quotaExhausted } from "./presentation";
import {
  BackLink,
  Badge,
  Button,
  DifficultyBadge,
  EditorFrame,
  EmptyState,
  LinkButton,
  Notice,
  OriginBadge,
  PageHeader,
  PracticeTabs,
  ProblemStatement,
  RestoreOriginalDialog,
  Spinner,
  SubmitBar,
  getSubmitBlock,
  topicLabel,
  type EditorView,
  type PracticeTab,
} from "./ui";
const CodeEditor = lazy(() => import("./CodeEditor"));

export function ExerciseWorkspace({
  exercise,
  reviewAvailable,
  usage,
  onUsageRefresh,
}: {
  exercise: Exercise;
  reviewAvailable: boolean;
  usage: DailyUsage | null;
  onUsageRefresh: () => void;
}) {
  const [code, setCode] = useState(
    () => readDraft(exercise.id) ?? exercise.initialCode,
  );
  const [view, setView] = useState<EditorView>("draft");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [failedSubmissionId, setFailedSubmissionId] = useState<string | null>(
    null,
  );
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [submittedCode, setSubmittedCode] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [simplified, setSimplified] = useState(false);
  const [tab, setTab] = useState<PracticeTab>("code");
  const [copyMessage, setCopyMessage] = useState("");
  const controllerRef = useRef<AbortController | null>(null);
  const submitLock = useRef(false);
  const identity = useRef<{ code: string; key: string } | null>(null);
  const help = useExerciseHelp(exercise, () => setTab("code"));
  const uiExercise = presentExercise(exercise);
  const exhausted = reviewAvailable && quotaExhausted(usage, "review");
  const block = getSubmitBlock(code, submitting, exhausted);
  useEffect(() => {
    setStorageAvailable(writeDraft(exercise.id, code));
  }, [exercise.id, code]);
  useEffect(() => () => controllerRef.current?.abort(), []);

  async function submit() {
    if (submitLock.current || getSubmitBlock(code, submitting, exhausted))
      return;
    const snapshot = code;
    if (identity.current?.code !== snapshot)
      identity.current = { code: snapshot, key: crypto.randomUUID() };
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort("timeout"), 90000);
    controllerRef.current = controller;
    submitLock.current = true;
    setSubmitting(true);
    setError("");
    setFailedSubmissionId(null);
    try {
      const data = await api<{ submission: SubmissionResult }>(
        `/exercises/${encodeURIComponent(exercise.id)}/submissions`,
        {
          method: "POST",
          body: JSON.stringify({ code: snapshot }),
          signal: controller.signal,
          headers: { "Idempotency-Key": identity.current.key },
        },
      );
      setResult(data.submission);
      setSubmittedCode(snapshot);
      setTab("feedback");
    } catch (failure) {
      if (failure instanceof ApiError && failure.submissionId)
        setFailedSubmissionId(failure.submissionId);
      if (controller.signal.reason === "timeout")
        setError(
          "A revisão demorou mais que o esperado. Tente enviar novamente.",
        );
      else if (!controller.signal.aborted)
        setError(
          failure instanceof Error
            ? failure.message
            : "Não foi possível enviar a tentativa.",
        );
    } finally {
      submitLock.current = false;
      window.clearTimeout(timeout);
      if (
        !controller.signal.aborted ||
        controller.signal.reason === "timeout"
      ) {
        setSubmitting(false);
        onUsageRefresh();
      }
    }
  }
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyMessage("Rascunho copiado.");
    } catch {
      setCopyMessage(
        "Não foi possível copiar automaticamente. Selecione o código no editor e copie.",
      );
    }
  }
  const feedback = result ? (
    <FeedbackPanel result={result} code={code} submittedCode={submittedCode} />
  ) : (
    <EmptyState title="O feedback aparece aqui">
      Envie uma tentativa para receber uma revisão da abordagem ou um roteiro de
      autoavaliação.
    </EmptyState>
  );
  return (
    <div className="fx-stack practice-page">
      <PageHeader
        title={exercise.title}
        back={<BackLink href="#/">Todos os exercícios</BackLink>}
        meta={
          <>
            <Badge>{topicLabel[exercise.focus]}</Badge>
            <DifficultyBadge level={uiExercise.difficulty} />
            <OriginBadge origin={uiExercise.origin} />
            <span>TypeScript</span>
            {exercise.source === "openai" && (
              <span>Sintaxe conferida · comportamento não comprovado</span>
            )}
          </>
        }
        actions={
          <LinkButton
            variant="secondary"
            href={`#/history?exerciseId=${encodeURIComponent(exercise.id)}`}
          >
            Histórico deste exercício
          </LinkButton>
        }
      />
      <PracticeTabs
        value={tab}
        onChange={setTab}
        panels={{
          statement: (
            <ProblemStatement
              context={exercise.context}
              requirements={exercise.requirements}
              examples={exercise.examples.map((item) => ({
                call: item.input,
                expected: item.output,
              }))}
            />
          ),
          help: help.help,
          code: (
            <div className="fx-stack">
              <EditorFrame
                fileName={exercise.filename}
                view={view}
                onViewChange={setView}
                onRestoreRequest={() => setResetOpen(true)}
                lineCount={code.split("\n").length}
                saveState={storageAvailable ? "saved" : "unavailable"}
                simplified={simplified}
                onCopyDraft={copyDraft}
              >
                <div className="editor-container">
                  <EditorBoundary
                    onFailure={() => setSimplified(true)}
                    fallback={
                      <textarea
                        className="fallback-editor"
                        aria-label={
                          view === "original"
                            ? "Código original do exercício"
                            : "Editor da sua refatoração"
                        }
                        readOnly={view === "original"}
                        spellCheck={false}
                        value={
                          view === "original" ? exercise.initialCode : code
                        }
                        onChange={(event) => setCode(event.target.value)}
                      />
                    }
                  >
                    <Suspense
                      fallback={
                        <div className="editor-loading" role="status">
                          <Spinner />
                          Carregando editor…
                        </div>
                      }
                    >
                      <CodeEditor
                        key={view}
                        code={view === "original" ? exercise.initialCode : code}
                        onChange={setCode}
                        readOnly={view === "original"}
                        filename={`${exercise.id}/${exercise.filename}`}
                      />
                    </Suspense>
                  </EditorBoundary>
                </div>
              </EditorFrame>
              {copyMessage && <Notice role="status">{copyMessage}</Notice>}
              <SubmitBar
                hasResult={Boolean(result)}
                block={block}
                charCount={code.length}
                aiEnabled={reviewAvailable}
                onSubmit={submit}
                quotaMessage={
                  <>
                    O limite diário compartilhado de revisões foi atingido.
                    {usage &&
                      ` Renovação em ${new Date(usage.resetsAt).toLocaleString("pt-BR")}.`}{" "}
                    <a href="#/history">Consultar limites</a>
                  </>
                }
              />
              {submitting && reviewAvailable && (
                <Notice tone="info" role="status">
                  <Spinner /> Analisando a tentativa enviada. A revisão pode
                  levar até um minuto; você pode continuar editando.
                </Notice>
              )}
              {error && (
                <Notice
                  tone="danger"
                  role="alert"
                  actions={
                    failedSubmissionId ? (
                      <LinkButton
                        variant="secondary"
                        href={`#/history/${encodeURIComponent(failedSubmissionId)}`}
                      >
                        Abrir tentativa salva
                      </LinkButton>
                    ) : undefined
                  }
                >
                  {error} Seu rascunho continua no editor.
                  {result && " O feedback anterior foi mantido."}
                </Notice>
              )}
              {help.reference}
            </div>
          ),
          feedback,
        }}
      />
      <RestoreOriginalDialog
        open={resetOpen}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          setCode(exercise.initialCode);
          setView("draft");
          setResetOpen(false);
        }}
      />
      {help.dialog}
    </div>
  );
}
class EditorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
