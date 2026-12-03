const test = require('node:test');
const assert = require('node:assert');
const T = require('../js/traceability.js');

test('matriz liga objetivo a bloco e modulo MathLab', () => {
  const curr = { objetivos: [{ id: 'OBJ-001', bnccCodigos: ['EF06MA01'] }, { id: 'OBJ-002', bnccCodigos: [] }] };
  const bp = { volumes: [] };
  const mats = [{ editorial: { chapterId: 'c1' }, blocks: [{ id: 'b1', type: 'atividade', objetivoIds: ['OBJ-001'], mathlab: { moduloId: 'fra', evidenciaEsperada: '10 acertos' }, clinicaErro: { retomada: 'refazer nivel 1' } }] }];
  const m = T.buildTraceMatrix(curr, bp, mats, { fra: {} });
  assert.equal(m.linhas.length, 1);
  assert.equal(m.linhas[0].mathlabValido, true);
  assert.deepEqual(m.objetivosSemRastreabilidade, ['OBJ-002']);
});
