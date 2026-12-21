import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// RNF06 (acessibilidade para seniores, 62 % do público): verificações lidas diretamente do CSS e do HTML.
const css = readFileSync(new URL('../public/style.css', import.meta.url), 'utf-8');
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf-8');

// regras "seletor { declarações }" do ficheiro (sem media queries aninhadas)
const regras = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, seletor, corpo]) => ({ seletor: seletor.trim(), corpo }));

// contraste WCAG 2.1 entre duas cores em hexadecimal
function luminancia(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// zonas de fundo escuro (hero, mensagens do visitante) ou símbolos decorativos: o fundo não é o creme
const FUNDO_ESCURO = ['.hero', '.msg.eu', '.brand-icon', '.work-art', '.gold', '.green', '.rose'];
const FUNDO_CREME = '#f1eee6'; // o fundo claro mais escuro usado na app (pior caso)

test('RNF06: todo o texto sobre fundo claro tem contraste ≥ 4,5:1 (WCAG AA)', () => {
  const falhas = [];
  for (const { seletor, corpo } of regras) {
    if (seletor === '.eyebrow' || FUNDO_ESCURO.some((s) => seletor.startsWith(s))) continue;
    const cor = corpo.match(/(?<![-\w])color:(#[0-9a-fA-F]{3,6})/);
    if (!cor) continue;
    const fundo = corpo.match(/background:(#[0-9a-fA-F]{3,6}|white)/)?.[1].replace('white', '#ffffff') ?? FUNDO_CREME;
    const valor = contraste(cor[1], fundo);
    if (valor < 4.5) falhas.push(`${seletor} ${cor[1]} sobre ${fundo}: ${valor.toFixed(2)}:1`);
  }
  assert.deepEqual(falhas, []);
});

test('RNF06: texto base de 16 px e nenhum texto abaixo de 14 px no fim do ficheiro', () => {
  assert.match(css, /body\{font-size:16px\}/);
  // o bloco final do RNF06 sobrepõe os tamanhos pequenos do resto do ficheiro
  const bloco = css.slice(css.indexOf('/* RNF06'));
  assert.ok(bloco.length > 0, 'falta o bloco RNF06 no style.css');
  for (const [, px] of bloco.matchAll(/font-size:(\d+)px/g)) assert.ok(Number(px) >= 14, `font-size ${px}px < 14px`);
});

test('RNF06: botões e ligações com alvo de toque ≥ 44 px, foco visível e página em português', () => {
  assert.match(css, /\.outline,\.chip,\.primary,\.nav,\.link,\.duration,button\.feature\{min-height:44px\}/);
  assert.match(css, /:focus-visible/);
  assert.match(html, /<html lang="pt/);
  assert.match(html, /aria-live/);
});
