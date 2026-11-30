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
