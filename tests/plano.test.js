const test = require('node:test');
const assert = require('node:assert');
const C = require('../js/core.js');

const planoJson = (extra) => JSON.stringify(Object.assign({
  schema: 'mathlab.blueprint/1', title: 'Probabilidade', discipline: 'Matemática', level: '9º ano', topic: 'Probabilidade', duration: '4 aulas', epistemicType: 'formal',
  objectives: ['Calcular probabilidades simples'],
  units: [
    { id: 'u1', title: 'Espaço amostral', goal: 'Listar todos os resultados possíveis', blockTypes: ['conceito', 'exemplo'], mustCover: ['evento', 'resultado'] },
    { id: 'u2', title: 'Probabilidade de um evento', goal: 'Calcular P(A)', blockTypes: ['conceito', 'exercicios'], dependsOn: ['u1'] },
  ],
}, extra || {}));
const ctxValido = {
  ano: 9, bimestre: 1, versaoCurricular: '2027-v1', contextoCompleto: true,
  objetivos: [{ id: 'OBJ-091', bnccCodigos: ['EF09MA20'] }]
};
const importado = () => C.importBlueprint(planoJson()).blueprint;
const aprovado = () => C.approveBlueprint(importado(), 'Prof. Alê', '2026-11-22', ctxValido).blueprint;
const unidade = (id, extra) => JSON.stringify(Object.assign({ schema: 'mathlab.unit/1', unitId: id, blocks: [{ type: 'conceito', title: 'T', content: 'Texto da unidade.' }], forNextUnit: { terms: ['espaço amostral'], notation: ['Ω'], assumed: ['listar resultados'] } }, extra || {}));

test('o pedido de plano pede só o plano e proíbe aprovação', () => {
  const t = C.buildBlueprintRequest({ discipline: 'Matemática', level: '9º ano', topic: 'Probabilidade', duration: '4 aulas' });
  assert.match(t, /PLANO \(não o material\)/); assert.match(t, /mathlab\.blueprint\/1/); assert.match(t, /quem aprova o plano é o professor/);
});

test('importa plano válido sem aviso e sem aprovação', () => {
  const r = C.importBlueprint(planoJson()); assert.strictEqual(r.ok, true); assert.deepStrictEqual(r.warnings, []);
  assert.strictEqual(r.blueprint.units.length, 2); assert.strictEqual(r.blueprint.aprovacao.aprovado, false);
  assert.strictEqual(C.estadoBlueprint(r.blueprint).aprovado, false);
});

test('plano que chega marcado como aprovado é ignorado com aviso', () => {
  const r = C.importBlueprint(planoJson({ aprovacao: { aprovado: true, aprovadoPor: 'IA', data: '2026-11-22', hash: 'x' } }));
  assert.ok(r.warnings.some((w) => /Ignorei: só o professor aprova/.test(w))); assert.strictEqual(r.blueprint.aprovacao.aprovado, false);
});

test('schema errado ou sem unidades é recusado', () => {
  assert.strictEqual(C.importBlueprint(JSON.stringify({ schema: 'mathlab.material/2' })).ok, false);
  assert.strictEqual(C.importBlueprint(planoJson({ units: [] })).ok, false);
});

test('dependência para id inexistente é removida com aviso', () => {
  const r = C.importBlueprint(planoJson({ units: [{ id: 'u1', title: 'A', goal: 'g', dependsOn: ['zz'] }] }));
  assert.ok(r.warnings.some((w) => /não existem \(zz\)/.test(w))); assert.deepStrictEqual(r.blueprint.units[0].dependsOn, []);
});

test('ids repetidos de unidade viram únicos', () => {
  const r = C.importBlueprint(planoJson({ units: [{ id: 'u1', title: 'A', goal: 'g' }, { id: 'u1', title: 'B', goal: 'g' }] }));
  assert.strictEqual(new Set(r.blueprint.units.map((u) => u.id)).size, 2);
});

test('aprovar exige pessoa: nome vazio ou de IA é recusado', () => {
  for (const n of ['', '  ', 'IA', 'Gemini', 'claude', 'sistema']) assert.strictEqual(C.approveBlueprint(importado(), n, '2026-11-22', ctxValido).ok, false, n);
});

