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

function createSyntheticMrd(versaoCatalogo, pageStart, pageEnd, skillCode) {
  return {
    schema: 'mathlab.biblioteca-export/1',
    geradoEm: '2026-12-14',
    versaoCatalogo,
    aviso: 'Fixture sintetica E2E Plano por Unidades.',
    obras: [
      {
        id: 'MRD-MAT-2099-0021',
        referencia: 'Autor Sintetico. Obra Geometria 6o ano Vol. 4. Editora Teste, 2026.',
        titulo: 'Obra Sintetica Geometria 6o ano Volume 4',
        subtitulo: null,
        editora: 'Editora Teste',
        anoPublicacao: 2026,
        anoEscolar: '6o ano',
        etapa: 'Ensino Fundamental',
        tipoMaterial: 'livro_didatico_estudante',
        colecao: 'Colecao Sintetica',
        nivelAnalise: 'nivel_2_estrutural',
        secoes: [{
          titulo: 'Figuras geometricas espaciais',
          paginaInicio: pageStart,
          paginaFim: pageEnd,
          habilidadesBncc: [skillCode],
          bimestre: 4,
          eixo: 'Geometria',
          topicos: ['Poliedros e planificacoes'],
          grupo: null,
          anoEscolar: '6o ano'
        }],
        limites: ['Uso exclusivamente referencial']
      },
      {
        id: 'MRD-MAT-2099-0022',
        referencia: 'Autor Sintetico. Obra Sem Secao. Editora Teste, 2026.',
        titulo: 'Obra Sintetica Sem Secao',
        subtitulo: null,
        editora: 'Editora Teste',
        anoPublicacao: 2026,
        anoEscolar: '6o ano',
        etapa: 'Ensino Fundamental',
        tipoMaterial: 'livro_didatico_estudante',
        colecao: 'Colecao Sintetica',
        nivelAnalise: 'nivel_1',
        secoes: [],
        limites: []
      }
    ]
  };
}

