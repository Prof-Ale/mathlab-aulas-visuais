'use strict';
/* Regressão: slides/apostilas abertos em blob:, srcdoc ou salvos em outra pasta mostravam a fórmula duplicada
   ("0" virava "00", "b ≠ 0" virava "b ≠ 0b ̸= 0") porque o CSS do KaTeX vinha por href relativo. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), base = 'https://prof-ale.github.io/mathlab-aulas-visuais/';
function navegador() {
  const sb = { console, URL, Uint8Array, String, Math, JSON, Promise, Date, RegExp, Array, Object, Number, Error, Set, Map, setTimeout, clearTimeout,
    document: { baseURI: base, getElementById: () => null },
    fetch: async (u) => { const f = path.join(root, u.replace(base, '')); if (!fs.existsSync(f)) return { ok: false }; const b = fs.readFileSync(f); return { ok: true, text: async () => b.toString('utf8'), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; },
    btoa: (s) => Buffer.from(s, 'binary').toString('base64') };
  sb.self = sb; sb.window = sb; vm.createContext(sb);
  ['assets/vendor/katex/katex.min.js', 'js/racional.js', 'js/auditar-v2.js', 'js/catalogo-mathlab.js', 'js/core.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sb, { filename: f }));
  return sb.MathLabCore;
}
const mat = { title: 'T', blocks: [{ id: 'a', type: 'conceito', title: 'Cond', content: 'O denominador $b \\neq 0$ e $\\frac{5}{0}$ não é fração.' }] };
test('sem preparo, o link do CSS do KaTeX é absoluto (nunca relativo)', () => {
  const C = navegador();
  const html = C.toSlides(mat);
  assert.ok(/href="https:\/\/prof-ale\.github\.io\/mathlab-aulas-visuais\/assets\/vendor\/katex\/katex\.min\.css"/.test(html));
  assert.ok(!/href="assets\/vendor\/katex/.test(html));
});
test('depois de prepararKatexCss, o CSS e as fontes ficam embutidos no HTML', async () => {
  const C = navegador();
  assert.strictEqual(await C.prepararKatexCss(), true);
  const html = C.toSlides(mat);
  assert.ok(/<style>@font-face/.test(html));
  assert.ok(!/katex\.min\.css/.test(html));
  assert.ok((html.match(/data:font\/woff2/g) || []).length >= 10);
});
test('apostila e documento também embutem o CSS', async () => {
  const C = navegador(); await C.prepararKatexCss();
  assert.ok(/<style>@font-face/.test(C.toHTML(mat)));
  assert.ok(/<style>@font-face/.test(C.toApostila(mat, { perfil: 'estudante' })));
});
