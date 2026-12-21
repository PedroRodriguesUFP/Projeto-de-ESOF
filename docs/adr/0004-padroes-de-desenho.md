# ADR-0004: Padrões de desenho (Strategy, Repository, Gateway e injeção de dependências)

- **Estado:** Aceite e implementado (M6)
- **Data:** 2026-12-21
- **Relacionado com:** ADR-0002 (camadas), ADR-0003 (assistente de IA), US-01, US-04, US-06

## Contexto

As sessões S11, S13 e S14 pedem que a equipa saiba **justificar os padrões GoF** que usa e os que decidiu **não** usar. Há três pontos do projeto onde o código tem de mudar sem partir o resto:

1. **Roteiros (US-01):** o museu pode querer outros tipos de visita (destaques, famílias, acessibilidade). Se cada tipo novo for um `if` dentro do `RoteiroService`, o serviço cresce sem controlo e cada mudança arrisca partir os testes da US-01.
2. **Armazenamento (US-02/US-04):** os mesmos serviços correm no browser (`localStorage`), nos testes (memória) e no servidor (memória).
3. **IA (US-06):** o fornecedor de IA é externo, custa dinheiro e pode falhar. Os testes não podem depender dele.

## Decisão

| Padrão | Onde | Porquê |
|---|---|---|
| **Strategy** (GoF) | `src/servico/estrategias/EstrategiasRoteiro.js` + `RoteiroService` | Cada estratégia só decide a **prioridade** das obras (`ordenar`). As regras fixas da US-01 (tempo, 5 a 7 obras, salas abertas, ordem por piso) ficam no serviço. Há duas: «Mais obras» e «Destaques do museu». |
| **Repository** | `src/dados/*Repository*.js` | `obter`/`guardar`/`listarPorSincronizar` iguais em memória e em `localStorage`. Os serviços não sabem onde os dados estão. |
| **Gateway / Adapter** | `src/infra/AnthropicGateway.js` | Isola o SDK da Anthropic numa única classe com `responder({ pergunta, fichas })`. Nos testes usa-se um gateway falso. |
| **Injeção de dependências** | construtores dos serviços, `server.js`, `public/app.js` | É o que liga tudo isto: quem cria os objetos escolhe a implementação (real ou falsa). |

**Princípio aberto/fechado (OCP):** para um tipo de roteiro novo basta criar um objeto `{ id, nome, ordenar }` e passá-lo ao `RoteiroService`, sem lhe mexer. O teste `US-01 / Strategy: uma estratégia nova entra sem alterar o RoteiroService` prova isto com uma estratégia alfabética criada só no teste.

### Padrões que decidimos NÃO usar

- **Observer** (sugerido na S14 para a "afluência" das salas): não há nenhum requisito de afluência em tempo real no backlog (US-01 a US-06). Implementá-lo agora seria código sem utilizador (**YAGNI**). Se o museu pedir avisos de lotação, o sítio natural é um `EventTarget` no browser que avisa o ecrã do roteiro.
- **Factory:** os objetos são poucos e criados num só sítio (`server.js` e `app.js`). Uma fábrica só acrescentava uma camada sem ganho.
- **Singleton:** evitado de propósito. O `loggerPadrao` é só um valor por omissão: todos os serviços aceitam outro logger, e os testes usam isso.

## Consequências

- **Positivas:** um tipo de roteiro novo não mexe no `RoteiroService` nem nos 8 testes antigos da US-01. Os serviços testam-se sem browser, sem rede e sem chave de IA. O tipo de roteiro escolhe-se na interface (`#tipoRoteiro`).
- **Negativas:** mais um ficheiro e mais um parâmetro no construtor. As estratégias recebem obras simples (objetos `Obra`), por isso uma estratégia que precise de outros dados (por exemplo, a afluência) obriga a mudar a interface `ordenar`.
- **Verificação:** `tests/RoteiroService.test.js` (testes "US-01 / Strategy"), `tests/AssistenteService.test.js` (gateway falso) e `tests/Offline.test.js` (repositórios em `localStorage` simulado).
