# Guia funcional do frontend do Faxininha

Use este conteúdo como briefing no Claude Design. Ele descreve as páginas, os componentes e os comportamentos do escopo atual da aplicação. A proposta visual pode reorganizar os elementos, mantendo as funções e os fluxos descritos.

## Instrução para o Claude Design

Projete o frontend do Faxininha, uma aplicação para praticar refatoração, código limpo e princípios SOLID em TypeScript. A experiência principal é escolher ou gerar um exercício, entender o comportamento esperado, refatorar no navegador, consultar ajuda e enviar tentativas para revisão.

Crie uma proposta navegável em português do Brasil, com versões para desktop e celular. Priorize a leitura do enunciado, a edição do código e a compreensão do feedback. Use os exercícios reais apresentados neste briefing e contemple os estados de carregamento, erro, indisponibilidade e ausência de resultados.

Há liberdade para definir identidade visual, cores, tipografia, navegação e disposição dos painéis. O editor precisa de espaço suficiente para trabalhar com código. A interface deve incentivar a experimentação e explicar com clareza o resultado de cada ação.

## Contexto e regras do produto

- **Público:** pessoas aprendendo a melhorar a organização e a clareza de código, do nível iniciante ao intermediário.
- **Linguagem dos exercícios:** TypeScript.
- **Conteúdos:** código limpo e os cinco princípios SOLID.
- **Acesso:** direto à aplicação, sem cadastro, login ou identificação de aluno.
- **Rascunhos:** um rascunho por exercício, salvo no navegador quando o armazenamento local está disponível.
- **Histórico:** tentativas enviadas e seus resultados são compartilhados com todos que acessam a mesma instalação. A interface deve deixar isso explícito.
- **IA:** geração e revisão podem estar indisponíveis. Os exercícios existentes, as dicas, as referências e o histórico continuam acessíveis.
- **Avaliação:** a revisão por IA analisa o código por leitura. A aplicação não executa o código enviado nem comprova que ele preserva o comportamento.
- **Aprendizagem:** um exercício pode ter várias soluções válidas. A referência é uma possibilidade de refatoração.

O escopo atual não inclui perfil, painel individual de progresso, ranking, certificados, turmas, administração, cobrança, outras linguagens ou execução de testes no navegador. Notas numéricas e selos de aprovação também não fazem parte da avaliação atual.

## Mapa das telas

Existem quatro páginas principais. Os caminhos abaixo são os endereços atuais da aplicação.

| Página | Caminho atual | Objetivo |
| --- | --- | --- |
| Catálogo de exercícios | `#/` | Encontrar um desafio existente ou gerar um novo |
| Prática de um exercício | `#/exercises/:id` | Ler o desafio, editar código, pedir ajuda e enviar tentativas |
| Histórico de tentativas | `#/history` | Consultar os envios compartilhados e os limites de IA |
| Detalhe de uma tentativa | `#/history/:id` | Consultar o código e o resultado de um envio e retomar a prática |

O histórico pode abrir filtrado em `#/history?exerciseId=:id`. Geração de exercícios, dicas, referência e feedback são componentes das páginas; não exigem páginas próprias. “Como funciona” abre um modal informativo.

## Estrutura comum da aplicação

A navegação deve oferecer acesso a **Exercícios**, **Histórico** e **Como funciona**, com identificação da seção atual e um caminho claro de volta ao catálogo. A marca Faxininha leva ao início.

No desktop, a proposta pode usar navegação lateral ou superior. No celular, a navegação deve continuar acessível sem reduzir excessivamente a área do editor. Esse formato pode ser decidido durante o design.

As ações precisam ter rótulos claros, estados de foco e indicação de processamento. Erros devem aparecer perto da ação correspondente, com possibilidade de tentar novamente quando aplicável.

## Tela de catálogo de exercícios

### Objetivo

Ajudar a pessoa a escolher o que praticar e iniciar um exercício com poucas decisões.

### Conteúdo obrigatório

