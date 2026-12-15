'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch (_) { chromium = null; }
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
      const full = path.join(ROOT, rel);
      if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: 'http://127.0.0.1:' + srv.address().port + '/index.html' }));
  });
}
const EXPORT = {
  schema: 'mathlab.biblioteca-export/1', geradoEm: '2026-12-15', versaoCatalogo: 'teste',
  obras: [{
    id: 'MRD-TESTE-1', titulo: 'Obra Sintetica Fracoes 6o ano', editora: 'Teste', anoEscolar: '6o ano',
    tipoMaterial: 'livro_didatico_estudante', referencia: 'Fixture sintetica.', limites: ['Metadados'],
    secoes: [{ titulo: 'Fracoes equivalentes', paginaInicio: 10, paginaFim: 20, bimestre: 2, habilidadesBncc: ['EF06MA07'], anoEscolar: '6o ano' }]
  }]
};

test('E2E validação docente: registrar, persistir, revogar no Planejar bimestre', { skip: !chromium && 'Playwright nao instalado.', timeout: 120000 }, async (t) => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ headless: true });
  t.after(async () => { await browser.close(); srv.close(); });
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="mrd"]');
  await page.setInputFiles('#mrd-global-file', { name: 'export.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(EXPORT)) });
  await page.waitForSelector('text=Obra Sintetica Fracoes');
  await page.waitForTimeout(500);
  await page.locator('details summary:has-text("Seções reais")').first().click();
  await page.waitForTimeout(200);
  const chk = page.locator('input[data-a="mrdtogglesec"]').first();
  if (!(await chk.isChecked())) await chk.check();
  await page.waitForTimeout(1000);
  await page.evaluate(() => localStorage.setItem('mathlab.bim', JSON.stringify({ ano: '6', bimestre: '2', min: '50', fontes: [], aprovPor: 'Prof. Teste E2E' })));
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="bimestre"]');
  await page.waitForSelector('#bim-mrd-cruzamento');
  assert.match(await page.innerText('#bim-mrd-cruzamento'), /Validação pedagógica pendente/);
  // Sem justificativa: não registra.
  await page.locator('button[data-a="bimregistrarvalidacao"]').first().click();
  await page.waitForTimeout(300);
  assert.match(await page.innerText('#bim-mrd-cruzamento'), /Validação pedagógica pendente/);
  // Com justificativa: registra e persiste.
  await page.locator('input[data-val-just]').first().fill('A seção desenvolve frações equivalentes com exemplos e exercícios.');
  await page.locator('button[data-a="bimregistrarvalidacao"]').first().click();
  await page.waitForSelector('text=Validação docente registrada');
  assert.match(await page.innerText('#bim-mrd-cruzamento'), /Prof\. Teste E2E/);
  await page.screenshot({ path: path.join(ROOT, 'tests', '.tmp-validacao-desktop.png') });
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="bimestre"]');
  await page.waitForSelector('text=Validação docente registrada');
  // Revogar: volta pendente.
  await page.locator('button[data-a="bimrevogarvalidacao"]').first().click();
  await page.waitForSelector('text=Validação pedagógica pendente');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#bim-mrd-cruzamento').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(ROOT, 'tests', '.tmp-validacao-mobile.png') });
  assert.deepEqual(errors, []);
});
