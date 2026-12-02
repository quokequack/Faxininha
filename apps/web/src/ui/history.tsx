import type { ReactNode } from "react";
import { IconAlert, IconClock, IconRefresh, IconUsers } from "./icons";
import {
  AttemptStatusBadge,
  Button,
  Card,
  EmptyState,
  Meter,
  Notice,
  SelectField,
  Spinner,
  cx,
} from "./primitives";
import {
  feedbackKindLabel,
  topicLabel,
  type AttemptSummary,
  type QuotaSnapshot,
} from "./types";

const fmt = (d: Date) =>
  d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** Aviso fixo do topo do histórico. */
export function SharedHistoryNotice() {
  return (
    <p className="fx-shared-notice">
      <IconUsers size={20} />
      <span>
        <strong>Este histórico é compartilhado.</strong> Todas as pessoas que
        acessam esta instalação veem as tentativas enviadas aqui, com o código e
        o resultado. Não há contas nem identificação de quem enviou.
      </span>
    </p>
  );
}

export interface HistoryToolbarProps {
  exercises: Array<{ id: string; title: string }>;
  exerciseId: string | "all";
  onExerciseChange: (id: string | "all") => void;
  total: number;
  onRefresh: () => void;
  refreshing?: boolean;
}

export function HistoryToolbar({
  exercises,
  exerciseId,
  onExerciseChange,
  total,
  onRefresh,
  refreshing,
}: HistoryToolbarProps) {
  return (
    <div className="fx-history-toolbar">
      <SelectField<string>
        className="fx-history-toolbar__filter"
        label="Exercício"
        value={exerciseId}
        onValueChange={onExerciseChange}
        options={[
          { value: "all", label: "Todos os exercícios" },
          ...exercises.map((e) => ({ value: e.id, label: e.title })),
        ]}
      />
      <Button
        variant="secondary"
        icon={<IconRefresh size={16} />}
        loading={refreshing}
        onClick={onRefresh}
      >
        Atualizar
      </Button>
      <p className="fx-history-toolbar__count">
        <strong>
          {total} {total === 1 ? "tentativa" : "tentativas"}
        </strong>{" "}
        encontradas
      </p>
    </div>
  );
}

/** Mostrado quando há tentativas em processamento (a lista se atualiza sozinha). */
export function AutoRefreshNotice({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <Notice tone="info" role="status" icon={<Spinner size={15} />}>
      {count === 1
        ? "1 tentativa em processamento."
        : `${count} tentativas em processamento.`}{" "}
      A lista se atualiza sozinha até o resultado chegar.
    </Notice>
  );
}

export function AttemptRow({
  attempt,
  href,
  formatDateTime = fmt,
}: {
  attempt: AttemptSummary;
  href: string;
  formatDateTime?: (d: Date) => string;
}) {
  const kind =
    attempt.status === "processing"
      ? "Aguardando revisão"
      : attempt.feedbackKind
        ? feedbackKindLabel[attempt.feedbackKind]
        : "Sem resultado";
  return (
    <li>
      <a href={href} className="fx-attempt">
        <span className="fx-attempt__n">#{attempt.number}</span>
        <span className="fx-attempt__main">
          <strong>{attempt.exerciseTitle}</strong>
          <span className="fx-attempt__meta">
            <span>{topicLabel[attempt.topic]}</span>
            <time dateTime={attempt.submittedAt.toISOString()}>
              {formatDateTime(attempt.submittedAt)}
            </time>
            <span>{kind}</span>
          </span>
        </span>
        <AttemptStatusBadge status={attempt.status} />
        {attempt.errorMessage && (
          <span className="fx-attempt__error">{attempt.errorMessage}</span>
        )}
      </a>
    </li>
  );
}

export function AttemptList({ children }: { children: ReactNode }) {
  return <ul className="fx-attempt-list">{children}</ul>;
}

export function Pagination({
  from,
  to,
  total,
  onPrev,
  onNext,
  pageSize = 20,
  disabled,
}: {
  from: number;
  to: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  pageSize?: number;
  disabled?: boolean;
}) {
  return (
    <nav aria-label="Paginação" className="fx-pagination">
      <Button
        variant="secondary"
        disabled={disabled || from <= 1}
        onClick={onPrev}
      >
        Anterior
      </Button>
      <span className="fx-text-secondary fx-text-md">
        Mostrando {from}–{to} de {total} · {pageSize} por página
      </span>
      <Button
        variant="secondary"
        disabled={disabled || to >= total}
        onClick={onNext}
      >
        Próximas
      </Button>
    </nav>
  );
}

export function EmptyHistory({
  filteredExerciseTitle,
  catalogHref,
  onShowAll,
}: {
  filteredExerciseTitle?: string;
  catalogHref: string;
  onShowAll?: () => void;
}) {
  return (
    <EmptyState
      title="Nenhuma tentativa salva"
      actions={
        <>
          <a className="fx-btn fx-btn--primary fx-btn--md" href={catalogHref}>
            <span>Ir ao catálogo</span>
          </a>
          {filteredExerciseTitle && onShowAll && (
            <Button variant="secondary" onClick={onShowAll}>
              Ver todos os exercícios
            </Button>
          )}
        </>
      }
    >
      {filteredExerciseTitle
        ? `Ainda não há tentativas para “${filteredExerciseTitle}”. Outros exercícios podem ter tentativas.`
        : "Ainda não há tentativas nesta instalação. Escolha um exercício para começar."}
    </EmptyState>
  );
}

/* ---------- Limites compartilhados de IA ---------- */

