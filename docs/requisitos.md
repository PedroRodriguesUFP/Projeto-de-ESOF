# Requisitos prioritários — MNSR Digital

Este documento consolida os requisitos do projeto MNSR Digital, usando como referência as seis user stories registadas nas issues do GitHub (M1). Os identificadores `US-01` a `US-06` seguem o backlog original; os requisitos não funcionais usam a numeração `RNF01`–`RNF08` (`RNF01`–`RNF05` vêm do M2; `RNF06`–`RNF08` foram acrescentados no fim do projeto).

Ponto de partida (baseline apresentada na sessão 1): o MNSR recebe cerca de 85 000 visitantes por ano, tem um público envelhecido (62 % seniores), uma permanência média curta (42 min) e zonas sem Wi-Fi/4G por causa das paredes de pedra do Palácio dos Carrancas. Estes números justificam a visita por tempo (US-01), o modo offline (US-02, RNF01) e a acessibilidade (RNF06).

## Stakeholders

| Stakeholder | Papel / interesse no sistema | Requisitos relacionados |
| --- | --- | --- |
| **Visitante com tempo limitado / turista** | Pretende organizar uma visita de acordo com o tempo disponível e consultar informações das obras. | US-01, US-02, US-03 |
| **Visitante sénior** | Representa a maior parte do público; precisa de texto legível, botões grandes e a possibilidade de ouvir a ficha. | US-03, RNF06 |
| **Visitante jovem / criança / família** | Procura uma visita interativa através de QR Codes, pistas e recompensas virtuais. | US-04, US-05 |
| **Visitante curioso** | Pretende esclarecer dúvidas sobre as obras com informação fiável. | US-06 |
| **Gestor / curador do museu (MNSR)** | Disponibiliza conteúdos sobre as obras e informa sobre obras indisponíveis, para manter as recomendações corretas. | US-01, US-03, US-06, RNF04 |
| **Equipa técnica / TI do museu** | Assegura desempenho, funcionamento offline, segurança, privacidade e manutenção do código. | RNF01–RNF08 |

## Classificação dos requisitos

Seguindo o TP_02 (IEEE 830, *Recommended Practice for Software Requirements Specifications*), cada requisito tem uma classificação por **importância** e por **estabilidade**:

- **Importância** — *Essencial*: sem ele o software não é aceitável; *Condicional*: melhora o produto, mas a sua falta não o torna inaceitável; *Opcional*: pode ou não valer a pena (oportunidade de ir além do pedido).
- **Estabilidade** — número de mudanças esperadas: *Alta* (quase não deve mudar), *Média* (pode ser afinado), *Baixa* (é provável que mude).

A **prioridade** (Alta/Média) é a ordem de implementação acordada pela equipa e coincide com a do [README](../README.md).

## Requisitos funcionais (user stories)

As user stories abaixo seguem a identificação e os critérios de aceitação das [issues do projeto](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues).

