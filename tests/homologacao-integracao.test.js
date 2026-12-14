'use strict';
/* Regressões da homologação MRD+Motion+Aulas (2026-12-14), bloqueios 1 e 2:
   1. a referência MRD selecionada precisa aparecer em references[] e nas
      saídas HTML/PPTX (antes vivia só em meta.mrdReferences);
   2. a escala 7:3 (px/unidade x:y) do Motion Lab precisa valer no SVG do
      adaptador, no runtime Canvas e no PPTX (antes 3,48:1 / 4,52:1 /
      distorção adicional), sem mudar a matemática nem os tempos. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');
const M = require('../js/motion.js');
const MRD = require('../js/mrd.js');
const Pptx = require('../js/pptx.js');

const root = path.join(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'motion-lab-quadratic-0.1.0.json'), 'utf8'));
const mrdExport = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'mrd-export-v1.json'), 'utf8'));

/* Seleção como o Estúdio Motion monta a partir do export validado. */
function selecaoMrd() {
  const sel = MRD.findReference(mrdExport, 'MRD-MAT-2025-0005', 'Medidas e notação científica');
  assert.ok(sel && sel.sec, 'fixture MRD precisa selecionar obra e seção');
  return [{
    exportSchema: 'mathlab.biblioteca-export/1',
    workId: sel.obra.id,
    title: sel.obra.titulo,
    bibliographicReference: sel.obra.referencia || null,
    year: sel.obra.anoPublicacao ?? null,
    publisher: sel.obra.editora || null,
    sectionTitle: sel.sec.titulo,
    pages: { start: sel.sec.paginaInicio ?? null, end: sel.sec.paginaFim ?? null },
    declaredSkills: sel.sec.habilidadesBncc.slice(),
    note: 'Metadados de referência importados pelo professor. Não equivalem a validação curricular automática.',
  }];
}

test('bloqueio 1: importar projeto Motion com referência MRD gera references[] legível', () => {
  const r = M.toMaterial(fixture, { mrdReferences: selecaoMrd() });
  assert.equal(r.ok, true, (r.errors || []).join('\n'));
  assert.equal(r.material.meta.mrdReferences.length, 1, 'proveniência preservada em meta');
  assert.equal(r.material.references.length, 1, 'referência mapeada para references[]');
  const ref = r.material.references[0];
  assert.equal(ref.title, 'Matemática em contextos');
  assert.match(ref.venue, /Seção: Medidas e notação científica/);
  assert.match(ref.venue, /p\. 8–23/);
  assert.match(ref.venue, /Habilidades declaradas pela obra: EM13MAT103/);
  assert.equal(ref.accessLevel, 'metadados', 'nível de acesso honesto: só metadados');
  assert.equal(ref.verified, false);
  assert.ok(!JSON.stringify(ref).includes('MRD-MAT-2025-0005'), 'sem identificador interno na referência legível');
});

test('bloqueio 1: referência MRD aparece no HTML (C.toSlides) e no PPTX', () => {
  const material = M.toMaterial(fixture, { mrdReferences: selecaoMrd() }).material;
  const html = C.toSlides(material);
  assert.match(html, /Referências/);
  assert.match(html, /Matemática em contextos/);
  assert.match(html, /Medidas e notação científica/);
  assert.match(html, /p\. 8–23/);
  const pptxText = Buffer.from(Pptx.buildPptxBytes(material, {})).toString('utf8');
  assert.match(pptxText, /Matemática em contextos/);
  assert.match(pptxText, /Medidas e notação científica/);
  assert.match(pptxText, /p\. 8–23/);
  assert.ok(!pptxText.includes('MRD-MAT-2025-0005'), 'PPTX sem identificador interno');
  assert.ok(!html.includes('MRD-MAT-2025-0005'), 'HTML sem identificador interno');
});

test('bloqueio 1: round-trip normalize preserva e reimportação não duplica', () => {
  const material = M.toMaterial(fixture, { mrdReferences: selecaoMrd() }).material;
  const reimportado = C.normalize(JSON.parse(JSON.stringify(material)));
  assert.equal(reimportado.references.length, 1);
  assert.deepEqual(reimportado.meta.mrdReferences, material.meta.mrdReferences);
  const deNovo = C.normalize(JSON.parse(JSON.stringify(reimportado)));
  assert.equal(deNovo.references.length, 1, 'sem duplicar a cada round-trip');
  /* Formato resumido de meta.mrdReferences também mapeia (pages como par). */
  const resumido = C.normalize({
    title: 'X', blocks: [],
    meta: { mrdReferences: [{ workId: 'MRD-X', sectionTitle: 'Sistemas de numeração', reference: 'Obra de exemplo. Editora, 2022.', pages: [13, 30], skills: ['EF06MA01'] }] },
  });
  assert.equal(resumido.references.length, 1);
  assert.match(resumido.references[0].venue, /p\. 13–30/);
  assert.equal(resumido.references[0].accessLevel, 'metadados');
});

/* Mede px/unidade a partir das linhas de grade do SVG (passo 1 unidade). */
function medirSvg(svg) {
  const linhas = [...svg.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)" stroke="#e5e7eb"/g)]
    .map((m) => m.slice(1).map(Number));
  const vert = linhas.filter((l) => l[0] === l[2]).map((l) => l[0]).sort((a, b) => a - b);
  const horiz = linhas.filter((l) => l[1] === l[3]).map((l) => l[1]).sort((a, b) => a - b);
  assert.ok(vert.length > 2 && horiz.length > 2, 'grade do SVG mensurável');
  return { unitX: vert[1] - vert[0], unitY: Math.abs(horiz[1] - horiz[0]) };
}

