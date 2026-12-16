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

/* ---- Blindagem P1 (auditoria 2026-12-16): perda de manuscrito ---- */

test('P1: falha de cota ao salvar é reportada, nunca engolida em silêncio', () => {
  const p = E.exampleProject();
  const quotaStorage = { setItem() { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } };
  const fail = E.persistProject(quotaStorage, p);
  assert.equal(fail.ok, false);
  assert.match(fail.message, /NÃO salvou/);
  assert.match(fail.message, /backup em JSON/);
  assert.equal(E.persistProject(null, p).ok, false);
  let saved = null;
  const okStorage = { setItem(k, v) { saved = [k, v]; } };
  const ok = E.persistProject(okStorage, p);
  assert.equal(ok.ok, true);
  assert.equal(saved[0], E.STORAGE_KEY);
  assert.equal(JSON.parse(saved[1]).schema, 'mathlab.book/1');
});

test('P1: esqueleto sobre obra com texto exige confirmação e guarda cópia restaurável', () => {
  let p = E.exampleProject();
  p.chapters[0].sections[0].text = 'Texto já escrito pelo autor, não pode sumir.';
  p = E.planBatches(p);
  // lote de esqueleto avulso sobre a obra escrita
  const batch = E.makeBatch(p, { kind: 'esqueleto' });
  p.batches = [batch].concat(p.batches);
  const resp = '<<<MATHLAB_BLOCO id="' + batch.id + '" tipo="esqueleto">>>\n' +
    JSON.stringify({ chapters: [{ title: 'Novo rumo', goal: 'Recomeçar', sections: [{ title: 'Cena nova' }] }] }) +
    '\n<<<FIM_BLOCO>>>';
  const refused = E.applyResponse(p, batch.id, resp, 'append');
  assert.equal(refused.ok, false);
  assert.equal(refused.needsConfirmation, true);
  assert.match(refused.project.chapters[0].sections[0].text, /não pode sumir/);
  const applied = E.applyResponse(p, batch.id, resp, 'append', { confirmReplaceOutline: true });
  assert.ok(applied.ok);
  assert.equal(applied.project.chapters[0].title, 'Novo rumo');
  assert.equal(applied.project.outlineBackups.length, 1);
  const restored = E.restoreOutlineBackup(applied.project);
  assert.ok(restored.ok);
  assert.match(restored.project.chapters[0].sections[0].text, /não pode sumir/);
  // esqueleto sobre obra sem texto continua direto, sem confirmação
  const fresh = E.planBatches(E.createProject({ meta: { title: 'Novo' } }));
  const r2 = E.applyResponse(fresh, fresh.batches[0].id,
    JSON.stringify({ chapters: [{ title: 'Um', sections: [{ title: 'A' }] }] }), 'append');
  assert.ok(r2.ok);
});

test('P1: revisão de seção longa preserva a cauda não enviada à LLM', () => {
  let p = E.exampleProject();
  const head = 'Parágrafo inicial com poblema. '.repeat(700); // > 16.000 caracteres
  const tailMarker = '\n\nCAUDA FINAL DO AUTOR, jamais enviada.';
  p.chapters[0].sections[0].text = head + tailMarker;
  assert.ok(p.chapters[0].sections[0].text.length > E.REVIEW_LIMIT);
  p = E.planBatches(p, { review: true });
  const batch = p.batches.find((b) => b.kind === 'linguagem');
  assert.ok(batch.sourceChars > 0 && batch.sourceChars <= E.REVIEW_LIMIT);
  assert.match(batch.prompt, /TRECHO PARCIAL/);
  assert.ok(!batch.prompt.includes('CAUDA FINAL DO AUTOR'), 'cauda não vai no prompt');
  const r = E.applyResponse(p, batch.id, 'Trecho inicial corrigido.', 'append');
  assert.ok(r.ok);
  const text = r.project.chapters[0].sections[0].text;
  assert.ok(text.startsWith('Trecho inicial corrigido.'));
  assert.ok(text.includes('CAUDA FINAL DO AUTOR, jamais enviada.'), 'cauda preservada intacta');
  assert.match(r.message, /preservados intactos/);
  // lote antigo sem sourceChars também não perde a cauda (fallback no limite)
  const legacy = E.planBatches(p, { review: true });
  const lb = legacy.batches.find((b) => b.kind === 'humanizar');
  delete lb.sourceChars;
  const r2 = E.applyResponse(legacy, lb.id, 'Humanizado.', 'append');
  assert.ok(r2.project.chapters[0].sections[0].text.includes('CAUDA FINAL DO AUTOR'));
});
