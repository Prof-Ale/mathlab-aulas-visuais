'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/illustrated-engine.js');
const C = require('../js/core.js');

test('identifica fração explícita e produz SVG acessível', () => {
  const spec = I.infer({ title: 'Frações', content: 'A turma representa 3/4 do inteiro.' });
  assert.equal(spec.kind, 'fraction');
  const svg = I.render(spec);
  assert.match(svg, /<title/);
  assert.match(svg, /<desc/);
  assert.match(svg, /3\/4/);
  assert.match(svg, /role="img"/);
});

test('representa números inteiros em reta numérica', () => {
  const spec = I.infer({ title: 'Números inteiros', content: 'Localize -3, -2, -1, 0, 1, 2 e 3 na reta numérica.' });
  assert.equal(spec.kind, 'number-line');
  assert.match(I.render(spec), /negativos/i);
  assert.match(I.render(spec), /positivos/i);
});

test('reconhece proporção e figuras geométricas nomeadas', () => {
  assert.equal(I.infer({ title: 'Proporção', content: 'Razão entre 2 e 3.' }).kind, 'proportion');
  assert.match(I.illustrateBlock({ title: 'Triângulo', content: 'Classificação de triângulos.' }), /polygon/);
  assert.match(I.illustrateBlock({ title: 'Quadrado', content: 'Lados iguais.' }), /<rect/);
});

test('não inventa figura quando a evidência textual é insuficiente', () => {
  const spec = I.infer({ title: 'Pensamento crítico', content: 'Analise a situação e argumente.' });
  assert.equal(spec.kind, 'none');
  assert.equal(I.render(spec), '');
});

test('limita frações a representações inteiras e válidas', () => {
  assert.equal(I.render({ kind: 'fraction', values: [5, 4] }), '');
  assert.equal(I.render({ kind: 'fraction', values: [1, 0] }), '');
  assert.equal(I.render({ kind: 'fraction', values: [1, 13] }), '');
});

test('não escolhe numerador, denominador ou valores de razão ausentes no material', () => {
  assert.equal(I.illustrateBlock({ title: 'Frações', content: 'Estude numerador e denominador.' }), '');
  assert.equal(I.illustrateBlock({ title: 'Proporção', content: 'Razões entre grandezas.' }), '');
});

test('renderizador editorial integra SVG automático apenas no estilo Caderno', () => {
  const d = C.demo();
  d.poster = Object.assign({}, d.poster, { interiorStyle: 'caderno' });
  d.blocks = [{ type: 'exemplo', title: 'Frações', content: 'A turma representa 3/4 do inteiro.' }];
  const html = C.toApostila(d, { perfil: 'estudante' });
  assert.match(html, /data-generated-by="mathlab-illustrated-engine"/);
  assert.match(html, /Representação de 3\/4/);
  d.poster.interiorStyle = 'editorial';
  const editorial = C.toApostila(d, { perfil: 'estudante' });
  assert.doesNotMatch(editorial, /data-generated-by="mathlab-illustrated-engine"/);
});

test('reta numérica limita a escala para entradas fora do intervalo suportado', () => {
  assert.equal(I.render({ kind: 'number-line', values: [-1000000, 0, 1000000] }), '');
  assert.equal(I.render({ kind: 'number-line', values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }), '');
});

test('gera linha do tempo somente com dois ou mais anos explícitos', () => {
  const svg = I.illustrateBlock({ title: 'Linha do tempo', content: 'Linha do tempo: 1500, 1822 e 1889.' });
  assert.match(svg, /1500/);
  assert.match(svg, /1822/);
  assert.match(svg, /1889/);
  assert.equal(I.illustrateBlock({ title: 'Cronologia', content: 'Organize os acontecimentos em ordem.' }), '');
  assert.equal(I.illustrateBlock({ title: 'Linha do tempo', content: 'Linha do tempo: 1000, 1200, 1400, 1600, 1800 e 2000.' }), '');
});

