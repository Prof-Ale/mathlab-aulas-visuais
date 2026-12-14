'use strict';
/* Testes da Etapa 1: estilo na tela Criar, Diario estruturado e fluxo completo no navegador (Playwright).
   Utiliza exclusivamente dados sinteticos, sem dados reais da MRD privada. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const root = path.join(__dirname, '..');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch (_) { /* CI instala Playwright; ambientes leves ignoram o teste E2E. */ }

function serveRoot() {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2'
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : decodeURIComponent(cleanUrl.slice(1));
      const filePath = path.join(root, rel);
      if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.statusCode = 404; res.end('Not found'); return;
      }
      res.setHeader('Content-Type', mime[path.extname(filePath)] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, origin: 'http://127.0.0.1:' + addr.port });
    });
  });
}

test('Entrega D e E: app.js expoe escolha de estilo na tela Criar (com Caderno ilustrado) e Diario estruturado sem preenchimento inventado', () => {
  const appSrc = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  assert.match(appSrc, /interiorStyle:\s*'editorial'/);
  assert.match(appSrc, /\['caderno',\s*'Caderno ilustrado'/);
  assert.match(appSrc, /S\.draft\.poster\.interiorStyle = el\.dataset\.v; S\.form\.interiorStyle = el\.dataset\.v;/);
  assert.match(appSrc, /function criarDiarioVazio\(\)/);
  assert.match(appSrc, /atividades_realizadas/);
  assert.match(appSrc, /evidencias_aprendizagem/);
  assert.match(appSrc, /dificuldades_observadas/);
  assert.match(appSrc, /intervencoes_pedagogicas/);
  assert.match(appSrc, /encaminhamentos/);
  assert.match(appSrc, /referencias_mrd/);
});

test('Playwright E2E Etapa 1: fluxo completo MRD global -> Planejar -> Portao -> Fila -> Rastreabilidade -> Diario -> Criar sem erros de console', {
  skip: !chromium && 'Playwright nao instalado neste ambiente.',
  timeout: 120000
}, async () => {
  const { server, origin } = await serveRoot();
  const consoleErrors = [];
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto(origin + '/', { waitUntil: 'networkidle' });

    // 1-6. Abrir Biblioteca MRD, importar JSON sintetico, validar, consultar e selecionar obra e secao
    await page.click('#grp-organizar');
    await page.click('[data-t="mrd"]');
    const syntheticExport = {
      schema: 'mathlab.biblioteca-export/1',
      geradoEm: '2026-12-14',
      versaoCatalogo: '2026-12-14-sintetico',
      aviso: 'Fixture sintetica de teste automatizado.',
      obras: [{
        id: 'MRD-MAT-2099-0010',
        referencia: 'Autor Sintetico. Obra Sintetica 6o ano Vol. 4. Editora Teste, 2026.',
        titulo: 'Obra Sintetica 6o ano Volume 4',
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
          paginaInicio: 2,
          paginaFim: 8,
          habilidadesBncc: ['EF06MA17'],
          bimestre: 4,
          eixo: 'Geometria',
          topicos: ['Poliedros e planificacoes'],
          grupo: null,
          anoEscolar: '6o ano'
        }],
        limites: []
      }]
    };
    const tmpExportPath = path.join(root, 'tests', '.tmp-mrd-e2e.json');
    fs.writeFileSync(tmpExportPath, JSON.stringify(syntheticExport), 'utf8');
    try {
      await page.setInputFiles('#mrd-global-file', tmpExportPath);
      await page.waitForSelector('text=Obra Sintetica 6o ano Volume 4');

      // Verifica persistencia sem duplicacao integral no localStorage e algoritmo SHA-256
      const persistCheck = await page.evaluate(() => {
        const ls = JSON.parse(localStorage.getItem('mathlab.mrd.global.v1') || 'null');
        return {
          cacheSchema: ls && ls.cacheSchema,
          hasCatalogInLs: Boolean(ls && ls.catalog),
          algo: ls && ls.hashAlgorithm
        };
      });
      assert.equal(persistCheck.cacheSchema, 'mathlab.mrd.cache-meta/1');
      assert.equal(persistCheck.hasCatalogInLs, false);
      assert.equal(persistCheck.algo, 'SHA-256');

      // Filtro por Volume 4 mantem a obra detectada pelas secoes (Correcao 1)
      await page.click('button[data-a="mrdvolfilter"][data-v="Volume 4"]');
      await page.waitForSelector('text=Obra Sintetica 6o ano Volume 4');
      await page.selectOption('select[data-a="mrdconfirmvol"][data-id="MRD-MAT-2099-0010"]', 'Volume 4');
      await page.click('button[data-a="mrdvolfilter"][data-v=""]');

      await page.click('details summary:has-text("Seções reais")');
      await page.click('input[data-a="mrdtogglesec"]');

      // Recarrega navegador e confirma restauracao via IndexedDB + selecao preservada
      await page.reload({ waitUntil: 'networkidle' });
      await page.click('#grp-organizar');
      await page.click('[data-t="mrd"]');
      await page.waitForSelector('text=Obra Sintetica 6o ano Volume 4');
    } finally {
      if (fs.existsSync(tmpExportPath)) fs.unlinkSync(tmpExportPath);
    }

    // 7-11. Abrir Planejar bimestre, selecionar 6o ano e 4o bimestre, conferir correspondencia e gerar pedido
    await page.click('#grp-criar');
    await page.click('[data-t="bimestre"]');
    await page.selectOption('#bim-ano', '6');
    await page.selectOption('#bim-bi', '4');
    await page.waitForSelector('#bim-mrd-cruzamento');

    // 12-16. Inserir plano valido, conferir, aprovar, gerar fila e verificar rastreabilidade
    const objsRes = await page.evaluate(() => {
      const reg = window.MathLabCurriculumData;
      const P = window.MathLabPlanejamento;
      return P.objetivosDoBimestre(reg.curriculum, 6, 4);
    });
    const bnccAll = Array.from(new Set(objsRes.flatMap((o) => o.bnccCodigos || [])));
    const planoExemplo = {
      schema: 'mathlab.plano-bimestre/1',
      ano: 6,
      bimestre: 4,
      minutosPorAula: 50,
      metodologias: [{ id: 'M1', pais: 'Singapura', nome: 'CPA', referencias: [{ autores: 'Autor', titulo: 'Ref', ano: '2020' }], verificado: true }],
      aulas: [{
        numero: 1,
        unidade: 'Unidade 1 - Geometria Espacial',
        titulo: 'Planificacoes e poliedros',
        objetivos: objsRes.map((o) => o.id),
        bnccCodigos: bnccAll,
        metodologias: ['M1'],
        atividadeCentral: 'Observacao de solidos.',
        dua: { engajamento: 'manipulacao', representacao: 'modelos', acaoExpressao: 'registro' },
        avaliacaoFormativa: 'rubrica',
        fontesUsadas: []
      }],
      lacunas: []
    };
    await page.fill('#bim-resp', JSON.stringify(planoExemplo));
    await page.click('[data-a="bimvalidar"]');
    await page.fill('#bim-aprov-por', 'Prof. Alessandro');
    await page.click('[data-a="bimaprovar"]');
    await page.waitForSelector('#bim-editorial-status');

    // Alterar bimestre apos aprovacao invalida o snapshot e bloqueia a fila (Correcao 2)
    await page.selectOption('#bim-bi', '3');
    await page.waitForFunction(() => {
      const st = document.querySelector('#bim-editorial-status')?.textContent || '';
      const btn = document.querySelector('[data-a="bimgerarfila"]');
      return st.includes('invalidada') && btn && btn.disabled;
    });
    await page.selectOption('#bim-bi', '4');
    await page.click('[data-a="bimvalidar"]');
    await page.click('[data-a="bimaprovar"]');

    await page.click('[data-a="bimgerarfila"]');
    await page.waitForSelector('text=PED-001');

    // Plano por Unidades E2E integrado com MRD global
    await page.click('[data-t="plano"]');
    await page.waitForSelector('text=MRD global: versão');
    await page.selectOption('#pl-curr-ano', '6');
    await page.selectOption('#pl-curr-bim', '4');
    const bpJson = JSON.stringify({
      schema: 'mathlab.blueprint/1',
      title: 'Geometria Espacial E2E',
      discipline: 'Matemática',
      level: '6º ano EF',
      topic: 'Poliedros',
      duration: '2 aulas',
      objectives: ['EF06MA17'],
      units: [{ id: 'u1', title: 'Sólidos e planificações', goal: 'Identificar poliedros', blockTypes: ['conceito', 'atividade'], mustCover: ['Faces'], dependsOn: [] }],
      limitations: []
    });
    await page.fill('#pl-resp', bpJson);
    await page.click('[data-a="importplan"]');
    await page.fill('#pl-quem', 'Prof. Alessandro');
    await page.click('[data-a="approveplan"]');
    await page.fill('#pl-ures', JSON.stringify({
      schema: 'mathlab.unit/1',
      unitId: 'u1',
      blocks: [{ type: 'conceito', title: 'Poliedros', content: 'Sólidos limitados por polígonos.' }],
      forNextUnit: { terms: ['Poliedro'], notation: [], assumed: [] },
      limitations: []
    }));
    await page.click('[data-a="applyunit"]');
    await page.waitForSelector('text=1 blocos até agora');

    // 17. Registrar lancamento estruturado no Diario (distinguindo planejado vs utilizado)
    await page.click('#grp-organizar');
    await page.click('[data-t="diario"]');
    await page.click('[data-a="novodiario"]');
    const mrdUtilValInicial = await page.inputValue('#dr-mrd-refs');
    assert.equal(mrdUtilValInicial, '');
    await page.fill('#dr-tema', 'Solidos geometricos e planificacoes');
    await page.fill('#dr-atividades', 'Construcao de planificacoes em papel');
    await page.click('[data-a="adddiario"]');
    await page.waitForSelector('text=Solidos geometricos e planificacoes');

    // 18-19. Verificar escolha de estilo na tela Criar e estado compartilhado em Motion Lab
    await page.click('#grp-criar');
    await page.click('[data-t="criar"]');
    await page.click('button[data-c="interiorStyle"][data-v="caderno"]');
    const isSelected = await page.getAttribute('button[data-c="interiorStyle"][data-v="caderno"]', 'aria-checked');
    assert.equal(isSelected, 'true');

    await page.click('[data-t="motion"]');
    await page.waitForSelector('text=1 obra(s)');

    assert.deepEqual(consoleErrors, [], 'Erros no console durante o fluxo E2E: ' + consoleErrors.join(' | '));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});
