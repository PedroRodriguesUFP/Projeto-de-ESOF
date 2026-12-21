# MNSR Digital

> Uma aplicação para visitar o Museu Nacional Soares dos Reis à tua medida: escolhes quanto tempo tens, recebes um percurso pelas obras, consultas tudo mesmo sem rede, jogas uma caça ao tesouro com códigos QR e tiras dúvidas com um assistente que só responde com base no acervo do museu.

![CI](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/actions/workflows/ci.yml/badge.svg)
![Node](https://img.shields.io/badge/node-%E2%89%A522.8-339933?logo=node.js&logoColor=white)
![Testes](https://img.shields.io/badge/testes-77%20automatizados-2C7A73)
![Vulnerabilidades](https://img.shields.io/badge/npm%20audit-0%20vulnerabilidades-2C7A73)
![Licença](https://img.shields.io/badge/licença-MIT-5B6B7A)

**Equipa 01** — Pedro Rodrigues (desenvolvimento) · Diogo Borges (documentação) · Diogo Vicente (documentação e desenvolvimento)

**Unidade curricular:** Engenharia de Software, Licenciatura em Engenharia Informática, UFP — 2026/2027

---

## Índice

- [O problema](#o-problema)
- [Visão do produto](#visão-do-produto)
- [Estado atual (M6)](#estado-atual-m6--release-candidate-100-rc1)
- [Funcionalidades (backlog)](#funcionalidades-backlog)
- [Arquitetura](#arquitetura)
- [Como instalar e validar](#como-instalar-e-validar)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Documentação completa](#documentação-completa)
- [Uso de IA generativa](#uso-de-ia-generativa)
- [Equipa](#equipa)
- [Licença](#licença)

---

## O problema

O Museu Nacional Soares dos Reis quer tornar as visitas mais interessantes, sobretudo para jovens, famílias e turistas com pouco tempo. Hoje, os materiais de visita são iguais para todos: não têm em conta quanto tempo cada pessoa tem nem aquilo de que gosta.

**Ponto de partida (baseline, sessão 1):**

| Indicador | Valor de partida | Como a aplicação responde |
| --- | --- | --- |
| Visitantes por ano | 85 000 (7,1 % dos fluxos turísticos de referência da cidade) | Visitas curtas e à medida, para quem tem pouco tempo (US-01) |
| Público sénior | 62 % | Texto grande, bom contraste e leitura em voz alta da ficha (US-03, RNF06) |
| Permanência média | 42 min | Roteiros de 30, 60 e 90 minutos (US-01) |
| Zonas sem Wi-Fi/4G | Paredes de pedra do Palácio dos Carrancas | Funciona sem rede depois da primeira visita (US-02, RNF01) |

## Visão do produto

```mermaid
flowchart LR
    V(["Jovens, famílias e turistas\ncom pouco tempo"]) -->|querem| APP["MNSR Digital\n(aplicação proposta)"]
    APP -->|oferece| F1["Roteiros por duração"]
    APP -->|oferece| F2["Consulta sem rede"]
    APP -->|oferece| F3["Fichas de obras"]
    APP -->|oferece| F4["Caça ao tesouro por QR"]
    APP -->|oferece| F5["Assistente de IA\nsobre o acervo"]
```

**Declaração de visão (modelo de Geoffrey Moore):** *Para* visitantes jovens, famílias e turistas com pouco tempo, *que* hoje encontram visitas passivas e roteiros rígidos, *o* MNSR Digital *é* uma aplicação web instalável (PWA) *que* cria roteiros à medida do tempo disponível, funciona sem rede, mostra a ficha de cada obra, propõe uma caça ao tesouro e responde a perguntas com base no acervo. *Ao contrário de* folhetos e audioguias iguais para todos, adapta a visita ao tempo e aos interesses de cada pessoa.

## Estado atual (M6 — release candidate 1.0.0-rc.1)

As seis funcionalidades do backlog estão feitas e testadas. A aplicação abre no navegador (e pode ser instalada no telemóvel), **funciona sem rede** depois da primeira visita, mostra a **ficha completa** de cada obra com áudio, guarda o progresso da caça ao tesouro e tem um **assistente de IA** que só responde com base no acervo e **regista cada pergunta** em `logs/assistente-ia.log`.

| Marco | O que entregámos | Semana |
| --- | --- | --- |
| M0 | Equipa, papéis e regras de uso de IA | 1 |
| M1 | Visão do produto, interessados e lista de funcionalidades | 2 |
| M2 | Diagramas UML, arquitetura e decisões justificadas | 4 |
| M3 | Primeira versão funcional e 17 testes | 6 |
| M4 | Verificação automática a cada alteração (CI) e registos de execução (20 testes) | 8 |
| M5 | Revisão de qualidade, melhorias ao código, segurança e documentação (24 testes) | 10 |
| **M6** | **Release candidate: PWA offline, ficha da obra, assistente IA com registo, teste de carga, padrão Strategy (77 testes) ✅ atual** | **12/13** |

Para confirmar o estado do projeto basta correr:

```bash
npm install        # instala a única dependência (SDK da Anthropic, para o assistente)
npm run check      # análise estática (regras do projeto + ESLint) + 77 testes automáticos
npm run test:ci    # testes com cobertura (falha se ficar abaixo de 80 %)
npm run demo       # mostra um exemplo na consola
npm run carga      # RNF02: 300 utilizadores em simultâneo
npm start          # abre a aplicação em http://localhost:3000
npm run ia:registo # mostra as últimas perguntas feitas ao assistente de IA
npm run imagens    # descarrega as fotos das obras (só se faltarem; já estão no repositório)
```

## Funcionalidades (backlog)

Cada funcionalidade corresponde a uma *issue* no GitHub:

| User story | Funcionalidade | Prioridade | Ponto de situação |
| --- | --- | --- | --- |
| [US-01](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/5) | Gerar um roteiro de 30, 60 ou 90 minutos | Alta | ✅ Funciona · 5 a 7 obras, sem salas fechadas, por piso; tipos «Mais obras» e «Destaques» (padrão Strategy) |
| [US-02](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/6) | Consultar o roteiro sem rede | Alta | ✅ Funciona · app instalável (PWA), último roteiro guardado no telemóvel, aviso «Modo Offline» |
| [US-03](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/7) | Ver a ficha da obra *O Desterrado* | Alta | ✅ Funciona · foto, autor, ano, material, sala, texto e áudio (voz do dispositivo) |
| [US-04](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/8) | Ler um QR e desbloquear uma pista | Alta | ✅ Funciona · progresso guardado e sincronizado; o código é escrito à mão (sem câmara) |
| [US-05](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/9) | Receber um prémio ao terminar a caça | Média | ✅ Funciona · prémio fictício |
| [US-06](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues/10) | Fazer perguntas ao assistente de IA | Média | ✅ Funciona · com chave usa IA (Claude); sem chave responde pelo catálogo; perguntas registadas |

A ligação entre cada funcionalidade, os testes e o que ainda falta está em [`docs/rastreabilidade.md`](docs/rastreabilidade.md).

## Arquitetura

A aplicação está organizada em três camadas, como num edifício: cada andar só fala com o andar de baixo. Isto torna mais fácil mudar uma parte sem estragar as outras (ver ADR-0002).

```mermaid
flowchart TB
    subgraph PRE["Apresentação"]
        UI["Ecrãs: Roteiros · Obras e fichas · Caça ao tesouro · Assistente"]
        SW["Funcionamento sem rede (Service Worker)"]
        HTTP["Servidor e API REST /api/v1"]
    end
    subgraph SER["Lógica da aplicação"]
        RS["Roteiros"]
        CS["Caça ao tesouro"]
        SS["Sincronização do progresso"]
        AS["Assistente"]
    end
    subgraph DAD["Dados"]
        MEM["Catálogo de obras"]
        LOC["Guardado no telemóvel (roteiro e progresso)"]
    end
    LLM["Serviço de IA (Claude) — opcional"]
    REG["Registo das perguntas (logs/)"]

    UI --> RS & CS & SS
    UI --> HTTP
    HTTP --> AS
    RS --> MEM
    CS --> MEM & LOC
    SS --> LOC
    SS -.->|quando há rede| HTTP
    AS --> MEM
    AS -.-> LLM
    AS --> REG
    SW -.-> UI

    style PRE fill:#EEF4F2,stroke:#2C7A73
    style SER fill:#0F3D3E,stroke:#0F3D3E,color:#fff
    style DAD fill:#FBF4EC,stroke:#D97A3F
```

**Decisões de arquitetura (ADRs):**

- [ADR-0001](docs/adr/0001-pwa-offline-first.md) — Escolhemos uma aplicação web instalável (PWA) que funciona sem rede, porque nas galerias do piso -1 a rede é fraca (US-02).
- [ADR-0002](docs/adr/0002-arquitetura-em-camadas-e-api-rest.md) — Organizámos o código em três camadas e definimos como a aplicação vai comunicar com o servidor.
- [ADR-0003](docs/adr/0003-assistente-ia-fundamentado-no-acervo.md) — O assistente de IA só usa as fichas do acervo, é chamado pelo servidor (a chave nunca vai para o browser) e regista cada pergunta.
- [ADR-0004](docs/adr/0004-padroes-de-desenho.md) — Padrões de desenho: Strategy nos roteiros, Repository, Gateway para a IA e injeção de dependências (e porque não usámos Observer).

Os diagramas completos (casos de uso, classes e sequência) estão em [`docs/arquitetura.md`](docs/arquitetura.md).

## Como instalar e validar

Só é preciso ter o **Node.js 22.8 ou mais recente** (o Node 20 deixou de ter suporte em abril de 2026). A única biblioteca externa é o SDK oficial da Anthropic (`@anthropic-ai/sdk`), usado pelo assistente de IA (ver ADR-0003).

```bash
git clone https://github.com/PedroRodriguesUFP/Projeto-de-ESOF.git
cd Projeto-de-ESOF
npm install
npm run check   # verificação do código + testes
npm start       # interface web em http://localhost:3000 (Ctrl+C para parar)
```

Para usar outra porta: `PORT=4000 npm start` (Linux/macOS) ou `$env:PORT=4000; npm start` (PowerShell). Também se pode pôr `PORT=4000` no `.env`.

**Assistente de IA (opcional):** copiar `.env.example` para `.env` e preencher `ANTHROPIC_API_KEY`. Sem chave, o assistente funciona em modo catálogo. Passo a passo em [`docs/assistente-ia.md`](docs/assistente-ia.md).

Mais detalhes sobre a interface web em [`docs/interface-web.md`](docs/interface-web.md).

## Estrutura do repositório

```text
Projeto-de-ESOF/
├── src/
│   ├── dominio/      # Os "conceitos" da aplicação: Obra, Roteiro, Sala, Visitante, ProgressoCaca
│   ├── servico/      # A lógica: roteiros (com estratégias), caça ao tesouro, sincronização e assistente
│   ├── dados/        # Onde os dados ficam guardados (telemóvel: localStorage; servidor e testes: memória)
│   ├── infra/        # Logs, registo das perguntas à IA e ligação ao Claude
│   └── apresentacao/ # Servidor HTTP e API REST (/api/v1/assistente)
├── public/           # Interface web, Service Worker (sw.js) e manifesto da app
│   └── img/obras/    # Fotos das obras, guardadas para funcionar sem rede
├── data/             # Catálogo de obras reais do museu
├── tests/            # Testes automáticos
├── scripts/          # Análise estática, teste de carga, registo da IA, imagens
├── docs/             # Requisitos, arquitetura, decisões, marcos e registo de IA
├── Fichas/           # Fichas das aulas
├── Questões/         # Respostas às questões das aulas
└── .github/workflows/ # Verificação automática no GitHub (CI)
```

## Documentação completa

| Documento | Conteúdo |
| --- | --- |
| [Requisitos](docs/requisitos.md) | Quem usa a aplicação, as 6 funcionalidades e as exigências de qualidade |
| [Arquitetura e UML](docs/arquitetura.md) | Diagramas e organização em camadas |
| [Rastreabilidade](docs/rastreabilidade.md) | Funcionalidade → código → testes → o que falta |
| [ADR-0001](docs/adr/0001-pwa-offline-first.md) | Porque escolhemos uma aplicação que funciona sem rede |
| [ADR-0002](docs/adr/0002-arquitetura-em-camadas-e-api-rest.md) | Porque organizámos o código em camadas |
| [ADR-0003](docs/adr/0003-assistente-ia-fundamentado-no-acervo.md) | Como o assistente de IA se limita ao acervo e regista as perguntas |
| [ADR-0004](docs/adr/0004-padroes-de-desenho.md) | Padrões de desenho usados (e os que não usámos) |
| [Assistente IA](docs/assistente-ia.md) | Como ativar a IA, ver o registo de perguntas e a API |
| [Segurança](docs/seguranca.md) | Ameaças (STRIDE), OWASP Top 10 e o que fazer se um segredo for exposto |
| [Dívida técnica](docs/DIVIDA_TECNICA.md) | O que ficou por fazer de propósito e quando pagar |
| [Processo](docs/processo.md) | Papéis, Definition of Done, convenções, riscos e retrospetiva |
| [Blind Test](docs/blind-test.md) | Teste do README por outra equipa |
| [Carta de IA](docs/CARTA_IA.md) | Regras da equipa para usar IA generativa |
| [M3 — Primeira versão](docs/m3-incremento.md) | O que ficou a funcionar na semana 6 (17 testes) |
| [M4 — CI e qualidade](docs/m4-ci-qualidade.md) | Verificação automática, análise do código e registos |
| [M5 — Qualidade e segurança](docs/m5-qualidade-seguranca.md) | Revisão do código, melhorias e segurança |
| [M6 — Versão final](docs/m6-release-apresentacao.md) | Release candidate, testes finais e guião da demonstração (este marco) |
| [Interface web](docs/interface-web.md) | Como abrir a interface e quais as suas limitações |
| [Registo de IA](docs/AI_LOG.md) | Onde e como usámos IA generativa (M0–M6) |
| [Equipa](docs/EQUIPA.md) | Elementos e funções |

## Uso de IA generativa

Podemos usar ferramentas de IA no projeto, mas tudo fica declarado em [`docs/AI_LOG.md`](docs/AI_LOG.md): que ferramenta usámos, para quê, como confirmámos o resultado e se o incorporámos ou rejeitámos. As regras completas estão na [Carta de IA](docs/CARTA_IA.md). Seguimos três zonas:

- 🟢 **Verde** — uso livre (explicações, ideias, rascunhos de texto);
- 🟡 **Amarela** — é preciso declarar e rever com atenção (código, arquitetura, testes);
- 🔴 **Vermelha** — proibido nos testes e no exame presencial.

## Equipa

| Nome | Nº estudante | Função |
| --- | --- | --- |
| Pedro Rodrigues | 2024114929 | Desenvolvimento |
| Diogo Borges | 2022120279 | Documentação |
| Diogo Vicente | 2024115283 | Documentação e desenvolvimento |

## Licença

Código distribuído com a licença MIT: ver [`LICENSE`](LICENSE). As fotografias das obras têm os créditos em [`public/img/obras/CREDITOS.md`](public/img/obras/CREDITOS.md).

---

<sub>Nota: em documentos antigos, a gestão de salas aparecia como "US06". Não é a mesma coisa que a US-06 atual (assistente de IA). Excluir obras indisponíveis faz parte da US-01.</sub>
