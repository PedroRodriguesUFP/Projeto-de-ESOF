# Assistente IA (US-06) — como funciona e como o pôr a funcionar

O assistente responde a perguntas sobre as obras do museu **só com base nas fichas do catálogo** (`data/catalogo-exemplo.json`). Tem dois modos:

| Modo | Quando | O que faz |
| --- | --- | --- |
| **IA** | Existe `ANTHROPIC_API_KEY` no `.env` | O modelo Claude (Anthropic) escreve a resposta a partir das fichas e indica as obras usadas |
| **Catálogo** | Sem chave, sem rede ou se a IA falhar | Procura a obra por palavras e mostra a ficha; fora do museu, recusa com sugestões |

Decisão e alternativas: [ADR-0003](adr/0003-assistente-ia-fundamentado-no-acervo.md).

## 1. Pôr a funcionar

```bash
npm install          # instala o SDK oficial @anthropic-ai/sdk (única dependência)
npm start            # http://localhost:3000 → menu "Assistente IA"
```

Sem mais nada, o assistente já funciona em **modo catálogo**. Para ativar a IA:

1. Criar conta em <https://console.anthropic.com/> e carregar crédito (a API é paga por utilização; não é a mesma coisa que a subscrição do claude.ai).
2. Em **Settings → API Keys**, criar uma chave.
3. Copiar `.env.example` para `.env` e colar a chave:
   ```env
   ANTHROPIC_API_KEY=a-vossa-chave
   ```
4. Reiniciar `npm start`. A consola mostra `Assistente: IA ativa (claude-opus-5-5)` e a página mostra o selo verde **IA ativa**.

O `.env` está no `.gitignore` (RNF05): **nunca** fazer commit da chave nem a enviar por chat/email. Cada membro da equipa usa a sua própria cópia do `.env`.

### Modelo e custo

Por omissão usa-se `claude-opus-5-5`. Cada pergunta envia ~2 000 tokens (instruções + 11 fichas) e recebe poucas centenas, o que dá cerca de 1 a 2 cêntimos por pergunta. Para gastar menos, pode definir-se no `.env`:

```env
IA_MODELO=claude-haiku-5-5
```

O servidor limita a 10 perguntas por minuto por IP e corta cada chamada aos 30 segundos.

## 2. Registo das perguntas (pedido do docente)

Cada pergunta fica numa linha JSON em `logs/assistente-ia.log` (pasta fora do Git). A linha abaixo é um **exemplo ilustrativo (formato), não uma execução real**: o modo IA ainda não foi testado com uma chave real (ver DT-07 em [`DIVIDA_TECNICA.md`](DIVIDA_TECNICA.md)).

```json
{"data":"2026-12-02T14:22:56.690Z","visitante":"anon-d3209910","pergunta":"Quem esculpiu O Desterrado?","modo":"IA","modelo":"claude-opus-5-5","dentroDoDominio":true,"obrasCitadas":["O01"],"resposta":"«O Desterrado» é de António Soares dos Reis…","duracaoMs":1840.5,"erroIA":null}
```

| Campo | Significado |
| --- | --- |
| `data` | Data e hora (UTC) |
| `visitante` | Identificador anónimo encurtado (RNF03) — nunca nome ou email |
| `pergunta` | Texto perguntado, com emails e números longos substituídos |
| `modo` | `IA` ou `CATALOGO` |
| `modelo` | Modelo de IA que respondeu (ou `null`) |
| `dentroDoDominio` | `false` se a pergunta foi recusada por não ser sobre o museu |
| `obrasCitadas` | IDs das obras que fundamentam a resposta |
| `resposta` | Primeiros 300 caracteres da resposta |
| `duracaoMs` | Tempo de resposta (profiling) |
| `erroIA` | Motivo se a IA falhou e se usou o catálogo |

Ver as últimas perguntas numa tabela:

```bash
npm run ia:registo         # últimas 20
npm run ia:registo -- 50   # últimas 50
```

Outra localização: `IA_REGISTO=caminho/ficheiro.log` no `.env`.

## 3. API REST

| Método | Endereço | Corpo | Respostas |
| --- | --- | --- | --- |
| `GET` | `/api/v1/assistente/estado` | — | `200 {"iaAtiva":true,"modelo":"claude-opus-5-5"}` |
| `POST` | `/api/v1/assistente` | `{"pergunta":"…","idAnonimo":"…"}` | `200` resposta · `400` pergunta vazia/longa ou JSON inválido · `413` corpo > 2 KB · `429` demasiadas perguntas |

Exemplo:

```bash
curl -X POST http://localhost:3000/api/v1/assistente -H "content-type: application/json" -d "{\"pergunta\":\"Quem esculpiu O Desterrado?\"}"
```

## 4. Onde está no código

| Ficheiro | Camada | Papel |
| --- | --- | --- |
| `src/dominio/RespostaAssistente.js` | Domínio | Resposta + obras citadas + modo |
| `src/servico/AssistenteService.js` | Serviço | Validação, pesquisa no catálogo, chamada à IA, verificação da saída, registo |
| `src/infra/AnthropicGateway.js` | Infraestrutura | Pedido ao Claude (instruções, JSON com esquema) |
| `src/infra/RegistoPerguntasIA.js` | Infraestrutura | Escreve/lê `logs/assistente-ia.log` |
| `src/apresentacao/servidor.js` | Apresentação | API REST, ficheiros estáticos, limites de segurança |
| `public/app.js` | Apresentação | Chat na página "Assistente IA" |
| `scripts/ver-registo-ia.js` | Ferramenta | `npm run ia:registo` |

Testes: `tests/AssistenteService.test.js`, `tests/AnthropicGateway.test.js` e `tests/Servidor.integracao.test.js` (sem rede nem custos: usam um gateway/cliente falso).

## 5. Limitações

- A IA pode errar mesmo com as instruções; a interface avisa e mostra as fontes. Validar respostas reais e registar no `AI_LOG.md`.
- O modo catálogo usa pesquisa por palavras: não percebe sinónimos ("estátua" ≠ "escultura").
- Sem rede, a página mostra "Sem ligação ao servidor"; o assistente não funciona offline no telemóvel (não é exigido pela US-06).
- O registo guarda o texto das perguntas: os visitantes são avisados na página para não escreverem dados pessoais.
