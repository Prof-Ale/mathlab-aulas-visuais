// Portfólio docente: perfis (escolar, processo seletivo, pós-graduação), flipbook e PDF acessível.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const P = require('../js/portfolio.js');
const lerJson = (...p) => JSON.parse(fs.readFileSync(path.join(ROOT, ...p), 'utf8'));
const diario = () => lerJson('schema', 'exemplos', 'exemplo-diario.json');
const ex = (nome) => lerJson('schema', 'exemplos', `exemplo-portfolio-${nome}.json`);
const LIB = fs.readFileSync(path.join(ROOT, 'assets/vendor/page-flip/page-flip.browser.js'), 'utf8');
const bloqueantes = (a) => a.filter((x) => x.nivel === 'bloqueante');
let temPlaywright = true;
try { require('playwright'); } catch { temPlaywright = false; }

test('há três perfis e o padrão antigo continua o mesmo (escolar, 6 seções)', () => {
  assert.deepEqual(Object.keys(P.PERFIS), ['escolar', 'processo_seletivo', 'pos_graduacao']);
  const c = P.CFG_PADRAO(diario());
  assert.equal(c.perfil, 'escolar');
  assert.deepEqual(c.secoes, ['matriz_cobertura', 'linha_do_periodo', 'destaques', 'avaliacoes', 'evolucao', 'reflexao']);
  assert.match(P.montarHtml(diario(), c), /Cobertura curricular/);
});

test('cada perfil tem seções, destinatário e título próprios', () => {
  const d = diario();
  const s = P.CFG_PADRAO(d, 'processo_seletivo'), g = P.CFG_PADRAO(d, 'pos_graduacao');
  assert.equal(s.destinatario, 'banca'); assert.equal(g.destinatario, 'programa_pos');
  assert.ok(s.secoes.includes('competencias') && !s.secoes.includes('matriz_cobertura'));
  assert.ok(g.secoes.includes('fundamentacao') && g.secoes.includes('avaliacoes'));
  assert.match(s.titulo, /processo seletivo/i); assert.match(g.titulo, /pós-graduação/i);
  assert.equal(P.CFG_PADRAO(d, 'inventado').perfil, 'escolar');
});

test('os três exemplos passam sem bloqueante e geram o conteúdo do perfil', () => {
  const d = diario();
  for (const [nome, esperado, ausente] of [['escolar', /Cobertura curricular/, /Competências e evidências/], ['processo-seletivo', /Competências e evidências/, /Cobertura curricular/], ['pos-graduacao', /Referências informadas pelo autor/, /Competências e evidências/]]) {
    const cfg = ex(nome);
    assert.equal(bloqueantes(P.verificar(d, cfg)).length, 0, nome);
    const h = P.montarHtml(d, cfg);
    assert.match(h, esperado, nome); assert.doesNotMatch(h, ausente, nome);
  }
});

test('processo seletivo mostra no máximo 3 práticas por turma e diz quantas ficaram de fora', () => {
  const d = diario();
  const e0 = d.entradas.find((e) => e.turma_id === d.turmas[0].id);
  for (let i = 0; i < 5; i++) d.entradas.push({ ...e0, id: 'x' + i, tema: 'Tema extra ' + i, destaque: true, data: e0.data });
  const cfg = { ...ex('processo-seletivo'), secoes: ['destaques'] };
  const h = P.montarHtml(d, cfg);
  assert.equal((h.match(/class="card"><div class="t">/g) || []).length <= 3 * d.turmas.length, true);
  assert.match(h, /Mostrando 3 de \d+ práticas em destaque/);
  const esc = P.montarHtml(d, { ...P.CFG_PADRAO(d), secoes: ['destaques'] });
  assert.doesNotMatch(esc, /Mostrando 3 de/);
});

