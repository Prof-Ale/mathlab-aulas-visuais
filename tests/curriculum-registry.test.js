'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const curriculum = require('../data/curriculo/curriculo-sp-2027-estrutura.json');
const bncc = require('../data/curriculo/bncc-matematica-estrutura.json');
const blueprint = require('../data/blueprint/blueprint-colecao-exemplo.json');
const bundle = require('../js/curriculo-sp-2027.js');
const Cur = require('../js/curriculum-engine.js');
const Core = require('../js/core.js');
const Ped = require('../js/pedagogical-engine.js');
const Editorial = require('../js/editorial-engine.js');

const studentRaw = require('../data/pilotos/unidade-6ef-b1-valor-posicional-estudante.mathlab.json');
const teacherRaw = require('../data/pilotos/unidade-6ef-b1-valor-posicional-guia-professor.mathlab.json');
const packageManifest = require('../data/pilotos/pacote-OBJ-001.json');

test('registry oficial contém os 69 objetivos, 54 habilidades e 7 segmentos', () => {
  assert.equal(curriculum.objetivos.length, 69);
  assert.equal(curriculum.habilidadesBncc.length, 54);
  assert.equal(bncc.habilidades.length, 54);
  assert.deepEqual(blueprint.volumes.map((v) => v.segmentos.length), [4, 3]);
  assert.equal(Cur.chaptersOf(blueprint).length, 69);
  assert.equal(new Set(curriculum.objetivos.map((o) => o.id)).size, 69);
});

