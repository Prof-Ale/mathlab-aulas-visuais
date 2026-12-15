'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

let chromium;
try { ({ chromium } = require('playwright')); } catch (_) { chromium = null; }

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const clean = (req.url || '/').split('?')[0];
      const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
      const full = path.resolve(ROOT, rel);
      if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(full);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      const a = srv.address();
      resolve({ srv, url: 'http://127.0.0.1:' + a.port + '/index.html' });
    });
  });
}

const sec = (titulo, ini, fim, hab) => ({ titulo, paginaInicio: ini, paginaFim: fim, habilidadesBncc: hab, bimestre: null, eixo: null, topicos: [], grupo: null });
const EXPORT = {
  schema: 'mathlab.biblioteca-export/1', geradoEm: '2099-01-01', versaoCatalogo: '2099-01-01',
  obras: [
    { id: 'MRD-MAT-2099-0001', titulo: 'Matemática: 6º ano — Volume 1', subtitulo: 'Livro do Estudante — 1º Bimestre', editora: 'Secretaria da Educação', anoEscolar: '6º ano', tipoMaterial: 'livro_didatico_estudante', referencia: 'Fictícia', limites: [], secoes: [sec('Sistema de numeração decimal', 10, 20, ['EF06MA01'])] },
    { id: 'MRD-MAT-2099-0101', titulo: 'Outro livro — 7º ano — Volume 1', subtitulo: 'Manual', editora: 'Editora Y', anoEscolar: '7º ano', tipoMaterial: 'manual_do_professor', referencia: 'Fictícia', limites: [], secoes: [sec('Números inteiros', 1, 9, ['EF07MA03'])] }
  ]
};

test('UI MRD: selecionar volume oficial do 6º ano e card de gerar novo JSON', { skip: !chromium ? 'Playwright nao instalado neste ambiente.' : false }, async (t) => {
  const { srv, url } = await startServer();
  const browser = await chromium.launch({ headless: true });
  t.after(async () => { await browser.close(); srv.close(); });
  const context = await browser.newContext();
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin }).catch(() => {});
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="mrd"]');
  await page.waitForSelector('#mrd-unified-state');
  await page.setInputFiles('#mrd-global-file', { name: 'mathlab-biblioteca-export.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(EXPORT)) });
  await page.waitForSelector('[data-mrd-state="importacao_concluida"]');

  assert.match(await page.innerText('body'), /Gere um novo JSON/);
  assert.match(await page.innerText('body'), /npm run export:aulas-visuais/);
  await page.click('button[data-a="mrdcomando"]');

  await page.click('button[data-a="mrdselvolume"][data-v="Volume 1"]');
  await page.waitForTimeout(150);
  const sel = await page.evaluate(() => window.MathLabMRD.service.getSelections());
  assert.deepEqual(sel.map((s) => s.workId), ['MRD-MAT-2099-0001'], 'só o volume oficial do 6º ano, sem o livro do 7º ano');
});
