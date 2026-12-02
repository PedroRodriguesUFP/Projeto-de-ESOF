import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { criarObraRepo } from './helpers.js';

// US-03: ficha completa de O Desterrado (autor, ano, material, texto, fotografia e localização)
test('US-03: a ficha de O Desterrado tem autor, ano, material, texto, foto local e sala', async () => {
  const ficha = await criarObraRepo().obterFicha('O01');

  assert.equal(ficha.titulo, 'O Desterrado');
  assert.equal(ficha.autor, 'António Soares dos Reis');
  assert.equal(ficha.ano, '1872');
  assert.match(ficha.tecnica, /Mármore/);
  assert.ok(ficha.descricao.length > 50);
  assert.ok(existsSync(new URL(`../${ficha.imagem}`, import.meta.url)), 'a fotografia tem de estar no repositório (offline)');
  assert.match(ficha.sala, /Soares dos Reis/);
  assert.equal(ficha.disponivel, true);
});

test('US-03: a ficha indica quando a obra está numa sala fechada', async () => {
  const ficha = await criarObraRepo().obterFicha('O10');
  assert.equal(ficha.disponivel, false);
});

test('US-03: obra inexistente não tem ficha', async () => {
  assert.equal(await criarObraRepo().obterFicha('O99'), null);
});
