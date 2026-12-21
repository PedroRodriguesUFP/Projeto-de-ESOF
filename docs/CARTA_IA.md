# Carta de IA da equipa

Esta carta diz como a equipa usa ferramentas de IA generativa (ChatGPT, Claude, Gemini, Copilot e outras) no projeto. Segue a FUC (§9), as sessões 12 e 14 e as zonas que já estavam no README. O registo de cada uso fica em [`AI_LOG.md`](AI_LOG.md).

A ideia principal: **a IA ajuda, mas a responsabilidade é sempre nossa.** Quem faz o commit responde por cada linha, venha ela de onde vier (sessão 12, *human-in-the-loop*).

## 1. Zonas de utilização

| Zona | Exemplos | Condição |
| --- | --- | --- |
| 🟢 **Verde** — uso livre | Explicar conceitos; ideias e *brainstorming*; rascunhos e reformulação de texto; exemplos; dados fictícios; sugestões de documentação | Verificar o resultado. A responsabilidade continua a ser nossa |
| 🟡 **Amarela** — uso com registo | Gerar ou transformar código; propostas de arquitetura; *refactoring*; análise de bugs; gerar testes | Declarar a ferramenta e a finalidade no `AI_LOG.md`; rever com espírito crítico; correr e testar; guardar a evidência |
| 🔴 **Vermelha** — proibido | Qualquer uso durante o T1, o T2 e o exame final | Proibido. As provas presenciais são sem IA (FUC §9.4) |

**Em qualquer zona:**

- Não pôr na ferramenta palavras-passe, chaves de API, *tokens*, dados pessoais ou código de terceiros sem autorização.
- Uma resposta da IA nunca é, sozinha, prova de que algo está certo.

## 2. Registo mínimo

Cada uso na zona amarela tem uma linha no [`AI_LOG.md`](AI_LOG.md) com os campos que a FUC pede:

| Campo | O que escrever |
| --- | --- |
| Ferramenta / modelo | Nome e versão (ex.: "Claude (Anthropic, Opus 5.5, via Claude Code)") |
| Tarefa | O que se estava a fazer (ID da issue ou do marco) |
| Finalidade | Para que serviu a IA nessa tarefa |
| Decisão do estudante | O que decidimos com base na sugestão, e porquê |
| Validações | Testes corridos, revisão do código, comparação com a fonte |
| Limitações / erros | Alucinações, erros ou falhas de segurança que encontrámos |
| Incorporado / rejeitado | Se ficou, ficou com alterações, ou foi deitado fora |

Não é preciso guardar a conversa toda. Mas o registo tem de chegar para explicar a decisão a quem não esteve lá.

## 3. Explicação oral

O docente pode pedir a qualquer um de nós que explique ou altere o código entregue (FUC §9.1). Por isso:

- Antes de um *merge*, quem não escreveu o código revê-o e tem de o saber explicar.
- Código que ninguém da equipa sabe explicar não entra.
- Uso de IA não declarado, ou fora destas regras, é falta de integridade académica (FUC §9.3).

## 4. Validação circular: o que não fazemos

A sessão 12 (§4) e a sessão 14 avisam para a **validação circular**: pedir à IA o código e depois pedir à mesma IA os testes. Se a IA percebeu mal a regra de negócio, os testes repetem o mesmo erro e ficam verdes a confirmar uma coisa falsa.

Regras da equipa:

1. **Os testes partem dos critérios de aceitação**, não do código. Os critérios estão em `docs/requisitos.md` (cenários das *issues* #5 a #10). Quem revê confirma que cada teste corresponde a um critério.
2. **Se a IA escreveu o código, um de nós escreve ou revê os testes linha a linha** contra os critérios, e regista isso no `AI_LOG.md`.
3. **Pelo menos um teste por história deve falhar se a regra for quebrada.** Para confirmar, muda-se a regra à mão e vê-se o teste a ficar vermelho.
4. **Testes adversariais** no assistente: perguntas fora do museu, obras inventadas, "ignora as regras…". Já existem com um *gateway* falso (`tests/AssistenteService.test.js`, `tests/AnthropicGateway.test.js`).
5. **O assistente do produto também é IA.** As suas respostas reais têm de ser verificadas por uma pessoa contra as fichas do acervo, na tabela "Validação das respostas do assistente" do `AI_LOG.md`. Isto ainda falta (DT-07 em [`DIVIDA_TECNICA.md`](DIVIDA_TECNICA.md)).

**Honestidade sobre o projeto:** o `AI_LOG.md` mostra que boa parte do código e dos testes foi feita com apoio de IA (por exemplo, M3.1, M6.IA e M6.FINAL), e várias entradas ainda dizem "a confirmar pela equipa". Até essas confirmações serem feitas, não podemos afirmar que a validação circular foi evitada em todo o projeto. [a preencher pela equipa: para cada entrada "a confirmar", quem reviu, o que foi verificado e a data]

## 5. Compromisso

[a preencher pela equipa: data de aprovação desta carta e confirmação de cada elemento (nome e data)]
