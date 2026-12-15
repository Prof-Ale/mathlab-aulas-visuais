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
/* Mesma obra e mesma seção em volumes diferentes: identidade da validação
   precisa distinguir Volume 2 de Volume 3 (colisão P0 da PR #106). */
const obraVolume = (id, volume) => ({
  id, titulo: 'Obra Sintetica Fracoes 6o ano', colecao: volume, editora: 'Teste', anoEscolar: '6o ano',
  tipoMaterial: 'livro_didatico_estudante', referencia: 'Fixture sintetica.', limites: ['Metadados'],
  secoes: [{ titulo: 'Fracoes equivalentes', paginaInicio: 10, paginaFim: 20, bimestre: 2, habilidadesBncc: ['EF06MA07'], anoEscolar: '6o ano' }]
});
const EXPORT = {
  schema: 'mathlab.biblioteca-export/1', geradoEm: '2026-12-15', versaoCatalogo: 'teste',
  obras: [obraVolume('MRD-TESTE-V2', 'Volume 2'), obraVolume('MRD-TESTE-V3', 'Volume 3')]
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
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await page.waitForTimeout(200);
  const chks = page.locator('input[data-a="mrdtogglesec"]');
  assert.equal(await chks.count(), 2);
  for (let i = 0; i < 2; i++) if (!(await chks.nth(i).isChecked())) { await chks.nth(i).evaluate((el) => el.click()); await page.waitForTimeout(300); }
  await page.waitForTimeout(1000);
  await page.evaluate(() => localStorage.setItem('mathlab.bim', JSON.stringify({ ano: '6', bimestre: '2', min: '50', fontes: [], aprovPor: 'Prof. Teste E2E' })));
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="bimestre"]');
  await page.waitForSelector('#bim-mrd-cruzamento');
  const pendentes = () => page.locator('#bim-mrd-cruzamento span.pill.warn', { hasText: 'Validação pedagógica pendente' }).count();
  const registradas = () => page.locator('#bim-mrd-cruzamento .find.ok b', { hasText: 'Validação docente registrada' }).count();
  const botoesVolume = (v) => page.locator('button[data-a="bimregistrarvalidacao"][data-chave*="' + encodeURIComponent(v) + '"]').count();
  const pendentesInicial = await pendentes();
  assert.ok(pendentesInicial >= 2);
  assert.equal(await botoesVolume('Volume 2'), await botoesVolume('Volume 3'));
  const botoesV3Inicial = await botoesVolume('Volume 3');
  // Sem justificativa: não registra.
  await page.locator('button[data-a="bimregistrarvalidacao"]').first().click();
  await page.waitForTimeout(300);
  assert.equal(await pendentes(), pendentesInicial);
  // Validar só a primeira referência (Volume 2): Volume 3 segue pendente.
  const chaveV2 = await page.locator('button[data-a="bimregistrarvalidacao"]').first().getAttribute('data-chave');
  assert.match(chaveV2, /Volume%202/);
  const chaveV3 = chaveV2.replace('Volume%202', 'Volume%203');
  await page.locator('input[data-val-just]').first().fill('Volume 2 desenvolve frações equivalentes com exemplos e exercícios.');
  await page.locator('button[data-a="bimregistrarvalidacao"]').first().click();
  await page.waitForSelector('text=Validação docente registrada');
  assert.equal(await registradas(), 1);
  assert.equal(await pendentes(), pendentesInicial - 1, 'mesma obra/seção em outro volume não é validada implicitamente');
  assert.equal(await botoesVolume('Volume 3'), botoesV3Inicial);
  assert.match(await page.innerText('#bim-mrd-cruzamento'), /Prof\. Teste E2E/);
  await page.screenshot({ path: path.join(ROOT, 'tests', '.tmp-validacao-desktop.png') });
  // Persistência após reload, ainda só uma.
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="bimestre"]');
  await page.waitForSelector('text=Validação docente registrada');
  assert.equal(await registradas(), 1);
  assert.equal(await pendentes(), pendentesInicial - 1);
  // Validar a mesma seção no Volume 3: dois registros independentes persistem.
  const btnV3 = page.locator('button[data-a="bimregistrarvalidacao"][data-chave="' + chaveV3 + '"]');
  assert.equal(await btnV3.count(), 1);
  await page.locator('#' + await btnV3.getAttribute('data-just')).fill('Volume 3 retoma frações equivalentes com outros exercícios.');
  await btnV3.click();
  await page.waitForTimeout(300);
  assert.equal(await registradas(), 2);
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('button[data-a="tab"][data-t="bimestre"]');
  await page.waitForSelector('text=Validação docente registrada');
  assert.equal(await registradas(), 2);
  assert.equal(await pendentes(), pendentesInicial - 2);
  // Revogar a do Volume 2: só ela volta pendente, Volume 3 permanece registrada.
  await page.locator('button[data-a="bimrevogarvalidacao"][data-chave="' + chaveV2 + '"]').click();
  await page.waitForTimeout(300);
  assert.equal(await registradas(), 1);
  assert.equal(await pendentes(), pendentesInicial - 1);
  assert.equal(await page.locator('button[data-a="bimrevogarvalidacao"][data-chave="' + chaveV3 + '"]').count(), 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#bim-mrd-cruzamento').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const larguraPagina = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  assert.ok(larguraPagina.scroll <= larguraPagina.inner + 1, 'rolagem horizontal contida no componente, sem deslocar a página: ' + JSON.stringify(larguraPagina));
  await page.screenshot({ path: path.join(ROOT, 'tests', '.tmp-validacao-mobile.png') });
  assert.deepEqual(errors, []);
});
