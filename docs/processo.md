# Processo de trabalho da equipa

Este documento descreve como a equipa se organizou (sessão 3 e objetivo OA3 da FUC: planear uma iteração, dividir o trabalho, estimar, priorizar e gerir riscos). Tentamos ser honestos: onde o histórico do Git mostra que não seguimos a regra, dizemos.

## 1. Papéis

Os papéis estão em [`EQUIPA.md`](EQUIPA.md):

| Nome | Função |
| --- | --- |
| Pedro Rodrigues | Desenvolvimento |
| Diogo Borges | Documentação |
| Diogo Vicente | Documentação e desenvolvimento |

Papéis Scrum: [a preencher pela equipa: quem fez de Product Owner e de Scrum Master, se estes papéis existiram, e se houve rotação]

## 2. Iterações

Cada marco da FUC funcionou como uma iteração (ver tabela de marcos no README): M0 (semana 1) até M6 (semanas 12/13). O backlog são as seis user stories das *issues* #5 a #10 (`docs/requisitos.md`).

[a preencher pela equipa: como planearam cada marco (reunião, divisão de tarefas, onde ficou registado) e se houve reuniões de revisão]

## 3. Definition of Done

A sessão 3 (§3.2) define cinco critérios. Uma user story só está "feita" quando cumpre todos. A tabela mostra o estado real no fim do projeto.

| # | Critério (sessão 3) | Como verificamos | Estado |
| --- | --- | --- | --- |
| 1 | Código limpo, sem maus cheiros | `npm run lint` (`scripts/static-analysis.js` + ESLint) | Cumprido desde 2026-12-21 (antes, a análise própria era limitada — DT-04) |
| 2 | Testes unitários escritos, a correr e 100% verdes | `npm run check` na CI (Node 22 e 24) | Cumprido — 77 de 77 testes a passar localmente a 2026-12-21 (64 de 64 no commit `ceba3e3`, confirmado no ensaio do Blind Test) |
| 3 | Cobertura ≥ 80% | `npm run test:ci` | Cumprido: 96,8 % das linhas e 91,4 % dos ramos (2026-12-21); desde esta revisão a CI **falha abaixo de 80 %** (`--test-coverage-lines/branches/functions=80`). `public/app.js` e `server.js` continuam fora da medição (DT-10) |
| 4 | Aprovação formal de um colega num PR | *Pull request* no GitHub | Não cumprido — sem evidência de aprovações (DT-08) |
| 5 | Uso de IA registado em `docs/AI_LOG.md` | Revisão do `AI_LOG.md` | Cumprido, com entradas ainda "a confirmar pela equipa" |

## 4. Ramos e commits

### A regra (sessão 3, §4.1 e §4.2)

- **Ramos:** nada se faz diretamente no `master`. Cada funcionalidade num ramo próprio criado a partir do `master` atualizado:
  - `feat/us01-gerador-roteiros`, `feat/us04-caca-tesouro-qr`
  - `fix/path-traversal-windows`
  - `docs/divida-tecnica`, `refactor/sincronizacao`
- **Commits:** formato *Conventional Commits*, `tipo(âmbito): descrição no imperativo #issue`. Exemplos para o nosso projeto:
  - `feat(roteiro): gera roteiro de 30, 60 ou 90 minutos #5`
  - `fix(servidor): recusa barra invertida no caminho #NN`
  - `test(sincronizacao): reproduz pista lida durante o envio #8`
  - `docs(seguranca): acrescenta modelo STRIDE`

### O que o histórico mostra

Contagem feita com `git log` no ramo `feature/m0-perfil-diogo` (inclui o que foi fundido do `master`):

- **36 commits** sem contar os *merges*. Só **9** seguem o formato `tipo(âmbito): descrição` (por exemplo `feat: adiciona interface web MNSR Digital`, `docs: corrige requisitos, rastreabilidade e arquitetura`).
- Os outros têm mensagens vagas, como "Testes finais" (duas vezes seguidas), "Correções", "Organização", "M5 E M6", "erro no commit anterior". Não dá para saber o que mudou sem abrir o *diff*.
- **Nenhum** commit refere o número de uma *issue* (`#5`…`#10`).
- Quase todo o desenvolvimento foi feito num só ramo, `feature/m0-perfil-diogo`. O nome vem do M0 (perfil de um elemento), mas o ramo foi usado até ao M6. Os PRs #12, #13, #14, #16 e #17 saíram deste ramo. Houve também ramos `feature/m0-perfil-pedro`, `feature/m0-perfil-tiago`, `feature/ficha-S8` e `feature/ficha-S9`.
- Há 12 commits no `master` que não vieram de um *merge* (feitos diretamente ou por *fast-forward*), por exemplo `7a1fd4b feat(S8): …` e `d711164 fix: corrigir tabela do AI_LOG…`.

### O que mudamos

- Um ramo por user story ou correção, com o nome da convenção.
- Commits no formato acima, sempre com o número da *issue*.
- Proteção do `master` no GitHub: só por PR, com a CI verde e 1 aprovação.

[a preencher pela equipa: confirmar que adotam estas regras e desde quando]

## 5. Estimativas (story points) — proposta

