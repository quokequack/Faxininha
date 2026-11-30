import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  generationRequestSchema,
  submissionSchema,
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
} from "./generation/openai.js";
import {
  GeneratedExerciseStore,
  MAX_GENERATED_EXERCISES,
  generatedChecklist,
  toPublicExercise,
} from "./generation/store.js";

export function buildApp(
  options: {
    logger?: boolean;
    webRoot?: string;
    generator?: ExerciseGenerator;
    generatedStore?: GeneratedExerciseStore;
    maxGenerations?: number;
  } = {},
) {
  const app = Fastify({
    logger: options.logger ?? false,
    bodyLimit: 128 * 1024,
  });

  const store = options.generatedStore ?? new GeneratedExerciseStore();
  let generationInProgress = false;
  let generationCount = 0;
  const successfulRequests = new Map<
    string,
    { fingerprint: string; exercise: ReturnType<typeof toPublicExercise> }
  >();
  const maxGenerations = options.maxGenerations ?? 20;
  const find = (id: string) => {
    const generated = store.find(id);
    return generated ? toPublicExercise(generated) : findExercise(id);
  };
  app.get("/api/health", async () => ({
    status: "ok",
    mode: options.generator ? "openai" : "fixtures",
  }));
  app.get("/api/capabilities", async () => ({
    generation: { available: Boolean(options.generator) },
  }));
  app.get("/api/exercises", async () => ({
    exercises: [...store.list(), ...listExercises()],
  }));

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
    const fingerprint = JSON.stringify(parsed.data);
    const previous = requestKey
      ? successfulRequests.get(requestKey)
      : undefined;
    if (previous) {
      if (previous.fingerprint !== fingerprint)
        return reply
          .code(409)
          .send({
            message: "Este identificador já foi usado com outra configuração.",
          });
      return reply.send({ exercise: previous.exercise });
    }
    if (generationInProgress)
      return reply
        .code(429)
        .header("Retry-After", "5")
        .send({
          message:
            "Há um exercício sendo gerado. Aguarde a conclusão e tente novamente.",
        });
    if (
      generationCount >= maxGenerations ||
      store.size >= MAX_GENERATED_EXERCISES
    )
      return reply
        .code(429)
        .send({
          message:
            "O limite de geração deste piloto foi atingido. Você pode continuar com os exercícios do catálogo.",
        });
    generationInProgress = true;
    generationCount++;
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
      await store.save(record);
      const exercise = toPublicExercise(record);
      if (requestKey)
        successfulRequests.set(requestKey, { fingerprint, exercise });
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
      if (error instanceof GenerationError)
        return reply.code(error.statusCode).send({ message: error.message });
      request.log.error(
        { event: "generation_save_failed" },
        "Falha ao validar ou salvar exercício gerado",
      );
      return reply
        .code(500)
        .send({
          message:
            "Não foi possível salvar o exercício gerado. Tente novamente mais tarde.",
        });
    } finally {
      generationInProgress = false;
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
    "/api/exercises/:id/submissions",
    async (request, reply) => {
      const exercise = find(request.params.id);
      if (!exercise)
        return reply.code(404).send({ message: "Exercício não encontrado." });

      const parsed = submissionSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply
          .code(400)
          .send({ message: parsed.error.issues[0].message });
      }

      const submission: SubmissionResult = {
        id: randomUUID(),
        exerciseId: exercise.id,
        submittedAt: new Date().toISOString(),
        unchanged: parsed.data.code === exercise.initialCode.trim(),
        feedback: store.find(exercise.id)
          ? generatedChecklist(store.find(exercise.id)!)
          : getFixtureFeedback(exercise.id),
      };

      return reply.code(201).send({ submission });
    },
  );

  const webRoot = options.webRoot ?? resolve("dist/web");
  if (existsSync(resolve(webRoot, "index.html"))) {
    app.register(fastifyStatic, { root: webRoot });
    app.setNotFoundHandler((request, reply) => {
      if (
        request.method === "GET" &&
        !/^\/api(?:\/|$)/.test(request.url.split("?")[0])
      ) {
        return reply.sendFile("index.html");
      }
      return reply.code(404).send({ message: "Rota não encontrada." });
    });
  }

  return app;
}
