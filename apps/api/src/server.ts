import { buildApp } from "./app.js";
import { resolve } from "node:path";
import { generatorFromEnvironment } from "./generation/openai.js";
import { GeneratedExerciseStore } from "./generation/store.js";
import { reviewerFromEnvironment } from "./review/openai.js";

const generatedStore = new GeneratedExerciseStore(
  resolve(
    process.env.GENERATED_EXERCISES_PATH ?? ".data/generated-exercises.json",
  ),
);
await generatedStore.load();
const app = buildApp({
  logger: true,
  generatedStore,
  generator: generatorFromEnvironment(),
  reviewer: reviewerFromEnvironment(),
});

async function shutdown() {
  await app.close();
  process.exit(0);
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

try {
  await app.listen({
    port: Number(process.env.PORT ?? process.env.API_PORT ?? 3333),
    host: process.env.HOST ?? "127.0.0.1",
  });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
