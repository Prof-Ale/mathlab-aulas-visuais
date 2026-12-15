'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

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

/* Espera deterministica por condicao observavel no navegador (sem sleep):
   textos como "Erro de persistencia:" e "Versao: idb-tx-v1" ja estao na tela
   antes da operacao assincrona terminar, entao waitForSelector com eles
   retorna cedo demais e a leitura seguinte corre com o evento onabort. */
async function esperarCondicao(page, fn, arg) {
  await page.waitForFunction(fn, arg, { timeout: 30000 });
}

function syntheticExport(version) {
  return {
    schema: 'mathlab.biblioteca-export/1',
    geradoEm: '2026-12-14',
    versaoCatalogo: version,
    aviso: 'Fixture sintetica IndexedDB real.',
    obras: [{
      id: 'MRD-IDB-2099-0001',
      referencia: 'Autor IDB. Obra Teste 6o ano. Editora Teste, 2026.',
      titulo: 'Obra IndexedDB Real 6o ano',
      subtitulo: null,
      editora: 'Editora Teste',
      anoPublicacao: 2026,
      anoEscolar: '6o ano',
      etapa: 'Ensino Fundamental',
      tipoMaterial: 'livro_didatico_estudante',
      colecao: 'Colecao IDB',
      nivelAnalise: 'nivel_2',
      secoes: [
        { titulo: 'Figuras geometricas espaciais', paginaInicio: 2, paginaFim: 8, habilidadesBncc: ['EF06MA17'], bimestre: 4, eixo: 'Geometria', topicos: ['Poliedros'], grupo: null, anoEscolar: '6o ano' },
        { titulo: 'Sistema de numeracao decimal', paginaInicio: 9, paginaFim: 15, habilidadesBncc: ['EF06MA01'], bimestre: 1, eixo: 'Numeros', topicos: ['Decimal'], grupo: null, anoEscolar: '6o ano' }
      ],
      limites: []
    }]
  };
}

