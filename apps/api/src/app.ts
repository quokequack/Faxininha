import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  generationRequestSchema,
  hintRequestSchema,
  revealRequestSchema,
  submissionSchema,
  historyQuerySchema,
  type SubmissionResult,
} from "../../../packages/contracts/src/index.js";
import {
  findExercise,
  getFixtureFeedback,
  listExercises,
} from "./exercises.js";
import {
  GenerationError,
  type ExerciseGenerator,
  type GenerationMetadata,
} from "./generation/openai.js";
import {
  MAX_GENERATED_EXERCISES,
  generatedChecklist,
  toPublicExercise,
  type GeneratedExercises,
} from "./generation/store.js";
import { ReviewError, type SubmissionReviewer } from "./review/openai.js";
import { fixtureMaterial } from "./learning/fixtures.js";
import { OperationError, PracticeDatabase } from "./storage/database.js";

export function buildApp(
  options: {
    logger?: boolean;
    webRoot?: string;
    generator?: ExerciseGenerator;
    generatedStore?: GeneratedExercises;
    maxGenerations?: number;
    reviewer?: SubmissionReviewer;
    maxReviews?: number;
    database?: PracticeDatabase;
  } = {},
) {
  const app = Fastify({
    logger: options.logger ?? false,
    bodyLimit: 128 * 1024,
  });
  const database = options.database ?? new PracticeDatabase();
  const store = options.generatedStore ?? database;
  const limits = {
    generation: options.maxGenerations ?? 20,
    review: options.maxReviews ?? 20,
  };
  app.addHook("onClose", async () => {
    database.close();
  });
  const find = (id: string) => {
    const generated = store.find(id);
    return generated ? toPublicExercise(generated) : findExercise(id);
  };
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof OperationError) {
      if (error.retryAfter)
        reply.header("Retry-After", String(error.retryAfter));
      return reply.code(error.statusCode).send({ message: error.message });
    }
    const status =
      typeof error === "object" && error && "statusCode" in error
        ? Number(error.statusCode)
        : 500;
    if (status >= 400 && status < 500)
      return reply
        .code(status)
        .send({
          message:
            status === 413
              ? "O conteúdo enviado é maior que o permitido."
              : "Solicitação inválida.",
        });
    request.log.error(
      { event: "storage_or_request_failed" },
      "Falha ao processar a solicitação",
    );
    return reply
      .code(500)
      .send({
        message:
          "Não foi possível concluir a operação. Seu rascunho pode ser enviado novamente.",
      });
  });
  app.get("/api/health", async () => ({
    status: "ok",
    mode: options.generator ? "openai" : "fixtures",
  }));
  app.get("/api/capabilities", async () => ({
    generation: { available: Boolean(options.generator) },
    review: { available: Boolean(options.reviewer) },
  }));
  app.get("/api/usage", async () => database.usage(limits));
  app.get("/api/exercises", async () => ({
    exercises: [...store.list(), ...listExercises()],
  }));

  app.get("/api/submissions", async (request, reply) => {
    const parsed = historyQuerySchema.safeParse(request.query);
    if (!parsed.success)
      return reply
        .code(400)
        .send({
          message: "Os filtros ou a paginação do histórico são inválidos.",
        });
    return database.submissions(
      parsed.data.exerciseId,
      parsed.data.limit,
      parsed.data.offset,
    );
  });
  app.get<{ Params: { id: string } }>(
    "/api/submissions/:id",
    async (request, reply) => {
      const submission = database.submission(request.params.id);
      if (!submission)
        return reply.code(404).send({ message: "Tentativa não encontrada." });
      return { submission };
    },
  );
  app.get<{ Params: { id: string } }>(
    "/api/exercises/:id/submissions",
    async (request, reply) => {
      if (!find(request.params.id))
        return reply.code(404).send({ message: "Exercício não encontrado." });
      const parsed = historyQuerySchema.safeParse(request.query);
      if (!parsed.success)
        return reply
          .code(400)
          .send({ message: "A paginação do histórico é inválida." });
      return database.submissions(
        request.params.id,
        parsed.data.limit,
        parsed.data.offset,
      );
    },
  );

  app.post("/api/exercises", async (request, reply) => {
    const parsed = generationRequestSchema.safeParse(request.body);
    if (!parsed.success)
      return reply
        .code(400)
        .send({
          message: "Escolha um assunto, um nível e um contexto válidos.",
        });
    if (!options.generator)
      return reply
        .code(503)
        .send({
          message:
            "A geração por IA não está configurada neste ambiente. Você pode praticar com os exercícios do catálogo.",
        });
    const requestKey = request.headers["idempotency-key"];
    if (
      requestKey !== undefined &&
      (typeof requestKey !== "string" || !/^[0-9a-f-]{36}$/i.test(requestKey))
    )
      return reply
        .code(400)
        .send({ message: "Identificador da solicitação inválido." });
    const reservation = database.begin({
      kind: "generation",
      key: requestKey ?? randomUUID(),
      fingerprint: JSON.stringify(parsed.data),
      billed: true,
      limit: limits.generation,
    });
    if (reservation.replay) return reservation.replay;
    if (store.size >= MAX_GENERATED_EXERCISES) {
      database.fail(
        reservation.id,
        429,
        "O limite da biblioteca de exercícios foi atingido.",
      );
      return reply
        .code(429)
        .send({
          message: "O limite da biblioteca de exercícios foi atingido.",
        });
    }
    const controller = new AbortController();
    const onClose = () => {
      if (!reply.raw.writableEnded) controller.abort();
    };
    reply.raw.once("close", onClose);
    try {
      const generated = await options.generator.generate(
        parsed.data,
        controller.signal,
      );
      const record = {
        id: `generated-${randomUUID()}`,
        createdAt: new Date().toISOString(),
        request: parsed.data,
        ...generated,
      };
      let exercise;
      if (store === database)
        exercise = database.completeGeneration(reservation.id, record);
      else {
        await store.save(record);
        exercise = toPublicExercise(record);
        database.complete(reservation.id, { exercise }, record.metadata);
      }
      request.log.info(
        {
          event: "exercise_generated",
          exerciseId: exercise.id,
          ...generated.metadata,
        },
        "Exercício gerado e validado",
      );
      return reply.code(201).send({ exercise });
    } catch (error) {
      const status =
        error instanceof GenerationError || error instanceof OperationError
          ? error.statusCode
          : 500;
      const message =
        error instanceof GenerationError || error instanceof OperationError
          ? error.message
          : "Não foi possível salvar o exercício gerado. Tente novamente mais tarde.";
      database.fail(reservation.id, status, message);
      return reply.code(status).send({ message });
    } finally {
      reply.raw.removeListener("close", onClose);
    }
  });

  app.get<{ Params: { id: string } }>(
    "/api/exercises/:id",
    async (request, reply) => {
      const exercise = find(request.params.id);
      if (!exercise)
        return reply.code(404).send({ message: "Exercício não encontrado." });
      return { exercise };
    },
  );
  app.post<{ Params: { id: string } }>(
    "/api/exercises/:id/hints",
    async (request, reply) => {
      if (!find(request.params.id))
        return reply.code(404).send({ message: "Exercício não encontrado." });
      const parsed = hintRequestSchema.safeParse(request.body);
      if (!parsed.success)
        return reply
          .code(400)
          .send({ message: "Escolha uma dica entre 1 e 3." });
      const hints =
        store.find(request.params.id)?.content.hints ??
        fixtureMaterial(request.params.id)!.hints;
      return { hints: hints.slice(0, parsed.data.level), total: hints.length };
    },
  );
  app.post<{ Params: { id: string } }>(
    "/api/exercises/:id/reveal",
    async (request, reply) => {
      const exercise = find(request.params.id);
      if (!exercise)
        return reply.code(404).send({ message: "Exercício não encontrado." });
      if (!revealRequestSchema.safeParse(request.body).success)
        return reply
          .code(400)
          .send({ message: "Confirme a consulta à solução de referência." });
      const record = store.find(exercise.id);
      if (record)
        return {
          solution: {
            filename: exercise.filename,
            code: record.content.referenceSolution,
            explanation:
              record.content.solutionExplanation ??
              record.content.reviewCheckpoints,
            explanationKind: record.content.solutionExplanation
              ? "changes"
              : "checklist",
          },
        };
      const material = fixtureMaterial(exercise.id)!;
      return {
        solution: {
          filename: exercise.filename,
          code: material.code,
          explanation: material.explanation,
          explanationKind: "changes",
        },
      };
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/exercises/:id/submissions",
    async (request, reply) => {
      const exercise = find(request.params.id);
      if (!exercise)
        return reply.code(404).send({ message: "Exercício não encontrado." });
      const parsed = submissionSchema.safeParse(request.body);
      if (!parsed.success)
        return reply
          .code(400)
          .send({ message: parsed.error.issues[0].message });
      const requestKey = request.headers["idempotency-key"];
      if (
        requestKey !== undefined &&
        (typeof requestKey !== "string" || !/^[0-9a-f-]{36}$/i.test(requestKey))
      )
        return reply
          .code(400)
          .send({ message: "Identificador da solicitação inválido." });
      const fingerprint = createHash("sha256")
        .update(exercise.id)
        .update("\0")
        .update(parsed.data.code)
        .digest("hex");
      const reservation = database.begin({
        kind: "submission",
        key: requestKey ?? randomUUID(),
        fingerprint,
        billed: Boolean(options.reviewer),
        limit: limits.review,
        exercise,
        code: parsed.data.code,
      });
      if (reservation.replay) return reservation.replay;
      const record = store.find(exercise.id);
      const savedExercise = database.submission(reservation.id)!.exercise;
      const fallback = record
        ? generatedChecklist(record)
        : getFixtureFeedback(exercise.id);
      const controller = new AbortController();
      const onClose = () => {
        if (!reply.raw.writableEnded) controller.abort();
      };
      reply.raw.once("close", onClose);
      try {
        let feedback = fallback;
        let metadata: GenerationMetadata | undefined;
        if (options.reviewer) {
          const reviewed = await options.reviewer.review(
            {
              exercise: savedExercise,
              code: parsed.data.code,
              criteria: fallback.checkpoints,
            },
            controller.signal,
          );
          feedback = reviewed.feedback;
          metadata = reviewed.metadata;
          request.log.info(
            {
              event: "submission_reviewed",
              exerciseId: exercise.id,
              ...metadata,
            },
            "Tentativa revisada por IA",
          );
        }
        const submission: SubmissionResult = {
          id: reservation.id,
          exerciseId: exercise.id,
          submittedAt: reservation.createdAt,
          attemptNumber: reservation.attemptNumber,
          unchanged:
            parsed.data.code.trim() === savedExercise.initialCode.trim(),
          feedback,
        };
        database.complete(reservation.id, { submission }, metadata);
        return reply.code(201).send({ submission });
      } catch (error) {
        const status = error instanceof ReviewError ? error.statusCode : 502;
        const message =
          error instanceof ReviewError
            ? error.message
            : "Não foi possível revisar ou salvar a tentativa. Seu código permanece disponível no histórico.";
        database.fail(reservation.id, status, message);
        return reply
          .code(status)
          .send({ message, submissionId: reservation.id });
      } finally {
        reply.raw.removeListener("close", onClose);
      }
    },
  );

  const webRoot = options.webRoot ?? resolve("dist/web");
  if (existsSync(resolve(webRoot, "index.html"))) {
    app.register(fastifyStatic, { root: webRoot });
    app.setNotFoundHandler((request, reply) => {
      if (
        request.method === "GET" &&
        !/^\/api(?:\/|$)/.test(request.url.split("?")[0])
      )
        return reply.sendFile("index.html");
      return reply.code(404).send({ message: "Rota não encontrada." });
    });
  }
  return app;
}
