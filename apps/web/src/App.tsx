import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react";
import {
  BookOpen,
  Braces,
  Check,
  CheckCheck,
  ChevronLeft,
  Code2,
  FileCode2,
  Info,
  LayoutGrid,
  LoaderCircle,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  focusLabels,
  reviewStatusLabels,
  type Exercise,
  type ExerciseSummary,
  type Capabilities,
  type SubmissionResult,
} from "../../../packages/contracts/src/index";
import { api, readDraft, writeDraft } from "./api";
import { GenerateExercise } from "./GenerateExercise";
import { ExerciseHelp } from "./ExerciseHelp";
import { Modal } from "./Modal";

const CodeEditor = lazy(() => import("./CodeEditor"));

function getExerciseId() {
  const match = window.location.hash.match(/^#\/exercises\/([^/]+)$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

function navigate(id?: string) {
  window.location.hash = id ? `/exercises/${encodeURIComponent(id)}` : "/";
  window.scrollTo({ top: 0 });
}

export function App() {
  const [selectedId, setSelectedId] = useState(getExerciseId);
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [catalogError, setCatalogError] = useState("");
  const [retry, setRetry] = useState(0);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [exerciseError, setExerciseError] = useState("");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api<Capabilities>("/capabilities", { signal: controller.signal })
      .then(setCapabilities)
      .catch(() => {
        if (!controller.signal.aborted)
          setCapabilities({
            generation: { available: false },
            review: { available: false },
          });
      });
    return () => controller.abort();
  }, [retry]);

  function onGenerated(created: Exercise) {
    setExercises((current) => [
      created,
      ...current.filter((item) => item.id !== created.id),
    ]);
    setExercise(created);
    navigate(created.id);
  }

  useEffect(() => {
    const handler = () => setSelectedId(getExerciseId());
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setCatalogError("");
    api<{ exercises: ExerciseSummary[] }>("/exercises", {
      signal: controller.signal,
    })
      .then((data) => setExercises(data.exercises))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setCatalogError(error.message);
      });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (!selectedId) {
      setExercise(null);
      return;
    }
    const controller = new AbortController();
    setExerciseError("");
    api<{ exercise: Exercise }>(
      `/exercises/${encodeURIComponent(selectedId)}`,
      { signal: controller.signal },
    )
      .then((data) => setExercise(data.exercise))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setExerciseError(error.message);
      });
    return () => controller.abort();
  }, [selectedId, retry]);

  useEffect(() => {
    document.title =
      selectedId && exercise?.id === selectedId
        ? `${exercise.title} — Faxininha`
        : "Faxininha — prática de refatoração";
  }, [exercise, selectedId]);

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#conteudo"
        onClick={(event) => {
          event.preventDefault();
          const content = document.getElementById("conteudo");
          content?.focus();
          content?.scrollIntoView();
        }}
      >
        Pular para o conteúdo
      </a>
      <aside className="sidebar">
        <a className="brand" href="#/" aria-label="Faxininha, início">
          <span className="brand-mark">
            <Braces size={22} />
          </span>
          faxininha<span className="brand-period">.</span>
        </a>
        <div className="sidebar-nav">
          <span className="nav-caption">SEU ESPAÇO DE PRÁTICA</span>
          <a
            href="#/"
            className="nav-item active"
            aria-current={!selectedId ? "page" : undefined}
          >
            <LayoutGrid size={18} /> Exercícios
          </a>
          <button className="nav-item" onClick={() => setAboutOpen(true)}>
            <BookOpen size={18} /> Como funciona
          </button>
        </div>
        <div className="sidebar-note">
          <Code2 size={22} />
          <p>
            Pequenas mudanças.
            <br />
            <strong>Código mais claro.</strong>
          </p>
          <span>Pratique no seu ritmo.</span>
        </div>
        <div className="sidebar-bottom">
          <span className="pilot-badge">PRIMEIRO PILOTO</span>
          <p>
            Exercícios fixos e geração por IA.
            <br />
            Pratique com critérios de revisão.
          </p>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <span>Prática de refatoração</span>
          <button className="text-button" onClick={() => setAboutOpen(true)}>
            <Info size={16} /> Sobre o piloto
          </button>
        </header>
        <main id="conteudo" tabIndex={-1}>
          {selectedId ? (
            exerciseError ? (
              <ErrorState
                message={exerciseError}
                onRetry={() => setRetry((value) => value + 1)}
                onBack={() => navigate()}
              />
            ) : exercise?.id === selectedId ? (
              <ExerciseWorkspace
                key={exercise.id}
                exercise={exercise}
                reviewAvailable={capabilities?.review?.available ?? false}
              />
            ) : (
              <LoadingState message="Abrindo exercício…" />
            )
          ) : catalogError ? (
            <ErrorState
              message={catalogError}
              onRetry={() => setRetry((value) => value + 1)}
            />
          ) : exercises.length ? (
            <Catalog
              exercises={exercises}
              capabilities={capabilities}
              onGenerated={onGenerated}
            />
          ) : (
            <LoadingState message="Carregando exercícios…" />
          )}
        </main>
        <footer className="footer">
          <span>Feito para aprender fazendo.</span>
          <span>TypeScript · Código limpo · SOLID</span>
        </footer>
      </div>

      {aboutOpen && (
        <Modal
          title="Um espaço para praticar"
          onClose={() => setAboutOpen(false)}
        >
          <p>
            Escolha um exercício, entenda as regras e refatore o código no
            editor. Seu rascunho é salvo neste navegador, quando o armazenamento
            local está disponível.
          </p>
          <ol className="about-steps">
            <li>Leia o comportamento esperado e os exemplos.</li>
            <li>Faça pequenas mudanças que melhorem a clareza.</li>
            <li>Envie uma tentativa e use o roteiro de revisão.</li>
          </ol>
          <div className="notice">
            <Info size={18} />
            <p>
              O catálogo oferece quatro exercícios fixos e novos exercícios
              gerados por IA quando o serviço estiver disponível. A sintaxe dos
              exercícios gerados é conferida, mas o código não é executado. Os
              roteiros orientam sua revisão e, quando configurada, a IA analisa
              a tentativa enviada. Você também pode abrir dicas progressivas e
              consultar uma solução comentada. A revisão é feita por leitura e
              não comprova que os testes passam. Os exercícios gerados são
              guardados no servidor. Suas tentativas não são armazenadas nele.
            </p>
          </div>
          <button
            className="button primary"
            onClick={() => setAboutOpen(false)}
          >
            Começar a praticar
          </button>
        </Modal>
      )}
    </div>
  );
}