| ID | User story | Epic | Prioridade | Importância | Estabilidade | Issue |
| --- | --- | --- | --- | --- | --- | --- |
| **US-01** | Como visitante com tempo limitado, quero escolher a duração da visita (30, 60 ou 90 min), para que a app me recomende as obras a ver sem ultrapassar o meu tempo. | EPIC-01 — Roteiros Inteligentes | Alta | Essencial | Média | [#5](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/5) |
| **US-02** | Como visitante nas galerias do piso -1 sem rede, quero aceder ao meu roteiro sem ligação, para que possa continuar a visita sem interrupções. | EPIC-01 — Roteiros Inteligentes | Alta | Essencial | Alta | [#6](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/6) |
| **US-03** | Como visitante, quero ver a ficha completa da escultura *O Desterrado*, para que compreenda a obra enquanto a observo. | EPIC-01 — Roteiros Inteligentes | Alta | Essencial | Média | [#7](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/7) |
| **US-04** | Como criança em visita, quero ler o QR Code junto a uma escultura, para que desbloqueie a próxima pista da caça ao tesouro. | EPIC-02 — Gamificação & QR Codes | Alta | Essencial | Média | [#8](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/8) |
| **US-05** | Como criança em visita, quero receber um prémio ao completar todas as pistas, para que me sinta motivada a terminar. | EPIC-02 — Gamificação & QR Codes | Média | Condicional | Baixa | [#9](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/9) |
| **US-06** | Como visitante curioso, quero fazer perguntas em linguagem natural sobre uma obra, para que obtenha respostas fiáveis sem procurar na internet. | EPIC-03 — Assistente IA / RAG | Média | Condicional | Baixa | [#10](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/10) |

### Justificação da classificação

| ID | Porquê esta importância e esta estabilidade |
| --- | --- |
| **US-01** | Essencial: é a resposta direta à permanência média de 42 min. Estabilidade média: as durações (30/60/90) e o limite de 5 a 7 obras podem ser afinados, e o algoritmo vai ganhar outras estratégias de roteiro. |
| **US-02** | Essencial: sem rede no piso -1 a app deixaria de servir a meio da visita. Estabilidade alta: as paredes de pedra não vão mudar. |
| **US-03** | Essencial: a ficha é o conteúdo base que todas as outras funcionalidades usam. Estabilidade média: os campos estão definidos, mas o áudio e as fotografias dependem do material que o museu fornecer. |
| **US-04** | Essencial para o público família, que é um dos objetivos do projeto. Estabilidade média: a leitura pela câmara ainda não existe e o formato dos códigos pode mudar quando houver QR reais. |
| **US-05** | Condicional: a caça funciona sem prémio, mas o prémio motiva a terminar. Estabilidade baixa: o tipo de prémio depende de decisões do museu (loja, bilhete, etc.). |
| **US-06** | Condicional: melhora a experiência, mas a ficha já responde ao essencial. Estabilidade baixa: modelos, custos e regras de uso da IA mudam depressa. |

### Critérios de aceitação (Gherkin)

Os cenários partem dos critérios BDD das issues (nº indicado em cada bloco) e foram ajustados ao que o código faz hoje (textos das mensagens, códigos de demonstração `QR-001` a `QR-003`, sala `S5` fechada para restauro no catálogo de exemplo).

**US-01 — issue [#5](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/5)** (testes: `tests/RoteiroService.test.js`)

```gherkin
Funcionalidade: Roteiro por tempo disponível

  Cenário: Roteiro de 30 minutos
    Dado que o visitante está no ecrã "Os meus roteiros"
    Quando escolhe "30 minutos" e carrega em "Gerar o meu roteiro"
    Então a app mostra um roteiro com 5 a 7 obras
    E a duração total é igual ou inferior a 30 minutos
    E as obras aparecem ordenadas por piso e por sala

  Cenário: Obra numa sala fechada para restauro
    Dado que a sala "S5" está marcada como "FECHADA_RESTAURO"
    Quando o visitante gera um roteiro de 90 minutos
    Então nenhuma obra da sala "S5" aparece no roteiro
    E a duração total continua igual ou inferior a 90 minutos
```

**US-02 — issue [#6](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/6)** (testes: `tests/Offline.test.js`, `tests/PWA.test.js`)

```gherkin
Funcionalidade: Roteiro sem rede

  Cenário: Consultar o último roteiro sem ligação
    Dado que o visitante gerou um roteiro com rede e a app ficou guardada pelo Service Worker
    E perdeu a ligação Wi-Fi/4G no piso -1
    Quando volta a abrir a aplicação
    Então o último roteiro é lido do dispositivo em menos de 1 segundo
    E aparece o indicador "Modo Offline"

  Cenário: Sem roteiro guardado e sem rede
    Dado que não existe nenhum roteiro guardado no dispositivo
    E o catálogo não pode ser carregado por falta de rede
    Quando o visitante abre o ecrã "Os meus roteiros"
    Então a app explica que é necessária ligação à rede para gerar o primeiro roteiro
```

**US-03 — issue [#7](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/7)** (testes: `tests/FichaObra.test.js`)

```gherkin
Funcionalidade: Ficha da obra O Desterrado

  Cenário: Ficha completa
    Dado que "O Desterrado" aparece no roteiro do visitante
    Quando o visitante toca na obra
    Então abre a ficha com fotografia, autor "António Soares dos Reis", ano "1872", material "Mármore de Carrara", localização e texto explicativo
    E existe o botão "Ouvir descrição"

  Cenário: Áudio indisponível
    Dado que o dispositivo não tem voz em português para a síntese de voz
    Quando o visitante carrega em "Ouvir descrição"
    Então aparece o aviso de que o áudio não está disponível neste dispositivo
    E o resto da ficha continua visível
```

Diferenças face à issue: a ficha mostra uma fotografia (não várias) e o áudio é gerado pela voz do dispositivo, por isso o aviso depende de haver voz em português e não de um ficheiro em cache.

**US-04 — issue [#8](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/8)** (testes: `tests/CacaTesouroService.test.js`, `tests/Sincronizacao.integracao.test.js`)

```gherkin
Funcionalidade: Ler QR Code e desbloquear pista

  Cenário: QR válido
    Dado que a caça ao tesouro está ativa e o visitante ainda não leu "QR-001"
    Quando introduz o código "QR-001" e carrega em "Validar"
    Então aparece "Pista desbloqueada!" com o enigma dessa pista
    E o progresso passa para "1 / 3 pistas" e fica guardado no dispositivo

  Cenário: QR não reconhecido
    Dado que a caça ao tesouro está ativa com 1 pista concluída
    Quando o visitante introduz o código "QR-999"
    Então aparece a mensagem "QR não reconhecido: QR-999"
    E o progresso continua em "1 / 3 pistas"
```

**US-05 — issue [#9](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/9)** (testes: `tests/CacaTesouroService.test.js`)

```gherkin
Funcionalidade: Recompensa ao concluir a caça

  Cenário: Caça concluída
    Dado que o visitante já leu "QR-001" e "QR-002"
    Quando introduz o último código, "QR-003"
    Então a recompensa fica desbloqueada e mostra a descrição do prémio
    E em nenhum momento é pedido nome, email ou outro dado pessoal

  Cenário: Caça incompleta
    Dado que o visitante só leu 1 das 3 pistas
    Quando abre o ecrã "Caça ao tesouro"
    Então a recompensa aparece como "Recompensa bloqueada"
    E aparece "Faltam 2 pistas para concluir."
```

**US-06 — issue [#10](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/10)** (testes: `tests/AssistenteService.test.js`, `tests/AnthropicGateway.test.js`, `tests/Servidor.integracao.test.js`)

```gherkin
Funcionalidade: Perguntar ao assistente sobre uma obra

  Cenário: Pergunta sobre o acervo
    Dado que o visitante abre o ecrã "Assistente IA"
    Quando pergunta "Quem esculpiu O Desterrado?"
    Então a resposta indica António Soares dos Reis e usa apenas as fichas do catálogo
    E a ficha usada aparece em "Fontes no acervo", com ligação para a ficha da obra
    E a resposta indica se foi gerada por IA ou tirada do catálogo

  Cenário: Pergunta fora do domínio
    Dado que o visitante abre o ecrã "Assistente IA"
    Quando pergunta "Qual é o resultado do jogo de ontem?"
    Então o assistente responde que só fala das obras do Museu Nacional Soares dos Reis
    E sugere 3 perguntas sobre obras do acervo
```

Limites também tratados (e testados): pergunta vazia ou com mais de 500 caracteres → erro 400; mais de 10 perguntas por minuto do mesmo IP → erro 429; sem chave ou com falha da IA → resposta tirada do catálogo.

## Casos de uso

Descrição tabular dos quatro casos de uso principais. O diagrama de casos de uso está na [arquitetura, §1](arquitetura.md#1-modelo-de-casos-de-uso).

### UC1 — Gerar roteiro (US-01, US-02)

| Campo | Descrição |
| --- | --- |
| **Ator principal** | Visitante |
| **Objetivo** | Obter um percurso de 5 a 7 obras que caiba no tempo que tem e poder consultá-lo sem rede. |
| **Pré-condições** | A app foi aberta pelo menos uma vez com rede (catálogo e ficheiros guardados pelo Service Worker). |
| **Fluxo principal** | 1. O visitante abre "Os meus roteiros". 2. Escolhe 30, 60 ou 90 minutos (e, se quiser, o tipo de roteiro: "Mais obras" ou "Destaques do museu"). 3. Carrega em "Gerar o meu roteiro". 4. O sistema escolhe obras de salas abertas pela ordem da estratégia escolhida (por omissão, das mais curtas para as mais longas), sem passar do tempo. 5. O sistema ordena as obras por piso e sala e mostra o roteiro com a duração total. 6. O sistema guarda o roteiro no dispositivo. |
| **Fluxos alternativos** | 4a. Há menos de 5 obras disponíveis ou o tempo não chega para 5 obras: o sistema mostra a mensagem de erro com o tempo mínimo sugerido. 1a. Sem rede (US-02): ao abrir a app, o sistema mostra o último roteiro guardado, com o indicador "Modo Offline" e o tempo de carregamento. 1b. Sem rede e sem roteiro guardado: o sistema explica que é preciso ligação para gerar o primeiro roteiro. |
| **Pós-condições** | O último roteiro fica guardado no `localStorage` (chave `mnsr.ultimoRoteiro`) e pode ser consultado sem rede. |

### UC2 — Consultar ficha de obra (US-03)

| Campo | Descrição |
| --- | --- |
| **Ator principal** | Visitante (inclui o visitante sénior) |
| **Objetivo** | Conhecer uma obra (ex.: *O Desterrado*) enquanto a observa. |
| **Pré-condições** | O catálogo está carregado (da rede ou da cache). |
| **Fluxo principal** | 1. O visitante toca numa obra do roteiro, da lista de obras ou das fontes do assistente. 2. O sistema abre a ficha com fotografia, autor, ano, técnica/material, sala, piso, tempo de visita e texto. 3. O visitante carrega em "Ouvir descrição". 4. O sistema lê o título, autor e descrição em voz alta (pt-PT). 5. O visitante fecha a ficha. |
| **Fluxos alternativos** | 2a. A obra está numa sala fechada: a ficha abre com o aviso "sala temporariamente fechada". 2b. A fotografia não carrega: é mostrada a imagem de substituição. 4a. O dispositivo não tem voz em português: aparece o aviso de áudio indisponível e o resto da ficha continua acessível. |
| **Pós-condições** | Nenhum dado é guardado; ao fechar a ficha a leitura em voz alta é interrompida. |

### UC3 — Ler QR e completar a caça (US-04, US-05)

| Campo | Descrição |
| --- | --- |
| **Ator principal** | Criança / família |
| **Objetivo** | Desbloquear as pistas da caça ao tesouro e receber o prémio no fim. |
| **Pré-condições** | O catálogo (com as pistas) está carregado. O dispositivo tem um identificador anónimo (criado automaticamente, sem dados pessoais). |
| **Fluxo principal** | 1. O visitante abre "Caça ao tesouro". 2. Introduz o código da pista (ex.: `QR-001`) e carrega em "Validar". 3. O sistema confirma o código no catálogo, regista a pista e guarda o progresso no dispositivo. 4. O sistema mostra o enigma e atualiza a barra de progresso. 5. O sistema tenta sincronizar o progresso com o servidor. 6. Quando todas as pistas estão concluídas, o sistema desbloqueia a recompensa. |
| **Fluxos alternativos** | 3a. Código não reconhecido: aparece "QR não reconhecido: …" e o progresso não muda. 3b. Código já lido: aparece "Já tinhas encontrado esta pista." e o progresso não muda. 5a. Sem rede ou erro do servidor: o progresso fica marcado como pendente e é enviado quando a rede voltar (evento `online`). 6a. Faltam pistas: a recompensa fica bloqueada e é indicado quantas faltam. 7. O visitante carrega em "Reiniciar desafio": o progresso é apagado e é gerado um novo identificador anónimo. |
| **Pós-condições** | O progresso (identificador anónimo + códigos das pistas) fica no dispositivo e, havendo rede, no servidor. |

### UC4 — Perguntar ao assistente (US-06)

| Campo | Descrição |
| --- | --- |
| **Ator principal** | Visitante curioso |
| **Ator secundário** | Serviço de IA externo (Claude, da Anthropic) — só quando o servidor tem chave configurada |
| **Objetivo** | Obter uma resposta fiável sobre uma obra, baseada só nas fichas do acervo. |
| **Pré-condições** | Há ligação ao servidor da app. |
| **Fluxo principal** | 1. O visitante abre "Assistente IA". 2. Escreve uma pergunta (ou toca numa sugestão). 3. O sistema envia a pergunta e o identificador anónimo ao servidor. 4. O servidor junta as fichas do catálogo e pede a resposta à IA, limitada a essas fichas. 5. O servidor aceita só as obras citadas que existem no catálogo. 6. O sistema mostra a resposta, as fontes (com ligação para a ficha) e se foi gerada por IA. 7. O servidor regista a pergunta de forma anónima em `logs/assistente-ia.log`. |
| **Fluxos alternativos** | 2a. Pergunta vazia ou com mais de 500 caracteres: erro 400 com mensagem. 3a. Mais de 10 perguntas por minuto: erro 429 ("Espera um minuto"). 3b. Sem ligação ao servidor: aviso de que o assistente precisa de rede e de que as fichas continuam disponíveis. 4a. Sem chave da IA, ou a IA falha (rede, saldo, resposta inválida): a resposta é tirada do catálogo por pesquisa de palavras. 4b. Pergunta fora do domínio do museu: recusa educada com 3 sugestões de perguntas. |
| **Pós-condições** | A pergunta fica registada sem dados pessoais (emails e números são mascarados). |

## Requisitos não funcionais

`RNF01`–`RNF05` mantêm os identificadores e objetivos do M2. `RNF06`–`RNF08` foram acrescentados para cobrir usabilidade, manutenibilidade e portabilidade (atributos da ISO/IEC 25010 que ainda não estavam representados).

| ID | Requisito | Atributo ISO 25010 | Importância | Estabilidade | Requisitos relacionados |
| --- | --- | --- | --- | --- | --- |
| **RNF01** | A consulta de dados previamente guardados do roteiro e do progresso da caça ao tesouro deve funcionar sem rede; resposta local em menos de 1 segundo. | Fiabilidade / Eficiência de desempenho | Essencial | Alta | US-02, US-04, US-05 |
| **RNF02** | O servidor deve suportar 300 utilizadores em simultâneo sem erros HTTP 5xx. | Eficiência de desempenho | Essencial | Média | Sistema em geral |
| **RNF03** | Nenhum dado pessoal é guardado sem consentimento; quando necessário, o progresso é associado a um identificador anónimo. | Segurança / Privacidade | Essencial | Alta | US-04, US-05, US-06 |
| **RNF04** | O assistente de IA só responde com base em conteúdo curado do museu; a geração de roteiros não recomenda obras indisponíveis. | Correção funcional / Fiabilidade | Essencial | Média | US-06, US-01 |
| **RNF05** | Chaves de API e credenciais nunca são incluídas no repositório; utilizar configuração por variáveis de ambiente (`.env` e `.env.example`, sem segredos reais). | Segurança | Essencial | Alta | Sistema em geral |
| **RNF06** | A interface deve ser legível e fácil de usar por seniores: texto base ≥ 16 px, contraste do texto ≥ 4,5:1 (WCAG 2.1 AA), alvos de toque ≥ 44 × 44 px, foco visível no teclado e leitura da ficha em voz alta. | Usabilidade (acessibilidade) | Essencial | Média | US-03, todos os ecrãs |
| **RNF07** | O código deve ser fácil de manter: cobertura de linhas e de ramos ≥ 80 % imposta na CI, regras de camadas (ADR-0002) verificadas pela análise estática e código sem erros de ESLint. | Manutenibilidade | Condicional | Média | Sistema em geral |
| **RNF08** | A app deve funcionar como PWA nas versões recentes de Chrome, Edge, Firefox e Safari (desktop e telemóvel); o servidor deve correr em Node.js ≥ 22. | Portabilidade | Essencial | Média | US-02, sistema em geral |

### Justificação da classificação (RNF)

| ID | Porquê esta importância e esta estabilidade |
| --- | --- |
| **RNF01** | Essencial pelas zonas sem rede. Estabilidade alta (é uma limitação física do edifício). |
| **RNF02** | Essencial: a app não pode falhar em dias de maior afluência. Estabilidade média: o valor 300 é uma estimativa com margem (85 000 visitantes/ano dão, em média, menos de 300 por dia) e pode ser revisto com dados reais. |
| **RNF03** | Essencial (RGPD e público infantil). Estabilidade alta. |
| **RNF04** | Essencial: uma resposta inventada sobre uma obra prejudica a credibilidade do museu. Estabilidade média: as regras do assistente podem mudar com a tecnologia. |
| **RNF05** | Essencial (segurança). Estabilidade alta. |
| **RNF06** | Essencial: 62 % do público são seniores. Estabilidade média: os valores concretos podem ser ajustados depois de testes com utilizadores reais. |
| **RNF07** | Condicional: a app funciona sem ele, mas fica mais cara de manter. Estabilidade média: o limiar de 80 % e as regras de lint podem ser revistos. |
| **RNF08** | Essencial: o visitante usa o seu próprio telemóvel. Estabilidade média: as versões "recentes" dos browsers e do Node mudam todos os anos. |

### Critério verificável e forma de verificação

| ID | Critério verificável | Como é verificado | Estado (2026-12-21) |
| --- | --- | --- | --- |
| **RNF01** | Roteiro e progresso guardados são lidos sem rede em < 1 s. | `tests/Offline.test.js`, `tests/PWA.test.js`; a página mostra o tempo de carregamento. | Cumprido |
| **RNF02** | 300 visitantes simultâneos, 0 respostas 5xx. | `tests/Carga.sistema.test.js` e `npm run carga`. | Cumprido localmente |
| **RNF03** | Só identificador anónimo e códigos de pistas; dados pessoais mascarados nos registos. | `tests/Logger.test.js`, `tests/AssistenteService.test.js`, `tests/ProgressoServidor.test.js`. | Cumprido |
| **RNF04** | Roteiros sem obras de salas fechadas; o assistente só aceita IDs do catálogo. | `tests/RoteiroService.test.js`, `tests/AssistenteService.test.js`. | Cumprido ao nível do código |
| **RNF05** | Nenhum segredo no Git; ficheiros fora de `public/`, `src/` e `data/` não são servidos. | `npm run lint` (procura chaves) e testes "Segurança" em `tests/Servidor.integracao.test.js`. | Cumprido |
| **RNF06** | Texto base ≥ 16 px; contraste ≥ 4,5:1; alvos ≥ 44 px; foco visível; ficha com leitura em voz alta. | `tests/Acessibilidade.test.js` (calcula o contraste WCAG de cada cor de texto do `public/style.css`, tamanhos de letra e alvos de toque); inspeção no browser; teste manual da leitura em voz alta. | **Cumprido** — ver nota abaixo |
| **RNF07** | Cobertura de linhas e de ramos ≥ 80 %; 0 erros de ESLint; 0 violações de camadas. | `npm run test:ci` (limiares `--test-coverage-lines/branches/functions=80`) e `npm run lint` (`scripts/static-analysis.js` + `eslint .`), ambos passos da CI em `.github/workflows/ci.yml`. | **Cumprido localmente** — ver nota abaixo |
| **RNF08** | A app instala-se e abre sem rede nos quatro browsers; o servidor arranca em Node ≥ 22. | Teste manual nos browsers (instalar, desligar rede, reabrir); `engines` do `package.json` e matriz de versões do Node na CI. | **Parcial** — ver nota abaixo |

**Nota sobre o RNF06 (verificado no `public/style.css` e `public/index.html`).** Página com `lang="pt"`, `viewport` para telemóvel, foco visível (`:focus-visible`), regiões `aria-live` nas mensagens, textos alternativos nas fotografias e leitura da ficha em voz alta. Na revisão de 2026-12-21 corrigiu-se o que faltava: texto base a 16 px e texto secundário a pelo menos 14 px (antes havia textos de 8 a 13 px), 26 cores de texto escurecidas até contraste ≥ 4,5:1 (por exemplo, `.hint` passou de ≈ 2,8:1 para ≥ 4,6:1) e alvos de toque com pelo menos 44 px. O `tests/Acessibilidade.test.js` falha se alguma destas regras voltar a ser quebrada. Limitações: não houve testes com utilizadores seniores reais, e o tipo de letra vem do Google Fonts, por isso sem rede é usado o tipo de letra do sistema.

**Nota sobre o RNF07.** O `npm run lint` corre a análise estática própria (sintaxe, regras de camadas e injeção de dependências do ADR-0002, segredos) e o ESLint; o `npm run test:ci` falha se a cobertura de linhas, ramos ou funções ficar abaixo de 80 %. Execução local a 2026-12-21 (Node 24): 74 testes a passar, cobertura total de 96,8 % das linhas, 91,4 % dos ramos e 96,5 % das funções, 0 erros de lint. Estas alterações à CI são recentes: falta confirmar a primeira execução verde no GitHub Actions.

**Nota sobre o RNF08.** No servidor, o `package.json` exige `node >= 22.8` (versão necessária para os limiares de cobertura) e a CI testa Node 22 e 24. No browser, a app usa funcionalidades suportadas pelas versões atuais dos quatro browsers (módulos ES, `await` no nível de topo, `<dialog>`, Service Worker, `localStorage`); a leitura em voz alta depende de o sistema ter uma voz em português. Falta registar testes manuais em Firefox e Safari (sobretudo a instalação e o arranque sem rede em iPhone), por isso o requisito fica como parcial.

## Nota sobre o alinhamento documental

A numeração canónica das user stories é a das issues do GitHub (`US-01` a `US-06`). Os documentos de arquitetura e rastreabilidade foram alinhados com esta numeração. Os nomes dos ficheiros de código e os testes já existentes não foram modificados; os documentos indicam quando uma funcionalidade é apenas parcial ou planeada.

A issue #7 e o enunciado original escrevem "O Desterro"; o título correto da obra de António Soares dos Reis (1872) é *O Desterrado*, usado em toda a documentação atual e na aplicação.

Com o catálogo de demonstração (9 obras em salas abertas e um máximo de 7 obras por roteiro), os roteiros de 60 e de 90 minutos acabam por ser iguais (7 obras, 33 min). Cumpre o critério "não ultrapassar o tempo", mas não aproveita o tempo extra; é um dos motivos para as novas estratégias de roteiro (ver [arquitetura, §3](arquitetura.md#3-arquitetura-em-camadas)).

A gestão de salas e a afluência agregada, que apareciam na versão antiga como `US06`, são funcionalidades futuras fora das seis user stories originais. Não devem ser confundidas com `US-06` (assistente IA).
