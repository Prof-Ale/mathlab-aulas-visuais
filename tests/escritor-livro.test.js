'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const E = require('../js/escritor-livro.js');

test('cria e normaliza projeto mathlab.book/1 com limites sãos', () => {
  const p = E.normalizeProject({ meta: { title: 'X', pagesTarget: 99999, batchWords: 10, type: 'zzz' } });
  assert.equal(p.schema, 'mathlab.book/1');
  assert.equal(p.meta.pagesTarget, 2000);
  assert.equal(p.meta.batchWords, 400);
  assert.equal(p.meta.type, 'didatico');
  assert.deepEqual(E.normalizeProject(null).chapters, []);
});

test('sem capítulos, o plano começa pelo esqueleto; com pesquisa pendente, inclui pesquisa', () => {
  const p = E.createProject({ meta: { title: 'Livro' } });
  p.research.push({ id: 'f1', question: 'Qual a norma?', source: '', url: '', notes: '', status: 'pendente' });
  const q = E.planBatches(p);
  assert.deepEqual(q.batches.map((b) => b.kind), ['esqueleto', 'pesquisa']);
});

test('seção grande é dividida em lotes do tamanho configurado (obra de 500 páginas)', () => {
  const p = E.exampleProject();
  p.meta.batchWords = 1000;
  p.chapters = [E.emptyChapter('Capítulo longo')];
  p.chapters[0].sections = [E.emptySection('Seção longa')];
  p.chapters[0].sections[0].targetWords = 4500;
  p.research = [];
  const q = E.planBatches(p);
  assert.equal(q.batches.length, 5);
  assert.ok(q.batches.every((b) => b.kind === 'secao'));
  assert.match(q.batches[4].title, /parte 5\/5/);
  assert.match(q.batches[0].prompt, /parte 1 de 5/);
});

test('prompt de seção carrega voz, Bíblia, fontes e contrato de saída, sem inventar referência', () => {
  const p = E.exampleProject();
  p.research.push({ id: 'f2', question: '', source: 'BNCC, MEC, 2018', url: '', notes: '', status: 'verificada' });
  const q = E.planBatches(p);
  const batch = q.batches.find((b) => b.kind === 'secao');
  for (const k of ['VOZ DO AUTOR', 'BÍBLIA DA OBRA', '[F1] BNCC', '[VERIFICAR', 'MATHLAB_BLOCO', 'resumo-continuidade', 'Destino: Claude']) {
    assert.ok(batch.prompt.includes(k), k);
  }
});

test('importa resposta com marcadores, junta à seção e guarda resumo de continuidade', () => {
  const p = E.planBatches(E.exampleProject());
  const batch = p.batches.find((b) => b.kind === 'secao');
  const resp = '<<<MATHLAB_BLOCO id="' + batch.id + '" tipo="secao">>>\nA turma repartiu a pizza em quatro pedaços iguais.\n<<<FIM_BLOCO>>>\n' +
    '<<<MATHLAB_BLOCO id="' + batch.id + '-resumo" tipo="resumo-continuidade">>>\nPizza repartida; próximo passo: nomear numerador.\n<<<FIM_BLOCO>>>';
  const r = E.applyResponse(p, batch.id, resp, 'append');
  assert.ok(r.ok);
  const sec = r.project.chapters[0].sections[0];
  assert.match(sec.text, /repartiu a pizza/);
  assert.match(sec.summary, /numerador/);
  assert.equal(r.project.batches.find((b) => b.id === batch.id).status, 'aplicado');
  // lote aplicado não é recriado ao replanejar
  const q = E.planBatches(r.project);
  assert.ok(q.batches.some((b) => b.id === batch.id && b.status === 'aplicado'));
});

test('esqueleto em JSON vira capítulos e seções; JSON inválido é recusado', () => {
  const p = E.planBatches(E.createProject({ meta: { title: 'Novo' } }));
  const batch = p.batches[0];
  const bad = E.applyResponse(p, batch.id, 'sem json aqui', 'append');
  assert.equal(bad.ok, false);
  const resp = '<<<MATHLAB_BLOCO id="' + batch.id + '" tipo="esqueleto">>>\n' +
    JSON.stringify({ chapters: [{ title: 'Abertura forte', goal: 'Prender', tension: 'E agora?', targetWords: 3000,
      sections: [{ title: 'Cena 1', goal: 'Apresentar', targetWords: 1500 }] }] }) + '\n<<<FIM_BLOCO>>>';
  const r = E.applyResponse(p, batch.id, resp, 'append');
  assert.ok(r.ok);
  assert.equal(r.project.chapters[0].title, 'Abertura forte');
  assert.equal(r.project.chapters[0].sections[0].title, 'Cena 1');
});

