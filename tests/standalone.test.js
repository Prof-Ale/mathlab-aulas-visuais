'use strict';
/* Regressão (homologação MRD+Motion+Aulas, bloqueio 3): o standalone
   commitado estava defasado (1.6.0/2.1 vs manifest 1.11.0/2.3) e a suíte só
   passava porque um teste de navegador reconstruía dist/ no meio da
   execução — resultado dependente de ordem. Este teste compara o arquivo
   COMMITADO (git HEAD) com um build novo em memória, sem escrever em disco:
   falha apontando a defasagem independentemente de ordem ou de rebuild
   prévio na árvore de trabalho (ex.: workflow Pages roda npm run build
   antes de npm test). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { buildStandalone } = require('../tools/build-standalone.js');

const root = path.join(__dirname, '..');
const DIST_REL = 'dist/mathlab-standalone.html';

function committedStandalone() {
  try {
    return execFileSync('git', ['show', 'HEAD:' + DIST_REL], {
      cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch (_) {
    return null; // sem git/HEAD (ex.: ZIP): cai para o arquivo da árvore
  }
}

function pacoteDe(html) {
  const m = /"pacote":"([^"]+)"/.exec(html || '');
  return m ? m[1] : '(sem manifesto embutido)';
}

test('standalone commitado está atual em relação às fontes (sem depender de ordem)', () => {
  const fresh = buildStandalone();
  const committed = committedStandalone();
  const alvo = committed != null ? committed : fs.readFileSync(path.join(root, DIST_REL), 'utf8');
  const origem = committed != null ? 'commitado (git HEAD)' : 'da árvore de trabalho';
  assert.ok(
    alvo === fresh,
    'dist/mathlab-standalone.html ' + origem + ' está DEFASADO: pacote embutido ' +
    pacoteDe(alvo) + ' vs build atual ' + pacoteDe(fresh) +
    ' (' + Buffer.byteLength(alvo) + ' vs ' + Buffer.byteLength(fresh) + ' bytes). ' +
    'Rode `npm run build` e commite dist/mathlab-standalone.html junto com a mudança de código.'
  );
});

test('standalone é offline: zero requisições externas e manifesto atual embutido', () => {
  const html = buildStandalone();
  assert.ok(!/<script\s+src="/i.test(html), 'sem <script src= externo');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.ok(!/<link\s+rel="stylesheet"\s+href="/i.test(head), 'sem stylesheet externo');
  assert.ok(!html.includes('fonts.googleapis.com') && !html.includes('fonts.gstatic.com'), 'sem fontes externas');
  assert.ok(!html.includes('../assets/fontes/'), 'sem caminho relativo de fontes');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.ok(html.includes('"pacote":"' + manifest.pacote + '"'), 'pacote embutido bate com manifest.json');
  assert.ok(html.includes('"versao":"' + manifest.contrato.versao + '"'), 'contrato embutido bate com manifest.json');
  assert.ok(html.includes('MathLabMotion') && html.includes('window.__mathlab'), 'adaptador Motion e app embutidos');
});
