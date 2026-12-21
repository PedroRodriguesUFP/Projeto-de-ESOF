# Marco 6 (M6) — Release Candidate, testes finais e guião de demonstração

Entrega final do projeto integrado (semanas 12/13): notas da *release candidate*, evidência de testes nos três níveis, cumprimento dos requisitos e guião da demonstração e da defesa.

---

## 1. Identificação da release candidate (CP6)

| Item | Valor |
| --- | --- |
| Versão (SemVer) | `1.0.0-rc.1` (`package.json`) — etiqueta Git sugerida: `v1.0.0-rc.1` |
| Requisitos | Node.js ≥ 22.8; dependência única `@anthropic-ai/sdk` (só para o modo IA); ESLint só em desenvolvimento |
| Instalar | `npm install` (ou `npm ci` para versões exatas do `package-lock.json`) |
| Verificar | `npm run check` (análise estática + ESLint + 77 testes) · `npm run test:ci` (cobertura; falha abaixo de 80 %) |
| Executar | `npm start` → <http://localhost:3000> |
| Outras ferramentas | `npm run demo` (consola) · `npm run carga` (RNF02) · `npm run ia:registo` (perguntas à IA) |
| CI | `.github/workflows/ci.yml`: `npm ci`, `npm audit --audit-level=high`, análise estática + ESLint, testes com cobertura mínima de 80 % e demo, em Node 22 e 24; Gitleaks procura segredos em todo o histórico |

### O que esta versão entrega

| User story / RNF | Funcionalidade | Onde ver |
| --- | --- | --- |
| US-01 | Roteiro de 30/60/90 min com 5–7 obras, sem salas fechadas, ordenado por piso; tipos «Mais obras» e «Destaques do museu» (padrão Strategy, ADR-0004) | "Os meus roteiros" |
| US-02 / RNF01 | App instalável (PWA) que abre sem rede; último roteiro guardado no dispositivo; indicador «Modo Offline» | Topo da página e "Os meus roteiros" |
| US-03 | Ficha completa da obra (foto, autor, ano, material, sala, texto) com áudio por síntese de voz e aviso se não houver voz | "Obras do museu" → "Ver ficha completa" (ou clicar numa paragem do roteiro) |
| US-04 / US-05 | Caça ao tesouro com códigos `QR-001`…`QR-003`, progresso guardado no dispositivo e sincronizado com o servidor, prémio no fim | "Caça ao tesouro" |
| US-06 / RNF04 | Assistente que responde só com base nas fichas; recusa perguntas fora do museu com sugestões; regista cada pergunta | "Assistente IA" e `npm run ia:registo` |
| RNF02 | 300 visitantes em simultâneo sem erros 5xx | `npm run carga` |
| RNF03 | Só identificador anónimo; dados pessoais retirados dos logs e do registo da IA | `tests/Logger.test.js`, `tests/AssistenteService.test.js` |
| RNF05 | Segredos só no `.env`; o servidor não expõe ficheiros fora de `public/`, `src/` e `data/` (incluindo ataques com `%2e%2e`, `%5c` e `%00`) | `npm run lint`, Gitleaks, testes "Segurança" |
| RNF06 | Texto a 16 px, contraste ≥ 4,5:1, botões ≥ 44 px, leitura em voz alta | `tests/Acessibilidade.test.js` |
| RNF07 | Cobertura ≥ 80 % e ESLint impostos na CI | `npm run test:ci`, `npm run lint` |

### Limitações conhecidas

- Os códigos QR escrevem-se à mão (sem câmara). Salas, tempos de visita, pistas e prémio são ilustrativos.
- O progresso recebido pelo servidor fica em memória (sem base de dados).
- O modo IA precisa de chave da Anthropic e de rede; sem isso, o assistente usa o catálogo.
- O Service Worker só funciona em `localhost` ou HTTPS.
- As respostas reais da IA ainda não foram validadas com uma chave real (DT-07); os testes usam um gateway falso.
- Testada em Chrome; falta registar testes em Firefox e Safari (RNF08).
- Dívida técnica completa em [`DIVIDA_TECNICA.md`](DIVIDA_TECNICA.md).

---

## 2. Testes finais (OA8)

77 testes automatizados (`node --test`), todos a passar em 2026-12-21, com 96,8 % das linhas e 91,4 % dos ramos cobertos:

| Nível | Ficheiros | O que verificam |
| --- | --- | --- |
| **Unitários** | `RoteiroService`, `CacaTesouroService`, `Logger`, `Catalogo`, `FichaObra`, `AssistenteService`, `AnthropicGateway`, `ProgressoServidor`, `PWA`, `Acessibilidade` | Regras de negócio e estratégias de roteiro, erros de domínio, privacidade nos logs, ficha da obra, assistente (gateway falso, sem custos, *prompt injection*, respostas sem fonte), lista de ficheiros offline, contraste e tamanhos (RNF06) |
| **Integração** | `Sincronizacao.integracao`, `Offline`, `Servidor.integracao` | Serviços + repositórios reais; corrida na sincronização; armazenamento do dispositivo; servidor HTTP real com API, códigos de erro, limite por IP e *path traversal* |
| **Sistema** | `Sistema.e2e`, `Carga.sistema` | Fluxo completo da demo; 300 visitantes em simultâneo (RNF02) |

