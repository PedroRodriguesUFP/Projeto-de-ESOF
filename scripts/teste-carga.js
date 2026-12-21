// RNF02: 300 utilizadores em simultâneo sem erros HTTP 5xx.
// Uso: npm run carga                 → arranca um servidor local (modo catálogo, sem custos de IA) e testa-o
//      npm run carga -- 500          → outro número de utilizadores
//      CARGA_URL=https://... npm run carga → testa um servidor já publicado (cuidado: perguntas contam para o limite)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { criarServidor } from '../src/apresentacao/servidor.js';
import { AssistenteService } from '../src/servico/AssistenteService.js';
import { ProgressoServidorService } from '../src/servico/ProgressoServidorService.js';
import { ObraRepositoryMemoria } from '../src/dados/ObraRepositoryMemoria.js';
import { ProgressoRepositoryMemoria } from '../src/dados/ProgressoRepositoryMemoria.js';
import { Logger, NivelLog } from '../src/infra/Logger.js';

const raiz = fileURLToPath(new URL('..', import.meta.url));

/** O que cada visitante simulado faz: abre a app, carrega o catálogo, sincroniza o progresso e pergunta. */
function acoesDoVisitante(base, n) {
  const json = { 'content-type': 'application/json' };
  return [
    () => fetch(`${base}/`),
    () => fetch(`${base}/data/catalogo-exemplo.json`),
    () => fetch(`${base}/api/v1/progresso`, { method: 'POST', headers: json, body: JSON.stringify({ idAnonimo: `carga-${String(n).padStart(6, '0')}`, pistas: ['QR-001'], totalPistas: 3 }) }),
    () => fetch(`${base}/api/v1/assistente`, { method: 'POST', headers: json, body: JSON.stringify({ pergunta: 'Quem esculpiu O Desterrado?' }) }),
  ];
}

function percentil(valores, p) {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.min(ordenados.length - 1, Math.floor((p / 100) * ordenados.length))] ?? 0;
}

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Põe `utilizadores` visitantes ativos ao mesmo tempo. Chegam ao longo de `chegadaMs` (como numa visita real,
 * e porque o Windows só aceita ~200 ligações novas pendentes de uma vez) e cada um repete as ações `rondas` vezes.
 * Devolve contagens por código HTTP, tempos (ms) e o pico de pedidos em curso ao mesmo tempo.
 */
export async function executarCarga({ base, utilizadores = 300, rondas = 3, chegadaMs = 1000 }) {
  const tempos = [];
  const porEstado = {};
  let falhasDeRede = 0;
  let emCurso = 0;
  let picoEmSimultaneo = 0;
  const inicio = performance.now();

  await Promise.all(
    Array.from({ length: utilizadores }, async (_, n) => {
      await esperar((n * chegadaMs) / utilizadores);
      for (let ronda = 0; ronda < rondas; ronda++) {
        for (const acao of acoesDoVisitante(base, n)) {
          const t0 = performance.now();
          picoEmSimultaneo = Math.max(picoEmSimultaneo, ++emCurso);
          try {
            const res = await acao();
            await res.arrayBuffer(); // lê a resposta toda
            porEstado[res.status] = (porEstado[res.status] ?? 0) + 1;
          } catch {
            falhasDeRede++;
          } finally {
            emCurso--;
          }
          tempos.push(performance.now() - t0);
        }
      }
    }),
  );

  const erros5xx = Object.entries(porEstado).filter(([s]) => s >= 500).reduce((soma, [, n]) => soma + n, 0);
  return {
    utilizadores,
    picoEmSimultaneo,
    pedidos: tempos.length,
    porEstado,
    erros5xx,
    falhasDeRede,
    duracaoTotalMs: Math.round(performance.now() - inicio),
    p50Ms: Math.round(percentil(tempos, 50)),
    p95Ms: Math.round(percentil(tempos, 95)),
    maxMs: Math.round(Math.max(...tempos)),
  };
}

/** Servidor igual ao de produção, mas em modo catálogo (sem IA) e sem limite por IP (todos os pedidos vêm do mesmo IP). */
export function criarServidorDeCarga() {
  const logger = new Logger({ nivelMinimo: NivelLog.SILENT });
  const catalogo = JSON.parse(readFileSync(join(raiz, 'data', 'catalogo-exemplo.json'), 'utf-8'));
  const obraRepository = new ObraRepositoryMemoria(catalogo);
  const assistente = new AssistenteService({ obraRepository, logger });
  const progresso = new ProgressoServidorService({ progressoRepository: new ProgressoRepositoryMemoria(), obraRepository, logger });
  return criarServidor({ raiz, assistente, progresso, logger, limitePorMinuto: Infinity });
}

// execução pela linha de comandos
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const utilizadores = Number(process.argv[2]) || 300;
  let servidor = null;
  let base = process.env.CARGA_URL;
  if (!base) {
    servidor = criarServidorDeCarga();
    await new Promise((ok) => servidor.listen(0, ok));
    base = `http://127.0.0.1:${servidor.address().port}`;
  }
  console.log(`RNF02: ${utilizadores} utilizadores em simultâneo contra ${base} (4 pedidos × 3 rondas cada)…`);
  const r = await executarCarga({ base, utilizadores });
  console.table([r]);
  console.log(r.erros5xx === 0 && r.falhasDeRede === 0
    ? '✔ RNF02 cumprido: nenhum erro 5xx nem falha de ligação.'
    : `✖ RNF02 falhou: ${r.erros5xx} erros 5xx e ${r.falhasDeRede} falhas de ligação.`);
  servidor?.close();
  process.exitCode = r.erros5xx === 0 && r.falhasDeRede === 0 ? 0 : 1;
}
