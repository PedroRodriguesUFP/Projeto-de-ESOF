# Segurança — modelação de ameaças (STRIDE) e OWASP Top 10

Este documento segue a sessão 10: pensar como um atacante, identificar os ativos da aplicação e o que os protege. Cada linha aponta para o código ou o teste que serve de evidência. Onde não há teste, dizemos.

## 1. Ativos

| Ativo | Onde está | Porque importa |
| --- | --- | --- |
| Chave da API da Anthropic (`ANTHROPIC_API_KEY`) | Só no `.env` do servidor | Quem a tiver gasta dinheiro em nome da equipa |
| Ficheiros do servidor (`.env`, `.git/`, `logs/`, `package.json`, `server.js`) | Pasta do projeto | Podem conter segredos e perguntas dos visitantes |
| Registo de perguntas ao assistente | `logs/assistente-ia.log` (fora do Git) | Texto livre escrito pelos visitantes; pode ter dados pessoais |
| Progresso da caça ao tesouro | Telemóvel (`localStorage`) e servidor (memória) | Integridade do jogo e do prémio |
| Serviço de IA (quota e custos) | API da Anthropic, chamada pelo servidor | Abusos geram custos e deixam o assistente indisponível |
| Comportamento do assistente | Instruções de sistema + fichas do acervo | Não pode inventar obras nem sair do tema do museu (RNF04) |
| Interface web | `public/` | Conteúdo mostrado no browser do visitante |
| Dependências | `package.json` / `package-lock.json` | Uma dependência vulnerável passa a vulnerabilidade para nós |

## 2. Modelo de ameaças STRIDE

Legenda: **S** falsificação de identidade · **T** adulteração · **R** repúdio · **I** fuga de informação · **D** negação de serviço · **E** elevação de privilégios.

