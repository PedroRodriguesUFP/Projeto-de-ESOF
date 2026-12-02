# ADR-0003: Assistente IA fundamentado no acervo, chamado pelo servidor, com registo de perguntas

- **Estado:** Aceite
- **Data:** 2026-12-02
- **Requisitos:** US-06, RNF03, RNF04, RNF05

## Contexto
A US-06 pede um assistente que responda a perguntas sobre as obras **apenas com base no acervo do MNSR** e que recuse educadamente perguntas fora do museu (RNF04). O docente pediu ainda que **fique registado o que é perguntado à IA**. Um modelo de linguagem (LLM) sozinho pode inventar factos ("alucinar"), a chave da API não pode ir para o repositório nem para o browser (RNF05) e o museu tem zonas sem rede (ADR-0001).

## Decisão
1. **`AssistenteService`** (camada de serviço) recebe a pergunta, valida-a (não vazia, até 500 caracteres) e envia ao modelo **só as fichas do catálogo** (`data/catalogo-exemplo.json`) como contexto, com instruções para não usar outro conhecimento. Como o catálogo é pequeno (11 obras), envia-se o catálogo inteiro; com um acervo grande, usar-se-ia a pesquisa `encontrarObrasRelevantes` para enviar só as fichas mais relevantes (RAG).
2. A resposta do modelo é pedida em **JSON com esquema fixo** (`dentroDoDominio`, `resposta`, `obrasCitadas`). O serviço **verifica a saída**: descarta IDs de obras que não existem (OA11) e, se a resposta estiver vazia ou inválida, não a mostra.
3. A ligação ao fornecedor fica num **gateway injetado** (`src/infra/AnthropicGateway.js`), tal como previsto no ADR-0002 (`AssistenteGateway`). O SDK oficial `@anthropic-ai/sdk` só é usado aí e no `server.js` (regra verificada pela análise estática).
4. A chamada à IA é feita **pelo servidor** (`POST /api/v1/assistente`); a chave fica no `.env` (fora do Git). O browser nunca vê a chave.
5. **Modo catálogo (sem IA):** sem chave, sem rede ou se a IA falhar, o assistente responde com a ficha da obra encontrada por pesquisa de palavras, ou recusa com sugestões. A aplicação nunca fica sem resposta.
6. **Registo de perguntas:** cada pergunta é guardada numa linha JSON em `logs/assistente-ia.log` (data, visitante anónimo `anon-xxxxxxxx`, pergunta sem emails/números longos, modo, modelo, obras citadas, início da resposta, duração e erro da IA). A pasta `logs/` está no `.gitignore`. Consulta: `npm run ia:registo`.
7. Proteções de custo e abuso: limite de 10 perguntas por minuto por IP, corpo do pedido até 2 KB e tempo máximo de 30 s por chamada.

## Alternativas consideradas
1. **Chamar a IA diretamente do browser:** mais simples, mas expunha a chave a qualquer visitante (viola RNF05). Rejeitada.
2. **`fetch` direto à API REST da Anthropic sem SDK:** zero dependências, mas teríamos de reimplementar tentativas, tempos limite e tipos de erro. Preferiu-se o SDK oficial (1 dependência, `npm audit` sem vulnerabilidades, versão fixada no `package-lock.json`).
3. **Só modo catálogo, sem LLM:** fiável e gratuito, mas não entende perguntas em linguagem natural ("quem é a senhora de casaco vermelho?"). Mantido como modo de recurso.
4. **Guardar o registo numa base de dados:** excessivo para o projeto; um ficheiro JSON Lines é simples e suficiente para análise.

## Consequências
- (+) Respostas limitadas ao acervo, com fontes (obras citadas) visíveis ao visitante.
- (+) Testável sem rede nem custos: os testes injetam um gateway/cliente falso.
- (+) Rastreabilidade: o registo permite ao docente e à equipa verificar perguntas e respostas.
- (−) Uma dependência externa nova (`@anthropic-ai/sdk`) → a CI passa a correr `npm ci` e `npm audit`.
- (−) Custo por pergunta com IA (tokens) e dependência de rede; mitigado pelo limite por IP e pelo modo catálogo.
- (−) As instruções reduzem, mas não eliminam, o risco de respostas erradas: a interface avisa que a IA pode errar.
