# Faxininha

Ambiente de prática de refatoração, código limpo e SOLID. A primeira etapa implementa o fluxo com dados fixos: escolher um exercício, editar TypeScript, enviar uma tentativa e consultar um roteiro de revisão.

## Requisitos e execução

- Node.js 24 ou superior e npm.
- Nenhuma chave da OpenAI é necessária nesta etapa.

```sh
npm ci
npm run dev
```

Frontend: http://127.0.0.1:5173. API: http://127.0.0.1:3333. O Vite encaminha `/api` ao backend durante o desenvolvimento. Para outra porta da API, use `API_PORT=3334 npm run dev`.

## Verificação e build

```sh
npm test
npm run test:e2e
npm run build
npm start
```

O build verifica os tipos e gera `dist/web` e `dist/api`. Em produção, a API também serve o frontend em http://127.0.0.1:3333. `PORT` e `HOST` configuram o servidor Node.js. No desenvolvimento, use `API_PORT` para configurar a API e o proxy juntos.

Os testes de navegador usam Playwright, geram o build e iniciam uma instância de produção na porta 3334 automaticamente. Se o Chromium não estiver instalado, execute `npx playwright install chromium` antes de `npm run test:e2e`.

## Estrutura

```text
apps/web/              React, Vite, Monaco e estilos
apps/api/src/          Fastify, catálogo e feedbacks fixos
packages/contracts/   Tipos e validação compartilhados
```

O projeto usa um único `package.json` para simplificar esta primeira etapa. O editor e os workers do Monaco são servidos pela aplicação, sem depender de um CDN para editar código.

## Comportamento desta etapa

- Quatro exercícios: código limpo, SRP, OCP e DIP.
- Busca e filtros por assunto e dificuldade.
- Editor com TypeScript e consulta ao código original.
- Rascunho salvo em `localStorage`, separado por exercício, quando disponível.
- Restauração do original com confirmação.
- Validação da tentativa e feedback fixo identificado como demonstração.
- Layout responsivo e editor simplificado como alternativa em caso de falha do Monaco.

As tentativas não são persistidas no servidor e o contador é reiniciado ao sair do exercício. O feedback não analisa o código enviado e não comprova correção. Nenhum código do aluno é executado. O rascunho salvo não sincroniza entre navegadores e pode ser perdido se os dados locais forem apagados.

## API

| Método | Rota                             | Resultado                                                                      |
| ------ | -------------------------------- | ------------------------------------------------------------------------------ |
| GET    | `/api/health`                    | Estado e modo de operação                                                      |
| GET    | `/api/exercises`                 | Resumos dos exercícios                                                         |
| GET    | `/api/exercises/:id`             | Enunciado, requisitos, exemplos e código                                       |
| POST   | `/api/exercises/:id/submissions` | Recebe `{ "code": "..." }` e retorna `{ "submission": ... }` com feedback fixo |

As submissões aceitam até 30.000 caracteres e não são executadas. O servidor inicia restrito à interface local. Antes de expor publicamente, implementar autenticação/sessões, limites de consumo e demais controles previstos no MVP.

## Próximas etapas

1. Geração real com a API da OpenAI, validação de esquema e de sintaxe.
2. Revisão por IA, dicas graduais e solução comentada.
3. Persistência de tentativas, sessões e limites de consumo.
4. Piloto com alunos e revisão pedagógica dos exercícios.