- Apresentação breve da proposta de prática de refatoração.
- Orientação do fluxo: escolher um exercício, refatorar e revisar a abordagem.
- Acesso à geração de exercícios por IA.
- Quantidade de exercícios disponíveis na biblioteca.
- Busca por título, descrição ou assunto.
- Filtro por assunto: **Todos**, **Código limpo** e **SOLID**.
- Filtro por dificuldade: **Todos os níveis**, **Iniciante** e **Intermediário**.
- Lista ou grade de exercícios.

Cada exercício deve apresentar título, descrição breve, assunto ou princípio SOLID, dificuldade, linguagem TypeScript, quantidade de linhas do código inicial e ação **Praticar**. Exercícios gerados por IA devem ter indicação de origem; os fixos precisam ser distinguíveis deles.

### Comportamento

Busca e filtros funcionam em conjunto. Selecionar um exercício abre a página de prática. Quando os filtros não retornarem resultados, exibir **Nenhum exercício encontrado**, explicar como ajustar a busca e oferecer **Limpar filtros**.

Prever carregamento inicial, falha ao carregar o catálogo com **Tentar novamente** e uma biblioteca sem itens. O estado sem itens é diferente de uma busca sem resultados.

### Exercícios reais para compor o design

| Título | Assunto | Dificuldade | Arquivo | Desafio |
| --- | --- | --- | --- | --- |
| Um pedido, muitas condições | Código limpo | Iniciante | `pedido.ts` | Melhorar nomes, eliminar números mágicos e simplificar o cálculo de um pedido |
| A classe que faz tudo | SRP | Intermediário | `fatura.ts` | Separar cálculo, formatação e notificação de faturas |
| Mais uma modalidade de frete | OCP | Intermediário | `frete.ts` | Permitir novas modalidades de entrega sem ampliar os condicionais do cálculo central |
| Notificar sem se prender ao console | DIP | Intermediário | `confirmacao.ts` | Desacoplar a confirmação de um pedido do mecanismo de notificação |

A biblioteca inicial tem esses quatro exercícios. LSP e ISP estão disponíveis na geração por IA, junto aos demais assuntos.

## Componente de geração de exercício

Este formulário pertence ao catálogo. Pode aparecer como seção, painel expansível ou modal, conforme a proposta visual.

### Campos e ações

| Campo | Opções |
| --- | --- |
| Assunto | Código limpo; SRP — Responsabilidade única; OCP — Aberto / fechado; LSP — Substituição de Liskov; ISP — Segregação de interfaces; DIP — Inversão de dependência |
| Dificuldade | Iniciante; Intermediário |
| Contexto | Pedidos e entregas; Pagamentos e descontos; Notificações; Controle de estoque |

São três seleções obrigatórias. O contexto é uma escolha entre essas opções. A ação principal é **Gerar exercício**.

### Estados e resultado

- **Verificando disponibilidade:** informar que a disponibilidade da geração está sendo consultada.
- **Disponível:** permitir configurar e gerar.
- **Gerando:** bloquear novos envios e alterações no formulário, mostrar **Gerando exercício…** e informar que a criação pode levar até um minuto.
- **Sucesso:** incluir o exercício na biblioteca e abrir diretamente sua página de prática.
- **IA indisponível:** explicar a indisponibilidade e manter o acesso aos exercícios existentes.
- **Erro, demora excessiva ou limite atingido:** explicar o motivo, preservar as seleções e permitir nova tentativa quando possível.

A conferência sintática do exercício gerado não equivale à validação do seu comportamento. Essa distinção deve ser clara na comunicação do produto.

## Tela de prática de um exercício

### Objetivo

Concentrar o trabalho de refatoração sem perder acesso às regras do desafio e aos recursos de ajuda.

### Identificação e navegação

Exibir título, assunto ou princípio, dificuldade, linguagem e origem do exercício. Oferecer **Todos os exercícios** e **Histórico deste exercício**. Este último abre o histórico com o filtro correspondente.

### Enunciado

O enunciado precisa conter contexto do problema, comportamento esperado em uma lista de requisitos e exemplos de entrada e saída. A organização deve permitir consultar esses itens durante a edição.

Para o exercício **Um pedido, muitas condições**, usar este conteúdo real:

> Uma loja calcula o total de pedidos com desconto para clientes VIP e frete por região. A função funciona, mas cada nova regra fica mais difícil de entender. Reorganize o código preservando o resultado.