test('representa molécula de água apenas com fórmula H2O explícita', () => {
  const svg = I.illustrateBlock({ title: 'Água', content: 'A fórmula molecular da água é H2O.' });
  assert.match(svg, /Molécula de água/);
  assert.match(svg, /oxigênio/);
  assert.equal(I.illustrateBlock({ title: 'Misturas', content: 'Água e óleo formam uma mistura.' }), '');
  assert.equal(I.illustrateBlock({ title: 'Peróxido', content: 'A fórmula do peróxido é H2O2.' }), '');
});

test('distingue célula vegetal e animal, sem inferir tipo celular genérico', () => {
  const vegetal = I.illustrateBlock({ title: 'Célula vegetal', content: 'Observe a célula vegetal.' });
  const animal = I.illustrateBlock({ title: 'Célula animal', content: 'Observe a célula animal.' });
  assert.match(vegetal, /cloroplastos/);
  assert.match(vegetal, /Parede celular/);
  assert.doesNotMatch(animal, /cloroplastos/);
  assert.equal(I.illustrateBlock({ title: 'Células', content: 'As células formam tecidos.' }), '');
  assert.equal(I.illustrateBlock({ title: 'Comparação celular', content: 'Compare célula vegetal e célula animal.' }), '');
});

test('representa vetor somente quando as duas componentes estão explícitas', () => {
  const svg = I.illustrateBlock({ title: 'Vetores', content: 'Considere o vetor (3, 4) no plano cartesiano.' });
  assert.match(svg, /v = \(3, 4\)/);
  assert.match(svg, /line/);
  assert.equal(I.illustrateBlock({ title: 'Vetores', content: 'Um vetor possui módulo e direção.' }), '');
});

test('gera esquema de pêndulo quando o modelo físico é nomeado', () => {
  const svg = I.illustrateBlock({ title: 'Pêndulo simples', content: 'Analise o movimento de um pêndulo simples.' });
  assert.match(svg, /Pêndulo simples/);
  assert.match(svg, /oscilação/);
});

test('planeja composição conforme densidade e estrutura do texto', () => {
  assert.equal(I.planComposition({ content: 'A fração representa partes iguais do inteiro.' }).layout, 'focus');
  const medium = 'A fração representa partes iguais do inteiro. '.repeat(10);
  assert.equal(I.planComposition({ content: medium }).layout, 'side');
  assert.equal(I.planComposition({ content: '- primeira ideia\n- segunda ideia' }).layout, 'stacked');
  assert.equal(I.planComposition({ content: 'Texto longo. '.repeat(120) }).layout, 'stacked');
});

test('normaliza controles por bloco e mantém valores padrão seguros', () => {
  const m = C.normalize({ title: 'Material', blocks: [{ type: 'conceito', title: 'Frações', content: 'Representamos 3/4.' }] });
  assert.deepEqual(m.blocks[0].illustration, { enabled: true, layout: 'auto', reviewed: false, reviewHash: '', reviewedBy: '', reviewedAt: '' });
  const off = C.normalize({ title: 'Material', blocks: [{ type: 'conceito', title: 'Frações', content: 'Representamos 3/4.', illustration: { enabled: false, layout: 'side' } }] });
  assert.deepEqual(off.blocks[0].illustration, { enabled: false, layout: 'side', reviewed: false, reviewHash: '', reviewedBy: '', reviewedAt: '' });
});

test('controle global e controle individual desativam geração automática', () => {
  const d = C.demo();
  d.poster = Object.assign({}, d.poster, { interiorStyle: 'caderno', illustrationsEnabled: true });
  d.blocks = [{ type: 'exemplo', title: 'Frações', content: 'A turma representa 3/4 do inteiro.', illustration: { enabled: true, layout: 'auto' } }];
  assert.match(C.toApostila(d, { perfil: 'estudante' }), /data-generated-by="mathlab-illustrated-engine"/);
  d.blocks[0].illustration.enabled = false;
  assert.doesNotMatch(C.toApostila(d, { perfil: 'estudante' }), /data-generated-by="mathlab-illustrated-engine"/);
  d.blocks[0].illustration.enabled = true;
  d.poster.illustrationsEnabled = false;
  assert.doesNotMatch(C.toApostila(d, { perfil: 'estudante' }), /data-generated-by="mathlab-illustrated-engine"/);
});

