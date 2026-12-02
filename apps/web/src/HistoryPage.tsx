import { useEffect, useState } from "react";
import type {
  DailyUsage,
  ExerciseSummary,
  SavedSubmission,
  SubmissionPage,
} from "../../../packages/contracts/src/index";
import { api, readDraft, writeDraft } from "./api";
import { FeedbackPanel } from "./FeedbackPanel";
import { presentAttempt, presentUsage } from "./presentation";
import {
  AttemptFailureNotice,
  AttemptList,
  AttemptRow,
  AttemptStatusBadge,
  AutoRefreshNotice,
  BackLink,
  Button,
  CodePanel,
  EmptyHistory,
  HistoryToolbar,
  Notice,
  PageHeader,
  Pagination,
  QuotaPanel,
  ResumeCard,
  SharedHistoryNotice,
  Skeleton,
  Spinner,
  SubmittedStatement,
  TechnicalDetails,
  UseSavedAttemptDialog,
  topicLabel,
} from "./ui";

export function HistoryPage({
  submissionId,
  exerciseId,
  exercises,
  onUsageChange,
}: {
  submissionId?: string;
  exerciseId?: string;
  exercises: ExerciseSummary[];
  onUsageChange: (usage: DailyUsage) => void;
}) {
  const [filter, setFilter] = useState(exerciseId ?? "all");
  const [offset, setOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const [page, setPage] = useState<SubmissionPage | null>(null);
  const [submission, setSubmission] = useState<SavedSubmission | null>(null);
  const [usage, setUsage] = useState<DailyUsage | null>(null);
  const [usageError, setUsageError] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [restoreError, setRestoreError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ limit: "20", offset: String(offset) });
    if (filter !== "all") query.set("exerciseId", filter);
    const content = submissionId
      ? api<{ submission: SavedSubmission }>(
          `/submissions/${encodeURIComponent(submissionId)}`,
          { signal: controller.signal },
        ).then((data) => setSubmission(data.submission))
      : api<SubmissionPage>(`/submissions?${query}`, {
          signal: controller.signal,
        }).then(setPage);
    content
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    api<DailyUsage>("/usage", { signal: controller.signal })
      .then((data) => {
        setUsage(data);
        setUsageError(false);
        onUsageChange(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUsageError(true);
      });
    return () => controller.abort();
  }, [submissionId, filter, offset, retry, onUsageChange]);
  const pending =
    submission?.status === "pending" ||
    page?.submissions.some((item) => item.status === "pending");
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(
      () => setRetry((value) => value + 1),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [pending]);

  function restore() {
    if (!submission) return;
    if (!writeDraft(submission.exerciseId, submission.code)) {
      setRestoreError(true);
      setConfirmRestore(false);
      return;
    }
    window.location.hash = `/exercises/${encodeURIComponent(submission.exerciseId)}`;
  }
  function requestRestore() {
    if (!submission) return;
    const draft = readDraft(submission.exerciseId);
    if (draft !== null && draft !== submission.code) setConfirmRestore(true);
    else restore();
  }
  const refresh = () => setRetry((value) => value + 1);
  const quota = (
    <div className="fx-stack">
      {usage && <QuotaPanel quota={presentUsage(usage)} />}
      {usageError && (
        <Notice
          tone="warning"
          role="alert"
          actions={
            <Button variant="secondary" onClick={refresh}>
              Consultar limites novamente
            </Button>
          }
        >
          Não foi possível atualizar os limites de IA.
        </Notice>
      )}
    </div>
  );
  return (
    <div className="fx-stack history-page">
      <PageHeader
        title={
          submission
            ? submission.exerciseTitle
            : submissionId
              ? "Detalhe da tentativa"
              : "Histórico de tentativas"
        }
        back={
          submissionId ? (
            <BackLink href="#/history">Todas as tentativas</BackLink>
          ) : undefined
        }
        meta={
          submission ? (
            <>
              <span>Tentativa #{submission.attemptNumber}</span>
              <span>{topicLabel[submission.focus]}</span>
              <time dateTime={submission.createdAt}>
                {new Date(submission.createdAt).toLocaleString("pt-BR")}
              </time>
              <AttemptStatusBadge status={presentAttempt(submission).status} />
            </>
          ) : (
            "Código e resultados salvos nesta instalação"
          )
        }
        actions={
          submissionId ? (
            <Button variant="secondary" loading={loading} onClick={refresh}>
              Atualizar
            </Button>
          ) : undefined
        }
      />
      <SharedHistoryNotice />
      <div className="history-layout">
        <div className="fx-stack">
          {!submissionId && (
            <HistoryToolbar
              exercises={exercises}
              exerciseId={filter}
              onExerciseChange={(id) => {
                setFilter(id);
                setOffset(0);
              }}
              total={page?.total ?? 0}
              onRefresh={refresh}
              refreshing={loading}
            />
          )}
          {error ? (
            <Notice
              tone="danger"
              role="alert"
              title="Não foi possível abrir o histórico"
              actions={<Button onClick={refresh}>Tentar novamente</Button>}
            >
              {error}
            </Notice>
          ) : loading && !page && !submission ? (
            <div className="fx-stack" role="status">
              <span className="fx-row">
                <Spinner />
                Carregando tentativas…
              </span>
              <Skeleton lines={3} height={80} />
            </div>
          ) : submissionId && submission ? (
            <>
              {submission.status === "pending" && (
                <AutoRefreshNotice count={1} />
              )}
              {(submission.status === "failed" ||
                submission.status === "interrupted") && (
                <AttemptFailureNotice
                  status={submission.status}
                  message={submission.errorMessage ?? undefined}
                />
              )}
              <SubmittedStatement
                context={submission.exercise.context}
                requirements={submission.exercise.requirements}
              />
              <CodePanel
                fileName={submission.exercise.filename}
                note="Código enviado · somente leitura"
                lineCount={submission.code.split("\n").length}
                code={submission.code}
              />
              {submission.result && (
                <FeedbackPanel
                  result={submission.result}
                  code={submission.code}
                  submittedCode={submission.code}
                  autoFocus={false}
                />
              )}
            </>
          ) : page ? (
            <>
              <AutoRefreshNotice
                count={
                  page.submissions.filter((item) => item.status === "pending")
                    .length
                }
              />
              {page.submissions.length ? (
                <>
                  <AttemptList>
                    {page.submissions.map((attempt) => (
                      <AttemptRow
                        key={attempt.id}
                        attempt={presentAttempt(attempt)}
                        href={`#/history/${encodeURIComponent(attempt.id)}`}
                      />
                    ))}
                  </AttemptList>
                  <Pagination
                    from={page.offset + 1}
                    to={Math.min(page.offset + page.limit, page.total)}
                    total={page.total}
                    pageSize={page.limit}
                    disabled={loading}
                    onPrev={() => setOffset((value) => Math.max(0, value - 20))}
                    onNext={() => setOffset((value) => value + 20)}
                  />
                </>
              ) : (
                <EmptyHistory
                  catalogHref="#/"
                  filteredExerciseTitle={
                    filter !== "all"
                      ? (exercises.find((item) => item.id === filter)?.title ??
                        "Exercício selecionado")
                      : undefined
                  }
                  onShowAll={() => {
                    setFilter("all");
                    setOffset(0);
                  }}
                />
              )}
            </>
          ) : null}
        </div>
        <aside
          className="fx-stack history-aside"
          aria-label="Limites e retomada"
        >
          {submission && (
            <ResumeCard onResume={requestRestore} storageError={restoreError} />
          )}
          {quota}
          {submission?.metadata && (
            <TechnicalDetails
              model={submission.metadata.model}
              promptVersion={submission.metadata.promptVersion}
              requests={submission.requests}
            />
          )}
        </aside>
      </div>
      {submission && (
        <UseSavedAttemptDialog
          open={confirmRestore}
          attemptNumber={submission.attemptNumber}
          onCancel={() => setConfirmRestore(false)}
          onConfirm={restore}
        />
      )}
    </div>
  );
}