- Somar preço × quantidade de todos os itens.
- Aplicar 10% de desconto sobre o subtotal para clientes VIP.
- Após o desconto, oferecer frete grátis a partir de R$ 200.
- Abaixo desse valor, cobrar R$ 15 de frete no Nordeste e R$ 25 nas demais regiões.
- Retornar o total como número, inclusive para um pedido sem itens.

Exemplo: `calc([{ p: 100, q: 2 }], true, "NE")` deve retornar `195`.

### Área de código

- Editor TypeScript com destaque de sintaxe e numeração de linhas. A implementação atual usa Monaco.
- Nome do arquivo em edição.
- Alternância entre **Seu código**, editável, e **Original**, somente leitura.
- Ação **Restaurar código original**, com confirmação antes de substituir o rascunho.
- Quantidade de linhas do rascunho.
- Estado **Rascunho salvo neste navegador**, quando o salvamento estiver disponível.
- Aviso para copiar o rascunho se o armazenamento local falhar.
- Editor simplificado como alternativa caso o editor avançado não carregue.

Consultar o original deve preservar as alterações. Ao reabrir o exercício no mesmo navegador, recuperar o rascunho local quando disponível.

### Envio de tentativa

A ação principal é **Enviar tentativa** e passa a **Enviar nova tentativa** após um resultado. Bloquear envios com código vazio, com mais de 30.000 caracteres ou enquanto outro envio estiver em andamento.

Antes de enviar para revisão por IA, informar que o código será enviado à OpenAI e que não será executado pela aplicação. Durante a revisão, mostrar processamento e permitir continuar editando. O resultado deve corresponder ao código enviado, mesmo que o rascunho mude enquanto a revisão acontece.

Se a revisão falhar, preservar o rascunho e o feedback anterior. Quando houver uma tentativa salva, oferecer acesso a ela no histórico. Uma falha da revisão por IA deve aparecer como falha, sem substituição silenciosa por feedback demonstrativo.

Prever também carregamento da página, exercício inexistente e falha de carregamento, com ações para tentar novamente e voltar ao catálogo.

## Componente de dicas progressivas

Fica na página de prática, próximo ao enunciado ou em uma área de ajuda acessível durante a edição.

- Oferecer três dicas em sequência, uma por solicitação.
- Usar ações como **Pedir dica 1 de 3**, **Pedir dica 2 de 3** e **Pedir dica 3 de 3**.
- Manter visíveis as dicas já abertas.
- Ao concluir, mostrar **Todas as dicas abertas** e desabilitar novos pedidos.
- Prever carregamento e falha ao buscar uma dica, preservando o rascunho.

As dicas reveladas são guardadas no navegador quando possível. Elas não dependem da disponibilidade da revisão por IA.

## Componente de solução de referência

O acesso **Ver solução de referência** abre uma confirmação. Ao confirmar, mostrar o código refatorado em modo de leitura, o nome do arquivo e explicações sobre as decisões tomadas.

O painel deve explicar que existem outras soluções válidas e permitir continuar trabalhando no rascunho. Consultar a referência não substitui o conteúdo do editor. A aplicação também não executa essa referência durante a prática.

Para exercícios antigos sem comentários específicos, apresentar critérios de comparação com esse rótulo, distinguindo-os de explicações sobre mudanças concretas.

Prever referência carregando, disponível e com erro de consulta. Depois de aberta, ela deve continuar acessível na página para comparação.

## Componente de feedback da tentativa

Este componente aparece na página de prática após o envio e no detalhe de uma tentativa no histórico.

### Conteúdo obrigatório

- Tipo do resultado: **Revisão por IA** ou **Roteiro de revisão**.
- Número da tentativa.
- Aviso sobre o alcance da avaliação.
- Resumo descritivo da abordagem.
- Pontos positivos, quando fornecidos.
- Critérios de revisão, cada um com título e explicação.
- Estados por critério quando fornecidos: **Melhorou**, **Parcial**, **Rever** ou **Não comprovado**.
- Observações específicas, quando fornecidas, com título, explicação, trecho de código, linhas do código enviado e sugestão de ajuste.
- Próximo passo concreto para continuar praticando.
- Acesso à tentativa salva no histórico, quando apresentado na página de prática.