test('textos curriculares, páginas, etapas e habilidades estão preenchidos e rastreáveis', () => {
  curriculum.objetivos.forEach((o) => {
    assert.ok(o.descricao.length > 20, o.id);
    assert.ok(o.paginaOrigem > 0, o.id);
    assert.ok(o.bnccCodigos.length > 0, o.id);
    assert.ok(o.verificado, o.id);
    assert.ok(o.dimensoes.length > 0, o.id);
    assert.ok(o.dimensoes.every((d) => d.natureza === 'desdobramento_observavel_autoral' && d.evidenciaEsperada), o.id);
    assert.ok(o.evidenciasBaselineMathLab && o.evidenciasBaselineMathLab.commitAuditado, o.id);
    assert.ok(o.codigoOficialAusente && o.codigoOficialStatus === 'nao_publicado_na_fonte_consultada', o.id);
    if (o.ano >= 10) assert.equal(o.serie, o.ano - 9, o.id);
  });
  curriculum.habilidadesBncc.forEach((h) => {
    assert.ok(h.verificado && h.paginaPdf > 0, h.codigo);
    assert.ok(Cur.RE_BNCC.test(h.codigo), h.codigo);
    assert.ok(!/Operações \(adição|Fluxograma para determinar/.test(h.descricao), h.codigo);
  });
  assert.deepEqual(new Set(bncc.habilidades.map((h) => h.codigo)), new Set(curriculum.habilidadesBncc.map((h) => h.codigo)));
});

test('base real é válida e reporta cobertura como planejada até haver evidência por dimensão', () => {
  assert.deepEqual(Cur.validateCurriculum(curriculum).filter((a) => a.nivel === 'bloqueante'), []);
  const report = Cur.coverageReport(curriculum, blueprint, []);
  assert.equal(report.objetivos.length, 69);
  assert.equal(report.dimensoes.length, 138);
  assert.equal(report.cobertos.length, 0);
  assert.equal(report.mencionados.length, 69);
  assert.equal(report.dimensoes.filter((d) => d.estado === 'sem_destino').length, 138);
});

test('bundle de navegador permanece sincronizado com os arquivos-fonte', () => {
  assert.deepEqual(bundle.curriculum, curriculum);
  assert.deepEqual(bundle.blueprint, blueprint);
  assert.deepEqual(bundle.crosswalk, require('../data/curriculo/crosswalk-sequencias-2027.json'));
  const packageJson = require('../package.json');
  assert.equal(packageJson.scripts['curriculum:build'], 'node tools/build-curriculum-registry.mjs');
  assert.ok(fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('js/curriculo-sp-2027.js'));
});

test('pacote piloto preserva rastreabilidade, DUA e pareamento após normalização', () => {
  const student = Core.normalize(studentRaw), teacher = Core.normalize(teacherRaw);
  assert.equal(student.curriculum.curriculoId, 'curr-sp-2027');
  assert.deepEqual(student.curriculum.dimensionIds, ['OBJ-001-D01', 'OBJ-001-D02']);
  assert.ok(student.blocks.some((b) => b.dimensionIds?.includes('OBJ-001-D01')));
  assert.ok(student.blocks.find((b) => b.id === 'p04-atividade').dua.decisoes.length === 3);
  assert.equal(student.blocks.find((b) => b.id === 'p05-clinica-erro').clinicaErro.retomada.length > 20, true);
  assert.ok(student.questions.every((q) => q.questionGroupId && q.dimensionIds.length));
  const coverage = Cur.coverageReport(curriculum, blueprint, [student]);
  assert.equal(coverage.objetivos.find((o) => o.objetivoId === 'OBJ-001').estado, 'coberto');
  assert.ok(Ped.auditPedagogical(student).some((x) => x.regra === 'DUA20'), 'human review remains pending');

  const unit = {
    titulo: 'Valor posicional — unidade piloto',
    editorial: { unitId: packageManifest.unitId, versaoUnidade: packageManifest.unitVersion },
    materiaisEstudante: ['student'], materiaisProfessor: ['teacher'],
  };
  const paired = Editorial.buildPairedBooks(unit, { student, teacher });
  assert.equal(Editorial.checkSync(paired.estudante, paired.professor).length, 0);
  assert.ok(paired.estudante.materiais.every((m) => m.blocks.every((b) => b.destinatario !== 'professor')));
  assert.equal(packageManifest.review.studentPilotStatus, 'not_run');
});

/* ---- Correspondência entre rótulos AE da sequência e o cadastro ---- */
const crosswalk = require('../data/curriculo/crosswalk-sequencias-2027.json');

test('crosswalk real: sem bloqueantes, uma pendência e duas divergências normativas', () => {
  const a = Cur.validateCrosswalk(curriculum, crosswalk);
  assert.equal(a.filter((x) => x.nivel === 'bloqueante').length, 0);
  assert.equal(a.filter((x) => x.regra === 'CRW05').length, 1);
  assert.equal(a.filter((x) => x.regra === 'CRW06').length, 2);
  assert.equal(curriculum.versaoCurricular, crosswalk.versaoCurricular);
});

test('crosswalk: confirmadas têm revisor e data; a retomada da p. 82 segue pendente', () => {
  crosswalk.correspondencias.forEach((c) => {
    if (c.id === 'CW-002') { assert.equal(c.mappingStatus, 'PENDING_REVIEW'); assert.equal(c.reviewedBy, null); }
    else { assert.equal(c.mappingStatus, 'CONFIRMED'); assert.ok(c.reviewedBy && c.reviewDate); }
  });
});

test('crosswalk: preserva o rótulo impresso e o código literal da síntese', () => {
  const cw4 = crosswalk.correspondencias.find((c) => c.id === 'CW-004');
  assert.equal(cw4.printedAELabel, 'AE6');
  assert.equal(cw4.mappedAELabel, 'AE5');
  assert.ok(curriculum.objetivos.find((o) => o.id === 'OBJ-064').bnccCodigos.includes('EM13MAT309'));
});

test('crosswalk: confirmação sem revisor, id inexistente e rótulo errado bloqueiam', () => {
  const ruim = JSON.parse(JSON.stringify(crosswalk));
  ruim.correspondencias[0].reviewedBy = null;
  ruim.correspondencias[1].mappedAEId = 'OBJ-999';
  ruim.correspondencias[2].mappedAELabel = 'AE9';
  const regras = Cur.validateCrosswalk(curriculum, ruim).filter((x) => x.nivel === 'bloqueante').map((x) => x.regra);
  ['CRW04', 'CRW02', 'CRW09'].forEach((r) => assert.ok(regras.includes(r), r));
});

test('crosswalk: material que usa AE pendente recebe pendência e não conta como validado', () => {
  const uso = Cur.usoDeCorrespondencias(crosswalk, ['OBJ-064', 'OBJ-001']);
  assert.ok(uso.some((x) => x.regra === 'CRW21'));
  assert.ok(Cur.usoDeCorrespondencias(crosswalk, ['OBJ-060']).some((x) => x.regra === 'CRW20'));
  assert.ok(!uso.some((x) => x.regra === 'CRW20'));
  assert.ok(uso.some((x) => x.regra === 'CRW21'));
  assert.equal(Cur.usoDeCorrespondencias(crosswalk, ['OBJ-001']).length, 0);
});

test('registro CSV das 69 AEs segue o JSON (fonte única)', () => {
  const r = require('node:child_process').spawnSync(process.execPath, [path.join(root, 'tools/exportar-registro-csv.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const csv = fs.readFileSync(path.join(root, 'data/curriculo/REGISTRO_CURRICULAR_SP_MATEMATICA_2027_v1.0.csv'), 'utf8');
  assert.equal(csv.trim().split('\n').length, curriculum.objetivos.length + 1);
});

/* ---- Guia como documento vivo: fontes, histórico, comparação e migração ---- */
const fontes = require('../data/curriculo/fontes-curriculares.json');

test('fontes: registro íntegro e crosswalk real sem bloqueantes com fontes e histórico', () => {
  assert.equal(Cur.validateFontes(fontes, crosswalk, curriculum).filter((x) => x.nivel === 'bloqueante').length, 0);
  assert.equal(Cur.validateCrosswalk(curriculum, crosswalk, fontes).filter((x) => x.nivel === 'bloqueante').length, 0);
  assert.ok(fontes.fontes.every((f) => /^[0-9a-f]{64}$/.test(f.sha256TextoExtraido) && f.ultimaAtualizacaoNaFonte === '2026-11-25'));
  assert.equal(bundle.fontes.fontes.length, fontes.fontes.length);
});

test('histórico: toda correspondência registra de onde veio e o último estado confere', () => {
  crosswalk.correspondencias.forEach((c) => { assert.ok(c.historico.length >= 1); assert.equal(c.historico[c.historico.length - 1].para, c.mappingStatus); });
  const ruim = JSON.parse(JSON.stringify(crosswalk)); ruim.correspondencias[0].historico[ruim.correspondencias[0].historico.length - 1].para = 'INFERRED';
  assert.ok(Cur.validateCrosswalk(curriculum, ruim, fontes).some((x) => x.regra === 'CRW15' && x.nivel === 'bloqueante'));
});

test('comparação: detecta AE adicionada, removida e alterada', () => {
  const novo = JSON.parse(JSON.stringify(curriculum)); novo.versaoCurricular = 'curriculo.sp.matematica.2027.v1.1';
  novo.objetivos[34].descricao += ' (revisado)'; const removida = novo.objetivos.pop(); novo.objetivos.push({ ...novo.objetivos[0], id: 'OBJ-070' });
  const d = Cur.compararCurriculos(curriculum, novo);
  assert.deepEqual(d.removidos, [removida.id]); assert.deepEqual(d.adicionados, ['OBJ-070']);
  assert.ok(d.alterados.some((x) => x.id === 'OBJ-035' && x.campos.includes('descricao')));
  assert.equal(Cur.compararCurriculos(curriculum, curriculum).semMudanca, true);
});

test('migração: nova versão não herda aprovações e preserva o histórico', () => {
  const novo = JSON.parse(JSON.stringify(curriculum)); novo.versaoCurricular = 'curriculo.sp.matematica.2027.v1.1'; novo.objetivos[34].descricao += ' (revisado)';
  const d = Cur.compararCurriculos(curriculum, novo);
  const m = Cur.migrarCrosswalk(crosswalk, d, novo.versaoCurricular, { data: '2027-02-01' });
  assert.equal(m.correspondencias.filter((c) => c.mappingStatus === 'CONFIRMED').length, 0);
  const cw1 = m.correspondencias.find((c) => c.id === 'CW-001');
  assert.equal(cw1.mappingStatus, 'PENDING_REVIEW'); assert.equal(cw1.reviewedBy, null); assert.deepEqual(cw1.afetadaPorMudanca, ['descricao']);
  assert.equal(cw1.historico.length, crosswalk.correspondencias[0].historico.length + 1);
  assert.equal(cw1.confirmadaNaVersaoAnterior, 'curriculo.sp.matematica.2027.v1.0');
  assert.equal(crosswalk.correspondencias[0].mappingStatus, 'CONFIRMED');
  const a = Cur.validateCrosswalk(novo, m, fontes);
  assert.equal(a.filter((x) => x.nivel === 'bloqueante' && x.regra !== 'CRW13').length, 0);
});

test('confirmação de outra versão bloqueia (CRW14) e AE removida vira REJECTED', () => {
  const ruim = JSON.parse(JSON.stringify(crosswalk)); ruim.versaoCurricular = 'curriculo.sp.matematica.2027.v1.1';
  assert.ok(Cur.validateCrosswalk(curriculum, ruim, fontes).some((x) => x.regra === 'CRW14'));
  const novo = JSON.parse(JSON.stringify(curriculum)); novo.versaoCurricular = 'x'; novo.objetivos = novo.objetivos.filter((o) => o.id !== 'OBJ-067');
  const m = Cur.migrarCrosswalk(crosswalk, Cur.compararCurriculos(curriculum, novo), 'x');
  assert.equal(m.correspondencias.find((c) => c.mappedAEId === 'OBJ-067').mappingStatus, 'REJECTED');
});

test('material: versão curricular ausente é pendência e versão antiga é aviso', () => {
  const base = { curriculum: { objetivoIds: ['OBJ-001'] } };
  assert.equal(Cur.auditMaterialVersion(base, curriculum)[0].regra, 'QC10');
  assert.equal(Cur.auditMaterialVersion({ curriculum: { objetivoIds: ['OBJ-001'], versaoCurricular: 'antiga' } }, curriculum)[0].regra, 'QC11');
  assert.equal(Cur.auditMaterialVersion({ curriculum: { objetivoIds: ['OBJ-001'], versaoCurricular: curriculum.versaoCurricular } }, curriculum).length, 0);
});

test('contrato: normalização preserva curriculum.versaoCurricular', () => {
  const raw = JSON.parse(JSON.stringify(studentRaw)); raw.curriculum = Object.assign({}, raw.curriculum, { versaoCurricular: 'curriculo.sp.matematica.2027.v1.0' });
  assert.equal(Core.normalize(raw).curriculum.versaoCurricular, 'curriculo.sp.matematica.2027.v1.0');
  assert.equal(Core.normalize(studentRaw).curriculum.versaoCurricular, '');
});

test('contrato: questão mantém verificacao (codigo, conceitual, humano) e descarta modo inválido', () => {
  const raw = JSON.parse(JSON.stringify(studentRaw));
  raw.questions = [{ id: 'q1', texto: 'x', resposta: '1', verificacao: { modo: 'codigo', calculoId: 'c1' } }, { id: 'q2', texto: 'y', resposta: '2', verificacao: { modo: 'magico' } }];
  const m = Core.normalize(raw);
  assert.deepEqual(m.questions[0].verificacao, { modo: 'codigo', calculoId: 'c1', revisadoPor: '', hash: '' });
  assert.equal(m.questions[1].verificacao, undefined);
});
