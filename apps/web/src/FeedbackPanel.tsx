import { useEffect, useRef } from "react";
import type { SubmissionResult } from "../../../packages/contracts/src/index";
import { presentFeedback } from "./presentation";
import { FeedbackPanel as UIFeedbackPanel, Notice } from "./ui";

export function FeedbackPanel({
  result,
  code,
  submittedCode,
  autoFocus = true,
}: {
  result: SubmissionResult;
  code: string;
  submittedCode: string;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!autoFocus) return;
    const frame = requestAnimationFrame(() => {
      ref.current?.focus({ preventScroll: true });
      ref.current?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [result, autoFocus]);
  return (
    <div ref={ref} tabIndex={-1} className="feedback-result">
      <UIFeedbackPanel
        feedback={presentFeedback(result.feedback, result.unchanged)}
        attemptNumber={result.attemptNumber ?? 1}
        editedSinceSubmit={code !== submittedCode}
        historyHref={
          autoFocus ? `#/history/${encodeURIComponent(result.id)}` : undefined
        }
        headerNote={autoFocus ? undefined : "Resultado salvo"}
      />
      <Notice tone="neutral" className="feedback-source-notice">
        {result.feedback.notice}
      </Notice>
    </div>
  );
}