test('Ressalva 4: IndexedDB real em navegador (falha de abertura, transacao, cota, rollback, reload e migracao)', {
  skip: !chromium && 'Playwright nao instalado neste ambiente.',
  timeout: 120000
}, async () => {
  const { server, origin } = await serve();
  let browser;
  const tmpFile1 = path.join(os.tmpdir(), 'mathlab-idb-v1-' + process.pid + '.json');
  const tmpFile2 = path.join(os.tmpdir(), 'mathlab-idb-v2-' + process.pid + '.json');
  try {
    fs.writeFileSync(tmpFile1, JSON.stringify(syntheticExport('idb-v1')), 'utf8');
    fs.writeFileSync(tmpFile2, JSON.stringify(syntheticExport('idb-v2')), 'utf8');

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    // 1. Importacao normal no IndexedDB real e cache minimo em localStorage
    await page.goto(origin + '/index.html', { waitUntil: 'networkidle' });
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    await page.setInputFiles('#mrd-global-file', tmpFile1);
    await page.waitForSelector('text=Versão: idb-v1');

    const idbCheck = await page.evaluate(async () => {
      const ls = JSON.parse(localStorage.getItem('mathlab.mrd.global.v1') || 'null');
      const dbRec = await new Promise((resolve, reject) => {
        const req = indexedDB.open('mathlab_mrd_db', 1);
        req.onsuccess = () => {
          const tx = req.result.transaction('mrd_store', 'readonly');
          const g = tx.objectStore('mrd_store').get('biblioteca_global_v1');
          g.onsuccess = () => { req.result.close(); resolve(g.result || null); };
          g.onerror = () => { req.result.close(); reject(g.error); };
        };
        req.onerror = () => reject(req.error);
      });
      return { ls, hasCatalogInIdb: Boolean(dbRec && dbRec.catalog && dbRec.catalog.obras.length === 1) };
    });
    assert.equal(idbCheck.ls.cacheSchema, 'mathlab.mrd.cache-meta/1');
    assert.equal(idbCheck.ls.catalog, undefined);
    assert.equal(idbCheck.hasCatalogInIdb, true);

    // 2. Falha de transacao no IndexedDB real: rollback de selecao e confirmacao de volume sem sucesso falso
    await page.evaluate(() => {
      window.__origIdbPut = IDBObjectStore.prototype.put;
      window.__idbPutCalls = 0;
      IDBObjectStore.prototype.put = function () {
        window.__idbPutCalls += 1;
        throw new DOMException('TransactionInactiveError', 'TransactionInactiveError');
      };
    });
    await page.click('button[data-a="mrdselwork"][data-id="MRD-IDB-2099-0001"]');
    await esperarCondicao(page, () => window.__idbPutCalls >= 1);
    await page.waitForSelector('text=Erro de persistência:');
    await page.waitForSelector('text=Seleções ativas: 0');

    await page.selectOption('select[data-a="mrdconfirmvol"][data-id="MRD-IDB-2099-0001"]', 'Volume 4');
    await esperarCondicao(page, () => window.__idbPutCalls >= 2 && Object.keys(window.MathLabMRD.service.getVolumeConfirmations()).length === 0);
    await page.waitForSelector('text=Erro de persistência:');
    const confAposFalha = await page.evaluate(() => window.MathLabMRD.service.getVolumeConfirmations());
    assert.deepEqual(confAposFalha, {});

    // 3. Erro de cota no IndexedDB real preserva catalogo anterior (idb-v1)
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = function () {
        window.__idbPutCalls += 1;
        throw new DOMException('QuotaExceededError', 'QuotaExceededError');
      };
    });
    await page.setInputFiles('#mrd-global-file', tmpFile2);
    await esperarCondicao(page, () => window.__idbPutCalls >= 3);
    await page.waitForSelector('text=Erro de persistência:');
    await page.waitForSelector('text=Versão: idb-v1');

    // Restaura put original, seleciona obra e recarrega para comprovar persistencia real
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = window.__origIdbPut;
    });
    await page.click('button[data-a="mrdselwork"][data-id="MRD-IDB-2099-0001"]');
    await page.waitForSelector('text=Seleções ativas: 1');
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    await page.waitForSelector('text=Versão: idb-v1');
    await page.waitForSelector('text=Seleções ativas: 1');

    // 4. Migracao de registro legado v1 (catalog em localStorage) para IndexedDB real no reload
    await page.evaluate(async () => {
      await window.MathLabMRD.service.clearLibrary();
      const legacy = {
        catalog: {
          schema: 'mathlab.biblioteca-export/1',
          geradoEm: '2026-12-10',
          versaoCatalogo: 'legado-v1',
          aviso: 'Registro legado',
          obras: [{
            id: 'MRD-LEG-001',
            titulo: 'Obra Legada Migrada',
            anoEscolar: '6o ano',
            secoes: [{ titulo: 'Secao Legada', paginaInicio: 1, paginaFim: 4, habilidadesBncc: ['EF06MA01'] }],
            limites: []
          }]
        },
        version: 'legado-v1',
        selections: [{ workId: 'MRD-LEG-001', sectionTitle: 'Secao Legada', selectedAt: '2026-12-10T00:00:00.000Z' }]
      };
      localStorage.setItem('mathlab.mrd.global.v1', JSON.stringify(legacy));
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    await page.waitForSelector('text=Obra Legada Migrada');
    const postMigr = await page.evaluate(() => JSON.parse(localStorage.getItem('mathlab.mrd.global.v1') || 'null'));
    assert.equal(postMigr.cacheSchema, 'mathlab.mrd.cache-meta/1');
    assert.equal(postMigr.catalog, undefined);

    // 5. Falha de abertura do IndexedDB impede falsa disponibilidade
    const page2 = await context.newPage();
    await page2.addInitScript(() => {
      indexedDB.open = function () {
        const req = {};
        setTimeout(() => {
          req.error = new DOMException('OpenFailed', 'UnknownError');
          if (typeof req.onerror === 'function') req.onerror({ target: req });
        }, 0);
        return req;
      };
    });
    await page2.goto(origin + '/index.html', { waitUntil: 'networkidle' });
    await page2.click('#grp-organizar');
    await page2.click('[data-t="mrd"]');
    await page2.setInputFiles('#mrd-global-file', tmpFile1);
    await page2.waitForSelector('text=Erro de persistência:');
    await page2.waitForSelector('text=Nenhuma biblioteca MRD importada no momento.');
  } finally {
    if (fs.existsSync(tmpFile1)) fs.unlinkSync(tmpFile1);
    if (fs.existsSync(tmpFile2)) fs.unlinkSync(tmpFile2);
    if (browser) await browser.close();
    server.close();
  }
});