test('regras dos perfis: P11 (competência), P12 (reflexão), P13 (conteúdo), P14 (privacidade)', () => {
  const d = diario();
  const cfg = ex('processo-seletivo');
  cfg.competencias = [...cfg.competencias, { nome: 'Fantasma', entradas_ids: ['nao-existe'] }, { nome: 'Sem evidência', entradas_ids: [] }];
  const a = P.verificar(d, cfg);
  assert.ok(a.some((x) => x.regra === 'P11' && x.nivel === 'bloqueante' && /nao-existe/.test(x.msg)));
  assert.ok(a.some((x) => x.regra === 'P11' && x.nivel === 'aviso' && /Sem evidência/.test(x.msg)));
  const vazio = { ...P.CFG_PADRAO(d, 'processo_seletivo') };
  const b = P.verificar(d, vazio).filter((x) => x.regra === 'P13').map((x) => x.onde);
  assert.ok(b.includes('portfolio.apresentacao') && b.includes('portfolio.perfil_profissional') && b.includes('portfolio.competencias'));
  const pos = P.verificar(d, { ...P.CFG_PADRAO(d, 'pos_graduacao') });
  assert.ok(pos.some((x) => x.regra === 'P13' && x.onde === 'portfolio.fundamentacao'));
  const frouxo = { ...ex('processo-seletivo'), privacidade: { exigir_rostos_borrados: false } };
  assert.ok(P.verificar(d, frouxo).some((x) => x.regra === 'P14'));
  assert.ok(!P.verificar(d, { ...P.CFG_PADRAO(d), privacidade: { exigir_rostos_borrados: false } }).some((x) => x.regra === 'P14'), 'escolar pode afrouxar');
});

test('perfil de fora da escola ignora privacidade frouxa: foto com rosto sem borrar continua barrada', () => {
  const d = diario();
  const e = d.entradas.find((x) => x.destaque);
  e.evidencias = [{ id: 'f1', tipo: 'foto', conteudo: 'sala', descricao: 'Turma em grupo', contem_rosto: true, rostos_borrados: false, autorizacao_imagem: 'registrada' }];
  const cfgEsc = { ...P.CFG_PADRAO(d), privacidade: { exigir_rostos_borrados: false } };
  const cfgSel = { ...ex('processo-seletivo'), privacidade: { exigir_rostos_borrados: false }, turmas_ids: undefined };
  assert.equal(bloqueantes(P.verificar(d, cfgEsc)).filter((x) => x.regra === 'P01').length, 0, 'escolar com autorização registrada passa');
  assert.ok(P.verificar(d, cfgSel).some((x) => x.regra === 'P01'), 'perfil externo não aceita só autorização');
});

test('nome vigiado em competência ou fundamentação bloqueia (P09)', () => {
  const d = diario();
  const cfg = ex('processo-seletivo'); cfg.competencias[0].descricao = 'Ajudei a Maria Eduarda a entender frações.';
  assert.ok(P.verificar(d, cfg, ['Maria Eduarda']).some((x) => x.regra === 'P09' && /competencias/.test(x.onde)));
  const pos = ex('pos-graduacao'); pos.fundamentacao.texto = 'Caso do João Pedro.';
  assert.ok(P.verificar(d, pos, ['João Pedro']).some((x) => x.regra === 'P09'));
});

test('esquema aceita os campos novos e os exemplos usam só o que ele declara', () => {
  const sch = lerJson('schema', 'portfolio.v1.schema.json');
  assert.equal(sch.additionalProperties, false);
  assert.deepEqual(sch.properties.perfil.enum, ['escolar', 'processo_seletivo', 'pos_graduacao']);
  for (const n of ['trajetoria', 'competencias', 'fundamentacao']) assert.ok(sch.properties.secoes.items.enum.includes(n), n);
  for (const dest of ['banca', 'programa_pos']) assert.ok(sch.properties.destinatario.enum.includes(dest), dest);
  for (const nome of ['escolar', 'processo-seletivo', 'pos-graduacao']) {
    const cfg = ex(nome);
    for (const k of sch.required) assert.ok(k in cfg, `${nome}: falta ${k}`);
    for (const k of Object.keys(cfg)) assert.ok(k in sch.properties, `${nome}: campo fora do esquema ${k}`);
    assert.ok(sch.properties.perfil.enum.includes(cfg.perfil || 'escolar'));
    assert.ok(sch.properties.destinatario.enum.includes(cfg.destinatario));
    for (const s of cfg.secoes || []) assert.ok(sch.properties.secoes.items.enum.includes(s), s);
  }
});

const normEol = (s) => String(s).replace(/\r\n/g, '\n');

