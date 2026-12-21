# Marco 5 (M5) — Revisão de Qualidade, Refactoring e Segurança

Este documento regista as evidências do processo de engenharia de software aplicadas no Marco 5 (Semana 10), cobrindo a revisão de qualidade interna/externa, atividades de refactoring, profiling elementar, segurança da cadeia de dependências e atualização documental.

---

## 1. Revisão de Qualidade e Code Review (OA7, OA12)

Durante esta iteração, a equipa reviu o código-fonte (`src/`, `server.js` e `public/app.js`) e a estrutura do repositório. Não há evidência de aprovações formais nos Pull Requests (ver DT-08 em [`DIVIDA_TECNICA.md`](DIVIDA_TECNICA.md)). [a preencher pela equipa: como foi feita a revisão do M5 (quem reviu, em que PR ou reunião)]

### Critérios de Qualidade Avaliados
* **Coesão e Acoplamento:** Verificação da separação estrita de responsabilidades entre as camadas de Domínio (`src/dominio/`), Serviço (`src/servico/`), Dados (`src/dados/`) e Infraestrutura (`src/infra/`).
* **Convenções de Código e Análise Estática:** Validação contínua através do script `scripts/static-analysis.js` na pipeline de CI (`.github/workflows/ci.yml`). O script verifica a sintaxe, alguns padrões proibidos (`eval`, `debugger`), chaves de API escritas no código e as regras de camadas (ADR-0002). Não verifica estilo nem complexidade (DT-04).
* **Higiene do Repositório:** Identificação e remoção de artefactos duplicados na estrutura documental (limpeza do diretório redundante `docs/adr/docs/`).

---

## 2. Registo de Refactoring e Redução de Dívida Técnica (OA7, CP5)

Foram aplicadas melhorias na estrutura interna do código sem alterar o seu comportamento externo, validadas pela execução da suite de testes automatizados (`tests/`).

| ID | Alvo de Refactoring | Problema Identificado (Code Smell / Dívida Técnica) | Alteração Efetuada | Validação |
| :--- | :--- | :--- | :--- | :--- |
| **REF-01** | `docs/adr/` | Duplicação acidental da árvore `docs/adr/docs/` no repositório. | Remoção dos ficheiros duplicados e consolidação em `docs/` e `docs/adr/`. | Verificação da árvore Git e links de documentação. |
| **REF-02** | `src/servico/CacaTesouroService.js` e `RoteiroService.js` | Validações repetidas de parâmetros de entrada e tratamento de erros de domínio. | Extração e uniformização do lançamento de exceções usando `src/dominio/erros.js`. | Testes unitários em `CacaTesouroService.test.js` e `RoteiroService.test.js` a passar. |
| **REF-03** | `server.js` e `src/servico/SincronizacaoService.js` | Acoplamento no tratamento de respostas e logs de sincronização offline-first. | Melhoria na formatação de payloads de erro HTTP e registo estruturado via `Logger.js`. | Teste de integração `Sincronizacao.integracao.test.js` a passar. |

[a preencher pela equipa: commit ou PR de cada REF]

---

## 3. Observabilidade e Profiling Elementar (OA7, CP5)

Para além do logging estruturado introduzido no M4 (`src/infra/Logger.js`), foi adicionada capacidade de medição elementar de tempos de execução (profiling básico) para identificar potenciais estrangulamentos nas operações principais:

* **Mecanismo utilizado:** medição do tempo de execução (em milissegundos) em três pontos do código:
  * geração de roteiros: `RoteiroService` usa `Logger.medirTempo` (`src/infra/Logger.js`);
  * leitura de QR: `CacaTesouroService.lerQR` mede com `performance.now()` e regista `duracaoMs` no evento `QR_LIDO`;
  * assistente: `AssistenteService` guarda `duracaoMs` de cada pergunta no registo (`logs/assistente-ia.log`), a partir do M6.
* **O que não é medido:** a sincronização do progresso (`SincronizacaoService`) não mede tempos.
* **Evidência:** o teste "M5 (Profiling): Logger.medirTempo deve executar a função e registar a duração em ms" (`tests/Logger.test.js`) confirma que a medição funciona. Não ficaram registados valores médios destas medições. [a preencher pela equipa: valores, se os mediram]
* **Medição posterior (M6):** o teste de carga (`npm run carga`) mede o tempo dos pedidos HTTP; os resultados estão em [`m6-release-apresentacao.md`](m6-release-apresentacao.md).

---

## 4. Segurança da Cadeia de Software e Gestão de Dependências (OA9, CP5)

