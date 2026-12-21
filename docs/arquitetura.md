# Arquitetura e modelação UML — App MNSR Digital (M2, atualizada no M6)

Documento atualizado para usar os identificadores das [issues originais](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues): **US-01** roteiro, **US-02** roteiro offline, **US-03** ficha da obra, **US-04** leitura QR, **US-05** recompensa e **US-06** assistente IA. Os modelos foram feitos no M2; no M6 a arquitetura ficou implementada como PWA com Service Worker, armazenamento no dispositivo (`localStorage` em vez de IndexedDB — ver nota no ADR-0001) e API REST `/api/v1`. Os diagramas abaixo usam os nomes reais das classes e ficheiros. Ver [requisitos](requisitos.md), [rastreabilidade](rastreabilidade.md) e [decisões ADR](adr/).

## 1. Modelo de casos de uso

O Mermaid não tem um diagrama de casos de uso UML nativo. Por isso usamos um fluxograma com as convenções da UML: os atores são caixas com o estereótipo «ator», os casos de uso são elipses (`([...])`) dentro da fronteira do sistema, as associações são linhas simples e as relações «include» / «extend» são setas a tracejado. A *Família / Criança* é uma especialização do *Visitante* (também pode usar UC1, UC2 e UC4); a seta de generalização foi omitida para o diagrama ficar legível. A descrição tabular de cada caso de uso está nos [requisitos](requisitos.md#casos-de-uso).

```mermaid
flowchart LR
    V["«ator»<br/>Visitante"]
    C["«ator»<br/>Família / Criança"]
    CUR["«ator»<br/>Curador do museu"]
    IA["«ator»<br/>Serviço de IA externo"]

    subgraph SIS["Sistema MNSR Digital"]
        direction TB
        UC1(["UC1 Gerar roteiro por tempo<br/>US-01"])
        UC1B(["Consultar roteiro sem rede<br/>US-02"])
        UC2(["UC2 Consultar ficha de obra<br/>US-03"])
        UC2B(["Ouvir descrição em voz alta"])
        UC3(["UC3 Ler QR e desbloquear pista<br/>US-04"])
        UC3B(["Receber prémio<br/>US-05"])
        UC3C(["Sincronizar progresso"])
        UC4(["UC4 Perguntar ao assistente<br/>US-06"])
        UC5(["Manter fichas e estado das salas<br/>trabalho futuro"])
    end

    V --- UC1
    V --- UC1B
    V --- UC2
    V --- UC4
    C --- UC3
    C --- UC3B
    CUR --- UC5
    UC4 --- IA

    UC1B -.->|"«extend»"| UC1
    UC2B -.->|"«extend»"| UC2
    UC3B -.->|"«extend»"| UC3
    UC3 -.->|"«include»"| UC3C
```

O **curador** é um ator importante para os conteúdos e para a disponibilidade das salas, mas hoje esses dados vêm do ficheiro `data/catalogo-exemplo.json`; um ecrã de gestão (com autenticação) é trabalho futuro e não é a `US-06` do backlog. O **serviço de IA externo** é um ator secundário: só participa no UC4 quando o servidor tem a chave configurada.

## 2. Diagrama de classes — modelo de domínio (visão conceptual)

Visão conceptual: `PistaQR`, `Premio` e `Visitante` existem como dados do catálogo e identificador anónimo, não como classes próprias.

```mermaid
classDiagram
    class Sala {
        +id
        +nome
        +estado
        +estaDisponivel() boolean
    }
    class Obra {
        +id
        +titulo
        +autor
        +descricao
        +minutosVisitaEstimados
        +estaDisponivel() boolean
    }
    class Roteiro {
        +id
        +minutosDisponiveis
        +duracaoTotal() int
    }
    class PistaQR {
        +codigo
        +enigma
    }
    class ProgressoCaca {
        +idAnonimo
        +totalPistas
        +pistasConcluidas
        +sincronizado
        +registarPista(codigo) boolean
        +estaCompleto() boolean
        +marcarSincronizado()
    }
    class Premio {
        +descricao
    }
    class Visitante {
        +idAnonimo
    }
    class RespostaAssistente {
        +texto
        +geradaPorIA
        +idsObrasCitadas
    }
    Sala "1" --> "*" Obra : contém
    Roteiro "1" --> "1..*" Obra : inclui
    PistaQR "*" --> "1" Obra : identifica
    Visitante "1" --> "*" ProgressoCaca : possui
    ProgressoCaca "1" --> "0..1" Premio : desbloqueia
    RespostaAssistente "*" ..> "*" Obra : referencia
```

A ficha da **US-03** usa os campos de `Obra` (autor, ano, técnica/material, descrição, imagem) e a sala; o áudio é gerado pela síntese de voz do dispositivo. `RespostaAssistente` (**US-06**) está implementada em `src/dominio/RespostaAssistente.js`. Os estados do `ProgressoCaca` estão na [secção 5](#5-diagrama-de-estados--progressocaca-us-04--us-05).

## 3. Arquitetura em camadas

```mermaid
flowchart TB
    subgraph PRE["Apresentação — public/ + src/apresentacao/"]
        UI["app.js — ecrãs Roteiros, Obras + Ficha, Caça ao tesouro, Assistente"]
        SW["Service Worker sw.js + manifesto PWA"]
        HTTP["servidor.js — ficheiros + API REST /api/v1"]
    end
    subgraph SER["Serviço / negócio — src/servico/"]
        RS["RoteiroService"]
        CS["CacaTesouroService"]
        SS["SincronizacaoService"]
        AS["AssistenteService"]
        PS["ProgressoServidorService"]
    end
    subgraph DAD["Acesso a dados — src/dados/"]
        MEM["ObraRepositoryMemoria (catálogo)"]
        LOC["RoteiroRepositoryLocal / ProgressoRepositoryLocal (localStorage)"]
        PSM["ProgressoRepositoryMemoria (servidor)"]
    end
    subgraph INF["Infraestrutura — src/infra/"]
        LOG["Logger"]
        GW["AnthropicGateway"]
        REG["RegistoPerguntasFicheiro (logs/)"]
    end
    LLM["Claude (Anthropic) — opcional"]
    UI --> RS & CS & SS
    UI -->|"fetch /api/v1"| HTTP
    HTTP --> AS & PS
    RS --> MEM
    CS --> MEM & LOC
    SS --> LOC
    PS --> PSM & MEM
    AS --> MEM
    AS -.->|injetado| GW & REG
    GW --> LLM
    SW -.->|cache| UI
```

A separação de camadas é justificada no ADR-0002; o funcionamento offline no ADR-0001; o assistente no ADR-0003. As dependências vão sempre de cima para baixo e os serviços recebem os repositórios e o gateway por injeção (verificado por `npm run lint`). O `RoteiroService` usa o padrão **Strategy**: as estratégias de roteiro («Mais obras» e «Destaques do museu») estão em `src/servico/estrategias/` (decisão descrita no [ADR-0004](adr/0004-padroes-de-desenho.md)).

### Serviços e repositórios (estado resumido)

| Componente | Estado (v1.0.0-rc.1) | Papel |
| --- | --- | --- |
| `RoteiroService` | Implementado | Seleção por tempo e exclusão de obras indisponíveis (US-01) |
| `CacaTesouroService` e `ProgressoCaca` | Implementados | Regras de pistas e prémio (US-04/US-05) |
| `SincronizacaoService` + `ProgressoServidorService` | Implementados | Envio do progresso pendente quando há rede; o servidor confirma as pistas no catálogo e junta-as às que já conhecia (US-04, ADR-0001) |
| `ObraRepositoryMemoria` | Implementado | Catálogo e ficha da obra (`obterFicha`, US-03) |
| `RoteiroRepositoryLocal` / `ProgressoRepositoryLocal` | Implementados | Último roteiro e progresso guardados no dispositivo (`localStorage`) (US-02, RNF01) |
| Service Worker (`public/sw.js`) e manifesto | Implementados | App instalável que abre sem rede (US-02, ADR-0001) |
| `AssistenteService` / `AnthropicGateway` / `RegistoPerguntasFicheiro` | Implementados | Perguntas fundamentadas no acervo e registo das perguntas (US-06, ADR-0003) |
| API REST `/api/v1/assistente`, `/api/v1/assistente/estado`, `/api/v1/progresso` | Implementada | `src/apresentacao/servidor.js` |
| Base de dados no servidor | Fora do âmbito | O progresso recebido fica em memória no servidor (perde-se ao reiniciar) |

## 4. Diagramas de sequência

Os três diagramas seguem o código atual (`public/app.js`, `src/servico/`, `src/apresentacao/servidor.js`).

### 4.1 Gerar roteiro e consultá-lo sem rede (US-01 / US-02)

```mermaid
sequenceDiagram
    actor V as Visitante
    participant UI as app.js
    participant RS as RoteiroService
    participant OR as ObraRepositoryMemoria
    participant RL as RoteiroRepositoryLocal (localStorage)
    participant SW as Service Worker (sw.js)

    Note over V,SW: Com rede
    V->>UI: escolhe 30 min e carrega em Gerar
    UI->>RS: gerarRoteiro(30, "mais-obras")
    RS->>OR: listarObrasDisponiveis()
    OR-->>RS: obras das salas abertas
    RS->>RS: a estratégia ordena as obras e entram enquanto couberem no tempo
    RS-->>UI: Roteiro com 5 a 7 obras, até 30 min, por piso
    UI->>RL: guardar(roteiro)
    UI-->>V: mostra o roteiro

    Note over V,SW: Mais tarde, no piso -1, sem rede
    V->>SW: abre a app
    SW-->>UI: index.html, app.js, módulos, catálogo e fotos da cache mnsr-v1
    UI->>RL: obterUltimo()
    alt há roteiro guardado
        RL-->>UI: roteiro e data em que foi guardado
        UI-->>V: roteiro + indicador Modo Offline + tempo de carregamento em ms
    else sem roteiro guardado e catálogo indisponível
        RL-->>UI: null
        UI-->>V: aviso de que é preciso rede para gerar o primeiro roteiro
    end
```

### 4.2 Ler QR e sincronizar o progresso (US-04 / US-05)

```mermaid
sequenceDiagram
    actor C as Criança / família
    participant UI as app.js
    participant CS as CacaTesouroService
    participant OR as ObraRepositoryMemoria
    participant PL as ProgressoRepositoryLocal (localStorage)
    participant SS as SincronizacaoService
    participant API as POST /api/v1/progresso (servidor.js)
    participant PS as ProgressoServidorService

    C->>UI: escreve QR-002 e carrega em Validar
    UI->>CS: lerQR(idAnonimo, "QR-002")
    CS->>OR: obterPistaPorCodigo("QR-002")
    alt código desconhecido
        OR-->>CS: null
        CS-->>UI: QRInvalidoError
        UI-->>C: QR não reconhecido, progresso igual
    else pista válida
        OR-->>CS: pista com enigma
        CS->>PL: obter(idAnonimo)
        CS->>CS: progresso.registarPista(codigo), fica pendente
        CS->>PL: guardar(progresso)
        opt estaCompleto()
            CS->>OR: obterPremio()
        end
        CS-->>UI: progresso, enigma, completo, prémio
        UI-->>C: pista desbloqueada, barra de progresso e recompensa se estiver completo
        UI->>SS: sincronizar()
        SS->>PL: listarPorSincronizar()
        PL-->>SS: progressos pendentes
        SS->>API: enviarProgresso(idAnonimo, pistas, totalPistas)
        alt há rede
            API->>PS: receber(dados)
            PS->>PS: valida formato, confirma pistas no catálogo e junta com as já conhecidas
            PS-->>API: progresso guardado em memória
            API-->>SS: 204 No Content
            SS->>PL: obter e, se as pistas forem as mesmas, guardar com sincronizado = true
        else sem rede ou erro do servidor
            API--xSS: falha
            SS->>SS: fica pendente e tenta de novo no evento online
        end
    end
```

### 4.3 Pergunta ao assistente, com recurso ao catálogo se a IA falhar (US-06)

```mermaid
sequenceDiagram
    actor V as Visitante
    participant UI as app.js
    participant API as POST /api/v1/assistente (servidor.js)
    participant AS as AssistenteService
    participant OR as ObraRepositoryMemoria
    participant GW as AnthropicGateway
    participant LLM as Claude (Anthropic)
    participant REG as RegistoPerguntasFicheiro

    V->>UI: Quem esculpiu O Desterrado?
    UI->>API: pergunta e idAnonimo em JSON
    API->>API: limite de 10 perguntas por minuto por IP, senão 429
    API->>AS: perguntar(pergunta, idAnonimo)
    AS->>AS: valida a pergunta, vazia ou com mais de 500 caracteres dá 400
    AS->>OR: listarObras()
    OR-->>AS: fichas do acervo
    alt há chave da IA (gateway configurado)
        AS->>GW: responder(pergunta, fichas)
        GW->>LLM: instruções + fichas, resposta em JSON
        alt a IA responde
            LLM-->>GW: dentroDoDominio, resposta, obrasCitadas
            GW-->>AS: resposta candidata
            AS->>AS: aceita só IDs de obras que existem no catálogo
        else a IA falha (rede, saldo, JSON inválido)
            GW--xAS: erro
            AS->>AS: responde com o catálogo (pesquisa por palavras)
        end
    else sem chave
        AS->>AS: responde com o catálogo (pesquisa por palavras)
    end
    Note over AS: Fora do domínio do museu, recusa educada e 3 sugestões
    AS->>REG: registar(pergunta sem dados pessoais, modo, obras citadas, duração)
    AS-->>API: RespostaAssistente
    API-->>UI: 200 com a resposta em JSON
    UI-->>V: resposta, fontes com ligação para a ficha e indicação IA ou catálogo
```

O `AssistenteService` envia ao modelo só as fichas do catálogo, pede a resposta em JSON e descarta obras inventadas. Uma chamada a um LLM não garante sozinha a fundamentação: por isso há instruções restritas, verificação da saída e o aviso na interface (ver [ADR-0003](adr/0003-assistente-ia-fundamentado-no-acervo.md) e [guia do assistente](assistente-ia.md)).

## 5. Diagrama de estados — ProgressoCaca (US-04 / US-05)

Coerente com `src/dominio/ProgressoCaca.js`: `registarPista` só muda o estado quando a pista é nova e, nesse caso, põe `sincronizado = false`; `marcarSincronizado` volta a pô-lo a `true`; `estaCompleto` é verdadeiro quando o número de pistas chega a `totalPistas` (3 no catálogo de exemplo). "Vazio" significa que ainda não há progresso guardado para o identificador anónimo.

```mermaid
stateDiagram-v2
    direction LR
    state "Vazio - sem progresso guardado" as Vazio
    [*] --> Vazio
    Vazio --> Caca : lerQR válido, 1.ª pista

    state Caca {
        state "Em curso - pendente" as EmCursoPendente
        state "Em curso - sincronizado" as EmCursoSincronizado
        state "Completo - pendente, prémio desbloqueado" as CompletoPendente
        state "Completo - sincronizado" as CompletoSincronizado

        [*] --> EmCursoPendente
        EmCursoPendente --> EmCursoSincronizado : POST /api/v1/progresso com 204
        EmCursoPendente --> EmCursoPendente : sem rede ou erro, tenta mais tarde
        EmCursoSincronizado --> EmCursoPendente : nova pista
        EmCursoPendente --> CompletoPendente : última pista
        EmCursoSincronizado --> CompletoPendente : última pista
        CompletoPendente --> CompletoSincronizado : POST /api/v1/progresso com 204
    }

    Caca --> Vazio : Reiniciar desafio, novo idAnonimo
```

O estado composto `Caca` agrupa os quatro estados com progresso; "Reiniciar desafio" pode acontecer em qualquer um deles e volta a "Vazio".

Um QR repetido ou desconhecido não muda o estado (o `registarPista` é idempotente e o código inválido é recusado antes). Se uma pista nova for lida enquanto o envio está a decorrer, o progresso continua pendente e é enviado na volta seguinte.

## 6. Estrutura do repositório (M6)

```text
Projeto-de-ESOF/
├── README.md
├── docs/            (requisitos, arquitetura, rastreabilidade, marcos M3–M6, assistente-ia, AI_LOG, adr/)
├── data/catalogo-exemplo.json
├── public/          (index.html, app.js, style.css, sw.js, manifest.webmanifest, img/)
├── src/
│   ├── dominio/       (Obra, Sala, Roteiro, ProgressoCaca, RespostaAssistente, erros)
│   ├── dados/         (repositórios em memória e no dispositivo)
│   ├── servico/       (roteiros e estratégias, caça, sincronização, assistente, progresso no servidor)
│   ├── infra/         (Logger, AnthropicGateway, RegistoPerguntasIA)
│   └── apresentacao/  (servidor HTTP e API REST)
├── tests/           (unitários, integração e sistema)
├── scripts/         (análise estática, teste de carga, registo da IA, imagens)
├── server.js        (arranque)
└── .github/workflows/ (CI)
```

**Fora do âmbito / trabalho futuro:** leitura de QR pela câmara, base de dados no servidor, autenticação do gestor do museu para editar o catálogo. **Por validar em ambiente real:** carga contra o servidor publicado e respostas reais da IA.