export function QuotaPanel({
  quota,
  onRefresh,
  formatDateTime = fmt,
  compact,
}: {
  quota: QuotaSnapshot;
  onRefresh?: () => void;
  formatDateTime?: (d: Date) => string;
  compact?: boolean;
}) {
  const reviewsLeft = quota.reviews.limit - quota.reviews.used;
  const gensLeft = quota.generations.limit - quota.generations.used;
  return (
    <Card
      as="aside"
      aria-labelledby="fx-quota"
      className={cx("fx-stack fx-stack--lg", compact && "fx-quota--compact")}
    >
      <div className="fx-row fx-row--between">
        <h2 id="fx-quota" className="fx-card__title">
          Limites compartilhados de IA
        </h2>
        {onRefresh && (
          <Button
            variant="secondary"
            size="sm"
            icon={<IconRefresh size={14} />}
            onClick={onRefresh}
          >
            Atualizar
          </Button>
        )}
      </div>
      <div className="fx-stack fx-stack--xs">
        <Meter
          label="Gerações hoje"
          used={quota.generations.used}
          limit={quota.generations.limit}
        />
        <QuotaLeft left={gensLeft} limit={quota.generations.limit} />
      </div>
      <div className="fx-stack fx-stack--xs">
        <Meter
          label="Revisões hoje"
          used={quota.reviews.used}
          limit={quota.reviews.limit}
        />
        <QuotaLeft left={reviewsLeft} limit={quota.reviews.limit} />
      </div>
      <p className="fx-quota__reset">
        <IconClock size={18} />
        <span>
          As cotas renovam em <strong>{formatDateTime(quota.resetsAt)}</strong>{" "}
          (horário do seu navegador).
        </span>
      </p>
      {!compact && (
        <ul className="fx-bullets fx-text-sm">
          <li>O dia de consumo é contado em UTC.</li>
          <li>As cotas valem para toda a instalação, não por pessoa.</li>
          <li>Pedidos aceitos que falham também podem consumir cota.</li>
          <li>Roteiros de revisão sem IA não consomem cota.</li>
        </ul>
      )}
    </Card>
  );
}

function QuotaLeft({ left, limit }: { left: number; limit: number }) {
  if (left <= 0)
    return (
      <span className="fx-quota__left fx-quota__left--out">
        <IconAlert size={14} />
        Limite atingido
      </span>
    );
  if (left / limit <= 0.2)
    return (
      <span className="fx-quota__left fx-quota__left--warn">
        <IconAlert size={14} />
        {left} restantes · perto do limite
      </span>
    );
  return <span className="fx-quota__left">{left} restantes</span>;
}

/* ---------- Detalhe da tentativa ---------- */

/** Enunciado congelado no momento do envio, expansível. */
export function SubmittedStatement({
  context,
  requirements,
}: {
  context: string;
  requirements: string[];
}) {
  return (
    <details className="fx-card fx-card--default fx-card--pad-md fx-details">
      <summary className="fx-details__summary">
        Enunciado no momento do envio
      </summary>
      <div className="fx-stack fx-stack--sm fx-details__body">
        <p>{context}</p>
        <ul className="fx-bullets">
          {requirements.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>
    </details>
  );
}

export function AttemptFailureNotice({
  status,
  message,
}: {
  status: "failed" | "interrupted";
  message?: string;
}) {
  return (
    <Notice
      tone="danger"
      role="alert"
      title={
        status === "failed"
          ? "A revisão não foi concluída."
          : "A operação ficou sem conclusão."
      }
    >
      {message ?? ""} O código enviado está salvo e você pode continuar a partir
      dele.
    </Notice>
  );
}

/** Painel lateral "Retomar daqui". */
export function ResumeCard({
  onResume,
  storageError,
}: {
  onResume: () => void;
  storageError?: boolean;
}) {
  return (
    <Card aria-labelledby="fx-resume" className="fx-stack">
      <h2 id="fx-resume" className="fx-card__title">
        Retomar daqui
      </h2>
      <p className="fx-text-secondary fx-text-md">
        O código desta tentativa vira o rascunho do exercício e a prática abre
        em seguida. Se houver outro rascunho neste navegador, pedimos
        confirmação antes. Esta tentativa não muda.
      </p>
      <Button variant="secondary" block onClick={onResume}>
        Continuar a partir desta tentativa
      </Button>
      {storageError && (
        <Notice tone="warning" role="alert">
          Este navegador não conseguiu salvar o rascunho. Copie o código enviado
          e cole no editor para continuar.
        </Notice>
      )}
    </Card>
  );
}

/** Informação secundária: modelo, versão do prompt, solicitações. */
export function TechnicalDetails({
  model,
  promptVersion,
  requests,
}: {
  model?: string;
  promptVersion?: string;
  requests?: number;
}) {
  if (!model && !promptVersion && requests == null) return null;
  return (
    <Card
      variant="dashed"
      aria-labelledby="fx-tech"
      className="fx-stack fx-stack--sm"
    >
      <h2 id="fx-tech" className="fx-eyebrow">
        Detalhes técnicos
      </h2>
      <dl className="fx-dl">
        {model && (
          <>
            <dt>Modelo</dt>
            <dd>{model}</dd>
          </>
        )}
        {promptVersion && (
          <>
            <dt>Prompt</dt>
            <dd>{promptVersion}</dd>
          </>
        )}
        {requests != null && (
          <>
            <dt>Solicitações</dt>
            <dd>{requests}</dd>
          </>
        )}
      </dl>
    </Card>
  );
}
