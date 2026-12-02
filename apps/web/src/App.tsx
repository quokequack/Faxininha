import { useEffect, useState } from "react";
import type {
  Capabilities,
  DailyUsage,
  Exercise,
  ExerciseSummary,
} from "../../../packages/contracts/src/index";
import { api } from "./api";
import { CatalogPage } from "./CatalogPage";
import { ExerciseWorkspace } from "./ExerciseWorkspace";
import { HistoryPage } from "./HistoryPage";
import { presentUsage } from "./presentation";
import {
  AppShell,
  Button,
  HowItWorksDialog,
  LinkButton,
  Notice,
  Skeleton,
  Spinner,
} from "./ui";

export function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [exerciseError, setExerciseError] = useState("");
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [usage, setUsage] = useState<DailyUsage | null>(null);
  const [howOpen, setHowOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  const [usageVersion, setUsageVersion] = useState(0);
  const history = hash.match(/^#\/history(?:\/([^/?]+))?(?:\?(.*))?$/);
  const exerciseRoute = hash.match(/^#\/exercises\/([^/?]+)$/);
  let selectedId: string | null = null;
  try {
    selectedId = exerciseRoute ? decodeURIComponent(exerciseRoute[1]) : null;
  } catch {
    /* Invalid route uses the catalog. */
  }

  useEffect(() => {
    const change = () => {
      setHash(window.location.hash);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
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
    setCatalogLoading(true);
    setCatalogError("");
    api<{ exercises: ExerciseSummary[] }>("/exercises", {
      signal: controller.signal,
    })
      .then((data) => setExercises(data.exercises))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setCatalogError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCatalogLoading(false);
      });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => {
    const controller = new AbortController();
    api<DailyUsage>("/usage", { signal: controller.signal })
      .then(setUsage)
      .catch(() => {
        if (!controller.signal.aborted) setUsage(null);
      });
    return () => controller.abort();
  }, [hash, usageVersion]);
  useEffect(() => {
    if (!usage) return;
    const delay = new Date(usage.resetsAt).getTime() - Date.now();
    const timer = window.setTimeout(
      () => setUsageVersion((v) => v + 1),
      Math.max(1000, Math.min(delay + 1000, 86401000)),
    );
    return () => window.clearTimeout(timer);
  }, [usage]);
  useEffect(() => {
    setExerciseError("");
    if (!selectedId) {
      setExercise(null);
      return;
    }
    const controller = new AbortController();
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
        : history
          ? "Histórico — Faxininha"
          : "Faxininha — prática de refatoração";
  }, [selectedId, exercise, hash]);

  function generated(created: Exercise) {
    setExercises((items) => [
      created,
      ...items.filter((item) => item.id !== created.id),
    ]);
    setExercise(created);
    window.location.hash = `/exercises/${encodeURIComponent(created.id)}`;
  }
  const refreshUsage = () => setUsageVersion((value) => value + 1);
  return (
    <>
      <a
        className="skip-link"
        href="#conteudo"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("conteudo")?.focus();
        }}
      >
        Pular para o conteúdo
      </a>
      <AppShell
        active={history ? "history" : "exercises"}
        quota={usage ? presentUsage(usage) : null}
        onOpenHowItWorks={() => setHowOpen(true)}
      >
        <div id="conteudo" tabIndex={-1} className="app-content">
          {history ? (
            <HistoryPage
              key={hash}
              submissionId={history[1]}
              exerciseId={
                new URLSearchParams(history[2] ?? "").get("exerciseId") ??
                undefined
              }
              exercises={exercises}
              onUsageChange={setUsage}
            />
          ) : selectedId ? (
            exerciseError ? (
              <PageError
                message={exerciseError}
                onRetry={() => setRetry((v) => v + 1)}
                back
              />
            ) : exercise?.id === selectedId ? (
              <ExerciseWorkspace
                key={exercise.id}
                exercise={exercise}
                reviewAvailable={capabilities?.review?.available ?? false}
                usage={usage}
                onUsageRefresh={refreshUsage}
              />
            ) : (
              <PageLoading message="Abrindo exercício…" />
            )
          ) : catalogError ? (
            <PageError
              message={catalogError}
              onRetry={() => setRetry((v) => v + 1)}
            />
          ) : catalogLoading ? (
            <PageLoading message="Carregando exercícios…" />
          ) : (
            <CatalogPage
              exercises={exercises}
              capabilities={capabilities}
              usage={usage}
              onGenerated={generated}
              onUsageRefresh={refreshUsage}
            />
          )}
        </div>
        <footer className="app-footer">
          <span>Faxininha · Prática de refatoração</span>
          <span>TypeScript · Código limpo · SOLID</span>
        </footer>
      </AppShell>
      <HowItWorksDialog
        open={howOpen}
        onClose={() => setHowOpen(false)}
        onStart={() => setHowOpen(false)}
      />
    </>
  );
}
export function PageLoading({ message }: { message: string }) {
  return (
    <div className="fx-stack" role="status">
      <p className="fx-row">
        <Spinner />
        {message}
      </p>
      <Skeleton lines={3} height={96} />
    </div>
  );
}
export function PageError({
  message,
  onRetry,
  back,
}: {
  message: string;
  onRetry: () => void;
  back?: boolean;
}) {
  return (
    <Notice
      tone="danger"
      role="alert"
      title="Não foi possível abrir este conteúdo"
      actions={
        <>
          <Button onClick={onRetry}>Tentar novamente</Button>
          {back && (
            <LinkButton variant="secondary" href="#/">
              Voltar aos exercícios
            </LinkButton>
          )}
        </>
      }
    >
      {message}
    </Notice>
  );
}
