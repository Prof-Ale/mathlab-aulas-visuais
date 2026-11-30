'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');
const P = require('../js/pptx.js');
const LV = require('../js/livro.js');

const MD = '# Frações no dia a dia\nDisciplina: Matemática\nEtapa: 6º ano\n\n## Pergunta inicial\nUma pizza tem 8 fatias.\n\n## Conceito de fração\nParte de um todo.\n\n## Exemplo\n3/8 da pizza.\n\n## Exercícios\n1. a\n2. b\n\n## Gabarito\n1. x\n2. y\n';

test('fromMarkdown cria material válido sem biblioteca nem apostila', () => {
  const r = C.fromMarkdown(MD);
  assert.equal(r.ok, true);
  assert.equal(r.material.title, 'Frações no dia a dia');
  assert.equal(r.material.discipline, 'Matemática');
  assert.equal(r.material.level, '6º ano');
  assert.deepEqual(r.material.blocks.map((b) => b.type), ['problematizacao', 'conceito', 'exemplo', 'exercicios', 'gabarito']);
  assert.ok(!r.material.blocks.some((b) => /Disciplina:/.test(b.content)), 'cabeçalho não vaza para o conteúdo');
});

test('fromMarkdown nunca marca revisão como aprovada e avisa quando falta título', () => {
  const r = C.fromMarkdown('## Conceito\nTexto');
  assert.equal(r.ok, true);
  assert.equal(r.material.title, 'Sem título');
  assert.ok(r.warnings.some((w) => /Sem "# Título"/.test(w)));
  assert.equal(r.material.revisao.aprovado, false);
});

test('fromMarkdown rejeita texto vazio e texto sem conteúdo', () => {
  assert.equal(C.fromMarkdown('').ok, false);
  assert.equal(C.fromMarkdown('   \n ').ok, false);
  assert.equal(C.fromMarkdown('# Só título').ok, false);
});

test('fromMarkdown separa SVG em seção própria e ignora seção vazia com aviso', () => {
  const r = C.fromMarkdown('# T\n## Figura\n<svg viewBox="0 0 10 10"><rect width="5" height="5"/></svg>\n## Vazia\n\n## Conceito\nok');
  assert.equal(r.ok, true);
  assert.equal(r.material.blocks.length, 2);
  assert.equal(r.material.blocks[0].type, 'visual');
  assert.ok(r.material.blocks[0].svg.startsWith('<svg'));
  assert.ok(r.warnings.some((w) => /Vazia/.test(w)));
});

test('fromMarkdown não confunde # dentro de bloco de código com título', () => {
  const r = C.fromMarkdown('# T\n## Exemplo\n```\n## não é seção\n```\nfim');
  assert.equal(r.material.blocks.length, 1);
});

test('material do zero gera slides com gabarito opcional', () => {
  const m = C.fromMarkdown(MD).material;
  const sem = C.slidePlan(m, { gabarito: false }).slides;
  const com = C.slidePlan(m, { gabarito: true }).slides;
  assert.ok(sem.length >= 4);
  assert.ok(com.length > sem.length);
  assert.match(C.toSlides(m), /Frações no dia a dia/);
});

test('material do zero vira arquivo .pptx válido (zip com slides)', () => {
  const bytes = P.buildPptxBytes(C.fromMarkdown(MD).material, { gabarito: false });
  assert.equal(bytes[0], 0x50); assert.equal(bytes[1], 0x4b);
  const txt = Buffer.from(bytes).toString('latin1');
  assert.ok(txt.includes('ppt/slides/slide1.xml'));
});

test('capítulos do zero entram no livro junto com outros materiais', () => {
  const a = C.fromMarkdown(MD).material;
  const b = C.fromMarkdown('# Capítulo dois\n## Conceito\nOutro texto.').material;
  const r = LV.compileBook([a, b], { title: 'Meu livro' });
  assert.equal(r.ok, true);
  assert.equal(r.chapters, 2);
  assert.match(r.html, /Capítulo dois/);
});

test('autoFontSize cresce para texto curto e encolhe para texto longo, dentro de limites', () => {
  const curto = P.autoFontSize([{ kind: 'para', text: 'Uma frase.' }], 11092000, 5050000);
  const longo = P.autoFontSize(Array.from({ length: 14 }, () => ({ kind: 'bullet', text: 'Item de lista com texto razoavelmente longo para ocupar espaço na linha do slide.' })), 11092000, 5050000);
  assert.ok(curto >= 2400 && curto <= 2800, 'curto ' + curto);
  assert.ok(longo < curto && longo >= 1400, 'longo ' + longo);
});

