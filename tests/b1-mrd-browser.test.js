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

const VALID_EXPORT_V1 = {
  schema: 'mathlab.biblioteca-export/1',
  geradoEm: new Date().toISOString(),
  versaoCatalogo: '0.4.3',
  obras: [
    {
      id: 'MRD-MAT-2022-0001',
      titulo: 'Superacao Matematica 6o ano',
      editora: 'Moderna',
      anoEscolar: '6o ano',
      tipoMaterial: 'Livro didatico',
      referencia: 'Moderna, 2022',
      limites: ['Metadados'],
      secoes: [
        { titulo: 'Unidade 4 - Fracoes', paginaInicio: 90, paginaFim: 120, bimestre: 2, habilidadesBncc: ['EF06MA07'] }
      ]
    }
  ]
};

test('B1 E2E: painel unificado MRD, File System Access, fallback, erros amigaveis, offline e standalone', { skip: !chromium ? 'Playwright nao instalado neste ambiente.' : false }, async (t) => {
  const { srv, url } = await startServer();
  const browser = await chromium.launch({ headless: true });
  t.after(async () => { await browser.close(); srv.close(); });

  // Cenario A: Navegador COM File System Access API simulada via showOpenFilePicker
  const context = await browser.newContext();
  await context.addInitScript((exportJson) => {
    window.__mockFileState = {
      text: exportJson,
      lastModified: 1001,
      perm: 'granted'
    };
    window.showOpenFilePicker = async () => [{
      name: 'mathlab-biblioteca-export.json',
      queryPermission: async () => window.__mockFileState.perm,
      requestPermission: async () => window.__mockFileState.perm,
      getFile: async () => ({
        name: 'mathlab-biblioteca-export.json',
        size: window.__mockFileState.text.length,
        lastModified: window.__mockFileState.lastModified,
        text: async () => window.__mockFileState.text
      })
    }];
  }, JSON.stringify(VALID_EXPORT_V1));

  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="mrd"]');
  await page.waitForSelector('#mrd-unified-state');

  // 1. Estado inicial nao_configurada + botao Conectar Biblioteca MRD
  assert.equal(await page.getAttribute('#mrd-unified-state', 'data-mrd-state'), 'nao_configurada');
  await page.click('button[data-a="mrdconnect"]');
  await page.waitForSelector('[data-mrd-state="importacao_concluida"]');
  assert.match(await page.innerText('#mrd-unified-state'), /1 obra\(s\) e 1 seção\(ões\)/);

  // 2. Reabertura com permissao revogada -> falha_conexao preservando snapshot offline
  await page.evaluate(() => { window.__mockFileState.perm = 'denied'; });
  await page.click('button[data-a="mrdsynchandle"]');
  await page.waitForSelector('[data-mrd-state="falha_conexao"]');
  const worksAfterRevoke = await page.evaluate(() => window.MathLabMRD.service.getStatus().worksCount);
  assert.equal(worksAfterRevoke, 1);

  // 3. Reload offline -> snapshot persistido em IndexedDB como disponivel
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="mrd"]');
  await page.waitForSelector('#mrd-unified-state');
  assert.equal(await page.getAttribute('#mrd-unified-state', 'data-mrd-state'), 'disponivel');

  // 4. Envio por engano de Motion Lab, Material e arquivo corrompido via selecao manual
  await page.setInputFiles('#mrd-global-file', {
    name: 'motion-anim.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schema: 'mathlab.motion/1', contractVersion: '0.1.0', timeline: [] }))
  });
  await page.waitForSelector('[data-mrd-state="arquivo_invalido"]');
  assert.match(await page.innerText('#mrd-unified-state'), /Motion Lab/);

  await page.setInputFiles('#mrd-global-file', {
    name: 'aula.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schema: 'mathlab.material/2', title: 'Aula', blocks: [] }))
  });
  await page.waitForSelector('[data-mrd-state="arquivo_invalido"]');
  assert.match(await page.innerText('#mrd-unified-state'), /material/i);

  await page.setInputFiles('#mrd-global-file', {
    name: 'quebrado.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{nao-json')
  });
  await page.waitForSelector('[data-mrd-state="arquivo_invalido"]');
  const worksAfterRollback = await page.evaluate(() => window.MathLabMRD.service.getStatus().worksCount);
  assert.equal(worksAfterRollback, 1);
  await context.close();

  // Cenario B: Navegador SEM File System Access API (fallback) + Standalone file://
  const ctxFallback = await browser.newContext();
  await ctxFallback.addInitScript(() => { delete window.showOpenFilePicker; });
  const pageFb = await ctxFallback.newPage();
  const standaloneUrl = pathToFileURL(path.join(ROOT, 'dist', 'mathlab-standalone.html')).href;
  await pageFb.goto(standaloneUrl, { waitUntil: 'networkidle' });
  await pageFb.click('button[data-a="tab"][data-t="mrd"]');
  await pageFb.waitForSelector('#mrd-unified-state');
  const connectBtnCount = await pageFb.locator('button[data-a="mrdconnect"]').count();
  assert.equal(connectBtnCount, 0);
  await pageFb.setInputFiles('#mrd-global-file', {
    name: 'mathlab-biblioteca-export.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(VALID_EXPORT_V1))
  });
  await pageFb.waitForSelector('[data-mrd-state="importacao_concluida"]');
  assert.match(await pageFb.innerText('#mrd-unified-state'), /1 obra\(s\) e 1 seção\(ões\)/);
  await ctxFallback.close();
});
