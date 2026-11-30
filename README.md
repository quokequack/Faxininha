# Faxininha

Ambiente de prática de refatoração, código limpo e SOLID. Escolha um exercício fixo ou gere um desafio em TypeScript pela API da OpenAI, refatore no navegador e consulte critérios de revisão.

## Executar

Requer Node.js 24 ou superior e npm.

```sh
npm ci
npm run dev
```

Frontend: http://127.0.0.1:5173. API: http://127.0.0.1:3333. O Vite encaminha `/api` ao backend. Para outra porta, use `API_PORT=3335 npm run dev`.

Sem chave, o catálogo de quatro exercícios funciona e a geração fica desabilitada com uma mensagem de disponibilidade.

## Configurar a OpenAI

Copie `.env.example` para `.env` e preencha a chave somente no servidor:

```dotenv
OPENAI_API_KEY=sua_chave_aqui
OPENAI_MODEL=gpt-6.1-terra
```

Reinicie o servidor após mudar o arquivo. Desenvolvimento e produção leem `.env` automaticamente; variáveis já definidas no ambiente têm prioridade. `.env` e `.data/` estão ignorados pelo Git. Nunca use `VITE_OPENAI_API_KEY`: variáveis do Vite podem chegar ao navegador.

O modelo pode ser trocado por outro disponível na conta que aceite a Responses API e Structured Outputs. O padrão é `gpt-6.1-terra`, com suporte documentado a ambos. Disponibilidade e cobrança dependem da conta da API. Referências oficiais: [modelo](https://developers.openai.com/api/docs/models/gpt-6.1-terra), [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) e [SDK Node.js](https://developers.openai.com/api/docs/quickstart).

## Implementado

- Quatro exercícios fixos: código limpo, SRP, OCP e DIP.
- Geração por IA com código limpo ou qualquer princípio SOLID, dificuldade e contexto.
- Contextos de pedidos, pagamentos, notificações e estoque.
- Enunciado, requisitos, exemplos e um arquivo TypeScript independente por exercício.
- Validação de esquema com Zod e sintaxe TypeScript com Babel, sem executar o programa.
- Uma regeneração limitada quando a resposta vem incompleta ou falha na validação.
- Editor Monaco, consulta ao original, rascunho local por exercício e restauração com confirmação.
- Exercícios gerados disponíveis no catálogo após reiniciar o servidor.
- Critérios de revisão do exercício gerado, liberados ao enviar uma tentativa.

**A análise da tentativa por IA é a próxima etapa.** Os critérios são gerados junto com o exercício e não avaliam o código enviado. Os exercícios fixos mantêm feedback demonstrativo. A verificação de sintaxe não comprova tipos, equivalência de comportamento, correção dos exemplos ou qualidade pedagógica. Nenhum código do aluno ou do modelo é executado no servidor.

## Dados e limites do piloto

Os exercícios gerados ficam em `.data/generated-exercises.json`. O arquivo contém conteúdo público, critérios, dicas, referência, modelo, versão do prompt, data e contagem de tokens das respostas recebidas. Dicas e solução ficam reservadas no backend para a próxima etapa e não são enviadas pelo catálogo nem pelo detalhe.

A gravação usa arquivo temporário e renomeação. Um arquivo corrompido impede a inicialização para evitar sobrescrever dados. Faça backup de `.data/`. Configure outro caminho com `GENERATED_EXERCISES_PATH`.

Este armazenamento atende uma única instância local, sem sincronização entre processos. Todos os exercícios gerados pertencem à biblioteca compartilhada do piloto, sem separação por usuário.

- Uma geração por vez.
- Até 20 solicitações aceitas por processo, incluindo falhas; o contador reinicia com o servidor.
- Até duas chamadas à OpenAI por solicitação, limitadas a 6.000 tokens de saída cada.
- Prazo total de 60 segundos na integração e sem retries automáticos do SDK.
- Biblioteca de até 200 exercícios, sem remoção automática.
- `Idempotency-Key` evita repetir uma geração já concluída no mesmo processo. A interface reutiliza a chave ao tentar novamente com as mesmas escolhas; a deduplicação não sobrevive a reinícios.

Esses limites não representam cota mensal nem teto monetário. Os logs de geração incluem modelo, versão do prompt, tentativas e tokens; não incluem chave nem código. O servidor inicia na interface local. Autenticação, cotas por aluno e banco de dados entram antes da liberação pública.

Tentativas não são persistidas no servidor e seu contador reinicia ao sair do exercício. Rascunhos ficam no `localStorage`, quando disponível, sem sincronização entre navegadores.

## Verificação e produção

```sh
npm test
npm run test:e2e
npm run build
npm start
```

O build verifica tipos e gera `dist/web` e `dist/api`. A produção serve ambos em http://127.0.0.1:3333. `PORT` e `HOST` configuram o servidor; no desenvolvimento, use `API_PORT` para configurar a API e o proxy juntos.

Os testes da integração usam o SDK oficial com transporte simulado, sem chamadas pagas. Cobrem esquema, sintaxe, regeneração, recusa, erros do provedor, timeout, limites, persistência e separação entre dados públicos e privados.

Os testes de navegador geram o build e iniciam uma instância na porta 3334 com chave vazia e armazenamento isolado. As telas de geração usam respostas simuladas. Se necessário, instale o navegador com `npx playwright install chromium`.

## Estrutura e API

```text
apps/web/                     React, Vite, Monaco e formulário de geração
apps/api/src/generation/      OpenAI, prompts, esquema, sintaxe e armazenamento
apps/api/src/exercises.ts     Catálogo fixo
packages/contracts/           Tipos e validação compartilhados
tests/e2e/                    Fluxos no navegador
```

| Método | Rota                             | Resultado                                                                         |
| ------ | -------------------------------- | --------------------------------------------------------------------------------- |
| GET    | `/api/health`                    | Estado e modo de operação                                                         |
| GET    | `/api/capabilities`              | Disponibilidade da geração                                                        |
| GET    | `/api/exercises`                 | Resumos dos exercícios fixos e gerados                                            |
| POST   | `/api/exercises`                 | Gera com `{ "focus": "srp", "difficulty": "Intermediário", "domain": "pedidos" }` |
| GET    | `/api/exercises/:id`             | Conteúdo público e código inicial                                                 |
| POST   | `/api/exercises/:id/submissions` | Recebe `{ "code": "..." }` e retorna critérios, sem analisar o código             |

Entradas inválidas retornam `400`; falha de validação após duas tentativas, `502`; serviço indisponível, `503`; timeout, `504`; concorrência ou limite local, `429`. Submissões aceitam até 30.000 caracteres.

## Próximas etapas

1. Revisão por IA, dicas graduais e solução comentada.
2. Histórico de tentativas, sessões, cotas e autenticação.
3. Piloto com alunos e revisão pedagógica.