test('professor pode escolher a composição de um bloco sem alterar o conteúdo', () => {
  const d = C.demo();
  d.poster = Object.assign({}, d.poster, { interiorStyle: 'caderno' });
  d.blocks = [{ type: 'exemplo', title: 'Frações', content: 'A turma representa 3/4 do inteiro.', illustration: { enabled: true, layout: 'side' } }];
  const html = C.toApostila(d, { perfil: 'estudante' });
  assert.match(html, /data-layout="side"/);
  assert.match(html, /ml-illustration--side/);
  assert.match(html, /mlc-illustrated--side/);
  assert.match(html, /display:flow-root/);
  assert.match(html, /A turma representa 3\/4 do inteiro/);
});

test('prévia editorial retorna SVG seguro e respeita estilo e controle do bloco', () => {
  const d = C.demo();
  d.poster = Object.assign({}, d.poster, { interiorStyle: 'caderno' });
  const b = { id: 'preview-1', type: 'exemplo', title: 'Frações', content: 'Representamos 3/4 do inteiro.', illustration: { enabled: true, layout: 'auto' } };
  d.blocks = [b];
  const preview = C.previewIllustration(b, d);
  assert.match(preview, /ml-auto-illustration-preview/);
  assert.match(preview, /<svg/);
  assert.equal(C.previewIllustration(Object.assign({}, b, { illustration: { enabled: false, layout: 'auto' } }), d), '');
  d.poster.interiorStyle = 'editorial';
  assert.equal(C.previewIllustration(b, d), '');
});

test('gera gráfico de função afim somente com equação explícita', () => {
  const spec = I.infer({ title: 'Gráfico da função afim', content: 'y = 2x + 1' });
  assert.equal(spec.kind, 'linear-function');
  assert.deepEqual(spec.values, [2, 1]);
  const svg = I.render(spec);
  assert.match(svg, /Função afim/);
  assert.match(svg, /<path d=/);
  assert.match(svg, /janela x de menos 5 a 5/);
  assert.equal(I.illustrateBlock({ title: 'Equação', content: 'y = 2x + 1' }), '');
});

test('gera parábola a partir dos coeficientes explícitos da função quadrática', () => {
  const spec = I.infer({ title: 'Função quadrática', content: 'y = x² - 3x + 2' });
  assert.equal(spec.kind, 'quadratic-function');
  assert.deepEqual(spec.values, [1, -3, 2]);
  const svg = I.render(spec);
  assert.match(svg, /Função quadrática/);
  assert.match(svg, /<path d=/);
});

test('recusa gráficos com múltiplas equações ou coeficientes fora do intervalo', () => {
  assert.equal(I.illustrateBlock({ title: 'Gráfico da função quadrática', content: 'y = 8x² - 3x + 2' }), '');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de funções', content: 'y = 2x + 1 e y = -x + 3' }), '');
});

test('revisão docente da ilustração é vinculada ao hash do conteúdo e do motor', () => {
  const b = { id: 'review-1', type: 'visual', title: 'Função afim', content: 'y = 2x + 1', illustration: { enabled: true, layout: 'focus', reviewed: true, reviewedBy: 'Professora Ana', reviewedAt: '2026-12-13T10:00:00.000Z' } };
  b.illustration.reviewHash = C.hashIllustrationReview(b);
  assert.equal(C.illustrationReviewStatus(b).reviewed, true);
  const changed = C.clone(b);
  changed.content += ' Alteração posterior.';
  assert.equal(C.illustrationReviewStatus(changed).stale, true);
  const relayout = C.clone(b);
  relayout.illustration.layout = 'side';
  assert.equal(C.illustrationReviewStatus(relayout).stale, true);
});

