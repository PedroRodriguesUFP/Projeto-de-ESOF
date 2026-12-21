import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ProgressoServidorService } from '../src/servico/ProgressoServidorService.js';
import { ProgressoRepositoryMemoria } from '../src/dados/ProgressoRepositoryMemoria.js';
import { DadosInvalidosError } from '../src/dominio/erros.js';
import { Logger, NivelLog } from '../src/infra/Logger.js';
import { criarObraRepo } from './helpers.js';

const logger = new Logger({ nivelMinimo: NivelLog.SILENT });
const criar = () => new ProgressoServidorService({ progressoRepository: new ProgressoRepositoryMemoria(), logger });
const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

test('US-04 (servidor): recebe o progresso e marca-o como sincronizado', async () => {
  const p = await criar().receber({ idAnonimo: ID, pistas: ['QR-001'], totalPistas: 3 });
  assert.equal(p.pistasConcluidas, 1);
  assert.equal(p.sincronizado, true);
});

test('ADR-0001 (conflitos): envios de dois dispositivos juntam as pistas, nunca se perde progresso', async () => {
  const servico = criar();
  await servico.receber({ idAnonimo: ID, pistas: ['QR-001', 'QR-002'], totalPistas: 3 });
  const p = await servico.receber({ idAnonimo: ID, pistas: ['QR-003'], totalPistas: 3 });
  assert.deepEqual([...p.pistas].sort(), ['QR-001', 'QR-002', 'QR-003']);
  assert.equal(p.estaCompleto(), true);
});

test('RNF03 (servidor): recusa dados fora do formato esperado', async () => {
  const servico = criar();
  await assert.rejects(() => servico.receber({ idAnonimo: 'x', pistas: [], totalPistas: 3 }), DadosInvalidosError);
  await assert.rejects(() => servico.receber({ idAnonimo: ID, pistas: ['<script>'], totalPistas: 3 }), DadosInvalidosError);
  await assert.rejects(() => servico.receber({ idAnonimo: ID, pistas: 'QR-001', totalPistas: 3 }), DadosInvalidosError);
  await assert.rejects(() => servico.receber({ idAnonimo: ID, pistas: [], totalPistas: -1 }), DadosInvalidosError);
  await assert.rejects(() => servico.receber(null), DadosInvalidosError);
});

test('US-04 (servidor): com o catálogo, recusa pistas inventadas e usa o total do servidor', async () => {
  const servico = new ProgressoServidorService({
    progressoRepository: new ProgressoRepositoryMemoria(),
    obraRepository: criarObraRepo(),
    logger,
  });
  await assert.rejects(() => servico.receber({ idAnonimo: ID, pistas: ['QR-999'], totalPistas: 3 }), DadosInvalidosError);
  // o telemóvel diz que há 50 pistas, mas o catálogo só tem 3
  const p = await servico.receber({ idAnonimo: ID, pistas: ['QR-001'], totalPistas: 50 });
  assert.equal(p.totalPistas, 3);
});
