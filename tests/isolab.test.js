'use strict';
/* Fase 1 IsoLab (PR #94): catálogo congelado determinístico, whitelist de
   ecossistema, só vínculos aprovados expostos e as cinco saídas da unidade. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const C = require('../js/core.js');
const I = require('../js/isolab.js');
const QR = require('../js/qr-svg.js');
const catalogo = require('../data/integracao/isolab-catalogo.js');
const aprovacoes = require('../data/integracao/isolab-aprovacoes.js');

const unidadeFracoes = () => ({
  schema: 'mathlab.material/2', contractVersion: '2.4',
  title: 'Frações equivalentes', discipline: 'Matemática', level: '6º ano', duration: '2 aulas',
  objectives: ['Comparar e ordenar frações'],
  blocks: [
    { id: 'b1', type: 'problematizacao', title: 'Duas pizzas', content: 'Quem comeu mais?' },
    { id: 'b2', type: 'conceito', title: 'Equivalência', content: 'Mesma área, partes menores.' },
  ],
  ecossistema: { isolab: { cenaId: 'matematica-fracoes', passo: 4 } },
});

test('catálogo congelado: IsoLab 0.12.1, 60 cenas inteiras, conceito/fórmula 60/60', () => {
  assert.equal(catalogo.versaoIsoLab, '0.12.1');
  assert.equal(aprovacoes.isolab.versao, '0.12.1');
  assert.equal(catalogo.totalCenas, 60);
  assert.equal(catalogo.cenas.length, 60);
  assert.ok(catalogo.cenas.every((c) => c.conceitoChave && c.formulaPrincipal && c.totalPassos >= 1));
  assert.equal(catalogo.cenas.filter((c) => c.area === 'Física').length, 38);
  assert.equal(catalogo.cenas.filter((c) => c.area === 'Matemática').length, 22);
  assert.ok(Object.isFrozen(catalogo) && Object.isFrozen(catalogo.cenas));
});

test('escopo curricular: piloto aprovado, Física fora_de_escopo navegável, resto sem vínculo', () => {
  assert.equal(catalogo.cenas.filter((c) => c.escopoCurricular === 'piloto-aprovado').length, 5);
  assert.equal(catalogo.cenas.filter((c) => c.escopoCurricular === 'fora_de_escopo').length, 38);
  assert.equal(catalogo.cenas.filter((c) => c.escopoCurricular === 'sem-vinculo-aprovado').length, 17);
  // fora_de_escopo não é rebaixamento: deep-link funciona igual
  assert.match(I.deepLink('fisica-gravitacao', 2), /#fisica-gravitacao\?passo=2$/);
  // mediação sugerida só nas 5 do piloto, marcada rascunho
  const comSugestao = catalogo.cenas.filter((c) => c.mediacaoSugerida);
  assert.equal(comSugestao.length, 5);
  assert.ok(comSugestao.every((c) => c.mediacaoSugerida.status === 'rascunho'));
});

test('sync determinístico: duas gerações byte-idênticas e iguais ao módulo commitado', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'isolab-sync-'));
  const fixture = path.join(root, 'tests/fixtures/isolab-catalogo-0.12.1.json');
  const saidas = ['a.js', 'b.js'].map((nome) => {
    const destino = path.join(tmp, nome);
    execFileSync(process.execPath, [path.join(root, 'tools/sincronizar-isolab.mjs'), '--input', fixture, '--output', destino], { encoding: 'utf8' });
    return fs.readFileSync(destino, 'utf8');
  });
  assert.equal(saidas[0], saidas[1]);
  assert.equal(saidas[0], fs.readFileSync(path.join(root, 'data/integracao/isolab-catalogo.js'), 'utf8'));
  assert.ok(!/geradoEm|toISOString/.test(saidas[0]), 'sem timestamp no módulo congelado');
});

test('sync rejeita catálogo que se declare fonte de aprovação curricular', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'isolab-sync-'));
  const adulterado = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/isolab-catalogo-0.12.1.json'), 'utf8'));
  adulterado.cenas[0].curriculum = { status: 'aprovado' };
  const entrada = path.join(tmp, 'catalogo.json');
  fs.writeFileSync(entrada, JSON.stringify(adulterado));
  assert.throws(
    () => execFileSync(process.execPath, [path.join(root, 'tools/sincronizar-isolab.mjs'), '--input', entrada], { encoding: 'utf8', stdio: 'pipe' }),
    (e) => /não pode ser fonte de aprovação/.test(String(e.stderr))
  );
});

test('ecossistema: whitelist descarta lixo e vínculo não aprovado não sobrevive', () => {
  const limpo = C.normalizeEcossistema({
    isolab: {
      cenaId: 'matematica-fracoes', passo: 4, catalogoVersao: '0.12.1',
      erroComum: 'Somar numeradores e denominadores.', campoInventado: 'x',
      vinculos: [
        { curriculumKey: '6|2|OBJ-004', objetivoId: 'OBJ-004', bnccCodigos: ['EF06MA07', 'lixo'], status: 'aprovado' },
        { curriculumKey: '6|2|OBJ-005', objetivoId: 'OBJ-005', status: 'sugerido' },
        { curriculumKey: 'chave-errada', objetivoId: 'OBJ-009', status: 'aprovado' },
      ],
    },
    motionLab: { habilitado: true, extra: 1 },
    outroModulo: { habilitado: true },
  });
  assert.deepEqual(Object.keys(limpo).sort(), ['isolab', 'motionLab']);
  assert.ok(!('campoInventado' in limpo.isolab));
  assert.equal(limpo.isolab.vinculos.length, 1);
  assert.deepEqual(limpo.isolab.vinculos[0].bnccCodigos, ['EF06MA07']);
  assert.deepEqual(limpo.motionLab, { habilitado: true });
  assert.equal(C.normalizeEcossistema('lixo'), null);
  assert.equal(C.normalizeEcossistema({ isolab: { cenaId: 'ID INVÁLIDO!' } }), null);
});

test('ecossistema: round-trip normalize duas vezes sem perda nem duplicação', () => {
  const uma = C.normalize(unidadeFracoes());
  const duas = C.normalize(JSON.parse(JSON.stringify(uma)));
  assert.deepEqual(duas.ecossistema, uma.ecossistema);
  assert.equal(duas.contractVersion, '2.4');
});

test('unidade: passo com clamp, mediação do piloto como rascunho, vínculos do registro', () => {
  const mat = unidadeFracoes();
  mat.ecossistema.isolab.passo = 99;
  const u = I.montarUnidade(mat);
  assert.equal(u.passo, u.cena.totalPassos);
  assert.equal(u.link, 'https://prof-ale.github.io/mathlab-isolab/#matematica-fracoes?passo=4');
  assert.equal(u.mediacao.status, 'rascunho');
  assert.ok(u.mediacao.perguntaDisparadora.length > 10);
  assert.deepEqual(u.vinculos.map((v) => v.curriculumKey), ['6|2|OBJ-004', '6|2|OBJ-005']);
  assert.deepEqual(Object.keys(u.bnccAgrupados), ['EF06MA07']);
});

test('unidade: vínculo declarado fora do registro nunca é exposto', () => {
  const mat = unidadeFracoes();
  mat.ecossistema.isolab.vinculos = [
    { curriculumKey: '9|1|OBJ-999', objetivoId: 'OBJ-999', bnccCodigos: ['EF09MA99'], status: 'aprovado' },
  ];
  const u = I.montarUnidade(mat);
  assert.equal(u.vinculos.length, 0, 'aprovação inventada no material é ignorada');
  const plano = I.planoSeduc(u);
  assert.ok(!plano.includes('OBJ-999') && !plano.includes('EF09MA99'));
});

test('unidade: cena de Física gera saídas sem declarar cobertura curricular', () => {
  const mat = unidadeFracoes();
  mat.title = 'Gravitação';
  mat.ecossistema = { isolab: { cenaId: 'fisica-gravitacao', passo: 2 } };
  const u = I.montarUnidade(mat);
  assert.equal(u.vinculos.length, 0);
  assert.match(I.planoSeduc(u), /fora do escopo da base de objetivos de Matemática/);
  assert.ok(I.slideHtml(u).includes('#fisica-gravitacao?passo=2'));
});

test('saídas write-once: slide com deep-link, apostila com QR, plano, vídeo e card', () => {
  const s = I.saidas(unidadeFracoes());
  assert.ok(s.slideHtml.includes('href="https://prof-ale.github.io/mathlab-isolab/#matematica-fracoes?passo=4"'));
  assert.ok(s.slideHtml.includes('data-isolab-offline') && s.slideHtml.includes('Simulação interativa online'));
  assert.ok(s.slideHtml.includes('navigator.onLine') && s.slideHtml.includes('file:'));
  assert.ok(s.apostilaHtml.includes('<svg') && s.apostilaHtml.includes('QR Code para a simulação IsoLab'));
  assert.ok(s.apostilaHtml.includes('Pergunta disparadora'));
  assert.ok(s.apostilaHtml.includes('@page{size:A4'));
  assert.match(s.planoSeducMarkdown, /### EF06MA07/);
  assert.match(s.planoSeducMarkdown, /Justificativa metodológica/);
  assert.match(s.planoSeducMarkdown, /Rascunho para revisão editorial/);
  assert.equal(s.roteiroVideo.schema, 'mathlab.video-curto/1');
  assert.ok(s.roteiroVideo.duracaoAlvoSegundos >= 45 && s.roteiroVideo.duracaoAlvoSegundos <= 60);
  assert.ok(s.roteiroVideo.erroComumAlvo && s.roteiroVideo.conceitoChave && s.roteiroVideo.perguntaDisparadora);
  const fim = Math.max(...s.roteiroVideo.cenas.map((c) => c.fim));
  assert.equal(fim, s.roteiroVideo.duracaoAlvoSegundos);
  assert.deepEqual(s.roteiroVideo.cenas.map((c) => [c.inicio, c.fim]), [[0, 14], [14, 29], [29, 44], [44, 52]]);
  const erro = s.roteiroVideo.cenas.find((c) => c.papel === 'erro-comum');
  assert.match(erro.narracao, /^Muita gente tropeça aqui: [a-zà-ÿ]/);
  assert.ok(s.cardOfflineHtml.includes('Conceito-chave') && s.cardOfflineHtml.includes('offline'));
});

test('apostila: fallback SVG real injetado sob demanda entra sanitizado', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script><rect width="10" height="10"/></svg>';
  const s = I.saidas(unidadeFracoes(), { fallbackSvg: svg });
  assert.ok(s.apostilaHtml.includes('Imagem estática da cena'));
  assert.ok(!s.apostilaHtml.includes('alert(1)'));
});

test('QR offline: matriz e SVG determinísticos para o deep-link', () => {
  const url = 'https://prof-ale.github.io/mathlab-isolab/#matematica-fracoes?passo=4';
  const a = QR.qrMatrix(url);
  const b = QR.qrMatrix(url);
  assert.deepEqual(a, b);
  assert.equal(a.size, a.modules.length);
  assert.ok(a.modules.every((linha) => linha.length === a.size));
  const svg = QR.qrSvg(url, { titulo: 'QR teste' });
  assert.ok(svg.startsWith('<svg') && svg.includes('<title>QR teste</title>'));
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(svg), 'SVG sem referência externa');
});

test('material sem ecossistema não gera saída IsoLab inventada', () => {
  const mat = unidadeFracoes();
  delete mat.ecossistema;
  assert.equal(I.saidas(mat), null);
  mat.ecossistema = { isolab: { cenaId: 'cena-que-nao-existe' } };
  assert.equal(I.saidas(mat), null);
});

test('apostila A4: um único @page margin:0 e página IsoLab dentro do livro numerada', () => {
  const html = I.saidas(unidadeFracoes()).apostilaHtml;
  const regras = html.match(/@page\{[^}]*\}/g) || [];
  assert.deepEqual(regras, ['@page{size:A4;margin:0}'],
    'um segundo @page sobrescreveria a margem de todas as páginas e vazaria rodapés');
  assert.ok(html.includes('<section class="mlpage isolab-pagina"'));
  assert.ok(html.indexOf('isolab-pagina') < html.lastIndexOf('</div><script>'),
    'página IsoLab dentro de .mlbook, antes do script de paginação');
  assert.ok(!html.includes('@page{size:A4;margin:14mm}'));
});

test('apostila A4 com IsoLab: uma folha física por página lógica, sem vazias', {
  skip: (() => { try { require('playwright'); return false; } catch { return 'playwright não instalado'; } })(),
  timeout: 120000,
}, async () => {
  const { chromium } = require('playwright');
  const html = I.saidas(unidadeFracoes()).apostilaHtml;
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    const logicas = await page.evaluate(() => document.querySelectorAll('.mlpage').length);
    const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
    const fisicas = (pdf.toString('latin1').match(/\/Type \/Page[^s]/g) || []).length;
    assert.equal(fisicas, logicas, 'página lógica vazou para folha extra ou gerou folha vazia');
  } finally {
    await browser.close();
  }
});
