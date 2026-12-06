'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const C = require('../js/core.js'); const R = require('../js/video-render.js');
const v2 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'schema', 'exemplos', 'exemplo-video-v2.json'), 'utf8'));
const mock = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 20 }) : () => {}), set: (t, k, val) => { t[k] = val; return true; } });
test('legendas trocam o falado pelo texto de tela', () => {
  assert.strictEqual(R.aplicarLegendas('Fica com um terço da pizza.', { 'um terço': '1/3' }), 'Fica com 1/3 da pizza.');
  assert.strictEqual(R.aplicarLegendas('um terços', { 'um terço': '1/3' }), 'um terços');
});
test('plano do roteiro: frases em sequência, rótulos e CTA no fim', () => {
  const p = R.planoDoRoteiro(v2, {});
  assert.ok(p.ok); assert.strictEqual(p.cenas.length, v2.frases.length);
  for (let i = 1; i < p.cenas.length; i++) assert.ok(Math.abs(p.cenas[i].ini - p.cenas[i - 1].fim) < 1e-9);
  assert.ok(p.cenas[4].rotulo && p.cenas[4].rotulo.texto === '1/3');
  assert.ok(p.cenas[8].rotulo && p.cenas[8].rotulo.texto === 'sobra 30°');
  assert.ok(p.cta && p.cta.fim === p.duracao && p.cta.fim - p.cta.ini === 3);
  assert.ok(p.cenas[4].palavras.some((w) => w.t === '1/3.' || w.t === '1/3'));
});
test('com áudio, a narração se ajusta à duração do áudio', () => {
  const p = R.planoDoRoteiro(v2, { duracaoAudio: 40 });
  assert.ok(Math.abs(p.cenas[p.cenas.length - 1].fim - 40) < 1e-6);
});
test('plano dos slides: LaTeX vira texto legível e nunca duplica', () => {
  const m = { title: 'Cond', blocks: [{ id: 'a', type: 'conceito', title: 'Por que b ≠ 0?', content: 'O denominador $b \\neq 0$ e $\\frac{5}{0}$ não é fração.' }] };
  const p = R.planoDosSlides(m, { core: C });
  assert.ok(p.ok); const t = p.cenas.map((c) => c.texto).join(' ');
  assert.ok(/5\/0/.test(t)); assert.ok(!/\$|\\frac|\\neq/.test(t)); assert.ok(!/00/.test(t));
});
test('desenharQuadro roda em todos os tempos sem lançar erro', () => {
  const p = R.planoDoRoteiro(v2, {}); const ctx = mock();
  for (let t = 0; t <= p.duracao; t += 1.7) R.desenharQuadro(ctx, p, t, {});
  const s = R.planoDosSlides({ title: 'X', blocks: [{ id: 'a', type: 'conceito', title: 'A', content: 'Texto.' }] }, { core: C });
  R.desenharQuadro(ctx, s, 1, {});
});
