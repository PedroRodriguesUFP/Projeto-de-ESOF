import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, resolve, relative } from 'node:path';
import { carregarCatalogo } from './helpers.js';

// US-02 / ADR-0001: confirma que o Service Worker guarda tudo o que a app precisa para abrir sem rede
const raiz = fileURLToPath(new URL('..', import.meta.url));
const sw = readFileSync(join(raiz, 'public', 'sw.js'), 'utf-8');
const essenciais = [...sw.match(/const ESSENCIAIS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

// segue os "import ... from './x.js'" a partir de public/app.js
function modulosImportados(ficheiro, vistos = new Set()) {
  for (const [, caminho] of readFileSync(ficheiro, 'utf-8').matchAll(/from\s+'(\.{1,2}\/[^']+)'/g)) {
    const absoluto = resolve(dirname(ficheiro), caminho);
    if (!vistos.has(absoluto)) {
      vistos.add(absoluto);
      modulosImportados(absoluto, vistos);
    }
  }
  return vistos;
}

test('PWA: todos os ficheiros da lista do Service Worker existem', () => {
  for (const url of essenciais) {
    const ficheiro = url === '/' ? 'public/index.html' : url.slice(1);
    assert.ok(existsSync(join(raiz, ficheiro)), `${url} não existe`);
  }
});

test('PWA: todos os módulos usados pela app estão guardados para funcionar offline', () => {
  for (const modulo of modulosImportados(join(raiz, 'public', 'app.js'))) {
    const url = '/' + relative(raiz, modulo).replace(/\\/g, '/');
    assert.ok(essenciais.includes(url), `${url} falta em ESSENCIAIS (public/sw.js)`);
  }
});

test('PWA: catálogo e fotos de todas as obras estão guardados (piso -1 sem rede)', () => {
  assert.ok(essenciais.includes('/data/catalogo-exemplo.json'));
  for (const obra of carregarCatalogo().obras) {
    assert.ok(essenciais.includes(`/${obra.imagem}`), `foto de ${obra.id} não está em cache`);
  }
});

test('PWA: manifesto válido e ligado à página', () => {
  const manifesto = JSON.parse(readFileSync(join(raiz, 'public', 'manifest.webmanifest'), 'utf-8'));
  assert.equal(manifesto.start_url, '/');
  assert.equal(manifesto.display, 'standalone');
  for (const icone of manifesto.icons) assert.ok(existsSync(join(raiz, icone.src.slice(1))));
  const html = readFileSync(join(raiz, 'public', 'index.html'), 'utf-8');
  assert.match(html, /rel="manifest" href="\/public\/manifest\.webmanifest"/);
  assert.match(html, /id="estadoRede"[^>]*>● Modo Offline/);
});

test('PWA: a API nunca é servida da cache (respostas sempre atuais)', () => {
  assert.match(sw, /pathname\.startsWith\('\/api\/'\)\) return;/);
});
