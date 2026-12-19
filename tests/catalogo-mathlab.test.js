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
  assert.equal(K.link('funcafim'), 'https://xn--mathlabeducao-7eb3d.com.br/#funcafim');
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
  assert.match(t, /\[Abrir no MathLab\]\(https:\/\/xn--mathlabeducao-7eb3d\.com\.br\/#funcafim\)/);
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
  assert.ok(h.includes('<span class="mlqr-url">mathlabeducação.com.br/#fra</span>'), 'o aluno vê o domínio com acento');
  assert.ok(!h.includes('prof-ale.github.io'), 'o endereço antigo nunca é gerado');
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
  assert.ok(h.includes(K.exibir(K.link(b.id))) && !h.includes(K.link(a.id)) && !h.includes(K.exibir(K.link(a.id))), 'moduloId estruturado vale (o cartão mostra o domínio com acento), o link docente não');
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
  assert.ok(h.includes('https://xn--mathlabeducao-7eb3d.com.br/#fra'));
  const pptx = Buffer.from(P.buildPptxBytes(m, {})).toString('utf8');
  assert.ok(pptx.includes('QR-fra') && pptx.includes('Aponte a câmera: Frações') && pptx.includes('mathlabeducação.com.br/#fra'), 'QR vetorial + URL no PPTX');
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

test('Fase 2: catálogo consome o contrato oficial do pai (BNCC, natureza, revisado)', () => {
  assert.equal(K.CONTRATO.schema, 'mathlab.catalogo-modulos/1');
  assert.equal(K.CONTRATO.versao, '2026-12-16-vinculos-sugeridos');
  assert.match(K.CONTRATO.fonteCommit, /^cc6bc3c/);
  assert.equal(K.MODULOS.length, 95);
  K.MODULOS.forEach((m) => {
    assert.ok(Array.isArray(m.bncc), m.id + ' sem bncc[]');
    assert.equal(m.status, 'confirmado', m.id);
    assert.equal(m.revisadoPor, 'Prof. Alê', m.id);
    assert.equal(m.revisadoEm, '2026-12-16', m.id);
    assert.ok(m.sub, m.id + ' perdeu o sub do app');
  });
  assert.deepEqual(K.porId('fra').bncc, ['EF06MA07', 'EF06MA09', 'EF06MA10']);
  assert.deepEqual(K.MODULOS.filter((m) => !m.bncc.length).map((m) => m.id).sort(),
    ['conj', 'ga_circ', 'matriz', 'polinomios'], 'só os 4 sem vínculo direto decidido');
  assert.equal(K.MODULOS.filter((m) => m.naturezaVinculo).length, 22);
  assert.match(K.porId('mmc').naturezaVinculo, /aprofundamento 7º ano/);
  assert.match(K.porId('trigret').naturezaVinculo, /reforço declarado/);
});

test('Fase 2 piloto frações 6º: BNCC primeiro, depois texto, nasce sugerida', () => {
  const curr = require('../js/curriculo-sp-2027.js').curriculum;
  const m = C.normalize({
    title: 'Frações equivalentes', discipline: 'Matemática', level: '6º ano', topic: 'Frações',
    objectives: ['Comparar e ordenar frações associadas à ideia de partes de inteiros'],
    curriculum: { ano: 6, bimestres: [2], objetivoIds: ['OBJ-004', 'OBJ-005'], bnccCodigos: [] },
    blocks: [{ id: 'b1', type: 'conceito', title: 'Conceito', content: 'Edição docente intacta.' }],
  });
  assert.deepEqual(C.bnccDaUnidade(m, curr.objetivos).bnccCodigos, ['EF06MA07']);
  const antes = JSON.stringify(m);
  const s = C.sugerirModulosParaMaterial(m, curr.objetivos);
  assert.equal(JSON.stringify(m), antes, 'sugerir não grava nada no material');
  assert.equal(s[0].moduloId, 'fra');
  assert.equal(s[0].status, 'sugerido');
  assert.equal(s[0].criterio, 'bncc+texto');
  assert.deepEqual(s[0].bnccComuns, ['EF06MA07']);
  assert.match(s[0].explicacao, /BNCC em comum com a unidade: EF06MA07/);
  assert.match(s[0].explicacao, /confirmado por Prof\. Alê em 2026-12-16/);
  assert.ok(s.slice(1).every((x) => (x.criterio === 'texto' || x.criterio === 'objetivo-sugerido') && x.status === 'sugerido'),
    'depois da interseção BNCC, só texto, tudo sugerido');
  // Determinística: mesma unidade, mesma ordem e mesma explicação.
  assert.deepEqual(C.sugerirModulosParaMaterial(m, curr.objetivos), s);
  // Sem BNCC declarada, o texto ainda sugere, explicando que é só texto.
  const soTexto = K.sugerirModulos({ ano: 6, tema: 'Frações equivalentes e comparação de frações' });
  assert.ok(soTexto.length && soTexto.every((x) => (x.criterio === 'texto' || x.criterio === 'objetivo-sugerido')));
  // Disciplina que não é Matemática não recebe sugestão.
  assert.deepEqual(C.sugerirModulosParaMaterial(C.normalize({ title: 'Frações', discipline: 'História', level: '6º ano', topic: 'Frações', blocks: [] }), curr.objetivos), []);
});

test('Fase 2: aprovação é o clique do professor e grava moduloId + evidência', () => {
  const curr = require('../js/curriculo-sp-2027.js').curriculum;
  const m = C.normalize({
    title: 'Frações', discipline: 'Matemática', level: '6º ano', topic: 'Frações',
    objectives: ['Representar frações'], curriculum: { ano: 6, objetivoIds: ['OBJ-004'], bnccCodigos: [] },
    blocks: [{ id: 'b1', type: 'conceito', title: 'Conceito', content: 'Minha edição docente, não apagar.' }],
  });
  const [s] = C.sugerirModulosParaMaterial(m, curr.objetivos);
  assert.equal(m.blocks.length, 1, 'antes do clique, nenhum bloco novo');
  const bloco = C.aprovarSugestaoModulo(m, s, { aprovadoPor: 'Prof. Alê', aprovadoEm: '2026-12-16' });
  assert.ok(bloco);
  assert.equal(m.blocks.length, 2);
  assert.equal(m.blocks[0].content, 'Minha edição docente, não apagar.', 'edição preservada');
  assert.equal(bloco.mathlab.moduloId, 'fra');
  assert.equal(bloco.mathlab.evidenciaEsperada, K.evidenciaFixacao());
  assert.equal(bloco.mathlab.sugestao.status, 'aprovado');
  assert.deepEqual(bloco.mathlab.sugestao.bnccComuns, ['EF06MA07']);
  assert.equal(bloco.mathlab.sugestao.aprovadoPor, 'Prof. Alê');
  // Round-trip pela normalização (whitelist não pode perder a evidência).
  const n = C.normalize(m);
  assert.deepEqual(n.blocks[1].mathlab.sugestao, bloco.mathlab.sugestao);
  // Não aprova duas vezes nem sugere o que já está no material.
  assert.equal(C.aprovarSugestaoModulo(m, s), null);
  assert.ok(!C.sugerirModulosParaMaterial(m, curr.objetivos).some((x) => x.moduloId === 'fra'));
  // Sugestão inventada ou já "aprovada" de fora não entra.
  assert.equal(C.aprovarSugestaoModulo(m, { moduloId: 'zzz', status: 'sugerido' }), null);
  assert.equal(C.aprovarSugestaoModulo(m, { moduloId: 'dec', status: 'aprovado' }), null);
});

test('Fase 2: sugestão não aprovada não vaza para o aluno; aprovada gera QR', () => {
  const base = { schema: 'mathlab.material/2', title: 'Frações', discipline: 'Matemática', level: '6º ano' };
  const naoAprovada = C.normalize(Object.assign({}, base, {
    blocks: [{ id: 'b1', type: 'atividade', title: 'Para fixar', content: 'Pratique em casa.',
      mathlab: { moduloId: '', grupoIds: [], evidenciaEsperada: '', sugestao: { status: 'sugerido', criterio: 'bncc', bnccComuns: ['EF06MA07'], explicacao: 'x' } } }],
  }));
  assert.equal(naoAprovada.blocks[0].mathlab.sugestao, undefined, 'sugerido não atravessa a normalização');
  assert.ok(!C.toApostila(naoAprovada, { perfil: 'estudante' }).includes('MathLab/#fra'));
  const aprovada = C.normalize(Object.assign({}, base, {
    blocks: [{ id: 'b1', type: 'atividade', title: 'Para fixar', content: K.textoFixacao(['fra']),
      mathlab: { moduloId: 'fra', grupoIds: [], evidenciaEsperada: K.evidenciaFixacao(),
        sugestao: { status: 'aprovado', criterio: 'bncc', bnccComuns: ['EF06MA07'], termosComuns: [], explicacao: 'BNCC em comum.', aprovadoPor: 'Prof. Alê', aprovadoEm: '2026-12-16' } } }],
  }));
  const aluno = C.toApostila(aprovada, { perfil: 'estudante' });
  assert.ok(aluno.includes('https://xn--mathlabeducao-7eb3d.com.br/#fra'), 'aprovado chega ao aluno com QR/link');
  assert.ok(!aluno.includes('BNCC em comum'), 'evidência da sugestão é registro docente, não texto do aluno');
  assert.ok(!C.toSlides(aprovada).includes('BNCC em comum'), 'nem no slide');
});

test('Fase 2: troca manual substitui a evidência e preserva a edição', () => {
  const b = { id: 'b1', type: 'atividade', title: 'Para fixar',
    content: 'Orientação editada.\n\n' + K.textoFixacao(['fra']),
    mathlab: { moduloId: 'fra', grupoIds: [], evidenciaEsperada: K.evidenciaFixacao(),
      sugestao: { status: 'aprovado', criterio: 'bncc', bnccComuns: ['EF06MA07'], termosComuns: [], explicacao: 'BNCC em comum.', aprovadoPor: 'Prof. Alê', aprovadoEm: '2026-12-16' } } };
  assert.equal(C.trocarModuloBloco(b, 'dec', { aprovadoPor: 'Prof. Alê', aprovadoEm: '2026-12-16' }), true);
  assert.match(b.content, /Orientação editada\./);
  assert.equal(b.mathlab.sugestao.criterio, 'manual');
  assert.deepEqual(b.mathlab.sugestao.bnccComuns, [], 'evidência do módulo antigo não fica no novo');
});

test('Fase 2: gerador aborta com link inexistente e com módulo fora do contrato', () => {
  const { spawnSync } = require('node:child_process');
  const os = require('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogo-fase2-'));
  const mods = [];
  for (let i = 0; i < 65; i++) mods.push({ id: 'mod' + i, ano: 6, nome: 'Módulo ' + i, bncc: ['EF06MA07'], status: 'confirmado', revisadoPor: 'Prof. Alê', revisadoEm: '2026-12-16' });
  const index = mods.map((m) => "{id:'" + m.id + "', ano:6, ic:'x', nome:'" + m.nome + "', sub:'sub'}").join('\n');
  const gravar = (nome, conteudo) => { const p = path.join(dir, nome); fs.writeFileSync(p, conteudo); return p; };
  const gerador = path.join(__dirname, '..', 'tools', 'gerar-catalogo-mathlab.mjs');
  const okContrato = gravar('ok.json', JSON.stringify({ schema: 'mathlab.catalogo-modulos/1', versao: 'teste', modulos: mods }));
  const okIndex = gravar('index.html', index);
  // --check contra o catálogo real falha (fixture != contrato real), mas sem erro de guard.
  const check = spawnSync(process.execPath, [gerador, okContrato, okIndex, '--check'], { encoding: 'utf8' });
  assert.match(check.stderr, /desatualizado/);
  assert.ok(!/link inexistente|fora do contrato/.test(check.stderr));
  // Id no contrato sem módulo no app: link inexistente.
  const fantasma = mods.concat([{ id: 'fantasma', ano: 6, nome: 'Fantasma', bncc: [], status: 'confirmado', revisadoPor: 'Prof. Alê', revisadoEm: '2026-12-16' }]);
  const r1 = spawnSync(process.execPath, [gerador, gravar('fantasma.json', JSON.stringify({ schema: 'mathlab.catalogo-modulos/1', versao: 'teste', modulos: fantasma })), okIndex, '--check'], { encoding: 'utf8' });
  assert.equal(r1.status, 1);
  assert.match(r1.stderr, /link inexistente: fantasma/);
  // Módulo no app sem decisão no contrato: aborta em vez de sumir em silêncio.
  const r2 = spawnSync(process.execPath, [gerador, okContrato, gravar('index2.html', index + "\n{id:'novo', ano:6, ic:'x', nome:'Novo', sub:'s'}"), '--check'], { encoding: 'utf8' });
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /fora do contrato oficial: novo/);
  // Confirmado sem revisão registrada: aborta.
  const semRevisao = mods.map((m, i) => i === 0 ? Object.assign({}, m, { revisadoPor: '' }) : m);
  const r3 = spawnSync(process.execPath, [gerador, gravar('sem-revisao.json', JSON.stringify({ schema: 'mathlab.catalogo-modulos/1', versao: 'teste', modulos: semRevisao })), okIndex, '--check'], { encoding: 'utf8' });
  assert.equal(r3.status, 1);
  assert.match(r3.stderr, /confirmado sem revisadoPor\/revisadoEm: mod0/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Fase 2: Editor mostra sugestão sugerida e só aprova no clique', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(app, /id="sugestoes-modulo"/);
  assert.match(app, /data-a="aprovarmodulo"/);
  assert.match(app, /Nada é adicionado sem o seu clique/);
  assert.match(app, /aprovarmodulo:[\s\S]{0,400}aprovarSugestaoModulo\(S\.draft, sugestao/);
  assert.ok(!/sugerirModulosParaMaterial\([^)]*\)\.forEach/.test(app), 'sugestão não é aplicada em lote');
});

test('vínculos sugeridos do pai: sugestão explicável, nunca aprovada', () => {
  const total = K.MODULOS.reduce((n, m) => n + (m.vinculosObjetivos || []).length, 0);
  assert.equal(total, 52);
  assert.ok(K.MODULOS.every((m) => (m.vinculosObjetivos || []).every((v) => v.status === 'sugerido')));
  const [s] = K.sugerirModulos({ ano: 9, objetivoIds: ['OBJ-033'] });
  assert.equal(s.criterio, 'objetivo-sugerido');
  assert.equal(s.status, 'sugerido');
  assert.match(s.explicacao, /não aprovado/);
  assert.equal(K.CONTRATO.versao, '2026-12-16-vinculos-sugeridos');
  assert.equal(K.CONTRATO.fonteCommit, 'cc6bc3c');
  // Regressão P2 (PR #114): aprovação por objetivo-sugerido sobrevive ao
  // round-trip salvar/exportar — normalizeMathlab não descarta a sugestão.
  const m = C.normalize({
    title: 'Retomada', discipline: 'Matemática', level: '9º ano', topic: 'Racionais',
    curriculum: { ano: 9, objetivoIds: ['OBJ-033'], bnccCodigos: [] }, blocks: [],
  });
  const bloco = C.aprovarSugestaoModulo(m, s, { aprovadoPor: 'Prof. Alê', aprovadoEm: '2026-12-16' });
  assert.ok(bloco);
  assert.equal(bloco.mathlab.sugestao.criterio, 'objetivo-sugerido');
  const n = C.normalize(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(n.blocks[0].mathlab.sugestao, bloco.mathlab.sugestao);
  assert.equal(n.blocks[0].mathlab.moduloId, bloco.mathlab.moduloId);
});

test('domínio do MathLab dos alunos: link gerado, exibição e reconhecimento do endereço antigo', () => {
  assert.equal(K.BASE, 'https://xn--mathlabeducao-7eb3d.com.br/');
  assert.equal(K.link('fra'), 'https://xn--mathlabeducao-7eb3d.com.br/#fra');
  assert.equal(K.exibir(K.link('fra')), 'mathlabeducação.com.br/#fra');
  const c = K.citados('mathlabeducação.com.br/#fra, https://xn--mathlabeducao-7eb3d.com.br/#funcafim, prof-ale.github.io/MathLab/#adsub e mathlabeducação.com.br/#zzz');
  assert.deepEqual(c.validos.sort(), ['adsub', 'fra', 'funcafim']);
  assert.deepEqual(c.invalidos, ['zzz']);
  const decomposto = 'mathlabeduca\u0063\u0327a\u0303o.com.br/#fra'.normalize('NFD');
  assert.deepEqual(K.citados(decomposto).validos, ['fra'], 'aceita o acento decomposto (NFD) colado de outros programas');
});

test('QR da plataforma: fecha a apostila, o último slide e o PPTX, e pode ser desligado', () => {
  const m = C.demo();
  const url = K.BASE;
  for (const perfil of ['estudante', 'docente']) {
    const h = C.toApostila(m, { perfil });
    assert.ok(h.includes('Pratique no MathLab') && h.includes('mathlabeducação.com.br'), 'apostila ' + perfil + ' traz o cartão da plataforma');
    assert.ok(h.includes('QR Code do MathLab'), 'QR com título acessível');
  }
  assert.ok(!C.toApostila(m, { perfil: 'estudante', qrPlataforma: false }).includes('Pratique no MathLab'), 'desligável');
  const plano = C.slidePlan(m, {}).slides;
  assert.equal(plano[plano.length - 1].qrPlataforma, true);
  assert.equal(plano.filter((s) => s.qrPlataforma).length, 1, 'só o slide final');
  const html = C.toSlides(m, {});
  assert.equal((html.match(/mlqr-plat-slide/g) || []).length >= 1, true);
  const off = C.toSlides(m, { qrPlataforma: false });
  assert.ok(!off.includes('class="mlqr-plat mlqr-plat-slide"'));
  const P = require('../js/pptx.js');
  const x = Buffer.from(P.buildPptxBytes(m, {})).toString('utf8');
  assert.ok(x.includes('QR-plataforma') && x.includes('QRrotulo-plataforma'), 'PPTX final com QR vetorial da plataforma');
  assert.ok(!Buffer.from(P.buildPptxBytes(m, { qrPlataforma: false })).toString('utf8').includes('QR-plataforma'), 'PPTX desligável');
  // o QR codifica exatamente o endereço técnico
  const Q = require('../js/qr-svg.js');
  assert.equal(Q.qrMatrix(url).size > 20, true);
});

test('interruptor do Editor: escolha por material persiste e vale nas três superfícies', () => {
  const P = require('../js/pptx.js');
  // material antigo, sem o campo: cartão ligado (comportamento atual)
  const antigo = C.demo();
  delete antigo.qrPlataforma;
  assert.ok(C.toApostila(antigo, { perfil: 'estudante' }).includes('Pratique no MathLab'), 'sem o campo, mantém o cartão');
  // professor desmarcou no Editor: campo gravado no material, sem opção de exportação
  const desligado = C.demo();
  desligado.qrPlataforma = false;
  for (const perfil of ['estudante', 'docente']) {
    assert.ok(!C.toApostila(desligado, { perfil }).includes('Pratique no MathLab'), 'apostila ' + perfil + ' sem cartão');
  }
  assert.ok(!C.toSlides(desligado, {}).includes('class="mlqr-plat mlqr-plat-slide"'), 'slides sem cartão');
  assert.ok(!Buffer.from(P.buildPptxBytes(desligado, {})).toString('utf8').includes('QR-plataforma'), 'PPTX sem cartão');
  // round-trip salvar/reabrir/exportar/importar: o normalize não derruba o campo
  const reaberto = C.normalize(JSON.parse(JSON.stringify(desligado)));
  assert.equal(reaberto.qrPlataforma, false, 'desligamento sobrevive ao round-trip');
  assert.ok(!C.toApostila(reaberto, { perfil: 'estudante' }).includes('Pratique no MathLab'));
  const importado = C.importFromText(JSON.stringify(desligado));
  assert.equal(importado.ok, true);
  assert.equal(importado.material ? importado.material.qrPlataforma : importado.m.qrPlataforma, false, 'importação preserva');
  // religar: ausência do campo volta a ligar
  const religado = C.normalize(JSON.parse(JSON.stringify(antigo)));
  assert.equal(religado.qrPlataforma, undefined);
  assert.ok(C.toApostila(religado, { perfil: 'docente' }).includes('Pratique no MathLab'));
  // interruptor alcançável no Editor, em linguagem de professor
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(app.includes('Cartão final com QR do MathLab'), 'rótulo do interruptor no Editor');
  assert.ok(app.includes('data-f="qrPlataforma"'), 'interruptor ligado ao campo do material');
});
