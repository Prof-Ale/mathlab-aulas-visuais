const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const C = require('../js/core.js');

const ROOT = path.join(__dirname, '..');
const ferramenta = () => import('../tools/gerar-pdf.mjs');

let temPlaywright = true;
try { require('playwright'); } catch { temPlaywright = false; }

test('CSS de impressão zera a margem do body: sem isso cada folha A4 transborda para a seguinte', () => {
  const html = C.toApostila(C.normalize(C.demo()), {});
  const bloco = html.match(/@media print\{html,body\{[^}]*\}/);
  assert.ok(bloco, 'bloco de impressão sem reset de html e body');
  assert.match(bloco[0], /margin:0!important/);
});

test('as fontes do PDF estão no repositório, com a licença de cada uma', async () => {
  const { FONTES } = await ferramenta();
  for (const f of FONTES) assert.ok(fs.statSync(path.join(ROOT, 'assets/fontes', f.file)).size > 5000, f.file);
  for (const n of ['fredoka', 'caveat', 'nunito', 'patrick-hand', 'noto-sans-math']) {
    assert.match(fs.readFileSync(path.join(ROOT, `assets/fontes/LICENSE-${n}.txt`), 'utf8'), /SIL Open Font License/);
  }
});

test('o HTML do PDF não pede nada à internet: fontes OFL locais embutidas', async () => {
  const { htmlComFontesLocais } = await ferramenta();
  const bruto = C.toApostila(C.normalize(C.demo()), {});
  assert.doesNotMatch(bruto, /fonts\.(googleapis|gstatic)\.com/);
  const html = htmlComFontesLocais(bruto);
  assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com/);
  assert.match(html, /@font-face\{font-family:"Fredoka"/);
  assert.match(html, /font-family:"MathLabSimbolos"/);
  assert.match(html, /<base href="file:/);
});

test('normalizarPdf deixa iguais dois PDFs que só diferem em data e identificador', async () => {
  const { normalizarPdf } = await ferramenta();
  const mk = (d, id) => Buffer.from(`%PDF-1.4\n/CreationDate (D:${d}Z) /ModDate (D:${d}Z)\ntrailer << /ID [<${id}> <${id}>] >>\n`, 'latin1');
  const a = mk('20261122100000', 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'), b = mk('20271231235959', 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB');
  assert.notDeepStrictEqual(a, b);
  assert.deepStrictEqual(normalizarPdf(a), normalizarPdf(b));
});

test('PDF da apostila: uma folha por página, sem corte, sem rede, byte a byte reproduzível', { skip: !temPlaywright && 'playwright não instalado', timeout: 120000 }, async () => {
  const { gerarPdf } = await ferramenta();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mlpdf-'));
  const r1 = await gerarPdf(C.demo(), path.join(dir, 'a.pdf'));
  const r2 = await gerarPdf(C.demo(), path.join(dir, 'b.pdf'));
  assert.strictEqual(r1.paginasNoPdf, r1.paginasNoDom, 'alguma página transbordou para a seguinte');
  assert.deepStrictEqual(r1.paginasCortadas, []);
  assert.deepStrictEqual(r1.bloqueados, []);
  assert.deepStrictEqual(fs.readFileSync(path.join(dir, 'a.pdf')), fs.readFileSync(path.join(dir, 'b.pdf')));
  const ac = r1.acessibilidade;
  assert.ok(ac.marcado && ac.estrutura, 'PDF sem marcação de acessibilidade');
  assert.strictEqual(ac.idioma, 'pt-BR');
  assert.ok(ac.marcadores, 'PDF sem marcadores de navegação');
  assert.ok(ac.titulos >= 3, 'títulos sem marcação H1 a H6');
  assert.ok(ac.figuras > 0 && ac.figurasComTextoAlternativo === ac.figuras, 'figura sem texto alternativo');
  const txt = fs.readFileSync(path.join(dir, 'a.pdf')).toString('latin1');
  for (const fam of ['Fredoka', 'Nunito', 'Caveat']) assert.ok(new RegExp('/BaseFont\\s*/[A-Z]{6}\\+' + fam).test(txt), fam + ' não está embutida no PDF');
  assert.ok(!/\+Inter-|\+LiberationSans/.test(txt), 'caiu em fonte do sistema');
});

test('arquivo real do App Node vira PDF sem transbordo, sem corte e reproduzível', { skip: !temPlaywright && 'playwright não instalado', timeout: 120000 }, async () => {
  const { gerarPdf } = await ferramenta();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mlpdf-'));
  const imp = C.importFromText(fs.readFileSync(path.join(__dirname, 'fixtures/app-export.mathlab.json'), 'utf8'));
  assert.strictEqual(imp.ok, true);
  const a = await gerarPdf(imp.material, path.join(dir, 'a.pdf'));
  const b = await gerarPdf(imp.material, path.join(dir, 'b.pdf'));
  assert.strictEqual(a.paginasNoPdf, a.paginasNoDom);
  assert.deepStrictEqual(a.paginasCortadas, []);
  assert.deepStrictEqual(fs.readFileSync(path.join(dir, 'a.pdf')), fs.readFileSync(path.join(dir, 'b.pdf')));
});

test('acessibilidadePdf: reconhece PDF marcado e PDF comum', async () => {
  const { acessibilidadePdf } = await ferramenta();
  const bom = acessibilidadePdf('/MarkInfo << /Marked true >> /StructTreeRoot 9 0 R /Lang (pt-BR) /Outlines 5 0 R /S /H1 /S /Figure /Alt (Mascote)');
  assert.deepStrictEqual(bom, { marcado: true, estrutura: true, idioma: 'pt-BR', marcadores: true, titulos: 1, figuras: 1, figurasComTextoAlternativo: 1 });
  const ruim = acessibilidadePdf('%PDF-1.4 /Type /Catalog');
  assert.strictEqual(ruim.marcado, false); assert.strictEqual(ruim.idioma, null);
});

test('piloto Frações 6º ano (OBJ-004..007): PDF real sem transbordo, sem corte, com capa, sumário, autoria, frações KaTeX e auditoria PDF', { skip: !temPlaywright && 'playwright não instalado', timeout: 120000 }, async () => {
  const { gerarPdf } = await ferramenta();
  const EA = require('../js/editorial-audit-ext.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mlpdf-piloto-'));
  const piloto = C.normalize({
    schema: 'mathlab.material/2',
    title: 'Frações na reta numérica e equivalência',
    author: 'Prof. Alê Barbosa',
    discipline: 'Matemática',
    level: '6º ano EF',
    topic: 'Frações',
    epistemicType: 'formal',
    objectives: ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007'],
    blocks: [
      { id: 'b1', type: 'problematizacao', title: 'Reta numérica e partilha', content: 'Em uma régua escolar de 1 unidade, onde localizar a fração $\\frac{1}{2}$ e $\\frac{3}{4}$ na reta numérica?' },
      { id: 'b2', type: 'conceito', title: 'Fração como parte-todo e ponto na reta', content: 'Toda fração $\\frac{a}{b}$ com $b \\neq 0$ pode ser representada na reta numérica dividindo cada intervalo unitário em $b$ partes iguais e avançando $a$ partes.' },
      { id: 'b3', type: 'exemplo', title: 'Frações equivalentes', content: 'As frações $\\frac{1}{2}$ e $\\frac{2}{4}$ ocupam o mesmo ponto na reta numérica, logo são equivalentes.' },
      { id: 'b4', type: 'exercicios', title: 'Atividades graduadas', content: '1. Localize $\\frac{1}{4}$ na reta numérica.\n2. Escreva uma fração equivalente a $\\frac{2}{3}$.' },
      { id: 'b5', type: 'gabarito', title: 'Gabarito comentado', content: '1. Primeiro marco após o zero quando o intervalo [0,1] é dividido em 4 partes iguais.\n2. $\\frac{4}{6}$.' },
    ],
    poster: { title: 'Frações no 6º ano', subtitle: 'Reta numérica e equivalência', sections: [{ label: 'Ideia', title: 'Reta numérica', text: 'Frações equivalentes ocupam o mesmo ponto.' }] },
    meta: { curriculoVersao: 'curriculo.sp.matematica.2027.v1.0', curriculoIds: ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007'] },
  });

  const outPdf = path.join(dir, 'piloto-fracoes-6ano.pdf');
  const r = await gerarPdf(piloto, outPdf);
  assert.ok(r.paginasNoPdf >= 2, 'PDF do piloto possui páginas reais geradas');
  assert.strictEqual(r.paginasNoPdf, r.paginasNoDom, 'nenhuma página do piloto transbordou');
  assert.deepStrictEqual(r.paginasCortadas, [], 'nenhuma página cortada no PDF do piloto');
  assert.deepStrictEqual(r.bloqueados, [], 'nenhuma requisição externa bloqueada');
  const txt = fs.readFileSync(outPdf).toString('latin1');
  for (const fam of ['Fredoka', 'Nunito']) assert.ok(new RegExp('/BaseFont\\s*/[A-Z]{6}\\+' + fam).test(txt), fam + ' não está embutida no PDF do piloto');
  const ed = EA.auditarEditorial(piloto, {
    autorEsperado: 'Prof. Alê Barbosa',
    pdfMetricas: { paginasNoPdf: r.paginasNoPdf, paginasNoDom: r.paginasNoDom, paginasCortadas: r.paginasCortadas },
  });
  assert.strictEqual(ed.resumo.origemPaginacao, 'pdf_renderizado');
  assert.strictEqual(ed.resumo.paginacaoRealVerificada, true);
  assert.strictEqual(ed.resumo.bloqueantes, 0);
});

test('renderizador A4: separação rigorosa Estudante vs Professor, capa com 4 objetivos e regras anti-transbordo', () => {
  const mat = C.normalize({
    schema: 'mathlab.material/2',
    title: 'Frações: partes iguais, equivalência e operações',
    author: 'Prof. Alê Barbosa',
    discipline: 'Matemática',
    level: '6º ano do Ensino Fundamental',
    topic: 'Frações',
    epistemicType: 'formal',
    objectives: [
      'Representar frações como partes iguais (OBJ-004).',
      'Comparar e ordenar frações (OBJ-005).',
      'Calcular fração de uma quantidade (OBJ-006).',
      'Resolver problemas de adição e subtração (OBJ-007).',
    ],
    limitations: ['Nenhuma fonte externa foi consultada.', 'revisaoProfessor não foi revisado.'],
    blocks: [
      { id: 'b1', type: 'problematizacao', title: 'Duas fatias', content: 'Quem comeu mais pizza?' },
      { id: 'b2', type: 'conceito', title: 'Aula 1', content: 'Fração $\\frac{3}{4}$ e [Abrir no MathLab](https://xn--mathlabeducao-7eb3d.com.br/#fra).' },
      { id: 'b3', type: 'exemplo', title: 'Aula 1 exemplos', content: 'Exemplo resolvido.' },
      { id: 'b4', type: 'conceito', title: 'Aula 2', content: 'Frações equivalentes.' },
      { id: 'b5', type: 'exemplo', title: 'Aula 2 exemplos', content: 'Mais exemplos.' },
      { id: 'b6', type: 'conceito', title: 'Aula 3', content: 'Comparar e ordenar.' },
      { id: 'b7', type: 'exercicios', title: 'Exercícios', content: '1. Calcule $\\frac{1}{2} + \\frac{1}{4}$.' },
      { id: 'b8', type: 'gabarito', title: 'Gabarito comentado', content: '1. $\\frac{3}{4}$.' },
      { id: 'b9', type: 'acessibilidade', title: 'Acessibilidade e DUA', content: 'Orientações docentes de DUA.' },
    ],
    poster: { title: 'Frações', subtitle: 'Do inteiro ao cálculo', sections: [{ label: 'Conceito', title: 'Fração', text: 'Partes iguais.' }] },
  });

  // epistemicType preservado intacto no registro científico
  assert.strictEqual(mat.epistemicType, 'formal');

  const htmlEst = C.toApostila(mat, { perfil: 'estudante' });
  const htmlDoc = C.toApostila(mat, { perfil: 'docente' });

  // Todos os 4 objetivos aparecem na capa
  for (const obj of ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007']) {
    assert.ok(htmlEst.includes(obj), 'capa do estudante deve incluir ' + obj);
    assert.ok(htmlDoc.includes(obj), 'capa do professor deve incluir ' + obj);
  }
  // Trilha da capa limitada (6 itens quando >= 4 objetivos) com indicador de continuidade
  assert.ok(htmlEst.includes('seções no sumário completo'), 'capa com muitos blocos deve indicar continuidade sem transbordar');

  // Separação editorial do Caderno do Estudante
  assert.ok(!htmlEst.includes('Gabarito comentado'), 'Estudante não deve conter gabarito');
  assert.ok(!htmlEst.includes('Acessibilidade e DUA'), 'Estudante não deve conter bloco docente de acessibilidade');
  assert.ok(!htmlEst.includes('Sobre este material'), 'Estudante não deve conter limitações técnicas/auditoria');
  assert.ok(!htmlEst.includes('id="ml-colophon"'), 'Estudante não deve conter colofão técnico');
  assert.ok(!htmlEst.includes('🧠 Formal'), 'Estudante não deve exibir pílula Formal');
  assert.ok(htmlEst.includes('Caderno do Estudante'));

  // Caderno do Professor preserva gabarito, DUA e notas sem pílula Formal
  assert.ok(htmlDoc.includes('Gabarito comentado'), 'Professor deve manter gabarito');
  assert.ok(htmlDoc.includes('Acessibilidade e DUA'), 'Professor deve manter orientações DUA');
  assert.ok(htmlDoc.includes('Sobre este material'), 'Professor deve manter notas sobre o material');
  assert.ok(htmlDoc.includes('id="ml-colophon"'), 'Professor deve manter colofão');
  assert.ok(!htmlDoc.includes('🧠 Formal'), 'Professor não deve exibir etiqueta decorativa Formal');
  assert.ok(htmlDoc.includes('Caderno do Professor'));

  // Links Markdown renderizados como <a> e não sintaxe crua
  assert.ok(htmlEst.includes('<a href="https://xn--mathlabeducao-7eb3d.com.br/#fra"'), 'link Markdown deve virar <a>');
  assert.ok(!htmlEst.includes('[Abrir no MathLab]('), 'não deve vazar sintaxe Markdown de link');

  // Regras CSS e paginação A4 real
  assert.ok(htmlEst.includes('@media screen and (max-width:820px)'), 'media query responsiva deve estar isolada em screen');
  assert.ok(htmlEst.includes('.mlco,.mlsynth,.fig,table,tr,.mlauthor-box,.mlcolophon{break-inside:avoid'), 'break-inside seletivo em elementos atômicos');
  assert.ok(!htmlEst.includes('.mlc,.mlco,.mlsynth{break-inside:avoid'), 'não deve aplicar break-inside:avoid em .mlc inteiro');
  assert.ok(htmlEst.includes('function splitSec('), 'BOOK_SCRIPT deve suportar divisão controlada de .mlc longo');
});

test('Caderno do Estudante remove seções de mediação docente dentro dos blocos; Professor mantém', () => {
  const md = '### Definição\n\nFração é parte de um inteiro.\n\n### Tempo sugerido\n\nAula de 50 min.\n\n### Perguntas para a mediação\n\n1. Em 2/5, o que o 5 conta?\n\n### O que o erro revela\n\n* Quem escreve 4/3 trocou a ordem.\n\n### Exemplo 1\n\n* **Pergunta do professor:** "Quanto vale o 3?"\n* Conferência: 3 de 4.\n\n### Como fazer\n\n1. Comece pelo módulo Frações.\n\n### Para conversar\n\nQual questão foi mais difícil?';
  assert.ok(typeof C.semSecoesDocentes === 'function');
  const est = C.semSecoesDocentes(md);
  assert.ok(est.includes('Definição') && est.includes('Fração é parte de um inteiro.'));
  assert.ok(est.includes('Exemplo 1') && est.includes('Conferência: 3 de 4.'));
  assert.ok(est.includes('Comece pelo módulo Frações.') && est.includes('Qual questão foi mais difícil?'), 'passos dirigidos ao estudante ficam');
  for (const x of ['Tempo sugerido', 'Perguntas para a mediação', 'O que o erro revela', 'Pergunta do professor']) assert.ok(!est.includes(x), 'não deve conter: ' + x);
  const mat = C.normalize({ schema: 'mathlab.material/2', title: 'Frações', author: 'Prof. Alê Barbosa', discipline: 'Matemática', level: '6º ano do Ensino Fundamental', topic: 'Frações', blocks: [{ id: 'b1', type: 'conceito', title: 'Aula 1', content: md }] });
  const e = C.toApostila(mat, { perfil: 'estudante' }), d = C.toApostila(mat, { perfil: 'docente' });
  assert.ok(!e.includes('Perguntas para a mediação') && !e.includes('Tempo sugerido'));
  assert.ok(d.includes('Perguntas para a mediação') && d.includes('Tempo sugerido') && d.includes('Pergunta do professor'));
});

test('duração fica fora da capa e só aparece na Apresentação ao professor', () => {
  const mat = C.normalize({ schema: 'mathlab.material/2', title: 'Frações', author: 'Prof. Alê Barbosa', discipline: 'Matemática', level: '6º ano do Ensino Fundamental', topic: 'Frações', duration: '5 aulas de 50 minutos', objectives: ['Comparar frações'], limitations: ['Sem fonte externa.'], poster: { title: 'Frações', coverClean: true }, blocks: [
    { id: 'b1', type: 'conceito', title: 'Aula 1: o que é uma fração', content: '### Tempo sugerido\n\n20 min.\n\n### Definição\n\nParte de um inteiro.' },
    { id: 'b2', type: 'gabarito', title: 'Gabarito comentado', content: '1. 3/5' },
    { id: 'b2b', type: 'exemplo', title: 'Aula 1: exemplos resolvidos', content: 'Exemplo.' },
    { id: 'b3', type: 'atividade', title: 'Para fixar', content: 'Abra https://xn--mathlabeducao-7eb3d.com.br/#fra e treine.' },
    { id: 'b4', type: 'problematizacao', title: 'Aula 0: problematização inicial', content: 'Situação.' },
    { id: 'b5', type: 'atividade', title: 'Aula 4: oficina das tiras', content: 'Atividade.' },
    { id: 'b6', type: 'exercicios', title: 'Aula 5: exercícios graduados', content: 'Lista.' }] });
  const est = C.toApostila(mat, { perfil: 'estudante' }), doc = C.toApostila(mat, { perfil: 'docente' });
  assert.ok(!est.includes('5 aulas de 50 minutos'), 'aluno não vê a duração');
  assert.ok(!est.includes('Apresentação ao professor'), 'aluno não vê a apresentação');
  assert.ok(!/mlclean-dur">/.test(doc) && !/mlclean-dur">/.test(est), 'capa sem duração');
  assert.ok(doc.includes('Apresentação ao professor') && doc.includes('<strong>Duração prevista:</strong> 5 aulas de 50 minutos'));
  assert.strictEqual((doc.match(/5 aulas de 50 minutos/g) || []).length, 1, 'duração uma única vez');
  const seq = doc.slice(doc.indexOf('Sequência das aulas'), doc.indexOf('Como o material está organizado'));
  for (const x of ['Aula 1: o que é uma fração', 'Aula 0: problematização inicial', 'Aula 4: oficina das tiras', 'Aula 5: exercícios graduados']) assert.ok(seq.includes(x), 'sequência deve listar: ' + x);
  assert.ok(!seq.includes('Para fixar'), 'bloco sem número de aula não entra na sequência');
  assert.strictEqual((seq.match(/<li>Aula 1/g) || []).length, 1, 'cada aula aparece uma vez');
  assert.ok(doc.includes('Gabarito comentado, com a resolução'));
  assert.ok(doc.includes('Tempo sugerido, perguntas para a mediação') && doc.includes('href="https://xn--mathlabeducao-7eb3d.com.br/#fra"'));
  assert.ok(doc.includes('Sem fonte externa.') && doc.includes('A revisão pedagógica é sua'));
});

test('infográfico de abertura tem altura fixa de uma A4 e a arte ocupa só o espaço que sobra', () => {
  const mat = C.normalize({ schema: 'mathlab.material/2', title: 'Frações', author: 'Prof. Alê Barbosa', discipline: 'Matemática', level: '6º ano', topic: 'Frações', poster: { title: 'Frações', openingInfographic: true, infographicArt: 'data:image/jpeg;base64,AAAA', infographicArtAlt: 'Arte' }, blocks: [{ id: 'b1', type: 'conceito', title: 'Aula 1', content: 'Texto.' }] });
  const h = C.toApostila(mat, { perfil: 'estudante' });
  const css = h;
  assert.ok(/\.mlopen-info\{[^}]*box-sizing:border-box;height:1100px/.test(css), 'altura fixa, sem min-height que estoura a página');
  assert.ok(!/\.mlopen-info\{[^}]*min-height:1050px/.test(css));
  assert.ok(/\.mlopen-art\{[^}]*flex:1 1 0;min-height:0/.test(css), 'a arte divide o espaço que sobra');
  assert.ok(/\.mlopen-art img\{[^}]*max-height:100%/.test(css) && !/max-height:820px/.test(css), 'sem teto fixo que empurra a faixa para a página seguinte');
});

test('exportar PDF imprime de um iframe largo, não de um iframe 0x0 nem de tela estreita', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'app.js'), 'utf8');
  const i = src.indexOf('function printHTML');
  const corpo = src.slice(i, i + 3500);
  assert.ok(!/width:0;height:0/.test(corpo), 'iframe 0x0 faz a paginação medir uma página colapsada');
  assert.ok(/width:1000px;height:1123px/.test(corpo), 'mais largo que os breakpoints de 620px e 820px do CSS');
  assert.ok(/left:-12000px/.test(corpo), 'fora da tela');
});

