import { DatabaseSync } from "node:sqlite";
import { closeSync, mkdirSync, openSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import type {
  DailyUsage,
  Exercise,
  SavedSubmission,
  SubmissionPage,
  SubmissionResult,
  SubmissionStatus,
  SubmissionSummary,
} from "../../../../packages/contracts/src/index.js";
import type { GenerationMetadata } from "../generation/openai.js";
import {
  generatedRecordSchema,
  MAX_GENERATED_EXERCISES,
  toPublicExercise,
  toSummary,
  type GeneratedExercises,
  type GeneratedRecord,
} from "../generation/store.js";

type Kind = "generation" | "submission";
type Row = {
  id: string;
  status: SubmissionStatus;
  result_json: string | null;
  metadata_json: string | null;
  error_message: string | null;
  error_code: number | null;
  created_at: string;
  updated_at: string;
  requests: number;
  exercise_json: string;
  code: string;
  attempt_number: number;
  exercise_id: string;
};
interface BeginInput {
  kind: Kind;
  key: string;
  fingerprint: string;
  billed: boolean;
  limit: number;
  exercise?: Exercise;
  code?: string;
}
export class OperationError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}
export interface Reservation {
  id: string;
  createdAt: string;
  attemptNumber?: number;
  replay?: Record<string, unknown>;
}

