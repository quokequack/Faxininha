import { useEffect, useRef, useState, type FormEvent } from "react";
import { Info, LoaderCircle, Sparkles } from "lucide-react";
import {
  domainLabels,
  focusLabels,
  type Capabilities,
  type Difficulty,
  type Domain,
  type Exercise,
  type Focus,
  type GenerationRequest,
} from "../../../packages/contracts/src/index";
import { api } from "./api";

export function GenerateExercise({
  capabilities,
  onCreated,
}: {
  capabilities: Capabilities | null;
  onCreated: (exercise: Exercise) => void;
}) {
  const [focus, setFocus] = useState<Focus>("clean-code");
  const [difficulty, setDifficulty] = useState<Difficulty>("Iniciante");
  const [domain, setDomain] = useState<Domain>("pedidos");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const lock = useRef(false);
  const requestIdentity = useRef<{ fingerprint: string; key: string } | null>(
    null,
  );
  const available = capabilities?.generation.available ?? false;
  useEffect(() => () => controller.current?.abort(), []);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!available || lock.current) return;
    const input: GenerationRequest = { focus, difficulty, domain };
    const fingerprint = JSON.stringify(input);
    if (requestIdentity.current?.fingerprint !== fingerprint)
      requestIdentity.current = { fingerprint, key: crypto.randomUUID() };
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort("timeout"), 90000);
    lock.current = true;
    setPending(true);
    setError("");
    try {
      const data = await api<{ exercise: Exercise }>("/exercises", {
        method: "POST",
        body: JSON.stringify(input),
        signal: abort.signal,
        headers: { "Idempotency-Key": requestIdentity.current.key },
      });
      onCreated(data.exercise);
    } catch (failure) {
      if (abort.signal.reason === "timeout")
        setError(
          "A geração demorou mais que o esperado. Tente novamente em alguns instantes.",
        );
      else if (!abort.signal.aborted)
        setError(
          failure instanceof Error
            ? failure.message
            : "Não foi possível gerar o exercício.",
        );
    } finally {
      clearTimeout(timeout);
      lock.current = false;
      if (!abort.signal.aborted || abort.signal.reason === "timeout")
        setPending(false);
    }
  }

  return (
    <section
      className="generation-panel"
      aria-labelledby="generation-title"
      aria-busy={pending}
    >
      <div className="generation-heading">
        <span className="generation-icon">
          <Sparkles size={22} />
        </span>
        <div>
          <h2 id="generation-title">
            Um exercício para o que você quer praticar
          </h2>
          <p>Escolha o foco. A IA cria um novo desafio em TypeScript.</p>
        </div>
      </div>
      <form onSubmit={generate}>
        <fieldset
          disabled={pending || !available}
          className="generation-fields"
        >
          <legend className="sr-only">Configuração do novo exercício</legend>
          <label>
            Assunto
            <select
              value={focus}
              onChange={(event) => setFocus(event.target.value as Focus)}
            >
              {Object.entries(focusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {value === "clean-code"
                    ? label
                    : `${value.toUpperCase()} · ${label}`}
                </option>
              ))}
            </select>
          </label>
          <label>
            Dificuldade
            <select
              value={difficulty}
              onChange={(event) =>
                setDifficulty(event.target.value as Difficulty)
              }
            >
              <option>Iniciante</option>
              <option>Intermediário</option>
            </select>
          </label>
          <label>
            Contexto
            <select
              value={domain}
              onChange={(event) => setDomain(event.target.value as Domain)}
            >
              {Object.entries(domainLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button className="button primary" type="submit">
            {pending ? (
              <LoaderCircle size={17} className="spin" />
            ) : (
              <Sparkles size={17} />
            )}
            {pending ? "Gerando exercício…" : "Gerar exercício"}
          </button>
        </fieldset>
        <p className="generation-status" role="status">
          {pending
            ? "Criando o enunciado e conferindo a sintaxe. Isso pode levar até um minuto."
            : capabilities === null
              ? "Verificando disponibilidade da geração…"
              : !available
                ? "A geração por IA não está disponível neste ambiente. Os exercícios do catálogo continuam disponíveis."
                : "O código gerado tem a sintaxe conferida. O comportamento ainda precisa ser verificado durante a prática."}
        </p>
        {error && (
          <div className="generation-error" role="alert">
            <Info size={17} />
            <p>{error} Suas escolhas foram mantidas.</p>
          </div>
        )}
      </form>
    </section>
  );
}
