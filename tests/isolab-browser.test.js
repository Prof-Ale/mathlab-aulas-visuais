'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let chromium = null;
try {
  ({ chromium } = require('playwright'));
} catch (_) {
  chromium = null;
}

const root = path.join(__dirname, '..');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const full = path.join(root, rel);
      if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': mime[path.extname(full)] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, origin: 'http://127.0.0.1:' + server.address().port });
    });
  });
}

test('Eixo 10 E2E: navegador de 60 cenas IsoLab, 8 vinculos, poster sob demanda, revisao editorial e 5 saidas', {
  skip: !chromium && 'Playwright nao instalado neste ambiente.',
  timeout: 120000
}, async () => {
  const { server, origin } = await serve();
  let browser;
  const consoleErrors = [];
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });

    await page.goto(origin + '/index.html', { waitUntil: 'networkidle' });
    await page.click('#grp-criar');
    await page.click('[data-t="isolab"]');

    // Confirma 60 cenas (22 Matematica, 38 Fisica) e 8 vinculos sem importacao manual
    await page.waitForSelector('#iso-stats');
    const stats = await page.innerText('#iso-stats');
    assert.match(stats, /60 cenas \(22 Matemática · 38 Física\)/);
    assert.match(stats, /8 vínculo\(s\) curricular\(es\) aprovado\(s\)/);

    // Filtros: Fisica -> Matematica -> Com vinculo aprovado
    await page.selectOption('#iso-area', 'Física');
    assert.match(await page.innerText('#iso-count'), /Exibindo 38 de 60/);

    await page.selectOption('#iso-area', 'Matemática');
    assert.match(await page.innerText('#iso-count'), /Exibindo 22 de 60/);

    await page.selectOption('#iso-escopo', 'aprovado');
    const aprovCountTxt = await page.innerText('#iso-count');
    assert.ok(!aprovCountTxt.includes('Exibindo 0 de 60'));

    // Seleciona primeira cena aprovada; confirma ausencia de poster pre-carregado
    await page.click('#iso-list button[data-a="isosel"]');
    await page.waitForSelector('#iso-detail');
    assert.equal(await page.locator('#iso-poster-box').count(), 0);

    // Carrega poster/fallback sob demanda
    await page.click('[data-a="isoloadposter"]');
    await page.waitForSelector('#iso-poster-box');

    // Avanca passo e confirma deep-link e hash via replaceState
    const link1 = await page.innerText('#iso-deeplink');
    await page.click('[data-a="isopasso"][data-d="1"]');
    const link2 = await page.innerText('#iso-deeplink');
    assert.notEqual(link1, link2);
    assert.match(link2, /\?passo=2$/);

    // Revisao editorial explicita (separada por mediacao, plano e roteiro)
    assert.match(await page.innerText('#iso-status-mediacao'), /rascunho/);
    assert.match(await page.innerText('#iso-status-plano'), /rascunho/);
    assert.match(await page.innerText('#iso-status-roteiro'), /rascunho/);

    await page.fill('#iso-pergunta', 'O que muda quando alteramos o denominador?');
    await page.fill('#iso-erro', 'Somar numeradores e denominadores diretamente.');
    await page.fill('#iso-dua', 'Modelo visual manipulavel com barras e registro oral.');
    await page.check('#iso-chk-mediacao');
    assert.match(await page.innerText('#iso-status-mediacao'), /aprovado/);
    assert.match(await page.innerText('#iso-status-plano'), /rascunho/);

    // Testa as 5 saidas write-once
    for (const [tipo, pattern] of [
      ['card', /isolab-card/],
      ['slide', /Abrir simulação IsoLab/],
      ['apostila', /<svg/],
      ['plano', /Currículo Priorizado SP 2027/],
      ['video', /mathlab\.video-curto\/1/]
    ]) {
      await page.click('button[data-a="isosaida"][data-t="' + tipo + '"]');
      await page.waitForSelector('#iso-saida-preview');
      const txt = await page.innerText('#iso-saida-preview');
      assert.match(txt, pattern, 'Saida falhou para tipo: ' + tipo);
    }

    // Aplica cena no material (contrato 2.4)
    await page.click('[data-a="isoaplicar"]');
    const appliedCheck = await page.evaluate(() => {
      const lib = window.__mathlab.lib();
      const proj = lib.projects[0];
      const mat = proj.materials[0].versions[0].data;
      return {
        schema: mat.schema,
        cenaId: mat.ecossistema && mat.ecossistema.isolab && mat.ecossistema.isolab.cenaId,
        passo: mat.ecossistema && mat.ecossistema.isolab && mat.ecossistema.isolab.passo,
        statusMediacao: mat.ecossistema && mat.ecossistema.isolab && mat.ecossistema.isolab.statusMediacao
      };
    });
    assert.equal(appliedCheck.schema, 'mathlab.material/2');
    assert.ok(appliedCheck.cenaId);
    assert.equal(appliedCheck.passo, 2);
    assert.equal(appliedCheck.statusMediacao, 'aprovado');

    assert.deepEqual(consoleErrors, [], 'Erros no console durante E2E IsoLab: ' + consoleErrors.join(' | '));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