test('bloqueio 2: SVG do adaptador preserva a escala 7:3 sem mudar a matemática', () => {
  const material = M.toMaterial(fixture, { mrdReferences: selecaoMrd() }).material;
  const svgs = material.blocks.filter((b) => b.type === 'visual').map((b) => b.svg);
  assert.equal(svgs.length, 6);
  for (const svg of svgs) {
    const { unitX, unitY } = medirSvg(svg);
    assert.ok(Math.abs(unitX / unitY - 7 / 3) < 0.001,
      'razão px/unidade x:y deve ser 7:3, obtido ' + (unitX / unitY).toFixed(4) +
      ' (x=' + unitX.toFixed(2) + ' y=' + unitY.toFixed(2) + ')');
  }
  const projeto = material.meta.motionLabProject;
  assert.deepEqual(projeto, fixture, 'projeto original intacto');
  const g = projeto.scenes[0].data.graph;
  assert.deepEqual([g.a, g.b, g.c], [1, -4, 3], 'coeficientes intactos');
  assert.deepEqual(projeto.scenes.map((s) => [s.start, s.end]),
    fixture.scenes.map((s) => [s.start, s.end]), 'tempos das cenas intactos');
  /* Raízes 1 e 3 e vértice (2,-1) nas coordenadas do SVG, com marcadores
     distintos (círculo x1, losango x2), como no runtime. */
  const svgRaizes = svgs[3];
  assert.match(svgRaizes, /<circle[^>]*fill="#c44d36"\/>/);
  assert.match(svgRaizes, /<polygon[^>]*fill="#c44d36"\/>/);
});

test('bloqueio 2: runtime Canvas preserva a escala 7:3', async () => {
  const { createMotionRuntime } = await import('../js/motion-runtime.js');
  const calls = [];
  const ctx = {
    save() {}, restore() {}, setTransform() {},
    fillRect() {}, fillText() {}, measureText(t) { return { width: String(t).length * 12 }; },
    beginPath() {}, moveTo(x, y) { calls.push(['moveTo', x, y]); },
    lineTo(x, y) { calls.push(['lineTo', x, y]); },
    stroke() {}, fill() {}, arc() {}, rect() {}, clip() {},
    setLineDash() {}, strokeRect() {}, closePath() {},
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', textBaseline: 'middle',
  };
  const canvas = { width: 0, height: 0, getContext() { return ctx; } };
  const runtime = createMotionRuntime(canvas, fixture, {
    pixelRatio: 1, requestFrame: () => 1, cancelFrame: () => {},
  });
  runtime.renderAt(13); // cena "graph" (12–25 s)
  runtime.dispose();
  /* Linhas de grade: verticais têm x constante; horizontais, y constante.
     O passo entre linhas vizinhas é 1 unidade em cada eixo. */
  const segmentos = [];
  for (let i = 0; i + 1 < calls.length; i++) {
    if (calls[i][0] === 'moveTo' && calls[i + 1][0] === 'lineTo') {
      segmentos.push([calls[i][1], calls[i][2], calls[i + 1][1], calls[i + 1][2]]);
    }
  }
  const vert = [...new Set(segmentos.filter((s) => s[0] === s[2] && Math.abs(s[3] - s[1]) > 100).map((s) => s[0]))].sort((a, b) => a - b);
  const horiz = [...new Set(segmentos.filter((s) => s[1] === s[3] && Math.abs(s[2] - s[0]) > 100).map((s) => s[1]))].sort((a, b) => a - b);
  assert.ok(vert.length > 2 && horiz.length > 2, 'grade do Canvas mensurável');
  const unitX = vert[1] - vert[0];
  const unitY = Math.abs(horiz[1] - horiz[0]);
  assert.ok(Math.abs(unitX / unitY - 7 / 3) < 0.001,
    'razão Canvas px/unidade x:y deve ser 7:3, obtido ' + (unitX / unitY).toFixed(4) +
    ' (x=' + unitX.toFixed(2) + ' y=' + unitY.toFixed(2) + ')');
});

test('bloqueio 2: PPTX encaixa a figura sem distorcer o aspecto da imagem', () => {
  const material = M.toMaterial(fixture, { mrdReferences: selecaoMrd() }).material;
  const plan = C.slidePlan(material);
  const idx = plan.slides.findIndex((s) => s.svg);
  assert.ok(idx >= 0, 'slide com figura existe');
  /* PNG mínimo 1920x1080 (só assinatura + IHDR): o encaixe deve manter 16:9. */
  const png = new Uint8Array(33);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const dv = new DataView(png.buffer);
  dv.setUint32(8, 13); png.set([0x49, 0x48, 0x44, 0x52], 12); // "IHDR"
  dv.setUint32(16, 1920); dv.setUint32(20, 1080);
  assert.deepEqual(Pptx.pngSize(png), { w: 1920, h: 1080 });
  const bytes = Pptx.buildPptxBytes(material, { images: { [idx]: png } });
  const xml = Buffer.from(bytes).toString('utf8');
  const pic = /<p:pic>[\s\S]*?<a:off x="(\d+)" y="(\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>/.exec(xml);
  assert.ok(pic, 'figura presente no PPTX');
  const aspecto = Number(pic[3]) / Number(pic[4]);
  assert.ok(Math.abs(aspecto - 1920 / 1080) < 0.001,
    'caixa da figura deve ter o aspecto da imagem (16:9), obtido ' + aspecto.toFixed(4));
});
