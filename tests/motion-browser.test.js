'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (_) { /* CI instala Playwright; ambientes leves ignoram o teste. */ }

const root = path.join(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'motion-lab-quadratic-0.1.0.json'), 'utf8'));

function serve() {
  const mime = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png'
  };
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const target = path.resolve(root, '.' + pathname);
    if (!target.startsWith(root + path.sep) && target !== root) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    fs.readFile(target, (err, bytes) => {
      if (err) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'content-type': mime[path.extname(target)] || 'application/octet-stream' });
      res.end(bytes);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => {
    const address = server.address();
    resolve({ server, origin: 'http://127.0.0.1:' + address.port });
  }));
}

test('importação Motion Lab no navegador preserva o projeto após salvar e reabrir', {
  skip: !chromium && 'Playwright não instalado neste ambiente.',
  timeout: 120000
}, async () => {
  /* Sem rebuild aqui: reconstruir dentro do teste mascarava o standalone
     commitado defasado conforme a ordem de execução da suíte. A atualidade
     do dist/ commitado é cobrada por tests/standalone.test.js. */
  const standalone = fs.readFileSync(path.join(root, 'dist', 'mathlab-standalone.html'), 'utf8');
  assert.ok(standalone.includes('MathLabMotion') && standalone.includes('window.__mathlab'), 'standalone commitado precisa embutir o adaptador Motion Lab e o app; rode npm run build e commite dist/mathlab-standalone.html');
  const { server, origin } = await serve();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    for (const entry of ['/index.html']) {
      const context = await browser.newContext();
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
      const failedRequests = [];
      page.on('requestfailed', (request) => failedRequests.push(request.url() + ': ' + request.failure().errorText));
      await page.goto(origin + entry, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => !!window.__mathlab, null, { timeout: 15000 }).catch(() => {});
      assert.ok(await page.evaluate(() => !!window.__mathlab), entry + ': aplicação não inicializou. Erros: ' + errors.join(' | ') + '. Requisições: ' + failedRequests.join(' | '));
      await page.evaluate(() => window.__mathlab.A.gotostep3());
      await page.locator('#cr-pasted').fill(JSON.stringify(fixture));
      await page.locator('[data-a="importjson"]').click();
      await page.waitForFunction(() => {
        const app = window.__mathlab;
        return !!app && app.lib().projects.some((p) =>
          p.materials.some((m) => m.versions.some((v) => v.data.meta && v.data.meta.motionLabProject))
        );
      });
      const stored = await page.evaluate(() => {
        const project = window.__mathlab.lib().projects.find((p) =>
          p.materials.some((m) => m.versions.some((v) => v.data.meta && v.data.meta.motionLabProject))
        );
        const material = project.materials.find((m) =>
          m.versions.some((v) => v.data.meta && v.data.meta.motionLabProject)
        );
        const version = material.versions.find((v) => v.vid === material.cur);
        return {
          source: version.data.meta.motionLabProject,
          projectId: version.data.meta.motionLab.projectId,
          renderStatus: version.data.meta.motionLab.renderStatus,
          sceneBlocks: version.data.blocks.filter((b) => b.type === 'visual').length
        };
      });
      assert.deepEqual(stored.source, fixture, entry + ': projeto original alterado na importação');
      assert.equal(stored.projectId, fixture.projectId);
      assert.equal(stored.renderStatus, 'not-rendered');
      assert.equal(stored.sceneBlocks, fixture.scenes.length);
      await page.reload({ waitUntil: 'networkidle' });
      const reopened = await page.evaluate(() => {
        const lib = window.__mathlab.lib();
        for (const p of lib.projects) for (const m of p.materials) {
          const v = m.versions.find((x) => x.vid === m.cur);
          if (v && v.data.meta && v.data.meta.motionLabProject) return v.data.meta.motionLabProject;
        }
        return null;
      });
      assert.deepEqual(reopened, fixture, entry + ': projeto original não sobreviveu à reabertura');
      assert.deepEqual(errors, [], entry + ': erros JavaScript no navegador');
      await context.close();
    }
    const standaloneContext = await browser.newContext();
    const standalonePage = await standaloneContext.newPage();
    const standaloneErrors = [];
    standalonePage.on('pageerror', (error) => standaloneErrors.push(error.message));
    standalonePage.on('console', (msg) => { if (msg.type() === 'error') standaloneErrors.push(msg.text()); });
    await standalonePage.goto(origin + '/dist/mathlab-standalone.html', { waitUntil: 'networkidle' });
    const globals = await standalonePage.evaluate(() => ({ core: !!window.MathLabCore, motion: !!window.MathLabMotion, app: !!window.__mathlab, scripts: document.scripts.length }));
    assert.ok(globals.core && globals.motion && globals.app, 'standalone não inicializou: ' + JSON.stringify(globals) + '; erros: ' + standaloneErrors.join(' | '));
    await standalonePage.evaluate(()=>window.__mathlab.A.tab({dataset:{t:'motion'}}));
    await standalonePage.locator('#ml-json').fill(JSON.stringify(fixture));
    await standalonePage.locator('[data-a="motionValidate"]').click();
    await standalonePage.waitForSelector('#motion-preview',{timeout:20000});
    assert.deepEqual(standaloneErrors,[],'runtime Motion Lab não carregou no standalone: '+standaloneErrors.join(' | '));
    await standaloneContext.close();
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('estúdio Motion Lab integra MRD, runtime, persistência e exportação de slides', {
  skip: !chromium && 'Playwright não instalado neste ambiente.',
  timeout: 120000
}, async () => {
  const { server, origin } = await serve();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
    await page.goto(origin+'/index.html',{waitUntil:'networkidle'});
    await page.evaluate(()=>window.__mathlab.A.tab({dataset:{t:'mrd'}}));
    await page.locator('#mrd-global-file').setInputFiles(path.join(__dirname,'fixtures','mrd-export-v1.json'));
    await page.waitForSelector('text=Matemática em contextos');
    await page.evaluate(()=>window.__mathlab.A.tab({dataset:{t:'motion'}}));
    await page.locator('#ml-title').fill('Função quadrática');
    await page.locator('#ml-discipline').fill('Matemática');
    await page.locator('#ml-level').fill('1ª série EM');
    await page.locator('#ml-topic').fill('Parábola, raízes e vértice');
    await page.locator('#ml-objective').fill('Interpretar a função quadrática por meio de sua expressão algébrica e de seu gráfico.');
    await page.locator('#ml-mrd-work').selectOption('MRD-MAT-2025-0005');
    await page.locator('#ml-mrd-section').selectOption('Medidas e notação científica');
    await page.locator('[data-a="motionPrompt"]').click();
    await page.waitForFunction(()=>{const v=document.querySelector('#ml-prompt')?.value||'';return v.includes('Matemática em contextos')&&v.includes('Medidas e notação científica')&&v.includes('EM13MAT103');});
    await page.locator('#ml-json').fill(JSON.stringify(fixture));
    await page.locator('[data-a="motionValidate"]').click();
    await page.waitForSelector('#motion-preview');
    await page.waitForFunction(()=>(document.querySelector('#motion-validation')?.textContent||'').includes('Estrutura aceita')||(document.querySelector('#motion-validation')?.textContent||'').includes('Falha ao iniciar'));
    const validationText=await page.locator('#motion-validation').innerText();
    assert.match(validationText,/Estrutura aceita/,'renderer falhou: '+validationText);
    assert.ok(await page.locator('#motion-equivalent').count());
    fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
    await page.waitForTimeout(3600);
    await page.screenshot({path:path.join(root,'artifacts','motion-studio-preview.png'),fullPage:true});
    await page.locator('[data-a="motionSaveSlides"]').click();
    const exported=await page.evaluate(async ()=>{
      const lib=window.__mathlab.lib();
      let material=null;
      for(const p of lib.projects)for(const m of p.materials){const v=m.versions.find(x=>x.vid===m.cur);if(v&&v.data.meta&&v.data.meta.motionLabProject){material=v.data;break;}}
      if(!material)return null;
      const html=window.MathLabCore.toSlides(material);
      const blob=await window.MathLabPptx.toPptxBlob(material,{});
      return {
        material,
        html,
        pptx:new TextDecoder().decode(await blob.arrayBuffer())
      };
    });
    assert.ok(exported && exported.material,'material Motion Lab não foi salvo');
    assert.equal(exported.material.meta.motionLab.renderStatus,'previewed');
    assert.equal(exported.material.meta.mrdReferences[0].workId,'MRD-MAT-2025-0005');
    assert.match(exported.html,/bMotionPlay/);
    assert.match(exported.html,/MATHLAB_MOTION_TIMELINE/);
    assert.ok(exported.html.includes('.slide[data-motion-id]{display:grid'));
    const sceneHtml=exported.html.match(/<section[^>]*data-motion-id="expression"[\s\S]*?<\/section>/)?.[0]||'';
    assert.ok(sceneHtml.length>0,'slide da cena expression ausente');
    assert.match(sceneHtml,/<svg/);
    assert.doesNotMatch(sceneHtml,/\\n/,'quebras de linha foram exportadas como texto literal');
    assert.match(exported.pptx,/<p:transition[^>]*advTm=/);
    assert.match(exported.pptx,/<p:fade\/>/);
    assert.equal((exported.pptx.match(/<p:transition/g)||[]).length,6);
    assert.match(exported.pptx,/ppt\/media\/image\d+\.png/);
    fs.writeFileSync(path.join(root,'artifacts','motion-studio-slides.html'),exported.html,'utf8');
    const slidePage=await context.newPage();
    const slideErrors=[];
    slidePage.on('pageerror',error=>slideErrors.push(error.message));
    await slidePage.goto(origin+'/artifacts/motion-studio-slides.html',{waitUntil:'load'});
    await slidePage.locator('#bMotionPlay').click();
    await slidePage.waitForSelector('.slide.on[data-motion-id]');
    await slidePage.waitForTimeout(5200);
    const activeScene=await slidePage.locator('.slide.on[data-motion-id]').getAttribute('data-motion-id');
    assert.equal(activeScene,'expression','a linha temporal HTML não avançou para a segunda cena');
    await slidePage.screenshot({path:path.join(root,'artifacts','motion-studio-slides-playback.png'),fullPage:true});
    assert.deepEqual(slideErrors,[]);
    assert.deepEqual(errors,[]);
    await context.close();
  } finally {
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
});
