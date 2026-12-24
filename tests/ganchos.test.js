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
