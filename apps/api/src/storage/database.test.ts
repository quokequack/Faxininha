import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildApp } from "../app.js";
import { findExercise, getFixtureFeedback } from "../exercises.js";
import { fixtureMaterial } from "../learning/fixtures.js";
import {
  GeneratedExerciseStore,
  type GeneratedRecord,
} from "../generation/store.js";
import { ReviewError, type SubmissionReviewer } from "../review/openai.js";
import { OperationError, PracticeDatabase } from "./database.js";

const exercise = findExercise("order-total")!;
const code = "\nexport const subtotal = 100;\n";
const key = "6bc9e295-b86f-4df0-afbd-b749562cc2c7";
const metadata = {
  model: "test",
  promptVersion: "review-v1",
  inputTokens: 12,
  outputTokens: 24,
  attempts: 1,
};
const reviewValue = {
  feedback: { ...getFixtureFeedback(exercise.id), mode: "ai" as const },
  metadata,
};

function legacyRecord(): GeneratedRecord {
  const material = fixtureMaterial(exercise.id)!;
  return {
    id: "generated-370545fd-05fa-4a22-886b-a6f7f4fd75fa",
    createdAt: "2026-11-30T12:00:00.000Z",
    request: {
      focus: "clean-code",
      difficulty: "Iniciante",
      domain: "pedidos",
    },
    content: {
      title: exercise.title,
      description: exercise.description,
      context: exercise.context,
      filename: exercise.filename,
      initialCode: exercise.initialCode,
      requirements: exercise.requirements,
      examples: exercise.examples,
      reviewCheckpoints: getFixtureFeedback(exercise.id).checkpoints,
      hints: material.hints,
      referenceSolution: material.code,
      nextStep: "Confira as regras do frete.",
    },
    metadata,
  };
}

test("attempts survive a restart with the original source, feedback and no session cookie", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "faxininha-history-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, "practice.sqlite");
  const first = buildApp({ database: new PracticeDatabase(path) });
  const submitted = await first.inject({
    method: "POST",
    url: `/api/exercises/${exercise.id}/submissions`,
    headers: { "idempotency-key": key },
    payload: { code },
  });
  assert.equal(submitted.statusCode, 201);
  assert.equal(submitted.headers["set-cookie"], undefined);
  const result = submitted.json().submission;
  await first.close();
  const second = buildApp({ database: new PracticeDatabase(path) });
  t.after(() => second.close());
  const saved = (
    await second.inject({ method: "GET", url: `/api/submissions/${result.id}` })
  ).json().submission;
  assert.equal(saved.code, code);
  assert.deepEqual(saved.exercise, exercise);
  assert.deepEqual(saved.result, result);
  assert.equal(saved.status, "completed");
  assert.equal(saved.attemptNumber, 1);
  const repeated = await second.inject({
    method: "POST",
    url: `/api/exercises/${exercise.id}/submissions`,
    headers: { "idempotency-key": key },
    payload: { code },
  });
  assert.equal(repeated.json().submission.id, result.id);
  assert.equal(
    (await second.inject({ method: "GET", url: "/api/submissions" })).json()
      .total,
    1,
  );
  assert.equal(
    (await second.inject({ method: "GET", url: "/api/usage" })).json().review
      .used,
    0,
  );
});

test("paid review quotas and idempotency survive a restart without another provider call", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "faxininha-quota-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, "practice.sqlite");
  let calls = 0;
  const reviewer: SubmissionReviewer = {
    async review() {
      calls++;
      return reviewValue;
    },
  };
  const first = buildApp({
    database: new PracticeDatabase(path),
    reviewer,
    maxReviews: 1,
  });
  const request = {
    method: "POST" as const,
    url: `/api/exercises/${exercise.id}/submissions`,
    headers: { "idempotency-key": key },
    payload: { code },
  };
  const result = (await first.inject(request)).json();
  await first.close();
  const second = buildApp({
    database: new PracticeDatabase(path),
    reviewer,
    maxReviews: 1,
  });
  t.after(() => second.close());
  assert.deepEqual((await second.inject(request)).json(), result);
  const denied = await second.inject({ ...request, headers: {} });
  assert.equal(denied.statusCode, 429);
  assert.ok(Number(denied.headers["retry-after"]) > 0);
  assert.equal(calls, 1);
  const usage = (
    await second.inject({ method: "GET", url: "/api/usage" })
  ).json();
  assert.equal(usage.review.used, 1);
  assert.equal(usage.review.inputTokens, 12);
  assert.equal(usage.review.outputTokens, 24);
  assert.equal(usage.generation.used, 0);
});