test('listas numeradas não ganham marcador duplicado e o XML usa spcAft válido', () => {
  const lines = P.mdToLines('1. primeiro\n- ponto');
  assert.equal(lines[0].kind, 'num');
  assert.equal(lines[1].kind, 'bullet');
  const bytes = P.buildPptxBytes(C.fromMarkdown('# T\n## Exercícios\n1. primeiro\n2. segundo').material, {});
  // o XML fica dentro do zip sem compressão (store): procura o texto cru
  const txt = Buffer.from(bytes).toString('utf8');
  assert.ok(!/spcAft="\d+"/.test(txt), 'spcAft como atributo é inválido no OOXML');
  assert.ok(/<a:spcAft><a:spcPts val="\d+"\/><\/a:spcAft>/.test(txt));
});

test('capa editorial preenche o miolo com a trilha do material', () => {
  const html = C.renderCleanCover(C.fromMarkdown(MD).material);
  assert.match(html, /mlclean-trilha/);
  assert.match(html, /Conceito de fração/);
  assert.ok(!/mlclean-trilha[\s\S]*Gabarito[\s\S]*<\/ol>/.test(html), 'gabarito não aparece na capa');
  const poucos = C.renderCleanCover(C.fromMarkdown('# T\n## Conceito\nx').material);
  assert.ok(!/mlclean-trilha"/.test(poucos));
});

test('app expõe Apresentação e capítulo avulso sem exigir biblioteca', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(app, /\['apresentacao', '🎞️ Slides e vídeo'\]/);
  assert.match(app, /bookaddmd/);
  assert.match(app, /apresppt/);
});

test('capa com arte anexada não recebe trilha (a capa tem de caber em uma folha A4)', () => {
  const m = C.fromMarkdown(MD).material;
  m.poster = Object.assign({}, m.poster, { coverArt: 'data:image/png;base64,iVBORw0KGgo=' });
  const html = C.renderCleanCover(m);
  if (/mlclean-art/.test(html)) assert.ok(!/<nav class="mlclean-trilha"/.test(html));
  const sem = C.renderCleanCover(C.fromMarkdown(MD).material);
  assert.ok(((sem.split('mlclean-trilha"')[1] || '').split('</ol>')[0].match(/<li>/g) || []).length <= 8);
});

test('pedido para a IA muda com estilo, DUA e personagem', () => {
  const base = { discipline: 'História', level: '8º ano', topic: 'Revolução Francesa' };
  const lud = C.buildRequestText(Object.assign({ estilo: 'ludico', personagem: 'sim' }, base));
  assert.match(lud, /Estilo da apostila \(Lúdico\)/);
  assert.match(lud, /2 exemplos concretos/);
  assert.match(lud, /avatar do Prof\. Alê/);
  assert.match(lud, /Inclusão \(DUA\) nos exercícios/);
  const aca = C.buildRequestText(Object.assign({ estilo: 'academico', personagem: 'nao', inclusivo: false }, base));
  assert.match(aca, /Acadêmico e profissional/);
  assert.match(aca, /não use personagem/i);
  assert.doesNotMatch(aca, /Inclusão \(DUA\)/);
  assert.match(C.buildRequestText(base), /Estilo da apostila \(Equilibrado\)/);
});

test('saídas ao aluno não trazem frases de marca nem estado de validação', () => {
  const m = C.normalize(C.demo());
  const capa = C.renderCleanCover(m);
  assert.doesNotMatch(capa, /Autoria Docente|Ensino Visual|Material de Apoio Pedagógico|Rascunho|aguarda/i);
  assert.doesNotMatch(C.toApostila(m), /validado e conferido|deve ser conferido e validado/i);
});

test('tela Criar tem estilo, DUA, personagem e personalizar recolhível', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  for (const k of ['estiloHtml', 'crinclusivo', 'details class="personalizar"', 'Gerar pedido para a IA', 'cr-steps']) assert.ok(app.includes(k), k);
});

test('fromMarkdown gera ids de bloco estáveis entre chamadas', () => {
  const md = '# T\n## Conceito\nTexto um.\n## Exemplo\nTexto dois.';
  const a = C.fromMarkdown(md).material.blocks.map((b) => b.id);
  const b = C.fromMarkdown(md).material.blocks.map((b) => b.id);
  assert.deepStrictEqual(a, b);
  assert.strictEqual(new Set(a).size, a.length);
});
