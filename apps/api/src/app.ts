import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  submissionSchema,
  type SubmissionResult,
} from "../../../packages/contracts/src/index.js";
import {
  findExercise,
  getFixtureFeedback,
  listExercises,
} from "./exercises.js";

export function buildApp(options: { logger?: boolean; webRoot?: string } = {}) {
  const app = Fastify({
    logger: options.logger ?? false,
    bodyLimit: 128 * 1024,
  });

  app.get("/api/health", async () => ({ status: "ok", mode: "fixtures" }));
  app.get("/api/exercises", async () => ({ exercises: listExercises() }));

  app.get<{ Params: { id: string } }>(
    "/api/exercises/:id",
    async (request, reply) => {
      const exercise = findExercise(request.params.id);
      if (!exercise)
        return reply.code(404).send({ message: "Exercício não encontrado." });
      return { exercise };
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/exercises/:id/submissions",
    async (request, reply) => {
      const exercise = findExercise(request.params.id);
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
        feedback: getFixtureFeedback(exercise.id),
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