Resultado do teste de carga numa máquina de desenvolvimento (modo catálogo, 2026-12-21): 3 600 pedidos, até 300 pedidos em curso ao mesmo tempo, **0 erros 5xx**, p50 ≈ 230 ms, p95 ≈ 570 ms (o tempo varia com a máquina; em 2026-12-02 o p95 foi ≈ 200 ms).

---

## 3. Guião de demonstração (10–15 min)

### Antes de começar
1. `npm install` e `npm run check` (mostrar 77 testes a passar).
2. Ter o `.env` com `ANTHROPIC_API_KEY` (para mostrar o modo IA) — **não abrir o `.env` no ecrã**.
3. `npm start` e abrir <http://localhost:3000> no Chrome.

### Passo 1 — Problema, requisitos e arquitetura (2 min)
- Problema e stakeholders (`docs/requisitos.md`); as 6 user stories nas issues do GitHub.
- ADR-0001 (offline-first), ADR-0002 (camadas + REST), ADR-0003 (assistente fundamentado e registado) e ADR-0004 (padrões de desenho).

### Passo 2 — Demonstração ao vivo (5 min)
1. **US-01:** escolher 30 min → "Gerar o meu roteiro" (5–7 obras, ≤ 30 min, por piso). Mudar o tipo para «Destaques do museu» e gerar outra vez (padrão Strategy).
2. **US-03:** clicar em *O Desterrado* → ficha completa → "Ouvir descrição".
3. **US-02:** DevTools → Network → *Offline* (ou desligar o Wi-Fi) → recarregar: a app abre, aparece «Modo Offline» e o último roteiro (com o tempo de carregamento).
4. **US-04/US-05 (ainda offline):** introduzir `QR-001`, `QR-002`, `QR-003` → prémio; a página indica "será enviado quando houver rede". Voltar a ligar a rede → "sincronizado".
5. **US-06:** "Assistente IA" → "Quem esculpiu O Desterrado?" (resposta com fonte) → "Qual é a capital de França?" (recusa com sugestões).
6. Terminal: `npm run ia:registo` → as perguntas acabadas de fazer, com visitante anónimo.

### Passo 3 — Qualidade, CI, segurança e IA (3 min)
- `npm run lint` e `npm run carga` ao vivo.
- Separador *Actions* do GitHub (CI verde) e histórico de *pull requests*.
- Segurança: `.env` fora do Git; `/.env` e `/public/x%5c..%5c..%5c.env` devolvem 404 (testes em `Servidor.integracao.test.js`); `npm audit` sem vulnerabilidades; STRIDE em [`seguranca.md`](seguranca.md).
- `docs/AI_LOG.md`: ferramentas, finalidade, validação humana e decisões.

### Passo 4 — Perguntas prováveis na defesa individual (OA12)
| Pergunta | Resposta curta |
| --- | --- |
| Como garantem que a IA não inventa? | Só recebe as fichas, resposta em JSON com IDs das obras, IDs inexistentes são descartados, aviso na interface e registo para verificação (ADR-0003). |
| Porque o pedido à IA passa pelo servidor? | Para a chave nunca chegar ao browser (RNF05) e para registar as perguntas. |
| O que acontece sem rede? | O Service Worker serve a app; roteiro e progresso vêm do `localStorage`; o progresso fica pendente e é enviado quando a rede volta. |
| Porque `localStorage` e não IndexedDB? | Poucos dados, API simples e testável; trocar é só um novo repositório com a mesma interface (ADR-0001). |
| Como testam a IA sem gastar dinheiro? | O gateway é injetado; os testes usam um gateway/cliente falso. |
| Como mudar a regra do roteiro? | Um tipo novo é só uma estratégia nova (`{ id, nome, ordenar }`) passada ao `RoteiroService`, sem lhe mexer (Strategy + aberto/fechado, ADR-0004). As regras fixas (tempo, 5–7 obras, salas fechadas) ficam no serviço. |
| Como trocar a memória por uma base de dados? | Novo repositório em `src/dados/` com os mesmos métodos (`obter`, `guardar`, …). |
| Porque não usaram Observer? | Não há nenhum requisito de afluência em tempo real; seria código sem utilizador (YAGNI, ADR-0004). |
| Que falhas encontraram na revisão final? | *Path traversal* com `%5c` só em Windows (a CI corre em Linux), uma corrida que perdia pistas lidas durante o envio e o buffer do Logger sem limite. Cada uma tem agora um teste que falha no código antigo. |
| O que fazem se a chave da API for parar ao GitHub? | Revogar e criar outra na consola da Anthropic, limpar o histórico (`git-filter-repo`/BFG), avisar a equipa e registar o incidente ([`seguranca.md`](seguranca.md)). |
| Como validaram o código gerado com IA? | Lemos o `git diff`, corremos os testes e, para cada correção, confirmámos que o teste novo falha no código antigo (evita a "validação circular"). Tudo registado no `AI_LOG.md`. |
