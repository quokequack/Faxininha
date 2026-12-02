import { buildApp } from "./app.js";
import { resolve } from "node:path";
import { generatorFromEnvironment } from "./generation/openai.js";
import { GeneratedExerciseStore } from "./generation/store.js";
import { reviewerFromEnvironment } from "./review/openai.js";
import { PracticeDatabase } from "./storage/database.js";
import { existsSync } from "node:fs";

const legacyPath = resolve(
  process.env.GENERATED_EXERCISES_PATH ?? ".data/generated-exercises.json",
);
const database = new PracticeDatabase(
  resolve(process.env.DATABASE_PATH ?? ".data/faxininha.sqlite"),
);
try {
  if (existsSync(legacyPath) && !database.hasLegacyImport(legacyPath)) {
    const generatedStore = new GeneratedExerciseStore(legacyPath);
    await generatedStore.load();
    database.importLegacy(generatedStore.all(), legacyPath);
  }
} catch (error) {
  database.close();
  throw error;
}
function dailyLimit(value: string | undefined, name: string): number {
  if (value === undefined || value.trim() === "") return 20;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10000)
    throw new Error(`${name} deve ser um inteiro entre 0 e 10000.`);
  return parsed;
}
const app = buildApp({
  logger: true,
  database,
  maxGenerations: dailyLimit(
    process.env.DAILY_GENERATION_LIMIT,
    "DAILY_GENERATION_LIMIT",
  ),
  maxReviews: dailyLimit(process.env.DAILY_REVIEW_LIMIT, "DAILY_REVIEW_LIMIT"),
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