test("generation stores its exercise and replay result atomically across restarts", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "faxininha-generated-db-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, "practice.sqlite");
  let calls = 0;
  const record = legacyRecord();
  const generator = {
    async generate() {
      calls++;
      return {
        content: {
          ...record.content,
          solutionExplanation: fixtureMaterial(exercise.id)!.explanation,
        },
        metadata,
      };
    },
  };
  const first = buildApp({
    database: new PracticeDatabase(path),
    generator,
    maxGenerations: 1,
  });
  const request = {
    method: "POST" as const,
    url: "/api/exercises",
    headers: { "idempotency-key": key },
    payload: record.request,
  };
  const generated = await first.inject(request);
  assert.equal(generated.statusCode, 201);
  await first.close();
  const second = buildApp({
    database: new PracticeDatabase(path),
    generator,
    maxGenerations: 1,
  });
  t.after(() => second.close());
  assert.deepEqual((await second.inject(request)).json(), generated.json());
  assert.equal(calls, 1);
  const detail = (
    await second.inject({
      method: "GET",
      url: `/api/exercises/${generated.json().exercise.id}`,
    })
  ).json().exercise;
  assert.equal(detail.source, "openai");
  assert.equal(detail.referenceSolution, undefined);
  assert.equal(
    (await second.inject({ method: "GET", url: "/api/usage" })).json()
      .generation.used,
    1,
  );
});

test("failed reviews retain the source and a retry updates the same attempt", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "faxininha-failed-db-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, "practice.sqlite");
  const first = buildApp({
    database: new PracticeDatabase(path),
    reviewer: {
      async review() {
        throw new ReviewError(503, "Serviço indisponível.");
      },
    },
    maxReviews: 2,
  });
  const request = {
    method: "POST" as const,
    url: `/api/exercises/${exercise.id}/submissions`,
    headers: { "idempotency-key": key },
    payload: { code },
  };
  const failed = await first.inject(request);
  assert.equal(failed.statusCode, 503);
  const id = failed.json().submissionId;
  await first.close();
  const second = buildApp({
    database: new PracticeDatabase(path),
    reviewer: {
      async review() {
        return reviewValue;
      },
    },
    maxReviews: 2,
  });
  t.after(() => second.close());
  const saved = (
    await second.inject({ method: "GET", url: `/api/submissions/${id}` })
  ).json().submission;
  assert.equal(saved.status, "failed");
  assert.equal(saved.code, code);
  assert.equal(saved.result, null);
  const retried = await second.inject(request);
  assert.equal(retried.statusCode, 201);
  assert.equal(retried.json().submission.id, id);
  const updated = (
    await second.inject({ method: "GET", url: `/api/submissions/${id}` })
  ).json().submission;
  assert.equal(updated.requests, 2);
  assert.equal(updated.status, "completed");
  assert.equal(
    (await second.inject({ method: "GET", url: "/api/usage" })).json().review
      .used,
    2,
  );
});

test("daily quotas roll over at UTC midnight without erasing history", () => {
  let clock = new Date("2026-11-30T23:59:59.000Z");
  const db = new PracticeDatabase(":memory:", () => clock);
  try {
    const input = {
      kind: "submission" as const,
      key,
      fingerprint: "hash",
      billed: true,
      limit: 1,
      exercise,
      code,
    };
    const reserved = db.begin(input);
    db.fail(reserved.id, 503, "Unavailable");
    assert.throws(
      () => db.begin({ ...input, key: "other" }),
      (error: unknown) =>
        error instanceof OperationError && error.statusCode === 429,
    );
    assert.equal(db.usage({ generation: 1, review: 1 }).review.used, 1);
    clock = new Date("2026-12-01T00:00:00.000Z");
    assert.equal(db.usage({ generation: 1, review: 1 }).review.used, 0);
    db.begin({ ...input, key: "new-day" });
    assert.equal(db.submissions(undefined, 20, 0).total, 2);
    assert.equal(db.usage({ generation: 1, review: 1 }).day, "2026-12-01");
  } finally {
    db.close();
  }
});

