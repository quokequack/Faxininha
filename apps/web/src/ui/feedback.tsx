import type { ReactNode } from "react";
import { CodeView } from "./code";
import {
  IconArrowRight,
  IconCheck,
  IconInfo,
  IconPencil,
  IconSparkle,
} from "./icons";
import {
  Badge,
  Card,
  CriterionBadge,
  Eyebrow,
  Notice,
  Spinner,
} from "./primitives";
import { feedbackKindLabel, type Feedback } from "./types";

export interface FeedbackPanelProps {
  feedback: Feedback;
  attemptNumber: number;
  /** O rascunho mudou depois do envio (só na página de prática). */
  editedSinceSubmit?: boolean;
  /** Uma nova revisão está em andamento (o feedback exibido continua o anterior). */
  reviewingAttempt?: number | null;
  /** Falha da revisão mais recente; mostra o erro sem trocar o feedback anterior. */
  failure?: {
    attemptNumber: number;
    message: string;
    historyHref?: string;
    onRetry?: () => void;
  } | null;
  /** Link para a tentativa salva (página de prática). */
  historyHref?: string;
  /** Texto auxiliar no cabeçalho (ex.: "Resultado salvo"). */
  headerNote?: ReactNode;
  headingLevel?: "h2" | "h3";
}

/**
 * Feedback da tentativa. Usado na prática e no detalhe do histórico.
 * Nunca apresenta o comportamento como comprovado nem cita testes executados.
 */
export function FeedbackPanel({
  feedback,
  attemptNumber,
  editedSinceSubmit,
  reviewingAttempt,
  failure,
  historyHref,
  headerNote,
  headingLevel = "h2",
}: FeedbackPanelProps) {
  const H = headingLevel;
  const isAi = feedback.kind === "ai-review" && !feedback.fallbackMode;
  return (
    <Card
      aria-labelledby="fx-feedback-title"
      aria-live="polite"
      className="fx-stack fx-stack--lg fx-feedback"
    >
      <div className="fx-row fx-row--wrap">
        <H id="fx-feedback-title" className="fx-card__title fx-card__title--lg">
          Feedback da tentativa #{attemptNumber}
        </H>
        {isAi ? (
          <Badge tone="inverse" icon={<IconSparkle size={14} />}>
            {feedbackKindLabel["ai-review"]}
          </Badge>
        ) : (
          <Badge tone="outline">{feedbackKindLabel["review-guide"]}</Badge>
        )}
        {headerNote && (
          <span className="fx-text-muted fx-text-sm">{headerNote}</span>
        )}
        {historyHref && (
          <a href={historyHref} className="fx-text-link fx-push-right">
            Ver tentativa #{attemptNumber} no histórico
          </a>
        )}
      </div>

      {reviewingAttempt != null && (
        <Notice
          tone="info"
          role="status"
          icon={<Spinner />}
          title={`Revisando a tentativa #${reviewingAttempt}…`}
        >
          Você pode continuar editando. O resultado vai corresponder ao código
          enviado.
        </Notice>
      )}

      {failure && (
        <Notice
          tone="danger"
          role="alert"
          title={`A revisão da tentativa #${failure.attemptNumber} falhou.`}
          actions={
            (failure.onRetry || failure.historyHref) && (
              <>
                {failure.onRetry && (
                  <button
                    type="button"
                    className="fx-btn fx-btn--primary fx-btn--sm"
                    onClick={failure.onRetry}
                  >
                    <span>Tentar enviar de novo</span>
                  </button>
                )}
                {failure.historyHref && (
                  <a
                    className="fx-btn fx-btn--secondary fx-btn--sm"
                    href={failure.historyHref}
                  >
                    <span>Ver tentativa #{failure.attemptNumber} salva</span>
                  </a>
                )}
              </>
            )
          }
        >
          {failure.message} Seu rascunho está intacto e o feedback anterior foi
          mantido.
        </Notice>
      )}

      {feedback.fallbackMode === "demo" && (
        <Notice tone="warning" title="Feedback demonstrativo.">
          A revisão por IA não está configurada. Este texto é o mesmo para todas
          as tentativas e não analisa o seu código.
        </Notice>
      )}
      {feedback.fallbackMode === "self-assessment" && (
        <Notice tone="warning" title="Roteiro de autoavaliação.">
          Sem análise individual do código. Não consome cota de revisão.
        </Notice>
      )}
      {feedback.unchangedFromOriginal && (
        <Notice tone="info" title="O código enviado é igual ao original.">
          Use os critérios abaixo como roteiro para a primeira refatoração.
        </Notice>
      )}
      {editedSinceSubmit && (
        <Notice tone="neutral" icon={<IconPencil />}>
          Você editou o código depois do envio. Este feedback se refere à versão
          enviada na tentativa #{attemptNumber}.
        </Notice>
      )}

      {isAi && (
        <p className="fx-feedback__scope">
          <IconInfo size={16} />
          <span>
            <strong>Alcance da avaliação:</strong> a IA leu o código enviado.
            Nada foi executado e nenhum teste foi rodado; a preservação do
            comportamento não está comprovada.
          </span>
        </p>
      )}

      <section className="fx-stack fx-stack--xs">
        <Eyebrow>Resumo</Eyebrow>
        <p className="fx-feedback__summary">{feedback.summary}</p>
      </section>

      {feedback.positives && feedback.positives.length > 0 && (
        <section
          className="fx-stack fx-stack--sm"
          aria-label="Pontos positivos"
        >
          <Eyebrow>Pontos positivos</Eyebrow>
          <ul className="fx-checklist">
            {feedback.positives.map((p) => (
              <li key={p}>
                <IconCheck size={18} />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="fx-stack fx-stack--sm">
        <Eyebrow>Critérios de revisão</Eyebrow>
        <ul className="fx-criteria">
          {feedback.criteria.map((c) => (
            <li key={c.title} className="fx-criterion">
              <div className="fx-criterion__head">
                <strong>{c.title}</strong>
                {c.status && <CriterionBadge status={c.status} />}
              </div>
              <p>{c.explanation}</p>
            </li>
          ))}
        </ul>
      </section>

      {feedback.observations && feedback.observations.length > 0 && (
        <section
          className="fx-stack fx-stack--sm"
          aria-label="Observações sobre a tentativa"
        >
          <Eyebrow>Observações específicas</Eyebrow>
          {feedback.observations.map((o) => (
            <article key={o.title} className="fx-observation">
              <div className="fx-observation__head">
                <div className="fx-row fx-row--between fx-row--wrap">
                  <strong>{o.title}</strong>
                  {o.lines && o.lines.length > 0 && (
                    <span className="fx-mono fx-text-sm fx-text-muted">
                      {o.lines.length === 1
                        ? `linha ${o.lines[0]}`
                        : `linhas ${o.lines[0]}–${o.lines[o.lines.length - 1]}`}{" "}
                      do código enviado
                    </span>
                  )}
                </div>
                <p>{o.explanation}</p>
              </div>
              {o.snippet && (
                <CodeView
                  code={o.snippet}
                  startLine={o.lines?.[0] ?? 1}
                  size="sm"
                  label={`Trecho: ${o.title}`}
                />
              )}
              {o.suggestion && (
                <div className="fx-observation__suggestion">
                  <strong>Sugestão:</strong> <span>{o.suggestion}</span>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      <div className="fx-next-step">
        <IconArrowRight size={20} />
        <div>
          <strong>Próximo passo</strong>
          <span>{feedback.nextStep}</span>
        </div>
      </div>
    </Card>
  );
}
