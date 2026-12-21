# Dívida técnica

Este ficheiro lista os atalhos e limitações que ficam na release candidate (1.0.0-rc.1). Segue a sessão 13 (§6): qualquer limitação mantida de propósito tem de estar escrita aqui, para quem vier a seguir saber o que falta e porquê.

Usamos o **quadrante de Martin Fowler**, com duas perguntas:

- **Deliberada ou inadvertida?** Sabíamos do atalho quando o fizemos, ou só demos por ele depois?
- **Prudente ou imprudente?** Pesámos as consequências e deixámos registo, ou não?

| | Prudente | Imprudente |
| --- | --- | --- |
| **Deliberada** | DT-01, DT-02, DT-03, DT-04, DT-06, DT-07 | DT-08 (proposta) |
| **Inadvertida** | DT-05, DT-09, DT-10 | — |

A classificação de cada item é uma **proposta** feita a partir do código e da documentação. Onde só a equipa sabe se o atalho foi consciente, deixámos um marcador.

## Resumo

| ID | Dívida | Quadrante | Impacto | Quando pagar |
| --- | --- | --- | --- | --- |
| DT-01 | `localStorage` em vez de IndexedDB | Deliberada · prudente | Baixo | Se o catálogo passar a ser guardado no telemóvel |
| DT-02 | Código QR escrito à mão (sem câmara) | Deliberada · prudente | Médio | Próxima iteração depois da RC |
| DT-03 | Progresso no servidor só em memória | Deliberada · prudente | Médio | Antes de pôr o servidor em produção |
| DT-04 | Análise estática feita por nós | Deliberada · prudente | Médio | **Quase paga** (ESLint ativo no `npm run lint` e na CI) |
| DT-05 | Códigos QR sem assinatura | Inadvertida · prudente | Baixo (prémio fictício) | Parte paga nesta revisão; o resto se houver prémios reais |
| DT-06 | Pasta `/src/` pública | Deliberada · prudente | Baixo | Próxima iteração |
| DT-07 | Respostas reais da IA por validar | Deliberada · prudente | Alto | **Antes da entrega final** |
| DT-08 | Pull requests sem revisão formal | Deliberada · imprudente (proposta) | Médio | Já, nos próximos PRs |
| DT-09 | CI só corre em Linux | Inadvertida · prudente | Alto (já causou um bug) | Já |
| DT-10 | Interface (`public/app.js`) sem testes automáticos | Inadvertida · prudente | Médio | Próxima iteração |

---

## DT-01 — `localStorage` em vez de IndexedDB

- **O que é:** a ADR-0001 previa IndexedDB para guardar o roteiro e o progresso no telemóvel. Na implementação usámos `localStorage` (`src/dados/RoteiroRepositoryLocal.js`, `src/dados/ProgressoRepositoryLocal.js`). A razão está escrita na própria ADR-0001: os dados são poucos (alguns KB) e a API é mais simples de testar.
- **Quadrante:** deliberada e prudente. A decisão está registada na ADR-0001. O `AI_LOG.md` (M6.FINAL) indica que a decisão humana ainda está pendente. [a preencher pela equipa: confirmar que aceitam esta decisão]
- **Impacto:** baixo hoje. O `localStorage` só guarda texto, é síncrono e tem pouco espaço (normalmente uns 5 MB por site). Não serve se o catálogo completo, com fotos, tiver de ser guardado e atualizado no dispositivo.
- **Plano:** criar um repositório IndexedDB com a mesma interface (`obter`, `guardar`, `listarPorSincronizar`). Os serviços não mudam, porque recebem o repositório por injeção (ADR-0002).
- **Quando:** só quando o catálogo passar a ser descarregado e editado no telemóvel.

## DT-02 — Código QR escrito à mão, sem câmara