test('normalização preserva metadados da revisão visual', () => {
  const m = C.normalize({ title: 'Material', blocks: [{ type: 'visual', title: 'Gráfico', content: 'y = 2x + 1', illustration: { enabled: true, layout: 'side', reviewed: true, reviewedBy: 'Prof. Alê', reviewedAt: '2026-12-13T10:00:00.000Z', reviewHash: 'abc123' } }] });
  assert.equal(m.blocks[0].illustration.reviewed, true);
  assert.equal(m.blocks[0].illustration.reviewedBy, 'Prof. Alê');
  assert.equal(m.blocks[0].illustration.reviewHash, 'abc123');
});

test('prompt de imagem assistida preserva o conteúdo de origem e proíbe dados inventados', () => {
  const d = C.demo();
  const b = { id: 'prompt-1', type: 'visual', title: 'Frações', content: 'Representamos 3/4 do inteiro.' };
  d.blocks = [b];
  const prompt = C.buildIllustrationPrompt(b, d);
  assert.match(prompt, /3\/4/);
  assert.match(prompt, /Não acrescente fatos/);
  assert.match(prompt, /Não escreva palavras/);
  assert.match(prompt, /Representamos 3\/4 do inteiro/);
});

test('imagem autoral anexada tem prioridade sobre a geração automática', () => {
  const d = C.demo();
  d.poster = Object.assign({}, d.poster, { interiorStyle: 'caderno' });
  d.blocks = [{ type: 'visual', title: 'Frações', content: 'Representamos 3/4 do inteiro.', image: { mime: 'image/png', data: 'aGVsbG8=', alt: 'Frações' }, illustration: { enabled: true, layout: 'auto' } }];
  const html = C.toApostila(d, { perfil: 'estudante' });
  assert.doesNotMatch(html, /data-generated-by="mathlab-illustrated-engine"/);
  assert.match(html, /data:image\/png;base64/);
});

test('Editor oferece prompt visual, anexação de imagem e revisão por bloco', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.match(app, /data-a="copyblockvisual"/);
  assert.match(app, /data-a="setblockimage"/);
  assert.match(app, /data-a="reviewillustration"/);
  assert.match(app, /data-a="clearillustrationreview"/);
  assert.match(app, /Nome de quem revisou/);
});

test('prévia automática cede lugar à imagem autoral anexada', () => {
  const d = C.demo();
  d.poster = Object.assign({}, d.poster, { interiorStyle: 'caderno' });
  const b = { id: 'image-1', type: 'visual', title: 'Frações', content: 'Representamos 3/4 do inteiro.', image: { mime: 'image/png', data: 'aGVsbG8=', alt: 'Representação de fração' }, illustration: { enabled: true, layout: 'auto' } };
  d.blocks = [b];
  assert.equal(C.previewIllustration(b, d), '');
  const html = C.toApostila(d, { perfil: 'estudante' });
  assert.doesNotMatch(html, /data-generated-by="mathlab-illustrated-engine"/);
  assert.match(html, /data:image\/png;base64/);
});

test('versão do motor ilustrado coincide com a versão registrada no manifesto', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  assert.equal(I.VERSION, manifest.capacidades.ilustracaoPedagogica.versao);
});

test('gera gráfico de barras apenas com categorias e valores explícitos', () => {
  const spec = I.infer({ title: 'Gráfico de barras', content: 'Maçã: 12\nBanana: 8\nPera: 5' });
  assert.equal(spec.kind, 'bar-chart');
  assert.deepEqual(spec.values, [{ label: 'Maçã', value: 12 }, { label: 'Banana', value: 8 }, { label: 'Pera', value: 5 }]);
  const svg = I.render(spec);
  assert.match(svg, /<title/);
  assert.match(svg, /<desc/);
  assert.match(svg, /Maçã/);
  assert.match(svg, /Banana/);
  assert.match(svg, /12/);
  assert.match(svg, /role="img"/);
});