A equipa não registou estimativas durante o semestre. A tabela abaixo é uma **proposta feita no fim**, na escala de Fibonacci da sessão 3 (§3.1), comparando o esforço, a complexidade e a incerteza de cada história. Serve para planear iterações futuras, não para medir a velocidade passada.

| User story | Proposta (SP) | Porquê |
| --- | --- | --- |
| US-01 — roteiro de 30/60/90 min | 5 | Regra de negócio clara (tempo, 5–7 obras, salas fechadas, ordem por piso), sem integrações |
| US-02 — roteiro sem rede | 8 | Service Worker, cache, armazenamento local e sincronização; muita incerteza (comportamento do browser, corridas) |
| US-03 — ficha de *O Desterrado* | 3 | Sobretudo dados e ecrã; o áudio usa a voz do dispositivo |
| US-04 — QR desbloqueia pista | 5 | Validação, progresso local e no servidor, conflitos entre dispositivos |
| US-05 — prémio no fim | 2 | Depende da US-04; lógica simples |
| US-06 — assistente de IA | 13 | Integração com uma API externa paga, proteção contra alucinações e *prompt injection*, registo das perguntas |
| **Total** | **36** | |

Velocidade: [a preencher pela equipa: se quiserem, estimar quantos pontos entregaram em cada marco]

## 6. Registo de riscos

Probabilidade e impacto: Baixo / Médio / Alto.

| ID | Risco | Probabilidade | Impacto | Mitigação | Estado |
| --- | --- | --- | --- | --- | --- |
| R1 | Diferenças entre Windows (onde desenvolvemos) e Linux (onde corre a CI) escondem bugs | Alta (já aconteceu) | Alto | Acrescentar Windows à matriz da CI (DT-09); testes de segurança com pedidos HTTP "crus" | Aconteceu: bug do `%5c` (`docs/seguranca.md` §4) |
| R2 | Respostas do assistente erradas ou fora do acervo com a IA real | Média | Alto | Instruções limitadas ao acervo, obras inventadas descartadas, modo catálogo sem chave; falta validar com chave real (DT-07) | Aberto |
| R3 | A chave da API ir parar ao GitHub | Baixa | Alto | `.env` no `.gitignore`, análise estática, Gitleaks na CI, procedimento de resposta em `docs/seguranca.md` §5 | Mitigado |
| R4 | Rede fraca nas galerias do piso -1 | Alta | Alto | PWA que funciona sem rede (ADR-0001); progresso guardado no telemóvel e enviado mais tarde | Mitigado (`tests/Offline.test.js`) |
| R5 | Trabalho concentrado num ramo e sem revisão: só uma pessoa conhece cada parte | Alta | Médio | PRs com aprovação obrigatória; cada elemento revê e sabe explicar os ficheiros principais (FUC §9.1) | Aberto (DT-08) |
| R6 | Custos ou abuso do serviço de IA | Média | Médio | 10 perguntas/min por IP, corpo até 2 KB, *timeout* de 30 s, modo catálogo como alternativa | Mitigado |
| R7 | Perder o progresso guardado no servidor ao reiniciar | Alta (em cada reinício) | Baixo | O telemóvel guarda a sua cópia; persistência no servidor fica como DT-03 | Aceite |

## 7. Retrospetiva final

Esta secção é da equipa. Não a preenchemos por ela.

### Correu bem

- [a preencher pela equipa]

### Correu mal

- [a preencher pela equipa]

### Vamos mudar

- [a preencher pela equipa]

### Lições técnicas (factos verificáveis)

Estas lições estão no código, nos testes ou no `AI_LOG.md`. Podem servir de ponto de partida para a conversa.

1. **O bug do `%5c` só existia no Windows.** A proteção contra *path traversal* deixava ler `package.json`, `server.js` e `.env.example` com pedidos como `/public/x%5c..%5c..%5cpackage.json`. A CI corre em Linux, onde `\` não separa pastas, por isso nunca o apanharia. E o `fetch` dos testes normaliza o endereço. Lição: testar no sistema onde se desenvolve e usar pedidos crus nos testes de segurança. (`docs/seguranca.md` §4)
2. **Corrida na sincronização.** Na versão antiga do `SincronizacaoService`, se o visitante lesse uma pista nova enquanto o progresso estava a ser enviado, o serviço gravava por cima a cópia antiga (já marcada como sincronizada). A pista nova desaparecia do telemóvel e nunca era enviada. A correção deixa correr só uma sincronização de cada vez, só marca como enviado se as pistas no telemóvel forem iguais às enviadas e, se não forem, faz mais uma volta. Teste: "US-04 / RNF01: uma pista lida durante o envio não se perde (corrida na sincronização)" em `tests/Sincronizacao.integracao.test.js`.
3. **Limite de ligações do Windows no teste de carga.** Com 300 ligações novas no mesmo instante, o Windows recusou cerca de 70 (a fila de ligações pendentes ronda as 200). Não era um problema da aplicação. O teste passou a pôr os visitantes a chegar ao longo de 1 segundo, com cerca de 270 pedidos em curso ao mesmo tempo (`scripts/teste-carga.js`, `AI_LOG.md` M6.FINAL).
4. **A cobertura alta não cobre tudo.** O relatório dá 96% das linhas, mas só mede o que os testes importam. A interface (`public/app.js`) e o arranque (`server.js`) ficam de fora (DT-10).