test('script de paginação repagina antes de imprimir e deixa folga abaixo do limite da A4', () => {
  const mat = C.normalize({ schema: 'mathlab.material/2', title: 'T', author: 'A', discipline: 'M', level: '6º ano', topic: 'T', blocks: [{ id: 'b1', type: 'conceito', title: 'Aula 1', content: 'Texto.' }] });
  const h = C.toApostila(mat, { perfil: 'estudante' });
  assert.ok(/addEventListener\('beforeprint'/.test(h), 'repagina no beforeprint');
  const lim = /var LIMIT=(\d+)/.exec(h);
  assert.ok(lim && Number(lim[1]) <= 1030, 'folga para diferenças de renderização entre tela e impressão');
});

test('página de continuação nunca fica com poucas linhas: o bloco anterior vai junto', { skip: !temPlaywright && 'playwright não instalado', timeout: 180000 }, async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  try {
    const curtas = [];
    for (let k = 9; k <= 17; k++) {
      const par = (i) => 'Parágrafo ' + i + ': ' + 'a fração indica quantas partes iguais foram consideradas em relação ao inteiro de referência, e por isso a leitura exige atenção ao denominador. '.repeat(2);
      const corpo = Array.from({ length: k }, (_, i) => par(i + 1)).join('\n\n') + '\n\n> **Atenção aos detalhes.** Uma fração só representa uma medida exata quando o inteiro de referência está definido.';
      const m = C.normalize({ schema: 'mathlab.material/2', title: 'T', author: 'A', discipline: 'M', level: '6º ano', topic: 'T', blocks: [{ id: 'b1', type: 'conceito', title: 'Aula 1', content: corpo }] });
      const p = await b.newPage({ viewport: { width: 1100, height: 1200 } });
      await p.setContent(C.toApostila(m, { perfil: 'estudante' }));
      await p.waitForTimeout(800);
      const r = await p.evaluate(() => Array.from(document.querySelectorAll('.mlpage[data-moved="1"]')).map((pg) => {
        const c = pg.querySelector('.mlc-cont');
        if (!c) return null;
        let h = 0; Array.from(c.children).forEach((e) => { if (!e.classList.contains('mlc-tag')) h += e.getBoundingClientRect().height; });
        return Math.round(h);
      }).filter((x) => x !== null));
      r.forEach((h) => { if (h < 200) curtas.push('k=' + k + ' altura=' + h); });
      await p.close();
    }
    assert.deepStrictEqual(curtas, [], 'continuações curtas: ' + curtas.join('; '));
  } finally { await b.close(); }
});

