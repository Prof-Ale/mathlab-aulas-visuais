'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const C = require('../js/core.js');
const a11y = require('../tools/audit-a11y.js');

const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const stylesCss = fs.readFileSync(path.join(root, 'css', 'styles.css'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
const coreJs = fs.readFileSync(path.join(root, 'js', 'core.js'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

test('F-01: autosave persistente e honesto (recuperação e tratamento de erro sem falha silenciosa)', () => {
  assert.ok(appJs.includes("AUTOSAVE_KEY = 'mathlab.autosave.v1'"), 'chave dedicada de autosave');
  assert.ok(appJs.includes('function readPendingAutosave()'), 'leitura de rascunho pendente');
  assert.ok(appJs.includes('function saveAutosaveNow('), 'gravação explícita de autosave');
  assert.ok(appJs.includes('restoreautosave:') && appJs.includes('discardautosave:'), 'ações de restaurar e descartar rascunho');
  assert.ok(appJs.includes('Não foi possível salvar'), 'aviso honesto quando localStorage falha');
  assert.ok(!/catch\s*\([^)]*\)\s*\{\s*\/\*\s*ignora\s*\*\/\s*\}\s*\n\s*const m = \$\('#dirtymark'\)/.test(appJs), 'sem catch silencioso no autosave');
});

test('F-02: contraste WCAG AA >= 4.5:1 na UI e nos artefatos exportados + tokens unificados', () => {
  assert.equal(a11y.failures.length, 0, 'nenhuma falha na auditoria de contraste e teclado: ' + JSON.stringify(a11y.failures));
  assert.ok(!coreJs.includes('color:#F57C00'), 'laranja #F57C00 não usado como cor de texto sobre fundo claro em core.js');
  assert.ok(stylesCss.includes('--navy:#0d2b5b'), 'token --navy unificado com a paleta oficial #0d2b5b');
  assert.ok(stylesCss.includes('--gold:#f7b500'), 'token --gold unificado com a paleta oficial #f7b500');
  assert.ok(stylesCss.includes('--orange-text:#9a4600'), 'token --orange-text acessível');
});

test('F-03: WAI-ARIA tablist (ArrowLeft/ArrowRight/Home/End, roving tabindex, aria-controls, foco)', () => {
  assert.ok(appJs.includes("'ArrowRight'") && appJs.includes("'ArrowLeft'") && appJs.includes("'Home'") && appJs.includes("'End'"), 'navegação por setas, Home e End');
  assert.ok(appJs.includes('aria-controls="main"'), 'aria-controls nas abas');
  assert.ok(/tabindex=.*'0'.*'-1'/.test(appJs), 'roving tabindex em tablists');
  assert.ok(appJs.includes('document.activeElement'), 'preservação sistemática de foco no render()');
});

test('F-04 e F-05: faixa de progresso na etapa Revisar + importação por arquivo .json e drag-and-drop', () => {
  assert.ok(appJs.includes('function revisarProgressHtml()'), 'faixa de progresso de Revisar derivada de dados reais');
  assert.ok(appJs.includes('id="importDropzone"') && appJs.includes('data-a="importfile"'), 'dropzone e input de arquivo .json em Criar');
  assert.ok(appJs.includes("addEventListener('drop'") && appJs.includes('function importJsonFile('), 'drag-and-drop chama o mesmo fluxo de importação');
});

test('F-06: visibilidade de backup, cota de armazenamento e otimização de arte grande', () => {
  assert.ok(appJs.includes('function storageUsageInfo()'), 'medição de uso do localStorage');
  assert.ok(appJs.includes('ultimoBackupEm') && appJs.includes('materiaisDesdeBackup'), 'registro de último backup e lembrete');
  assert.ok(appJs.includes('quota-bar'), 'barra visual de uso de armazenamento na Biblioteca');
  assert.ok(appJs.includes('function resizeCoverIfLarge('), 'aviso/otimização para imagem de capa acima de 10% da cota');
});

test('F-07 e F-08: linguagem pedagógica com detalhes técnicos em <details> e Exportar por intenção', () => {
  assert.ok(appJs.includes('Para imprimir') && appJs.includes('Para projetar') && appJs.includes('Para continuar editando'), 'Exportar agrupado por intenção de uso');
  assert.ok(appJs.includes('Disponível neste navegador') && appJs.includes('Requer programa no computador'), 'badges de requisito de execução');
  assert.ok(appJs.includes('não é PDF/UA acessível para leitores de tela'), 'aviso explícito de acessibilidade do PDF LaTeX na aba Exportar');
  assert.ok(appJs.includes('<details><summary>Detalhes técnicos'), 'jargão técnico recolhido em <details>');
});

test('F-09: diff por bloco desde a validação e revalidação a partir do delta', () => {
  const base = C.demo();
  const edited = C.clone(base);
  edited.blocks[0].content += '\n\nParágrafo revisado pelo professor.';
  edited.blocks.push({ id: 'b_extra', type: 'activity', title: 'Atividade extra', content: 'Resolva.', svg: '' });
  const diffs = C.diffMaterialBlocks(base, edited);
  assert.ok(diffs.some((d) => d.kind === 'altered' && d.label.includes(base.blocks[0].title)), 'detecta bloco alterado');
  assert.ok(diffs.some((d) => d.kind === 'added' && d.label.includes('Atividade extra')), 'detecta bloco adicionado');
  assert.ok(appJs.includes('togglediff:') && appJs.includes('revalidatedelta:'), 'botões de diff e revalidação no Editor');
});

test('F-10 e F-12: Diário com badge Beta + responsividade 360px/touch', () => {
  assert.ok(appJs.includes('class="beta-tag">Beta</span>'), 'Diário sinalizado como Beta');
  assert.ok(stylesCss.includes('overflow-x:clip'), 'proteção contra overflow horizontal em 360px');
  assert.ok(stylesCss.includes('@media (pointer:coarse)') && stylesCss.includes('min-height:44px'), 'alvos táteis >= 44px em dispositivos touch');
});

test('F-11: licença MIT na raiz e package.json, sem .whl solto e README com link de uso imediato', () => {
  assert.ok(fs.existsSync(path.join(root, 'LICENSE')), 'arquivo LICENSE presente na raiz');
  assert.equal(pkg.license, 'MIT', 'package.json declara licença MIT');
  const rootFiles = fs.readdirSync(root);
  assert.equal(rootFiles.filter((f) => f.endsWith('.whl')).length, 0, 'nenhum .whl solto na raiz');
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  assert.ok(readme.includes('https://prof-ale.github.io/mathlab-aulas-visuais/'), 'README traz link direto para o GitHub Pages no topo');
});

test('F-13, F-14 e F-15: privacidade 100% local sem Google Fonts, versão motor v2.0.0 e exemplo multidisciplinar de História', () => {
  assert.ok(!indexHtml.includes('fonts.googleapis.com') && !indexHtml.includes('fonts.gstatic.com'), 'index.html não carrega Google Fonts externos');
  assert.ok(stylesCss.includes("@font-face") && stylesCss.includes('assets/fontes/'), 'css/styles.css usa fontes OFL locais');
  assert.ok(indexHtml.includes('Nenhum conteúdo seu sai do navegador'), 'chip de privacidade preciso');
  assert.ok(indexHtml.includes('motor v2.0.0') && appJs.includes("'motor v' + C.VERSION"), 'versão qualificada como motor v2.0.0');
  assert.ok(indexHtml.includes('data-a="previewdemo"') && indexHtml.includes('data-a="previewdemohist"'), 'hero oferece exemplos de Matemática e História');
  const hist = C.demoHistoria();
  assert.equal(hist.epistemicType, 'historica');
  const aud = C.audit(hist);
  assert.equal(aud.hard.length, 0, 'demoHistoria() passa na auditoria sem falhas graves');
});

test('P0.1: foco acessível, contraste modo escuro, links a.b, radiogroup ARIA, dragover e erro persistente na importação JSON', () => {
  assert.equal(a11y.rawLabelsWithoutFor, 0, 'nenhum <label> sem atributo for= em js/app.js');
  assert.equal(a11y.failures.length, 0, 'nenhuma falha na auditoria expandida (claro + escuro + foco): ' + JSON.stringify(a11y.failures));
  assert.ok(stylesCss.includes('--focus-ring:#0d2b5b') && stylesCss.includes('--focus-ring:#f7b500'), 'tokens de foco distintos para claro e escuro');
  assert.ok(stylesCss.includes('--bad-solid:#b3261e') && stylesCss.includes('#toast.err{background:var(--bad-solid);color:#fff}'), 'token sólido de erro com contraste AA no claro e escuro');
  assert.ok(stylesCss.includes('button.b,a.b,label.b') && stylesCss.includes('button.b.ghost,a.b.ghost,label.b.ghost'), 'links a.b estilizados como botões');
  assert.ok(stylesCss.includes('.dropzone.over,.dropzone.dragover'), 'classe dragover estilizada na dropzone');
  assert.ok(stylesCss.includes('.sr-only{') && stylesCss.includes('.find.hard,.find.err') && stylesCss.includes('.find.ok'), 'classes utilitárias e semânticas presentes no CSS');
  assert.ok(!stylesCss.includes('float:right'), 'summary::after usa margin-left:auto em vez de float:right em flex');
  assert.ok(appJs.includes('MAX_IMPORT_BYTES') && appJs.includes('id="importFeedback"') && appJs.includes('copyimporterror:'), 'importação valida limite de 5 MB e exibe erro persistente inline com cópia de instrução');
  assert.ok(appJs.includes('https://chatgpt.com/') && appJs.includes('https://gemini.google.com/') && appJs.includes('https://claude.ai/'), 'atalhos para ChatGPT, Gemini e Claude presentes');
  assert.ok(appJs.includes('aria-labelledby="') && appJs.includes("'cr-estilo-lbl'") && appJs.includes("closest('[role=\"radio\"]')"), 'radiogroups com aria-labelledby e navegação por teclado');
});

test('P0.2: quatro grupos progressivos, base curricular adaptativa (SP 2027 + configurável), DUA 3.0 transversal e resumo com ação única', () => {
  assert.ok(stylesCss.includes('--blue-support:#2f6fa8'), 'token azul de apoio #2F6FA8 presente');
  assert.ok(stylesCss.includes('.cr-layout') && stylesCss.includes('.cr-id-grid') && stylesCss.includes('.cr-summary') && stylesCss.includes('.dua-pillars'), 'classes de layout progressivo, resumo e DUA 3.0 presentes');
  assert.ok(appJs.includes('id="cr-grp-1"') && appJs.includes('id="cr-grp-2"') && appJs.includes('id="cr-grp-3"') && appJs.includes('id="cr-grp-4"'), 'quatro grupos progressivos na primeira tela');
  assert.ok(appJs.includes('function hasStructuredCurriculum(') && appJs.includes('function currBaseHtml('), 'base curricular adaptativa implementada');
  assert.ok(appJs.includes('crae_toggle:') && appJs.includes('crae_rm:') && appJs.includes('versaoCurricular'), 'seleção/remoção de objetivos SP 2027 com versão curricular e IDs estáveis');
  assert.ok(appJs.includes('id="cr-curr-doc"') && appJs.includes('id="cr-curr-cod"') && appJs.includes('id="cr-curr-hab"') && appJs.includes('id="cr-curr-ref"'), 'campos curriculares configuráveis para disciplinas sem cadastro estruturado');
  assert.ok(appJs.includes('function pedagogiaDuaHtml(') && appJs.includes('window.MathLabDUA') && appJs.includes('crdua_toggle:'), 'PHC e DUA 3.0 transversais consumindo js/dua-diretrizes.js');
  assert.ok(!appJs.includes('Inclusiva (DUA) nos exercícios'), 'checkbox redutor de DUA nos exercícios removido da interface');
  assert.ok(appJs.includes('Gerar pedido para a IA externa') && appJs.includes("FORM_DRAFT_KEY = 'mathlab.form.v1'"), 'ação única explícita e persistência de rascunho de criação');
});

test('P0.3: stepper único, 7 estados explícitos do retorno da IA, revisão docente unificada e preservação de metadados', () => {
  assert.ok(!appJs.includes('card steps" id="card-fluxo-ia"'), 'stepper secundário duplicado removido de #card-fluxo-ia');
  assert.ok(appJs.includes('class="cr-steps" aria-label="Progresso da criação da unidade"'), 'stepper único presente em heroCriar');
  const states = ['pedido_preparado', 'execucao_externa', 'resposta_recebida', 'validacao_em_andamento', 'material_com_pendencias', 'material_aprovado', 'documento_exportado'];
  for (const st of states) assert.ok(appJs.includes("'" + st + "'"), 'estado explícito ausente: ' + st);
  assert.ok(!appJs.includes("'pdf_gerado'"), 'estado genérico documento_exportado substituiu pdf_gerado');
  assert.ok(appJs.includes('function deriveAiState()') && appJs.includes('function fluxoIaRetornoHtml('), 'máquina de estados e painel unificado implementados');
  assert.ok(appJs.includes('function revisaoDocenteCardHtml(') && !appJs.includes('meta.teacherReview') && !appJs.includes('data-a="review"'), 'revisão docente unificada em d.revisao (fonte única de verdade, sem meta.teacherReview)');
  assert.ok(!appJs.includes('Assinatura docente') && appJs.includes('não comprova identidade nem constitui assinatura digital criptográfica'), 'revisão docente não é apresentada como assinatura digital e documenta o limite do hash');
  assert.ok(appJs.includes('curriculoIds:') && appJs.includes('curriculoVersao:') && appJs.includes('duaDiretrizes:'), 'importação preserva metadados curriculares e DUA 3.0 em m.meta');
});

/* ---------- Harness leve em memória (vm) para testar comportamento real de js/app.js ---------- */
function bootAppHarness(opts = {}) {
  const vm = require('vm');
  const store = opts.store || new Map();
  const downloads = [];
  const printBehavior = opts.printBehavior || (() => true);
  const makeEl = (tag) => {
    const el = {
      tagName: String(tag || 'div').toUpperCase(),
      style: { cssText: '' },
      dataset: {},
      className: '',
      classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
      textContent: '',
      innerHTML: '',
      value: '',
      checked: false,
      attributes: {},
      setAttribute(k, v) { this.attributes[k] = String(v); },
      getAttribute(k) { return this.attributes[k] || null; },
      removeAttribute(k) { delete this.attributes[k]; },
      addEventListener() {},
      remove() {},
      focus() {},
      scrollIntoView() {},
      click() {
        if (this.tagName === 'A' && this.download) downloads.push({ name: this.download, href: this.href });
      },
      appendChild(child) {
        if (child && child.tagName === 'IFRAME') {
          child.contentWindow = { focus() {}, print: () => printBehavior() };
          setTimeout(() => { if (typeof child.onload === 'function') child.onload(); }, 5);
        }
        return child;
      },
      querySelector() { return null; },
      querySelectorAll() { return []; },
    };
    return el;
  };
  const byId = new Map();
  const ensureId = (id) => { if (!byId.has(id)) byId.set(id, makeEl('div')); return byId.get(id); };
  ['main', 'view', 'tabs', 'groups', 'groupDesc', 'toast', 'verTop', 'ver', 'themeBtn', 'revisao-estado', 'dirtymark'].forEach(ensureId);
  const docListeners = {};
  const document = {
    documentElement: makeEl('html'),
    head: makeEl('head'),
    body: makeEl('body'),
    createElement: (tag) => makeEl(tag),
    getElementById: (id) => byId.get(id) || null,
    querySelector: (sel) => (sel && sel[0] === '#' ? byId.get(sel.slice(1)) || null : null),
    querySelectorAll: () => [],
    addEventListener: (ev, fn) => { (docListeners[ev] = docListeners[ev] || []).push(fn); },
  };
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  const sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  const blobs = new Map();
  let blobSeq = 0;
  class FakeBlob {
    constructor(parts, o) { this.parts = parts; this.type = (o && o.type) || ''; this.textContent = parts.map(String).join(''); }
  }
  const URLObj = {
    createObjectURL: (b) => { const u = 'blob:test-' + (++blobSeq); blobs.set(u, b); return u; },
    revokeObjectURL: () => {},
  };
  const ctx = {
    console, setTimeout, clearTimeout, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Map, Set, Error,
    window: null,
    addEventListener: () => {},
    matchMedia: () => ({ matches: false }),
    document,
    localStorage,
    sessionStorage,
    Blob: FakeBlob,
    URL: URLObj,
    navigator: { clipboard: { writeText: async () => true } },
    confirm: () => true,
    prompt: () => '',
    MathLabCore: C,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(appJs, ctx, { filename: 'js/app.js' });
  return {
    app: ctx.window.__mathlab,
    store,
    downloads,
    blobs,
    docListeners,
    lastDownloadedText() {
      const last = downloads[downloads.length - 1];
      return last && blobs.get(last.href) ? blobs.get(last.href).textContent : '';
    },
  };
}

test('P0.3-a: exportação Markdown registra documento_exportado com formato markdown (sem marcar PDF gerado)', () => {
  const { app, downloads } = bootAppHarness();
  app.A.demo();
  app.S.draft.revisao = { aprovado: true, revisadoPor: 'Prof. Alê Barbosa', data: '2026-12-03', hash: C.hashConteudo(app.S.draft) };
  assert.equal(app.deriveAiState(), 'material_aprovado');
  app.A.dlmd();
  assert.equal(downloads.length, 1);
  assert.ok(downloads[0].name.endsWith('.md'), 'arquivo baixado tem extensão .md');
  assert.equal(app.deriveAiState(), 'documento_exportado', 'estado final genérico é documento_exportado');
  assert.equal(app.S.draft.meta.lastExportFormat, 'markdown', 'formato efetivamente exportado é markdown');
  assert.equal(app.S.draft.meta.lastPdfExportedAt, undefined, 'não deve registrar lastPdfExportedAt em exportação Markdown');
  assert.ok(!/PDF gerado/i.test(app.exportBadgeText()), 'badge não deve dizer PDF gerado após Baixar Markdown');
  assert.ok(/Markdown/i.test(app.exportBadgeText()), 'badge informa formato Markdown');
});

test('P0.3-b: distingue impressão solicitada (window.print) de PDF efetivamente gerado', async () => {
  let printed = 0;
  const { app } = bootAppHarness({ printBehavior: () => { printed += 1; return true; } });
  app.A.demo();
  app.S.draft.revisao = { aprovado: true, revisadoPor: 'Prof. Alê Barbosa', data: '2026-12-03', hash: C.hashConteudo(app.S.draft) };

  // 1. Fluxo real do navegador via window.print(): registra apenas solicitação de impressão, NÃO PDF salvo
  const printRes = await app.exportPdf(Promise.resolve('<!doctype html><html><body>OK</body></html>'));
  assert.equal(printRes.ok, true);
  assert.equal(printRes.status, 'impressao_solicitada');
  assert.equal(printRes.pdfConfirmed, false, 'window.print() não comprova salvamento de PDF');
  assert.equal(printed, 1, 'print() foi invocado exatamente uma vez');
  assert.ok(app.S.draft.meta.lastPreparedPrintAt, 'registra preparação do documento');
  assert.ok(app.S.draft.meta.lastPrintRequestedAt, 'registra solicitação de impressão separadamente');
  assert.equal(app.S.draft.meta.printStatus, 'impressao_solicitada');
  assert.equal(app.S.draft.meta.lastPdfExportedAt, undefined, 'não deve registrar lastPdfExportedAt sem confirmação real de PDF');
  assert.equal(app.S.draft.meta.lastExportedAt, undefined, 'não deve registrar documento_exportado via diálogo de impressão');
  assert.equal(app.deriveAiState(), 'material_aprovado', 'mantém material_aprovado enquanto PDF não for efetivamente confirmado');

  // 2. Mecanismo com geração real e confirmação do arquivo PDF disponibilizado
  const pdfRes = await app.exportPdf(Promise.resolve('<!doctype html><html><body>OK</body></html>'), {
    pdfGenerator: async (html) => {
      assert.ok(html.includes('OK'));
      return { ok: true, pdfConfirmed: true, fileName: 'aula.pdf' };
    },
  });
  assert.equal(pdfRes.ok, true);
  assert.equal(pdfRes.status, 'pdf_efetivamente_gerado');
  assert.equal(pdfRes.pdfConfirmed, true);
  assert.equal(app.deriveAiState(), 'documento_exportado');
  assert.equal(app.S.draft.meta.lastExportFormat, 'pdf');
  assert.equal(app.S.draft.meta.printStatus, 'pdf_efetivamente_gerado');
  assert.ok(app.S.draft.meta.lastPdfExportedAt, 'lastPdfExportedAt gravado apenas quando PDF é efetivamente confirmado');
  assert.ok(/PDF gerado/i.test(app.exportBadgeText()), 'badge exibe PDF gerado apenas após confirmação real');
});

test('P0.3-c: falha ou cancelamento na geração de PDF não registra exportação bem-sucedida', async () => {
  const { app } = bootAppHarness({ printBehavior: () => { throw new Error('Impressora indisponível'); } });
  app.A.demo();
  app.S.draft.revisao = { aprovado: true, revisadoPor: 'Prof. Alê Barbosa', data: '2026-12-03', hash: C.hashConteudo(app.S.draft) };
  const failRes = await app.exportPdf(Promise.resolve('<html><body>OK</body></html>'));
  assert.equal(failRes.ok, false);
  assert.equal(app.deriveAiState(), 'material_aprovado', 'permanece em material_aprovado após falha de PDF');
  assert.equal(app.S.draft.meta.lastExportedAt, undefined);
  assert.equal(app.S.draft.meta.lastPdfExportedAt, undefined);
  assert.ok(/Impressora indisponível/.test(app.S.draft.meta.lastExportError));

  const cancelHarness = bootAppHarness({ printBehavior: () => false });
  cancelHarness.app.A.demo();
  cancelHarness.app.S.draft.revisao = { aprovado: true, revisadoPor: 'Prof. Alê Barbosa', data: '2026-12-03', hash: C.hashConteudo(cancelHarness.app.S.draft) };
  const cancelRes = await cancelHarness.app.exportPdf(Promise.resolve('<html><body>OK</body></html>'));
  assert.equal(cancelRes.ok, false);
  assert.equal(cancelRes.cancelled, true);
  assert.equal(cancelHarness.app.deriveAiState(), 'material_aprovado', 'permanece em material_aprovado quando PDF é cancelado');
  assert.equal(cancelHarness.app.S.draft.meta.lastExportedAt, undefined);
});

test('P0.3-d: persistência da revisão docente após salvamento, reabertura e recarga completa da página', () => {
  const sharedStore = new Map();
  const h1 = bootAppHarness({ store: sharedStore });
  h1.app.A.demo();
  h1.app.S.draft.revisao = {
    aprovado: true,
    revisadoPor: 'Prof. Alê Barbosa',
    data: '2026-12-03',
    hash: C.hashConteudo(h1.app.S.draft),
  };
  h1.app.A.save();
  const pid = h1.app.S.pid;
  const mid = h1.app.S.mid;

  // Reabertura na mesma sessão
  h1.app.S.draft = null;
  h1.app.A.openmat({ dataset: { p: pid, m: mid } });
  assert.equal(h1.app.S.draft.revisao.aprovado, true);
  assert.equal(h1.app.S.draft.revisao.revisadoPor, 'Prof. Alê Barbosa');
  assert.equal(h1.app.S.draft.revisao.data, '2026-12-03');
  assert.equal(C.estadoRevisao(h1.app.S.draft).validado, true);

  // Recarga completa da página (nova instância de js/app.js lendo o mesmo localStorage)
  const h2 = bootAppHarness({ store: sharedStore });
  h2.app.A.openmat({ dataset: { p: pid, m: mid } });
  assert.equal(h2.app.S.draft.revisao.aprovado, true, 'revisao.aprovado sobrevive à recarga');
  assert.equal(h2.app.S.draft.revisao.revisadoPor, 'Prof. Alê Barbosa', 'revisadoPor sobrevive à recarga');
  assert.equal(h2.app.S.draft.revisao.data, '2026-12-03', 'data da revisão sobrevive à recarga');
  assert.equal(C.estadoRevisao(h2.app.S.draft).validado, true, 'hash permanece íntegro após recarga');
});

test('P0.3-e: round-trip de exportação e reimportação JSON preserva d.revisao íntegra e bloqueia auto-aprovação sem hash válido', () => {
  const h = bootAppHarness();
  h.app.A.demo();
  h.app.S.draft.revisao = {
    aprovado: true,
    revisadoPor: 'Prof. Alê Barbosa',
    data: '2026-12-03',
    hash: C.hashConteudo(h.app.S.draft),
  };
  h.app.A.dljson();
  const exportedJson = h.lastDownloadedText();
  assert.ok(exportedJson.includes('Prof. Alê Barbosa'), 'JSON exportado inclui revisadoPor');

  // Reimportação do JSON exportado pelo MathLab (round-trip)
  h.app.S.form.pasted = exportedJson;
  h.app.A.importjson();
  assert.equal(h.app.S.draft.revisao.aprovado, true, 'revisao.aprovado preservada no round-trip JSON íntegro');
  assert.equal(h.app.S.draft.revisao.revisadoPor, 'Prof. Alê Barbosa');
  assert.equal(h.app.S.draft.revisao.data, '2026-12-03');
  assert.equal(C.estadoRevisao(h.app.S.draft).validado, true);

  // JSON de IA tentando auto-aprovar sem hash íntegro deve ser bloqueado
  const forged = JSON.parse(exportedJson);
  forged.revisao = { aprovado: true, revisadoPor: 'IA Externa', data: '2026-12-03', hash: '00000000' };
  h.app.S.form.pasted = JSON.stringify(forged);
  h.app.A.importjson();
  assert.equal(h.app.S.draft.revisao.aprovado, false, 'auto-aprovação sem hash íntegro é rejeitada');
  assert.equal(C.estadoRevisao(h.app.S.draft).validado, false);
});

test('P0.3-f: nova execução da auditoria preserva revisão existente e nunca auto-aprova material não validado', () => {
  const h = bootAppHarness();
  h.app.A.demo();
  // Antes da revisão docente: auditoria automática não aprova revisão docente
  assert.equal(h.app.S.draft.revisao.aprovado, false);
  h.app.A.auditagain();
  assert.equal(h.app.S.draft.revisao.aprovado, false, 'auditoria técnica nunca marca revisao.aprovado = true');
  assert.equal(C.estadoRevisao(h.app.S.draft).validado, false);

  // Depois da revisão docente: nova auditoria preserva integralmente d.revisao
  h.app.S.draft.revisao = {
    aprovado: true,
    revisadoPor: 'Prof. Alê Barbosa',
    data: '2026-12-03',
    hash: C.hashConteudo(h.app.S.draft),
  };
  h.app.A.auditagain();
  assert.equal(h.app.S.draft.revisao.aprovado, true);
  assert.equal(h.app.S.draft.revisao.revisadoPor, 'Prof. Alê Barbosa');
  assert.equal(h.app.S.draft.revisao.data, '2026-12-03');
  assert.equal(C.estadoRevisao(h.app.S.draft).validado, true);
});

test('P0.3-g: transição entre execução externa e resposta recebida mantém execucao_externa sem voltar a pedido_preparado', async () => {
  const h = bootAppHarness();
  h.app.S.form.discipline = 'Matemática';
  h.app.S.form.level = '7º ano EF';
  h.app.S.form.topic = 'Equações do 1º grau';
  await h.app.A.copyreq();
  assert.equal(h.app.deriveAiState(), 'pedido_preparado');

  h.app.A.gotoexternal();
  assert.equal(h.app.deriveAiState(), 'execucao_externa');

  // Ir para o passo 3 com campo ainda vazio NÃO deve regredir para pedido_preparado
  h.app.S.form.pasted = '';
  h.app.A.gotostep3();
  assert.equal(h.app.deriveAiState(), 'execucao_externa', 'campo vazio após execução externa permanece em execucao_externa');

  // Ao receber texto no campo de resposta, transita para resposta_recebida
  h.app.S.form.pasted = '{"schema":"mathlab.material/2","title":"Teste","blocks":[]}';
  assert.equal(h.app.deriveAiState(), 'resposta_recebida');

  // Se o usuário limpar temporariamente o campo antes de colar novamente, permanece em execucao_externa
  h.app.S.form.pasted = '   ';
  assert.equal(h.app.deriveAiState(), 'execucao_externa', 'ausência temporária de texto não regride para pedido_preparado');
});

test('P0.4: workflow GitHub Pages inclui manifest.json e build standalone é autocontido e consistente', () => {
  const pagesYml = fs.readFileSync(path.join(root, '.github', 'workflows', 'pages.yml'), 'utf8');
  assert.ok(pagesYml.includes('npm run build'), 'workflow executa npm run build');
  assert.ok(pagesYml.indexOf('npm run build') < pagesYml.indexOf('npm test'), 'workflow executa npm run build antes de npm test');
  assert.ok(pagesYml.includes('node tools/audit-a11y.js') && pagesYml.indexOf('npm test') < pagesYml.indexOf('node tools/audit-a11y.js'), 'workflow executa auditoria de acessibilidade após npm test');
  assert.ok(pagesYml.includes('manifest.json') && pagesYml.includes('test -f _site/manifest.json'), 'workflow copia e valida _site/manifest.json');
  assert.ok(pagesYml.includes('test -f _site/assets/logo-mathlab-selo.jpg'), 'workflow valida selo do cabeçalho');
  assert.ok(pagesYml.includes('test -f _site/assets/vendor/katex/katex.min.css') && pagesYml.includes('test -f _site/assets/vendor/katex/katex.min.js'), 'workflow valida KaTeX local');
  assert.ok(pagesYml.includes('test -f _site/dist/mathlab-standalone.html'), 'workflow valida standalone');

  const standalonePath = path.join(root, 'dist', 'mathlab-standalone.html');
  assert.ok(fs.existsSync(standalonePath), 'dist/mathlab-standalone.html existe');
  const standalone = fs.readFileSync(standalonePath, 'utf8');
  const standaloneHead = standalone.slice(0, standalone.indexOf('</head>'));
  const standaloneMarkup = standalone.slice(0, standalone.indexOf('<main '));
  assert.ok(!/<script\s+src="/i.test(standalone), 'standalone não possui <script src= externo');
  assert.ok(!/<link\s+rel="stylesheet"\s+href="/i.test(standaloneHead), 'head do standalone não possui <link rel="stylesheet" href= externo');
  assert.ok(!standalone.includes('../assets/fontes/'), 'nenhum caminho relativo ../assets/fontes/ restante no CSS do standalone');
  assert.ok(!standaloneMarkup.includes('assets/logo-mathlab-selo.jpg'), 'logo do cabeçalho e favicon embutidos em data URI no standalone');
  assert.ok(!standalone.includes('fonts.googleapis.com') && !standalone.includes('fonts.gstatic.com'), 'zero dependências externas de fontes');
  assert.ok(standalone.includes('data:image/jpeg;base64,') && standalone.includes('data:font/woff2;base64,'), 'imagens e fontes woff2 embutidas');
  assert.ok(standalone.includes('window.MATHLAB_INLINE_FONTS=') && standalone.includes('window.MATHLAB_MANIFEST='), 'fontes de exportação e manifesto embutidos no standalone');
  const manifestObj = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.ok(standalone.includes('"motor":"' + manifestObj.motor + '"') && standalone.includes('"pacote":"' + manifestObj.pacote + '"'), 'manifesto embutido bate com manifest.json');
  ['MathLabCurriculumData', 'MathLabDUA', 'cr-grp-1', 'cr-grp-4', 'documento_exportado', 'markPrintRequested', 'revisaoDocenteCardHtml'].forEach((tok) => {
    assert.ok(standalone.includes(tok), 'standalone inclui ' + tok);
  });

  // Execução 100% offline dos scripts inline do standalone (zero chamadas de rede)
  const vm = require('vm');
  const scripts = [...standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length >= 20, 'todos os módulos embutidos no standalone');
  const store = new Map();
  const makeEl = (tag) => ({
    tagName: String(tag || 'div').toUpperCase(), style: { cssText: '' }, dataset: {}, className: '',
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    textContent: '', innerHTML: '', value: '', checked: false, attributes: {},
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] || null; },
    removeAttribute(k) { delete this.attributes[k]; }, addEventListener() {}, remove() {}, focus() {}, scrollIntoView() {},
    click() {}, appendChild(c) { return c; }, querySelector() { return null; }, querySelectorAll() { return []; },
  });
  const byId = new Map();
  ['main', 'view', 'tabs', 'groups', 'groupDesc', 'toast', 'verTop', 'ver', 'themeBtn', 'revisao-estado', 'dirtymark'].forEach((id) => byId.set(id, makeEl('div')));
  let fetchCalls = 0;
  const ctx = {
    console, setTimeout, clearTimeout, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Map, Set, Error,
    URL: { createObjectURL: () => 'blob:offline', revokeObjectURL: () => {} },
    Blob: class { constructor(p, o) { this.p = p; this.o = o; } },
    navigator: { clipboard: { writeText: async () => true } },
    confirm: () => true, prompt: () => '', addEventListener: () => {}, matchMedia: () => ({ matches: false }),
    fetch: () => { fetchCalls += 1; throw new Error('offline'); },
    document: {
      documentElement: makeEl('html'), head: makeEl('head'), body: makeEl('body'), createElement: makeEl,
      getElementById: (id) => byId.get(id) || null,
      querySelector: (s) => (s && s[0] === '#' ? byId.get(s.slice(1)) || null : null),
      querySelectorAll: () => [], addEventListener: () => {},
    },
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  scripts.forEach((code, i) => vm.runInContext(code, ctx, { filename: 'standalone-' + i + '.js' }));
  assert.equal(fetchCalls, 0, 'standalone não realiza fetch() de rede na inicialização offline');
  assert.equal(byId.get('verTop').textContent, 'motor v' + manifestObj.motor);
  assert.ok(byId.get('ver').textContent.includes('pacote ' + manifestObj.pacote));
  assert.equal(ctx.window.MathLabCurriculumData.curriculum.objetivos.length, 69, '69 objetivos SP 2027 carregados no standalone');
  assert.ok(ctx.window.MathLabDUA, 'diretrizes DUA 3.0 carregadas no standalone');
  const stApp = ctx.window.__mathlab;
  stApp.A.demo();
  stApp.S.draft.revisao = { aprovado: true, revisadoPor: 'Prof. Alê Barbosa', data: '2026-12-03', hash: ctx.window.MathLabCore.hashConteudo(stApp.S.draft) };
  stApp.A.auditagain();
  assert.equal(ctx.window.MathLabCore.estadoRevisao(stApp.S.draft).validado, true);
  stApp.A.dlmd();
  assert.equal(stApp.deriveAiState(), 'documento_exportado');
  assert.equal(stApp.S.draft.meta.lastExportFormat, 'markdown');
});

test('Etapa 2 — Regressão Piloto Frações 6º ano (OBJ-004..007): pedido editorial, auditoria material.v2, persistência e exportação', async () => {
  const vm = require('vm');
  const standalone = fs.readFileSync(path.join(root, 'dist', 'mathlab-standalone.html'), 'utf8');
  const scripts = [...standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const sharedStore = new Map();

  function bootStandaloneWithStore(store) {
    const downloads = [];
    const blobs = new Map();
    let seq = 0;
    const makeEl = (tag) => ({
      tagName: String(tag || 'div').toUpperCase(), style: { cssText: '' }, dataset: {}, className: '',
      classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
      textContent: '', innerHTML: '', value: '', checked: false, attributes: {},
      setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] || null; },
      removeAttribute(k) { delete this.attributes[k]; }, addEventListener() {}, remove() {}, focus() {}, scrollIntoView() {},
      click() { if (this.tagName === 'A' && this.download) downloads.push({ name: this.download, href: this.href }); },
      appendChild(c) { return c; }, querySelector() { return null; }, querySelectorAll() { return []; },
    });
    const byId = new Map();
    ['main', 'view', 'tabs', 'groups', 'groupDesc', 'toast', 'verTop', 'ver', 'themeBtn', 'revisao-estado', 'dirtymark'].forEach((id) => byId.set(id, makeEl('div')));
    const ctx = {
      console, setTimeout, clearTimeout, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Map, Set, Error,
      URL: { createObjectURL: (b) => { const u = 'blob:p-' + (++seq); blobs.set(u, b); return u; }, revokeObjectURL: () => {} },
      Blob: class { constructor(p, o) { this.text = p.map(String).join(''); this.o = o; } },
      navigator: { clipboard: { writeText: async () => true } },
      confirm: () => true, prompt: () => '', addEventListener: () => {}, matchMedia: () => ({ matches: false }),
      location: { protocol: 'https:' },
      document: {
        documentElement: makeEl('html'), head: makeEl('head'), body: makeEl('body'), createElement: makeEl,
        getElementById: (id) => byId.get(id) || null,
        querySelector: (s) => (s && s[0] === '#' ? byId.get(s.slice(1)) || null : null),
        querySelectorAll: () => [], addEventListener: () => {},
      },
      localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
      sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    };
    ctx.window = ctx; ctx.self = ctx;
    vm.createContext(ctx);
    scripts.forEach((code, i) => vm.runInContext(code, ctx, { filename: 'piloto-' + i + '.js' }));
    return { ctx, app: ctx.window.__mathlab, byId, downloads, blobs };
  }

  const h1 = bootStandaloneWithStore(sharedStore);
  // Configuração exata do Piloto Frações 6º ano
  Object.assign(h1.app.S.form, {
    author: 'Prof. Alê Barbosa',
    discipline: 'Matemática',
    level: '6º ano EF',
    topic: 'Frações',
    duration: '5 aulas de 50 minutos',
    estilo: 'equilibrado',
    personagem: 'nao',
    currAno: '6',
    currBim: '2',
    currObjIds: ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007'],
  });

  // Comparativo antes (buildRequestText puro) vs depois (A.copyreq integrado)
  const pedidoAntes = h1.ctx.window.MathLabCore.buildRequestText(h1.app.S.form);
  assert.ok(!pedidoAntes.includes('SEÇÃO EDITORIAL OBRIGATÓRIA'), 'pedido anterior não continha Seção Editorial Obrigatória');

  await h1.app.A.copyreq();
  const pedidoDepois = h1.app.S.form.lastPedido;

  // 1. Presença dos 4 objetivos
  ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007'].forEach((id) => {
    assert.ok(pedidoDepois.includes(id), 'pedido piloto inclui ' + id);
  });
  // 2. Preservação da versão curricular
  assert.ok(pedidoDepois.includes('curriculo.sp.matematica.2027.v1.0'), 'versão curricular SP 2027 preservada');
  // 3. Presença explícita da reta numérica (nos descritores oficiais de OBJ-004..007)
  assert.ok(/reta numérica/i.test(pedidoDepois), 'pedido piloto explicita reta numérica');
  // 4. Separação dos 5 documentos e respeito ao escopo quando solicitado apenas 1
  assert.ok(pedidoDepois.includes('Apostila do Estudante') && pedidoDepois.includes('Guia do Professor') && pedidoDepois.includes('Instrumentos de Avaliação') && pedidoDepois.includes('Relatório Técnico de Auditoria') && pedidoDepois.includes('Registro de Fontes e Referências'), 'cinco tipos documentais documentados');
  const secUmDoc = h1.ctx.window.MathLabEditorialPrompt.gerarSecaoEditorial({
    autor: 'Prof. Alê Barbosa', disciplina: 'Matemática', etapa: '6º ano EF', versaoCurricular: 'curriculo.sp.matematica.2027.v1.0',
    objetivoIds: ['OBJ-004'], documentos: ['Apostila do Estudante'],
  });
  assert.ok(secUmDoc.includes('sem obrigar a geração dos cinco tipos documentais'), 'respeita escopo quando solicitado apenas 1 documento');
  // 5. Identidade visual real (Nunito/Fredoka, sem personagem, FORMAL válido como classificação epistemológica e proibido como logo)
  assert.ok(pedidoDepois.includes('Fredoka') && pedidoDepois.includes('Nunito'), 'tipografias institucionais Fredoka e Nunito presentes');
  assert.ok(pedidoDepois.includes('classificação epistemológica'), 'distingue FORMAL epistemológico de uso gráfico proibido');
  assert.ok(pedidoDepois.includes('não solicitado'), 'respeita personagem=nao');

  // 6, 7 e 8. Importação de material piloto mathlab.material/2, integridade de fórmulas, gabarito e Auditoria Editorial em vAud()
  const pilotoMaterial = {
    schema: 'mathlab.material/2',
    title: 'Frações na reta numérica e equivalência',
    author: 'Prof. Alê Barbosa',
    discipline: 'Matemática',
    level: '6º ano EF',
    topic: 'Frações',
    epistemicType: 'formal',
    objectives: ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007'],
    blocks: [
      { id: 'b1', type: 'problematizacao', title: 'Reta numérica e partilha', content: 'Em uma régua escolar de 1 unidade, onde localizar a fração $\\frac{1}{2}$ e $\\frac{3}{4}$ na reta numérica?' },
      { id: 'b2', type: 'conceito', title: 'Fração como parte-todo e ponto na reta', content: 'Toda fração $\\frac{a}{b}$ com $b \\neq 0$ pode ser representada na reta numérica dividindo cada intervalo unitário em $b$ partes iguais e avançando $a$ partes.' },
      { id: 'b3', type: 'exemplo', title: 'Frações equivalentes', content: 'As frações $\\frac{1}{2}$ e $\\frac{2}{4}$ ocupam o mesmo ponto na reta numérica, logo são equivalentes.' },
      { id: 'b4', type: 'exercicios', title: 'Atividades graduadas', content: '1. Localize $\\frac{1}{4}$ na reta numérica.\n2. Escreva uma fração equivalente a $\\frac{2}{3}$.' },
      { id: 'b5', type: 'gabarito', title: 'Gabarito comentado', content: '1. Primeiro marco após o zero quando o intervalo [0,1] é dividido em 4 partes iguais.\n2. $\\frac{4}{6}$.' },
    ],
    poster: { title: 'Frações no 6º ano', subtitle: 'Reta numérica e equivalência', sections: [{ label: 'Ideia', title: 'Reta numérica', text: 'Frações equivalentes ocupam o mesmo ponto.' }] },
  };
  h1.app.S.form.pasted = JSON.stringify(pilotoMaterial);
  h1.app.A.importjson();

  const edRes = h1.ctx.window.MathLabEditorialAuditExt.auditarEditorial(h1.app.S.draft, { autorEsperado: 'Prof. Alê Barbosa' });
  assert.equal(edRes.resumo.bloqueantes, 0, 'piloto limpo não gera bloqueantes em EDA01–EDA09');
  assert.equal(edRes.resumo.aprovacaoEditorialIntegral, false, 'nunca declara aprovação editorial integral enquanto há HUM01–HUM05');
  assert.equal(edRes.resumo.requerRevisaoHumana, true);
  // Precisão técnica: sobre JSON puro, NÃO inventa paginação nem afirma ocupação visual verificada
  const adaptado = h1.ctx.window.MathLabEditorialAuditExt.adaptarMaterialV2(h1.app.S.draft);
  assert.ok(adaptado.sumario.every((s) => s.pagina === null && typeof s.ordemLogica === 'number'), 'adaptarMaterialV2 não inventa pagina: i+1');
  assert.equal(edRes.resumo.origemPaginacao, 'indisponivel', 'paginação real indisponível quando apenas JSON é examinado');
  assert.equal(edRes.resumo.paginacaoRealVerificada, false);
  assert.equal(edRes.resumo.sumarioPaginacaoVerificada, false);
  assert.equal(edRes.resumo.ocupacaoVisualVerificada, false);
  assert.equal(edRes.resumo.naturezaEDA06, 'heuristica_textual_json');
  assert.ok(edRes.achados.some((x) => x.regra === 'EDA01' && x.nivel === 'pendencia' && /paginação real/i.test(x.msg)), 'emite pendência EDA01 de paginação real indisponível');

  // Quando métricas reais do PDF renderizado são fornecidas, valida paginação, páginas vazias, cortes e títulos isolados
  const edPdf = h1.ctx.window.MathLabEditorialAuditExt.auditarEditorial(h1.app.S.draft, {
    autorEsperado: 'Prof. Alê Barbosa',
    pdfMetricas: {
      paginasNoPdf: 5,
      paginasNoDom: 4,
      paginasCortadas: [4],
      paginas: [
        { numero: 1, palavras: 120, ocupacaoEstimada: 0.65, tituloIsolado: false },
        { numero: 2, palavras: 10, ocupacaoEstimada: 0.12, tituloIsolado: false },
        { numero: 3, palavras: 220, ocupacaoEstimada: 0.72, tituloIsolado: true },
        { numero: 4, palavras: 580, ocupacaoEstimada: 0.98, cortada: true },
      ],
    },
  });
  assert.equal(edPdf.resumo.origemPaginacao, 'pdf_renderizado');
  assert.equal(edPdf.resumo.paginacaoRealVerificada, true);
  assert.equal(edPdf.resumo.ocupacaoVisualVerificada, true);
  assert.equal(edPdf.resumo.naturezaEDA06, 'verificacao_pdf_renderizado');
  assert.ok(edPdf.achados.some((x) => x.regra === 'EDA01' && /Transbordo/i.test(x.msg)), 'detecta transbordo de página no PDF');
  assert.ok(edPdf.achados.some((x) => x.regra === 'EDA06' && /ocupação muito baixa/i.test(x.msg)), 'detecta página vazia/baixa ocupação no PDF');
  assert.ok(edPdf.achados.some((x) => x.regra === 'EDA06' && /título isolado/i.test(x.msg)), 'detecta título isolado no PDF');
  assert.ok(edPdf.achados.some((x) => x.regra === 'EDA06' && /excessivamente ocupada/i.test(x.msg)), 'detecta página excessivamente ocupada/cortada no PDF');

  // Verificação estrutural do HTML A4 da apostila do piloto (sem Playwright)
  const apostilaHtml = h1.ctx.window.MathLabCore.toApostila(h1.app.S.draft);
  assert.ok(apostilaHtml.includes('Frações na reta numérica e equivalência'), 'capa/título presentes no HTML A4');
  assert.ok(apostilaHtml.includes('Prof. Alê Barbosa'), 'identificação autoral presente no HTML A4');
  assert.ok(apostilaHtml.includes('class="katex"'), 'frações renderizadas com KaTeX no HTML A4');
  const apostilaVisivel = apostilaHtml.replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>/g, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, '');
  assert.ok(!/\\frac\{/.test(apostilaVisivel), 'nenhum comando \\frac cru visível no HTML A4');
  assert.ok(!/\b(EDA01|EDA07|QM01|R18|bloqueante)\b/.test(apostilaVisivel), 'sem vazamento de relatório técnico de auditoria na apostila');

  // Renderizar aba Auditoria (vAud) e confirmar separação visual EDA01-EDA09 vs HUM01-HUM05 + aviso honesto de paginação/ocupação
  h1.app.S.tab = 'auditoria';
  h1.app.render();
  const audHtml = h1.byId.get('main').innerHTML;
  assert.ok(audHtml.includes('id="card-auditoria-editorial"') && audHtml.includes('EDA01–EDA09'), 'vAud exibe Auditoria Editorial Estendida EDA01–EDA09');
  assert.ok(audHtml.includes('Paginação real ainda não disponível') && audHtml.includes('heurística textual sobre o JSON'), 'vAud declara explicitamente que paginação e ocupação visual não foram verificadas no PDF');
  assert.ok(audHtml.includes('id="card-revisao-humana"') && audHtml.includes('HUM01') && audHtml.includes('HUM05'), 'vAud exibe Checklist de Revisão Humana HUM01–HUM05 separado');

  // 9. Persistência dos dados (validação docente + metadados curriculares após salvamento e recarga)
  h1.app.S.draft.revisao = {
    aprovado: true,
    revisadoPor: 'Prof. Alê Barbosa',
    data: '2026-12-04',
    hash: h1.ctx.window.MathLabCore.hashConteudo(h1.app.S.draft),
  };
  h1.app.A.save();
  const pid = h1.app.S.pid, mid = h1.app.S.mid;

  // 10. Exportação Markdown
  h1.app.A.dlmd();
  assert.equal(h1.app.deriveAiState(), 'documento_exportado');
  assert.equal(h1.app.S.draft.meta.lastExportFormat, 'markdown');
  assert.equal(h1.downloads.length, 1);

  // Recarga completa (nova instância lendo sharedStore)
  const h2 = bootStandaloneWithStore(sharedStore);
  h2.app.A.openmat({ dataset: { p: pid, m: mid } });
  assert.equal(h2.ctx.window.MathLabCore.estadoRevisao(h2.app.S.draft).validado, true, 'revisão docente sobrevive à recarga no piloto');
  assert.deepEqual(h2.app.S.draft.meta.curriculoIds, ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007'], 'OBJ-004..007 sobrevivem à recarga');
  assert.equal(h2.app.S.draft.meta.curriculoVersao, 'curriculo.sp.matematica.2027.v1.0', 'versão curricular sobrevive à recarga');
});

test('Biblioteca: botão Excluir sem backup remove o projeto sem baixar arquivo nem pedir prompt', () => {
  const vm = require('vm');
  const standalone = fs.readFileSync(path.join(root, 'dist', 'mathlab-standalone.html'), 'utf8');
  const scripts = [...standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const store = new Map();
  const downloads = [];
  let promptCalls = 0;
  const makeEl = (tag) => ({
    tagName: String(tag || 'div').toUpperCase(), style: { cssText: '' }, dataset: {}, className: '',
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    textContent: '', innerHTML: '', value: '', checked: false, attributes: {},
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] || null; },
    removeAttribute(k) { delete this.attributes[k]; }, addEventListener() {}, remove() {}, focus() {}, scrollIntoView() {},
    click() { if (this.tagName === 'A' && this.download) downloads.push({ name: this.download, href: this.href }); },
    appendChild(c) { return c; }, querySelector() { return null; }, querySelectorAll() { return []; },
  });
  const byId = new Map();
  ['main', 'view', 'tabs', 'groups', 'groupDesc', 'toast', 'verTop', 'ver', 'themeBtn', 'revisao-estado', 'dirtymark'].forEach((id) => byId.set(id, makeEl('div')));
  const ctx = {
    console, setTimeout, clearTimeout, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Promise, Map, Set, Error,
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} },
    Blob: class { constructor(p, o) { this.p = p; this.o = o; } },
    navigator: { clipboard: { writeText: async () => true } },
    confirm: () => true, prompt: () => { promptCalls += 1; return ''; }, addEventListener: () => {}, matchMedia: () => ({ matches: false }),
    location: { protocol: 'https:' },
    document: {
      documentElement: makeEl('html'), head: makeEl('head'), body: makeEl('body'), createElement: makeEl,
      getElementById: (id) => byId.get(id) || null,
      querySelector: (s) => (s && s[0] === '#' ? byId.get(s.slice(1)) || null : null),
      querySelectorAll: () => [], addEventListener: () => {},
    },
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  scripts.forEach((code, i) => vm.runInContext(code, ctx, { filename: 'delnobk-' + i + '.js' }));
  const app = ctx.window.__mathlab;
  app.A.demo();
  const pid = app.S.pid;
  assert.ok(pid, 'projeto criado na biblioteca');

  // Lista de projetos exibe o botão Excluir sem backup
  app.S.pid = null;
  app.S.tab = 'biblioteca';
  app.render();
  const listHtml = byId.get('main').innerHTML;
  assert.ok(listHtml.includes('data-a="delprojnobk"') && listHtml.includes('Excluir sem backup'), 'lista de projetos exibe botão Excluir sem backup');

  // Projeto aberto também exibe o botão ao lado de Excluir projeto
  app.S.pid = pid;
  app.render();
  const projHtml = byId.get('main').innerHTML;
  assert.ok(projHtml.includes('data-a="delproj"') && projHtml.includes('data-a="delprojnobk"'), 'projeto aberto exibe ambos os botões de exclusão');

  // Excluir sem backup não baixa arquivo, não pede prompt e limpa seleção
  app.A.delprojnobk({ dataset: { id: pid } });
  assert.equal(downloads.length, 0, 'nenhum backup baixado');
  assert.equal(promptCalls, 0, 'não exige digitar o nome do projeto');
  assert.equal(app.S.pid, null, 'projeto aberto limpo após exclusão');
  assert.equal(app.S.draft, null, 'rascunho limpo após exclusão');
  const saved = JSON.parse(store.get('mathlab.aulas.v2') || '{}');
  assert.equal((saved.projects || []).length, 0, 'projeto removido do armazenamento local');
});