### Situações que precisam ficar claras

Se a pessoa enviar o código original sem alterações, informar isso e usar os critérios para orientar a primeira refatoração. Se editar depois do envio, avisar que o feedback se refere à versão enviada.

Sem revisão por IA configurada, exercícios fixos retornam feedback demonstrativo e exercícios gerados retornam um roteiro de autoavaliação. Ambos precisam ser identificados como orientação sem análise individual do código. Os estados de avaliação dos critérios são opcionais nesses modos.

A revisão por IA não deve apresentar o comportamento como comprovado, nem sugerir que testes foram executados ou aprovados.

## Tela de histórico de tentativas

### Objetivo

Permitir consultar os envios da instalação, abrir seus resultados e localizar uma versão para retomar.

### Conteúdo e ações

- Título e explicação de que o histórico é compartilhado.
- Total de tentativas encontradas.
- Filtro por exercício, com opção **Todos os exercícios**.
- Ação **Atualizar**.
- Lista de tentativas, com número, título do exercício, assunto, data e hora, estado e tipo de feedback quando disponível.
- Mensagem de erro da tentativa, quando houver.
- Paginação com **Anterior**, **Próximas** e intervalo de resultados. Atualmente são 20 registros por página.
- Painel de limites compartilhados de IA.

Cada item abre o detalhe da tentativa. Ao mudar o filtro, voltar à primeira página. As datas devem aparecer no fuso local do navegador.

### Estados das tentativas

| Estado | Significado para a interface |
| --- | --- |
| Em processamento | O envio foi registrado e ainda aguarda resultado |
| Concluída | Há um resultado de revisão ou roteiro disponível |
| Falhou | A operação falhou; o código enviado permanece salvo |
| Interrompida | A operação ficou sem conclusão; o código permanece disponível para retomada |

Se houver tentativas em processamento, atualizar a consulta automaticamente. Consultar o histórico não solicita uma nova revisão à IA.

Prever carregamento, erro com nova tentativa e lista vazia. Para a lista vazia, apresentar **Nenhuma tentativa salva** e acesso ao catálogo; com filtro ativo, deixar claro que a ausência de resultados se refere ao exercício selecionado.

## Painel de limites compartilhados de IA

Este painel aparece no histórico, inclusive no detalhe de uma tentativa.

- Mostrar gerações utilizadas e limite diário.
- Mostrar revisões utilizadas e limite diário.
- Exibir quando as cotas serão renovadas, com data e hora no fuso do navegador.
- Explicar que o período de consumo usa UTC e que as cotas são compartilhadas por toda a instalação.
- Usar os valores recebidos do sistema. O padrão é de 20 gerações e 20 revisões diárias, mas os limites são configuráveis.

Pedidos aceitos que falham também podem consumir cota. Roteiros sem IA não consomem cota de revisão. Um limite esgotado deve ter mensagem própria nas ações de geração ou revisão, permitindo continuar a edição e a consulta dos conteúdos existentes.

O painel é de consulta. Alterar cotas e configurar credenciais não são funções do frontend atual.

## Tela de detalhe de uma tentativa

### Objetivo

Consultar exatamente o que foi enviado e o resultado correspondente, preservando o contexto daquele momento.

### Conteúdo obrigatório

- Acesso de volta a **Todas as tentativas**.
- Título do exercício, assunto, número da tentativa, data e hora do envio e estado da operação.
- Enunciado preservado no momento do envio, com contexto e requisitos, em área que pode ser expansível.
- Código enviado, somente leitura, com nome do arquivo e formatação preservada.
- Feedback salvo, usando o mesmo componente da página de prática.
- Mensagem de falha ou interrupção, quando houver, informando que o código está salvo.
- Ação **Continuar a partir desta tentativa**.
- Painel de limites compartilhados e ação **Atualizar**.

Quando disponíveis, modelo utilizado, versão do prompt e quantidade de solicitações podem aparecer como informação secundária, sem competir com o código e o feedback.

### Comportamento de retomada

