'use strict';
// UX1 do cockpit: busca de função pelo nome, Planejar bimestre em dois
// toques, faixa do que falta no bimestre. Desenho em
// COCKPIT_NAVE_MAE_DESENHO_V0.md, caso número um da homologação do Fiscal.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Busca = require('../js/busca-funcao.js');
const root = path.join(__dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
const stylesCss = fs.readFileSync(path.join(root, 'css', 'styles.css'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

const ABAS = ['criar', 'motion', 'isolab', 'plano', 'curriculo', 'bimestre',
  'editor', 'poster', 'apostila', 'auditoria', 'exportar',
  'biblioteca', 'mrd', 'livro', 'escritor', 'apresentacao', 'diario', 'ajuda'];

test('catálogo cobre as 17 abas mais Ajuda, com grupo e frase', () => {
  assert.equal(Busca.CATALOGO.length, 18);
  assert.deepEqual(Busca.CATALOGO.map((e) => e.tab).sort(), ABAS.slice().sort());
  for (const e of Busca.CATALOGO) {
    assert.ok(e.grupo && e.nome && e.frase, e.tab + ' tem grupo, nome e frase');
  }
});

test('busca acha pelo nome e pelo sinônimo do professor, sem acento', () => {
  const casos = [
    ['bimestre', 'bimestre'], ['planejar', 'bimestre'], ['fiscal', 'bimestre'],
    ['capa', 'poster'], ['pôster', 'poster'], ['poster', 'poster'],
    ['exportar', 'exportar'], ['pdf', 'exportar'], ['imprimir', 'exportar'],
    ['referência', 'mrd'], ['referencia', 'mrd'], ['MRD', 'mrd'],
    ['slides', 'apresentacao'], ['vídeo', 'apresentacao'],
    ['diário', 'diario'], ['ajuda', 'ajuda'], ['currículo', 'curriculo'],
    ['cenas', 'isolab'], ['animação', 'motion'], ['apostila', 'apostila'],
    ['auditoria', 'auditoria'], ['livro', 'livro'], ['escrever', 'escritor']
  ];
  for (const [termo, tab] of casos) {
    const r = Busca.buscar(termo);
    assert.ok(r.length, 'busca "' + termo + '" acha algo');
    assert.equal(r[0].tab, tab, 'busca "' + termo + '" leva primeiro a ' + tab);
  }
});

test('busca vazia ensina com missões frequentes e termo sem resultado não inventa', () => {
  const sugestoes = Busca.buscar('');
  assert.ok(sugestoes.length >= 4 && sugestoes[0].tab === 'bimestre');
  assert.deepEqual(Busca.buscar('xyzzy inexistente'), []);
});

test('faixa do bimestre diz o que falta e o próximo clique, passo a passo', () => {
  let e = Busca.estadoBimestre({ objetivos: 0, mrdDisponivel: false, referencias: 0, planoOk: false, aprovado: false });
  assert.match(e.falta, /ano e o bimestre/i);
  e = Busca.estadoBimestre({ objetivos: 5, mrdDisponivel: false, referencias: 0, planoOk: false, aprovado: false });
  assert.match(e.falta, /Biblioteca MRD/);
  assert.equal(e.proximo.tab, 'mrd');
  e = Busca.estadoBimestre({ objetivos: 5, mrdDisponivel: true, referencias: 0, planoOk: false, aprovado: false });
  assert.match(e.falta, /selecionar referências/i);
  assert.equal(e.proximo.tab, 'mrd');
  e = Busca.estadoBimestre({ objetivos: 5, mrdDisponivel: true, referencias: 3, planoOk: false, aprovado: false });
  assert.match(e.falta, /pedido|resposta da IA/i);
  e = Busca.estadoBimestre({ objetivos: 5, mrdDisponivel: true, referencias: 3, planoOk: true, aprovado: false });
  assert.match(e.falta, /aprovar/i);
  e = Busca.estadoBimestre({ objetivos: 5, mrdDisponivel: true, referencias: 3, planoOk: true, aprovado: true });
  assert.match(e.falta, /fila/i);
});

test('tela de abertura tem busca de função e atalho Planejar bimestre visível', () => {
  assert.ok(indexHtml.includes('id="buscaFuncao"'), 'campo Buscar função na abertura');
  assert.ok(indexHtml.includes('id="buscaFuncaoResultados"'), 'área de resultados');
  assert.ok(/data-a="tab" data-t="bimestre"[^>]*>[^<]*Planejar bimestre/.test(indexHtml),
    'atalho Planejar bimestre em um toque a partir da abertura');
  assert.ok(indexHtml.includes('js/busca-funcao.js'), 'módulo carregado');
  assert.ok(manifest.arquivos ? manifest.arquivos.includes('js/busca-funcao.js')
    : JSON.stringify(manifest).includes('js/busca-funcao.js'), 'módulo no manifesto');
  assert.ok(appJs.includes('MathLabBuscaFuncao'), 'app liga a busca');
  assert.ok(appJs.includes('estadoBimestre'), 'faixa do que falta ligada no bimestre');
  assert.ok(stylesCss.includes('.busca-funcao'), 'estilo da busca');
});