export class PracticeDatabase implements GeneratedExercises {
  private db: DatabaseSync;
  private closed = false;
  constructor(
    path = ":memory:",
    private readonly now: () => Date = () => new Date(),
  ) {
    if (path !== ":memory:") {
      mkdirSync(dirname(path), { recursive: true });
      closeSync(openSync(path, "a", 0o600));
    }
    this.db = new DatabaseSync(path);
    const version = Number(
      (this.db.prepare("PRAGMA user_version").get() as { user_version: number })
        .user_version,
    );
    if (version > 1) {
      this.db.close();
      throw new Error(
        "O banco foi criado por uma versão mais recente do Faxininha.",
      );
    }
    this.db.exec(
      "PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;",
    );
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS generated_exercises (id TEXT PRIMARY KEY, record_json TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS operations (
        id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('generation','submission')),
        request_key TEXT NOT NULL, fingerprint TEXT NOT NULL, billed INTEGER NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('pending','completed','failed','interrupted')),
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, lease_until TEXT NOT NULL,
        request_day TEXT NOT NULL, requests INTEGER NOT NULL DEFAULT 1,
        result_json TEXT, metadata_json TEXT, error_code INTEGER, error_message TEXT,
        UNIQUE(kind, request_key)
      );
      CREATE TABLE IF NOT EXISTS submissions (
        operation_id TEXT PRIMARY KEY REFERENCES operations(id), exercise_id TEXT NOT NULL,
        attempt_number INTEGER NOT NULL, exercise_json TEXT NOT NULL, code TEXT NOT NULL,
        UNIQUE(exercise_id, attempt_number)
      );
      CREATE INDEX IF NOT EXISTS submissions_exercise ON submissions(exercise_id, attempt_number DESC);
      CREATE INDEX IF NOT EXISTS operations_created ON operations(created_at DESC, id);
      CREATE TABLE IF NOT EXISTS legacy_imports (source TEXT PRIMARY KEY, imported_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS daily_usage (
        day TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('generation','review')),
        requests INTEGER NOT NULL DEFAULT 0, input_tokens INTEGER NOT NULL DEFAULT 0, output_tokens INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(day, kind)
      );
      PRAGMA user_version = 1;
    `);
  }
  close() {
    if (!this.closed) {
      this.db.close();
      this.closed = true;
    }
  }
  private transaction<T>(work: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = work();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
  get size(): number {
    return Number(
      (
        this.db
          .prepare("SELECT COUNT(*) AS total FROM generated_exercises")
          .get() as { total: number }
      ).total,
    );
  }
  find(id: string): GeneratedRecord | undefined {
    const row = this.db
      .prepare("SELECT record_json FROM generated_exercises WHERE id = ?")
      .get(id) as { record_json: string } | undefined;
    return row
      ? generatedRecordSchema.parse(JSON.parse(row.record_json))
      : undefined;
  }
  list() {
    return (
      this.db
        .prepare(
          "SELECT record_json FROM generated_exercises ORDER BY created_at DESC, id DESC",
        )
        .all() as { record_json: string }[]
    ).map((row) =>
      toSummary(
        toPublicExercise(
          generatedRecordSchema.parse(JSON.parse(row.record_json)),
        ),
      ),
    );
  }
  private putExercise(record: GeneratedRecord) {
    const parsed = generatedRecordSchema.parse(record);
    if (this.size >= MAX_GENERATED_EXERCISES && !this.find(record.id))
      throw new OperationError(
        429,
        "O limite da biblioteca de exercícios foi atingido.",
      );
    this.db
      .prepare(
        "INSERT INTO generated_exercises(id, record_json, created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET record_json=excluded.record_json",
      )
      .run(parsed.id, JSON.stringify(parsed), parsed.createdAt);
  }
  async save(record: GeneratedRecord) {
    this.transaction(() => this.putExercise(record));
  }
  hasLegacyImport(source: string): boolean {
    return Boolean(
      this.db
        .prepare("SELECT source FROM legacy_imports WHERE source=?")
        .get(source),
    );
  }
  importLegacy(records: GeneratedRecord[], source?: string) {
    this.transaction(() => {
      for (const record of records)
        if (!this.find(record.id)) this.putExercise(record);
      if (source)
        this.db
          .prepare(
            "INSERT OR IGNORE INTO legacy_imports(source,imported_at) VALUES (?,?)",
          )
          .run(source, this.now().toISOString());
    });
  }
  private recoverExpired() {
    const timestamp = this.now().toISOString();
    this.db
      .prepare(
        "UPDATE operations SET status='interrupted', error_code=503, error_message=?, updated_at=? WHERE status='pending' AND lease_until<=?",
      )
      .run(
        "A operação foi interrompida antes da conclusão. Você pode retomar a tentativa.",
        timestamp,
        timestamp,
      );
  }
  begin(input: BeginInput): Reservation {
    return this.transaction(() => {
      this.recoverExpired();
      const timestamp = this.now().toISOString();
      const day = timestamp.slice(0, 10);
      const existing = this.db
        .prepare("SELECT * FROM operations WHERE kind=? AND request_key=?")
        .get(input.kind, input.key) as
        (Row & { fingerprint: string }) | undefined;
      if (existing) {
        if (existing.fingerprint !== input.fingerprint)
          throw new OperationError(
            409,
            "Este identificador já foi usado com outra entrada.",
          );
        if (existing.status === "completed")
          return {
            id: existing.id,
            createdAt: existing.created_at,
            replay: JSON.parse(existing.result_json!),
          };
        if (existing.status === "pending")
          throw new OperationError(
            429,
            "Esta solicitação ainda está em processamento. Aguarde e tente novamente.",
            5,
          );
      }
      if (input.billed) {
        const active = this.db
          .prepare(
            "SELECT id FROM operations WHERE kind=? AND billed=1 AND status='pending' LIMIT 1",
          )
          .get(input.kind);
        if (active)
          throw new OperationError(
            429,
            "Há uma operação de IA deste tipo em andamento. Aguarde e tente novamente.",
            5,
          );
        const usageKind = input.kind === "generation" ? "generation" : "review";
        const used = Number(
          (
            this.db
              .prepare(
                "SELECT requests FROM daily_usage WHERE day=? AND kind=?",
              )
              .get(day, usageKind) as { requests: number } | undefined
          )?.requests ?? 0,
        );
        if (used >= input.limit) {
          const resetsAt =
            new Date(`${day}T00:00:00.000Z`).getTime() + 86400000;
          throw new OperationError(
            429,
            "O limite diário compartilhado desta operação foi atingido. Consulte os limites no histórico.",
            Math.max(1, Math.ceil((resetsAt - this.now().getTime()) / 1000)),
          );
        }
        this.db
          .prepare(
            "INSERT INTO daily_usage(day,kind,requests) VALUES (?,?,1) ON CONFLICT(day,kind) DO UPDATE SET requests=requests+1",
          )
          .run(day, usageKind);
      }
      const id = existing?.id ?? randomUUID();
      const lease = new Date(this.now().getTime() + 120000).toISOString();
      if (existing)
        this.db
          .prepare(
            "UPDATE operations SET status='pending', updated_at=?, lease_until=?, request_day=?, billed=?, requests=requests+1, result_json=NULL, metadata_json=NULL, error_code=NULL, error_message=NULL WHERE id=?",
          )
          .run(timestamp, lease, day, Number(input.billed), id);
      else
        this.db
          .prepare(
            "INSERT INTO operations(id,kind,request_key,fingerprint,billed,status,created_at,updated_at,lease_until,request_day) VALUES (?,?,?,?,?,'pending',?,?,?,?)",
          )
          .run(
            id,
            input.kind,
            input.key,
            input.fingerprint,
            Number(input.billed),
            timestamp,
            timestamp,
            lease,
            day,
          );
      let attemptNumber: number | undefined;
      if (input.kind === "submission") {
        const previous = this.db
          .prepare(
            "SELECT attempt_number FROM submissions WHERE operation_id=?",
          )
          .get(id) as { attempt_number: number } | undefined;
        attemptNumber =
          previous?.attempt_number ??
          Number(
            (
              this.db
                .prepare(
                  "SELECT COALESCE(MAX(attempt_number),0)+1 AS next FROM submissions WHERE exercise_id=?",
                )
                .get(input.exercise!.id) as { next: number }
            ).next,
          );
        if (!previous)
          this.db
            .prepare(
              "INSERT INTO submissions(operation_id,exercise_id,attempt_number,exercise_json,code) VALUES (?,?,?,?,?)",
            )
            .run(
              id,
              input.exercise!.id,
              attemptNumber,
              JSON.stringify(input.exercise),
              input.code!,
            );
      }
      return {
        id,
        createdAt: existing?.created_at ?? timestamp,
        attemptNumber,
      };
    });
  }
  private finish(
    id: string,
    result: Record<string, unknown>,
    metadata?: GenerationMetadata,
  ) {
    const row = this.db
      .prepare(
        "SELECT status,billed,kind,request_day FROM operations WHERE id=?",
      )
      .get(id) as
      | { status: string; billed: number; kind: Kind; request_day: string }
      | undefined;
    if (!row || row.status !== "pending")
      throw new Error("A operação não está disponível para conclusão.");
    this.db
      .prepare(
        "UPDATE operations SET status='completed', updated_at=?, result_json=?, metadata_json=?, error_code=NULL, error_message=NULL WHERE id=?",
      )
      .run(
        this.now().toISOString(),
        JSON.stringify(result),
        metadata ? JSON.stringify(metadata) : null,
        id,
      );
    if (metadata && row.billed)
      this.db
        .prepare(
          "UPDATE daily_usage SET input_tokens=input_tokens+?, output_tokens=output_tokens+? WHERE day=? AND kind=?",
        )
        .run(
          metadata.inputTokens,
          metadata.outputTokens,
          row.request_day,
          row.kind === "generation" ? "generation" : "review",
        );
  }
  complete(
    id: string,
    result: Record<string, unknown>,
    metadata?: GenerationMetadata,
  ) {
    this.transaction(() => this.finish(id, result, metadata));
  }
  completeGeneration(id: string, record: GeneratedRecord) {
    const exercise = toPublicExercise(record);
    this.transaction(() => {
      this.putExercise(record);
      this.finish(id, { exercise }, record.metadata);
    });
    return exercise;
  }
  fail(id: string, code: number, message: string) {
    this.db
      .prepare(
        "UPDATE operations SET status='failed', updated_at=?, error_code=?, error_message=? WHERE id=? AND status='pending'",
      )
      .run(this.now().toISOString(), code, message, id);
  }
  private summary(row: Row): SubmissionSummary {
    const exercise = JSON.parse(row.exercise_json) as Exercise;
    const result = row.result_json
      ? (JSON.parse(row.result_json).submission as SubmissionResult)
      : null;
    return {
      id: row.id,
      exerciseId: row.exercise_id,
      exerciseTitle: exercise.title,
      focus: exercise.focus,
      attemptNumber: row.attempt_number,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      status: row.status,
      feedbackMode: result?.feedback.mode ?? null,
      errorMessage: row.error_message,
    };
  }
  submission(id: string): SavedSubmission | undefined {
    this.recoverExpired();
    const row = this.db
      .prepare(
        "SELECT o.*,s.exercise_id,s.attempt_number,s.exercise_json,s.code FROM operations o JOIN submissions s ON s.operation_id=o.id WHERE o.id=?",
      )
      .get(id) as Row | undefined;
    return row
      ? {
          ...this.summary(row),
          code: row.code,
          exercise: JSON.parse(row.exercise_json),
          result: row.result_json
            ? JSON.parse(row.result_json).submission
            : null,
          requests: row.requests,
          metadata: row.metadata_json ? JSON.parse(row.metadata_json) : null,
        }
      : undefined;
  }
  submissions(
    exerciseId: string | undefined,
    limit: number,
    offset: number,
  ): SubmissionPage {
    this.recoverExpired();
    const filter = exerciseId ? "WHERE s.exercise_id=?" : "";
    const params = exerciseId ? [exerciseId] : [];
    const total = Number(
      (
        this.db
          .prepare(`SELECT COUNT(*) AS total FROM submissions s ${filter}`)
          .get(...params) as { total: number }
      ).total,
    );
    const rows = this.db
      .prepare(
        `SELECT o.*,s.exercise_id,s.attempt_number,s.exercise_json,s.code FROM operations o JOIN submissions s ON s.operation_id=o.id ${filter} ORDER BY o.created_at DESC,o.rowid DESC LIMIT ? OFFSET ?`,
      )
      .all(...params, limit, offset) as Row[];
    return {
      submissions: rows.map((row) => this.summary(row)),
      total,
      limit,
      offset,
    };
  }
  usage(limits: { generation: number; review: number }): DailyUsage {
    const day = this.now().toISOString().slice(0, 10);
    const get = (kind: "generation" | "review") => {
      const row = this.db
        .prepare(
          "SELECT requests,input_tokens,output_tokens FROM daily_usage WHERE day=? AND kind=?",
        )
        .get(day, kind) as
        | { requests: number; input_tokens: number; output_tokens: number }
        | undefined;
      return {
        used: Number(row?.requests ?? 0),
        limit: limits[kind],
        inputTokens: Number(row?.input_tokens ?? 0),
        outputTokens: Number(row?.output_tokens ?? 0),
      };
    };
    return {
      day,
      resetsAt: new Date(
        new Date(`${day}T00:00:00.000Z`).getTime() + 86400000,
      ).toISOString(),
      generation: get("generation"),
      review: get("review"),
    };
  }
}
