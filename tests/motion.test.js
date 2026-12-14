'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');
const M = require('../js/motion.js');
const Pptx = require('../js/pptx.js');
const root = path.join(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'motion-lab-quadratic-0.1.0.json'), 'utf8'));

test('reconhece e valida o contrato Motion Lab 0.1.0 do projeto piloto', () => {
  const r = M.validateProject(fixture);
  assert.equal(r.valid, true, r.errors.join('\n'));
});

test('converte as seis cenas em blocos visuais e preserva os dados originais', () => {
  const r = M.toMaterial(fixture);
  assert.equal(r.ok, true, (r.errors || []).join('\n'));
  assert.equal(r.material.schema, C.SCHEMA);
  assert.equal(r.material.contractVersion, '2.4');
  assert.equal(r.material.title, fixture.metadata.title);
  assert.equal(r.material.blocks.filter(b => b.type === 'visual').length, 6);
  assert.ok(r.material.blocks.filter(b => b.type === 'visual').every(b => typeof b.svg === 'string' && b.svg.includes('<svg')));
  assert.ok(r.material.blocks.filter(b => b.type === 'visual').every(b => b.callout && b.callout.kind === 'equivalente' && /Equivalente textual/.test(b.callout.text)));
  assert.ok(r.material.blocks.some(b => b.content.includes('**Intervalo:** 32 s a 39 s.')));
  assert.ok(r.material.blocks.some(b => b.content.includes('Eixo de simetria: x = 2')));
  assert.equal(r.material.meta.motionLabProject.scenes.length, 6);
  assert.deepEqual(r.material.meta.motionLabProject, fixture);
  assert.equal(r.material.meta.motionLab.renderStatus, 'not-rendered');
  assert.ok(r.warnings.some(w => /não foi renderizada/.test(w)));
});

test('normalização posterior mantém o projeto Motion Lab no meta do material', () => {
  const r = M.toMaterial(fixture);
  const again = C.normalize(r.material);
  assert.deepEqual(again.meta.motionLabProject, fixture);
  assert.equal(again.meta.motionLab.projectId, fixture.projectId);
});

test('recusa projeto com versão, tempos, cenas ou equivalentes textuais inválidos', () => {
  const badVersion = structuredClone(fixture); badVersion.contractVersion = '9.0.0';
  assert.equal(M.validateProject(badVersion).valid, false);
  const badTime = structuredClone(fixture); badTime.scenes[0].end = 99;
  assert.ok(M.validateProject(badTime).errors.some(e => /ultrapassa a duração/.test(e)));
  const noText = structuredClone(fixture); noText.scenes[0].textEquivalent = '';
  assert.ok(M.validateProject(noText).errors.some(e => /equivalente textual obrigatório/.test(e)));
  const duplicate = structuredClone(fixture); duplicate.scenes[1].id = duplicate.scenes[0].id;
  assert.ok(M.validateProject(duplicate).errors.some(e => /identificador duplicado/.test(e)));
});


test('schema browser rejeita content.sources ausente e propriedades adicionais', () => {
  const missing = structuredClone(fixture); delete missing.content.sources;
  assert.equal(M.validateProject(missing).valid, false);
  const rootExtra = structuredClone(fixture); rootExtra.privateToken = 'x';
  assert.equal(M.validateProject(rootExtra).valid, false);
  const nestedExtra = structuredClone(fixture); nestedExtra.scenes[0].visual.internal = true;
  assert.equal(M.validateProject(nestedExtra).valid, false);
});

test('schema browser valida date-time, date, uri e uri-reference', () => {
  const badDateTime = structuredClone(fixture); badDateTime.metadata.createdAt = '2026-02-30T10:00:00Z';
  assert.equal(M.validateProject(badDateTime).valid, false);
  const badSourceDate = structuredClone(fixture); badSourceDate.content.sources = [{ title: 'Fonte', uri: 'https://example.org/fonte', accessedAt: '2026-02-30' }];
  assert.equal(M.validateProject(badSourceDate).valid, false);
  const badUri = structuredClone(fixture); badUri.content.sources = [{ title: 'Fonte', uri: 'não é URI' }];
  assert.equal(M.validateProject(badUri).valid, false);
  const goodRelativeAsset = structuredClone(fixture);
  goodRelativeAsset.assets = [{ id:'img',kind:'image',uri:'./assets/figura.svg',license:'CC BY 4.0',description:'Figura didática' }];
  assert.equal(M.validateProject(goodRelativeAsset).valid, true, M.validateProject(goodRelativeAsset).errors.join('\n'));
});