test('gráfico de barras escapa rótulos e não infere valores ausentes', () => {
  const svg = I.illustrateBlock({ title: 'Gráfico de barras', content: '<Maçã>: 4\nPera & Uva: 7' });
  assert.match(svg, /&lt;Maçã&gt;/);
  assert.match(svg, /Pera &amp; Uva/);
  assert.equal(I.illustrateBlock({ title: 'Gráfico de barras', content: 'Maçã\nBanana' }), '');
  assert.equal(I.illustrateBlock({ title: 'Estatística', content: 'Maçã: 4\nBanana: 7' }), '');
});

test('gráfico de barras recusa categorias repetidas, valores negativos e excesso de categorias', () => {
  assert.equal(I.illustrateBlock({ title: 'Gráfico de barras', content: 'Maçã: 4\nmaçã: 7' }), '');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de barras', content: 'Maçã: -4\nBanana: 7' }), '');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de barras', content: 'Maçã: 4\nBanana: -7\nPera: 2' }), '', 'não pode descartar silenciosamente uma categoria negativa');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de barras', content: 'A: 1\nB: 2\nC: 3\nD: 4\nE: 5\nF: 6\nG: 7\nH: 8\nI: 9' }), '');
});



test('gráfico de linhas representa observações na ordem informada e preserva valores negativos', () => {
  const spec = I.infer({ title: 'Gráfico de linhas', content: 'Jan: 4\nFev: -2\nMar: 7' });
  assert.equal(spec.kind, 'line-chart');
  assert.deepEqual(spec.values, [{ label: 'Jan', value: 4 }, { label: 'Fev', value: -2 }, { label: 'Mar', value: 7 }]);
  const svg = I.render(spec);
  assert.match(svg, /<polyline/);
  assert.match(svg, /Jan/);
  assert.match(svg, /Fev/);
  assert.match(svg, /-2/);
  assert.match(svg, /<desc/);
});

test('gráfico de linhas recusa linhas malformadas, valores constantes e rótulos repetidos', () => {
  assert.equal(I.illustrateBlock({ title: 'Gráfico de linhas', content: 'Jan: 2\nFev: 3\nMar sem valor' }), '');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de linhas', content: 'Jan: 2\nFev: 2' }), '');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de linhas', content: 'Jan: 2\njan: 3' }), '');
});

test('gráfico de setores calcula participações somente a partir dos valores fornecidos', () => {
  const spec = I.infer({ title: 'Gráfico de setores', content: 'A: 25\nB: 75' });
  assert.equal(spec.kind, 'pie-chart');
  const svg = I.render(spec);
  assert.match(svg, /<path d=/);
  assert.match(svg, /25,0%/);
  assert.match(svg, /75,0%/);
  assert.match(svg, /Total: 100/);
  assert.match(svg, /<desc/);
});

test('gráfico de setores recusa dados incompletos, negativos, nulos ou categorias em excesso', () => {
  assert.equal(I.illustrateBlock({ title: 'Gráfico de setores', content: 'A: 2\nB sem valor' }), '');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de setores', content: 'A: -2\nB: 3' }), '');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de setores', content: 'A: 0\nB: 0' }), '');
  assert.equal(I.illustrateBlock({ title: 'Gráfico de setores', content: 'A: 1\nB: 2\nC: 3\nD: 4\nE: 5\nF: 6\nG: 7' }), '');
});

test('gráficos estatísticos escapam rótulos e não aceitam contexto genérico', () => {
  const svg = I.illustrateBlock({ title: 'Gráfico de setores', content: '<A>: 1\nB & C: 2' });
  assert.match(svg, /&lt;A&gt;/);
  assert.match(svg, /B &amp; C/);
  assert.equal(I.illustrateBlock({ title: 'Estatística', content: 'A: 1\nB: 2' }), '');
});


