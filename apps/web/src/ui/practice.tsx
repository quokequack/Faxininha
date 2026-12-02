import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { CodeView } from "./code";
import {
  IconAlert,
  IconBulb,
  IconCheck,
  IconEye,
  IconInfo,
  IconSend,
} from "./icons";
import {
  Badge,
  Button,
  Card,
  Eyebrow,
  Notice,
  Skeleton,
  cx,
} from "./primitives";

/* ---------- Enunciado ---------- */

export interface ProblemExample {
  call: string;
  expected: string;
}

export function ProblemStatement({
  context,
  requirements,
  examples = [],
  headingLevel = "h2",
}: {
  context: string;
  requirements: string[];
  examples?: ProblemExample[];
  headingLevel?: "h2" | "h3";
}) {
  const H = headingLevel;
  return (
    <Card aria-labelledby="fx-statement" className="fx-stack">
      <H id="fx-statement" className="fx-card__title">
        Enunciado
      </H>
      <p className="fx-statement__context">{context}</p>
      <div className="fx-stack fx-stack--sm">
        <Eyebrow>Comportamento esperado</Eyebrow>
        <ul className="fx-bullets">
          {requirements.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>
      {examples.length > 0 && (
        <div className="fx-stack fx-stack--sm">
          <Eyebrow>{examples.length > 1 ? "Exemplos" : "Exemplo"}</Eyebrow>
          {examples.map((ex) => (
            <div key={ex.call} className="fx-example">
              <code>{ex.call}</code>
              <span className="fx-example__arrow">deve retornar</span>
              <code>
                <strong>{ex.expected}</strong>
              </code>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ---------- Dicas progressivas ---------- */

export interface HintsPanelProps {
  /** Textos das dicas já abertas, em ordem. */
  opened: string[];
  total?: number;
  status?: "idle" | "loading" | "error";
  onRequestNext: () => void;
}

export function HintsPanel({
  opened,
  total = 3,
  status = "idle",
  onRequestNext,
}: HintsPanelProps) {
  const next = opened.length + 1;
  const done = opened.length >= total;
  return (
    <Card aria-labelledby="fx-hints" className="fx-stack">
      <div className="fx-row fx-row--between">
        <h2 id="fx-hints" className="fx-card__title fx-row">
          <IconBulb size={20} />
          Dicas
        </h2>
        <span className="fx-text-muted fx-text-sm">
          {opened.length} de {total} abertas
        </span>
      </div>
      {opened.length > 0 && (
        <ol
          className="fx-hints"
          aria-label="Dicas reveladas"
          aria-live="polite"
        >
          {opened.map((h, i) => (
            <li key={i} className="fx-hint">
              <strong className="fx-hint__n">
                {i + 1}/{total}
              </strong>
              <span>{h}</span>
            </li>
          ))}
        </ol>
      )}
      {status === "loading" && (
        <Notice tone="info" role="status" icon={false}>
          Buscando a dica {next}…
        </Notice>
      )}
      {status === "error" && (
        <Notice tone="danger" role="alert">
          Não foi possível abrir a dica {next}. Seu rascunho não foi alterado.
        </Notice>
      )}
      {done ? (
        <p className="fx-done">
          <IconCheck size={16} />
          Todas as dicas abertas
        </p>
      ) : (
        <Button
          variant="secondary"
          onClick={onRequestNext}
          loading={status === "loading"}
          className="fx-self-start"
        >
          {status === "error"
            ? `Tentar dica ${next} de novo`
            : `Pedir dica ${next} de ${total}`}
        </Button>
      )}
      <p className="fx-text-muted fx-text-xs">
        As dicas abertas ficam guardadas neste navegador.
      </p>
    </Card>
  );
}

/* ---------- Solução de referência ---------- */

export type ReferenceState =
  | { kind: "closed" }
  | { kind: "loading" }
  | { kind: "error" }
  | {
      kind: "open";
      fileName: string;
      code: string;
      /** "decisions" = explicações das mudanças; "comparison" = critérios genéricos (exercícios antigos). */
      notesKind: "decisions" | "comparison";
      notes: string[];
    };

/** Cartão lateral com a ação "Ver solução de referência". */
export function ReferenceTeaser({
  opened,
  onRequest,
  panelId = "fx-reference-panel",
}: {
  opened: boolean;
  onRequest: () => void;
  panelId?: string;
}) {
  return (
    <Card aria-labelledby="fx-ref-teaser" className="fx-stack">
      <h2 id="fx-ref-teaser" className="fx-card__title">
        Solução de referência
      </h2>
      <p className="fx-text-secondary fx-text-md">
        Uma das refatorações possíveis, com as decisões explicadas. Consultar
        não altera seu rascunho.
      </p>
      {opened ? (
        <a
          href={`#${panelId}`}
          className="fx-text-link"
          onClick={(event) => {
            event.preventDefault();
            onRequest();
          }}
        >
          Referência aberta abaixo do editor
        </a>
      ) : (
        <Button
          variant="secondary"
          icon={<IconEye />}
          onClick={onRequest}
          className="fx-self-start"
        >
          Ver solução de referência
        </Button>
      )}
    </Card>
  );
}

export function ReferencePanel({
  state,
  onRetry,
  onCollapse,
  id = "fx-reference-panel",
}: {
  state: ReferenceState;
  onRetry: () => void;
  onCollapse?: () => void;
  id?: string;
}) {
  if (state.kind === "closed") return null;
  return (
    <section
      id={id}
      tabIndex={-1}
      className="fx-card fx-card--default fx-card--pad-none fx-reference"
      aria-labelledby={`${id}-title`}
    >
      <div className="fx-reference__head">
        <div className="fx-stack fx-stack--xs">
          <h2 id={`${id}-title`} className="fx-card__title">
            Solução de referência
            {state.kind === "open" && (
              <>
                {" "}
                · <span className="fx-mono">{state.fileName}</span>
              </>
            )}
          </h2>
          <p className="fx-text-secondary fx-text-md">
            Uma possibilidade entre várias válidas. Ela não foi executada; seu
            rascunho continua no editor.
          </p>
        </div>
        {onCollapse && state.kind === "open" && (
          <Button variant="secondary" size="sm" onClick={onCollapse}>
            Recolher
          </Button>
        )}
      </div>
      {state.kind === "loading" && (
        <div
          className="fx-reference__body"
          role="status"
          aria-label="Carregando a referência"
        >
          <Skeleton lines={5} height={10} dark />
        </div>
      )}
      {state.kind === "error" && (
        <div className="fx-reference__body">
          <Notice
            tone="danger"
            role="alert"
            actions={
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Tentar novamente
              </Button>
            }
          >
            Não foi possível carregar a referência. Seu rascunho continua no
            editor.
          </Notice>
        </div>
      )}
      {state.kind === "open" && (
        <>
          <CodeView
            code={state.code}
            size="sm"
            label={`Referência ${state.fileName}`}
          />
          <div className="fx-reference__body fx-stack fx-stack--sm">
            {state.notesKind === "decisions" ? (
              <Eyebrow>Decisões desta refatoração</Eyebrow>
            ) : (
              <Badge tone="info">Critérios de comparação</Badge>
            )}
            {state.notesKind === "comparison" && (
              <p className="fx-text-secondary fx-text-md">
                Esta referência não traz explicações das mudanças. Use estes
                critérios gerais para comparar com o seu código:
              </p>
            )}
            <ul className="fx-bullets">
              {state.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

/* ---------- Envio de tentativa ---------- */

export const MAX_SUBMISSION_CHARS = 30_000;

export type SubmitBlock = "empty" | "too-long" | "in-flight" | "quota" | null;

export function getSubmitBlock(
  code: string,
  inFlight: boolean,
  quotaExhausted: boolean,
): SubmitBlock {
  if (inFlight) return "in-flight";
  if (!code.trim()) return "empty";
  if (code.length > MAX_SUBMISSION_CHARS) return "too-long";
  if (quotaExhausted) return "quota";
  return null;
}

export interface SubmitBarProps {
  /** Já houve um resultado nesta sessão → "Enviar nova tentativa". */
  hasResult: boolean;
  block: SubmitBlock;
  charCount?: number;
  /** Mensagem de limite (com data de renovação já formatada). */
  quotaMessage?: ReactNode;
  /** Sem IA configurada, o aviso da OpenAI não se aplica. */
  aiEnabled?: boolean;
  onSubmit: () => void;
}

export function SubmitBar({
  hasResult,
  block,
  charCount,
  quotaMessage,
  aiEnabled = true,
  onSubmit,
}: SubmitBarProps) {
  const inFlight = block === "in-flight";
  return (
    <Card aria-label="Enviar tentativa" padding="sm" className="fx-submit">
      <div className="fx-submit__row">
        <p className="fx-submit__notice">
          <IconInfo size={18} />
          {aiEnabled ? (
            <span>
              Ao enviar, o código vai para revisão por IA na{" "}
              <strong>OpenAI</strong>. A aplicação <strong>não executa</strong>{" "}
              o código e não comprova que o comportamento foi preservado.
            </span>
          ) : (
            <span>
              A revisão por IA não está configurada. Você recebe um roteiro de
              revisão, sem análise individual do código.
            </span>
          )}
        </p>
        <Button
          size="lg"
          icon={<IconSend />}
          loading={inFlight}
          disabled={block !== null}
          onClick={onSubmit}
        >
          {inFlight
            ? "Enviando…"
            : hasResult
              ? "Enviar nova tentativa"
              : "Enviar tentativa"}
        </Button>
      </div>
      {block === "empty" && (
        <p className="fx-submit__reason">
          Escreva algum código antes de enviar.
        </p>
      )}
      {block === "too-long" && (
        <p className="fx-submit__reason">
          O rascunho tem {charCount?.toLocaleString("pt-BR")} caracteres. O
          limite é {MAX_SUBMISSION_CHARS.toLocaleString("pt-BR")}; reduza para
          enviar.
        </p>
      )}
      {block === "in-flight" && (
        <p className="fx-submit__reason">
          Novo envio bloqueado até este terminar. Você pode continuar editando.
        </p>
      )}
      {block === "quota" && (
        <Notice tone="warning" role="alert" icon={<IconAlert />}>
          {quotaMessage}
        </Notice>
      )}
    </Card>
  );
}

/* ---------- Abas do celular ---------- */

export type PracticeTab = "statement" | "code" | "help" | "feedback";

export interface PracticeTabsProps {
  value: PracticeTab;
  onChange: (tab: PracticeTab) => void;
  panels: Record<PracticeTab, ReactNode>;
  idPrefix?: string;
}

const TAB_LABEL: Record<PracticeTab, string> = {
  statement: "Enunciado",
  code: "Código",
  help: "Ajuda",
  feedback: "Feedback",
};
const TAB_ORDER: PracticeTab[] = ["statement", "code", "help", "feedback"];

/**
 * Abas da prática no celular. Todos os painéis ficam montados (hidden),
 * então o editor e o rascunho não são desmontados ao trocar de aba.
 */
export function PracticeTabs({
  value,
  onChange,
  panels,
  idPrefix = "fx-practice",
}: PracticeTabsProps) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = TAB_ORDER.indexOf(value);
    let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % TAB_ORDER.length;
    if (e.key === "ArrowLeft")
      n = (i - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    if (e.key === "Home") n = 0;
    if (e.key === "End") n = TAB_ORDER.length - 1;
    if (n >= 0) {
      e.preventDefault();
      onChange(TAB_ORDER[n]);
      refs.current[TAB_ORDER[n]]?.focus();
    }
  }
  return (
    <div className="fx-tabs">
      <div
        role="tablist"
        aria-label="Áreas da prática"
        className="fx-tabs__list"
        onKeyDown={onKeyDown}
      >
        {TAB_ORDER.map((t) => (
          <button
            key={t}
            ref={(el) => {
              refs.current[t] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${t}`}
            aria-controls={`${idPrefix}-panel-${t}`}
            aria-selected={value === t}
            tabIndex={value === t ? 0 : -1}
            className={cx("fx-tabs__tab")}
            onClick={() => onChange(t)}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>
      {TAB_ORDER.map((t) => (
        <div
          key={t}
          role="tabpanel"
          id={`${idPrefix}-panel-${t}`}
          aria-labelledby={`${idPrefix}-tab-${t}`}
          hidden={value !== t}
          className="fx-tabs__panel"
        >
          {panels[t]}
        </div>
      ))}
    </div>
  );
}

/** Layout desktop da prática: coluna de enunciado/ajuda + coluna de trabalho. */
export function PracticeLayout({
  aside,
  children,
}: {
  aside: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="fx-practice">
      <div
        className="fx-practice__aside"
        aria-label="Enunciado e ajuda"
        role="complementary"
      >
        {aside}
      </div>
      <div className="fx-practice__work">{children}</div>
    </div>
  );
}