test("expired operations become interrupted after a restart and remain retryable", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "faxininha-interrupted-db-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, "practice.sqlite");
  let clock = new Date("2026-11-30T12:00:00.000Z");
  const input = {
    kind: "submission" as const,
    key,
    fingerprint: "hash",
    billed: true,
    limit: 2,
    exercise,
    code,
  };
  const first = new PracticeDatabase(path, () => clock);
  const original = first.begin(input);
  first.close();
  clock = new Date(clock.getTime() + 121000);
  const second = new PracticeDatabase(path, () => clock);
  try {
    assert.equal(second.submission(original.id)!.status, "interrupted");
    assert.equal(second.submission(original.id)!.code, code);
    assert.equal(second.begin(input).id, original.id);
    assert.equal(second.usage({ generation: 2, review: 2 }).review.used, 2);
  } finally {
    second.close();
  }
});

test("JSON import is repeatable, preserves the source file and rolls back invalid batches", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "faxininha-import-db-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, "legacy.json");
  const legacy = new GeneratedExerciseStore(path);
  await legacy.save(legacyRecord());
  const original = await readFile(path, "utf8");
  const db = new PracticeDatabase(join(directory, "practice.sqlite"));
  try {
    db.importLegacy(legacy.all(), path);
    db.importLegacy(legacy.all(), path);
    assert.equal(db.size, 1);
    assert.equal(db.hasLegacyImport(path), true);
    assert.equal(
      db.find(legacyRecord().id)!.content.referenceSolution,
      legacyRecord().content.referenceSolution,
    );
    assert.equal(await readFile(path, "utf8"), original);
    const valid = {
      ...legacyRecord(),
      id: "generated-39b1fc2a-b100-4601-b2b8-8bafcd7f08b7",
    };
    const invalid = { ...legacyRecord(), id: "invalid" };
    assert.throws(() => db.importLegacy([valid, invalid]));
    assert.equal(db.size, 1);
  } finally {
    db.close();
  }
});

test("history paginates and filters without returning code in list responses", async (t) => {
  const app = buildApp();
  t.after(() => app.close());
  for (let index = 0; index < 23; index++)
    await app.inject({
      method: "POST",
      url: `/api/exercises/${exercise.id}/submissions`,
      payload: { code: `export const n = ${index};` },
    });
  await app.inject({
    method: "POST",
    url: "/api/exercises/shipping-strategies/submissions",
    payload: { code },
  });
  const first = (
    await app.inject({
      method: "GET",
      url: `/api/submissions?exerciseId=${exercise.id}&limit=20`,
    })
  ).json();
  assert.equal(first.total, 23);
  assert.equal(first.submissions.length, 20);
  assert.equal(first.submissions[0].attemptNumber, 23);
  assert.equal(first.submissions[0].code, undefined);
  assert.equal(first.submissions[0].result, undefined);
  const second = (
    await app.inject({
      method: "GET",
      url: `/api/exercises/${exercise.id}/submissions?offset=20`,
    })
  ).json();
  assert.equal(second.submissions.length, 3);
  assert.equal(second.submissions[0].attemptNumber, 3);
  assert.equal(
    (await app.inject({ method: "GET", url: "/api/submissions?limit=100" }))
      .statusCode,
    400,
  );
  assert.equal(
    (await app.inject({ method: "GET", url: "/api/submissions?offset=-1" }))
      .statusCode,
    400,
  );
  assert.equal(
    (await app.inject({ method: "GET", url: "/api/submissions/unknown" }))
      .statusCode,
    404,
  );
});
