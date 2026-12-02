# Faxininha

Pratique refatoração, código limpo e SOLID: escolha ou gere um exercício, refatore no navegador, receba revisão por IA e consulte dicas e referências comentadas. Tentativas e revisões ficam em um histórico compartilhado, sem sessão, login, cadastro ou identificação de aluno.

## Executar

Requer Node.js 24 ou superior e npm. O banco usa o SQLite integrado ao Node.js, sem instalar um serviço separado.

```sh
npm ci
npm run dev
```

Frontend: http://127.0.0.1:5173. API: http://127.0.0.1:3333. O Vite encaminha `/api` ao backend. Use `API_PORT=3335 npm run dev` para alterar a porta da API e do proxy juntos.

## Configurar

Copie `.env.example` para `.env` e configure somente no servidor:

```dotenv
OPENAI_API_KEY=sua_chave_aqui
OPENAI_MODEL=gpt-6.1-terra
# OPENAI_REVIEW_MODEL=gpt-6.1-terra
# DATABASE_PATH=.data/faxininha.sqlite
# DAILY_GENERATION_LIMIT=20
# DAILY_REVIEW_LIMIT=20
```

Reinicie após alterar `.env`. Variáveis do ambiente têm prioridade. Sem chave, exercícios fixos, dicas, referências e histórico funcionam; a geração fica desabilitada e o envio retorna um roteiro identificado como autoavaliação. A revisão usa `OPENAI_MODEL` se `OPENAI_REVIEW_MODEL` for omitido.

