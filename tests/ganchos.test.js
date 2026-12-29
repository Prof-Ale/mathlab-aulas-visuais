// Ganchos de aulas dinâmicas (Fase 1): modelo, saídas e perda silenciosa.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');
const Livro = require('../js/livro.js');

const materialCom = (blocos) => C.normalize({
  title: 'Aula com gancho', discipline: 'Matemática', level: '8º ano',
  blocks: blocos.concat([{ type: 'conceito', title: 'Conceito', content: 'Definição depois do gancho.' }]),
});

test('exemplos: três ganchos originais, em rascunho, com dados fictícios e visual gerado', () => {
  const ex = C.ganchosExemplo();
  assert.equal(ex.length, 3);
  for (const b of ex) {
    assert.equal(b.type, 'problematizacao');
    assert.equal(b.gancho.status, 'rascunho', 'exemplo nunca nasce aprovado');
    assert.equal(b.gancho.dadosFicticios, true);
    assert.ok(b.gancho.pergunta && b.gancho.cena && b.gancho.dados && b.gancho.revelacao && b.gancho.ponteConceito);
    assert.ok(b.gancho.opcoes.length >= 3);
    const svg = C.ganchoVisualSvg(b.gancho);
    assert.match(svg, /<svg/);
    assert.match(svg, /<desc>/, 'visual gerado tem descrição acessível');
    assert.doesNotMatch(svg, /<script|onclick=/i);
  }
  assert.match(C.ganchoVisualSvg(ex[0].gancho), /empate: 10/, 'gráfico de retas marca o empate em 10 entregas');
  assert.match(C.ganchoVisualSvg(ex[1].gancho), /25 de 100/, 'barra de 100 mostra o preço final de 25');
  assert.match(C.ganchoVisualSvg(ex[2].gancho), /9 m por 3 m/);
});

test('ida e volta: salvar, exportar JSON e reimportar preserva o gancho inteiro', () => {
  const m = materialCom(C.ganchosExemplo().slice(0, 1));
  assert.equal(m.contractVersion, '2.5');
  const json = JSON.stringify(m);
  const volta = C.normalize(JSON.parse(json));
  assert.deepEqual(volta.blocks[0].gancho, m.blocks[0].gancho);
  const imp = C.importFromText('```json\n' + json + '\n```');
  assert.equal(imp.ok, true);
  assert.deepEqual(imp.material.blocks[0].gancho, m.blocks[0].gancho);
});

test('importação: gancho aprovado volta para rascunho e avisa; fora da problematização é ignorado e avisa', () => {
  const ex = C.ganchosExemplo()[0];
  ex.gancho.status = 'aprovado';
  const m = materialCom([ex]);
  const imp = C.importFromText(JSON.stringify(m));
  assert.equal(imp.material.blocks[0].gancho.status, 'rascunho');
  assert.ok(imp.warnings.some((w) => /voltou para rascunho/.test(w)));
  const fora = C.importFromText(JSON.stringify({
    title: 'X', blocks: [{ type: 'conceito', title: 'C', content: 'x', gancho: C.ganchosExemplo()[0].gancho }],
  }));
  assert.equal(fora.material.blocks[0].gancho, undefined);
  assert.ok(fora.warnings.some((w) => /fora de um bloco de problematização/.test(w)));
});

test('material antigo sem gancho continua igual e sem campo novo', () => {
  const antigo = C.normalize({ title: 'Antigo', blocks: [{ type: 'problematizacao', title: 'Abertura', content: 'Pergunta antiga.' }] });
  assert.equal(antigo.blocks[0].gancho, undefined);
  assert.equal(antigo.contractVersion, '2.4');
  assert.match(C.toApostila(antigo, { perfil: 'estudante' }), /Pergunta antiga/);
  assert.equal(C.slidePlan(antigo).slides.filter((s) => s.ganchoMomento).length, 0);
});

test('slides: três momentos, revelação só no terceiro', () => {
  const m = materialCom(C.ganchosExemplo().slice(0, 1));
  const plan = C.slidePlan(m);
  const momentos = plan.slides.filter((s) => s.ganchoMomento);
  assert.deepEqual(momentos.map((s) => s.ganchoMomento), [1, 2, 3]);
  assert.match(momentos[0].content, /Qual plano compensa/);
  assert.doesNotMatch(momentos[0].content + momentos[1].content, /empate|R\$ 100/, 'resposta fora dos dois primeiros slides');
  assert.match(momentos[1].content, /Faça sua aposta|Plano A sempre/);
  assert.match(momentos[2].content, /Revelação|Testando casos/);
  assert.match(momentos[2].svg, /empate: 10/);
  const html = C.toSlides(m);
  assert.match(html, /Gancho de aula/);
});

