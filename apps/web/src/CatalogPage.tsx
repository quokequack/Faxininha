import { useState } from "react";
import type {
  Capabilities,
  DailyUsage,
  Exercise,
  ExerciseSummary,
} from "../../../packages/contracts/src/index";
import { GenerateExercise } from "./GenerateExercise";
import { presentExercise } from "./presentation";
import {
  CatalogFilters,
  CatalogIntro,
  EmptyLibrary,
  ExerciseCard,
  ExerciseGrid,
  NoExercisesFound,
  filterExercises,
  type DifficultyFilter,
  type SubjectFilter,
} from "./ui";

export function CatalogPage({
  exercises,
  capabilities,
  usage,
  onGenerated,
  onUsageRefresh,
}: {
  exercises: ExerciseSummary[];
  capabilities: Capabilities | null;
  usage: DailyUsage | null;
  onGenerated: (exercise: Exercise) => void;
  onUsageRefresh: () => void;
}) {
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState<SubjectFilter>("all");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const filtered = filterExercises(
    exercises.map(presentExercise),
    query,
    subject,
    difficulty,
  );
  return (
    <div className="fx-stack catalog-page">
      <section
        className="catalog-hero"
        aria-label="Prática e geração de exercícios"
      >
        <CatalogIntro />
        <GenerateExercise
          capabilities={capabilities}
          usage={usage}
          onCreated={onGenerated}
          onSettled={onUsageRefresh}
        />
      </section>
      <section aria-labelledby="biblioteca" className="fx-stack">
        <div>
          <h2 id="biblioteca" className="library-title">
            Biblioteca
          </h2>
          <p className="fx-text-muted">
            {exercises.length} exercícios disponíveis
          </p>
        </div>
        <CatalogFilters
          query={query}
          onQueryChange={setQuery}
          subject={subject}
          onSubjectChange={setSubject}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
        />
        {!exercises.length ? (
          <EmptyLibrary />
        ) : filtered.length ? (
          <ExerciseGrid>
            {filtered.map((exercise) => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                href={`#/exercises/${encodeURIComponent(exercise.id)}`}
              />
            ))}
          </ExerciseGrid>
        ) : (
          <NoExercisesFound
            onClear={() => {
              setQuery("");
              setSubject("all");
              setDifficulty("all");
            }}
          />
        )}
      </section>
    </div>
  );
}