test('o UMD do site (js/portfolio.js) está em dia com tools/portfolio.mjs', () => {
  const arq = path.join(ROOT, 'js', 'portfolio.js');
  const antesRaw = fs.readFileSync(arq, 'utf8');
  execFileSync(process.execPath, ['tools/build-v2-umd.js'], { cwd: ROOT });
  const depoisRaw = fs.readFileSync(arq, 'utf8');
  if (antesRaw !== depoisRaw && normEol(antesRaw) === normEol(depoisRaw)) {
    fs.writeFileSync(arq, antesRaw, 'utf8');
  }
  assert.equal(normEol(depoisRaw), normEol(antesRaw), 'rode node tools/build-v2-umd.js e envie js/portfolio.js');
  assert.equal(typeof P.PERFIS, 'object');
  for (const k of ['montarFlipbook', 'montarMural', 'montarCorpo', 'montarHtml', 'verificar']) assert.equal(typeof P[k], 'function', k);
});

test('StPageFlip embutida: licença MIT presente e hash conferido', () => {
  const dir = path.join(ROOT, 'assets/vendor/page-flip');
  assert.match(fs.readFileSync(path.join(dir, 'LICENSE'), 'utf8'), /MIT License/);
  const h = crypto.createHash('sha256').update(normEol(LIB), 'utf8').digest('hex');
  assert.equal(h, 'bbaca0bbef57a22bb66a3fc69d67baf9a17fb9a9c89ec9ed35e2b91abe4bd1e7');
});

test('flipbook: HTML único, versão corrida completa, sem rede e com acessibilidade básica', () => {
  const d = diario(), cfg = ex('processo-seletivo');
  assert.throws(() => P.montarFlipbook(d, cfg), /StPageFlip/);
  const h = P.montarFlipbook(d, cfg, { lib: LIB });
  assert.match(h, /<html lang="pt-BR">/);
  assert.match(h, /<main id="linear">/);
  assert.match(h, /Competências e evidências/, 'a versão corrida traz o conteúdo todo');
  assert.match(h, /class="pulo" href="#linear"/);
  assert.match(h, /role="toolbar"/); assert.match(h, /aria-live="polite"/);
  assert.match(h, /prefers-reduced-motion/);
  assert.match(h, /<th scope="col">/);
  assert.doesNotMatch(h, /<(link|script)[^>]+(src|href)="https?:/i, 'nada de recurso externo');
  assert.equal((h.match(/<script>/g) || []).length, 2);
});

test('CLI --pacote gera HTML, flipbook, mural e PDF acessível lado a lado', { skip: !temPlaywright && 'playwright não instalado' }, () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-'));
  const r = execFileSync(process.execPath, ['tools/portfolio.mjs', 'schema/exemplos/exemplo-diario.json', 'schema/exemplos/exemplo-portfolio-pos-graduacao.json', '--pacote', out], { cwd: ROOT, encoding: 'utf8' });
  for (const f of ['portfolio.html', 'portfolio-flipbook.html', 'portfolio-mural.html', 'portfolio.pdf']) assert.ok(fs.statSync(path.join(out, f)).size > 1000, f);
  assert.match(r, /marcado: sim, estrutura: sim, idioma: pt-BR, marcadores: sim/);
  const pdf = fs.readFileSync(path.join(out, 'portfolio.pdf'));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  fs.rmSync(out, { recursive: true, force: true });
});

test('CLI recusa perfil desconhecido e não gera nada com bloqueante', () => {
  assert.throws(() => execFileSync(process.execPath, ['tools/portfolio.mjs', 'schema/exemplos/exemplo-diario.json', '--perfil', 'inventado'], { cwd: ROOT, stdio: 'pipe' }), /Perfil desconhecido|status 2/);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-'));
  const cfgRuim = ex('processo-seletivo'); cfgRuim.competencias[0].entradas_ids = ['nao-existe'];
  const arq = path.join(out, 'cfg.json'); fs.writeFileSync(arq, JSON.stringify(cfgRuim));
  assert.throws(() => execFileSync(process.execPath, ['tools/portfolio.mjs', path.join(ROOT, 'schema/exemplos/exemplo-diario.json'), arq, '--saida', path.join(out, 'x.html')], { cwd: ROOT, stdio: 'pipe' }));
  assert.ok(!fs.existsSync(path.join(out, 'x.html')));
  fs.rmSync(out, { recursive: true, force: true });
});