test('apostila do aluno: aposta sem revelação, sem erro alvo e sem condução; docente vê tudo', () => {
  const m = materialCom(C.ganchosExemplo().slice(0, 1));
  const aluno = C.toApostila(m, { perfil: 'estudante' });
  assert.match(aluno, /Minha aposta/);
  assert.match(aluno, /Dados fictícios/);
  assert.doesNotMatch(aluno, /Testando casos|Erro alvo|Condução do professor|empate: 10/);
  const docente = C.toApostila(m, { perfil: 'docente' });
  assert.match(docente, /Revelação, só depois da aposta/);
  assert.match(docente, /Erro alvo/);
  assert.match(docente, /empate: 10/);
});

test('livro do aluno traz a aposta e não vaza a revelação', () => {
  const m = materialCom(C.ganchosExemplo().slice(1, 2));
  const livro = Livro.compileBook([m]);
  assert.equal(livro.ok, true);
  assert.match(livro.html, /Minha aposta/);
  assert.doesNotMatch(livro.html, /Preço final: R\$ 25|Erro alvo/);
  const md = Livro.compileBookMarkdown([m]);
  assert.match(md.markdown, /Minha aposta/);
  assert.doesNotMatch(md.markdown, /Preço final/);
});

test('reparo sem gancho preserva o gancho existente', () => {
  const m = materialCom(C.ganchosExemplo().slice(0, 1));
  const id = m.blocks[0].id;
  const reparo = JSON.stringify({ schema: C.REPAIR_SCHEMA, blocks: [{ id, type: 'problematizacao', title: 'Título reparado', content: 'Texto reparado.' }], limitations: [], notes: '' });
  const r = C.applyRepair(m, reparo);
  assert.equal(r.ok, true);
  assert.deepEqual(r.material.blocks[0].gancho, m.blocks[0].gancho);
});

test('hash de revisão muda quando o gancho muda', () => {
  const a = materialCom(C.ganchosExemplo().slice(0, 1));
  const b = C.clone(a);
  b.blocks[0].gancho.pergunta = 'Outra pergunta?';
  assert.notEqual(C.hashConteudo(a), C.hashConteudo(b));
  const diff = C.diffMaterialBlocks(a, b);
  assert.ok(diff.some((d) => d.kind === 'altered'));
});

test('whitelist: campo inventado no gancho não atravessa a normalização', () => {
  const g = C.normalizeGancho(Object.assign({}, C.ganchosExemplo()[0].gancho, { campoInventado: 'x', visual: { kind: 'grafico-retas', parametros: { linhas: [{ rotulo: 'A', fixo: 1, taxa: 2, segredo: 'y' }] } } }));
  assert.equal(g.campoInventado, undefined);
  assert.equal(g.visual.parametros.linhas[0].segredo, undefined);
});

test('editor: campos guiados, prévia e exemplos estão ligados na interface', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(app, /ganchoEditorHtml/);
  assert.match(app, /addganchoexemplo/);
  assert.match(app, /gamificacao\.ativa/);
  assert.match(app, /Prévia do gancho/);
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'styles.css'), 'utf8');
  assert.match(css, /\.gancho-box/);
  assert.match(css, /@media\(max-width:700px\)\{\.gancho-box/);
});

test('schema do contrato declara o gancho', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'schema', 'mathlab.material.2.schema.json'), 'utf8'));
  assert.ok(schema.$defs.gancho);
  assert.equal(schema.$defs.block.properties.gancho.$ref, '#/$defs/gancho');
});

test('PPTX: os três momentos do gancho entram pelo plano de slides', () => {
  const P = require('../js/pptx.js');
  const m = materialCom(C.ganchosExemplo().slice(0, 1));
  const xml = Buffer.from(P.buildPptxBytes(m, {})).toString('utf8');
  assert.match(xml, /Qual plano compensa/);
  assert.match(xml, /Faça sua aposta/);
  assert.match(xml, /Revelação/);
  assert.match(xml, /Ponte para o conceito/);
});

