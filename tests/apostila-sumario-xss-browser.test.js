'use strict';
/* Auditoria 17/12/2026 (P1): o sumário e a página de continuação da apostila são
   montados pelo script de paginação a partir de data-t, que o navegador devolve
   já decodificado. Sem escapar, um título de bloco com marcação virava elemento
   e executava no navegador do aluno. */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/core.js');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch (_) { chromium = null; }

const TITULO = 'Frações & "razões" <img src=x id=injetado onerror=pwn(1)> e <b id=negrito>grosso</b>';

test('apostila: título de bloco com marcação aparece como texto no sumário e não executa', { skip: !chromium && 'playwright ausente' }, async () => {
  const browser = await chromium.launch();
  try {
    for (const perfil of ['estudante', 'docente']) {
      const m = C.demo();
      m.blocks[0].title = TITULO;
      const html = C.toApostila(m, { perfil });
      const page = await browser.newPage();
      const disparos = [];
      await page.exposeFunction('pwn', (x) => disparos.push(x));
      await page.setContent(html, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      const r = await page.evaluate(() => ({
        injetado: !!document.getElementById('injetado'),
        negrito: !!document.getElementById('negrito'),
        sumario: (document.querySelector('.mltoc') || { textContent: '' }).textContent,
      }));
      await page.close();
      assert.deepEqual(disparos, [], perfil + ': nenhum script executou');
      assert.equal(r.injetado, false, perfil + ': título não vira elemento');
      assert.equal(r.negrito, false, perfil + ': título não vira elemento');
      assert.ok(r.sumario.includes('<img src=x id=injetado onerror=pwn(1)>') && r.sumario.includes('Frações & "razões"'),
        perfil + ': o sumário mostra o título como texto, com o & intacto');
    }
  } finally { await browser.close(); }
});
