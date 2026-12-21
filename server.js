// Arranque da aplicação: npm start → http://localhost:3000
// Liga as peças (catálogo, assistente, registo) e põe o servidor a ouvir.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ObraRepositoryMemoria } from './src/dados/ObraRepositoryMemoria.js';
import { ProgressoRepositoryMemoria } from './src/dados/ProgressoRepositoryMemoria.js';
import { ProgressoServidorService } from './src/servico/ProgressoServidorService.js';
import { AssistenteService } from './src/servico/AssistenteService.js';
import { AnthropicGateway, MODELO_PADRAO } from './src/infra/AnthropicGateway.js';
import { RegistoPerguntasFicheiro } from './src/infra/RegistoPerguntasIA.js';
import { Logger, NivelLog } from './src/infra/Logger.js';
import { criarServidor } from './src/apresentacao/servidor.js';

const raiz = fileURLToPath(new URL('.', import.meta.url));

// RNF05: a chave da IA vem do ficheiro .env (fora do Git); sem .env a app funciona sem IA
try {
  process.loadEnvFile(join(raiz, '.env'));
} catch {
  // não há .env: segue em modo catálogo
}

const logger = new Logger({ componente: 'Servidor', nivelMinimo: NivelLog.INFO, sink: console.log });
const catalogo = JSON.parse(readFileSync(join(raiz, 'data', 'catalogo-exemplo.json'), 'utf-8'));
const obraRepository = new ObraRepositoryMemoria(catalogo);

let gateway = null;
if (process.env.ANTHROPIC_API_KEY) {
  try {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    // lê ANTHROPIC_API_KEY do ambiente; 30 s no máximo para o visitante não ficar à espera
    const cliente = new Anthropic({ timeout: 30_000, maxRetries: 1 });
    gateway = new AnthropicGateway({ cliente, modelo: process.env.IA_MODELO || MODELO_PADRAO });
  } catch (erro) {
    console.warn(`Não foi possível carregar o SDK da Anthropic (corre "npm install"): ${erro.message}`);
  }
}

const registo = new RegistoPerguntasFicheiro(process.env.IA_REGISTO || join(raiz, 'logs', 'assistente-ia.log'));
const assistente = new AssistenteService({ obraRepository, gateway, registo, logger });
// progresso sincronizado pelos telemóveis (em memória: perde-se ao reiniciar o servidor)
const progresso = new ProgressoServidorService({ progressoRepository: new ProgressoRepositoryMemoria(), obraRepository, logger });
const port = Number(process.env.PORT || 3000);
const limitePorMinuto = Number(process.env.IA_LIMITE_POR_MINUTO || 10);

criarServidor({ raiz, assistente, progresso, logger, limitePorMinuto }).listen(port, () => {
  console.log(`MNSR Digital: http://localhost:${port}`);
  console.log(gateway
    ? `Assistente: IA ativa (${gateway.modelo}). Perguntas registadas em ${registo.caminho}`
    : `Assistente: modo catálogo (sem IA — falta ANTHROPIC_API_KEY no .env). Perguntas registadas em ${registo.caminho}`);
});
