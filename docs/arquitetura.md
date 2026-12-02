# Arquitetura e modelação UML — App MNSR Digital (M2, atualizada no M6)

Documento atualizado para usar os identificadores das [issues originais](https://github.com/PedroRodriguesUFP/Projeto-de-ESOF/issues): **US-01** roteiro, **US-02** roteiro offline, **US-03** ficha da obra, **US-04** leitura QR, **US-05** recompensa e **US-06** assistente IA. Os modelos foram feitos no M2; no M6 a arquitetura ficou implementada como PWA com Service Worker, armazenamento no dispositivo (`localStorage` em vez de IndexedDB — ver nota no ADR-0001) e API REST `/api/v1`. Ver [requisitos](requisitos.md), [rastreabilidade](rastreabilidade.md) e [decisões ADR](adr/).

## 1. Modelo de casos de uso

O Mermaid não tem um diagrama UML de casos de uso nativo; este fluxograma representa atores e funcionalidades, sem pretender substituir integralmente a notação UML.

```mermaid
flowchart LR
    V([Visitante])
    C([Criança / família])
    IA([Serviço de IA externo])
    subgraph APP["Sistema MNSR Digital — funcionalidades (todas implementadas no M6)"]
        UC1(("Gerar roteiro por tempo — US-01"))
        UC2(("Consultar roteiro offline — US-02"))
        UC3(("Consultar ficha de O Desterrado — US-03"))
        UC4(("Ler QR e desbloquear pista — US-04"))
        UC5(("Receber prémio — US-05"))
        UC6(("Perguntar sobre uma obra — US-06"))
    end
    V --> UC1
    V --> UC2
    V --> UC3
    V --> UC6
    C --> UC4
    C --> UC5
    UC6 -.-> IA
```

O gestor/curador do museu é um stakeholder importante para conteúdos e disponibilidade das obras, mas a gestão de salas e estatísticas de afluência são **ideias futuras**, não a `US-06` do backlog.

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
        +pistasConcluidas
        +sincronizado
        +registarPista(codigo) boolean
        +estaCompleto() boolean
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

A ficha da **US-03** usa os campos de `Obra` (autor, ano, técnica/material, descrição, imagem) e a sala; o áudio é gerado pela síntese de voz do dispositivo. `RespostaAssistente` (**US-06**) está implementada em `src/dominio/RespostaAssistente.js`.

## 3. Arquitetura em camadas

```mermaid
flowchart TB
    subgraph PRE["Apresentação — public/ + src/apresentacao/"]
        UI["Ecrãs: Roteiros, Obras + Ficha, Caça ao tesouro, Assistente"]
        SW["Service Worker (sw.js) + manifesto PWA"]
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
        REG["RegistoPerguntasIA (logs/)"]
    end
    LLM["Claude (Anthropic) — opcional"]
    UI --> RS & CS & SS
    UI -->|"fetch /api/v1"| HTTP
    HTTP --> AS & PS
    RS --> MEM
    CS --> MEM & LOC
    SS --> LOC
    PS --> PSM
    AS --> MEM
    AS -.->|injetado| GW & REG
    GW --> LLM
    SW -.->|cache| UI
```

A separação de camadas é justificada no ADR-0002; o funcionamento offline no ADR-0001; o assistente no ADR-0003. As dependências vão sempre de cima para baixo e os serviços recebem os repositórios e o gateway por injeção (verificado por `npm run lint`).

### Serviços e repositórios (estado resumido)

| Componente | Estado (v1.0.0-rc.1) | Papel |
| --- | --- | --- |
| `RoteiroService` | Implementado | Seleção por tempo e exclusão de obras indisponíveis (US-01) |
| `CacaTesouroService` e `ProgressoCaca` | Implementados | Regras de pistas e prémio (US-04/US-05) |
| `SincronizacaoService` + `ProgressoServidorService` | Implementados | Envio do progresso pendente quando há rede; o servidor junta as pistas (US-02, ADR-0001) |
| `ObraRepositoryMemoria` | Implementado | Catálogo e ficha da obra (`obterFicha`, US-03) |
| `RoteiroRepositoryLocal` / `ProgressoRepositoryLocal` | Implementados | Último roteiro e progresso guardados no dispositivo (`localStorage`) (US-02, RNF01) |
| Service Worker (`public/sw.js`) e manifesto | Implementados | App instalável que abre sem rede (US-02, ADR-0001) |
| `AssistenteService` / `AnthropicGateway` / `RegistoPerguntasIA` | Implementados | Perguntas fundamentadas no acervo e registo das perguntas (US-06, ADR-0003) |
| API REST `/api/v1/assistente`, `/api/v1/assistente/estado`, `/api/v1/progresso` | Implementada | `src/apresentacao/servidor.js` |
| Base de dados no servidor | Fora do âmbito | O progresso recebido fica em memória no servidor (perde-se ao reiniciar) |

## 4. Diagramas de sequência — fluxos previstos

### 4.1 Roteiro e consulta offline (US-01 / US-02)

```mermaid
sequenceDiagram
    actor V as Visitante
    participant UI as Interface (prevista)
    participant RS as RoteiroService
    participant OR as Repositório de obras
    participant LC as Cache persistente (prevista)
    V->>UI: Escolhe 30 min
    UI->>RS: gerarRoteiro(30)
    RS->>OR: listar obras disponíveis
    OR-->>RS: Obras válidas
    RS-->>UI: Roteiro de 5–7 obras (até 30 min)
    UI-->>V: Apresenta roteiro
    opt Roteiro guardado previamente
        UI->>LC: Guardar roteiro
        Note over V,LC: Mais tarde, sem ligação à rede (US-02)
        V->>UI: Consultar roteiro
        UI->>LC: Ler roteiro guardado
        LC-->>UI: Conteúdo local
        UI-->>V: Roteiro + indicação Modo Offline
    end
```

**Atualização M6:** implementado. O roteiro gerado é guardado pelo `RoteiroRepositoryLocal` e, ao abrir a app sem rede, o Service Worker serve a interface e o roteiro é lido do dispositivo, com o indicador «Modo Offline».

### 4.2 QR e recompensa (US-04 / US-05)

```mermaid
sequenceDiagram
    actor C as Criança
    participant UI as Leitor QR (previsto)
    participant CS as CacaTesouroService
    participant OR as Repositório de obras
    participant PR as Repositório de progresso
    C->>UI: Lê QR Code
    UI->>CS: lerQR(codigo)
    CS->>OR: obter pista por código
    alt QR não reconhecido
        OR-->>CS: Não encontrado
        CS-->>UI: Erro, progresso inalterado
    else QR válido
        OR-->>CS: Pista válida
        CS->>PR: Guardar progresso
        alt Todas as pistas concluídas
            CS-->>UI: Recompensa virtual desbloqueada
        else Faltam pistas
            CS-->>UI: Progresso atualizado
        end
    end
    UI-->>C: Mostra resultado
```

A validação e o progresso existem na lógica de negócio; a leitura de QR pela câmara e o ecrã de recompensa ainda não existem.

### 4.3 Assistente IA com contexto curado (US-06 — previsto)

```mermaid
sequenceDiagram
    actor V as Visitante
    participant UI as Interface (prevista)
    participant AS as AssistenteService (previsto)
    participant AC as Documentação curada
    participant IA as Serviço IA (previsto)
    V->>UI: Pergunta sobre uma obra
    UI->>AS: perguntar(texto)
    AS->>AC: Obter informação do acervo
    alt Pergunta fora do domínio
        AS-->>UI: Recusa educada e sugestões sobre obras
    else Pergunta sobre obra
        AC-->>AS: Conteúdo verificado
        AS->>IA: Pedido limitado ao contexto
        IA-->>AS: Resposta candidata
        AS-->>UI: Resposta fundamentada ou aviso de insuficiência
    end
    UI-->>V: Mostra resposta
```

**Atualização M6:** este fluxo está implementado (ver [ADR-0003](adr/0003-assistente-ia-fundamentado-no-acervo.md) e [guia do assistente](assistente-ia.md)). O `AssistenteService` envia ao modelo só as fichas do catálogo, pede a resposta em JSON, descarta obras inventadas e, sem chave ou se a IA falhar, responde a partir do catálogo. Cada pergunta fica registada em `logs/assistente-ia.log`. Uma chamada a um LLM não garante sozinha a fundamentação: por isso há instruções restritas, verificação da saída e o aviso na interface.

## 5. Estrutura do repositório (M6)

```text
Projeto-de-ESOF/
├── README.md
├── docs/            (requisitos, arquitetura, rastreabilidade, marcos M3–M6, assistente-ia, AI_LOG, adr/0001–0003)
├── data/catalogo-exemplo.json
├── public/          (index.html, app.js, style.css, sw.js, manifest.webmanifest, img/)
├── src/
│   ├── dominio/       (Obra, Sala, Roteiro, ProgressoCaca, RespostaAssistente, erros)
│   ├── dados/         (repositórios em memória e no dispositivo)
│   ├── servico/       (roteiros, caça, sincronização, assistente, progresso no servidor)
│   ├── infra/         (Logger, AnthropicGateway, RegistoPerguntasIA)
│   └── apresentacao/  (servidor HTTP e API REST)
├── tests/           (unitários, integração e sistema — 64 testes)
├── scripts/         (análise estática, teste de carga, registo da IA, imagens)
├── server.js        (arranque)
└── .github/workflows/ (CI)
```

**Fora do âmbito / trabalho futuro:** leitura de QR pela câmara, base de dados no servidor, autenticação do gestor do museu para editar o catálogo. **Por validar em ambiente real:** carga contra o servidor publicado e respostas reais da IA.
