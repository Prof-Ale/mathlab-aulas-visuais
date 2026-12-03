const test = require('node:test');
const assert = require('node:assert');
const Q = require('../js/quality-engine.js');

const confere = (expr, esp) => { const obtido = String(eval(expr.replace(/[^0-9+\-*/(). ]/g, ''))); return { ok: obtido === String(esp), obtido, esperado: esp }; };

test('auditMath confere calculo estruturado e sinaliza texto livre', () => {
  const m = { calculos: [{ id: 'c1', expressao: '2+3', resultado_esperado: '5' }, { id: 'c2', expressao: '2+3', resultado_esperado: '6' }], questoes: [{ id: 'q1' }] };
  const a = Q.auditMath(m, confere);
  assert.ok(a.some((x) => x.regra === 'QM02'));
  assert.ok(a.some((x) => x.regra === 'QM07'));
});

test('auditCollection resume e bloqueia exportacao com bloqueante', () => {
  const curr = { curriculoId: 'c', versao: '1', fonte: { documento: 'd' }, habilidadesBncc: [], objetivos: [{ id: 'OBJ-001', codigoOficial: 'A', descricao: 'o', ano: 6, bimestre: 1, paginaOrigem: 1, bnccCodigos: [], preRequisitos: [], verificado: true }] };
  const bp = { volumes: [{ volumeId: 'v1', segmentos: [{ unidades: [{ unitId: 'u1', capitulos: [{ chapterId: 'c1', objetivoIds: ['OBJ-001'], status: 'concluido', preRequisitos: [] }] }] }] }] };
  const res = Q.auditCollection({ curr, blueprint: bp, materiais: [], confereFn: confere, final: true });
  assert.equal(res.resumo.podeExportar, false);
});
