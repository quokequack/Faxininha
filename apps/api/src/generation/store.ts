import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";
import {
  generationRequestSchema,
  type Exercise,
  type ExerciseSummary,
  type Feedback,
} from "../../../../packages/contracts/src/index.js";
import { storedGeneratedContentSchema } from "./schema.js";

export const generatedRecordSchema = z
  .object({
    id: z.string().regex(/^generated-[0-9a-f-]{36}$/),
    createdAt: z.iso.datetime(),
    request: generationRequestSchema,
    content: storedGeneratedContentSchema,
    metadata: z
      .object({
        model: z.string(),
        promptVersion: z.string(),
        inputTokens: z.number().int().nonnegative(),
        outputTokens: z.number().int().nonnegative(),
        attempts: z.number().int().min(1).max(2),
      })
      .strict(),
  })
  .strict();
export type GeneratedRecord = z.infer<typeof generatedRecordSchema>;
export interface GeneratedExercises {
  readonly size: number;
  find(id: string): GeneratedRecord | undefined;
  list(): ExerciseSummary[];
  save(record: GeneratedRecord): Promise<void>;
}
export const MAX_GENERATED_EXERCISES = 200;
const fileSchema = z
  .object({
    version: z.literal(1),
    exercises: z.array(generatedRecordSchema).max(MAX_GENERATED_EXERCISES),
  })
  .strict();

export class GeneratedExerciseStore {
  private records = new Map<string, GeneratedRecord>();
  private writeQueue: Promise<void> = Promise.resolve();
  constructor(private readonly filePath?: string) {}

  async load() {
    if (!this.filePath) return;
    try {
      if ((await stat(this.filePath)).size > 20 * 1024 * 1024)
        throw new Error("Arquivo de exercícios maior que o limite suportado.");
      const data = fileSchema.parse(
        JSON.parse(await readFile(this.filePath, "utf8")),
      );
      this.records = new Map(
        data.exercises.map((record) => [record.id, record]),
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT")
        throw new Error(
          "Não foi possível carregar a biblioteca de exercícios gerados. Verifique o arquivo de dados antes de iniciar.",
        );
    }
  }

  get size() {
    return this.records.size;
  }
  all(): GeneratedRecord[] {
    return [...this.records.values()];
  }
  find(id: string) {
    return this.records.get(id);
  }
  list(): ExerciseSummary[] {
    return [...this.records.values()]
      .reverse()
      .map((record) => toSummary(toPublicExercise(record)));
  }

  async save(record: GeneratedRecord): Promise<void> {
    const validated = generatedRecordSchema.parse(record);
    const operation = this.writeQueue.then(async () => {
      if (
        this.records.size >= MAX_GENERATED_EXERCISES &&
        !this.records.has(validated.id)
      )
        throw new Error("Limite da biblioteca de exercícios atingido.");
      const next = new Map(this.records).set(validated.id, validated);
      if (this.filePath) {
        await mkdir(dirname(this.filePath), { recursive: true });
        const temporary = `${this.filePath}.${randomUUID()}.tmp`;
        try {
          await writeFile(
            temporary,
            JSON.stringify({ version: 1, exercises: [...next.values()] }),
            { mode: 0o600, flag: "wx" },
          );
          await rename(temporary, this.filePath);
        } finally {
          await rm(temporary, { force: true });
        }
      }
      this.records = next;
    });
    this.writeQueue = operation.catch(() => {});
    return operation;
  }
}

export function toSummary(exercise: Exercise): ExerciseSummary {
  const {
    id,
    title,
    description,
    focus,
    difficulty,
    filename,
    lineCount,
    source,
  } = exercise;
  return {
    id,
    title,
    description,
    focus,
    difficulty,
    filename,
    lineCount,
    source,
  };
}

export function toPublicExercise(record: GeneratedRecord): Exercise {
  const { content, request } = record;
  return {
    id: record.id,
    source: "openai",
    focus: request.focus,
    difficulty: request.difficulty,
    title: content.title,
    description: content.description,
    context: content.context,
    filename: content.filename,
    initialCode: content.initialCode,
    requirements: content.requirements,
    examples: content.examples,
    lineCount: content.initialCode.trimEnd().split("\n").length,
  };
}

export function generatedChecklist(record: GeneratedRecord): Feedback {
  return {
    mode: "checklist",
    notice:
      "Estes critérios foram gerados por IA junto com o exercício. A revisão por IA está indisponível neste ambiente. Sua tentativa não foi analisada nem executada.",
    summary:
      "Use estes critérios para revisar sua refatoração e conferir as regras do enunciado.",
    checkpoints: record.content.reviewCheckpoints,
    nextStep: record.content.nextStep,
  };
}
