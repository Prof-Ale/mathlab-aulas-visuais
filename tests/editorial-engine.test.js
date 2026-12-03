const test = require('node:test');
const assert = require('node:assert');
const Ed = require('../js/editorial-engine.js');

test('makeIds estavel', () => {
  assert.deepEqual(Ed.makeIds('col', 'v1', 3, 2), { unitId: 'col:v1:u03', chapterId: 'col:v1:u03:c02' });
});

test('blueprint com objetivo fora da base bloqueia', () => {
  const curr = { objetivos: [{ id: 'OBJ-001' }], habilidadesBncc: [] };
  const bp = { volumes: [{ volumeId: 'v1', segmentos: [{ unidades: [{ unitId: 'u1', capitulos: [{ chapterId: 'c1', objetivoIds: ['OBJ-999'], status: 'planejado', preRequisitos: [] }] }] }] }] };
  assert.ok(Ed.validateBlueprint(bp, curr).some((x) => x.regra === 'ED02'));
});

test('livros pareados: bloco do professor nao vaza ao estudante', () => {
  const unidade = { editorial: { unitId: 'u1', versaoUnidade: '1.0.0' }, titulo: 'U1', materiaisEstudante: ['m1'], materiaisProfessor: ['m1'] };
  const mats = { m1: { id: 'm1', blocks: [{ id: 'b1', destinatario: 'estudante' }, { id: 'b2', destinatario: 'professor' }] } };
  const par = Ed.buildPairedBooks(unidade, mats);
  assert.equal(par.estudante.materiais[0].blocks.length, 1);
  assert.equal(par.professor.materiais[0].blocks.length, 2);
  assert.equal(Ed.checkSync(par.estudante, par.professor).length, 0);
});