test('tabela de frequência calcula frequências relativas e acumuladas a partir das classes informadas', () => {
  const spec = I.infer({ title: 'Tabela de frequência', content: '0-10: 2\n10-20: 3\n20-30: 5' });
  assert.equal(spec.kind, 'frequency-table');
  assert.deepEqual(spec.values, [
    { start: 0, end: 10, frequency: 2 },
    { start: 10, end: 20, frequency: 3 },
    { start: 20, end: 30, frequency: 5 }
  ]);
  const svg = I.render(spec);
  assert.match(svg, /fr \(%\)/);
  assert.match(svg, /Fac/);
  assert.match(svg, /20,0/);
  assert.match(svg, /50,0/);
  assert.match(svg, /100,0/);
  assert.match(svg, /role="img"/);
});

test('histograma representa classes contíguas e de mesma amplitude', () => {
  const spec = I.infer({ title: 'Histograma', content: '0–10: 2\n10–20: 5\n20–30: 3' });
  assert.equal(spec.kind, 'histogram');
  const svg = I.render(spec);
  assert.match(svg, /<rect/);
  assert.match(svg, /0 a 10/);
  assert.match(svg, /10 a 20/);
  assert.match(svg, /Total de observações: 10/);
  assert.match(svg, /<desc/);
});

test('tabela de frequência e histograma recusam classes incompletas, sobrepostas, desiguais ou inválidas', () => {
  const invalid = [
    '0-10: 2\n10-20 sem frequência',
    '0-10: 2\n11-21: 3',
    '0-10: 2\n10-25: 3',
    '10-0: 2\n0-10: 3',
    '0-10: -2\n10-20: 3',
    '0-10: 0\n10-20: 0',
    '0-10: 2\n10-20: 3\n20-30: 4\n30-40: 5\n40-50: 6\n50-60: 7\n60-70: 8\n70-80: 9\n80-90: 10'
  ];
  for (const content of invalid) {
    assert.equal(I.illustrateBlock({ title: 'Tabela de frequência', content }), '');
    assert.equal(I.illustrateBlock({ title: 'Histograma', content }), '');
  }
});

test('classes de frequência com rótulos não numéricos ou sem contexto explícito não são inferidas', () => {
  assert.equal(I.illustrateBlock({ title: 'Estatística', content: '0-10: 2\n10-20: 3' }), '');
  assert.equal(I.illustrateBlock({ title: 'Histograma', content: 'Baixa: 2\nAlta: 3' }), '');
});

test('tabela e histograma escapam eixos não textuais e mantêm o motor na versão do manifesto', () => {
  const spec = I.infer({ title: 'Histograma', content: '0-10: 2\n10-20: 3' });
  assert.match(I.render(spec), /Total de observações: 5/);
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  assert.equal(I.VERSION, manifest.capacidades.ilustracaoPedagogica.versao);
});


test('diagrama de dispersão representa pares ordenados explícitos sem inferir correlação', () => {
  const spec = I.infer({ title: 'Diagrama de dispersão', content: '1; 2\n2; 4\n3; 3,5' });
  assert.equal(spec.kind, 'scatter-plot');
  assert.deepEqual(spec.values, [{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 3.5 }]);
  const svg = I.render(spec);
  assert.match(svg, /<circle/);
  assert.match(svg, /Variável x/);
  assert.match(svg, /Variável y/);
  assert.match(svg, /sem linha de tendência nem cálculo de correlação/);
  assert.match(svg, /role="img"/);
});

test('diagrama de dispersão recusa pares incompletos, malformados, repetidos ou fora do limite', () => {
  assert.equal(I.illustrateBlock({ title: 'Diagrama de dispersão', content: '1; 2\n2 sem coordenada' }), '');
  assert.equal(I.illustrateBlock({ title: 'Diagrama de dispersão', content: '1; 2\nx; 3' }), '');
  assert.equal(I.illustrateBlock({ title: 'Diagrama de dispersão', content: '1; 2\n1; 2' }), '');
  assert.equal(I.illustrateBlock({ title: 'Diagrama de dispersão', content: '100001; 2\n1; 3' }), '');
  assert.equal(I.illustrateBlock({ title: 'Estatística', content: '1; 2\n2; 3' }), '');
  assert.equal(I.illustrateBlock({ title: 'Diagrama de dispersão', content: '1; 2\n2; 3\n3; 4\n4; 5\n5; 6\n6; 7\n7; 8\n8; 9\n9; 10\n10; 11\n11; 12\n12; 13\n13; 14' }), '');
});