test('não aprova plano com unidade sem objetivo', () => {
  const bp = importado(); bp.units[0].goal = '';
  assert.strictEqual(C.approveBlueprint(bp, 'Prof. Alê', null, ctxValido).ok, false);
});

test('aprovado fica registrado com nome, data e hash', () => {
  const bp = aprovado(); const e = C.estadoBlueprint(bp, ctxValido);
  assert.strictEqual(e.aprovado, true); assert.match(e.texto, /Prof\. Alê.*22\/11\/2026/);
});

test('mudar o plano depois de aprovado deixa a aprovação desatualizada e bloqueia unidades', () => {
  const bp = aprovado(); bp.units[0].goal = 'outro objetivo';
  const e = C.estadoBlueprint(bp, ctxValido); assert.strictEqual(e.aprovado, false); assert.strictEqual(e.desatualizado, true);
  assert.strictEqual(C.buildUnitRequest(bp, ctxValido).ok, false); assert.strictEqual(C.applyUnit(bp, unidade('u1'), ctxValido).ok, false);
});

test('sem aprovação não se gera nem se aplica unidade', () => {
  const bp = importado();
  assert.strictEqual(C.buildUnitRequest(bp, ctxValido).ok, false); assert.strictEqual(C.applyUnit(bp, unidade('u1'), ctxValido).ok, false);
});

test('o pedido da unidade 1 traz só a unidade 1 e proíbe escrever as outras', () => {
  const r = C.buildUnitRequest(aprovado(), ctxValido); assert.strictEqual(r.ok, true); assert.strictEqual(r.unitId, 'u1');
  assert.match(r.texto, /unidade 1 de 2/); assert.match(r.texto, /Cobrir obrigatoriamente: evento; resultado/);
  assert.match(r.texto, /NÃO escreva as outras/); assert.doesNotMatch(r.texto, /Objetivo: Calcular P\(A\)/); assert.doesNotMatch(r.texto, /Herdado/);
});

test('aplicar a unidade 1 acumula blocos e guarda o que passa para a 2', () => {
  const r = C.applyUnit(aprovado(), unidade('u1'), ctxValido); assert.strictEqual(r.ok, true); assert.strictEqual(r.added, 1); assert.strictEqual(r.completo, false);
  assert.strictEqual(r.blueprint.material.blocks[0].id, 'u1_b1');
  const p2 = C.buildUnitRequest(r.blueprint, ctxValido); assert.strictEqual(p2.unitId, 'u2');
  assert.match(p2.texto, /Estado acumulado das unidades 1 a 1/); assert.match(p2.texto, /Termos já definidos: espaço amostral/); assert.match(p2.texto, /Notação adotada: Ω/);
});

test('unidade fora de ordem é recusada', () => {
  const r = C.applyUnit(aprovado(), unidade('u2'), ctxValido); assert.strictEqual(r.ok, false); assert.match(r.error, /próxima do plano é "u1"/);
});

test('plano completo gera material com todos os blocos e depois não aceita mais unidades', () => {
  let bp = C.applyUnit(aprovado(), unidade('u1'), ctxValido).blueprint;
  const f = C.applyUnit(bp, unidade('u2'), ctxValido); assert.strictEqual(f.completo, true);
  assert.strictEqual(f.blueprint.material.blocks.length, 2); assert.strictEqual(f.blueprint.material.title, 'Probabilidade');
  assert.strictEqual(f.blueprint.material.revisao.aprovado, false);
  assert.strictEqual(C.buildUnitRequest(f.blueprint, ctxValido).ok, false); assert.strictEqual(C.applyUnit(f.blueprint, unidade('u2'), ctxValido).ok, false);
});

test('unidade sem blocos com conteúdo ou com schema errado é recusada', () => {
  assert.strictEqual(C.applyUnit(aprovado(), unidade('u1', { blocks: [{ type: 'conceito', content: ' ' }] }), ctxValido).ok, false);
  assert.strictEqual(C.applyUnit(aprovado(), JSON.stringify({ schema: 'mathlab.repair/1' }), ctxValido).ok, false);
});