Ao escolher **Continuar a partir desta tentativa**, carregar o código salvo como rascunho do exercício e abrir a página de prática. Se já existir um rascunho local diferente, pedir confirmação antes de substituí-lo. A tentativa histórica permanece intacta.

Se o navegador não conseguir salvar o rascunho, explicar o problema e orientar a copiar o código para continuar.

Prever tentativa em processamento com atualização automática, concluída com resultado, falha ou interrompida com código disponível, tentativa inexistente e erro de carregamento. A consulta de um resultado salvo não chama a IA novamente.

## Modais necessários

| Modal | Conteúdo | Ações |
| --- | --- | --- |
| Como funciona | Explicar escolha do exercício, edição, envio, dicas, referência, salvamento local e histórico compartilhado | Começar a praticar; Fechar |
| Restaurar código original | Avisar que o original substituirá o rascunho atual | Continuar editando; Restaurar original |
| Consultar solução de referência | Explicar que a referência será revelada e o rascunho será mantido | Continuar tentando; Consultar solução |
| Usar tentativa salva no editor | Avisar que o código histórico substituirá um rascunho local diferente | Manter rascunho atual; Usar código salvo |

Os modais devem ter fechamento visível, suporte a Escape e navegação por teclado, com foco devolvido ao elemento de origem ao fechar.

## Fluxos que o protótipo deve permitir percorrer

1. **Praticar um exercício existente:** catálogo → busca ou filtros → Praticar → ler enunciado → editar → enviar → consultar feedback → ajustar → enviar nova tentativa.
2. **Gerar um exercício:** catálogo → escolher assunto, dificuldade e contexto → gerar → aguardar → abrir o novo exercício na página de prática.
3. **Pedir ajuda:** página de prática → revelar dicas gradualmente → consultar referência após confirmação → continuar editando o mesmo rascunho.
4. **Consultar e retomar:** histórico → filtrar exercício → abrir tentativa → consultar código e resultado → continuar a partir dela → confirmar substituição quando necessário → editar.
5. **Lidar com indisponibilidade:** receber mensagem de geração ou revisão indisponível → continuar usando os exercícios, o editor e os recursos acessíveis.
6. **Lidar com falha de revisão:** manter rascunho e feedback anterior → abrir tentativa salva quando disponível → consultar o erro → retomar ou tentar enviar novamente.

## Requisitos de uso em desktop e celular

No desktop, explorar enunciado e editor lado a lado, com acesso fácil a dicas e feedback. No celular, organizar os conteúdos em sequência ou em abas claramente identificadas, preservando o código ao alternar entre áreas.

O código pode ter rolagem própria; a página deve caber na largura da tela. Informações de estado precisam combinar texto e sinal visual, sem depender apenas de cor. Garantir contraste, foco visível, rótulos nos campos, ações acessíveis por teclado e leitura confortável dos trechos de código.

Para avaliar a proposta, apresentar as quatro páginas, os componentes auxiliares, os quatro modais e exemplos dos estados principais. A identidade visual pode evoluir livremente, desde que as funções e os limites descritos continuem compreensíveis.

## Arquivos de referência do projeto

| Arquivo | Conteúdo relacionado |
| --- | --- |
| `README.md` | Escopo do produto, modos de operação, persistência e limites |
| `apps/web/src/App.tsx` | Navegação e estrutura comum da aplicação |
| `apps/web/src/CatalogPage.tsx` | Catálogo, busca e filtros |
| `apps/web/src/ExerciseWorkspace.tsx` | Página de prática e envio de tentativas |
| `apps/web/src/GenerateExercise.tsx` | Formulário de geração e seus estados |
| `apps/web/src/ExerciseHelp.tsx` | Dicas e solução de referência |
| `apps/web/src/FeedbackPanel.tsx` | Estrutura do feedback |
| `apps/web/src/HistoryPage.tsx` | Histórico, detalhe, cotas e retomada |
| `apps/api/src/exercises.ts` | Exercícios fixos e seus enunciados |
| `packages/contracts/src/index.ts` | Campos, opções, limites e estados disponíveis |
| `apps/web/src/ui/` | Componentes, estilos e tokens do kit visual |
| `apps/web/src/presentation.ts` | Adaptação dos dados da API para os componentes visuais |