test('correção de linguagem substitui guardando a versão anterior', () => {
  let p = E.exampleProject();
  p.chapters[0].sections[0].text = 'Texto original com poblema.';
  p = E.planBatches(p, { review: true });
  const batch = p.batches.find((b) => b.kind === 'linguagem');
  assert.ok(batch, 'lote de linguagem gerado');
  const r = E.applyResponse(p, batch.id, 'Texto corrigido, sem problema.', 'append');
  assert.ok(r.ok);
  const sec = r.project.chapters[0].sections[0];
  assert.equal(sec.text, 'Texto corrigido, sem problema.');
  assert.equal(sec.versions[sec.versions.length - 1].text, 'Texto original com poblema.');
});

test('pesquisa importada entra pendente, nunca como verificada', () => {
  const p = E.planBatches(E.exampleProject());
  const batch = p.batches.find((b) => b.kind === 'pesquisa');
  const r = E.applyResponse(p, batch.id, 'A fonte X diz Y.', 'append');
  assert.ok(r.ok);
  assert.ok(r.project.research.every((x) => x.status !== 'verificada'));
  assert.match(r.message, /pendente/);
});

test('análise aponta clichê de IA, marcador e seção vazia como bloqueio', () => {
  const p = E.exampleProject();
  p.chapters[0].sections[0].text = 'É importante ressaltar que, no mundo atual, vale ressaltar [VERIFICAR: dado].';
  const stats = E.analyzeProject(p);
  assert.ok(stats.analysis.cliches.length >= 2);
  assert.equal(stats.analysis.placeholders, 1);
  assert.ok(stats.blockers.length >= 2);
  assert.equal(stats.readyToClose, false);
});

test('voz: métricas da amostra e distância de ritmo', () => {
  const m = E.voiceMetrics('Eu gosto de café. Café quente, na varanda, sem pressa nenhuma.');
  assert.ok(m.words >= 10 && m.avgSentence > 0);
  const a = E.analyzeText('Frase curta. Outra também.', 'Uma frase bem mais longa e cheia de voltas, com muitas palavras encadeadas sem parar para respirar direito aqui.');
  assert.ok(a.voiceDelta < 0);
});

test('exporta Markdown Pandoc e HTML diagramado escapando HTML do autor', () => {
  const p = E.exampleProject();
  p.meta.title = 'Livro <script>alert(1)</script>';
  p.chapters[0].sections[0].text = 'Texto com **negrito** e <img src=x onerror=alert(1)>.';
  const md = E.toMarkdown(p);
  assert.match(md, /^---\ntitle: /);
  assert.match(md, /# 1\. Repartir para enxergar/);
  assert.match(md, /# Glossário/);
  const html = E.toPrintHtml(p);
  assert.ok(html.includes('@page{size:A5'));
  assert.ok(html.includes('id="cap-1"') && html.includes('href="#cap-1"'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('<strong>negrito</strong>'));
});

test('integração: aba, script antes do app, manifesto, schema e docs', () => {
  const root = __dirname + '/..';
  const html = fs.readFileSync(root + '/index.html', 'utf8');
  assert.ok(html.indexOf('js/escritor-livro.js') > -1);
  assert.ok(html.indexOf('js/escritor-livro.js') < html.indexOf('js/app.js'));
  const manifest = JSON.parse(fs.readFileSync(root + '/manifest.json', 'utf8'));
  assert.ok(manifest.modulos.includes('js/escritor-livro.js'));
  assert.equal(manifest.formatosAuxiliares.livroEscritor, 'mathlab.book/1');
  const app = fs.readFileSync(root + '/js/app.js', 'utf8');
  for (const k of ["'escritor', '✍️ Escritor de Livros'", 'escritor: vEscritor', 'MathLabEscritorLivro']) {
    assert.ok(app.includes(k), k);
  }
  const schema = JSON.parse(fs.readFileSync(root + '/schema/mathlab.book.1.schema.json', 'utf8'));
  assert.equal(schema.properties.schema.const, 'mathlab.book/1');
  assert.ok(fs.existsSync(root + '/docs/11-ESCRITOR-LIVROS.md'));
  const css = fs.readFileSync(root + '/css/styles.css', 'utf8');
  assert.ok(css.includes('.escritor-livro'));
});