- **O que é:** a US-04 fala em "ler o QR Code". Na interface, o visitante escreve o código num campo (`#qrCode`) e carrega no botão (`#submitQR`) em `public/app.js`. Não há acesso à câmara (`getUserMedia`) nem leitura de códigos de barras.
- **Quadrante:** deliberada e prudente. A limitação está escrita no README e em `docs/rastreabilidade.md`.
- **Impacto:** médio na experiência. Uma criança tem de escrever `QR-001` em vez de apontar o telemóvel. A regra de negócio (pista válida, pista repetida, prémio) está toda feita e testada.
- **Plano:** ler o código pela câmara (API `BarcodeDetector` onde existir, ou uma biblioteca) e manter o campo escrito como alternativa. A câmara só funciona em HTTPS.
- **Quando:** próxima iteração depois da RC.

## DT-03 — Progresso do lado do servidor só em memória

- **O que é:** o `server.js` usa `ProgressoRepositoryMemoria`. O próprio código o diz: *"em memória: perde-se ao reiniciar o servidor"*.
- **Quadrante:** deliberada e prudente.
- **Impacto:** médio. O visitante não perde o progresso, porque o telemóvel guarda a sua cópia. Perde-se a cópia do servidor: depois de um reinício, o servidor só volta a saber das pistas quando o telemóvel enviar uma pista nova. Com vários servidores, cada um teria a sua memória.
- **Plano:** um repositório persistente (ficheiro JSON ou SQLite) com a mesma interface de `ProgressoRepositoryMemoria`.
- **Quando:** antes de o servidor ir para produção.

## DT-04 — Análise estática feita por nós (`scripts/static-analysis.js`)

- **O que é:** para não ter dependências, escrevemos um script que verifica a sintaxe (`node --check`), procura alguns padrões proibidos com expressões regulares (`eval`, `debugger`, chaves de API), e confirma as regras de camadas (ADR-0002) e do SDK da IA (ADR-0003).
- **Quadrante:** deliberada e prudente.
- **Impacto:** médio. Não deteta variáveis por usar, código morto, complexidade, nem regras de estilo. As expressões regulares podem falhar casos (por exemplo, uma chave partida em duas linhas).
- **Estado: quase paga.** Na revisão de 2026-12-21 entrou o ESLint (`eslint.config.js`: regras recomendadas + `eqeqeq`, `prefer-const`, `no-unused-vars`, aviso de complexidade > 12), corrido por `npm run lint` e, portanto, pela CI. A primeira execução já obrigou a corrigir um `let` desnecessário e a dividir uma função do servidor demasiado complexa. As regras de arquitetura do script próprio continuam a ser úteis e devem ficar até haver regras equivalentes no ESLint (por exemplo `no-restricted-imports`).
- **Quando:** acabar de pagar na próxima iteração (passar as regras de camadas para o ESLint ou mantê-las documentadas).

## DT-05 — Códigos QR sem assinatura

- **O que é:** os códigos das pistas (`QR-001`, `QR-002`, `QR-003`) são texto simples e estão em `data/catalogo-exemplo.json`, que é público (a PWA precisa dele para funcionar sem rede). Qualquer pessoa pode ler o ficheiro e completar a caça sem visitar o museu. Até esta revisão, o servidor (`POST /api/v1/progresso`) aceitava qualquer código com o formato certo, mesmo inventado.
- **Quadrante:** inadvertida e prudente (proposta). A sessão 10 sugere assinar os QR com HMAC; só demos pela falta na revisão de segurança. [a preencher pela equipa: confirmar se o problema já era conhecido]
- **Impacto:** baixo, porque o prémio é fictício (US-05). Seria alto com prémios reais.
- **O que já foi pago:** o servidor passou a validar as pistas contra o catálogo e a usar o total de pistas do servidor (teste "US-04 (servidor): com o catálogo, recusa pistas inventadas…" em `tests/ProgressoServidor.test.js`, acrescentado nesta revisão).
- **O que falta:** códigos assinados pelo servidor (HMAC) e não publicar a lista de códigos válidos. Há uma tensão com o modo offline: se o telemóvel valida sem rede, tem de saber quais os códigos válidos. Uma saída é validar offline só o formato e confirmar a assinatura quando houver rede.
- **Quando:** se o museu quiser prémios reais.

## DT-06 — A pasta `/src/` é pública

