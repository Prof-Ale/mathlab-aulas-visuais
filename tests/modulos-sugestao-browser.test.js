'use strict';
/* E2E Fase 2 (piloto frações 6º ano): a sugestão de módulo nasce 'sugerido'
   no Editor, nada é gravado sem o clique do professor, e o clique aprova
   gravando moduloId + evidência, preservando as edições existentes. */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch (_) { chromium = null; }
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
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

test('E2E sugestão de módulo: piloto frações 6º, aprova só no clique (desktop e mobile)',
  { skip: !chromium && 'Playwright nao instalado.', timeout: 120000 }, async (t) => {
    const material = C.normalize({
      title: 'Frações equivalentes', author: 'Prof. Alê', discipline: 'Matemática', level: '6º ano',
      topic: 'Frações', objectives: ['Comparar e ordenar frações associadas à ideia de partes de inteiros'],
      curriculum: { ano: 6, bimestres: [2], objetivoIds: ['OBJ-004', 'OBJ-005'], bnccCodigos: [] },
      blocks: [{ id: 'b1', type: 'conceito', title: 'Conceito', content: 'Edição docente do piloto, não apagar.' }],
    });
    const lib = {
      projects: [{
        id: 'p-piloto', name: 'Piloto frações', discipline: 'Matemática', level: '6º ano', archived: false,
        createdAt: '2026-12-16T00:00:00.000Z', log: [],
        materials: [{ id: 'm-piloto', cur: 'v1', versions: [{ vid: 'v1', at: '2026-12-16T00:00:00.000Z', note: 'Piloto', audit: { score: 0, level: 'pendente' }, data: material }] }],
      }],
      meta: {},
    };
    const { srv, url } = await serve();
    const browser = await chromium.launch({ headless: true });
    t.after(async () => { await browser.close(); srv.close(); });
    const page = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate((json) => localStorage.setItem('mathlab.lib.v2', json), JSON.stringify(lib));
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('button[data-a="openproj"]');
    await page.click('button[data-a="openmat"]');
    await page.waitForSelector('#sugestoes-modulo');
    const sug = await page.innerText('#sugestoes-modulo');
    assert.match(sug, /Sugestões de módulo para esta unidade/);
    assert.match(sug, /Frações \(6º ano\)/);
    assert.match(sug, /sugerido/);
    assert.match(sug, /BNCC em comum com a unidade: EF06MA07/);
    assert.match(sug, /Nada é adicionado sem o seu clique/);
    const botoes = page.locator('button[data-a="aprovarmodulo"]');
    assert.equal(await botoes.first().getAttribute('data-id'), 'fra', 'piloto: fra é a primeira sugestão');
    // Antes do clique: nenhum vínculo aprovado, nenhum bloco de fixação.
    assert.equal(await page.locator('text=Vínculo aprovado pelo professor').count(), 0);
    assert.ok(!(await page.content()).includes('MathLab/#fra'), 'link do módulo não existe antes da aprovação');
    await page.locator('#sugestoes-modulo').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(ROOT, 'tests', '.tmp-modulos-sugestao-desktop.png') });
    // Clique do professor aprova: bloco novo, edição preservada, evidência visível.
    await botoes.first().click();
    await page.waitForSelector('text=Vínculo aprovado pelo professor');
    const corpo = await page.content();
    assert.ok(corpo.includes('MathLab/#fra'), 'bloco aprovado traz o link do módulo');
    assert.ok(corpo.includes('Edição docente do piloto, não apagar.'), 'edição existente preservada');
    assert.equal(await page.locator('button[data-a="aprovarmodulo"][data-id="fra"]').count(), 0,
      'módulo aprovado não é sugerido de novo');
    // Salvar persiste moduloId + evidência da sugestão aprovada.
    await page.click('button[data-a="save"]');
    await page.waitForTimeout(400);
    const salvo = await page.evaluate(() => localStorage.getItem('mathlab.lib.v2'));
    assert.match(salvo, /"moduloId":"fra"/);
    assert.match(salvo, /"criterio":"bncc\+texto"/);
    assert.match(salvo, /"bnccComuns":\["EF06MA07"\]/);
    assert.match(salvo, /"evidenciaEsperada":"Acertar 10 questões/);
    // Mobile: sugestões restantes legíveis, sem rolagem horizontal da página.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#sugestoes-modulo').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const largura = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
    assert.ok(largura.scroll <= largura.inner + 1, 'sem deslocamento horizontal: ' + JSON.stringify(largura));
    await page.screenshot({ path: path.join(ROOT, 'tests', '.tmp-modulos-sugestao-mobile.png') });
    assert.deepEqual(errors, []);
  });
