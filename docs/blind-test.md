# Blind Test (teste cego de instalação)

A sessão 13 (§5) e a sessão 14 pedem um Blind Test: outra equipa tenta instalar, testar e correr o MNSR Digital **lendo só o README**. Se o README tiver um passo em falta ou um comando errado, a falha é nossa, não de quem testa.

## 1. Procedimento para a equipa externa

**Regra de ouro:** não se fala com os autores durante o teste. Nada de perguntas nem ajudas. Tudo o que falhar fica registado como *issue* no GitHub.

1. **Preparar.** Anotar o sistema operativo e as versões de `node --version`, `npm --version` e `git --version`. Começar o cronómetro.
2. **Clonar.** Seguir a secção "Como instalar e validar" do README, a partir de uma pasta vazia.
3. **Instalar e verificar.** Correr os comandos pela ordem do README (`npm install`, `npm run check`). Anotar quanto tempo demorou cada um e se terminou sem erros.
4. **Correr a aplicação.** `npm start` e abrir o endereço indicado. Experimentar o guião curto:
   - gerar um roteiro de 30 minutos;
   - abrir a ficha de *O Desterrado*;
   - escrever um código QR da caça ao tesouro;
   - fazer uma pergunta ao assistente.
5. **Opcional — modo offline.** Seguir `docs/interface-web.md` (DevTools → Network → *Offline*) e recarregar a página.
6. **Parar.** Parar o cronómetro. Parar o servidor.
7. **Registar.** Preencher a tabela da secção 2. Abrir uma *issue* por problema, com o título `[Blind Test] …`, os passos para reproduzir, o que se esperava e o que aconteceu.

## 2. Resultados da equipa externa

| Campo | Resultado |
| --- | --- |
| Equipa que testou | [a preencher pela equipa externa] |
| Data | [a preencher pela equipa externa] |
| Sistema operativo, Node, npm | [a preencher pela equipa externa] |
| Commit / tag testado | [a preencher pela equipa externa] |
| Clonar | [a preencher pela equipa externa: OK / falhou, tempo] |
| `npm install` | [a preencher pela equipa externa] |
| `npm run check` (testes a passar) | [a preencher pela equipa externa] |
| `npm start` e abrir a app | [a preencher pela equipa externa] |
| Guião curto (roteiro, ficha, QR, assistente) | [a preencher pela equipa externa] |
| Modo offline (opcional) | [a preencher pela equipa externa] |
| Tempo total | [a preencher pela equipa externa] |
| Precisou de ajuda fora do README? | [a preencher pela equipa externa: sim/não, em quê] |
| *Issues* abertas | [a preencher pela equipa externa: números das issues] |

**O que fizemos com as *issues*:** [a preencher pela equipa: para cada issue, a correção e o commit]

## 3. Ensaio interno

Antes do teste com outra equipa, ensaiámos o procedimento de forma automática (21/12/2026), seguindo só o README.

**Atenção:** o ensaio clonou o repositório local, por isso testou o **último commit** (`ceba3e3`, ramo `feature/m0-perfil-diogo`). As alterações ainda por fazer *commit* nesse dia (correção do *path traversal*, sincronização, validação das pistas, ESLint, Gitleaks) **não** estavam incluídas.

| Passo | Comando | Resultado | Tempo |
| --- | --- | --- | --- |
| Ambiente | — | Windows 10, Node 24.19.0, npm 11.17.0 | — |
| Clonar | `git clone <repositório local>` (em vez do endereço do GitHub) | OK | — |
| Instalar | `npm ci` (o que a CI usa; o README diz `npm install`) | OK — 8 pacotes, "found 0 vulnerabilities" | ≈ 19 s |
| Verificar | `npm run check` | OK — análise estática "44 ficheiros verificados", **64 testes, 64 a passar** | ≈ 15 s |
| Cobertura | `npm run test:ci` | OK — 96,47% das linhas, 90,08% dos ramos | — |
| Arrancar | `PORT=3477 npm start` | OK — "Assistente: modo catálogo (sem IA — falta ANTHROPIC_API_KEY no .env)" | menos de 3 s |
| Página inicial | `curl http://localhost:3477/` | 200 | — |
| API | `GET /api/v1/assistente/estado`; `POST /api/v1/assistente` ("Quem esculpiu O Desterrado?") | 200; resposta do catálogo com a ficha certa | — |
| Limite do corpo | `POST /api/v1/assistente` com ≈ 3 KB | 413 | — |
| Parar | processo terminado pelo seu PID | porta 3477 livre outra vez | — |

### O que funcionou

- Os comandos do README funcionaram à primeira, em Windows, sem `.env`.
- O número de testes no README (64) bate certo com o resultado.
- Sem chave, a mensagem no arranque explica que o assistente está em modo catálogo e porquê.

### O que no README está confuso ou em falta

1. **Porta.** O README só fala de `http://localhost:3000`. Não diz que a porta muda com a variável `PORT` (existe no `.env.example` e no `server.js`). Se a 3000 estiver ocupada, quem testa fica parado. No ensaio usámos `PORT=3477` porque lemos o código, o que um Blind Test não permite.
2. **Como parar o servidor.** O README não diz (Ctrl+C).
3. **Dois blocos de comandos.** A secção "Estado atual" tem uma lista de 8 comandos e a secção "Como instalar e validar" tem outra. Não fica claro qual seguir primeiro.
4. **`npm install` vs `npm ci`.** O README usa `npm install`; a CI usa `npm ci`. Os dois funcionam, mas `npm ci` garante as versões exatas do `package-lock.json`.
5. **Versão do Node.** O README pede "Node.js 20 ou mais recente". O `server.js` lê o `.env` com `process.loadEnvFile`, que só existe a partir do Node 20.12. Numa versão 20 mais antiga, o `.env` é ignorado sem aviso (o erro é apanhado) e o assistente fica em modo catálogo mesmo com chave. Não testámos isto no ensaio; vem da leitura do código.
6. **Acesso ao repositório.** O README manda clonar do GitHub. [a preencher pela equipa: confirmar que a equipa externa tem acesso ao repositório]

### Problema de segurança encontrado no ensaio

Na versão `ceba3e3`, em Windows, estes pedidos responderam **200** e devolveram ficheiros fora das pastas públicas:

- `/public/x%5c..%5c..%5cpackage.json`
- `/src/x%5c..%5c..%5cserver.js`
- `/public/x%5c..%5c..%5c.env.example`

A explicação e a correção estão em [`seguranca.md`](seguranca.md) §4. A correção estava no código por fazer *commit* no dia do ensaio, por isso não entrou no clone.
