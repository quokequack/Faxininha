import type { ReactNode } from "react";
import {
  IconArrowRight,
  IconBook,
  IconSearch,
  IconSparkle,
  IconCheck,
} from "./icons";
import {
  Badge,
  Button,
  EmptyState,
  LinkButton,
  Notice,
  SegmentedControl,
  SelectField,
  Spinner,
  TextField,
} from "./primitives";
import {
  contextLabel,
  difficultyLabel,
  topicLabel,
  topicOptionLabel,
  type Difficulty,
  type DifficultyFilter,
  type ExerciseContext,
  type ExerciseSummary,
  type SubjectFilter,
  type Topic,
} from "./types";

/* ---------- Abertura do catálogo ---------- */

export function CatalogIntro() {
  const steps: Array<[string, string]> = [
    ["Escolha um exercício", "Da biblioteca ou gerado por IA."],
    ["Refatore", "Preserve o resultado, melhore a forma."],
    ["Revise a abordagem", "Leia o feedback e tente de novo."],
  ];
  return (
    <div className="fx-intro">
      <p className="fx-intro__eyebrow">Prática de refatoração em TypeScript</p>
      <h1 className="fx-display">
        Pegue um código que funciona e deixe-o mais claro.
      </h1>
      <p className="fx-intro__lead">
        Exercícios curtos de código limpo e princípios SOLID. Você refatora no
        navegador, pede dicas quando travar e recebe uma revisão da sua
        abordagem. Sem cadastro.
      </p>
      <ol className="fx-intro__steps">
        {steps.map(([t, d], i) => (
          <li key={t} className="fx-intro__step">
            <span className="fx-intro__n">
              {String(i + 1).padStart(2, "0")}
            </span>
            <strong>{t}</strong>
            <span>{d}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- Cartão de exercício ---------- */

export function DifficultyBadge({ level }: { level: Difficulty }) {
  return (
    <Badge
      tone="neutral"
      icon={
        <span className="fx-level" aria-hidden="true" data-level={level}>
          <span />
          <span />
          <span />
        </span>
      }
    >
      {difficultyLabel[level]}
    </Badge>
  );
}

export function OriginBadge({ origin }: { origin: ExerciseSummary["origin"] }) {
  return origin === "generated" ? (
    <Badge tone="inverse" icon={<IconSparkle size={14} />}>
      Gerado por IA
    </Badge>
  ) : (
    <Badge tone="outline" icon={<IconBook size={14} />}>
      Biblioteca
    </Badge>
  );
}

export function ExerciseCard({
  exercise,
  href,
}: {
  exercise: ExerciseSummary;
  href: string;
}) {
  return (
    <li className="fx-card fx-card--default fx-card--pad-md fx-exercise">
      <div className="fx-exercise__tags">
        <Badge tone="neutral">{topicLabel[exercise.topic]}</Badge>
        <DifficultyBadge level={exercise.difficulty} />
      </div>
      <div className="fx-exercise__text">
        <h3 className="fx-exercise__title">{exercise.title}</h3>
        <p className="fx-exercise__desc">{exercise.description}</p>
      </div>
      <div className="fx-exercise__meta">
        <span>{exercise.fileName}</span>
        <span>TypeScript</span>
        <span>{exercise.lineCount} linhas</span>
      </div>
      <div className="fx-exercise__footer">
        <OriginBadge origin={exercise.origin} />
        <LinkButton
          href={href}
          aria-label={`Praticar: ${exercise.title}`}
          iconEnd={<IconArrowRight size={16} />}
        >
          Praticar
        </LinkButton>
      </div>
    </li>
  );
}

export function ExerciseGrid({ children }: { children: ReactNode }) {
  return <ul className="fx-exercise-grid">{children}</ul>;
}

/* ---------- Busca e filtros ---------- */

export interface CatalogFiltersProps {
  query: string;
  onQueryChange: (q: string) => void;
  subject: SubjectFilter;
  onSubjectChange: (s: SubjectFilter) => void;
  difficulty: DifficultyFilter;
  onDifficultyChange: (d: DifficultyFilter) => void;
}

export function CatalogFilters(p: CatalogFiltersProps) {
  return (
    <div
      role="search"
      className="fx-card fx-card--default fx-card--pad-sm fx-filters"
    >
      <TextField
        className="fx-filters__search"
        label="Buscar"
        type="search"
        placeholder="Título, descrição ou assunto"
        value={p.query}
        onChange={(e) => p.onQueryChange(e.target.value)}
        leadingIcon={<IconSearch size={18} />}
      />
      <SegmentedControl<SubjectFilter>
        label="Assunto"
        showLabel
        value={p.subject}
        onChange={p.onSubjectChange}
        options={[
          { value: "all", label: "Todos" },
          { value: "clean-code", label: "Código limpo" },
          { value: "solid", label: "SOLID" },
        ]}
      />
      <SelectField<DifficultyFilter>
        className="fx-filters__level"
        label="Dificuldade"
        value={p.difficulty}
        onValueChange={p.onDifficultyChange}
        options={[
          { value: "all", label: "Todos os níveis" },
          { value: "beginner", label: "Iniciante" },
          { value: "intermediate", label: "Intermediário" },
        ]}
      />
    </div>
  );
}

/** Busca sem resultados (diferente de biblioteca vazia). */
export function NoExercisesFound({ onClear }: { onClear: () => void }) {
  return (
    <EmptyState
      icon={<IconSearch size={36} />}
      title="Nenhum exercício encontrado"
      actions={
        <Button variant="secondary" onClick={onClear}>
          Limpar filtros
        </Button>
      }
    >
      Nenhum exercício combina a busca com os filtros escolhidos. Tente outro
      termo, escolha Todos em assunto ou Todos os níveis em dificuldade.
    </EmptyState>
  );
}

export function EmptyLibrary({ onGenerate }: { onGenerate?: () => void }) {
  return (
    <EmptyState
      title="A biblioteca está vazia"
      actions={
        onGenerate && <Button onClick={onGenerate}>Gerar exercício</Button>
      }
    >
      Ainda não há exercícios nesta instalação. Gere o primeiro escolhendo
      assunto, dificuldade e contexto.
    </EmptyState>
  );
}

/** Filtro aplicado no cliente: busca + assunto + dificuldade combinados. */
export function filterExercises(
  list: ExerciseSummary[],
  query: string,
  subject: SubjectFilter,
  difficulty: DifficultyFilter,
) {
  const q = query.trim().toLocaleLowerCase("pt-BR");
  return list.filter((e) => {
    const text =
      `${e.title} ${e.description} ${topicLabel[e.topic]}`.toLocaleLowerCase(
        "pt-BR",
      );
    const okQ = !q || text.includes(q);
    const okS =
      subject === "all" ||
      (subject === "clean-code"
        ? e.topic === "clean-code"
        : e.topic !== "clean-code");
    const okD = difficulty === "all" || e.difficulty === difficulty;
    return okQ && okS && okD;
  });
}

/* ---------- Geração de exercício ---------- */

export type GenerationState =
  | { kind: "checking" }
  | { kind: "available" }
  | { kind: "generating" }
  | { kind: "success" }
  | { kind: "unavailable" }
  | { kind: "error"; message?: string }
  | { kind: "timeout" }
  | { kind: "quota"; used: number; limit: number; resetsAt: Date };

export interface GenerationValues {
  topic: Topic | "";
  difficulty: Difficulty | "";
  context: ExerciseContext | "";
}

export interface GenerateExercisePanelProps {
  state: GenerationState;
  values: GenerationValues;
  onChange: (values: GenerationValues) => void;
  onSubmit: () => void;
  formatDateTime?: (d: Date) => string;
}

const defaultFormat = (d: Date) =>
  d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

const badgeFor: Record<GenerationState["kind"], ReactNode> = {
  checking: (
    <Badge tone="inverse" icon={<Spinner size={13} />}>
      Verificando…
    </Badge>
  ),
  available: (
    <Badge tone="inverse" icon={<IconCheck size={13} />}>
      Disponível
    </Badge>
  ),
  generating: (
    <Badge tone="inverse" icon={<Spinner size={13} />}>
      Gerando
    </Badge>
  ),
  success: (
    <Badge tone="inverse" icon={<IconCheck size={13} />}>
      Pronto
    </Badge>
  ),
  unavailable: <Badge tone="inverse">Indisponível</Badge>,
  error: <Badge tone="danger">Erro</Badge>,
  timeout: <Badge tone="danger">Tempo esgotado</Badge>,
  quota: <Badge tone="warn">Limite atingido</Badge>,
};

/** Painel preto do catálogo com os três campos obrigatórios. */
export function GenerateExercisePanel({
  state,
  values,
  onChange,
  onSubmit,
  formatDateTime = defaultFormat,
}: GenerateExercisePanelProps) {
  const locked =
    state.kind === "checking" ||
    state.kind === "generating" ||
    state.kind === "success" ||
    state.kind === "unavailable" ||
    state.kind === "quota";
  const incomplete = !values.topic || !values.difficulty || !values.context;
  const retry = state.kind === "error" || state.kind === "timeout";

  return (
    <section
      className="fx-card fx-card--inverse fx-card--pad-lg fx-generate"
      aria-labelledby="fx-gen-title"
    >
      <div className="fx-generate__head">
        <h2 id="fx-gen-title" className="fx-generate__title">
          Gerar um exercício novo
        </h2>
        {badgeFor[state.kind]}
      </div>
      <p className="fx-generate__lead">
        Escolha o assunto, a dificuldade e o contexto. A IA cria o código
        inicial, o enunciado, as dicas e uma referência.
      </p>
      <form
        className="fx-generate__form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!locked && !incomplete) onSubmit();
        }}
      >
        <SelectField<Topic | "">
          tone="dark"
          label="Assunto"
          required
          disabled={locked}
          value={values.topic}
          onValueChange={(topic) => onChange({ ...values, topic })}
          options={[
            { value: "", label: "Escolha um assunto" },
            ...(Object.keys(topicOptionLabel) as Topic[]).map((t) => ({
              value: t,
              label: topicOptionLabel[t],
            })),
          ]}
        />
        <div className="fx-generate__pair">
          <SelectField<Difficulty | "">
            tone="dark"
            label="Dificuldade"
            required
            disabled={locked}
            value={values.difficulty}
            onValueChange={(difficulty) => onChange({ ...values, difficulty })}
            options={[
              { value: "", label: "Escolha" },
              { value: "beginner", label: "Iniciante" },
              { value: "intermediate", label: "Intermediário" },
            ]}
          />
          <SelectField<ExerciseContext | "">
            tone="dark"
            label="Contexto"
            required
            disabled={locked}
            value={values.context}
            onValueChange={(context) => onChange({ ...values, context })}
            options={[
              { value: "", label: "Escolha" },
              ...(Object.keys(contextLabel) as ExerciseContext[]).map((c) => ({
                value: c,
                label: contextLabel[c],
              })),
            ]}
          />
        </div>
        <Button
          type="submit"
          variant="inverse"
          size="lg"
          block
          loading={state.kind === "generating"}
          disabled={locked || incomplete}
        >
          {state.kind === "generating"
            ? "Gerando exercício…"
            : retry
              ? "Tentar novamente"
              : "Gerar exercício"}
        </Button>
      </form>
      <GenerationMessage state={state} formatDateTime={formatDateTime} />
    </section>
  );
}

function GenerationMessage({
  state,
  formatDateTime,
}: {
  state: GenerationState;
  formatDateTime: (d: Date) => string;
}) {
  switch (state.kind) {
    case "checking":
      return (
        <p role="status" className="fx-generate__note">
          Consultando se a geração está disponível…
        </p>
      );
    case "available":
      return (
        <p className="fx-generate__note">
          Pode levar até um minuto. Conferimos a sintaxe do código gerado, mas
          isso não valida o comportamento dele.
        </p>
      );
    case "generating":
      return (
        <p role="status" className="fx-generate__note">
          A criação pode levar até um minuto. Ao terminar, o exercício entra na
          biblioteca e a página de prática abre sozinha.
        </p>
      );
    case "success":
      return (
        <Notice tone="inverse" role="status" title="Exercício criado.">
          Ele entrou na biblioteca com o selo Gerado por IA. Abrindo a prática…
        </Notice>
      );
    case "unavailable":
      return (
        <Notice
          tone="inverse"
          title="A geração por IA não está disponível nesta instalação."
        >
          Os exercícios da biblioteca, as dicas, as referências e o histórico
          continuam funcionando.
        </Notice>
      );
    case "error":
      return (
        <Notice tone="danger" role="alert" title="Não foi possível gerar.">
          {state.message ?? "O serviço respondeu com erro."} Suas escolhas foram
          mantidas.
        </Notice>
      );
    case "timeout":
      return (
        <Notice
          tone="danger"
          role="alert"
          title="A geração passou de um minuto e foi cancelada."
        >
          Suas escolhas foram mantidas. Esse pedido pode ter consumido cota.
        </Notice>
      );
    case "quota":
      return (
        <Notice
          tone="warning"
          role="alert"
          title={`${state.used} de ${state.limit} gerações usadas hoje.`}
        >
          As cotas renovam em {formatDateTime(state.resetsAt)}. Até lá, pratique
          com a biblioteca.
        </Notice>
      );
  }
}