`.env` e `.data/` estão ignorados pelo Git. Não use `VITE_OPENAI_API_KEY`, pois variáveis do Vite podem chegar ao navegador. Referências: [modelo padrão](https://developers.openai.com/api/docs/models/gpt-6.1-terra), [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) e [SQLite do Node.js](https://nodejs.org/api/sqlite.html).

## Fluxo

- Quatro exercícios fixos: código limpo, SRP, OCP e DIP.
- Geração para código limpo ou qualquer princípio SOLID, por dificuldade e contexto.
- Validação de esquema com Zod e sintaxe TypeScript com Babel.
- Monaco, consulta ao original, rascunho local e restauração com confirmação.
- Revisão por IA com pontos positivos, avaliação descritiva e observações ligadas a trechos e linhas da tentativa.
- Três dicas progressivas, salvas no navegador quando possível.
- Referência comentada consultada após confirmação, preservando o rascunho.
- Histórico com paginação, filtro por exercício, código enviado, enunciado da época, resultado, modelo, versão do prompt e estados de falha.
- Retomada de uma tentativa antiga no editor, com confirmação se houver um rascunho diferente.
- Consulta dos limites diários compartilhados na tela de histórico.

O histórico é acessível a todos que acessam esta instalação. Não há contas, cookies de sessão, identidade de navegador ou cotas por aluno. Rascunhos e dicas continuam locais ao navegador; tentativas enviadas ficam no banco compartilhado. Abrir uma tentativa antiga não chama a OpenAI novamente.

## Persistência e migração

O banco padrão é `.data/faxininha.sqlite`. Ele guarda exercícios gerados, tentativas, resultados de revisão, erros, metadados, deduplicação e consumo diário. Código e enunciado são preservados por tentativa, incluindo linhas vazias. A lista do histórico retorna apenas resumos; o código completo e o feedback são buscados no detalhe.

Na primeira inicialização com um JSON antigo, o servidor importa `.data/generated-exercises.json` em uma transação, sem apagar ou alterar o arquivo. `GENERATED_EXERCISES_PATH` configura outro arquivo de origem. A importação é registrada por caminho e não é repetida após sucesso. Arquivos inválidos interrompem essa primeira importação sem substituir registros já existentes. Referências antigas sem comentários continuam disponíveis e apresentam os critérios para comparação.

O SQLite usa transações, chaves únicas e WAL. A gravação do exercício gerado e do resultado da operação ocorre na mesma transação. Tentativas são salvas antes de chamar a revisão por IA; uma falha do provedor preserva o código e o erro para consulta e retomada. Operações que ficarem sem conclusão por mais de dois minutos aparecem como interrompidas ao consultar o histórico ou reenviar. Não há reenvio automático após reiniciar.

Use uma instância do servidor por instalação. Para backup por cópia, pare o servidor e copie `.data/` ou o arquivo configurado e seus arquivos auxiliares. Não há exclusão automática de tentativas.

## Limites e deduplicação

- Até 20 solicitações de geração e 20 de revisão por dia UTC, configuráveis entre 0 e 10.000.
- Contadores persistidos: reiniciar o servidor não renova a cota. A renovação ocorre à meia-noite UTC; a tela mostra a hora no fuso do navegador.
- Solicitações aceitas que falham também consomem cota; chamadas bloqueadas e reenvios já concluídos não consomem outra unidade.
- Uma geração e uma revisão de IA em andamento por vez, com controles separados.
- Até duas chamadas por geração (6.000 tokens de saída cada) e por revisão (4.000 cada) para corrigir conteúdo ou formato inválido.
- Prazo total de 60 segundos por operação na integração, sem retries automáticos do SDK.
- Até 200 exercícios gerados na biblioteca.
- `Idempotency-Key` deduplica operações concluídas mesmo após reinício. Reutilizar a chave com outra entrada retorna conflito. Repetir uma solicitação que falhou permite tentar novamente, consome outra unidade de cota e atualiza a mesma tentativa lógica; uma nova chave cria outra tentativa.

As cotas são globais e não representam teto monetário. Tokens registrados referem-se às respostas de operações concluídas e não substituem a cobrança do provedor; uma chamada que falha pode ter custo sem metadados disponíveis. Roteiros sem IA não consomem cota de revisão. Logs incluem modelo, prompt, tentativas e tokens, sem registrar código ou chave. As chamadas usam `store: false` e não oferecem ferramentas ao modelo.

## Limites da avaliação

A OpenAI recebe enunciado, código inicial, critérios e tentativa. A solução reservada não é usada como gabarito obrigatório. A resposta é validada quanto ao esquema e à correspondência das citações com as linhas enviadas. O código é tratado como dado não confiável.

**A revisão é feita por leitura, sem executar testes.** Comportamento permanece marcado como não comprovado. Validação sintática não comprova tipos, equivalência, exemplos ou qualidade pedagógica. O servidor não executa código do aluno ou do modelo. Falhas da revisão retornam erro e preservam o rascunho e o feedback anterior na interface, sem substituição silenciosa por uma demonstração.

## Verificação e produção

```sh
npm test
npm run test:e2e
npm run build
npm start
```

O build verifica tipos e gera `dist/web` e `dist/api`. Produção serve ambos em http://127.0.0.1:3333. `PORT` e `HOST` configuram o servidor; o padrão é acesso local.

Testes usam o SDK oficial com transporte simulado, sem chamadas pagas. Cobrem geração, revisão, limites, persistência após reinício, mudança de dia, importação, falhas, deduplicação e privacidade das referências. Apenas as referências fixas escritas no projeto são executadas nos testes de contrato. Os testes de navegador usam chave vazia e um banco isolado em `node_modules/.cache/faxininha/`; o banco de trabalho não é usado. Se necessário, execute `npx playwright install chromium`.

## Estrutura e API

```text
apps/web/                     React, Vite, Monaco, histórico e prática
apps/web/src/ui/              Componentes e tokens do kit faxininha-ui
apps/web/src/presentation.ts  Adaptação dos contratos da API para o kit visual
apps/api/src/generation/      OpenAI, esquema, sintaxe e importador JSON legado
apps/api/src/review/          Revisão por IA e validação de citações
apps/api/src/learning/        Dicas e referências fixas
apps/api/src/storage/         SQLite, tentativas, cotas e deduplicação
packages/contracts/           Tipos e validação compartilhados
tests/e2e/                    Fluxos no navegador
```

O frontend usa o kit `faxininha-ui`, com seus componentes, estilos e tema do Monaco em `apps/web/src/ui/`. As páginas conectam o kit à API existente; os tipos de apresentação são adaptados em `presentation.ts`. No celular, as abas da prática mantêm o editor montado ao alternar entre enunciado, código, ajuda e feedback. As fontes Inter e JetBrains Mono são carregadas pelo Google Fonts, com alternativas locais definidas nos tokens.

| Método | Rota                                                | Resultado                                                                         |
| ------ | --------------------------------------------------- | --------------------------------------------------------------------------------- |
| GET    | `/api/health`                                       | Estado e modo de operação                                                         |
| GET    | `/api/capabilities`                                 | Disponibilidade da geração e revisão                                              |
| GET    | `/api/usage`                                        | Consumo, limites e próxima renovação diária                                       |
| GET    | `/api/exercises`                                    | Resumos dos exercícios                                                            |
| POST   | `/api/exercises`                                    | Gera com `{ "focus": "srp", "difficulty": "Intermediário", "domain": "pedidos" }` |
| GET    | `/api/exercises/:id`                                | Conteúdo público e código inicial                                                 |
| POST   | `/api/exercises/:id/submissions`                    | Salva `{ "code": "..." }` e retorna revisão ou roteiro                            |
| GET    | `/api/submissions?exerciseId=...&limit=20&offset=0` | Histórico compartilhado paginado                                                  |
| GET    | `/api/exercises/:id/submissions`                    | Histórico do exercício, com `limit` e `offset`                                    |
| GET    | `/api/submissions/:id`                              | Código, enunciado, resultado ou erro da tentativa                                 |
| POST   | `/api/exercises/:id/hints`                          | Retorna dicas até `{ "level": 1 }`, de 1 a 3                                      |
| POST   | `/api/exercises/:id/reveal`                         | Retorna referência com `{ "confirm": true }`                                      |

Entradas inválidas: `400`; recusa: `422`; validação após duas chamadas: `502`; serviço indisponível: `503`; timeout: `504`; concorrência ou cota: `429`; chave reutilizada com outra entrada: `409`. Submissões aceitam até 30.000 caracteres. A paginação aceita até 50 resultados por página.

## Próxima etapa

Piloto com alunos e revisão pedagógica dos exercícios e feedbacks. Autenticação e cadastro permanecem fora do escopo atual.