test('Achado B: E2E completo do Plano por Unidades no navegador (fluxo de 29 passos e casos negativos)', {
  skip: !chromium && 'Playwright nao instalado neste ambiente.',
  timeout: 120000
}, async () => {
  const { server, origin } = await serve();
  let browser;
  const consoleErrors = [];
  const tmp1 = path.join(root, 'tests', '.tmp-pu-v1.json');
  const tmp2 = path.join(root, 'tests', '.tmp-pu-v2.json');
  try {
    fs.writeFileSync(tmp1, JSON.stringify(createSyntheticMrd('2026-12-14-v1', 2, 8, 'EF06MA17')), 'utf8');
    fs.writeFileSync(tmp2, JSON.stringify(createSyntheticMrd('2026-12-14-v2', 10, 18, 'EF06MA17')), 'utf8');

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__copiedTexts = [];
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (t) => { window.__copiedTexts.push(String(t)); },
          readText: async () => window.__copiedTexts[window.__copiedTexts.length - 1] || ''
        },
        configurable: true
      });
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });

    // 1. Abrir aplicacao e verificar biblioteca ausente em Plano por Unidades (caso negativo)
    await page.goto(origin + '/index.html', { waitUntil: 'networkidle' });
    await page.click('#grp-criar');
    await page.click('[data-t="plano"]');
    await page.waitForSelector('text=MRD global não importada');
    await page.waitForSelector('#pl-ctx-status');
    const ctxIncomp = await page.innerText('#pl-ctx-status');
    assert.match(ctxIncomp, /Contexto curricular incompleto/);

    // 2-5. Importar biblioteca MRD sintetica, selecionar obra e secao, confirmar metadados
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    await page.setInputFiles('#mrd-global-file', tmp1);
    await page.waitForSelector('text=Obra Sintetica Geometria 6o ano Volume 4');
    await page.click('details summary:has-text("Seções reais")');
    await page.click('input[data-a="mrdtogglesec"][data-id="MRD-MAT-2099-0021"]');
    await page.waitForSelector('text=Seleções ativas: 1');

    // 6-10. Abrir Plano por Unidades, informar ano 6 e bimestre 4, conferir cruzamento e gerar pedido
    await page.click('#grp-criar');
    await page.click('[data-t="plano"]');
    await page.selectOption('#pl-curr-ano', '6');
    await page.selectOption('#pl-curr-bim', '4');
    await page.waitForSelector('#pl-ctx-status');
    const ctxOk = await page.innerText('#pl-ctx-status');
    assert.match(ctxOk, /6º ano\/série, 4º bimestre/);
    assert.match(ctxOk, /documental\(is\) por código BNCC declarado na MRD \(validação pedagógica pendente\)/);

    await page.fill('#pl-disc', 'Matemática');
    await page.fill('#pl-lvl', '6º ano EF');
    await page.fill('#pl-top', 'Geometria Espacial');
    await page.fill('#pl-dur', '4 aulas');
    await page.click('[data-a="copyplanreq"]');
    const reqPlanoText = await page.evaluate(() => window.__copiedTexts[window.__copiedTexts.length - 1] || '');
    assert.ok(reqPlanoText.length > 50, 'Pedido de plano deve ser capturado integralmente');
    assert.match(reqPlanoText, /REFERÊNCIAS SELECIONADAS NA BIBLIOTECA MRD/);
    assert.match(reqPlanoText, /Obra Sintetica Geometria 6o ano Volume 4/);
    assert.match(reqPlanoText, /Figuras geometricas espaciais/);
    assert.match(reqPlanoText, /EF06MA17/);
    assert.match(reqPlanoText, /mathlab\.blueprint\/1/);

    // Caso negativo: JSON invalido na importacao de plano
    await page.fill('#pl-resp', '{"invalido":true}');
    await page.click('[data-a="importplan"]');
    await page.waitForSelector('#card-plano', { state: 'detached' }).catch(() => {});

    // 11-15. Inserir plano sintetico valido, importar, conferir unidades e aprovar com snapshot
    const planoJson = {
      schema: 'mathlab.blueprint/1',
      title: 'Geometria Espacial 6o ano',
      discipline: 'Matemática',
      level: '6º ano EF',
      topic: 'Poliedros e planificações',
      duration: '4 aulas',
      objectives: ['EF06MA17'],
      units: [
        { id: 'u1', title: 'Sólidos geométricos', goal: 'Identificar faces, vértices e arestas', blockTypes: ['conceito', 'atividade'], mustCover: ['Poliedros'], dependsOn: [] },
        { id: 'u2', title: 'Planificações', goal: 'Relacionar sólidos e planificações', blockTypes: ['exemplo', 'atividade'], mustCover: ['Prismas e pirâmides'], dependsOn: ['u1'] }
      ],
      limitations: ['Uso de referencia sintetica']
    };
    await page.fill('#pl-resp', JSON.stringify(planoJson));
    await page.click('[data-a="importplan"]');
    await page.waitForSelector('#card-plano');
    await page.fill('#pl-quem', 'Prof. Alessandro');
    await page.click('[data-a="approveplan"]');
    await page.waitForFunction(() => (document.querySelector('#plano-estado')?.textContent || '').includes('Plano aprovado por Prof. Alessandro'));
    await page.waitForSelector('text=Proveniência MRD congelada na aprovação');

    // 16-22. Gerar pedido da primeira unidade, verificar referencias congeladas, aplicar unidade 1 e conferir rastreabilidade
    await page.click('[data-a="copyunitreq"]');
    const reqUnidadeText = await page.evaluate(() => window.__copiedTexts[window.__copiedTexts.length - 1] || '');
    assert.ok(reqUnidadeText.length > 50, 'Pedido da unidade deve ser capturado integralmente');
    assert.match(reqUnidadeText, /Referências MRD congeladas na aprovação/);
    assert.match(reqUnidadeText, /Obra Sintetica Geometria 6o ano Volume 4/);
    assert.match(reqUnidadeText, /Figuras geometricas espaciais/);
    assert.match(reqUnidadeText, /Unidade "u1"/);

    // Caso negativo: unidade fora da sequencia (u2 antes de u1) nao altera progresso nem blocos
    await page.fill('#pl-ures', JSON.stringify({
      schema: 'mathlab.unit/1',
      unitId: 'u2',
      blocks: [{ type: 'conceito', title: 'Planificação', content: 'Fora de ordem.' }]
    }));
    await page.click('[data-a="applyunit"]');
    const estadoAposRejeicao = await page.evaluate(() => {
      const bp = window.__mathlab.lib().plans[0];
      return { progressKeys: Object.keys(bp.progress || {}), material: bp.material };
    });
    assert.deepEqual(estadoAposRejeicao.progressKeys, []);
    assert.equal(estadoAposRejeicao.material, null);

    // Aplicar u1 valida
    await page.fill('#pl-ures', JSON.stringify({
      schema: 'mathlab.unit/1',
      unitId: 'u1',
      blocks: [{ type: 'conceito', title: 'Poliedros', content: 'Sólidos limitados por faces poligonais.' }],
      forNextUnit: { terms: ['Poliedro'], notation: [], assumed: ['Faces e vértices'] },
      limitations: []
    }));
    await page.click('[data-a="applyunit"]');
    await page.waitForSelector('text=1 blocos até agora');

    const rast = await page.evaluate(() => {
      const lib = window.__mathlab.lib();
      return window.MathLabCore.exportarRastreabilidadeBlueprint(lib.plans[0]);
    });
    assert.equal(rast.schema, 'mathlab.rastreabilidade-blueprint/1');
    assert.equal(rast.mrdVersion, '2026-12-14-v1');
    assert.equal(rast.mrdReferences[0].workId, 'MRD-MAT-2099-0021');
    assert.equal(rast.mrdReferences[0].sectionTitle, 'Figuras geometricas espaciais');
    assert.equal(rast.unidades[0].gerada, true);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-a="dlplanrast"]')
    ]);
    assert.match(download.suggestedFilename(), /^rastreabilidade-plano-.*\.json$/);

    // 23-24. Recarregar aplicacao e conferir persistencia
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('#grp-criar');
    await page.click('[data-t="plano"]');
    await page.waitForSelector('text=Plano aprovado por Prof. Alessandro');

    // Caso negativo: mudanca de bimestre invalida aprovacao e bloqueia unidade
    await page.selectOption('#pl-curr-bim', '3');
    await page.waitForFunction(() => (document.querySelector('#plano-estado')?.textContent || '').includes('Aprovação desatualizada'));
    assert.equal(await page.locator('[data-a="applyunit"]').count(), 0);

    // Restaura bimestre 4
    await page.selectOption('#pl-curr-bim', '4');
    await page.waitForFunction(() => (document.querySelector('#plano-estado')?.textContent || '').includes('Plano aprovado por Prof. Alessandro'));

    // 25-29. Alterar referencia MRD (nova versao com paginas alteradas), comprovar bloqueio, reaprovar e aplicar u2
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    await page.setInputFiles('#mrd-global-file', tmp2);
    await page.waitForSelector('text=Versão: 2026-12-14-v2');

    await page.click('#grp-criar');
    await page.click('[data-t="plano"]');
    await page.waitForFunction(() => (document.querySelector('#plano-estado')?.textContent || '').includes('Aprovação desatualizada'));
    assert.equal(await page.locator('[data-a="applyunit"]').count(), 0);

    // Recarrega apos invalidacao e confirma que permanece invalidado
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('#grp-criar');
    await page.click('[data-t="plano"]');
    await page.waitForFunction(() => (document.querySelector('#plano-estado')?.textContent || '').includes('Aprovação desatualizada'));

    // Reaprovar com nova versao e aplicar u2
    await page.fill('#pl-quem', 'Prof. Alessandro');
    await page.click('[data-a="approveplan"]');
    await page.waitForFunction(() => (document.querySelector('#plano-estado')?.textContent || '').includes('Plano aprovado por Prof. Alessandro'));
    await page.fill('#pl-ures', JSON.stringify({
      schema: 'mathlab.unit/1',
      unitId: 'u2',
      blocks: [{ type: 'exemplo', title: 'Planificação do cubo', content: 'Seis quadrados congruentes.' }],
      forNextUnit: { terms: ['Planificação'], notation: [], assumed: [] },
      limitations: []
    }));
    await page.click('[data-a="applyunit"]');
    await page.waitForSelector('text=Todas as unidades foram geradas.');

    const snapAtualizado = await page.evaluate(() => {
      const lib = window.__mathlab.lib();
      return lib.plans[0].snapshotAprovado;
    });
    assert.equal(snapAtualizado.mrdVersion, '2026-12-14-v2');
    assert.equal(snapAtualizado.mrdReferencias[0].pages.start, 10);

    // Caso negativo: adulteracao direta do snapshot no estado persistido bloqueia
    await page.evaluate(() => {
      const lib = JSON.parse(localStorage.getItem('mathlab.lib.v2') || '{}');
      lib.plans[0].snapshotAprovado.ano = 9;
      localStorage.setItem('mathlab.lib.v2', JSON.stringify(lib));
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('#grp-criar');
    await page.click('[data-t="plano"]');
    await page.waitForFunction(() => (document.querySelector('#plano-estado')?.textContent || '').includes('Snapshot de aprovação adulterado'));

    assert.deepEqual(consoleErrors, [], 'Erros no console durante E2E Plano por Unidades: ' + consoleErrors.join(' | '));
  } finally {
    if (fs.existsSync(tmp1)) fs.unlinkSync(tmp1);
    if (fs.existsSync(tmp2)) fs.unlinkSync(tmp2);
    if (browser) await browser.close();
    server.close();
  }
});