| Ativo | Ameaça | STRIDE | Mitigação | Evidência / teste |
| --- | --- | --- | --- | --- |
| Ficheiros do servidor | Pedir `/.env`, `/.git/config`, `/package.json` ou `/logs/…` diretamente | I | O servidor só serve `/public/`, `/src/` e `/data/` (lista fechada, tudo o resto dá 404). Segmentos escondidos (que começam por `.`) são recusados. | `tests/Servidor.integracao.test.js`: "Segurança: a interface é servida, mas .env, package.json e .git não" |
| Ficheiros do servidor | *Path traversal* com `..`, `%2e%2e`, `%5c` (barra do Windows) ou `%00` | I | Recusa `\` e o carácter nulo; a verificação final é feita sobre o caminho real no disco, depois de resolver `..` | "Segurança: path traversal com %2e%2e, %5c (barra do Windows) e %00 é recusado" (pedidos HTTP "crus", porque o `fetch` normaliza o endereço). Ver incidente na secção 4 |
| Chave da API | Chave enviada para o GitHub num commit | I | `.env` no `.gitignore`; `.env.example` sem valores; a análise estática procura chaves (`sk-ant-…`, `sk-…`, `ghp_…`, `AIza…`) e falha se um `.env` existir sem estar no `.gitignore`; Gitleaks a ser acrescentado à CI nesta revisão | `scripts/static-analysis.js` (`npm run lint`, corre na CI). [a preencher pela equipa: confirmar o passo do Gitleaks em `.github/workflows/ci.yml`] |
| Chave da API | A chave chegar ao browser | I | O SDK só é usado no servidor. A análise estática falha se `@anthropic-ai/sdk` aparecer em `src/dominio/`, `src/servico/` ou `public/` (ADR-0003) | `scripts/static-analysis.js`, regra "ADR-0003 IA" |
| Serviço de IA | Muitas perguntas seguidas para gastar a quota | D | Limite de 10 perguntas por minuto por IP (resposta 429); corpo do pedido até 2 KB (resposta 413); pergunta com tamanho máximo; SDK com *timeout* de 30 s e 1 nova tentativa (`server.js`) | Teste "API: limite de perguntas por minuto → 429". O 413 não tem teste automático; foi confirmado à mão no ensaio do Blind Test (`docs/blind-test.md`) |
| Servidor | Muitos visitantes ao mesmo tempo | D | Servidor sem estado pesado; teste de carga | `tests/Carga.sistema.test.js` e `npm run carga` (RNF02: 300 utilizadores, 0 erros 5xx) |
| Comportamento do assistente | *Prompt injection* ("ignora as regras…") | T / E | A pergunta vai só na mensagem do utilizador, nunca nas instruções; o modelo só recebe as fichas do acervo; obras inventadas pela IA são descartadas; sem chave, responde só pelo catálogo | `tests/AnthropicGateway.test.js` e `tests/AssistenteService.test.js` ("prompt injection", "IDs de obras inventados…"). Testado só com *gateway* falso: ver DT-07 em `docs/DIVIDA_TECNICA.md` |
| Interface web | Texto malicioso (catálogo, resposta da IA, mensagem de erro) a correr como HTML (XSS) | T / I | Todo o texto passa por `escapeHTML` antes de ir para `innerHTML` (`public/app.js`); o servidor envia `x-content-type-options: nosniff` | Revisão do código de `public/app.js`. Sem teste automático no browser (DT-10) |
| Progresso da caça | Enviar códigos de pistas inventados | T / S | O servidor valida o formato (identificador, códigos, máximo de 50 pistas) e, nesta revisão, passou a validar as pistas contra o catálogo | `tests/ProgressoServidor.test.js`: "recusa dados fora do formato esperado" e "com o catálogo, recusa pistas inventadas…". Os códigos não são assinados (DT-05) |
| Progresso da caça | Fingir ser outro visitante | S | O identificador anónimo é aleatório (`crypto.randomUUID()` em `src/dominio/Visitante.js`); o servidor só junta pistas, nunca as apaga | "ADR-0001 (conflitos): envios de dois dispositivos juntam as pistas, nunca se perde progresso" |
| Registo de perguntas | Dados pessoais escritos na pergunta (email, telefone) | I | `limparDadosPessoais` tira emails e números longos; o identificador fica mascarado (`anon-` + 8 caracteres); `logs/` está no `.gitignore` e fora das pastas públicas | `tests/AssistenteService.test.js`: "cada pergunta fica registada, sem email nem ID completo (RNF03)" |
| Logs do servidor | Campos pessoais passados por engano ao *logger* | I | `sanitizarContexto` em `src/infra/Logger.js` esconde `nome`, `email`, `telefone`, `nif`, `password`, `token`, `apikey` e mascara o `idAnonimo` | `tests/Logger.test.js`: "o Logger mascara o UUID completo e oculta campos pessoais" |
| Registo de perguntas | Não saber o que o assistente respondeu a quem | R | Cada pergunta fica numa linha JSON com data, visitante mascarado, modo (IA ou catálogo), obras citadas e erro da IA | `docs/assistente-ia.md`, `npm run ia:registo`. A autoria é fraca de propósito (anonimato, RNF03) |
| Dependências | Biblioteca com vulnerabilidade conhecida | E / T | Uma só dependência (`@anthropic-ai/sdk`); `package-lock.json`; `npm ci` na CI; `npm audit --audit-level=high` falha a CI com vulnerabilidades altas ou críticas | `.github/workflows/ci.yml` |
| Servidor | Ganhar privilégios de administração | E | Não há contas nem área de administração; a API tem só três rotas (`GET /api/v1/assistente/estado`, `POST /api/v1/assistente`, `POST /api/v1/progresso`) | `src/apresentacao/servidor.js` |

**Limitações conhecidas das mitigações:**

- O limite de perguntas usa o IP da ligação. Atrás de um *proxy*, todos os visitantes teriam o mesmo IP. A tabela de IPs é limpa quando passa de 1000 entradas, o que reinicia os contadores. E fica em memória.
- Em desenvolvimento o servidor usa HTTP. Em produção é obrigatório HTTPS (o Service Worker e a câmara também o exigem).
- A pasta `/src/` é pública e mostra as instruções de sistema do assistente (DT-06). Não há segredos lá.

## 3. OWASP Top 10 (2021)

Mapeamos a versão de 2021 porque é a mais usada nas ferramentas. A sessão 10 cita a edição de 2025; as categorias que nos afetam são as mesmas (controlo de acesso, criptografia, componentes e cadeia de fornecimento).

| Categoria | Aplica-se? | O que fizemos | Evidência |
| --- | --- | --- | --- |
| A01 Controlo de acesso defeituoso | Sim | Negar por omissão: lista fechada de pastas públicas; *path traversal* bloqueado | Testes de segurança em `tests/Servidor.integracao.test.js` |
| A02 Falhas criptográficas | Em parte | Não guardamos dados pessoais nem palavras-passe; a chave nunca vai para o cliente. Falta HTTPS fora do ambiente local | `docs/assistente-ia.md`, ADR-0003 |
| A03 Injeção | Sim | `escapeHTML` na interface; `eval` proibido pela análise estática; não há SQL. A *prompt injection* (LLM01 no OWASP Top 10 para LLM) é tratada separando a pergunta das instruções | `public/app.js`, `scripts/static-analysis.js`, `tests/AnthropicGateway.test.js` |
| A04 Desenho inseguro | Sim | Limite de pedidos, limite de corpo, modo catálogo sem IA. Ponto fraco: códigos QR sem assinatura | DT-05 |
| A05 Má configuração de segurança | Sim | `.env` fora do Git; erros 500 com mensagem genérica (sem *stack trace*); `nosniff` e `cache-control: no-store` | `src/apresentacao/servidor.js`. Ponto fraco: `/src/` público (DT-06) |
| A06 Componentes vulneráveis e desatualizados | Sim | Uma dependência; `npm audit --audit-level=high` na CI | `.github/workflows/ci.yml` |
| A07 Falhas de identificação e autenticação | Não se aplica | Não há contas; o visitante é anónimo | RNF03 |
| A08 Falhas de integridade de software e dados | Em parte | `package-lock.json` + `npm ci`; validação das pistas contra o catálogo | DT-05 (falta assinatura) |
| A09 Falhas de registo e monitorização | Em parte | *Logger* estruturado em JSON; registo de cada pergunta; dados pessoais mascarados. Não há alertas | `src/infra/Logger.js`, `src/infra/RegistoPerguntasIA.js` |
| A10 *Server-Side Request Forgery* | Não se aplica | O servidor só chama a API da Anthropic através do SDK; o visitante não controla nenhum endereço | `src/infra/AnthropicGateway.js` |

## 4. Incidente: *path traversal* com `%5c` no Windows

**O que aconteceu.** Na revisão final (dezembro de 2026) foi encontrado e corrigido um *bypass* da proteção de ficheiros. No Windows, a barra invertida `\` também separa pastas. Um pedido como:

```text
GET /public/x%5c..%5c..%5cpackage.json
```

é descodificado para `/public/x\..\..\package.json`. A versão antiga do servidor:

1. via que o caminho começava por `/public/` → aceitava;
2. partia o caminho só por `/` à procura de segmentos escondidos → o segmento `x\..\..\package.json` não começa por `.`;
3. resolvia o caminho no disco → no Windows dá `<raiz>\package.json`, que fica dentro da raiz do projeto → servia o ficheiro.

**Reprodução.** No ensaio do Blind Test (ver `docs/blind-test.md`) corremos a versão do último commit (`ceba3e3`) em Windows. Estes pedidos responderam **200**: `/public/x%5c..%5c..%5cpackage.json`, `/src/x%5c..%5c..%5cserver.js` e `/public/x%5c..%5c..%5c.env.example`. Ou seja, se existisse um `.env` na pasta, **a chave da API podia ser lida por qualquer pessoa na rede**.

**Porque não foi apanhado.** Em Linux, `\` é um carácter normal num nome de ficheiro, por isso o ataque não funciona. A CI corre em `ubuntu-latest`. Além disso, o `fetch` usado nos testes normaliza o endereço e nunca envia `%5c..` tal como está.

**Correção** (em `src/apresentacao/servidor.js`):

- recusar logo qualquer caminho com `\` ou com o carácter nulo (`%00`);
- confirmar, depois de resolver o caminho no disco, que ele fica dentro de uma das pastas públicas (`public`, `src`, `data`) e não só dentro da raiz;
- procurar segmentos escondidos no caminho real, partido pelo separador do sistema.

O teste "Segurança: path traversal com %2e%2e, %5c (barra do Windows) e %00 é recusado" usa pedidos HTTP "crus" (`http.get`) para enviar o endereço sem normalização.

**Lições.**

- Testar no sistema operativo onde a aplicação corre. A CI deve correr também em Windows (DT-09).
- Validar o caminho final no disco, não a string do pedido.
- Nos testes de segurança, não usar um cliente que "corrige" o pedido.

[a preencher pela equipa: commit em que a correção entrou e se a versão `ceba3e3` chegou a correr com um `.env` real fora das máquinas da equipa]

## 5. O que fazer se um segredo for exposto

Se uma chave (por exemplo a `ANTHROPIC_API_KEY`) for parar a um commit, a um *issue*, a um log ou a uma captura de ecrã, consideramos a chave **comprometida de imediato**. Apagar o ficheiro num commit novo não chega: a chave continua no histórico do Git, e há *bots* que leem repositórios públicos poucos segundos depois de um *push*.

1. **Rodar a chave primeiro.** Na consola da Anthropic (<https://console.anthropic.com/>, *Settings → API Keys*), desativar a chave exposta e criar uma nova. Pôr a nova só no `.env` de quem precisa (e nos *GitHub Actions Secrets*, se um dia a CI a usar). Isto é o mais importante: limpar o histórico não desfaz cópias que alguém já tenha feito.
2. **Ver se houve abuso.** Na consola, ver o uso e os custos desde o momento da exposição.
3. **Avisar a equipa** antes de mexer no histórico: todos fazem *push* do trabalho pendente e param de fazer *push* até ao fim da limpeza.
4. **Purgar o histórico** com `git-filter-repo` (ou BFG Repo-Cleaner) numa cópia *mirror*:

   ```bash
   git clone --mirror https://github.com/PedroRodriguesUFP/Projeto-de-ESOF.git limpeza.git
   cd limpeza.git
   # apagar o ficheiro de todo o histórico
   git filter-repo --invert-paths --path .env
   # ou, se a chave estava dentro de outro ficheiro, substituir o texto:
   #   echo 'sk-ant-A_CHAVE_EXPOSTA==>CHAVE_REMOVIDA' > substituicoes.txt
   #   git filter-repo --replace-text substituicoes.txt
   ```

   Com BFG: `bfg --delete-files .env limpeza.git` ou `bfg --replace-text substituicoes.txt limpeza.git`, seguido de `git reflog expire --expire=now --all && git gc --prune=now --aggressive`.
5. **Force-push coordenado.** O `git-filter-repo` remove o remoto `origin`; voltar a acrescentá-lo e enviar tudo:

   ```bash
   git remote add origin https://github.com/PedroRodriguesUFP/Projeto-de-ESOF.git
   git push --force --mirror origin
   ```

   O GitHub recusa a atualização das referências dos *pull requests* (`refs/pull/*`); esses erros são esperados. Se a chave estiver num PR, pedir ao suporte do GitHub para limpar as vistas em cache.
6. **Cada elemento volta a clonar** o repositório. Não fazer `pull` nem `merge` de uma cópia antiga, senão o segredo volta ao histórico.
7. **Registar o incidente**: o que foi exposto, onde, durante quanto tempo e o que foi feito. Rever porque é que a análise estática e o Gitleaks não o apanharam.