test('unidade que traz revisão, referências ou aprovação tem esses campos ignorados', () => {
  const r = C.applyUnit(aprovado(), unidade('u1', { revisao: { aprovado: true }, references: [{ title: 'X' }], aprovacao: { aprovado: true } }), ctxValido);
  assert.strictEqual(r.ok, true); ['revisao', 'references', 'aprovacao'].forEach((k) => assert.ok(r.warnings.some((w) => w.includes('"' + k + '"'))));
  assert.strictEqual(r.blueprint.material.references.length, 0);
});

test('aplicar unidade não altera o plano original (imutável)', () => {
  const bp = aprovado(); C.applyUnit(bp, unidade('u1'), ctxValido); assert.deepStrictEqual(bp.progress, {}); assert.strictEqual(bp.material, null);
});

test('a aprovação sobrevive ao progresso: gerar unidades não desatualiza o plano', () => {
  const r = C.applyUnit(aprovado(), unidade('u1'), ctxValido); assert.strictEqual(C.estadoBlueprint(r.blueprint, ctxValido).aprovado, true);
});

/* ---------- estado acumulado entre unidades ---------- */
const plano3 = () => {
  const bp = aprovado(); bp.units.push({ id: 'u3', title: 'Terceira', goal: 'g3', mustCover: [], blockTypes: [] });
  const ap = C.approveBlueprint(bp, 'Alê', null, ctxValido); return ap.ok ? ap.blueprint : bp;
};
test('estado acumulado reúne as unidades anteriores, sem repetição e na ordem', () => {
  let bp = plano3();
  bp = C.applyUnit(bp, unidade('u1', { forNextUnit: { terms: ['espaço amostral', 'evento'], notation: ['Ω'], assumed: ['listar resultados'] } }), ctxValido).blueprint;
  bp = C.applyUnit(bp, unidade('u2', { forNextUnit: { terms: ['Espaço Amostral', 'probabilidade'], notation: ['P(A)'], assumed: [] } }), ctxValido).blueprint;
  const ac = C.estadoAcumulado(bp, 2);
  assert.deepStrictEqual(ac.terms, ['evento', 'Espaço Amostral', 'probabilidade']); assert.deepStrictEqual(ac.notation, ['Ω', 'P(A)']); assert.deepStrictEqual(ac.assumed, ['listar resultados']);
  const r = C.buildUnitRequest(bp, ctxValido); assert.strictEqual(r.unitId, 'u3');
  assert.match(r.texto, /Estado acumulado das unidades 1 a 2/); assert.match(r.texto, /Termos já definidos: .*probabilidade/); assert.match(r.texto, /Notação adotada: Ω; P\(A\)/);
});
test('estado acumulado tem teto e guarda os mais recentes', () => {
  const bp = plano3(); bp.progress = { u1: { forNext: { terms: Array.from({ length: 40 }, (_, i) => 't' + i), notation: [], assumed: [] } } };
  const ac = C.estadoAcumulado(bp, 3); assert.strictEqual(ac.terms.length, 24); assert.strictEqual(ac.terms[23], 't39');
  assert.deepStrictEqual(C.estadoAcumulado(bp, 0).terms, []);
});
test('exemplos e atividades já usados entram no pedido para não se repetirem', () => {
  let bp = plano3();
  bp = C.applyUnit(bp, unidade('u1', { blocks: [{ type: 'exemplo', title: 'Lançar um dado', content: 'x' }, { type: 'conceito', title: 'C', content: 'y' }] }), ctxValido).blueprint;
  const r = C.buildUnitRequest(bp, ctxValido); assert.match(r.texto, /já usados \(traga outros\): Lançar um dado/); assert.doesNotMatch(r.texto, /usados.*: C\b/);
});
test('aviso quando a nova unidade redefine um termo já ensinado', () => {
  let bp = plano3();
  bp = C.applyUnit(bp, unidade('u1', { forNextUnit: { terms: ['Espaço amostral'], notation: [], assumed: [] } }), ctxValido).blueprint;
  const r = C.applyUnit(bp, unidade('u2', { blocks: [{ type: 'conceito', title: 'espaço  AMOSTRAL', content: 'de novo' }] }), ctxValido);
  assert.ok(r.ok); assert.ok(r.warnings.some((w) => /já foi definido na unidade u1/.test(w)));
  assert.ok(!C.applyUnit(bp, unidade('u2'), ctxValido).warnings.some((w) => /já foi definido/.test(w)));
});
