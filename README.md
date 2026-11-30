# Faxininha

Pratique refatoração, código limpo e SOLID: escolha um exercício fixo ou gere um desafio, edite no navegador, receba revisão por IA, peça dicas e compare com uma referência comentada.

## Executar

Requer Node.js 24 ou superior e npm.

```sh
npm ci
npm run dev
```

Frontend: http://127.0.0.1:5173. API: http://127.0.0.1:3333. O Vite encaminha `/api` ao backend. Use `API_PORT=3335 npm run dev` para alterar a porta da API e do proxy juntos.

## Configurar a OpenAI

Copie `.env.example` para `.env` e configure somente no servidor:

```dotenv
OPENAI_API_KEY=sua_chave_aqui
OPENAI_MODEL=gpt-6.1-terra
# Opcional: se omitido, a revisão usa OPENAI_MODEL.
# OPENAI_REVIEW_MODEL=gpt-6.1-terra
```

Reinicie após mudar `.env`. Variáveis já definidas no ambiente têm prioridade. `.env` e `.data/` estão ignorados pelo Git. Nunca use `VITE_OPENAI_API_KEY`: variáveis do Vite podem chegar ao navegador.

O modelo deve estar disponível na sua conta e aceitar a Responses API e Structured Outputs. Referências oficiais: [modelo padrão](https://developers.openai.com/api/docs/models/gpt-6.1-terra), [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) e [SDK Node.js](https://developers.openai.com/api/docs/quickstart).

Sem chave, exercícios fixos, dicas e referências funcionam. A geração fica desabilitada e o envio retorna um roteiro explicitamente identificado como autoavaliação. Com revisão configurada, falhas da OpenAI retornam erro e preservam o rascunho e o feedback anterior; não são substituídas silenciosamente por uma análise demonstrativa.

## Fluxo implementado

- Quatro exercícios fixos: código limpo, SRP, OCP e DIP.
- Geração com código limpo ou qualquer princípio SOLID, dificuldade e contexto de pedidos, pagamentos, notificações ou estoque.
- Validação do esquema com Zod e da sintaxe TypeScript com Babel, sem executar o código.
- Editor Monaco, consulta ao original, rascunho local e restauração com confirmação.
- Revisão por IA das tentativas em exercícios fixos e gerados, com pontos positivos, avaliação descritiva e observações ligadas a trechos e linhas do código enviado.
- Três dicas progressivas por exercício, com as já abertas salvas no navegador quando possível.
- Consulta explícita à referência, com confirmação, código, comentários de decisões e preservação do rascunho.

Na revisão, a OpenAI recebe enunciado, código inicial, critérios e tentativa. A solução reservada não é enviada como gabarito obrigatório: outras refatorações podem ser válidas. O código é tratado como dado não confiável, sem ferramentas do modelo.

**A revisão é feita por leitura e não executa testes.** O backend valida o formato e se cada trecho citado aparece nas linhas indicadas da tentativa, preservando linhas vazias. A dimensão de comportamento permanece marcada como não comprovada. A verificação sintática não comprova tipos, equivalência, correção dos exemplos ou qualidade pedagógica. Nenhum código do aluno ou do modelo é executado no servidor.

## Dados e compatibilidade

Os exercícios gerados ficam em `.data/generated-exercises.json`. O arquivo guarda conteúdo público, critérios, dicas, referência, comentários quando presentes, modelo, versão do prompt, data e contagem de tokens. Catálogo e detalhe não retornam dicas ou referências: são buscadas apenas nas ações correspondentes.

Novos exercícios usam o prompt `exercise-v2`, com comentários da solução. Arquivos da etapa anterior continuam legíveis; quando não possuem comentários de decisões, a interface identifica a limitação e apresenta os critérios para comparação. A revisão usa `review-v1`.

A gravação usa arquivo temporário e renomeação. Um arquivo corrompido impede a inicialização para evitar sobrescrever dados. Faça backup de `.data/`; configure outro caminho com `GENERATED_EXERCISES_PATH`.

O armazenamento atende uma única instância local, sem sincronização entre processos. A biblioteca é compartilhada, sem separação por usuário. Tentativas e histórico de revisão não são persistidos. Resultados concluídos podem ficar na memória para deduplicar reenvios. O contador da interface reinicia ao sair do exercício. Rascunhos e dicas abertas ficam no `localStorage`, quando disponível, sem sincronização entre navegadores. A API não impõe bloqueio pedagógico entre níveis de dica; a interface libera um por vez.

## Limites do piloto

- Uma geração e uma revisão por vez, com controles separados.
- Até 20 solicitações de geração e 20 de revisão aceitas por processo, incluindo falhas. Os contadores reiniciam com o servidor.
- Até duas chamadas por geração (6.000 tokens de saída cada) e por revisão (4.000 cada) para corrigir conteúdo ou formato inválido.
- Prazo total de 60 segundos por operação na integração, sem retries automáticos do SDK.
- Biblioteca de até 200 exercícios, sem remoção automática.
- `Idempotency-Key` deduplica gerações e revisões concluídas no mesmo processo. A interface reutiliza a chave ao repetir as mesmas escolhas ou o mesmo código; a deduplicação não sobrevive a reinícios.

Esses limites não representam cota mensal nem teto monetário. Logs incluem modelo, versão do prompt, tentativas e tokens, sem chave nem código. As chamadas usam `store: false`. O servidor inicia na interface local. Autenticação, cotas por aluno e banco de dados entram antes da liberação pública.

## Verificação e produção

```sh
npm test
npm run test:e2e
npm run build
npm start
```

O build verifica tipos e gera `dist/web` e `dist/api`. A produção serve ambos em http://127.0.0.1:3333. `PORT` e `HOST` configuram o servidor.

Testes da integração usam o SDK oficial com transporte simulado, sem chamadas pagas. Cobrem esquema, sintaxe, citações, retries limitados, recusa, erros, timeout, cotas, deduplicação, persistência e privacidade das referências. Apenas as referências fixas escritas no projeto são executadas nos testes para conferir os contratos; o servidor não executa exercícios.

Os testes de navegador geram o build e iniciam uma instância na porta 3334 com chave vazia e armazenamento isolado. Geração e revisão por IA usam respostas simuladas. Se necessário, execute `npx playwright install chromium` antes de testar.

## Estrutura e API

```text
apps/web/                     React, Vite, Monaco, prática e geração
apps/api/src/generation/      OpenAI, prompts, esquema, sintaxe e armazenamento
apps/api/src/review/          Revisão por IA e validação de citações
apps/api/src/learning/        Dicas e referências fixas
packages/contracts/           Tipos e validação compartilhados
tests/e2e/                    Fluxos no navegador
```

| Método | Rota                             | Resultado                                                                         |
| ------ | -------------------------------- | --------------------------------------------------------------------------------- |
| GET    | `/api/health`                    | Estado e modo de operação                                                         |
| GET    | `/api/capabilities`              | Disponibilidade da geração e da revisão                                           |
| GET    | `/api/exercises`                 | Resumos dos exercícios                                                            |
| POST   | `/api/exercises`                 | Gera com `{ "focus": "srp", "difficulty": "Intermediário", "domain": "pedidos" }` |
| GET    | `/api/exercises/:id`             | Conteúdo público e código inicial                                                 |
| POST   | `/api/exercises/:id/submissions` | Recebe `{ "code": "..." }` e retorna revisão ou roteiro identificado              |
| POST   | `/api/exercises/:id/hints`       | Recebe `{ "level": 1 }` e retorna dicas até esse nível (1 a 3)                    |
| POST   | `/api/exercises/:id/reveal`      | Recebe `{ "confirm": true }` e retorna referência e comentários                   |

Entradas inválidas retornam `400`; recusa do provedor, `422`; validação após duas tentativas, `502`; serviço indisponível, `503`; timeout, `504`; concorrência ou cota, `429`; reutilização de chave com outra entrada, `409`. Submissões aceitam até 30.000 caracteres.

## Próximas etapas

1. Histórico de tentativas, sessões, cotas por aluno e autenticação.
2. Piloto com alunos e revisão pedagógica dos exercícios.
