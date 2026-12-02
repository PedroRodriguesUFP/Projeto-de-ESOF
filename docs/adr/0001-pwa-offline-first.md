# ADR-0001: PWA com abordagem offline-first (cache local)

- **Estado:** Aceite e implementado (M6, 2026-12-02)
- **Data da proposta:** 2026-10-14
- **Atualização documental:** 2026-10-21

## Contexto

As galerias do piso -1 do museu podem apresentar rede pouco fiável. A **US-02** (issue #6) exige consultar um roteiro previamente gerado sem ligação e o **RNF01** define resposta local inferior a 1 segundo. A **US-04** (issue #8) e a **US-05** (issue #9) beneficiam de registo e consulta local do progresso da caça ao tesouro. Uma aplicação dependente apenas de chamadas à API na nuvem falharia nestas situações.

## Decisão proposta

Desenvolver uma **PWA** (*Progressive Web App*) com **Service Worker** para disponibilizar os recursos da aplicação em cache e **IndexedDB** para guardar localmente os roteiros, um catálogo/snapshot de obras e o progresso da caça ao tesouro. Operações pendentes de sincronização são marcadas com `sincronizado=false` e enviadas à API quando a rede regressar.

Esta é uma decisão arquitetural; **não significa que IndexedDB, Service Worker ou API REST já estejam implementados**. No M3/M4 existem serviços e repositórios em memória para demonstrar regras de negócio e sincronização.

## Alternativas consideradas

1. **Aplicação nativa Android/iOS:** pode oferecer integração com hardware, mas implica mais esforço de desenvolvimento e distribuição.
2. **Aplicação web apenas online:** tem menor complexidade inicial, mas não satisfaz os cenários offline da US-02 e RNF01.

## Consequências e riscos

- (+) Uma base de código web e continuidade da visita quando a rede falha, após os dados necessários terem sido previamente guardados.
- (+) Possibilidade de resposta local rápida (ainda carece de validação end-to-end).
- (−) Os dados em cache podem ficar desatualizados, por exemplo quando uma sala encerra; prever versão/data de atualização do catálogo.
- (−) A sincronização precisa de regras para duplicações e conflitos; hipótese inicial: conservar o progresso válido mais completo por identificador anónimo.
- (−) O assistente de IA da **US-06** (issue #10) poderá não funcionar offline; alternativa proposta: apresentar a ficha de obra previamente guardada.

## Implementação (M6)

- **Service Worker** `public/sw.js`: guarda a interface, os módulos, o catálogo e as 11 fotos; estratégia *cache primeiro, atualiza em segundo plano*; a API (`/api/`) vai sempre à rede. Manifesto em `public/manifest.webmanifest` (app instalável).
- **Armazenamento local:** usou-se `localStorage` em vez de IndexedDB (`RoteiroRepositoryLocal`, `ProgressoRepositoryLocal`). Motivo: os dados são poucos (um roteiro e o progresso, alguns KB), a API é mais simples de explicar e de testar (em Node usa-se `ArmazenamentoMemoria`, com a mesma interface). Se o catálogo passar a ser descarregado e editado no dispositivo, migrar para IndexedDB só exige um novo repositório com a mesma interface.
- **Sincronização:** `SincronizacaoService` envia o progresso pendente para `POST /api/v1/progresso` quando a rede regressa (evento `online`). Conflitos: o servidor **junta as pistas** de todos os envios do mesmo identificador anónimo (`ProgressoServidorService`), por isso nunca se perde progresso.
- Indicador «Modo Offline» no topo e no roteiro; o roteiro guardado mostra quanto tempo demorou a carregar.

## Verificações

Estado em 2026-12-02 (`tests/Offline.test.js`, `tests/PWA.test.js`, `tests/ProgressoServidor.test.js`):

- ✅ Roteiro pré-gerado lido do dispositivo em menos de 1 segundo (**US-02/RNF01**).
- ✅ Sem roteiro guardado e sem rede, a app explica que a primeira visita precisa de ligação.
- ✅ Sincronização após perda/restabelecimento de ligação, incluindo conflitos (união das pistas).
- ✅ Só se guarda o identificador anónimo e os códigos das pistas (**RNF03**).
- ⚠️ Em produção, o Service Worker só funciona em HTTPS (ou `localhost`).

Lista original (2026-10-21):

- Testar carregamento de um roteiro pré-gerado sem rede em menos de 1 segundo (**US-02/RNF01**).
- Confirmar o comportamento quando o visitante não possui roteiro em cache.
- Validar sincronização após perda/restabelecimento de ligação, incluindo situações de conflito.
- Verificar privacidade dos dados guardados localmente (**RNF03**).
