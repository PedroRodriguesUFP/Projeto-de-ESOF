import { test } from 'node:test';
import assert from 'node:assert/strict';
import { executarCarga, criarServidorDeCarga } from '../scripts/teste-carga.js';

// RNF02 (teste de sistema): 300 visitantes ativos ao mesmo tempo, 12 pedidos cada, sem erros 5xx
test('RNF02: 300 utilizadores em simultâneo sem erros HTTP 5xx', async () => {
  const servidor = criarServidorDeCarga();
  await new Promise((ok) => servidor.listen(0, ok));
  try {
    const r = await executarCarga({ base: `http://127.0.0.1:${servidor.address().port}`, utilizadores: 300 });
    assert.equal(r.pedidos, 3600); // 300 visitantes × 4 pedidos × 3 rondas
    assert.equal(r.erros5xx, 0);
    assert.equal(r.falhasDeRede, 0);
    assert.equal(r.porEstado[200], 2700); // página, catálogo e assistente
    assert.equal(r.porEstado[204], 900); // progresso sincronizado
  } finally {
    await new Promise((ok) => servidor.close(ok));
  }
});