test('diagrama de dispersão representa valores negativos e pontos com uma coordenada constante', () => {
  const spec = I.infer({ title: 'Gráfico de dispersão', content: '-2; -3\n4; 5' });
  assert.equal(spec.kind, 'scatter-plot');
  const svg = I.render(spec);
  assert.match(svg, /-2/);
  assert.match(svg, /-3/);
  assert.equal((svg.match(/<circle /g) || []).length, 2);
  assert.equal(I.illustrateBlock({ title: 'Diagrama de dispersão', content: '1; 2\n2; 2\n3; 2' }).includes('linha de tendência'), true);
});



test('diagrama de dispersão recusa qualquer par repetido e preserva escala decimal pequena', () => {
  assert.equal(I.illustrateBlock({ title: 'Diagrama de dispersão', content: '1; 2\n1; 2\n2; 3' }), '');
  const svg = I.illustrateBlock({ title: 'Diagrama de dispersão', content: '0,001; 0,001\n0,002; 0,002' });
  assert.match(svg, /<circle/);
  const coords = Array.from(svg.matchAll(/<circle cx="([0-9.]+)" cy="([0-9.]+)"/g));
  assert.equal(coords.length, 2);
  assert.ok(Math.abs(Number(coords[0][1]) - Number(coords[1][1])) > 100);
  assert.ok(Math.abs(Number(coords[0][2]) - Number(coords[1][2])) > 30);
});

test('descrição acessível do diagrama de dispersão expõe todos os pares ordenados', () => {
  const svg = I.illustrateBlock({ title: 'Diagrama de dispersão', content: '1; 2\n3; 4' });
  assert.match(svg, /\(1, 2\); \(3, 4\)/);
});


test('diagrama de caixa calcula quartis pela mediana das metades e descreve os cinco números', () => {
  const spec = I.infer({ title: 'Diagrama de caixa', content: '1\\n2\\n3\\n4\\n5\\n6\\n7\\n8' });
  assert.equal(spec.kind, 'boxplot');
  const svg = I.render(spec);
  assert.match(svg, /Diagrama de caixa/);
  assert.match(svg, /Q1 2,5/);
  assert.match(svg, /mediana 4,5/);
  assert.match(svg, /Q3 6,5/);
  assert.match(svg, /máximo 8/);
  assert.match(svg, /sem classificação de valores atípicos/);
  assert.match(svg, /role="img"/);
});

test('diagrama de caixa trata quantidade ímpar e valores negativos', () => {
  const spec = I.infer({ title: 'Boxplot', content: '-5\\n-1\\n0\\n2\\n4\\n8\\n10' });
  assert.equal(spec.kind, 'boxplot');
  const svg = I.render(spec);
  assert.match(svg, /mínimo -5/);
  assert.match(svg, /mediana 2/);
  assert.match(svg, /máximo 10/);
});

test('diagrama de caixa recusa dados insuficientes, constantes, malformados e fora dos limites', () => {
  const invalid = ['1\\n2\\n3\\n4', '2\\n2\\n2\\n2\\n2', '1\\n2\\nx\\n4\\n5',
    '100001\\n2\\n3\\n4\\n5', Array.from({length:31},(_,i)=>String(i)).join('\\n')];
  for (const content of invalid) {
    assert.equal(I.illustrateBlock({ title: 'Diagrama de caixa', content }), '');
  }
  assert.equal(I.illustrateBlock({ title: 'Estatística', content: '1\\n2\\n3\\n4\\n5' }), '');
});

test('diagrama de caixa escapa a inferência lexical e mantém a versão do manifesto', () => {
  const spec = I.infer({ title: 'Boxplot', content: '1\\n2\\n3\\n4\\n5' });
  assert.equal(spec.kind, 'boxplot');
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  assert.equal(I.VERSION, manifest.capacidades.ilustracaoPedagogica.versao);
});
