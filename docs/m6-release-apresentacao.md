# Marco 6 (M6) — Release Candidate, testes finais e guião de demonstração

Entrega final do projeto integrado (semanas 12/13): notas da *release candidate*, evidência de testes nos três níveis, cumprimento dos requisitos e guião da demonstração e da defesa.

---

## 1. Identificação da release candidate (CP6)

| Item | Valor |
| --- | --- |
| Versão (SemVer) | `1.0.0-rc.1` (`package.json`) — etiqueta Git sugerida: `v1.0.0-rc.1` |
| Requisitos | Node.js ≥ 20; dependência única `@anthropic-ai/sdk` (só para o modo IA) |
| Instalar | `npm install` (ou `npm ci` para versões exatas do `package-lock.json`) |
| Verificar | `npm run check` (análise estática + 64 testes) · `npm run test:ci` (com cobertura) |
| Executar | `npm start` → <http://localhost:3000> |
| Outras ferramentas | `npm run demo` (consola) · `npm run carga` (RNF02) · `npm run ia:registo` (perguntas à IA) |
| CI | `.github/workflows/ci.yml`: `npm ci`, `npm audit --audit-level=high`, lint, testes com cobertura e demo, em Node 20 e 22 |

### O que esta versão entrega

| User story / RNF | Funcionalidade | Onde ver |
| --- | --- | --- |
| US-01 | Roteiro de 30/60/90 min com 5–7 obras, sem salas fechadas, ordenado por piso | "Os meus roteiros" |
| US-02 / RNF01 | App instalável (PWA) que abre sem rede; último roteiro guardado no dispositivo; indicador «Modo Offline» | Topo da página e "Os meus roteiros" |
| US-03 | Ficha completa da obra (foto, autor, ano, material, sala, texto) com áudio por síntese de voz e aviso se não houver voz | "Obras do museu" → "Ver ficha completa" (ou clicar numa paragem do roteiro) |
| US-04 / US-05 | Caça ao tesouro com códigos `QR-001`…`QR-003`, progresso guardado no dispositivo e sincronizado com o servidor, prémio no fim | "Caça ao tesouro" |
| US-06 / RNF04 | Assistente que responde só com base nas fichas; recusa perguntas fora do museu com sugestões; regista cada pergunta | "Assistente IA" e `npm run ia:registo` |
| RNF02 | 300 visitantes em simultâneo sem erros 5xx | `npm run carga` |
| RNF03 | Só identificador anónimo; dados pessoais retirados dos logs e do registo da IA | `tests/Logger.test.js`, `tests/AssistenteService.test.js` |
| RNF05 | Segredos só no `.env`; o servidor não expõe ficheiros fora de `public/`, `src/` e `data/` | `npm run lint`, teste "Segurança" |

### Limitações conhecidas

- Os códigos QR escrevem-se à mão (sem câmara). Salas, tempos de visita, pistas e prémio são ilustrativos.
- O progresso recebido pelo servidor fica em memória (sem base de dados).
- O modo IA precisa de chave da Anthropic e de rede; sem isso, o assistente usa o catálogo.
- O Service Worker só funciona em `localhost` ou HTTPS.

---

## 2. Testes finais (OA8)

64 testes automatizados (`node --test`), todos a passar em 2026-12-02:

| Nível | Ficheiros | O que verificam |
| --- | --- | --- |
| **Unitários** | `RoteiroService`, `CacaTesouroService`, `Logger`, `Catalogo`, `FichaObra`, `AssistenteService`, `AnthropicGateway`, `ProgressoServidor`, `PWA` | Regras de negócio, erros de domínio, privacidade nos logs, ficha da obra, assistente (com gateway falso, sem custos), lista de ficheiros offline |
| **Integração** | `Sincronizacao.integracao`, `Offline`, `Servidor.integracao` | Serviços + repositórios reais; armazenamento do dispositivo; servidor HTTP real com API, códigos de erro, limite por IP e proteção de ficheiros |
| **Sistema** | `Sistema.e2e`, `Carga.sistema` | Fluxo completo da demo; 300 visitantes em simultâneo (RNF02) |

Resultado do teste de carga numa máquina de desenvolvimento (modo catálogo): 3 600 pedidos, pico de ≈ 270 pedidos em curso ao mesmo tempo, **0 erros 5xx**, p95 ≈ 200 ms.

---

## 3. Guião de demonstração (10–15 min)

### Antes de começar
1. `npm install` e `npm run check` (mostrar 64 testes a passar).
2. Ter o `.env` com `ANTHROPIC_API_KEY` (para mostrar o modo IA) — **não abrir o `.env` no ecrã**.
3. `npm start` e abrir <http://localhost:3000> no Chrome.

### Passo 1 — Problema, requisitos e arquitetura (2 min)
- Problema e stakeholders (`docs/requisitos.md`); as 6 user stories nas issues do GitHub.
- ADR-0001 (offline-first), ADR-0002 (camadas + REST) e ADR-0003 (assistente fundamentado e registado).

### Passo 2 — Demonstração ao vivo (5 min)
1. **US-01:** escolher 30 min → "Gerar o meu roteiro" (5–7 obras, ≤ 30 min, por piso).
2. **US-03:** clicar em *O Desterrado* → ficha completa → "Ouvir descrição".
3. **US-02:** DevTools → Network → *Offline* (ou desligar o Wi-Fi) → recarregar: a app abre, aparece «Modo Offline» e o último roteiro (com o tempo de carregamento).
4. **US-04/US-05 (ainda offline):** introduzir `QR-001`, `QR-002`, `QR-003` → prémio; a página indica "será enviado quando houver rede". Voltar a ligar a rede → "sincronizado".
5. **US-06:** "Assistente IA" → "Quem esculpiu O Desterrado?" (resposta com fonte) → "Qual é a capital de França?" (recusa com sugestões).
6. Terminal: `npm run ia:registo` → as perguntas acabadas de fazer, com visitante anónimo.

### Passo 3 — Qualidade, CI, segurança e IA (3 min)
- `npm run lint` e `npm run carga` ao vivo.
- Separador *Actions* do GitHub (CI verde) e histórico de *pull requests*.
- Segurança: `.env` fora do Git; `/ .env` devolve 404 (teste em `Servidor.integracao.test.js`); `npm audit` sem vulnerabilidades.
- `docs/AI_LOG.md`: ferramentas, finalidade, validação humana e decisões.

### Passo 4 — Perguntas prováveis na defesa individual (OA12)
| Pergunta | Resposta curta |
| --- | --- |
| Como garantem que a IA não inventa? | Só recebe as fichas, resposta em JSON com IDs das obras, IDs inexistentes são descartados, aviso na interface e registo para verificação (ADR-0003). |
| Porque o pedido à IA passa pelo servidor? | Para a chave nunca chegar ao browser (RNF05) e para registar as perguntas. |
| O que acontece sem rede? | O Service Worker serve a app; roteiro e progresso vêm do `localStorage`; o progresso fica pendente e é enviado quando a rede volta. |
| Porque `localStorage` e não IndexedDB? | Poucos dados, API simples e testável; trocar é só um novo repositório com a mesma interface (ADR-0001). |
| Como testam a IA sem gastar dinheiro? | O gateway é injetado; os testes usam um gateway/cliente falso. |
| Como mudar a regra do roteiro? | Só em `RoteiroService` (camada de serviço); a interface e os repositórios não mudam. |
| Como trocar a memória por uma base de dados? | Novo repositório em `src/dados/` com os mesmos métodos (`obter`, `guardar`, …). |