test('Ponto 2: transacao real readwrite no IndexedDB com abortamento (onabort/onerror), rollback e preservacao apos reload', {
  skip: !chromium && 'Playwright nao instalado neste ambiente.',
  timeout: 120000
}, async () => {
  const { server, origin } = await serve();
  let browser;
  const tmpFile1 = path.join(os.tmpdir(), 'mathlab-idb-tx1-' + process.pid + '.json');
  const tmpFile2 = path.join(os.tmpdir(), 'mathlab-idb-tx2-' + process.pid + '.json');
  try {
    fs.writeFileSync(tmpFile1, JSON.stringify(syntheticExport('idb-tx-v1')), 'utf8');
    fs.writeFileSync(tmpFile2, JSON.stringify(syntheticExport('idb-tx-v2')), 'utf8');

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    // 1. Grava estado inicial real (idb-tx-v1, selecao e confirmacao de volume)
    await page.goto(origin + '/index.html', { waitUntil: 'networkidle' });
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    await page.setInputFiles('#mrd-global-file', tmpFile1);
    await page.waitForSelector('text=Versão: idb-tx-v1');
    await page.click('button[data-a="mrdselwork"][data-id="MRD-IDB-2099-0001"]');
    await page.waitForSelector('text=Seleções ativas: 1');
    await page.selectOption('select[data-a="mrdconfirmvol"][data-id="MRD-IDB-2099-0001"]', 'Volume 4');
    await page.waitForSelector('text=Volume 4 · Volume confirmado pelo professor');

    // 2. Testa abortamento real em transacao readwrite direta do IndexedDB (preservando registro anterior)
    const directAbort = await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('mathlab_mrd_db', 1);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      try {
        const events = { aborted: false, reqError: null };
        await new Promise((resolve) => {
          const tx = db.transaction('mrd_store', 'readwrite');
          const store = tx.objectStore('mrd_store');
          const req = store.put({ adulterado: true }, 'biblioteca_global_v1');
          req.addEventListener('error', () => { events.reqError = req.error ? req.error.name : 'error'; });
          tx.addEventListener('abort', () => { events.aborted = true; resolve(); });
          tx.abort();
        });
        const preserved = await new Promise((resolve, reject) => {
          const tx = db.transaction('mrd_store', 'readonly');
          const req = tx.objectStore('mrd_store').get('biblioteca_global_v1');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        return { events, preservedVersion: preserved && preserved.version };
      } finally {
        db.close();
      }
    });
    assert.equal(directAbort.events.aborted, true);
    assert.equal(directAbort.preservedVersion, 'idb-tx-v1');

    // 3. Executa operacao real put() seguida de tx.abort() assincrono na UI (onabort/onerror reais, sem excecao sincrona)
    await page.evaluate(() => {
      window.__idbTxEvents = { aborts: 0, errors: 0, completes: 0 };
      window.__origIdbPutReal = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function () {
        const req = window.__origIdbPutReal.apply(this, arguments);
        const tx = this.transaction;
        req.addEventListener('error', () => { window.__idbTxEvents.errors += 1; });
        tx.addEventListener('abort', () => { window.__idbTxEvents.aborts += 1; });
        tx.addEventListener('complete', () => { window.__idbTxEvents.completes += 1; });
        tx.abort();
        return req;
      };
    });

    // Tenta alterar selecao, confirmacao de volume e importar nova versao durante abortamento real
    await page.click('button[data-a="mrdselwork"][data-id="MRD-IDB-2099-0001"]');
    await esperarCondicao(page, () => window.__idbTxEvents.aborts >= 1 && window.__idbTxEvents.errors >= 1);
    await page.waitForSelector('text=Erro de persistência:');
    await page.waitForSelector('text=Seleções ativas: 1');

    await page.selectOption('select[data-a="mrdconfirmvol"][data-id="MRD-IDB-2099-0001"]', 'Volume 1');
    await esperarCondicao(page, () => window.__idbTxEvents.aborts >= 2 && window.__idbTxEvents.errors >= 2 && window.MathLabMRD.service.getVolumeConfirmations()['MRD-IDB-2099-0001'] === 'Volume 4');
    await page.waitForSelector('text=Erro de persistência:');
    const confRolledBack = await page.evaluate(() => window.MathLabMRD.service.getVolumeConfirmations());
    assert.equal(confRolledBack['MRD-IDB-2099-0001'], 'Volume 4');

    await page.setInputFiles('#mrd-global-file', tmpFile2);
    await esperarCondicao(page, () => window.__idbTxEvents.aborts >= 3 && window.__idbTxEvents.errors >= 3);
    await page.waitForSelector('text=Versão: idb-tx-v1');

    const txEvents = await page.evaluate(() => window.__idbTxEvents);
    assert.ok(txEvents.aborts >= 3, 'Esperados eventos onabort reais nas transacoes IndexedDB');
    assert.ok(txEvents.errors >= 3, 'Esperados eventos onerror reais nas requisicoes abortadas');
    assert.equal(txEvents.completes, 0, 'Transacao abortada nao deve disparar oncomplete');

    // 4. Erro assincrono isolado da requisicao (ConstraintError com preventDefault: transacao conclui sem onabort, mas escrita falha)
    await page.evaluate(() => {
      window.__idbAsyncOpEvents = { reqErrors: 0, txErrors: 0, txAborts: 0, txCompletes: 0 };
      IDBObjectStore.prototype.put = function (val, key) {
        const req = IDBObjectStore.prototype.add.call(this, val, key);
        const tx = this.transaction;
        req.addEventListener('error', (ev) => {
          ev.preventDefault();
          window.__idbAsyncOpEvents.reqErrors += 1;
        });
        tx.addEventListener('error', () => { window.__idbAsyncOpEvents.txErrors += 1; });
        tx.addEventListener('abort', () => { window.__idbAsyncOpEvents.txAborts += 1; });
        tx.addEventListener('complete', () => { window.__idbAsyncOpEvents.txCompletes += 1; });
        return req;
      };
    });
    await page.setInputFiles('#mrd-global-file', tmpFile2);
    await esperarCondicao(page, () => window.__idbAsyncOpEvents.reqErrors >= 1 && window.__idbAsyncOpEvents.txCompletes >= 1);
    await page.waitForSelector('text=Erro de persistência:');
    await page.waitForSelector('text=Versão: idb-tx-v1');
    const asyncEv = await page.evaluate(() => window.__idbAsyncOpEvents);
    assert.ok(asyncEv.reqErrors >= 1, 'Esperado request.onerror assincrono real (ConstraintError)');
    assert.equal(asyncEv.txAborts, 0, 'Com preventDefault na requisicao, transacao nao deve abortar');
    assert.ok(asyncEv.txCompletes >= 1, 'Transacao deve concluir, mas backend rejeita pela falha da requisicao');

    // Verifica consistencia do cache minimo localStorage apos falhas
    const lsCheck = await page.evaluate(() => JSON.parse(localStorage.getItem('mathlab.mrd.global.v1') || 'null'));
    assert.equal(lsCheck.cacheSchema, 'mathlab.mrd.cache-meta/1');
    assert.equal(lsCheck.version, 'idb-tx-v1');
    assert.equal(lsCheck.selections.length, 1);
    assert.equal(lsCheck.catalog, undefined);

    // 5. Restaura put() e recarrega a aplicacao para confirmar estado real preservado no banco
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = window.__origIdbPutReal;
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    await page.waitForSelector('text=Versão: idb-tx-v1');
    await page.waitForSelector('text=Seleções ativas: 1');
    await page.waitForSelector('text=Volume 4 · Volume confirmado pelo professor');

    // 6. Nova operacao apos recuperacao (importa idb-tx-v2 e confirma persistencia apos segundo reload)
    await page.setInputFiles('#mrd-global-file', tmpFile2);
    await page.waitForSelector('text=Versão: idb-tx-v2');
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    await page.waitForSelector('text=Versão: idb-tx-v2');
    await page.waitForSelector('text=Seleções ativas: 1');
  } finally {
    if (fs.existsSync(tmpFile1)) fs.unlinkSync(tmpFile1);
    if (fs.existsSync(tmpFile2)) fs.unlinkSync(tmpFile2);
    if (browser) await browser.close();
    server.close();
  }
});