function Catalog({
  exercises,
  capabilities,
  onGenerated,
}: {
  exercises: ExerciseSummary[];
  capabilities: Capabilities | null;
  onGenerated: (exercise: Exercise) => void;
}) {
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [query, setQuery] = useState("");
  const filtered = exercises.filter(
    (exercise) =>
      (category === "all" ||
        (category === "clean-code"
          ? exercise.focus === "clean-code"
          : exercise.focus !== "clean-code")) &&
      (difficulty === "all" || exercise.difficulty === difficulty) &&
      `${exercise.title} ${exercise.description} ${focusLabels[exercise.focus]}`
        .toLocaleLowerCase("pt-BR")
        .includes(query.toLocaleLowerCase("pt-BR")),
  );

  return (
    <div className="catalog page-enter">
      <div className="catalog-heading">
        <div>
          <div className="eyebrow">
            <span /> APRENDA NA PRÁTICA
          </div>
          <h1>
            Menos confusão.
            <br />
            <span>Mais código limpo.</span>
          </h1>
          <p>
            Um problema de cada vez. Refatore exemplos de código
            <br className="desktop-break" /> e desenvolva seu olhar para boas
            decisões.
          </p>
        </div>
        <div className="hero-symbol" aria-hidden="true">
          <Braces strokeWidth={1} />
          <div className="symbol-line" />
          <span>clareza começa aqui</span>
        </div>
      </div>
      <div className="workflow-strip">
        <div>
          <span className="step-circle">1</span>
          <span>Escolha um exercício</span>
        </div>
        <div>
          <span className="step-circle">2</span>
          <span>Refatore no editor</span>
        </div>
        <div>
          <span className="step-circle">3</span>
          <span>Revise sua abordagem</span>
        </div>
      </div>
      <GenerateExercise capabilities={capabilities} onCreated={onGenerated} />
      <section aria-labelledby="catalog-title">
        <div className="section-heading">
          <div>
            <h2 id="catalog-title">
              Encontre seu próximo desafio
              <span className="count-pill">{exercises.length}</span>
            </h2>
            <p>Comece pelo básico ou pratique um princípio SOLID.</p>
          </div>
          <label className="search-field">
            <Search size={17} />
            <span className="sr-only">Buscar exercícios</span>
            <input
              placeholder="Buscar exercício"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="filter-row">
          <div
            className="filter-tabs"
            role="group"
            aria-label="Filtrar por assunto"
          >
            {[
              ["all", "Todos"],
              ["clean-code", "Código limpo"],
              ["solid", "SOLID"],
            ].map(([value, label]) => (
              <button
                key={value}
                className={category === value ? "selected" : ""}
                aria-pressed={category === value}
                onClick={() => setCategory(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="difficulty-filter">
            Nível
            <select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
            >
              <option value="all">Todos os níveis</option>
              <option>Iniciante</option>
              <option>Intermediário</option>
            </select>
          </label>
        </div>
        <div className="exercise-grid">
          {filtered.map((exercise) => (
            <article className="exercise-card" key={exercise.id}>
              <div className="card-top">
                <span className="exercise-icon">
                  {exercise.focus === "clean-code" ? (
                    <Sparkles size={23} strokeWidth={1.6} />
                  ) : (
                    <Braces size={23} strokeWidth={1.6} />
                  )}
                </span>
                <div className="card-badges">
                  {exercise.source === "openai" && (
                    <span className="ai-badge">IA</span>
                  )}
                  <span className="level-badge">{exercise.difficulty}</span>
                </div>
              </div>
              <span className="topic-label">
                {exercise.focus === "clean-code"
                  ? "CÓDIGO LIMPO"
                  : `SOLID · ${exercise.focus.toUpperCase()}`}
              </span>
              <h3>
                <a href={`#/exercises/${exercise.id}`}>{exercise.title}</a>
              </h3>
              <p>{exercise.description}</p>
              <div className="card-bottom">
                <span>
                  <FileCode2 size={15} /> TypeScript{" "}
                  <span className="meta-divider" /> {exercise.lineCount} linhas
                </span>
                <a
                  className="card-action"
                  href={`#/exercises/${exercise.id}`}
                  aria-label={`Praticar: ${exercise.title}`}
                >
                  Praticar
                </a>
              </div>
            </article>
          ))}
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Search size={26} />
            <h3>Nenhum exercício encontrado</h3>
            <p>Tente outro termo ou ajuste os filtros.</p>
            <button
              className="button secondary"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setDifficulty("all");
              }}
            >
              Limpar filtros
            </button>
          </div>
        )}
      </section>
      <div className="catalog-note">
        <ShieldCheck size={20} />
        <p>
          <strong>O objetivo é melhorar o raciocínio.</strong> Existem várias
          boas soluções para o mesmo problema. Preserve o comportamento e busque
          clareza.
        </p>
      </div>
    </div>
  );
}

function ExerciseWorkspace({
  exercise,
  reviewAvailable,
}: {
  exercise: Exercise;
  reviewAvailable: boolean;
}) {
  const [code, setCode] = useState(
    () => readDraft(exercise.id) ?? exercise.initialCode,
  );
  const [original, setOriginal] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const feedbackRef = useRef<HTMLElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const submitLock = useRef(false);
  const submissionIdentity = useRef<{ code: string; key: string } | null>(null);

  useEffect(() => {
    setStorageAvailable(writeDraft(exercise.id, code));
  }, [exercise.id, code]);
  useEffect(() => () => controllerRef.current?.abort(), []);
  useEffect(() => {
    if (result) feedbackRef.current?.focus();
  }, [result]);

  async function submit() {
    if (submitLock.current) return;
    if (!code.trim()) {
      setError("Escreva algum código antes de enviar.");
      return;
    }
    const snapshot = code;
    if (submissionIdentity.current?.code !== snapshot)
      submissionIdentity.current = { code: snapshot, key: crypto.randomUUID() };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort("timeout"), 90000);
    controllerRef.current = controller;
    submitLock.current = true;
    setSubmitting(true);
    setError("");
    try {
      const data = await api<{ submission: SubmissionResult }>(
        `/exercises/${exercise.id}/submissions`,
        {
          method: "POST",
          body: JSON.stringify({ code: snapshot }),
          signal: controller.signal,
          headers: { "Idempotency-Key": submissionIdentity.current.key },
        },
      );
      setResult(data.submission);
      setSubmittedCode(snapshot);
      setAttemptCount((value) => value + 1);
    } catch (requestError) {
      if (controller.signal.reason === "timeout")
        setError(
          "A revisão demorou mais que o esperado. Tente enviar novamente.",
        );
      else if (!controller.signal.aborted)
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Não foi possível enviar a tentativa.",
        );
    } finally {
      submitLock.current = false;
      clearTimeout(timeout);
      if (!controller.signal.aborted || controller.signal.reason === "timeout")
        setSubmitting(false);
    }
  }

  return (
    <div className="workspace page-enter">
      <a href="#/" className="back-link">
        <ChevronLeft size={16} /> Todos os exercícios
      </a>
      <div className="workspace-heading">
        <div>
          <div className="workspace-tags">
            <span className="topic-label">
              {exercise.focus === "clean-code"
                ? "CÓDIGO LIMPO"
                : `SOLID · ${exercise.focus.toUpperCase()}`}
            </span>
            <span className="level-badge">{exercise.difficulty}</span>
          </div>
          <h1>{exercise.title}</h1>
          <p>
            {focusLabels[exercise.focus]} <span>·</span> TypeScript
          </p>
        </div>
        <span className="fixture-label">
          {exercise.source === "openai" ? (
            <>
              <Sparkles size={15} /> Gerado por IA · sintaxe conferida
            </>
          ) : (
            <>
              <Info size={15} /> Exercício fixo
            </>
          )}
        </span>
      </div>
      <ExerciseHelp exercise={exercise} />
      <div className="workbench">
        <section className="brief-panel" aria-labelledby="brief-title">
          <div className="panel-title">
            <BookOpen size={17} />
            <h2 id="brief-title">Seu desafio</h2>
          </div>
          <div className="brief-content">
            <p>{exercise.context}</p>
            <h3>Comportamento esperado</h3>
            <ul className="requirements">
              {exercise.requirements.map((requirement) => (
                <li key={requirement}>
                  <Check size={15} />
                  <span>{requirement}</span>
                </li>
              ))}
            </ul>
            <h3>Exemplos</h3>
            <div className="examples">
              {exercise.examples.map((example) => (
                <div className="example" key={example.input}>
                  <span>Entrada</span>
                  <code>{example.input}</code>
                  <span>Saída esperada</span>
                  <code>{example.output}</code>
                </div>
              ))}
            </div>
            <div className="brief-tip">
              <Info size={17} />
              <p>
                Faça uma mudança de cada vez. Você pode consultar o código
                original sem perder seu rascunho.
              </p>
            </div>
          </div>
        </section>
        <section className="editor-panel" aria-label="Área de refatoração">
          <div className="editor-toolbar">
            <div
              className="editor-tabs"
              role="group"
              aria-label="Versão do código"
            >
              <button
                className={!original ? "selected" : ""}
                aria-pressed={!original}
                onClick={() => setOriginal(false)}
              >
                <FileCode2 size={15} /> Seu código
              </button>
              <button
                className={original ? "selected" : ""}
                aria-pressed={original}
                onClick={() => setOriginal(true)}
              >
                Original
              </button>
            </div>
            <button
              className="icon-button"
              title="Restaurar código original"
              aria-label="Restaurar código original"
              onClick={() => setResetOpen(true)}
            >
              <RotateCcw size={16} />
            </button>
          </div>
          <div className="editor-file">
            <span>{exercise.filename}</span>
            <span>{original ? "Somente leitura" : "TypeScript"}</span>
          </div>
          <div className="editor-container">
            <EditorBoundary
              fallback={
                <FallbackEditor
                  code={original ? exercise.initialCode : code}
                  onChange={setCode}
                  readOnly={original}
                />
              }
            >
              <Suspense
                fallback={
                  <div className="editor-loading">
                    <LoaderCircle className="spin" size={20} /> Carregando
                    editor…
                  </div>
                }
              >
                <CodeEditor
                  key={original ? "original" : "draft"}
                  code={original ? exercise.initialCode : code}
                  onChange={setCode}
                  readOnly={original}
                  filename={`${exercise.id}/${exercise.filename}`}
                />
              </Suspense>
            </EditorBoundary>
          </div>
          <div className="editor-status">
            <span>{code.split("\n").length} linhas</span>
            <span>
              {storageAvailable ? (
                <>
                  <CheckCheck size={14} /> Rascunho salvo neste navegador
                </>
              ) : (
                "Armazenamento indisponível: copie seu rascunho"
              )}
            </span>
          </div>
          <div className="submit-area">
            <p>
              {reviewAvailable
                ? "Receba uma revisão por IA da tentativa."
                : "Revise os critérios após enviar."}
              <br />
              <strong>
                {reviewAvailable
                  ? "O código é enviado à OpenAI, sem execução."
                  : exercise.source === "openai"
                    ? "Revisão por IA indisponível neste ambiente."
                    : "O feedback deste piloto é demonstrativo."}
              </strong>
            </p>
            <button
              className="button primary"
              disabled={submitting || !code.trim() || code.length > 30000}
              onClick={submit}
            >
              {submitting ? (
                <LoaderCircle size={17} className="spin" />
              ) : (
                <Send size={17} />
              )}
              {submitting
                ? reviewAvailable
                  ? "Revisando…"
                  : "Enviando…"
                : result
                  ? "Enviar nova tentativa"
                  : "Enviar tentativa"}
            </button>
          </div>
          {submitting && reviewAvailable && (
            <p className="review-pending" role="status">
              Analisando a tentativa enviada. A revisão pode levar até um
              minuto; você pode continuar editando.
            </p>
          )}
          {code.length > 30000 && (
            <p className="inline-error" role="alert">
              O código deve ter até 30.000 caracteres.
            </p>
          )}
          {error && (
            <p className="inline-error" role="alert">
              {error} Seu rascunho continua no editor.
            </p>
          )}
        </section>
      </div>
      {result && (
        <section
          className="feedback-panel page-enter"
          ref={feedbackRef}
          tabIndex={-1}
          aria-labelledby="feedback-title"
        >
          <div className="feedback-heading">
            <div>
              <span className="topic-label">
                {result.feedback.mode === "ai"
                  ? "REVISÃO POR IA"
                  : "ROTEIRO DE REVISÃO"}
              </span>
              <h2 id="feedback-title">Um novo olhar para o seu código</h2>
            </div>
            <span className="level-badge">
              Tentativa {attemptCount} nesta visita
            </span>
          </div>
          <div className="notice">
            <Info size={18} />
            <p>{result.feedback.notice}</p>
          </div>
          {result.unchanged && (
            <p className="unchanged-note">
              Você enviou o código original sem alterações. Use os critérios
              abaixo para orientar sua primeira refatoração.
            </p>
          )}
          {submittedCode !== code && (
            <p className="unchanged-note">
              O código mudou desde o último envio. Envie uma nova tentativa
              quando terminar.
            </p>
          )}
          <p className="feedback-summary">{result.feedback.summary}</p>
          {Boolean(result.feedback.strengths?.length) && (
            <section className="review-strengths" aria-label="Pontos positivos">
              <h3>O que está bem encaminhado</h3>
              <ul>
                {result.feedback.strengths!.map((strength, index) => (
                  <li key={index}>
                    <Check size={15} />
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="checkpoint-grid">
            {result.feedback.checkpoints.map((checkpoint, index) => (
              <div className="checkpoint" key={checkpoint.title}>
                <span className="checkpoint-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3>{checkpoint.title}</h3>
                {checkpoint.status && (
                  <span className="review-status">
                    {reviewStatusLabels[checkpoint.status]}
                  </span>
                )}
                <p>{checkpoint.description}</p>
              </div>
            ))}
          </div>
          {Boolean(result.feedback.findings?.length) && (
            <section
              className="review-findings"
              aria-label="Observações sobre a tentativa"
            >
              <h3>O que observar na tentativa</h3>
              {result.feedback.findings!.map((finding, index) => (
                <article className="review-finding" key={index}>
                  <div>
                    <h4>{finding.title}</h4>
                    <span>
                      Linhas {finding.lineStart}–{finding.lineEnd} do código
                      enviado
                    </span>
                  </div>
                  <p>{finding.description}</p>
                  <pre>
                    <code>{finding.excerpt}</code>
                  </pre>
                  <p>
                    <strong>Próximo ajuste:</strong> {finding.suggestion}
                  </p>
                </article>
              ))}
            </section>
          )}
          <div className="next-step">
            <Code2 size={21} />
            <p>
              <strong>Experimente agora</strong>
              {result.feedback.nextStep}
            </p>
          </div>
        </section>
      )}
      {resetOpen && (
        <Modal
          title="Restaurar o código original?"
          onClose={() => setResetOpen(false)}
        >
          <p>
            Isso substitui o rascunho deste exercício. Copie suas alterações
            antes de continuar, caso queira guardá-las.
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setResetOpen(false)}
            >
              Continuar editando
            </button>
            <button
              className="button primary"
              onClick={() => {
                setCode(exercise.initialCode);
                setOriginal(false);
                setResetOpen(false);
              }}
            >
              Restaurar original
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

class EditorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* The plain editor preserves access to the draft. */
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function FallbackEditor({
  code,
  onChange,
  readOnly,
}: {
  code: string;
  onChange: (value: string) => void;
  readOnly: boolean;
}) {
  return (
    <div className="fallback-editor">
      <p>Editor simplificado: o editor avançado não pôde ser carregado.</p>
      <textarea
        aria-label={
          readOnly
            ? "Código original do exercício"
            : "Editor da sua refatoração"
        }
        value={code}
        readOnly={readOnly}
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function LoadingState({ message }: { message: string }) {
  return (
    <div className="loading-state" role="status">
      <LoaderCircle className="spin" size={24} />
      <p>{message}</p>
    </div>
  );
}
function ErrorState({
  message,
  onRetry,
  onBack,
}: {
  message: string;
  onRetry: () => void;
  onBack?: () => void;
}) {
  return (
    <div className="error-state" role="alert">
      <Info size={28} />
      <h1>Não foi possível abrir este conteúdo</h1>
      <p>{message}</p>
      <div>
        <button className="button primary" onClick={onRetry}>
          Tentar novamente
        </button>
        {onBack && (
          <button className="button secondary" onClick={onBack}>
            Voltar aos exercícios
          </button>
        )}
      </div>
    </div>
  );
}