Para garantir builds reprodutíveis e mitigar riscos na cadeia de fornecimento de software (*software supply chain security*):

1. **Minimização de Dependências Externas:** O projeto privilegia o uso de módulos nativos do Node.js (como o runner de testes nativo e o módulo `node:http` no servidor de desenvolvimento, sem Express), reduzindo drasticamente a superfície de ataque de pacotes de terceiros.
2. **Controlo de Versões Exatas (Lockfile):** Utilização do `package-lock.json` para fixar a árvore de dependências e garantir que o ambiente de CI (`.github/workflows/ci.yml`) instala exatamente as mesmas versões testadas localmente.
3. **Auditoria de Vulnerabilidades (`npm audit`):**
   * Comando executado na CI: `npm audit --audit-level=high` (a CI falha com vulnerabilidades altas ou críticas).
   * **Resultado:** `found 0 vulnerabilities` (confirmado de novo a 21/12/2026 no ensaio do Blind Test, ver [`blind-test.md`](blind-test.md)).
4. **Proteção de Segredos e Configuração:**
   * Nenhum ficheiro de configuração sensível (`.env`) ou chave privada é versionado (garantido pelo `.gitignore`).
   * Disponibilização apenas do modelo `.env.example` com variáveis de configuração seguras por omissão.

---

## 5. Atualização Documental e Rastreabilidade (OA10)

No âmbito do M5, os seguintes artefactos documentais foram revistos para manter a coerência com o código atual:

* **`docs/arquitetura.md`:** Confirmado o alinhamento entre os diagramas UML e a implementação atual das classes em `src/dominio/` e `src/servico/`.
* **`docs/rastreabilidade.md`:** Atualizada a matriz de rastreabilidade para mapear os requisitos funcionais/não-funcionais aos respetivos testes automatizados e verificações de qualidade.
* **`docs/AI_LOG.md`:** Atualizado com as interações realizadas durante o M5, incluindo a finalidade, revisão crítica humana e validação por testes.

---

## 6. Qualidade segundo a ISO/IEC 25010

Mapeamento das 8 características de qualidade do produto (ISO/IEC 25010:2011) para evidências no repositório. O estado refere-se à versão atual (M6), não só ao M5.

| Característica | Evidência no projeto | Estado |
| --- | --- | --- |
| **Adequação funcional** | As 6 user stories implementadas e ligadas a testes em [`rastreabilidade.md`](rastreabilidade.md); 77 testes a passar | Cumprida, com limitações: QR escrito à mão (DT-02) e respostas reais da IA por validar (DT-07) |
| **Eficiência de desempenho** | RNF01: roteiro guardado lido em menos de 1 s (`tests/Offline.test.js`); RNF02: 300 utilizadores sem erros 5xx (`tests/Carga.sistema.test.js`, `npm run carga`); medição de tempos (secção 3) | Cumprida numa máquina de desenvolvimento; não medida num servidor real |
| **Compatibilidade** | API REST em JSON (`/api/v1`, ADR-0002); CI em Node 22 e 24 | Parcial: CI só em Linux (DT-09). [a preencher pela equipa: browsers e telemóveis em que a app foi experimentada] |
| **Usabilidade** | Interface em português, mensagens de erro claras, ficha com áudio, aviso «Modo Offline» (`docs/interface-web.md`) | Sem testes com utilizadores. [a preencher pela equipa: se houve testes com utilizadores e o resultado] |
| **Fiabilidade** | Funciona sem rede (Service Worker, ADR-0001); progresso pendente enviado quando a rede volta (`tests/Sincronizacao.integracao.test.js`); se a IA falhar, responde pelo catálogo (`tests/AssistenteService.test.js`) | Cumprida, com limitação: progresso no servidor só em memória (DT-03) |
| **Segurança** | Modelo STRIDE e OWASP em [`seguranca.md`](seguranca.md); testes de *path traversal*, limite 429; `npm audit` na CI; dados pessoais mascarados nos registos | Cumprida, com o incidente do `%5c` corrigido nesta revisão e dívidas DT-05 e DT-06 |
| **Manutenibilidade** | Camadas com regras verificadas pela análise estática (ADR-0002); repositórios injetados; 96,47% de cobertura de linhas no código testado (`npm run test:ci`) | Boa no núcleo; interface sem testes automáticos (DT-10); análise estática limitada (DT-04) |
| **Portabilidade** | Só precisa de Node.js ≥ 20 e de uma dependência; PWA instalável; corre em Windows (desenvolvimento) e Linux (CI) | Cumprida; o bug do `%5c` mostrou que o comportamento muda entre sistemas operativos |