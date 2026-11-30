import { test } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "./app.js";
import { findExercise } from "./exercises.js";

test("catalog exposes summaries without private feedback or code", async (t) => {
  const app = buildApp();
  t.after(() => app.close());
  const response = await app.inject({ method: "GET", url: "/api/exercises" });
  assert.equal(response.statusCode, 200);
  const { exercises } = response.json();
  assert.equal(exercises.length, 4);
  assert.equal(exercises[0].initialCode, undefined);
  assert.equal(exercises[0].feedback, undefined);
  assert.ok(
    exercises.every(
      (exercise: { lineCount: number }) => exercise.lineCount > 0,
    ),
  );
});

test("exercise detail includes requirements and excludes the feedback", async (t) => {
  const app = buildApp();
  t.after(() => app.close());
  const response = await app.inject({
    method: "GET",
    url: "/api/exercises/order-total",
  });
  assert.equal(response.statusCode, 200);
  const { exercise } = response.json();
  assert.ok(exercise.initialCode.includes("export function calc"));
  assert.equal(exercise.requirements.length, 5);
  assert.equal(exercise.feedback, undefined);
});

test("submission marks fixture feedback explicitly and detects unchanged code", async (t) => {
  const app = buildApp();
  t.after(() => app.close());
  const exercise = findExercise("order-total")!;
  const response = await app.inject({
    method: "POST",
    url: "/api/exercises/order-total/submissions",
    payload: { code: exercise.initialCode },
  });
  assert.equal(response.statusCode, 201);
  const { submission } = response.json();
  assert.equal(submission.unchanged, true);
  assert.equal(submission.feedback.mode, "fixture");
  assert.match(submission.feedback.notice, /não foi analisado/);
  assert.equal(submission.feedback.checkpoints.length, 3);
  assert.ok(submission.id);

  const changed = await app.inject({
    method: "POST",
    url: "/api/exercises/order-total/submissions",
    payload: {
      code: exercise.initialCode.replace("let t = 0;", "let subtotal = 0;"),
    },
  });
  assert.equal(changed.json().submission.unchanged, false);
});

test("invalid submissions and unknown exercises have useful errors", async (t) => {
  const app = buildApp();
  t.after(() => app.close());
  for (const payload of [
    { code: "  " },
    { code: "x".repeat(30001) },
    {},
    { code: 123 },
    { code: "valid", extra: true },
  ]) {
    const response = await app.inject({
      method: "POST",
      url: "/api/exercises/order-total/submissions",
      payload,
    });
    assert.equal(response.statusCode, 400);
    assert.equal(typeof response.json().message, "string");
  }
  for (const method of ["GET", "POST"] as const) {
    const response = await app.inject({
      method,
      url: `/api/exercises/unknown${method === "POST" ? "/submissions" : ""}`,
      ...(method === "POST" ? { payload: { code: "test" } } : {}),
    });
    assert.equal(response.statusCode, 404);
  }
});