test('regressão P2: SVG de revelação fora do aluno até o terceiro momento', () => {
  const b = C.ganchosExemplo()[0];
  b.svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 40"><text x="5" y="25">REVELACAO-SECRETA</text></svg>';
  b.gancho.visual = { kind: 'svg', descricao: 'Gráfico da resposta', textoAlternativo: 'Gráfico da resposta', parametros: {} };
  const m = materialCom([b]);
  const momentos = C.slidePlan(m).slides.filter((s) => s.ganchoMomento);
  assert.doesNotMatch(momentos[0].svg + momentos[1].svg, /REVELACAO-SECRETA/);
  assert.match(momentos[2].svg, /REVELACAO-SECRETA/);
  assert.doesNotMatch(C.toSlides(m).split('Revelação')[0], /REVELACAO-SECRETA/);
  assert.doesNotMatch(C.toApostila(m, { perfil: 'estudante' }), /REVELACAO-SECRETA/);
  assert.match(C.toApostila(m, { perfil: 'docente' }), /REVELACAO-SECRETA/);
  const livro = Livro.compileBook([m]);
  assert.doesNotMatch(livro.html, /REVELACAO-SECRETA/);
  const md = Livro.compileBookMarkdown([m], { inlineFigures: true });
  assert.doesNotMatch(md.markdown, new RegExp(Buffer.from('REVELACAO-SECRETA').toString('base64').slice(0, 12)));
  assert.equal(md.files.length, 0);
});

test('regressão P2: imagem de revelação fora da apostila e do livro do aluno', () => {
  const b = C.ganchosExemplo()[0];
  b.image = { mime: 'image/png', data: 'aGVsbG8=', alt: 'IMAGEM-SECRETA' };
  b.gancho.visual = { kind: 'imagem', descricao: 'Foto da resposta', textoAlternativo: 'Foto da resposta', parametros: {} };
  const m = materialCom([b]);
  assert.doesNotMatch(C.toApostila(m, { perfil: 'estudante' }), /IMAGEM-SECRETA|aGVsbG8=/);
  assert.match(C.toApostila(m, { perfil: 'docente' }), /IMAGEM-SECRETA/);
  assert.doesNotMatch(Livro.compileBook([m]).html, /IMAGEM-SECRETA|aGVsbG8=/);
});

test('regressão P2: visual gerado novo ganha parâmetros editáveis e gera desenho', () => {
  for (const kind of ['grafico-retas', 'barra-100', 'quadriculado']) {
    const g = C.ganchoVazio();
    g.visual.kind = kind;
    g.visual.parametros = {};
    const n = C.normalizeGancho(g);
    assert.ok(Object.keys(n.visual.parametros).length > 0, kind + ' com parâmetros iniciais');
    assert.match(C.ganchoVisualSvg(n), /<svg/, kind + ' gera visual sem edição prévia');
  }
  const editado = C.ganchosExemplo()[0].gancho;
  editado.visual.parametros.linhas[0].fixo = 90;
  editado.visual.parametros.linhas[0].taxa = 2;
  const n2 = C.normalizeGancho(editado);
  assert.equal(n2.visual.parametros.linhas[0].fixo, 90);
  assert.match(C.ganchoVisualSvg(n2), /empate: 11,25/);
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(app, /data-gancho-num/);
  assert.match(app, /addganchovisual/);
  assert.match(app, /Número inválido no visual do gancho/);
  assert.match(app, /ganchoParametrosPadrao\(el\.value\)/);
});

test('regressão P2: diff de revisão mostra os campos do gancho alterado', () => {
  const a = materialCom(C.ganchosExemplo().slice(0, 1));
  const b = C.clone(a);
  b.blocks[0].gancho.pergunta = 'Pergunta nova para a turma?';
  b.blocks[0].gancho.visual.parametros.linhas[0].taxa = 7;
  const diff = C.diffMaterialBlocks(a, b).find((d) => d.kind === 'altered');
  assert.ok(diff);
  assert.match(diff.before, /Qual plano compensa/);
  assert.match(diff.after, /Pergunta nova para a turma/);
  assert.match(diff.before, /linha Plano A: fixo 40, taxa 6/);
  assert.match(diff.after, /linha Plano A: fixo 40, taxa 7/);
  assert.notEqual(diff.before, diff.after);
});

test('regressão P2: imagem de revelação entra nos slides e no PPTX só no terceiro momento', () => {
  const P = require('../js/pptx.js');
  const png1x1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  const b = C.ganchosExemplo()[0];
  b.image = { mime: 'image/png', data: png1x1, alt: 'IMAGEM-REVELACAO' };
  b.gancho.visual = { kind: 'imagem', descricao: 'Foto da resposta', textoAlternativo: 'Foto da resposta', parametros: {} };
  const m = materialCom([b]);
  const momentos = C.slidePlan(m).slides.filter((s) => s.ganchoMomento);
  assert.equal(momentos[0].image, undefined);
  assert.equal(momentos[1].image, undefined);
  assert.equal(momentos[2].image.alt, 'IMAGEM-REVELACAO');
  const slides = C.toSlides(m);
  assert.doesNotMatch(slides.split('Revelação')[0], /IMAGEM-REVELACAO/);
  assert.match(slides, /data:image\/png;base64,iVBORw0KGgo/);
  const pptx = Buffer.from(P.buildPptxBytes(m, {})).toString('latin1');
  assert.match(pptx, /ppt\/media\/image\d+\.png/);
  assert.match(pptx, /ContentType="image\/png"/);
});

