'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../js/illustrated-engine.js');
const C = require('../js/core.js');

test('identifica fração explícita e produz SVG acessível', () => {
  const spec = I.infer({ title: 'Frações', content: 'A turma representa 3/4 do inteiro.' });
  assert.equal(spec.kind, 'fraction');
  const svg = I.render(spec);
  assert.match(svg, /<title/);
  assert.match(svg, /<desc/);
  assert.match(svg, /3\/4/);
  assert.match(svg, /role="img"/);
});

test('representa números inteiros em reta numérica', () => {
  const spec = I.infer({ title: 'Números inteiros', content: 'Localize -3, -2, -1, 0, 1, 2 e 3 na reta numérica.' });
  assert.equal(spec.kind, 'number-line');
  assert.match(I.render(spec), /negativos/i);
  assert.match(I.render(spec), /positivos/i);
});

test('reconhece proporção e figuras geométricas nomeadas', () => {
  assert.equal(I.infer({ title: 'Proporção', content: 'Razão entre 2 e 3.' }).kind, 'proportion');
  assert.match(I.illustrateBlock({ title: 'Triângulo', content: 'Classificação de triângulos.' }), /polygon/);
  assert.match(I.illustrateBlock({ title: 'Quadrado', content: 'Lados iguais.' }), /<rect/);
});

test('não inventa figura quando a evidência textual é insuficiente', () => {
  const spec = I.infer({ title: 'Pensamento crítico', content: 'Analise a situação e argumente.' });
  assert.equal(spec.kind, 'none');
  assert.equal(I.render(spec), '');
});

test('limita frações a representações inteiras e válidas', () => {
  assert.equal(I.render({ kind: 'fraction', values: [5, 4] }), '');
  assert.equal(I.render({ kind: 'fraction', values: [1, 0] }), '');
  assert.equal(I.render({ kind: 'fraction', values: [1, 13] }), '');
});

test('não escolhe numerador, denominador ou valores de razão ausentes no material', () => {
  assert.equal(I.illustrateBlock({ title: 'Frações', content: 'Estude numerador e denominador.' }), '');
  assert.equal(I.illustrateBlock({ title: 'Proporção', content: 'Razões entre grandezas.' }), '');
});

test('renderizador editorial integra SVG automático apenas no estilo Caderno', () => {
  const d = C.demo();
  d.poster = Object.assign({}, d.poster, { interiorStyle: 'caderno' });
  d.blocks = [{ type: 'exemplo', title: 'Frações', content: 'A turma representa 3/4 do inteiro.' }];
  const html = C.toApostila(d, { perfil: 'estudante' });
  assert.match(html, /data-generated-by="mathlab-illustrated-engine"/);
  assert.match(html, /Representação de 3\/4/);
  d.poster.interiorStyle = 'editorial';
  const editorial = C.toApostila(d, { perfil: 'estudante' });
  assert.doesNotMatch(editorial, /data-generated-by="mathlab-illustrated-engine"/);
});

test('reta numérica limita a escala para entradas fora do intervalo suportado', () => {
  const svg = I.render({ kind: 'number-line', values: [-1000000, 0, 1000000] });
  assert.ok(svg.length < 10000);
  assert.match(svg, /-3/);
  assert.match(svg, /3/);
});
