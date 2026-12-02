'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');
const K = require('../js/catalogo-mathlab.js');

const pedido = (o) => C.buildRequestText(Object.assign({ discipline: 'Matemática', topic: 'Função afim', level: '1ª série do Ensino Médio' }, o));

test('o catálogo cobre do 6º ano à 3ª série, com ids únicos', () => {
  assert.ok(K.MODULOS.length >= 90);
  assert.equal(new Set(K.MODULOS.map((m) => m.id)).size, K.MODULOS.length);
  const anos = new Set(K.MODULOS.map((m) => m.ano));
  [6, 7, 8, 9, 10, 11, 12].forEach((a) => assert.ok(anos.has(a), 'falta o ano ' + a));
  K.MODULOS.forEach((m) => { assert.match(m.id, /^[a-z0-9_]+$/); assert.ok(m.nome); });
});

test('link, rótulo de série e etapa', () => {
  assert.equal(K.link('funcafim'), 'https://prof-ale.github.io/MathLab/#funcafim');
  assert.equal(K.link('nao_existe'), '');
  assert.equal(K.serieRotulo(6), '6º ano');
  assert.equal(K.serieRotulo(10), '1ª série do Ensino Médio');
  assert.equal(K.etapaDe(9), 'ef_finais');
  assert.equal(K.etapaDe(10), 'em');
  assert.ok(K.porEtapa('em').every((m) => m.ano >= 10));
  assert.ok(K.buscar('afim', { etapa: 'em' }).some((m) => m.id === 'funcafim'));
});

test('o texto do bloco traz módulo, link e meta, sem travessão longo', () => {
  const t = K.textoFixacao(['funcafim', 'inexistente'], { meta: 8 });
  assert.match(t, /\[Abrir no MathLab\]\(https:\/\/prof-ale\.github\.io\/MathLab\/#funcafim\)/);
  assert.match(t, /acertar 8 questões/);
  assert.ok(!/inexistente/.test(t));
  assert.ok(!/[—–]/.test(t));
  assert.equal(K.textoFixacao(['inexistente']), '');
});

test('citados separa ids válidos de inventados', () => {
  const c = K.citados('veja prof-ale.github.io/MathLab/#funcafim e prof-ale.github.io/MathLab/#zzz');
  assert.deepEqual(c.validos, ['funcafim']);
  assert.deepEqual(c.invalidos, ['zzz']);
});

test('o pedido à IA lista só módulos da série quando há série', () => {
  const t = pedido({});
  assert.match(t, /Para fixar no MathLab/);
  assert.match(t, /funcafim: Função afim/);
  assert.ok(!/ciclotrig:/.test(t), 'não deve listar a 3ª série');
  const f = pedido({ discipline: 'Matemática', topic: 'Frações', level: '6º ano' });
  assert.match(f, /fra: Frações/);
  assert.ok(!/funcafim:/.test(f));
});

test('sem matemática, sem etapa coberta ou com opt-out, o pedido não cita módulos', () => {
  assert.ok(!/Para fixar no MathLab/.test(pedido({ discipline: 'História' })));
  assert.ok(!/Para fixar no MathLab/.test(pedido({ level: 'Ensino Superior' })));
  assert.ok(!/Para fixar no MathLab/.test(pedido({ fixacaoMathLab: false })));
});

test('a auditoria avisa de módulo inexistente e aceita módulo real', () => {
  const base = C.clone(C.demo());
  const comBloco = (conteudo) => {
    const m = C.clone(base);
    m.blocks.push({ id: 'b_fix', type: 'atividade', title: 'Para fixar no MathLab', content: conteudo, svg: '' });
    return C.audit(m).categories || C.audit(m).cats || [];
  };
  const achados = (cats) => [].concat(...cats.map((c) => c.findings.map((f) => f.msg)));
  assert.ok(achados(comBloco('[Abrir](https://prof-ale.github.io/MathLab/#zzz)')).some((x) => /não existe: zzz/.test(x)));
  assert.ok(!achados(comBloco(K.textoFixacao(['funcafim']))).some((x) => /não existe/.test(x)));
});

test('o catálogo gerado pelo site é o mesmo que o motor usa', () => {
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8')).modulos;
  assert.ok(m.indexOf('js/catalogo-mathlab.js') >= 0 && m.indexOf('js/catalogo-mathlab.js') < m.indexOf('js/core.js'));
  assert.equal(C.CATALOGO_MATHLAB.MODULOS.length, K.MODULOS.length);
});
