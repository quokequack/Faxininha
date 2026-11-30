import { z } from "zod";

const text = (max: number) => z.string().min(1).max(max);
export const generatedContentSchema = z
  .object({
    title: text(100),
    description: text(250),
    context: text(1800),
    filename: z.string().regex(/^[a-z][a-z0-9-]{0,49}\.ts$/),
    initialCode: z.string().min(20).max(12000),
    requirements: z.array(text(500)).min(3).max(7),
    examples: z
      .array(z.object({ input: text(500), output: text(500) }).strict())
      .min(2)
      .max(4),
    reviewCheckpoints: z
      .array(z.object({ title: text(100), description: text(600) }).strict())
      .length(3),
    nextStep: text(500),
    hints: z.array(text(500)).length(3),
    referenceSolution: z.string().min(20).max(18000),
    solutionExplanation: z
      .array(z.object({ title: text(100), description: text(600) }).strict())
      .length(3),
  })
  .strict();

export type GeneratedContent = z.infer<typeof generatedContentSchema>;
// Exercises created before step 3 remain readable without invented explanations.
export const storedGeneratedContentSchema = generatedContentSchema.extend({
  solutionExplanation:
    generatedContentSchema.shape.solutionExplanation.optional(),
});
