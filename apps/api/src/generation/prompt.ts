import {
  domainLabels,
  focusLabels,
  type GenerationRequest,
} from "../../../../packages/contracts/src/index.js";

export const PROMPT_VERSION = "exercise-v2";
const focusGuidance = {
  "clean-code":
    "Use nomes vagos, duplicação e números mágicos. Evite exigir arquitetura ou novas classes.",
  srp: "Misture responsabilidades com motivos de mudança distintos, como cálculo, apresentação e notificação simulada.",
  ocp: "Mostre uma regra central com condicionais por variante e peça uma extensão concreta sem modificar a regra central.",
  lsp: "Defina um contrato explícito com pré e pós-condições e uma hierarquia que dificulta substituição. Mostre a inconsistência no enunciado. Preserve o comportamento de negócio pretendido, sem exigir preservar o defeito de contrato.",
  isp: "Inclua uma interface excessiva que obriga consumidores a conhecer operações irrelevantes. Peça contratos menores conforme as necessidades reais.",
  dip: "Faça uma regra de negócio instanciar uma implementação de infraestrutura simulada. Peça um contrato mínimo e uma dependência recebida de fora.",
};

export const SYSTEM_PROMPT = `Você é um professor de refatoração que escreve exercícios em português brasileiro.
Crie um único exercício TypeScript autocontido em um arquivo .ts, com código propositalmente difícil de manter,
mas sintaticamente válido e com comportamento de negócio determinístico. Use entre 20 e 70 linhas no código inicial,
até 160 na referência. Não use imports, require, dependências, rede, arquivos, banco, eval ou serviços reais.
Defina tipos e interfaces necessários no próprio arquivo. Prefira domínio simples, objetos em memória e funções puras.
O enunciado deve definir regras, contrato público e casos de borda suficientes para avaliar uma refatoração.
Os exemplos precisam corresponder às regras e ao contrato público. Explique entradas inválidas e efeitos simulados.
O código inicial não deve revelar a solução nem rotular os problemas em comentários. Não inclua bugs arbitrários.
Concentre-se no princípio solicitado e adapte a complexidade ao nível. Mesmo no nível iniciante, mantenha o princípio solicitado.
A referência deve preservar o contrato e o comportamento pretendido; aceite outras soluções, sem impor herança ou interfaces desnecessárias.
Inclua comentários breves na referência explicando as decisões importantes. Em solutionExplanation, explique três mudanças concretas feitas na referência e o motivo de cada uma.
Os três reviewCheckpoints são critérios de autoavaliação, nunca afirmações de que a tentativa do aluno foi analisada.
As três hints devem ser progressivas. A primeira aponta uma pergunta; a segunda sugere uma direção; a terceira orienta uma mudança.
Não inclua a solução completa nos campos públicos (title, description, context, requirements, examples, initialCode).
Responda apenas no esquema fornecido. Não use cercas Markdown nos campos de código.`;

export function generationPrompt(request: GenerationRequest): string {
  return `Assunto: ${focusLabels[request.focus]} (${request.focus}).
Nível: ${request.difficulty}.
Domínio: ${domainLabels[request.domain]}.
Orientação pedagógica: ${focusGuidance[request.focus]}`;
}
