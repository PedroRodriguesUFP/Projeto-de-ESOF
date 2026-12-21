# Interface web MNSR Digital

## Executar

```bash
npm install
npm start
```

Abrir <http://localhost:3000> no navegador. **Não abras `index.html` diretamente**: os módulos, o catálogo, a API e o Service Worker precisam de ser servidos por HTTP. As fotos das obras já estão em `public/img/obras/`; `npm run imagens` só é preciso se faltar alguma.

## Funcionalidades

- **Roteiros (US-01):** 30, 60 ou 90 min com o `RoteiroService`; cada paragem abre a ficha da obra. O último roteiro fica guardado no dispositivo.
- **Sem rede (US-02 / RNF01):** depois da primeira visita, o Service Worker (`public/sw.js`) guarda a app, o catálogo e as 11 fotos. Sem rede, a página abre na mesma, mostra «Modo Offline» e o último roteiro (com o tempo que demorou a carregar). A app pode ser instalada no telemóvel (manifesto `public/manifest.webmanifest`).
- **Obras e ficha (US-03):** catálogo de 11 obras reais do acervo, com pesquisa; "Ver ficha completa" mostra foto, autor, ano, técnica/material, sala, piso, tempo de visita e texto, com botão "Ouvir descrição" (síntese de voz do dispositivo). Sem voz em português, aparece um aviso e o resto da ficha continua disponível. Salas fechadas são excluídas do catálogo e assinaladas na ficha.
- **Caça ao tesouro (US-04 / US-05):** códigos fictícios `QR-001`, `QR-002`, `QR-003`. O progresso fica guardado no dispositivo (sobrevive a recarregar) e é enviado ao servidor (`POST /api/v1/progresso`) quando há rede.
- **Assistente IA (US-06):** chat que responde só com base nas fichas do acervo. Sem `ANTHROPIC_API_KEY` no `.env` funciona em modo catálogo; com chave usa o Claude. Ver [`assistente-ia.md`](assistente-ia.md).

## Experimentar o modo offline

1. Abrir <http://localhost:3000> com rede e gerar um roteiro.
2. Chrome → DevTools (F12) → separador *Network* → *Offline* (ou parar o `npm start`).
3. Recarregar a página: aparece «Modo Offline» e o último roteiro; a caça ao tesouro continua a funcionar.
4. Voltar a *Online*: o progresso pendente é sincronizado automaticamente.

## Limitações

- Não existe leitura por câmara; os códigos QR são escritos à mão.
- As obras são reais, mas as salas, os tempos de visita, as pistas e a recompensa são ilustrativos; a recompensa não é válida no museu.
- O primeiro acesso precisa de rede. Em produção, o Service Worker só funciona em HTTPS.
- O progresso recebido pelo servidor fica em memória (perde-se ao reiniciar o servidor); no telemóvel fica guardado.
- O assistente precisa de rede (não funciona offline); as fichas das obras continuam disponíveis.
- As imagens vêm do Wikimedia Commons (obras em domínio público); os créditos ficam em `public/img/obras/CREDITOS.md`. Se uma imagem faltar, aparece uma imagem genérica.
- O CSS usa fontes Google Fonts online; sem rede usa as fontes do sistema.

## Comandos de verificação

```bash
npm run lint
npm test
npm run test:ci
```

O `scripts/static-analysis.js` verifica `src/`, `tests/`, `scripts/`, `public/` e `server.js` (sintaxe, segredos, regras de camadas e a regra do ADR-0003).
