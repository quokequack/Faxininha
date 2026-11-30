import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { GenerationRequest } from "../../../../packages/contracts/src/index.js";
import { generatedContentSchema, type GeneratedContent } from "./schema.js";
import {
  InvalidGeneratedContent,
  validateGeneratedContent,
} from "./validate.js";
import { generationPrompt, PROMPT_VERSION, SYSTEM_PROMPT } from "./prompt.js";

export class GenerationError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

export interface GenerationMetadata {
  model: string;
  promptVersion: string;
  inputTokens: number;
  outputTokens: number;
  attempts: number;
}
export interface ExerciseGenerator {
  generate(
    request: GenerationRequest,
    signal: AbortSignal,
  ): Promise<{ content: GeneratedContent; metadata: GenerationMetadata }>;
}

export function createOpenAIGenerator(options: {
  client: OpenAI;
  model: string;
  timeoutMs?: number;
}): ExerciseGenerator {
  return {
    async generate(request, callerSignal) {
      const signal = AbortSignal.any([
        callerSignal,
        AbortSignal.timeout(options.timeoutMs ?? 60000),
      ]);
      let corrections: string[] = [];
      let inputTokens = 0;
      let outputTokens = 0;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const response = await options.client.responses.create(
            {
              model: options.model,
              store: false,
              max_output_tokens: 6000,
              input: [
                { role: "system", content: SYSTEM_PROMPT },
                {
                  role: "user",
                  content:
                    generationPrompt(request) +
                    (corrections.length
                      ? `\nA geração anterior falhou na validação. Gere novamente corrigindo: ${corrections.join("; ")}`
                      : ""),
                },
              ],
              text: {
                format: zodTextFormat(
                  generatedContentSchema,
                  "refactoring_exercise",
                ),
              },
            },
            { signal, maxRetries: 0 },
          );
          inputTokens += response.usage?.input_tokens ?? 0;
          outputTokens += response.usage?.output_tokens ?? 0;
          if (
            response.output.some(
              (item) =>
                item.type === "message" &&
                item.content.some((part) => part.type === "refusal"),
            )
          ) {
            throw new GenerationError(
              422,
              "Não foi possível gerar esse exercício. Tente outra combinação de assunto e contexto.",
            );
          }
          if (response.status !== "completed" || !response.output_text) {
            throw new InvalidGeneratedContent([
              "A resposta ficou incompleta. Reduza o código e complete todos os campos.",
            ]);
          }
          const content = validateGeneratedContent(
            JSON.parse(response.output_text),
          );
          return {
            content,
            metadata: {
              model: response.model,
              promptVersion: PROMPT_VERSION,
              inputTokens,
              outputTokens,
              attempts: attempt,
            },
          };
        } catch (error) {
          if (
            signal.aborted ||
            error instanceof OpenAI.APIConnectionTimeoutError
          ) {
            throw new GenerationError(
              504,
              "A geração demorou mais que o esperado. Tente novamente em alguns instantes.",
            );
          }
          if (error instanceof GenerationError) throw error;
          if (
            error instanceof InvalidGeneratedContent ||
            error instanceof SyntaxError
          ) {
            corrections =
              error instanceof InvalidGeneratedContent
                ? error.issues
                : [
                    "A resposta precisa respeitar integralmente o esquema JSON informado.",
                  ];
            if (attempt < 2) continue;
            throw new GenerationError(
              502,
              "O exercício gerado não passou na validação. Tente gerar outro exercício.",
            );
          }
          if (error instanceof OpenAI.APIError) {
            if (error.status === 401 || error.status === 403)
              throw new GenerationError(
                503,
                "A geração por IA está indisponível. A configuração do serviço precisa ser revisada.",
              );
            if (error.status === 429)
              throw new GenerationError(
                503,
                "O serviço de IA atingiu seu limite de uso. Tente novamente mais tarde.",
              );
            if (error.status === 400 || error.status === 404)
              throw new GenerationError(
                503,
                "O modelo configurado não está disponível para gerar exercícios neste ambiente.",
              );
          }
          throw new GenerationError(
            502,
            "Não foi possível acessar o serviço de IA. Tente novamente em alguns instantes.",
          );
        }
      }
      throw new GenerationError(502, "Não foi possível gerar o exercício.");
    },
  };
}

export function generatorFromEnvironment(): ExerciseGenerator | undefined {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return undefined;
  return createOpenAIGenerator({
    client: new OpenAI({ apiKey, maxRetries: 0, timeout: 60000 }),
    model: process.env.OPENAI_MODEL?.trim() || "gpt-6.1-terra",
  });
}