test('regressão P2: gráfico de retas mantém valores negativos dentro do desenho', () => {
  const g = C.ganchosExemplo()[0].gancho;
  g.visual.parametros = {
    rotuloX: 'meses', rotuloY: 'saldo', xMax: 12,
    linhas: [
      { rotulo: 'Plano A', fixo: -100, taxa: 10 },
      { rotulo: 'Plano B', fixo: 20, taxa: -5 },
    ],
  };
  const svg = C.ganchoVisualSvg(g);
  assert.match(svg, /empate: 8/);
  assert.match(svg, />-\d/);
  const coords = Array.from(svg.matchAll(/\b(?:y1|y2|cy)="(-?[\d.]+)"/g)).map((x) => Number(x[1]));
  assert.ok(coords.length > 0);
  assert.ok(coords.every((y) => y >= 0 && y <= 440), 'todas as coordenadas y dentro do viewBox: ' + coords.join(','));
});

test('regressão P2: trocar a imagem de revelação muda hash e aparece no diff', () => {
  const b = C.ganchosExemplo()[0];
  b.image = { mime: 'image/png', data: 'aGVsbG8=', alt: 'Foto A' };
  b.gancho.visual = { kind: 'imagem', descricao: 'Foto da resposta', textoAlternativo: 'Foto da resposta', parametros: {} };
  const a = materialCom([b]);
  const c = C.clone(a);
  c.blocks[0].image = { mime: 'image/png', data: 'd29ybGQ=', alt: 'Foto A' };
  assert.notEqual(C.hashConteudo(a), C.hashConteudo(c));
  const diff = C.diffMaterialBlocks(a, c).find((d) => d.kind === 'altered');
  assert.ok(diff);
  assert.match(diff.before, /Imagem de revelação do gancho/);
  assert.notEqual(diff.before, diff.after);
});

test('regressão P2: hash de material legado sem gancho não muda', () => {
  const m = C.normalize({ title: 'Legado', blocks: [{ type: 'conceito', title: 'C', content: 'Texto.', svg: '', callout: null }] });
  const base = JSON.stringify({
    t: m.title, o: m.objectives, q: m.prerequisites, l: m.limitations, r: m.references,
    b: m.blocks.map((b) => [b.type, b.title, b.content, b.svg, b.callout]),
    p: (() => { const q = m.poster || {}; return [q.title, q.subtitle, q.mascot, q.sections, q.goldTip, q.didYouKnow, q.attention, q.summary]; })(),
    c: undefined, k: undefined,
  });
  let h = 0x811c9dc5;
  for (let i = 0; i < base.length; i++) { h ^= base.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  assert.equal(C.hashConteudo(m), h.toString(16).padStart(8, '0'));
});

test('regressão P2: schema só permite gancho no bloco problematizacao', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'schema', 'mathlab.material.2.schema.json'), 'utf8'));
  const regra = schema.$defs.block.allOf[0];
  assert.equal(regra.if.properties.type.const, 'problematizacao');
  assert.deepEqual(regra.else, { not: { required: ['gancho'] } });
});

test('regressão visual: tokens do gancho cobrem escuro do sistema e prévia docente nasce recolhida', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'styles.css'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  // Claro, escuro do sistema, claro manual e escuro manual: 4 conjuntos.
  assert.equal((css.match(/--gancho-bg:/g) || []).length, 4, 'token do gancho nos quatro temas');
  assert.match(css, /@media \(prefers-color-scheme: dark\)\{[^}]*--gancho-bg:#17243d/s, 'escuro do sistema pinta o gancho');
  assert.match(css, /\.mlgancho\{[^}]*background:var\(--gancho-bg\)/, 'caixa usa o token, sem regra só para data-theme');
  assert.doesNotMatch(css, /\.gancho-preview:focus-within/, 'sem contorno duplo de foco na caixa inteira');
  assert.match(css, /\.mlgancho-pergunta\{font-family:"Fredoka"/, 'pergunta é a protagonista tipográfica');
  assert.match(css, /\.mlgancho \.fig svg \{ min-width: 560px; \}/, 'SVG rola no celular em vez de encolher ilegível');
  assert.match(app, /<details class="gancho-docente">/, 'revelação recolhida por padrão na prévia');
  assert.doesNotMatch(app, /gancho-docente" open/, 'prévia docente nunca nasce aberta');
  const html = C.ganchoHtml(C.ganchosExemplo()[0], 'docente');
  assert.match(html, /class="fig" tabindex="0" role="region"/, 'figura rolável alcançável pelo teclado');
});
