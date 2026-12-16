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
  const t = K.textoFixacao(['funcafim', 'inexistente'], { meta: 8 }); // meta ignorada: fonte única
  assert.match(t, /\[Abrir no MathLab\]\(https:\/\/prof-ale\.github\.io\/MathLab\/#funcafim\)/);
  assert.match(t, new RegExp('acertar ' + K.META_ACERTOS + ' questões'));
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

test('Fase 0: bloco com moduloId imprime QR offline e URL em texto, sem @page concorrente', () => {
  const m = C.clone(C.demo());
  m.blocks.push({ id: 'b_fix', type: 'atividade', title: 'Para fixar no MathLab', content: K.textoFixacao(['fra']), svg: '', mathlab: { moduloId: 'fra', grupoIds: [], evidenciaEsperada: 'Acertar 10 questões.' } });
  const n = C.normalize(m);
  assert.equal(n.blocks[n.blocks.length - 1].mathlab.moduloId, 'fra', 'moduloId sobrevive à normalização');
  const h = C.toApostila(m, { perfil: 'estudante' });
  assert.equal((h.match(/class="mlqr-item"/g) || []).length, 1, 'um cartão QR, sem duplicar estruturado + citado');
  assert.match(h, /QR Code para o módulo MathLab: Frações/);
  assert.ok(h.includes('<span class="mlqr-url">https://prof-ale.github.io/MathLab/#fra</span>'));
  assert.equal((h.match(/@page/g) || []).length, 1, 'só o @page da apostila');
});

test('Fase 0: módulo citado só por link (bloco da IA) também ganha QR; id inventado não', () => {
  const m = C.clone(C.demo());
  m.blocks.push({ id: 'b_ia', type: 'atividade', title: 'Para fixar no MathLab', content: K.textoFixacao(['dec', 'retas']), svg: '' });
  const h = C.toApostila(m, { perfil: 'estudante' });
  assert.equal((h.match(/class="mlqr-item"/g) || []).length, 2);
  const m2 = C.clone(C.demo());
  m2.blocks.push({ id: 'b_z', type: 'atividade', title: 'Para fixar no MathLab', content: '[Abrir](https://prof-ale.github.io/MathLab/#zzz)', svg: '', mathlab: { moduloId: 'zzz' } });
  assert.ok(!C.toApostila(m2, { perfil: 'estudante' }).includes('class="mlqr-item"'));
});

test('Fase 0: botão do Editor grava mathlab.moduloId (escolha visível para a matriz)', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(app, /addfixacao[\s\S]{0,400}mathlab: \{ moduloId: el\.value/);
});

test('perfil estudante: módulo citado só em seção docente não vira QR no caderno do aluno', () => {
  const C = require('../js/core.js');
  const [a, b] = K.MODULOS;
  const mk = (content, extra) => ({ schema: 'mathlab.material/2', title: 'T', discipline: 'Matemática', level: '6º ano', blocks: [Object.assign({ id: 'b1', type: 'atividade', title: 'Para fixar', content }, extra || {})] });
  const soDocente = mk('Texto do aluno.\n\n## Para o professor\nUse [o módulo](' + K.link(a.id) + ') na aula.\n');
  assert.ok(!C.toApostila(soDocente, { perfil: 'estudante' }).includes(K.link(a.id)), 'link docente não aparece para o aluno');
  assert.ok(C.toApostila(soDocente, { perfil: 'docente' }).includes(K.link(a.id)), 'professor continua vendo');
  const noAluno = mk('Pratique: [abrir](' + K.link(b.id) + ')');
  assert.ok(C.toApostila(noAluno, { perfil: 'estudante' }).includes(K.link(b.id)), 'link no texto do aluno continua');
  const estruturado = mk('Texto do aluno.\n\n## Para o professor\n[x](' + K.link(a.id) + ')\n', { mathlab: { moduloId: b.id, grupoIds: [], evidenciaEsperada: 'x' } });
  const h = C.toApostila(estruturado, { perfil: 'estudante' });
  assert.ok(h.includes(K.link(b.id)) && !h.includes(K.link(a.id)), 'moduloId estruturado vale, o link docente não');
});

test('lacunas: meta de fonte única, QR em slides/PPTX sem vazar docente, troca de módulo', () => {
  const P = require('../js/pptx.js');
  const fs2 = require('node:fs'); const path2 = require('node:path');
  // 2) fonte única
  assert.match(K.textoFixacao(['fra']), new RegExp('acertar ' + K.META_ACERTOS + ' questões'));
  assert.match(K.evidenciaFixacao(), new RegExp('Acertar ' + K.META_ACERTOS + ' questões'));
  const app = fs2.readFileSync(path2.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(!/Acertar 10 questões/.test(app), 'app não fixa a meta à mão');
  assert.match(app, /evidenciaEsperada: K\.evidenciaFixacao\(\)/);
  const mk = (content, extra) => ({ schema: 'mathlab.material/2', title: 'T', discipline: 'Matemática', level: '6º ano', blocks: [Object.assign({ id: 'b1', type: 'atividade', title: 'Para fixar', content }, extra || {})] });
  // 1) slides HTML + PPTX com QR do módulo do aluno
  const m = mk(K.textoFixacao(['fra']), { mathlab: { moduloId: 'fra', grupoIds: [], evidenciaEsperada: K.evidenciaFixacao() } });
  const h = C.toSlides(m);
  assert.match(h, /class="mlqr-item"/); assert.match(h, /QR Code para o módulo MathLab: Frações/);
  assert.ok(h.includes('https://prof-ale.github.io/MathLab/#fra'));
  const pptx = Buffer.from(P.buildPptxBytes(m, {})).toString('utf8');
  assert.ok(pptx.includes('QR-fra') && pptx.includes('Aponte a câmera: Frações') && pptx.includes('https://prof-ale.github.io/MathLab/#fra'), 'QR vetorial + URL no PPTX');
  // PR111 nos slides/PPTX: só docente não vaza; estruturado vale
  const soDoc = mk('Texto do aluno.\n\n## Para o professor\nUse [x](' + K.link('dec') + ')\n');
  assert.ok(!C.toSlides(soDoc).includes('class="mlqr"'), 'slide sem QR docente');
  assert.ok(!Buffer.from(P.buildPptxBytes(soDoc, {})).toString('utf8').includes('QR-dec'), 'PPTX sem QR docente');
  const estrut = mk('Texto do aluno.\n\n## Para o professor\n[x](' + K.link('dec') + ')\n', { mathlab: { moduloId: 'fra', grupoIds: [], evidenciaEsperada: 'x' } });
  assert.ok(C.toSlides(estrut).includes('#fra') && !C.toSlides(estrut).includes('MathLab/#dec'));
  // 3) troca de módulo sem apagar o bloco
  const b = { id: 'b1', type: 'atividade', title: 'Para fixar no MathLab', content: K.textoFixacao(['fra']), mathlab: { moduloId: 'fra', grupoIds: [], evidenciaEsperada: 'velha' } };
  assert.equal(C.trocarModuloBloco(b, 'dec'), true);
  assert.equal(b.mathlab.moduloId, 'dec');
  assert.equal(b.mathlab.evidenciaEsperada, K.evidenciaFixacao());
  assert.ok(b.content.includes(K.link('dec')) && !b.content.includes(K.link('fra')), 'texto acompanha a troca');
  assert.equal(C.trocarModuloBloco(b, 'zzz'), false);
  assert.match(app, /data-a="trocarmodulo"/, 'Editor oferece trocar o módulo do bloco existente');
});

test('P2 PR112: troca preserva edição docente e 3 QRs cabem no slide PPTX', () => {
  const P = require('../js/pptx.js');
  const editado = 'Minha orientação editada pelo professor, não apagar.\n\n' + K.textoFixacao(['fra']) + '\n\nTarefa extra da turma: registrar no caderno.';
  const b = { id: 'b1', type: 'atividade', title: 'Para fixar', content: editado, mathlab: { moduloId: 'fra', grupoIds: [], evidenciaEsperada: 'x' } };
  assert.equal(C.trocarModuloBloco(b, 'dec'), true);
  assert.match(b.content, /Minha orientação editada pelo professor, não apagar\./);
  assert.match(b.content, /Tarefa extra da turma: registrar no caderno\./);
  assert.ok(b.content.includes('**Decimais e porcentagem**') && b.content.includes(K.link('dec')));
  assert.ok(!b.content.includes(K.link('fra')));

  const m3 = { schema: 'mathlab.material/2', title: 'T', discipline: 'Matemática', level: '6º ano', blocks: [{ id: 'b1', type: 'atividade', title: 'Para fixar', content: K.textoFixacao(['fra', 'dec', 'med']), mathlab: { moduloId: 'fra', grupoIds: [], evidenciaEsperada: K.evidenciaFixacao() } }] };
  const xml = Buffer.from(P.buildPptxBytes(m3, {})).toString('utf8');
  ['fra', 'dec', 'med'].forEach((id) => assert.ok(xml.includes('QR-' + id) && xml.includes('QRrotulo-' + id), 'QR ' + id));
  // Toda forma QR/rótulo termina antes do rodapé (y=6360000) e dentro do slide (6858000).
  const formas = [...xml.matchAll(/name="(QR-[a-z]+|QRrotulo-[a-z]+)"[\s\S]*?<a:off x="(\d+)" y="(\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"/g)];
  assert.ok(formas.length >= 6, 'formas QR e rótulos localizadas: ' + formas.length);
  formas.forEach((f) => assert.ok(Number(f[3]) + Number(f[5]) <= 6360000, f[1] + ' termina em ' + (Number(f[3]) + Number(f[5]))));
});