test('estado approved exige evidências, revisor e data de revisão', () => {
  const project = structuredClone(fixture);
  project.validation.status = 'approved';
  assert.equal(M.validateProject(project).valid, false);
  project.validation.checks = [{ name:'schema',status:'passed',evidence:'CI verde' }];
  project.validation.reviewer = 'Professor';
  project.validation.reviewedAt = '2026-12-12T10:00:00Z';
  assert.equal(M.validateProject(project).valid, true, M.validateProject(project).errors.join('\n'));
});


test('estúdio Motion Lab aparece no grupo Criar e encaminha para o runtime local', () => {
  const app=fs.readFileSync(path.join(root,'js','app.js'),'utf8');
  assert.match(app,/\['motion', '🎞️ Motion Lab'\]/);
  assert.match(app,/motion: vMotion/);
  assert.match(app,/motionValidate/);
  assert.match(app,/import\('\.\/motion-runtime\.js'\)/);
  assert.match(app,/data-a="motionSaveSlides"/);
  assert.match(app,/data-motion="mrdWork"/);
});


test('PPTX representa a sequência Motion Lab com transições temporizadas', () => {
  const project = structuredClone(fixture);
  const material = M.toMaterial(project).material;
  const bytes = Pptx.buildPptxBytes(material, {});
  const zipText = Buffer.from(bytes).toString('utf8');
  assert.match(zipText, /<p:transition[^>]*advTm=/);
  assert.match(zipText, /<p:fade\/>/);
  assert.match(zipText, /advClick="0"/);
});


test('SVG de cena representa gráfico declarativo e filtra cores não seguras',()=>{
  const project=structuredClone(fixture);
  project.scenes[0].data={background:'url(javascript:alert(1))',graph:{type:'quadratic',a:1,b:-4,c:3,xMin:-1,xMax:5,yMin:-2,yMax:8}};
  const material=M.toMaterial(project).material;
  const svg=material.blocks.find(b=>b.type==='visual').svg;
  assert.match(svg,/<path d=/);
  assert.match(svg,/<title>/);
  assert.doesNotMatch(svg,/javascript:/i);
  assert.match(svg,/fill="#fbfaf7"/);
});

test('não converte projeto inválido em material parcial', () => {
  const bad = structuredClone(fixture); bad.accessibility.audioNotRequired = false;
  const r = M.toMaterial(bad);
  assert.equal(r.ok, false);
  assert.equal(r.material, undefined);
});

test('app encaminha contrato Motion Lab ao adaptador específico', () => {
  const app = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  assert.match(app, /isMotionProject/);
  assert.match(app, /window\.MathLabMotion\.toMaterial/);
  assert.match(app, /C\.importFromText\(S\.form\.pasted\)/);
});

test('adaptador integra index, manifesto e build offline na mesma ordem', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  const build = fs.readFileSync(path.join(root, 'tools', 'build-standalone.js'), 'utf8');
  assert.ok(html.indexOf('js/core.js') < html.indexOf('js/motion.js'));
  assert.ok(html.indexOf('js/motion.js') < html.indexOf('js/mrd.js'));
  assert.ok(html.indexOf('js/mrd.js') < html.indexOf('js/app.js'));
  assert.ok(manifest.modulos.includes('js/motion.js'));
  assert.ok(build.includes("JSON.parse(rd('manifest.json')).modulos"), 'build deriva módulos do manifest');
  assert.ok(manifest.modulos.indexOf('js/motion.js') > manifest.modulos.indexOf('js/video.js'));
  assert.ok(manifest.modulos.indexOf('js/motion.js') < manifest.modulos.indexOf('js/planejamento.js'));
  assert.ok(manifest.modulos.includes('js/mrd.js'));
  assert.ok(manifest.runtimeModules.includes('js/motion-runtime.js'));
  assert.ok(manifest.runtimeModules.includes('vendor/mathlab-motion-lab/0.1.0/scene-engine.js'));
  assert.match(build, /inlineMotionImportMap/);
  assert.match(build, /mathlab-motion\/runtime/);
});