test('slides: sem seções docentes, sem título órfão, LaTeX legível no PPTX', () => {
  const Core = require('../js/core.js');
  const P = require('../js/pptx.js');
  const md = '## Tempo sugerido\n\n10 minutos.\n\n## Conversa em sala\n\nPergunte à turma.\n\n## Ideia\n\n## Parte 1\n\n' + 'palavra '.repeat(80) + '\n\n## Parte 2\n\nfim $\\frac{1}{2}\\times 3$';
  const m = { contractVersion: '2.6.0', title: 'T', blocks: [{ id: 'b1', type: 'conceito', title: 'Bloco', content: md }] };
  const plan = Core.slidePlan(m, {});
  const txt = plan.slides.filter((s) => s.kind === 'bloco').map((s) => s.content).join('\n');
  assert.ok(!/Tempo sugerido|Conversa em sala|Pergunte à turma/.test(txt));
  plan.slides.filter((s) => s.kind === 'bloco').forEach((s) => assert.ok(!/(^|\n)#{1,6}\s+[^\n]*\s*$/.test(s.content), 'título órfão: ' + s.content.slice(-40)));
  assert.equal(P.latexToText('\\frac{1}{2}\\times 3 \\neq \\frac{a+b}{c}'), '1/2× 3 ≠ (a+b)/(c)'.replace('2× 3', '2 × 3'));
});

test('estilo Caderno ilustrado: aceito, classe no livro, números em azul fora de fórmulas', () => {
  const m = C.normalize({ contractVersion: '2.6.0', title: 'T', poster: { interiorStyle: 'caderno' },
    blocks: [{ id: 'b1', type: 'exemplo', title: 'Ex', content: 'Uma barra com 6 partes e $\\frac{5}{6}$ pintadas. Veja **parte**.' }] });
  assert.equal(m.poster.interiorStyle, 'caderno');
  const h = C.toApostila(m, { perfil: 'estudante' });
  assert.ok(/class="mlbook ml-ed ml-cad"/.test(h));
  assert.ok(/data-tp="exemplo"/.test(h));
  assert.ok(/<span class="cn">6<\/span> partes/.test(h));
  assert.ok(!/<span class="katex[^>]*>[^<]*<span class="cn"/.test(h), 'número dentro de fórmula não pode ser destacado');
  const e = C.toApostila(Object.assign({}, m, { poster: Object.assign({}, m.poster, { interiorStyle: 'editorial' }) }), { perfil: 'estudante' });
  assert.ok(!/ml-cad"/.test(e) && !/class="cn"/.test(e));
});

test('destacarNumeros: protege fórmulas, códigos, datas, frações, expressões, títulos, links e atributos com >', () => {
  const sample = [
    '<h3>Exemplo 3: turma de 18</h3>',
    '<p data-info="x > 5">Em 12/05/2026 (2026-12-11 às 14:30), a turma do 6º ano dividiu 20 figurinhas e 12 cm de fita. Cada quinto vale 7.</p>',
    '<p>Frações como 3/4 ou 1/2, códigos EF06MA07, OBJ-004, v2.1 e contas como 20 ÷ 4 = 5 e 3 × 18 = 54 ficam intactas.</p>',
    '<p>O resultado 13,5 aparece em texto, mas <code>const n = 42;</code>, <a href="https://ex.com/7">link 7</a>, <strong>25 pontos</strong> e <span class="katex"><math><mn>9</mn></math></span> ficam fora.</p>',
  ].join('');
  const out = C.destacarNumeros(sample);
  // Números elegíveis em situações-problema destacados (inclusive em fim de frase)
  assert.ok(out.includes('<span class="cn">20</span> figurinhas'));
  assert.ok(out.includes('<span class="cn">12</span> cm'));
  assert.ok(out.includes('vale <span class="cn">7</span>.'));
  assert.ok(out.includes('resultado <span class="cn">13,5</span> aparece'));
  // Atributo com '>' preservado
  assert.ok(out.includes('data-info="x > 5"'));
  // Títulos, datas, horários, ordinais, frações, códigos, expressões, code, link, strong, katex/math preservados sem .cn
  assert.ok(out.includes('<h3>Exemplo 3: turma de 18</h3>'));
  assert.ok(out.includes('12/05/2026'));
  assert.ok(out.includes('2026-12-11'));
  assert.ok(out.includes('14:30'));
  assert.ok(out.includes('6º ano'));
  assert.ok(out.includes('3/4 ou 1/2'));
  assert.ok(out.includes('EF06MA07, OBJ-004, v2.1'));
  assert.ok(out.includes('20 ÷ 4 = 5'));
  assert.ok(out.includes('3 × 18 = 54'));
  assert.ok(out.includes('<code>const n = 42;</code>'));
  assert.ok(out.includes('<a href="https://ex.com/7">link 7</a>'));
  assert.ok(out.includes('<strong>25 pontos</strong>'));
  assert.ok(out.includes('<span class="katex"><math><mn>9</mn></math></span>'));
});

test('Caderno ilustrado: capa/miolo coerentes, fontes manuscritas offline, modo econômico sem linhas e preservação de outros estilos', () => {
  const base = {
    schema: 'mathlab.material/2',
    title: 'Frações no 6º ano',
    author: 'Prof. Alê Barbosa',
    discipline: 'Matemática',
    level: '6º ano EF',
    poster: { interiorStyle: 'caderno', cadernoSemPauta: false },
    blocks: [{ id: 'b1', type: 'exemplo', title: 'Ex 1', content: 'Uma tira de 12 cm com $\\frac{3}{4}$ pintados.' }],
  };
  const hPauta = C.toApostila(base, { perfil: 'docente' });
  assert.ok(hPauta.includes('class="mlclean mlclean--caderno"'), 'capa coerente com Caderno ilustrado');
  assert.ok(hPauta.includes('class="mlbook ml-ed ml-cad"'), 'miolo coerente com Caderno ilustrado com pauta');
  assert.ok(!hPauta.includes('ml-cad-eco') || hPauta.indexOf('class="mlbook ml-ed ml-cad"') > 0);
  assert.ok(hPauta.includes('Caderno ilustrado (com pauta)'), 'colofão identifica Caderno ilustrado com pauta');
  assert.ok(hPauta.includes('Patrick Hand'), 'tipografia manuscrita declarada');
  assert.ok(hPauta.includes('data:font/woff2;base64'), 'fontes embutidas offline');

  const hEco = C.toApostila(Object.assign({}, base, { poster: { interiorStyle: 'caderno', cadernoSemPauta: true } }), { perfil: 'docente' });
  assert.ok(hEco.includes('mlclean--caderno mlclean--caderno-eco'), 'capa no modo econômico sem linhas');
  assert.ok(hEco.includes('class="mlbook ml-ed ml-cad ml-cad-eco"'), 'miolo no modo econômico sem linhas');
  assert.ok(hEco.includes('Caderno ilustrado (econômico sem linhas)'), 'colofão identifica modo econômico');

  const hLud = C.toApostila(Object.assign({}, base, { poster: { interiorStyle: 'ludico' } }), { perfil: 'docente' });
  assert.ok(hLud.includes('mlclean--ludico') && !hLud.includes('ml-cad"'), 'Lúdico / HQ não alterado');
});
