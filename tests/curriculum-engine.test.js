const test = require('node:test');
const assert = require('node:assert');
const Cur = require('../js/curriculum-engine.js');

const currOk = {
  curriculoId: 'c1', versao: '1',
  fonte: { documento: 'doc' },
  habilidadesBncc: [{ codigo: 'EF06MA01', descricao: 'x', verificado: true }],
  objetivos: [
    { id: 'OBJ-001', codigoOficial: 'A1', descricao: 'obj 1', ano: 6, bimestre: 1, paginaOrigem: 10, bnccCodigos: ['EF06MA01'], preRequisitos: [], verificado: true },
    { id: 'OBJ-002', codigoOficial: 'A2', descricao: 'obj 2', ano: 6, bimestre: 1, paginaOrigem: 11, bnccCodigos: [], preRequisitos: ['OBJ-001'], verificado: true },
  ],
};

test('curriculo valido sem bloqueantes', () => {
  const a = Cur.validateCurriculum(currOk);
  assert.equal(a.filter((x) => x.nivel === 'bloqueante').length, 0);
});

test('detecta ciclo e BNCC inexistente', () => {
  const ruim = JSON.parse(JSON.stringify(currOk));
  ruim.objetivos[0].preRequisitos = ['OBJ-002'];
  ruim.objetivos[1].bnccCodigos = ['EF99MA99'];
  const regras = Cur.validateCurriculum(ruim).map((x) => x.regra);
  assert.ok(regras.includes('CUR11'));
  assert.ok(regras.includes('CUR08'));
});

test('cobertura exige bloco+atividade+questao', () => {
  const bp = { volumes: [{ volumeId: 'v1', segmentos: [{ unidades: [{ unitId: 'u1', capitulos: [{ chapterId: 'c1', objetivoIds: ['OBJ-001', 'OBJ-002'], status: 'em_producao' }] }] }] }] };
  const mats = [{ blocks: [{ id: 'b1', type: 'conceito', objetivoIds: ['OBJ-001'] }, { id: 'b2', type: 'atividade', objetivoIds: ['OBJ-001'] }], questions: [{ id: 'q1', objetivoIds: ['OBJ-001'] }] }];
  const rep = Cur.coverageReport(currOk, bp, mats);
  assert.ok(rep.cobertos.includes('OBJ-001'));
  assert.ok(rep.semDestino.includes('OBJ-002') || rep.mencionados.includes('OBJ-002'));
  const bloq = Cur.assertChapterCompletable({ chapterId: 'c1', objetivoIds: ['OBJ-002'] }, rep);
  assert.ok(bloq.length >= 1);
});

test('aceita os códigos BNCC reais do Ensino Fundamental e do Médio', () => {
  const Cur = require('../js/curriculum-engine.js');
  ['EF06MA01', 'EF04MA01A', 'EF09MA21', 'EM13MAT103', 'EM13MAT510'].forEach((c) => assert.ok(Cur.RE_BNCC.test(c), c));
  ['EF6MA01', 'EM13MA103', 'XX06MA01', 'EF06MA1', 'EM12MAT103'].forEach((c) => assert.ok(!Cur.RE_BNCC.test(c), c));
  const base = { habilidadesBncc: [{ codigo: 'EM13MAT103', verificado: true }, { codigo: 'EF04MA01A', verificado: true }], objetivos: [] };
  assert.ok(!Cur.validateCurriculum(base).some((x) => x.regra === 'CUR01'));
});

test('ausência de código de AE fica registrada sem inventar código', () => {
  const base = { objetivos: [{ id: 'OBJ-001', descricao: 'Objetivo oficial', verificado: true, codigoOficialStatus: 'nao_publicado_na_fonte_consultada' }] };
  assert.ok(!Cur.validateCurriculum(base).some((x) => x.regra === 'CUR05'));
  delete base.objetivos[0].codigoOficialStatus;
  assert.ok(Cur.validateCurriculum(base).some((x) => x.regra === 'CUR05'));
});

test('cobertura com dimensões exige evidência completa em cada dimensão', () => {
  const curr = { objetivos: [{ id: 'OBJ-001', dimensoes: [
    { id: 'OBJ-001-D01', descricao: 'Compor naturais' },
    { id: 'OBJ-001-D02', descricao: 'Decompor naturais' },
  ] }] };
  const blueprint = { volumes: [{ volumeId: 'v1', segmentos: [{ unidades: [{ unitId: 'u1', capitulos: [{ chapterId: 'c1', objetivoIds: ['OBJ-001'], status: 'planejado' }] }] }] }] };
  const material = { blocks: [
    { id: 'c1', type: 'conceito', objetivoIds: ['OBJ-001'], dimensionIds: ['OBJ-001-D01'] },
    { id: 'a1', type: 'atividade', objetivoIds: ['OBJ-001'], dimensionIds: ['OBJ-001-D01'], mathlab: { evidenciaEsperada: 'Resposta observável' } },
  ], questions: [{ id: 'q1', objetivoIds: ['OBJ-001'], dimensionIds: ['OBJ-001-D01'] }] };
  let report = Cur.coverageReport(curr, blueprint, [material]);
  assert.equal(report.objetivos[0].estado, 'parcial');
  assert.equal(report.dimensoes.find((d) => d.dimensaoId === 'OBJ-001-D01').estado, 'coberto');
  assert.equal(report.dimensoes.find((d) => d.dimensaoId === 'OBJ-001-D02').estado, 'sem_destino');
  material.blocks.push(
    { id: 'c2', type: 'conceito', objetivoIds: ['OBJ-001'], dimensionIds: ['OBJ-001-D02'] },
    { id: 'a2', type: 'atividade', objetivoIds: ['OBJ-001'], dimensionIds: ['OBJ-001-D02'], mathlab: { evidenciaEsperada: 'Resposta observável' } },
  );
  material.questions.push({ id: 'q2', objetivoIds: ['OBJ-001'], dimensionIds: ['OBJ-001-D02'] });
  report = Cur.coverageReport(curr, blueprint, [material]);
  assert.equal(report.objetivos[0].estado, 'coberto');
});