test('flipbook no Chromium: folheia por teclado, mostra a versão corrida e não dá erro', { skip: !temPlaywright && 'playwright não instalado' }, async () => {
  const { chromium } = require('playwright');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-'));
  const arq = path.join(out, 'f.html');
  fs.writeFileSync(arq, P.montarFlipbook(diario(), ex('pos-graduacao'), { lib: LIB }));
  const b = await chromium.launch();
  try {
    const pg = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
    const erros = []; pg.on('pageerror', (e) => erros.push(e.message)); pg.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
    await pg.goto('file://' + arq); await pg.waitForTimeout(500);
    const total = await pg.evaluate(() => window.__flipbook.total());
    assert.ok(total >= 3, 'páginas: ' + total);
    assert.match(await pg.textContent('#indicador'), /Página 1 de/);
    await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(900);
    assert.match(await pg.textContent('#indicador'), /Páginas 2 e 3 de/);
    const cortes = await pg.evaluate(() => [...document.querySelectorAll('.fp')].filter((e) => e.scrollHeight - e.clientHeight > 2).length);
    assert.equal(cortes, 0, 'nenhuma página com conteúdo cortado');
    await pg.click('#modo');
    assert.equal(await pg.evaluate(() => getComputedStyle(document.getElementById('linear')).display !== 'none'), true);
    assert.deepEqual(erros, []);
  } finally { await b.close(); fs.rmSync(out, { recursive: true, force: true }); }
});

test('interface do diário: seletor de perfil, flipbook e importação da configuração', () => {
  const app = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
  for (const trecho of ['data-a="portperfil"', 'data-a="dlflipbook"', 'data-a="dlmural"', 'data-a="importportcfg"', 'portCfg(S.diario)', "el.tagName === 'SELECT'", 'node tools/portfolio.mjs']) assert.ok(app.includes(trecho), trecho);
  assert.ok(!/P\.CFG_PADRAO\(S\.diario\)/.test(app), 'download e impressão usam a configuração escolhida');
});

