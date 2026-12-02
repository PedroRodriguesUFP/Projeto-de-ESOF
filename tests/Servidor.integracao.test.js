import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarServidor } from '../src/apresentacao/servidor.js';
import { AssistenteService } from '../src/servico/AssistenteService.js';
import { ProgressoServidorService } from '../src/servico/ProgressoServidorService.js';
import { ProgressoRepositoryMemoria } from '../src/dados/ProgressoRepositoryMemoria.js';
import { RegistoPerguntasFicheiro } from '../src/infra/RegistoPerguntasIA.js';
import { Logger, NivelLog } from '../src/infra/Logger.js';
import { criarObraRepo } from './helpers.js';

// Teste de integração: servidor HTTP real + AssistenteService (modo catálogo) + registo em ficheiro
const raiz = fileURLToPath(new URL('..', import.meta.url));
let servidor;
let base;
let pastaTemp;
let registo;
let progressoRepository;

before(async () => {
  pastaTemp = await mkdtemp(join(tmpdir(), 'mnsr-'));
  registo = new RegistoPerguntasFicheiro(join(pastaTemp, 'assistente-ia.log'));
  const logger = new Logger({ nivelMinimo: NivelLog.SILENT });
  const assistente = new AssistenteService({ obraRepository: criarObraRepo(), registo, logger });
  progressoRepository = new ProgressoRepositoryMemoria();
  const progresso = new ProgressoServidorService({ progressoRepository, logger });
  servidor = criarServidor({ raiz, assistente, progresso, logger, limitePorMinuto: 3 });
  await new Promise((ok) => servidor.listen(0, ok)); // porta livre escolhida pelo sistema
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
  await new Promise((ok) => servidor.close(ok));
  await rm(pastaTemp, { recursive: true, force: true });
});

const perguntar = (corpo) =>
  fetch(`${base}/api/v1/assistente`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
  });

test('API: GET /api/v1/assistente/estado indica modo sem IA', async () => {
  const res = await fetch(`${base}/api/v1/assistente/estado`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { iaAtiva: false, modelo: null });
});

test('API: POST /api/v1/assistente responde em JSON e regista a pergunta no ficheiro', async () => {
  const res = await perguntar({ pergunta: 'Quem esculpiu O Desterrado?', idAnonimo: 'abcdef12-0000' });
  assert.equal(res.status, 200);
  const dados = await res.json();
  assert.equal(dados.obrasCitadas[0].id, 'O01');
  assert.equal(dados.geradaPorIA, false);

  const entradas = await registo.ler();
  assert.equal(entradas.length, 1);
  assert.equal(entradas[0].pergunta, 'Quem esculpiu O Desterrado?');
  assert.equal(entradas[0].visitante, 'anon-abcdef12');
});

test('API: pergunta vazia → 400 e JSON inválido → 400, com mensagem de erro', async () => {
  const vazia = await perguntar({ pergunta: '' });
  assert.equal(vazia.status, 400);
  assert.match((await vazia.json()).erro, /pergunta/);

  const invalido = await perguntar('isto não é json');
  assert.equal(invalido.status, 400);
});

test('API: limite de perguntas por minuto → 429', async () => {
  // os testes anteriores já fizeram 3 perguntas (limite = 3)
  const res = await perguntar({ pergunta: 'Quem fez Cecília?' });
  assert.equal(res.status, 429);
});

test('API: POST /api/v1/progresso guarda o progresso (204) e recusa dados inválidos (400)', async () => {
  const enviar = (corpo) => fetch(`${base}/api/v1/progresso`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(corpo),
  });
  const ok = await enviar({ idAnonimo: 'f47ac10b-58cc-4372', pistas: ['QR-001'], totalPistas: 3 });
  assert.equal(ok.status, 204);
  assert.equal((await progressoRepository.obter('f47ac10b-58cc-4372')).pistasConcluidas, 1);

  const mau = await enviar({ idAnonimo: 'x', pistas: [], totalPistas: 3 });
  assert.equal(mau.status, 400);
});

test('PWA: o Service Worker é servido com permissão para controlar a app inteira', async () => {
  const res = await fetch(`${base}/public/sw.js`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('service-worker-allowed'), '/');
  const manifesto = await fetch(`${base}/public/manifest.webmanifest`);
  assert.match(manifesto.headers.get('content-type'), /manifest\+json/);
});

test('Segurança: a interface é servida, mas .env, package.json e .git não', async () => {
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal((await fetch(`${base}/public/app.js`)).status, 200);
  for (const caminho of ['/.env', '/package.json', '/.git/config', '/logs/assistente-ia.log', '/public/../.env']) {
    const res = await fetch(`${base}${caminho}`);
    assert.equal(res.status, 404, `${caminho} não pode ser público`);
  }
});