- **O que é:** a PWA importa os módulos diretamente (`public/app.js` faz `import … from '../src/…'`), por isso o servidor serve `/src/` (`PASTAS_PUBLICAS` em `src/apresentacao/servidor.js`). Isto expõe também código que só corre no servidor, incluindo as instruções de sistema do assistente (`INSTRUCOES_SISTEMA` em `src/infra/AnthropicGateway.js`).
- **Quadrante:** deliberada e prudente.
- **Impacto:** baixo. Não há segredos nesses ficheiros: a chave vem de `process.env` e a análise estática procura chaves escritas no código. Mas quem lê as instruções de sistema fica com mais pistas para tentar *prompt injection*.
- **Plano:** servir só os módulos que a PWA usa (`src/dominio/`, `src/dados/`, `src/servico/` e `src/infra/Logger.js`), ou gerar um pacote para `public/` num passo de *build*.
- **Quando:** próxima iteração.

## DT-07 — Respostas reais da IA ainda não validadas

- **O que é:** os testes do assistente usam um *gateway* falso. Ninguém testou ainda o modo IA com uma chave real. A tabela "Validação das respostas do assistente" no `docs/AI_LOG.md` está por preencher.
- **Quadrante:** deliberada e prudente. A limitação está escrita no `AI_LOG.md` (M6.IA) e em `docs/rastreabilidade.md`.
- **Impacto:** alto para a US-06 e o RNF04. Não há prova de que o modelo real recusa perguntas fora do museu, resiste a *prompt injection* e só cita obras do acervo.
- **Plano:** com a chave no `.env`, fazer as 4 perguntas da tabela do `AI_LOG.md` (e mais uma ou duas), ver o resultado com `npm run ia:registo` e registar a verificação humana de cada resposta.
- **Quando:** antes da entrega final. [a preencher pela equipa: data e resultado da validação]

## DT-08 — Pull requests sem revisão formal

- **O que é:** a Definition of Done da sessão 3 pede a aprovação formal de pelo menos um colega em cada PR. O histórico mostra PRs a serem fundidos, mas não temos evidência de aprovações. Quase todo o desenvolvimento foi feito no ramo `feature/m0-perfil-diogo` (ver `docs/processo.md`).
- **Quadrante:** imprudente, porque falha um ponto da DoD. [a preencher pela equipa: foi uma escolha consciente (deliberada) ou não se deu por isso (inadvertida)?]
- **Impacto:** médio. Sem revisão, só uma pessoa conhece cada alteração. Isto pesa na defesa oral (FUC §9.1: o docente pode pedir a qualquer estudante que explique o código).
- **Plano:** proteger o ramo `master` no GitHub (exigir 1 aprovação e a CI verde) e usar a checklist de revisão nos próximos PRs.
- **Quando:** já.

## DT-09 — A CI só corre em Linux

- **O que é:** `.github/workflows/ci.yml` usa `runs-on: ubuntu-latest`. A equipa desenvolve em Windows.
- **Quadrante:** inadvertida e prudente. Só demos por isto quando apareceu o bug do `%5c` (ver `docs/seguranca.md`, secção 4): no Windows, `\` também separa pastas e era possível ler ficheiros fora das pastas públicas. Na CI, em Linux, o ataque não funciona, por isso nenhum teste o apanharia lá.
- **Impacto:** alto. Já causou uma falha de segurança que a CI não via.
- **Plano:** acrescentar `windows-latest` à matriz da CI (pelo menos numa versão do Node).
- **Quando:** já.

## DT-10 — A interface não tem testes automáticos

- **O que é:** o relatório de cobertura (`npm run test:ci`) só mede os ficheiros que os testes importam. `public/app.js`, `public/sw.js` e `server.js` não aparecem. A interface foi testada à mão (`docs/interface-web.md`, guião em `docs/m6-release-apresentacao.md`).
- **Quadrante:** inadvertida e prudente (proposta).
- **Impacto:** médio. Um erro no ecrã (por exemplo, esquecer o `escapeHTML` numa linha nova) não é apanhado pela CI.
- **Plano:** testes de ponta a ponta no browser (por exemplo Playwright) para os fluxos principais: gerar roteiro, abrir ficha, ler QR, perguntar ao assistente, modo offline.
- **Quando:** próxima iteração.