test('mural por turma: colunas por bimestre, cartões com selos, sem rede e com escape', () => {
  const d = diario(), cfg = ex('escolar');
  const h = P.montarMural(d, cfg);
  assert.match(h, /<html lang="pt-BR">/);
  assert.match(h, /Mural por turma/);
  for (const turma of d.turmas) assert.ok(h.includes(`id="turma-${turma.id}"`), turma.id);
  assert.match(h, /1º bimestre · \d+ registro\(s\)/);
  assert.match(h, /class="chip destaque">Destaque</);
  assert.match(h, /Foto: Mural com barras de papel/);
  assert.doesNotMatch(h, /<(link|script|img)[^>]+(src|href)="https?:/i, 'nada de recurso externo');
  assert.doesNotMatch(h, /<script>/, 'mural não precisa de JavaScript');
  const d2 = diario();
  d2.entradas[0].tema = '<script>alert(1)</script>';
  d2.entradas[0].resumo = 'Texto com <b>html</b> & aspas "x"';
  d2.entradas[0].evidencias = [{ id: 'evx', tipo: 'foto', conteudo: 'quadro', descricao: 'Quadro <i>da turma</i>', contem_rosto: false, dataurl: 'javascript:alert(1)' }];
  const h2 = P.montarMural(d2, cfg);
  assert.doesNotMatch(h2, /<script>alert/);
  assert.match(h2, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(h2, /javascript:alert/, 'dataurl que não é imagem não vira src');
  const d3 = diario();
  d3.entradas[0].evidencias = [{ id: 'evy', tipo: 'foto', conteudo: 'caderno', descricao: 'Caderno aberto', contem_rosto: false, dataurl: 'data:image/png;base64,iVBORw0KGgo=' }];
  assert.match(P.montarMural(d3, cfg), /<img src="data:image\/png;base64,/);
});

test('mural não embute foto com rosto fora da regra do P01, mesmo sem destaque', () => {
  const url = 'data:image/png;base64,ROSTO_SECRETO';
  const comFoto = (ev) => {
    const d = diario();
    d.entradas[0].destaque = false;
    d.entradas[0].evidencias = [{ id: 'ev-foto', tipo: 'foto', conteudo: 'pessoas', descricao: 'Roda de conversa', dataurl: url, ...ev }];
    return d;
  };
  // Rosto sem borrão, sem destaque: P01 é só aviso, mas o mural não embute nem vaza o dataurl.
  const dSem = comFoto({ contem_rosto: true, rostos_borrados: false });
  assert.ok(P.verificar(dSem, ex('escolar')).some((a) => a.regra === 'P01' && a.nivel === 'aviso'), 'P01 continua aviso fora de destaque');
  const hSem = P.montarMural(dSem, ex('escolar'));
  assert.ok(!hSem.includes(url), 'dataurl da foto com rosto não aparece no mural');
  assert.ok(!hSem.includes('ROSTO_SECRETO'), 'nenhum pedaço do dataurl vaza');
  assert.match(hSem, /Foto: Roda de conversa/, 'vira marcador com a descrição');
  // Rosto borrado embute; sem rosto embute.
  assert.ok(P.montarMural(comFoto({ contem_rosto: true, rostos_borrados: true }), ex('escolar')).includes(url), 'rosto borrado embute');
  assert.ok(P.montarMural(comFoto({ contem_rosto: false }), ex('escolar')).includes(url), 'sem rosto embute');
  // Perfil externo exige borrão mesmo com autorização registrada e configuração dizendo o contrário.
  const cfgExt = ex('processo-seletivo'); cfgExt.privacidade = { exigir_rostos_borrados: false };
  const hExt = P.montarMural(comFoto({ contem_rosto: true, rostos_borrados: false, autorizacao_imagem: 'registrada' }), cfgExt);
  assert.ok(!hExt.includes(url), 'perfil externo não embute rosto sem borrão, mesmo com autorização');
  // Escolar sem exigir borrão e com autorização registrada embute; sem autorização, não.
  const cfgEsc = ex('escolar'); cfgEsc.privacidade = { exigir_rostos_borrados: false };
  assert.ok(P.montarMural(comFoto({ contem_rosto: true, rostos_borrados: false, autorizacao_imagem: 'registrada' }), cfgEsc).includes(url), 'escolar sem exigir e com autorização embute');
  assert.ok(!P.montarMural(comFoto({ contem_rosto: true, rostos_borrados: false }), cfgEsc).includes(url), 'escolar sem exigir e sem autorização não embute');
});

test('flipbook Fase 1: índice, miniaturas, deslize, ir à página e hash no arquivo gerado', () => {
  const h = P.montarFlipbook(diario(), ex('escolar'), { lib: LIB });
  for (const id of ['btn-indice', 'indice', 'btn-miniaturas', 'miniaturas', 'primeira', 'ultima', 'btn-ir', 'form-ir', 'campo-pagina', 'deslize', 'progresso-barra']) {
    assert.ok(h.includes(`id="${id}"`), id);
  }
  assert.match(h, /#pagina=/);
  assert.match(h, /replaceState/, 'hash acompanha sem empilhar histórico');
  assert.match(h, /aria-controls="indice"/);
  assert.match(h, /Escape/, 'Esc fecha os painéis');
});

test('CLI --mural sozinho gera só o mural e bloqueante não gera arquivo', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-'));
  execFileSync(process.execPath, ['tools/portfolio.mjs', 'schema/exemplos/exemplo-diario.json', 'schema/exemplos/exemplo-portfolio-escolar.json', '--mural', path.join(out, 'mural.html')], { cwd: ROOT, encoding: 'utf8' });
  assert.ok(fs.statSync(path.join(out, 'mural.html')).size > 1000);
  assert.ok(!fs.existsSync(path.join(out, 'portfolio.html')), 'sem --saida nem --pacote, não gera o HTML corrido');
  const cfgRuim = ex('processo-seletivo'); cfgRuim.competencias[0].entradas_ids = ['nao-existe'];
  const arq = path.join(out, 'cfg.json'); fs.writeFileSync(arq, JSON.stringify(cfgRuim));
  assert.throws(() => execFileSync(process.execPath, ['tools/portfolio.mjs', path.join(ROOT, 'schema/exemplos/exemplo-diario.json'), arq, '--mural', path.join(out, 'm2.html')], { cwd: ROOT, stdio: 'pipe' }));
  assert.ok(!fs.existsSync(path.join(out, 'm2.html')), 'bloqueante barra também o mural');
  fs.rmSync(out, { recursive: true, force: true });
});

test('flipbook no Chromium: hash com clamp, índice, miniaturas e ir à página', { skip: !temPlaywright && 'playwright não instalado' }, async () => {
  const { chromium } = require('playwright');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-'));
  const arq = path.join(out, 'f.html');
  fs.writeFileSync(arq, P.montarFlipbook(diario(), ex('escolar'), { lib: LIB }));
  const b = await chromium.launch();
  try {
    const pg = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    const erros = []; pg.on('pageerror', (e) => erros.push(e.message)); pg.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
    await pg.goto('file://' + arq + '#pagina=999'); await pg.waitForTimeout(600);
    const total = await pg.evaluate(() => window.__flipbook.total());
    assert.ok(total >= 4, 'páginas: ' + total);
    assert.equal(await pg.evaluate(() => window.__flipbook.pagina()), total, '#pagina=999 cai na última página');
    assert.match(await pg.textContent('#indicador'), new RegExp('Página ' + total + ' de ' + total));
    const secoes = await pg.evaluate(() => window.__flipbook.secoes());
    assert.equal(secoes[0].nome, 'Capa'); assert.equal(secoes[0].pagina, 1);
    assert.ok(secoes.length >= 4, 'seções: ' + JSON.stringify(secoes));
    await pg.click('#btn-indice'); await pg.waitForTimeout(200);
    assert.equal(await pg.evaluate(() => document.getElementById('indice').hidden), false);
    const itens = await pg.locator('.indice-item').count();
    assert.equal(itens, secoes.length);
    await pg.locator('.indice-item').nth(1).click(); await pg.waitForTimeout(900);
    assert.equal(await pg.evaluate(() => window.__flipbook.pagina()), secoes[1].pagina, 'índice leva à seção');
    assert.match(await pg.evaluate(() => window.location.hash), new RegExp('#pagina=' + secoes[1].pagina));
    await pg.click('#btn-miniaturas'); await pg.waitForTimeout(300);
    assert.equal(await pg.locator('.mini').count(), total, 'uma miniatura por página');
    await pg.keyboard.press('Escape');
    assert.equal(await pg.evaluate(() => document.getElementById('miniaturas').hidden), true, 'Esc fecha');
    await pg.click('#btn-ir'); await pg.fill('#campo-pagina', '999');
    await pg.click('#form-ir button[type=submit]'); await pg.waitForTimeout(900);
    assert.equal(await pg.evaluate(() => window.__flipbook.pagina()), total, 'ir à página com clamp');
    await pg.click('#primeira'); await pg.waitForTimeout(900);
    assert.equal(await pg.evaluate(() => window.__flipbook.pagina()), 1);
    assert.deepEqual(erros, []);
  } finally { await b.close(); fs.rmSync(out, { recursive: true, force: true }); }
});

test('flipbook Fase 2: zoom, tela cheia, barra fixa e sinal de rolagem no arquivo gerado', () => {
  const h = P.montarFlipbook(diario(), ex('escolar'), { lib: LIB });
  for (const id of ['zoom-menos', 'zoom-mais', 'zoom-rotulo', 'btn-tela-cheia']) assert.ok(h.includes(`id="${id}"`), id);
  assert.match(h, /NIVEIS_ZOOM/, 'níveis de zoom declarados');
  assert.match(h, /requestFullscreen/, 'tela cheia com alternância');
  assert.match(h, /fullscreenchange/, 'estado do botão reflete a tela cheia');
  assert.match(h, /aria-pressed="false"/);
  assert.match(h, /position:fixed/, 'barra de controles fixa no celular');
  assert.match(h, /min-height:48px/, 'alvos de toque confortáveis no celular');
  assert.match(h, /rola-aviso/, 'sinal de bloco que rola dentro da página');
  assert.match(h, /Há mais conteúdo/);
});

test('contracapa: última seção do corpo, com identidade e sem dado inventado', () => {
  const corpo = P.montarCorpo(diario(), ex('escolar'));
  const secoes = corpo.split('<section class="pg');
  assert.match(secoes[secoes.length - 1], /contracapa/, 'contracapa fecha o documento');
  assert.match(corpo, /MathLab Aulas Visuais/);
  assert.match(corpo, /Registro, evidência e reflexão, turma a turma/);
  const h = P.montarFlipbook(diario(), ex('escolar'), { lib: LIB });
  assert.match(h, /Contracapa/, 'índice nomeia a contracapa');
});

test('corpo não embute foto de destaque fora da regra do P01, mesmo sem verificar', () => {
  const url = 'data:image/png;base64,ROSTO_DESTAQUE';
  const d = diario();
  const entrada = d.entradas.find((e) => e.destaque) || d.entradas[0];
  entrada.destaque = true;
  entrada.evidencias = [{ id: 'ev-dest', tipo: 'foto', conteudo: 'pessoas', descricao: 'Turma reunida', contem_rosto: true, rostos_borrados: false, dataurl: url }];
  const corpo = P.montarCorpo(d, ex('escolar'));
  assert.ok(!corpo.includes(url), 'dataurl fora da regra não aparece no corpo');
  assert.ok(!corpo.includes('ROSTO_DESTAQUE'), 'nenhum pedaço do dataurl vaza');
  assert.match(corpo, /Foto \(pessoas\)/, 'vira marcador com a descrição');
  entrada.evidencias[0].rostos_borrados = true;
  assert.ok(P.montarCorpo(d, ex('escolar')).includes(url), 'rosto borrado embute no destaque');
});

test('mural Fase 2: linha do tempo cronológica por turma, sem JavaScript', () => {
  const d = diario(), cfg = ex('escolar');
  const h = P.montarMural(d, cfg);
  for (const turma of d.turmas) {
    assert.ok(h.includes(`id="linha-${turma.id}"`), 'linha do tempo de ' + turma.id);
    assert.ok(h.includes(`href="#linha-${turma.id}"`), 'atalho para a linha de ' + turma.id);
  }
  assert.match(h, /Linha do tempo:/);
  assert.doesNotMatch(h, /<script>/, 'linha do tempo não precisa de JavaScript');
  const datas = [...h.matchAll(/class="quando">(\d{2})\/(\d{2})\/(\d{4})/g)].map((m) => `${m[3]}-${m[2]}-${m[1]}`);
  assert.ok(datas.length >= d.entradas.length, 'cada registro aparece na linha do tempo');
});

test('download do flipbook sem rede: biblioteca embutida no pacote do site', () => {
  assert.equal(typeof P.libPageFlip, 'string');
  assert.ok(P.libPageFlip.length > 10000, 'biblioteca embutida tem o tamanho esperado');
  assert.equal(P.libPageFlip, LIB, 'embutida é a mesma do arquivo vendor, sem cópia divergente');
  const h = P.montarFlipbook(diario(), ex('escolar'), { lib: P.libPageFlip });
  assert.match(h, /id="livro"/);
  const app = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
  assert.match(app, /P\.libPageFlip/, 'aplicativo usa a biblioteca embutida antes de qualquer busca');
});

test('flipbook no Chromium Fase 2: zoom repagina com o livro visível e contracapa fecha', { skip: !temPlaywright && 'playwright não instalado' }, async () => {
  const { chromium } = require('playwright');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-'));
  const arq = path.join(out, 'f.html');
  fs.writeFileSync(arq, P.montarFlipbook(diario(), ex('escolar'), { lib: LIB }));
  const b = await chromium.launch();
  try {
    const pg = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    const erros = []; pg.on('pageerror', (e) => erros.push(e.message));
    await pg.goto('file://' + arq); await pg.waitForTimeout(700);
    const secoes = await pg.evaluate(() => window.__flipbook.secoes());
    assert.equal(secoes[secoes.length - 1].nome, 'Contracapa');
    await pg.evaluate((n) => window.__flipbook.irPara(n), secoes[1].pagina); await pg.waitForTimeout(900);
    const totalAntes = await pg.evaluate(() => window.__flipbook.total());
    await pg.click('#zoom-mais'); await pg.waitForTimeout(700);
    const depois = await pg.evaluate(() => {
      const l = document.getElementById('livro');
      return { conectado: !!l && l.isConnected, altura: l ? Math.round(l.getBoundingClientRect().height) : 0, zoom: window.__flipbook.zoom(), total: window.__flipbook.total(), ind: document.getElementById('indicador').textContent };
    });
    assert.equal(depois.conectado, true, 'livro continua no documento depois do zoom');
    assert.ok(depois.altura > 200, 'livro visível depois do zoom: ' + depois.altura);
    assert.equal(depois.zoom, 1.15);
    assert.ok(depois.total >= totalAntes, 'fonte maior repagina');
    assert.match(depois.ind, new RegExp(secoes[1].nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'zoom preserva a seção');
    await pg.evaluate(() => window.__flipbook.irPara(window.__flipbook.total())); await pg.waitForTimeout(1000);
    assert.match(await pg.textContent('#indicador'), /Contracapa/);
    assert.deepEqual(erros, []);
  } finally { await b.close(); fs.rmSync(out, { recursive: true, force: true }); }
});
