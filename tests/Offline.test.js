import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoteiroService } from '../src/servico/RoteiroService.js';
import { CacaTesouroService } from '../src/servico/CacaTesouroService.js';
import { SincronizacaoService } from '../src/servico/SincronizacaoService.js';
import { RoteiroRepositoryLocal } from '../src/dados/RoteiroRepositoryLocal.js';
import { ProgressoRepositoryLocal } from '../src/dados/ProgressoRepositoryLocal.js';
import { ArmazenamentoMemoria } from '../src/dados/ArmazenamentoMemoria.js';
import { ProgressoCaca } from '../src/dominio/ProgressoCaca.js';
import { criarObraRepo } from './helpers.js';

// US-02 / RNF01: o armazenamento do dispositivo (localStorage) é simulado por ArmazenamentoMemoria.
// Um "dispositivo" novo = um novo RoteiroRepositoryLocal sobre o MESMO armazenamento (como ao recarregar a página).

test('US-02: o roteiro gerado fica guardado e volta a ser lido igual, sem catálogo nem rede', async () => {
  const armazenamento = new ArmazenamentoMemoria();
  const roteiro = await new RoteiroService(criarObraRepo()).gerarRoteiro(30);
  await new RoteiroRepositoryLocal(armazenamento).guardar(roteiro, new Date('2026-12-02T10:00:00Z'));

  const lido = await new RoteiroRepositoryLocal(armazenamento).obterUltimo(); // "recarregar a página"
  assert.equal(lido.guardadoEm, '2026-12-02T10:00:00.000Z');
  assert.equal(lido.roteiro.minutosDisponiveis, 30);
  assert.deepEqual(lido.roteiro.paragens.map((p) => p.obra.id), roteiro.paragens.map((p) => p.obra.id));
  assert.equal(lido.roteiro.duracaoTotal(), roteiro.duracaoTotal());
});

test('US-02 / RNF01: ler o roteiro guardado demora menos de 1 segundo', async () => {
  const armazenamento = new ArmazenamentoMemoria();
  const repo = new RoteiroRepositoryLocal(armazenamento);
  await repo.guardar(await new RoteiroService(criarObraRepo()).gerarRoteiro(90));

  const inicio = performance.now();
  const lido = await repo.obterUltimo();
  const duracaoMs = performance.now() - inicio;
  assert.ok(lido);
  assert.ok(duracaoMs < 1000, `demorou ${duracaoMs} ms`);
});

test('US-02: sem roteiro guardado (ou com dados estragados) devolve null para a app explicar', async () => {
  const armazenamento = new ArmazenamentoMemoria();
  const repo = new RoteiroRepositoryLocal(armazenamento);
  assert.equal(await repo.obterUltimo(), null);

  armazenamento.setItem('mnsr.ultimoRoteiro', '{isto não é json');
  assert.equal(await repo.obterUltimo(), null);
});

test('US-04 / RNF01: o progresso da caça sobrevive a recarregar a página', async () => {
  const armazenamento = new ArmazenamentoMemoria();
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const caca = new CacaTesouroService({ obraRepository: criarObraRepo(), progressoRepository: new ProgressoRepositoryLocal(armazenamento) });
  await caca.lerQR(id, 'QR-001');
  await caca.lerQR(id, 'QR-002');

  const depois = await new ProgressoRepositoryLocal(armazenamento).obter(id);
  assert.equal(depois.pistasConcluidas, 2);
  assert.equal(depois.sincronizado, false);
});

test('US-02 / US-04: progresso local pendente é sincronizado quando a rede regressa', async () => {
  const armazenamento = new ArmazenamentoMemoria();
  const progressoRepository = new ProgressoRepositoryLocal(armazenamento);
  const caca = new CacaTesouroService({ obraRepository: criarObraRepo(), progressoRepository });
  await caca.lerQR('aaaaaaaa-1111', 'QR-001');

  let rede = false;
  const enviados = [];
  const sync = new SincronizacaoService({
    progressoRepository,
    remoto: { async enviarProgresso(d) { if (!rede) throw new Error('Sem rede'); enviados.push(d); } },
  });
  assert.deepEqual(await sync.sincronizar(), { enviados: 0, falhados: 1 });
  rede = true;
  assert.deepEqual(await sync.sincronizar(), { enviados: 1, falhados: 0 });
  assert.deepEqual(enviados[0].pistas, ['QR-001']);
  assert.equal((await progressoRepository.listarPorSincronizar()).length, 0);
});

test('US-04: reiniciar o desafio apaga o progresso guardado', async () => {
  const armazenamento = new ArmazenamentoMemoria();
  const repo = new ProgressoRepositoryLocal(armazenamento);
  const caca = new CacaTesouroService({ obraRepository: criarObraRepo(), progressoRepository: repo });
  await caca.lerQR('bbbbbbbb-2222', 'QR-001');
  await repo.apagar('bbbbbbbb-2222');
  assert.equal(await repo.obter('bbbbbbbb-2222'), null);
});

test('RNF01: uma entrada estragada no localStorage não impede a sincronização das outras', async () => {
  const armazenamento = new ArmazenamentoMemoria();
  armazenamento.setItem('mnsr.progresso.estragado', '{isto não é json');
  const repo = new ProgressoRepositoryLocal(armazenamento);
  await repo.guardar(new ProgressoCaca({ idAnonimo: 'visitante-ok', totalPistas: 3, pistas: ['QR-001'], sincronizado: false }));
  const pendentes = await repo.listarPorSincronizar();
  assert.deepEqual(pendentes.map((p) => p.idAnonimo), ['visitante-ok']);
});
