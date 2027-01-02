/* MathLab Aulas Visuais — interface. Tudo roda no navegador; nada é enviado a servidor algum. */
(function () {
  'use strict';
  const C = window.MathLabCore, esc = C.esc, D = window.MathLabDominios || null, LV = window.MathLabLivro || null, FT = window.MathLabFontes || null, FOLHA = window.MathLabFolhaInvestigacao || null;
  const KEY = 'mathlab.lib.v2';
  const AUTOSAVE_KEY = 'mathlab.autosave.v1';
  const FORM_DRAFT_KEY = 'mathlab.form.v1';
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- armazenamento + telemetria de cota e backup (F-06) ---------- */
  function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && Array.isArray(j.projects)) return j; } catch (e) { /* ignora */ } return { projects: [] }; }
  let lib = load();
  if (!lib.meta || typeof lib.meta !== 'object') lib.meta = {};
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(lib)); return true; }
    catch (e) { toast('Não consegui salvar no navegador (espaço cheio ou bloqueado). Baixe um backup na Biblioteca.', true); return false; }
  }
  function storageUsageInfo() {
    let bytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        bytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
      }
    } catch (e) { /* ignora */ }
    const quota = 5 * 1024 * 1024;
    const pct = Math.min(100, Math.round((bytes / quota) * 100));
    return { bytes, kb: Math.round(bytes / 1024), pct };
  }
  function readPendingAutosave() {
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return null;
      const a = JSON.parse(raw);
      if (!a || !a.draft || !a.at) return null;
      if (a.pid && a.mid) {
        const p = lib.projects.find((x) => x.id === a.pid);
        const rec = p && p.materials.find((x) => x.id === a.mid);
        if (rec && rec.versions && rec.versions.length) {
          const last = rec.versions[rec.versions.length - 1];
          if (new Date(a.at).getTime() <= new Date(last.at).getTime()) return null;
        }
      }
      return a;
    } catch (e) { return null; }
  }
  function clearAutosave() { try { localStorage.removeItem(AUTOSAVE_KEY); } catch (e) { /* ignora */ } }
  const FORM_DEFAULTS = { estilo: 'equilibrado', interiorStyle: 'editorial', inclusivo: true, personagem: 'nao', author: C.DEFAULT_AUTHOR, discipline: '', level: '', topic: '', duration: '1 aula de 50 minutos', objectives: '', type: 'auto', contentProfile: 'completo', sections: C.PROFILE_SECTIONS.completo.slice(), stageOverride: 'auto', registro: 'escolar', destinatario: 'estudante', target: '', pasted: '', lastPedido: '', aiState: '', externalConfirmed: false, domainId: '', domainResp: '', srcSel: [], srcDraft: { title: '', authors: '', year: '', venue: '', url: '', text: '', access: 'PARTIAL' }, currAno: '', currBim: '', currBusca: '', currObjIds: [], currCustom: { documento: '', habilidades: '', codigos: '', fonte: '' }, duaDiretrizes: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], duaNotas: '' };
  function loadFormDraft() {
    try {
      const raw = JSON.parse(localStorage.getItem(FORM_DRAFT_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        const merged = Object.assign({}, FORM_DEFAULTS, raw);
        merged.currCustom = Object.assign({}, FORM_DEFAULTS.currCustom, raw.currCustom || {});
        merged.srcDraft = Object.assign({}, FORM_DEFAULTS.srcDraft, raw.srcDraft || {});
        if (!Array.isArray(merged.currObjIds)) merged.currObjIds = [];
        if (!Array.isArray(merged.duaDiretrizes) || !merged.duaDiretrizes.length) merged.duaDiretrizes = FORM_DEFAULTS.duaDiretrizes.slice();
        merged.inclusivo = true;
        return merged;
      }
    } catch (e) { /* ignora */ }
    return C.clone(FORM_DEFAULTS);
  }
  function saveFormDraft() {
    try { localStorage.setItem(FORM_DRAFT_KEY, JSON.stringify(S.form)); } catch (e) { /* ignora */ }
  }


  function mrdSvc() {
    return window.MathLabMRD && window.MathLabMRD.service ? window.MathLabMRD.service : null;
  }

  function loadMotionState() {
    const defaults = { title: '', discipline: '', level: '', topic: '', objective: '', duration: 45, fps: 30, width: 1920, height: 1080, json: '', prompt: '', mrdWork: '', mrdSection: '', project: null };
    try {
      const saved = JSON.parse(localStorage.getItem('mathlab.motion.studio.v1') || 'null');
      if (saved && typeof saved === 'object' && saved.mrdCatalog) {
        const svc = mrdSvc();
        if (svc && !svc.getStatus().disponivel) {
          svc.importExport(saved.mrdCatalog).catch(() => { /* ignora catálogo legado inválido */ });
        }
        delete saved.mrdCatalog;
      }
      return Object.assign({}, defaults, saved && typeof saved === 'object' ? saved : {});
    } catch (_) { return defaults; }
  }
  function saveMotionState() {
    try {
      const m = S.motion || {};
      localStorage.setItem('mathlab.motion.studio.v1', JSON.stringify({
        title: m.title, discipline: m.discipline, level: m.level, topic: m.topic, objective: m.objective,
        duration: m.duration, fps: m.fps, width: m.width, height: m.height, json: m.json, prompt: m.prompt,
        mrdWork: m.mrdWork, mrdSection: m.mrdSection
      }));
    } catch (_) { /* quota local: projeto continua disponível na sessão */ }
  }

  function motionSelectedMrd() {
    const m = S.motion, svc = mrdSvc(), cat = svc ? svc.getCatalog() : null;
    const works = cat && Array.isArray(cat.obras) ? cat.obras : [];
    const obra = works.find((x) => x.id === m.mrdWork);
    const sec = obra && obra.secoes.find((x) => x.titulo === m.mrdSection);
    if (obra) return { obra, sec: sec || null };
    const sels = svc ? svc.getSelections() : [];
    if (sels.length) {
      const first = sels[0];
      const o2 = works.find((x) => x.id === first.workId);
      const s2 = o2 && first.sectionTitle ? o2.secoes.find((x) => x.titulo === first.sectionTitle) : null;
      if (o2) return { obra: o2, sec: s2 || null };
    }
    return null;
  }
  function buildMotionPrompt() {
    const m=S.motion, ref=motionSelectedMrd();
    const refText=ref ? [
      'REFERÊNCIA DIDÁTICA AUTORIZADA (somente metadados exportados da MRD):',
      'Obra: '+ref.obra.titulo,
      ref.obra.referencia ? 'Referência bibliográfica: '+ref.obra.referencia : '',
      ref.sec ? 'Seção: '+ref.sec.titulo : '',
      ref.sec && ref.sec.paginaInicio!=null ? 'Páginas: '+ref.sec.paginaInicio+(ref.sec.paginaFim!=null?' a '+ref.sec.paginaFim:'') : '',
      ref.sec && ref.sec.habilidadesBncc && ref.sec.habilidadesBncc.length ? 'Habilidades declaradas pela obra: '+ref.sec.habilidadesBncc.join(', ') : '',
      'Use estes metadados como referência de localização. Não invente conteúdo da obra nem trate habilidade declarada como validação curricular automática.'
    ].filter(Boolean).join('\n') : 'Nenhuma referência MRD foi selecionada.';
    return [
      'Você é o adaptador de autoria do MathLab Motion Lab. Produza um projeto JSON completo no contrato 0.1.0.',
      'Responda somente com JSON válido, sem Markdown, sem cercas de código e sem propriedades fora do schema.',
      'Título: '+(m.title||m.topic||'Animação didática'),
      'Disciplina: '+(m.discipline||'não informada'),
      'Etapa: '+(m.level||'não informada'),
      'Tema: '+(m.topic||'não informado'),
      'Objetivo de aprendizagem: '+(m.objective||'explicar o conceito com precisão'),
      'Duração: '+Number(m.duration||45)+' segundos; FPS: '+Number(m.fps||30)+'; quadro: '+Number(m.width||1920)+' x '+Number(m.height||1080)+'.',
      refText,
      'Requisitos: cenas temporalmente coerentes; conteúdo matemático ou científico correto; equivalentes textuais completos; acessibilidade sem dependência exclusiva de cor ou áudio; fontes e licenças declaradas.',
      'Para cenas que exijam desenho executável, use scene.data como objeto declarativo. O player integrado aceita scene.data.elements com tipos text, line, circle, rect, polyline e point, e scene.data.graph.type="quadratic" com coeficientes a, b, c e limites xMin, xMax, yMin, yMax.',
      'Não declare validation.status="approved". Use "draft" ou "needs-review" até validação humana.',
      'Inclua todos os campos obrigatórios do contrato, inclusive content.sources como array, mesmo que vazio.',
      'Não inclua texto protegido, imagens sem licença ou identificadores internos de serviços.'
    ].join('\n\n');
  }

  const S = { tab: lib.projects.length ? 'biblioteca' : 'criar', pid: null, mid: null, draft: null, dirty: false, isPreviewExample: false, flowStep: 1, aiBusy: false, importError: null, libQuery: '', mrdQuery: '', mrdVol: '', showPrev: false, showVers: false, showArch: false,
    isolab: { area: '', assunto: '', escopo: '', busca: '', selectedId: '', passo: 1, posterLoadedFor: '', erroComum: '', perguntaDisparadora: '', suporteDUA: '', aprovadoMediacao: false, aprovadoPlano: false, aprovadoRoteiro: false, saidaTipo: '' },
    curriculumFilter: { segmento: '', bimestre: '', busca: '' },
    diario: (() => { try { return JSON.parse(localStorage.getItem('mathlab.diario.v1') || 'null'); } catch (e) { return null; } })(),
    apres: { fonte: 'md', md: '', gab: false, show: false, vid: { txt: '', palavras: 115, avatar: 'nao', livre: false, res: null }, rv: { modo: 'slides', audioNome: '', busy: false, prog: 0, url: '', ext: '', erro: '' } },
    book: { extra: [], draftMd: '', editId: null, sel: [], title: '', subtitle: '', author: '', glossary: true, answers: true, references: true, show: false },
    form: loadFormDraft(), motion: loadMotionState(), vis: { kind: 'numberLine', text: '-6, 6, -2, 5', title: '' } };

  /* ---------- modelo: projetos > materiais > versões ---------- */
  const proj = (id) => lib.projects.find((p) => p.id === (id || S.pid));
  const mat = () => { const p = proj(); return p && p.materials.find((m) => m.id === S.mid); };
  const curData = (rec) => rec.versions.find((v) => v.vid === rec.cur).data;
  const logp = (p, msg) => { p.log.push({ at: new Date().toISOString(), msg }); if (p.log.length > 200) p.log.shift(); };
  const fmt = (iso) => { try { return new Date(iso).toLocaleString('pt-BR'); } catch (e) { return iso; } };
  const slug = (s) => String(s || 'material').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'material';

  function pushVersion(rec, data, note) {
    const a = C.audit(data);
    const v = { vid: C.uid('v'), at: new Date().toISOString(), note: note || '', audit: { score: a.score, level: a.level }, data: C.clone(data) };
    rec.versions.push(v); rec.cur = v.vid;
    if (rec.versions.length > 40) rec.versions.splice(1, 1); // preserva sempre a versão original (índice 0)
  }
  function newProject(name, discipline, level) {
    const p = { id: C.uid('p'), name: name || 'Meu projeto', discipline: discipline || '', level: level || '', archived: false, createdAt: new Date().toISOString(), materials: [], log: [] };
    logp(p, 'Projeto criado'); lib.projects.unshift(p); return p;
  }
  function addMaterial(p, data, note) {
    const rec = { id: C.uid('m'), cur: null, versions: [] };
    pushVersion(rec, data, note || 'Versão inicial'); p.materials.unshift(rec); logp(p, 'Material criado: ' + data.title);
    lib.meta = lib.meta || {}; lib.meta.materiaisDesdeBackup = (lib.meta.materiaisDesdeBackup || 0) + 1;
    persist(); return rec;
  }
  function openMat(pid, mid) {
    if (S.dirty && !confirm('Há alterações não salvas no material aberto. Descartar e abrir outro?')) return;
    S.pid = pid; S.mid = mid; S.isPreviewExample = false; S.showDiff = false; S.draft = C.clone(curData(proj(pid).materials.find((m) => m.id === mid))); S.dirty = false; S.tab = 'editor'; render();
  }
  let autoTimer = null;
  function saveAutosaveNow(storageImpl) {
    const st = storageImpl || (typeof localStorage !== 'undefined' ? localStorage : null);
    const rec = mat(); if (!rec || !S.draft || !st) return { ok: false, skipped: true };
    try {
      st.setItem(AUTOSAVE_KEY, JSON.stringify({ pid: S.pid, mid: S.mid, at: new Date().toISOString(), draft: S.draft }));
      const m = $('#dirtymark');
      if (m) { m.className = 'pill ok'; m.textContent = '✓ rascunho salvo automaticamente'; }
      return { ok: true };
    } catch (e) {
      const m = $('#dirtymark');
      if (m) { m.className = 'pill bad'; m.innerHTML = '⚠️ falha ao salvar automaticamente, <button class="b danger sm" type="button" data-a="backup">Baixar backup</button>'; }
      toast('Não foi possível salvar o rascunho automaticamente (espaço cheio ou bloqueado). Baixe um backup na Biblioteca.', true);
      return { ok: false, error: e && e.message ? e.message : 'erro' };
    }
  }
  function scheduleAutosave() {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => { saveAutosaveNow(); }, 1200);
  }
  function saveDraft() {
    if (S.isPreviewExample && S.draft) { A.savepreviewdemo(); return; }
    const rec = mat(); if (!rec) return;
    S.draft = C.normalize(S.draft); pushVersion(rec, S.draft, 'Edição ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    logp(proj(), 'Nova versão salva: ' + S.draft.title);
    if (persist()) { clearAutosave(); toast('Versão salva. As anteriores continuam disponíveis em "Versões".'); }
    S.dirty = false; render();
  }

  /* ---------- utilidades de interface ---------- */
  let tt;
  function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : ''); clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, err ? 6000 : 3200); }
  function dl(name, mime, text) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* ignora */ } t.remove(); return ok; }
  }
  function printHTML(html, opts) {
    return new Promise((resolve) => {
      if (!html || !String(html).trim()) {
        resolve({ ok: false, error: 'Conteúdo vazio para geração de PDF.' });
        return;
      }
      if (opts && opts.signal && opts.signal.aborted) {
        resolve({ ok: false, cancelled: true, error: 'Geração de PDF cancelada.' });
        return;
      }
      let settled = false;
      const done = (res) => { if (!settled) { settled = true; resolve(res); } };
      try {
        const f = document.createElement('iframe');
        /* Fora da tela e mais largo que os pontos de quebra do CSS (620px e 820px): o script de paginação mede o texto
           ao carregar, e num iframe estreito ou 0x0 o layout de tela estreita muda títulos e margens, então as
           quebras medidas não valem para a A4 impressa. */
        f.setAttribute('aria-hidden', 'true'); f.setAttribute('tabindex', '-1');
        f.style.cssText = 'position:fixed;left:-12000px;top:0;width:1000px;height:1123px;border:0;pointer-events:none';
        f.onerror = () => { try { f.remove(); } catch (_) { /* ignora */ } done({ ok: false, error: 'Falha ao carregar o documento para impressão/PDF.' }); };
        f.onload = () => setTimeout(() => {
          try {
            const win = f.contentWindow;
            if (!win || typeof win.print !== 'function') throw new Error('Impressão/PDF indisponível neste navegador.');
            if (opts && opts.signal && opts.signal.aborted) {
              try { f.remove(); } catch (_) { /* ignora */ }
              done({ ok: false, cancelled: true, error: 'Geração de PDF cancelada.' });
              return;
            }
            win.focus();
            const r = win.print();
            if (r === false) {
              try { f.remove(); } catch (_) { /* ignora */ }
              done({ ok: false, cancelled: true, error: 'Geração de PDF cancelada.' });
              return;
            }
            setTimeout(() => { try { f.remove(); } catch (_) { /* ignora */ } }, 3000);
            done({ ok: true, mode: 'print_dialog', pdfConfirmed: false });
          } catch (e) {
            try { f.remove(); } catch (_) { /* ignora */ }
            done({ ok: false, error: (e && e.message) || 'Falha ao gerar PDF.' });
          }
        }, 300);
        document.body.appendChild(f);
        f.srcdoc = html;
      } catch (e) {
        done({ ok: false, error: (e && e.message) || 'Falha ao preparar impressão/PDF.' });
      }
    });
  }
  const assetCache = {};
  async function fetchDataUri(path) {
    if (assetCache[path]) return assetCache[path];
    try {
      const res = await fetch(path); if (!res.ok) return null;
      const blob = await res.blob();
      const uri = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(blob); });
      if (uri) assetCache[path] = uri;
      return uri;
    } catch (e) { return null; }
  }
  async function inlineAssets(html) {
    /* garante o CSS do KaTeX embutido: link relativo quebra no arquivo baixado e a fórmula aparece duplicada ("00") */
    try {
      await C.prepararKatexCss();
      html = html.replace(/<link rel="stylesheet" href="[^"]*katex\.min\.css">/g, () => C.getKatexStyleTag());
    } catch (_) { /* segue com o link absoluto */ }
    const matches = Array.from(new Set((html.match(/src="(assets\/[^"]+)"/g) || []).map((s) => s.slice(5, -1))));
    let out = html;
    for (const p of matches) {
      const uri = await fetchDataUri(p);
      if (uri) out = out.split('src="' + p + '"').join('src="' + uri + '"');
    }
    const fontMatches = Array.from(new Set((out.match(/url\((assets\/fontes\/[^)]+\.woff2)\)/g) || []).map((s) => s.slice(4, -1))));
    for (const f of fontMatches) {
      const uri = await fetchDataUri(f);
      if (uri) out = out.split('url(' + f + ')').join('url(' + uri + ')');
    }
    return out;
  }
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), S.draft);
  function setPath(path, val) { const k = path.split('.'); let o = S.draft; for (let i = 0; i < k.length - 1; i++) o = o[k[i]]; o[k[k.length - 1]] = val; }
  const fid = (path) => 'f_' + path.replace(/[^a-zA-Z0-9_]/g, '_');
  const inp = (path, label, ph) => '<label for="' + fid(path) + '">' + label + '</label><input id="' + fid(path) + '" data-f="' + path + '" value="' + esc(get(path)) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>';
  const area = (path, label, rows, lines) => '<label for="' + fid(path) + '">' + label + '</label><textarea id="' + fid(path) + '" rows="' + (rows || 4) + '" data-f="' + path + '"' + (lines ? ' data-lines="1"' : '') + '>' + esc(lines ? (get(path) || []).join('\n') : get(path)) + '</textarea>';
  const lvlPill = (l) => '<span class="pill ' + (/Reprovado/.test(l) ? 'bad' : /Pronto/.test(l) ? 'ok' : 'warn') + '">' + esc(l) + '</span>';

  /* ---------- navegação em 3 grupos + estados vazios que ensinam ---------- */
  const GROUPS = {
    criar: {
      label: 'Criar',
      desc: '<strong>Criar</strong>: monte o pedido, gere com a IA externa e importe o JSON. As abas de Revisar abrem quando houver um material.',
      tabs: [['criar', '✨ Criar'], ['motion', '🎞️ Motion Lab'], ['isolab', 'IsoLab (60 cenas)'], ['plano', '🧭 Plano por unidades'], ['curriculo', '🗂 Currículo 2027'], ['bimestre', '📅 Planejar bimestre']]
    },
    revisar: {
      label: 'Revisar',
      desc: '<strong>Revisar</strong>: ferramentas sobre o material aberto (edição, capa, apostila A4, auditoria e exportação).',
      tabs: [['editor', '✏️ Editor'], ['poster', '🖼️ Capa (pôster)'], ['apostila', '📘 Apostila completa'], ['auditoria', '🔍 Auditoria'], ['exportar', '📤 Exportar']]
    },
    organizar: {
      label: 'Organizar',
      desc: '<strong>Organizar</strong>: sua biblioteca, biblioteca MRD global, livros, o Escritor de Livros, slides e vídeo curto, e diário docente.',
      tabs: [['biblioteca', '📚 Biblioteca'], ['mrd', 'Biblioteca MRD'], ['livro', '📖 Livro'], ['escritor', '✍️ Escritor de Livros'], ['apresentacao', '🎞️ Slides e vídeo'], ['diario', '📒 Diário & Portfólio <span class="beta-tag">Beta</span>']]
    }
  };
  const NEED = ['editor', 'poster', 'apostila', 'auditoria', 'exportar'];
  const EMPTY_HELP = {
    editor: ['O Editor', 'organiza o material em blocos editáveis, histórico de versões e validação humana do professor.'],
    poster: ['A Capa (pôster)', 'monta a capa visual da apostila com caixas numeradas, destaque e prompt de imagem.'],
    apostila: ['A Apostila completa', 'junta capa e miolo paginado em A4 com sumário, blocos didáticos e referências.'],
    auditoria: ['A Auditoria', 'confere o material em 10 categorias e aponta o que verificar; sem nunca aprovar por você.'],
    exportar: ['Exportar', 'gera apostila para imprimir, slides para projetar e arquivo do material para continuar editando, direto no navegador.']
  };
  function groupOf(tab) {
    if (tab === 'criar' || tab === 'motion' || tab === 'isolab' || tab === 'plano' || tab === 'curriculo' || tab === 'bimestre') return 'criar';
    if (NEED.includes(tab)) return 'revisar';
    return 'organizar';
  }
  function emptyStateFor(tab) {
    const info = EMPTY_HELP[tab] || ['Esta ferramenta', 'trabalha sobre um material aberto.'];
    return '<div class="card empty"><h2>Nenhum material aberto</h2><p><b>' + info[0] + '</b> ' + info[1] + '</p>' +
      '<div class="btns"><button class="b gold" data-a="previewdemo">👁️ Ver exemplo completo (sem salvar)</button><button class="b ghost" data-a="tab" data-t="criar">Ir para Criar</button><button class="b ghost" data-a="tab" data-t="biblioteca">Biblioteca</button></div></div>';
  }
  function exampleBannerHtml() {
    if (!S.isPreviewExample || !S.draft) return '';
    return '<div class="example-banner" role="status"><p>👁️ Você está explorando o <b>exemplo completo</b> sem alterar sua Biblioteca. Salve se quiser transformar em projeto seu.</p>' +
      '<div class="btns" style="margin:0"><button class="b sm gold" data-a="savepreviewdemo">Salvar na minha Biblioteca</button><button class="b sm ghost" data-a="exitpreviewdemo">Sair do exemplo</button></div></div>';
  }
  function continueStripHtml() {
    if (S.draft && S.tab !== 'editor' && !NEED.includes(S.tab)) {
      return '<div class="continue-strip"><p><b>Continuar de onde parei:</b> “' + esc(S.draft.title) + '” está aberto' + (S.isPreviewExample ? ' (exemplo)' : '') + '.</p><button class="b sm" data-a="tab" data-t="editor">Continuar no Editor</button></div>';
    }
    if (!S.draft && S.form.lastPedido && S.tab !== 'criar') {
      return '<div class="continue-strip"><p><b>Continuar de onde parei:</b> seu último pedido está salvo na aba Criar esperando o JSON da IA.</p><button class="b sm gold" data-a="tab" data-t="criar">Voltar ao pedido</button></div>';
    }
    if (!S.draft && lib.projects.length && lib.projects[0].materials.length && S.tab === 'criar') {
      const p0 = lib.projects[0], m0 = p0.materials[0], d0 = curData(m0);
      return '<div class="continue-strip"><p><b>Último material da Biblioteca:</b> “' + esc(d0.title) + '” (' + esc(p0.name) + ').</p><button class="b sm" data-a="openmat" data-p="' + p0.id + '" data-m="' + m0.id + '">Continuar no Editor</button></div>';
    }
    return '';
  }

  function autosaveBannerHtml() {
    const pending = readPendingAutosave();
    if (!pending) return '';
    return '<div class="autosave-banner" role="alert"><p>⚠️ Rascunho não salvo de <b>' + esc(fmt(pending.at)) + '</b> (“' + esc(pending.draft.title || 'Material') + '”).</p>' +
      '<div class="btns" style="margin:0"><button class="b sm gold" type="button" data-a="restoreautosave">Restaurar rascunho</button><button class="b sm ghost" type="button" data-a="discardautosave">Descartar</button></div></div>';
  }
  function revisarProgressHtml() {
    if (!NEED.includes(S.tab) || !S.draft) return '';
    const d = S.draft, rec = mat(), rv = C.estadoRevisao(d);
    const edited = !!(S.dirty || (rec && rec.versions && rec.versions.length > 1));
    const audAt = d.meta && d.meta.lastAuditedAt ? fmt(d.meta.lastAuditedAt) : '';
    const expAt = d.meta && d.meta.lastExportedAt ? fmt(d.meta.lastExportedAt) : '';
    const valTxt = rv.validado ? 'Validado por ' + esc(d.revisao.revisadoPor) + ' em ' + esc(d.revisao.data) : rv.desatualizada ? 'Validação desatualizada após edição' : 'Aguarda validação';
    return '<nav class="rev-strip" aria-label="Progresso da revisão">' +
      '<span class="rev-step ok">✓ Importado</span>' +
      '<span class="rev-step' + (edited ? ' ok' : '') + '">' + (edited ? '✓ ' : '') + 'Editado</span>' +
      '<span class="rev-step' + (audAt ? ' ok' : '') + '">' + (audAt ? '✓ Auditado (' + esc(audAt) + ')' : 'Auditoria pendente') + '</span>' +
      '<span class="rev-step ' + (rv.validado ? 'ok' : rv.desatualizada ? 'warn' : '') + '">' + (rv.validado ? '✓ ' : '') + valTxt + '</span>' +
      '<span class="rev-step' + (expAt ? ' ok' : '') + '">' + (expAt ? '✓ Exportado' : 'Exportar') + '</span></nav>';
  }

  /* ---------- Central de revisão: o ciclo auditar, corrigir, auditar de novo, comparar ---------- */
  function avisosAtuais() { return S.avisosImport && S.avisosImport.mid === S.mid ? S.avisosImport.list : []; }
  function snapshotRevisao(d) {
    const a = C.audit(d), probs = C.problemasParaReparo(d, avisosAtuais());
    let v2b = 0, v2p = 0;
    if (d._v2 && window.MathLabAuditV2) { const ach = window.MathLabAuditV2.auditar(d._v2, { final: false }); v2b = ach.filter((x) => x.nivel === 'bloqueante').length; v2p = ach.filter((x) => x.nivel === 'pendencia').length; }
    return { at: new Date().toISOString(), hash: C.hashConteudo(d), score: a.score, hard: a.hard.length, probs: probs.map((x) => x.texto), v2b: v2b, v2p: v2p };
  }
  function auditadoAgora() { return !!(S.audSnap && S.draft && S.audSnap.hash === C.hashConteudo(S.draft)); }
  function deltaHtml(dl) {
    const b = dl.before, a = dl.after, sinal = (n) => (n > 0 ? '+' + n : String(n));
    const resolvidos = b.probs.filter((x) => !a.probs.includes(x)), novos = a.probs.filter((x) => !b.probs.includes(x)), ficam = a.probs.filter((x) => b.probs.includes(x));
    const li = (arr) => '<ul>' + arr.slice(0, 6).map((x) => '<li>' + esc(x) + '</li>').join('') + (arr.length > 6 ? '<li>e mais ' + (arr.length - 6) + '…</li>' : '') + '</ul>';
    return '<div class="ra-delta" role="status"><b>' + esc(dl.titulo) + '</b>' +
      '<div class="ra-nums"><span>Nota <b>' + b.score + ' → ' + a.score + '</b> (' + sinal(a.score - b.score) + ')</span><span>Falhas graves <b>' + b.hard + ' → ' + a.hard + '</b></span><span>Pontos pendentes <b>' + b.probs.length + ' → ' + a.probs.length + '</b></span>' +
      (dl.changed ? '<span>Blocos trocados <b>' + dl.changed + '</b></span>' : '') + '</div>' +
      (resolvidos.length ? '<details open><summary>✅ Resolvidos (' + resolvidos.length + ')</summary>' + li(resolvidos) + '</details>' : '') +
      (novos.length ? '<details open><summary>⚠️ Apareceram agora (' + novos.length + ')</summary>' + li(novos) + '</details>' : '') +
      (ficam.length ? '<details><summary>⏳ Continuam (' + ficam.length + ')</summary>' + li(ficam) + '</details>' : '') +
      (!resolvidos.length && !novos.length && !ficam.length && b.score === a.score ? '<p class="muted">Nada mudou nas conferências automáticas.</p>' : '') +
      (S.revUndo ? '<div class="btns"><button class="b gold sm" type="button" data-a="save">💾 Salvar esta versão</button><button class="b ghost sm" type="button" data-a="undorepair">↩️ Desfazer esta correção</button></div>' : '') + '</div>';
  }
  function acoesRevisaoHtml() {
    if (!NEED.includes(S.tab) || !S.draft) return '';
    const d = S.draft, rv = C.estadoRevisao(d), probs = C.problemasParaReparo(d, avisosAtuais()), atual = auditadoAgora();
    let prox;
    if (!atual) prox = ['auditagain', '🔍 Auditar agora', 'O material mudou ou ainda não foi auditado.'];
    else if (probs.length) prox = ['copyrepair', '🛠️ Pedir correção à IA', probs.length + (probs.length === 1 ? ' ponto' : ' pontos') + ' para olhar. Copie o pedido, cole no Gem e traga o JSON de volta aqui.'];
    else if (!rv.validado) prox = ['gotovalidar', '✅ Validar como professor', 'Sem pendências automáticas. Falta a sua leitura e validação.'];
    else prox = ['openslides', '▶️ Abrir apresentação', 'Material validado. Pronto para usar em aula.'];
    const nota = S.audSnap && atual ? 'Nota ' + S.audSnap.score + ' · ' + S.audSnap.hard + ' falha(s) grave(s) · ' + probs.length + ' ponto(s) pendente(s)' : 'Auditoria desatualizada';
    return '<section class="rev-actions" aria-label="Ações da revisão">' +
      '<div class="ra-next"><button class="b gold" type="button" data-a="' + prox[0] + '">' + prox[1] + '</button><div><b>Próximo passo</b><br><span class="muted">' + esc(prox[2]) + '</span><br><span class="ra-nota">' + esc(nota) + '</span></div></div>' +
      '<div class="ra-btns" role="group" aria-label="Todas as ações">' +
        '<button class="b sm" type="button" data-a="auditagain">🔍 Auditar de novo</button>' +
        '<button class="b sm" type="button" data-a="gotopt">📝 Revisar português</button>' +
        '<button class="b sm" type="button" data-a="gotoorto">🔤 Ortografia</button>' +
        '<button class="b sm" type="button" data-a="copyrepair"' + (probs.length ? '' : ' disabled title="Sem pontos pendentes"') + '>🛠️ Pedir correção à IA</button>' +
        '<button class="b sm" type="button" data-a="togglerepair" aria-expanded="' + (S.revOpen ? 'true' : 'false') + '">📥 Colar JSON de correção</button>' +
        '<button class="b sm" type="button" data-a="openslides">▶️ Abrir slides</button>' +
        '<button class="b sm" type="button" data-a="vidabrir">🎬 Vídeo curto</button>' +
        '<button class="b sm" type="button" data-a="tab" data-t="apostila">📘 Apostila</button>' +
        '<button class="b sm" type="button" data-a="tab" data-t="exportar">📤 Exportar</button></div>' +
      (S.revOpen ? '<div class="ra-paste"><label for="rp-resp">Cole aqui o JSON que a IA devolveu (formato ' + C.REPAIR_SCHEMA + ', ou o material inteiro revisado no formato de sempre)</label><textarea id="rp-resp" data-form="reparo" rows="5" placeholder="Cole o JSON de correção…">' + esc(S.form.reparo || '') + '</textarea>' +
        '<div class="btns"><button class="b gold" type="button" data-a="applyrepair">Aplicar correção e auditar de novo</button><button class="b ghost" type="button" data-a="togglerepair">Fechar</button></div>' +
        '<p class="muted">O reparo troca só blocos que já existem. Se vier o material inteiro, ele substitui o atual (dá para desfazer). Depois a auditoria roda sozinha e você vê o antes e o depois. A validação do professor precisa ser refeita.</p></div>' : '') +
      (probs.length && atual ? '<details class="ra-probs"><summary>Ver os ' + probs.length + ' ponto(s) pendentes</summary><ul>' + probs.slice(0, 12).map((x) => '<li>' + esc(x.texto) + '</li>').join('') + (probs.length > 12 ? '<li>e mais ' + (probs.length - 12) + '…</li>' : '') + '</ul></details>' : '') +
      (S.revDelta && S.revDelta.mid === S.mid ? deltaHtml(S.revDelta) : '') + '</section>';
  }

  function render() {
    if (typeof document !== 'undefined' && document.body) document.body.classList.toggle('has-draft', !!S.draft);
    const main = $('#main');
    { const dp = document.querySelector('details.personalizar'); if (dp) S.persOpen = dp.open; }
    // Preservação sistemática de foco dentro de #main (F-03)
    const ae = document.activeElement;
    let focusSnap = null;
    if (ae && main && main.contains(ae)) {
      focusSnap = {
        id: ae.id || '',
        df: ae.dataset && ae.dataset.f ? ae.dataset.f : '',
        dform: ae.dataset && ae.dataset.form ? ae.dataset.form : '',
        dcurriculum: ae.dataset && ae.dataset.curFilter ? ae.dataset.curFilter : '',
        start: typeof ae.selectionStart === 'number' ? ae.selectionStart : null,
        end: typeof ae.selectionEnd === 'number' ? ae.selectionEnd : null
      };
    }

    const activeGroup = groupOf(S.tab);
    const gEl = $('#groups');
    if (gEl) {
      gEl.innerHTML = Object.keys(GROUPS).map((g) => {
        const sel = activeGroup === g && S.tab !== 'ajuda';
        return '<button id="grp-' + g + '" class="group-btn" type="button" role="tab" aria-selected="' + (sel ? 'true' : 'false') + '" aria-controls="main" tabindex="' + (sel ? '0' : '-1') + '" data-a="group" data-g="' + g + '">' + GROUPS[g].label + ' <span class="gcount">' + GROUPS[g].tabs.length + '</span></button>';
      }).join('');
    }
    const gdEl = $('#groupDesc');
    if (gdEl) gdEl.innerHTML = S.tab === 'ajuda' ? '<strong>Ajuda</strong>: como configurar sua IA externa, gerar PDF e entender as opções do MathLab.' : GROUPS[activeGroup].desc;

    $('#tabs').innerHTML = GROUPS[activeGroup].tabs.map((t) => {
      const locked = NEED.includes(t[0]) && !S.draft;
      const sel = S.tab === t[0];
      return '<button id="tab-' + t[0] + '" class="subtab' + (sel ? ' on' : '') + (locked ? ' locked' : '') + '" type="button" role="tab" aria-selected="' + (sel ? 'true' : 'false') + '" aria-controls="main" tabindex="' + (sel ? '0' : '-1') + '" data-a="tab" data-t="' + t[0] + '"' + (locked ? ' title="Precisa de um material aberto: clique para ver o que faz ou abrir o exemplo"' : '') + '>' + t[1] + (locked ? ' 🔒' : '') + '</button>';
    }).join('');

    const v = { biblioteca: vBib, mrd: vMrd, criar: vCriar, motion: vMotion, isolab: vIsoLab, plano: vPlano, curriculo: vCurriculo, bimestre: vBimestre, livro: vLivro, escritor: vEscritor, apresentacao: vApres, editor: vEditor, poster: vPoster, apostila: vApostila, auditoria: vAud, exportar: vExp, diario: vDiario, ajuda: vAjuda }[S.tab];
    main.setAttribute('role', 'tabpanel');
    main.setAttribute('aria-labelledby', S.tab === 'ajuda' ? 'helpTopBtn' : 'tab-' + S.tab);
    const body = NEED.includes(S.tab) && !S.draft ? emptyStateFor(S.tab) : v();
    main.innerHTML = autosaveBannerHtml() + exampleBannerHtml() + revisarProgressHtml() + acoesRevisaoHtml() + continueStripHtml() + body;

    if (focusSnap) {
      let target = focusSnap.id ? document.getElementById(focusSnap.id) : null;
      if (!target && focusSnap.df) target = main.querySelector('[data-f="' + focusSnap.df + '"]');
      if (!target && focusSnap.dform) target = main.querySelector('[data-form="' + focusSnap.dform + '"]');
      if (!target && focusSnap.dcurriculum) target = main.querySelector('[data-cur-filter="' + focusSnap.dcurriculum + '"]');
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
        if (focusSnap.start !== null && typeof target.setSelectionRange === 'function') {
          try { target.setSelectionRange(focusSnap.start, focusSnap.end); } catch (_) { /* ignora */ }
        }
      }
    }
  }

  /* ---------- Plano por unidades ---------- */
  function curPlan() { const ps = lib.plans || []; return ps.find((x) => x.id === S.planId) || ps[0] || null; }

  function mrdStatusStripHtml(origemLabel) {
    const svc = mrdSvc();
    if (!svc) return '';
    const st = svc.getStatus();
    const ui = svc.getUiState ? svc.getUiState() : null;
    const refs = svc.getSelectedReferences();
    if (!st.disponivel) {
      return '<div class="find info" style="margin:8px 0"><b>Biblioteca MRD:</b> nenhuma biblioteca conectada neste navegador. O módulo continua funcionando normalmente sem ela. <button class="b ghost sm" type="button" data-a="tab" data-t="mrd">Conectar Biblioteca MRD</button></div>';
    }
    const cls = st.gateWarning || (ui && (ui.state === 'desatualizada' || ui.state === 'atualizacao_disponivel')) ? 'warn' : 'ok';
    const extra = ui && ui.state === 'atualizacao_disponivel' ? ' · atualização disponível' : (ui && ui.state === 'desatualizada' ? ' · atualização recomendada' : '');
    return '<div class="find ' + cls + '" style="margin:8px 0"><b>Biblioteca MRD compartilhada ativa</b> (' + esc(origemLabel || 'serviço global') + '): ' + st.worksCount + ' obra(s), ' + st.sectionsCount + ' seção(ões) ativas' + (st.dormantSectionsCount ? ', ' + st.dormantSectionsCount + ' dormentes separadas' : '') + ', ' + refs.length + ' referência(s) selecionada(s) · versão ' + esc(st.version || 'não informada') + esc(extra) + (st.gateWarning ? '. ' + esc(st.gateWarning) : '') + ' <button class="b ghost sm" type="button" data-a="tab" data-t="mrd">Gerenciar biblioteca</button></div>';
  }

  function vMrd() {
    const svc = mrdSvc();
    if (!svc) return '<section class="card" role="alert"><h2>Biblioteca MRD indisponível</h2><p>O módulo central da MRD não foi carregado.</p></section>';
    const st = svc.getStatus();
    const ui = svc.getUiState ? svc.getUiState() : { state: st.disponivel ? 'disponivel' : 'nao_configurada', title: st.disponivel ? 'Biblioteca disponível' : 'Biblioteca não configurada', message: '', supportsPicker: false, canUseOffline: st.disponivel, linkedFile: null };
    const cat = svc.getCatalog();
    const works = svc.listWorks({ busca: S.mrdQuery, volume: S.mrdVol });
    const sels = svc.getSelections();
    const selSet = new Set(sels.map((s) => s.workId + '::' + (s.sectionTitle || '')));
    const volumesInfo = cat && window.MathLabMRD ? window.MathLabMRD.detectarVolumes6Ano(cat.obras, svc.getVolumeConfirmations ? svc.getVolumeConfirmations() : {}) : null;

    const stateClass = (ui.state === 'arquivo_invalido' || ui.state === 'versao_incompativel' || ui.state === 'falha_conexao')
      ? 'bad'
      : (ui.state === 'desatualizada' || ui.state === 'atualizacao_disponivel')
        ? 'warn'
        : (ui.state === 'disponivel' || ui.state === 'importacao_concluida')
          ? 'ok'
          : 'info';

    let h = '<section class="card"><h2>Biblioteca MRD (painel unificado)</h2>' +
      '<p class="muted">Conecte sua Biblioteca MRD uma única vez. Os metadados ficam salvos para uso offline neste navegador (' + esc(st.storageMode) + ') e disponíveis para Planejar Bimestre, Plano por Unidades, Motion Lab, Criar e Apresentação.</p>' +
      '<div id="mrd-unified-state" class="find ' + stateClass + '" data-mrd-state="' + esc(ui.state) + '" role="status" style="margin:10px 0">' +
        '<b>' + esc(ui.title) + ':</b> ' + esc(ui.message) +
        (ui.linkedFile && ui.linkedFile.fileName ? '<div class="muted" style="margin-top:4px">Arquivo conectado: <code>' + esc(ui.linkedFile.fileName) + '</code> · permissão: ' + esc(ui.linkedFile.permissionState || 'desconhecida') + '</div>' : '') +
      '</div>' +
      '<div class="btns">' +
        (ui.supportsPicker
          ? '<button class="b gold" type="button" data-a="mrdconnect">' + esc(st.disponivel ? 'Conectar outro arquivo MRD' : 'Conectar Biblioteca MRD') + '</button>' +
            '<label class="b ghost" for="mrd-global-file">Seleção manual (.json)</label>'
          : '<label class="b gold" for="mrd-global-file">' + esc(st.disponivel ? 'Atualizar arquivo MRD (.json)' : 'Selecionar arquivo da Biblioteca MRD') + '</label>') +
        '<input id="mrd-global-file" type="file" accept=".json,application/json" data-a="mrdfile" hidden>' +
        (ui.linkedFile && ui.linkedFile.hasHandle ? '<button class="b ' + (ui.state === 'atualizacao_disponivel' ? 'gold' : 'ghost') + '" type="button" data-a="mrdsynchandle">' + esc(ui.state === 'atualizacao_disponivel' ? 'Atualizar biblioteca agora' : 'Reabrir arquivo conectado') + '</button>' : '') +
        (st.disponivel ? '<button class="b ghost" type="button" data-a="mrdverify">Verificar integridade</button><button class="b ghost" type="button" data-a="mrdclearSel"' + (sels.length ? '' : ' disabled') + '>Limpar seleções (' + sels.length + ')</button><button class="b ghost" type="button" data-a="mrdclear">Limpar biblioteca local</button>' : '') +
      '</div>' +
      '<details style="margin-top:8px"><summary>Onde encontrar o arquivo da Biblioteca MRD?</summary>' +
        '<p class="muted" style="margin-top:6px">Na pasta da sua biblioteca MRD (<code>MathLab-Biblioteca-Referencias</code>), execute a exportação autorizada e selecione o arquivo <code>mathlab-biblioteca-export.json</code> dentro de <code>exports/aulas-visuais/</code>. Após a primeira conexão, o MathLab lembra a biblioteca localmente para uso offline.</p>' +
      '</details>' +
      (st.persistenceError ? '<div class="find bad" role="alert" style="margin-top:8px"><b>Erro de persistência:</b> ' + esc(st.persistenceError) + '</div>' : '') +
      (st.lastError && st.lastError !== st.persistenceError && ui.state !== 'arquivo_invalido' && ui.state !== 'versao_incompativel' && ui.state !== 'falha_conexao' ? '<div class="find warn" role="status" style="margin-top:8px">' + esc(st.lastError) + '</div>' : '') +
      (st.disponivel
        ? '<div class="ae-heading" style="margin-top:8px"><span class="pill ok">Biblioteca carregada</span><span class="pill">Versão: ' + esc(st.version || 'não informada') + '</span><span class="pill">Sincronizado em: ' + esc(st.geradoEm || st.importedAt || 'não informado') + '</span><span class="pill">' + st.worksCount + ' obra(s) · ' + st.sectionsCount + ' seção(ões) ativas</span>' + (st.dormantSectionsCount ? '<span class="pill">' + st.dormantSectionsCount + ' seção(ões) dormentes separadas</span>' : '') + '<span class="pill">Seleções ativas: ' + sels.length + '</span><span class="pill ' + (st.isCryptographicHash ? 'ok' : 'warn') + '">' + esc(st.hashAlgorithm || 'Hash desconhecido') + '</span></div>' +
          '<p class="muted" style="margin-top:6px">Hash de integridade (' + esc(st.hashAlgorithm || 'desconhecido') + (st.isCryptographicHash ? '' : ' - sem garantia criptográfica') + '): <code>' + esc(st.hash || 'não calculado') + '</code></p>' +
          (st.gateWarning ? '<div class="find warn" role="alert" style="margin-top:6px"><b>Homologação local:</b> ' + esc(st.gateWarning) + '</div>' : '') + (st.hashWarning ? '<div class="find warn" style="margin-top:6px">' + esc(st.hashWarning) + '</div>' : '')
        : '<div class="find info" style="margin-top:8px">Nenhuma biblioteca MRD importada no momento. A aplicação segue totalmente funcional sem a importação.</div>') +
      '</section>';

    if (!st.disponivel) return h;

    if (volumesInfo) {
      h += '<section class="card"><h3>Quatro volumes do 6º ano (filtro do acervo importado)</h3>' +
        '<p class="muted">' + esc(volumesInfo.notaEpistemologica) + '</p>' +
        '<div class="btns"><button class="b ghost sm' + (!S.mrdVol ? ' on' : '') + '" type="button" data-a="mrdvolfilter" data-v="">Todos os volumes</button>' +
        [1, 2, 3, 4].map((n) => {
          const vLabel = 'Volume ' + n;
          const achado = volumesInfo.encontrados.find((x) => x.volume === n);
          return '<button class="b ghost sm' + (S.mrdVol === vLabel ? ' on' : '') + '" type="button" data-a="mrdvolfilter" data-v="' + vLabel + '">' + vLabel + (achado ? ' (' + achado.obras.length + ')' : ' (ausente)') + '</button>';
        }).join('') + '</div>' +
        '<div class="btns" style="margin-top:6px"><span class="muted">Usar no planejamento:</span>' + [1, 2, 3, 4].map((n) => '<button class="b sm" type="button" data-a="mrdselvolume" data-v="Volume ' + n + '">Selecionar Volume ' + n + '</button>').join('') + '</div>' +
        '<p class="muted">Seleciona só as seções do volume oficial da SEDUC (6º ano). Obras de outros anos e editoras não entram.</p>' +
        (volumesInfo.ausentes.length
          ? '<div class="find warn" style="margin-top:8px"><b>Lacunas nos quatro volumes do 6º ano:</b> ' + volumesInfo.ausentes.map((a) => esc(a.rotulo) + ' (' + esc(a.motivo) + ')').join(' · ') + '. Corrija ou inclua esses metadados na MRD privada e reexporte.</div>'
          : '<div class="find ok" style="margin-top:8px">Os quatro volumes do 6º ano possuem correspondências detectadas no acervo importado (ordem sujeita à confirmação do professor).</div>') +
        '</section>';
    }

    h += '<section class="card"><h3>Adicionou obras na biblioteca? Gere um novo JSON</h3>' +
      '<p class="muted">O MathLab não lê o Drive nem o repositório da MRD. Ele lê o arquivo de exportação. Depois de catalogar obras novas na MRD, gere o arquivo de novo e atualize aqui.</p>' +
      '<ol><li>Na pasta <code>MathLab-Biblioteca-Referencias</code>, rode o comando abaixo (o portão do Drive precisa estar válido).</li>' +
      '<li>Volte aqui e clique em <b>Atualizar biblioteca agora</b> (arquivo conectado) ou escolha o arquivo de novo.</li>' +
      '<li>Confira as suas seleções: seções renomeadas na MRD saem da seleção.</li></ol>' +
      '<div class="btns"><code>npm run export:aulas-visuais</code><button class="b gold" type="button" data-a="mrdcomando">Copiar comando</button></div>' +
      '<p class="muted">Um site não consegue rodar o comando por você (ele precisa do seu computador, do Drive e da MRD privada). Por isso o botão copia o comando e orienta o passo seguinte.</p>' +
      '</section>';
    h += '<section class="card"><h3>Consultar obras e selecionar referências</h3>' +
      '<div class="row"><div><label for="mrd-search">Buscar obra, editora ou seção</label><input id="mrd-search" type="search" value="' + esc(S.mrdQuery || '') + '" data-a="mrdsearch" placeholder="Ex.: frações, 6º ano, Moderna"></div></div>' +
      (works.length ? works.map((o) => {
        const workSel = selSet.has(o.id + '::');
        const secs = Array.isArray(o.secoes) ? o.secoes : [];
        const vc = o._volumeClassificacao || { volume: null, estadoRotulo: 'Sem classificação', confirmadoProfessor: false, conflitoMetadados: false, motivo: '' };
        return '<div class="list-item" style="display:block;padding:12px;margin:8px 0">' +
          '<div class="btns" style="justify-content:space-between;align-items:center">' +
            '<div><b>' + esc(o.titulo) + '</b> <span class="pill">' + esc(o.id) + '</span> <span class="pill ' + (vc.confirmadoProfessor ? 'ok' : vc.conflitoMetadados || vc.ordemInferida ? 'warn' : '') + '">' + esc((vc.volume || 'Sem volume') + ' · ' + vc.estadoRotulo) + '</span></div>' +
            '<div class="btns" style="margin:0"><select aria-label="Confirmar volume de ' + esc(o.titulo) + '" data-a="mrdconfirmvol" data-id="' + esc(o.id) + '"><option value="">Classificação automática</option>' +
              [1, 2, 3, 4].map((n) => '<option value="Volume ' + n + '"' + (vc.confirmadoProfessor && vc.volumeNumero === n ? ' selected' : '') + '>Confirmar Volume ' + n + '</option>').join('') +
              '<option value="Obra anual sem volume"' + (vc.anualSemVolume ? ' selected' : '') + '>Obra anual sem volume</option>' +
            '</select><button class="b ghost sm" type="button" data-a="mrdselwork" data-id="' + esc(o.id) + '">' + (workSel ? 'Remover obra selecionada' : 'Selecionar obra') + '</button></div>' +
          '</div>' +
          '<p class="muted" style="margin:4px 0">Editora: ' + esc(o.editora || 'Não informado') + ' · Ano escolar: ' + esc(o.anoEscolar || 'Não informado') + ' · Tipo: ' + esc(o.tipoMaterial || 'Não informado') + ' · Nível de análise: ' + esc(o.nivelAnalise || 'Não informado') + '</p>' +
          (vc.conflitoMetadados || vc.ordemInferida ? '<p class="muted" style="margin:4px 0"><i>' + esc(vc.motivo) + '</i></p>' : '') +
          (o.referencia ? '<p class="muted" style="margin:4px 0">Referência: ' + esc(o.referencia) + '</p>' : '<p class="muted" style="margin:4px 0">Referência bibliográfica: Não informada no export.</p>') +
          (Array.isArray(o.limites) && o.limites.length ? '<p class="muted" style="margin:4px 0">Limites declarados: ' + esc(o.limites.join(' · ')) + '</p>' : '') +
          (secs.length
            ? '<details' + (secs.some((s) => selSet.has(o.id + '::' + s.titulo)) ? ' open' : '') + '><summary>Seções reais (' + secs.length + ')</summary><div style="margin-top:6px">' +
                secs.map((s) => {
                  const isOn = selSet.has(o.id + '::' + s.titulo);
                  const pag = s.paginaInicio != null ? ('p. ' + s.paginaInicio + (s.paginaFim != null && s.paginaFim !== s.paginaInicio ? ' a ' + s.paginaFim : '')) : 'Páginas não informadas';
                  const hab = Array.isArray(s.habilidadesBncc) && s.habilidadesBncc.length ? s.habilidadesBncc.join(', ') : 'Sem habilidade BNCC declarada';
                  const bim = s.bimestre != null ? (s.bimestre + 'º bimestre') : 'Bimestre não informado';
                  return '<label class="mod-item" style="display:block;margin:4px 0"><input type="checkbox" data-a="mrdtogglesec" data-id="' + esc(o.id) + '" data-sec="' + esc(s.titulo) + '"' + (isOn ? ' checked' : '') + '> <b>' + esc(s.titulo) + '</b> <span class="muted">(' + esc(pag) + ' · ' + esc(bim) + ' · ' + esc(hab) + ')</span></label>';
                }).join('') +
              '</div></details>'
            : '<p class="muted">Sem seções estruturais declaradas nesta obra.</p>') +
        '</div>';
      }).join('') : '<p class="muted">Nenhuma obra corresponde ao filtro informado.</p>') +
      '</section>';
    return h;
  }

  function isoPosterCaminhoValido(fv) {
    if (!fv || typeof fv !== 'object' || typeof fv.caminho !== 'string') return false;
    const p = fv.caminho.trim();
    if (!p || p.includes('..') || /^https?:|^data:|^javascript:/i.test(p)) return false;
    return /\.(svg|png|jpe?g|webp)$/i.test(p);
  }

  function isoMaterialAlvo() {
    const I = window.MathLabIsoLab;
    const st = S.isolab;
    const c = I && st.selectedId ? I.cena(st.selectedId) : null;
    if (!c) return null;
    const base = S.draft ? C.clone(S.draft) : C.normalize({
      title: c.titulo,
      discipline: c.area || 'Matemática',
      level: 'Ensino Fundamental / Médio',
      topic: c.assunto || c.titulo,
      duration: '1 aula',
      objectives: [c.conceitoChave],
      blocks: [{ type: 'conceito', title: c.titulo, content: c.conceitoChave }]
    });
    const vinculos = I.vinculosAprovados(c.id).map((v) => ({ curriculumKey: v.curriculumKey }));
    const statusMediacao = (st.aprovadoMediacao && String(st.perguntaDisparadora || '').trim()) ? 'aprovado' : 'rascunho';
    base.ecossistema = Object.assign({}, base.ecossistema || {}, {
      isolab: {
        cenaId: c.id,
        passo: st.passo,
        conceitoChave: c.conceitoChave,
        erroComum: st.erroComum || '',
        perguntaDisparadora: st.perguntaDisparadora || '',
        suporteDUA: st.suporteDUA || '',
        statusMediacao,
        vinculos
      }
    });
    return C.normalize(base);
  }

  function vIsoLab() {
    const I = window.MathLabIsoLab;
    if (!I || typeof I.cenas !== 'function') return '<section class="card" role="alert"><h2>IsoLab indisponível</h2><p>O catálogo congelado do IsoLab não foi carregado.</p></section>';
    const todas = I.cenas();
    const aprovTotal = I.vinculosAprovados();
    const st = S.isolab;
    const matCount = todas.filter((x) => x.area === 'Matemática').length;
    const fisCount = todas.filter((x) => x.area === 'Física').length;
    const assuntos = Array.from(new Set(todas.filter((x) => !st.area || x.area === st.area).map((x) => x.assunto).filter(Boolean))).sort();
    const q = String(st.busca || '').trim().toLowerCase();
    const filtradas = todas.filter((c) => {
      if (st.area && c.area !== st.area) return false;
      if (st.assunto && c.assunto !== st.assunto) return false;
      if (st.escopo === 'aprovado' && c.escopoCurricular !== 'piloto-aprovado') return false;
      if (st.escopo === 'sem_vinculo' && c.escopoCurricular === 'piloto-aprovado') return false;
      if (q) {
        const hay = [c.id, c.titulo, c.assunto, c.conceitoChave, c.formulaPrincipal].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const cSel = st.selectedId ? I.cena(st.selectedId) : null;
    const passo = cSel ? Math.max(1, Math.min(cSel.totalPassos || 1, Number(st.passo) || 1)) : 1;
    const link = cSel ? I.deepLink(cSel.id, passo) : null;
    const vincs = cSel ? I.vinculosAprovados(cSel.id) : [];
    const posterKey = cSel ? (cSel.id + ':' + passo) : '';
    const posterAtivo = Boolean(cSel && st.posterLoadedFor === posterKey);

    let h = '<section class="card"><h2>MathLab IsoLab (catálogo congelado)</h2>' +
      '<p class="muted">Explore as cenas interativas de Matemática e Física sem importação manual. Cenas de Física permanecem integralmente navegáveis e fora do escopo curricular automático de Matemática.</p>' +
      '<div class="ae-heading" id="iso-stats"><span class="pill ok">Versão ' + esc(I.catalogoVersao || '0.12.1') + '</span><span class="pill">' + todas.length + ' cenas (' + matCount + ' Matemática · ' + fisCount + ' Física)</span><span class="pill">' + aprovTotal.length + ' vínculo(s) curricular(es) aprovado(s)</span></div>' +
      '<div class="row" style="margin-top:10px">' +
        '<div><label for="iso-area">Área</label><select id="iso-area" data-iso-filter="area"><option value="">Todas as áreas</option><option value="Matemática"' + (st.area === 'Matemática' ? ' selected' : '') + '>Matemática (' + matCount + ')</option><option value="Física"' + (st.area === 'Física' ? ' selected' : '') + '>Física (' + fisCount + ')</option></select></div>' +
        '<div><label for="iso-assunto">Tema ou assunto</label><select id="iso-assunto" data-iso-filter="assunto"><option value="">Todos os temas</option>' + assuntos.map((a) => '<option value="' + esc(a) + '"' + (st.assunto === a ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select></div>' +
        '<div><label for="iso-escopo">Vínculo curricular</label><select id="iso-escopo" data-iso-filter="escopo"><option value="">Todos os escopos</option><option value="aprovado"' + (st.escopo === 'aprovado' ? ' selected' : '') + '>Com vínculo aprovado</option><option value="sem_vinculo"' + (st.escopo === 'sem_vinculo' ? ' selected' : '') + '>Sem vínculo ou fora de escopo</option></select></div>' +
        '<div><label for="iso-busca">Buscar cena, conceito ou fórmula</label><input id="iso-busca" type="search" data-iso-filter="busca" value="' + esc(st.busca || '') + '" placeholder="Ex.: frações, seno, pêndulo"></div>' +
      '</div>' +
      '<p class="muted" id="iso-count">Exibindo ' + filtradas.length + ' de ' + todas.length + ' cena(s).</p>' +
      '<div id="iso-list" style="max-height:260px;overflow:auto;border:1px solid var(--bd,#dce2ec);border-radius:10px;padding:6px">' +
      (filtradas.length ? filtradas.map((c) => {
        const active = cSel && cSel.id === c.id;
        const badge = c.escopoCurricular === 'piloto-aprovado' ? '<span class="pill ok">Vínculo aprovado</span>' : c.escopoCurricular === 'fora_de_escopo' ? '<span class="pill">Física · fora de escopo</span>' : '<span class="pill warn">Sem vínculo aprovado</span>';
        return '<div class="list-item" style="justify-content:space-between;align-items:center;padding:8px;margin:4px 0' + (active ? ';outline:2px solid #0D2B5B' : '') + '">' +
          '<div><b>' + esc(c.titulo) + '</b> <span class="muted">(' + esc(c.area) + ' · ' + esc(c.assunto || c.grupo || 'Geral') + ' · ' + c.totalPassos + ' passos)</span> ' + badge + '</div>' +
          '<button class="b ' + (active ? 'gold' : 'ghost') + ' sm" type="button" data-a="isosel" data-id="' + esc(c.id) + '">' + (active ? 'Selecionada' : 'Abrir ficha') + '</button>' +
        '</div>';
      }).join('') : '<p class="muted">Nenhuma cena corresponde aos filtros informados.</p>') +
      '</div></section>';

    if (!cSel) return h;

    const matPreview = isoMaterialAlvo();
    const saidasObj = matPreview ? I.saidas(matPreview) : null;
    const statusMed = (st.aprovadoMediacao && String(st.perguntaDisparadora || '').trim()) ? 'aprovado' : 'rascunho';

    h += '<section class="card" id="iso-detail"><h3>Ficha pedagógica: ' + esc(cSel.titulo) + ' <span class="pill">' + esc(cSel.id) + '</span></h3>' +
      '<p><b>Conceito-chave:</b> ' + esc(cSel.conceitoChave) + '</p>' +
      '<p><b>Fórmula principal:</b> <code>' + esc(cSel.formulaPrincipal) + '</code></p>' +
      '<div class="row">' +
        '<div><label for="iso-passo">Passo selecionado (1 a ' + cSel.totalPassos + ')</label><input id="iso-passo" type="number" min="1" max="' + cSel.totalPassos + '" value="' + passo + '" data-iso-field="passo"></div>' +
        '<div class="btns" style="align-items:flex-end"><button class="b ghost sm" type="button" data-a="isopasso" data-d="-1"' + (passo <= 1 ? ' disabled' : '') + '>Passo anterior</button><button class="b ghost sm" type="button" data-a="isopasso" data-d="1"' + (passo >= cSel.totalPassos ? ' disabled' : '') + '>Próximo passo</button></div>' +
      '</div>' +
      '<p class="muted">Deep-link determinístico: <code id="iso-deeplink">' + esc(link) + '</code></p>' +
      (vincs.length
        ? '<div class="find ok"><b>Vínculos curriculares aprovados (' + vincs.length + '):</b> ' + vincs.map((v) => esc(v.ano + 'º ano · ' + v.objetivoId + ' (' + (v.bnccCodigos || []).join(', ') + ')')).join(' · ') + '</div>'
        : '<div class="find info">Sem vínculo curricular aprovado na base de Matemática (' + esc(cSel.escopoCurricular) + '). A presença no catálogo não gera aprovação automática.</div>') +
      '<div style="margin:10px 0"><button class="b ghost sm" type="button" data-a="isoloadposter">Carregar poster / fallback sob demanda</button>' +
      (posterAtivo
        ? '<div id="iso-poster-box" style="margin-top:8px;padding:12px;border:1px dashed #0D2B5B;border-radius:10px">' +
            (isoPosterCaminhoValido(cSel.fallbackVisual)
              ? '<p><b>Fallback visual validado:</b> <code>' + esc(cSel.fallbackVisual.caminho) + '</code> (' + esc(cSel.fallbackVisual.tipo) + ', passo ' + esc(cSel.fallbackVisual.passo || passo) + ')</p>'
              : '<p><b>Esquema sob demanda (sem imagem estática declarada):</b> ' + esc(cSel.formulaPrincipal) + ' · ' + esc(cSel.conceitoChave) + '</p>') +
          '</div>'
        : '<p class="muted">Nenhum poster pré-carregado no bundle inicial (carregamento sob demanda).</p>') +
      '</div>' +
      '<hr style="margin:12px 0"><h4>Revisão editorial explícita</h4>' +
      '<div class="ae-heading" style="margin-bottom:8px">' +
        '<span class="pill ' + (statusMed === 'aprovado' ? 'ok' : 'warn') + '" id="iso-status-mediacao">Mediação: ' + esc(statusMed) + '</span>' +
        '<span class="pill ' + (st.aprovadoPlano ? 'ok' : 'warn') + '" id="iso-status-plano">Plano SEDUC-SP: ' + (st.aprovadoPlano ? 'conferido' : 'rascunho') + '</span>' +
        '<span class="pill ' + (st.aprovadoRoteiro ? 'ok' : 'warn') + '" id="iso-status-roteiro">Roteiro de vídeo: ' + (st.aprovadoRoteiro ? 'conferido' : 'rascunho') + '</span>' +
      '</div>' +
      '<label for="iso-pergunta">Pergunta disparadora</label><input id="iso-pergunta" data-iso-field="perguntaDisparadora" value="' + esc(st.perguntaDisparadora || '') + '" placeholder="Pergunta para engajar a turma antes da formalização">' +
      '<label for="iso-erro">Erro comum a enfrentar</label><input id="iso-erro" data-iso-field="erroComum" value="' + esc(st.erroComum || '') + '" placeholder="Equívoco frequente observado nos estudantes">' +
      '<label for="iso-dua">Suporte DUA</label><input id="iso-dua" data-iso-field="suporteDUA" value="' + esc(st.suporteDUA || '') + '" placeholder="Múltiplas vias de representação e expressão">' +
      '<div class="btns" style="margin-top:8px">' +
        '<label><input type="checkbox" id="iso-chk-mediacao" data-iso-check="aprovadoMediacao"' + (st.aprovadoMediacao ? ' checked' : '') + '> Aprovar mediação docente</label>' +
        '<label><input type="checkbox" id="iso-chk-plano" data-iso-check="aprovadoPlano"' + (st.aprovadoPlano ? ' checked' : '') + '> Conferir Plano SEDUC-SP</label>' +
        '<label><input type="checkbox" id="iso-chk-roteiro" data-iso-check="aprovadoRoteiro"' + (st.aprovadoRoteiro ? ' checked' : '') + '> Conferir Roteiro de Vídeo</label>' +
      '</div>' +
      '<div class="btns" style="margin-top:8px">' +
        '<button class="b gold" type="button" data-a="isoaplicar">Aplicar cena no material (contrato 2.4)</button>' +
        '<button class="b ghost sm" type="button" data-a="isosaida" data-t="slide">Slide HTML</button>' +
        '<button class="b ghost sm" type="button" data-a="isosaida" data-t="apostila">Apostila A4 + QR</button>' +
        '<button class="b ghost sm" type="button" data-a="isosaida" data-t="plano">Plano SEDUC-SP</button>' +
        '<button class="b ghost sm" type="button" data-a="isosaida" data-t="video">Roteiro JSON vídeo</button>' +
        '<button class="b ghost sm" type="button" data-a="isosaida" data-t="card">Card offline</button>' +
      '</div>' +
      (saidasObj && st.saidaTipo
        ? '<details open style="margin-top:10px"><summary>Saída gerada (' + esc(st.saidaTipo) + ')</summary><pre class="code" id="iso-saida-preview">' +
            esc((function () {
              if (st.saidaTipo === 'slide' || st.saidaTipo === 'apostila') {
                var raw = st.saidaTipo === 'slide' ? saidasObj.slideHtml : saidasObj.apostilaHtml;
                var bodyIdx = raw.indexOf('<body');
                return (bodyIdx >= 0 ? raw.slice(bodyIdx) : raw).slice(0, 2400);
              }
              if (st.saidaTipo === 'plano') return saidasObj.planoSeducMarkdown;
              if (st.saidaTipo === 'video') return JSON.stringify(saidasObj.roteiroVideo, null, 2);
              return saidasObj.cardOfflineHtml;
            })()) +
          '</pre></details>'
        : '') +
      '</section>';
    return h;
  }

  function vMotion() {
    const m = S.motion, svc = mrdSvc(), st = svc ? svc.getStatus() : { disponivel: false, worksCount: 0 };
    const cat = svc ? svc.getCatalog() : null;
    const works = cat && Array.isArray(cat.obras) ? cat.obras : [];
    const selected = motionSelectedMrd();
    const sections = selected && Array.isArray(selected.obra.secoes) ? selected.obra.secoes : [];
    const opt = (value, label, current) => '<option value="' + esc(value) + '"' + (value === current ? ' selected' : '') + '>' + esc(label) + '</option>';
    const project = m.project;
    const preview = project ? '<div class="card motion-preview-card"><h3>Prévia da animação</h3><canvas id="motion-preview" width="1920" height="1080" role="img" aria-label="Prévia temporal da animação Motion Lab"></canvas><p id="motion-equivalent" class="muted" aria-live="polite"></p><div class="btns"><button class="b sm" data-a="motionPlay">▶ Reproduzir</button><button class="b ghost sm" data-a="motionPause">Pausar</button><label class="field-label" for="motion-seek">Instante</label><input id="motion-seek" type="range" min="0" max="' + esc(project.film.duration) + '" step="0.1" value="0" data-a="motionSeek"></div><p class="muted">A prévia usa o motor temporal e o renderer Canvas 2D do Motion Lab 0.1.0, distribuídos localmente nesta versão do MathLab.</p><div class="btns"><button class="b gold" data-a="motionSaveSlides">Salvar animação e abrir Slides</button><button class="b ghost" data-a="motionSaveEditor">Salvar material e abrir Editor</button></div></div>' : '';
    return '<section class="card"><h2>MathLab Motion Lab</h2><p class="muted">Crie uma animação a partir da disciplina, etapa e objetivo. O MathLab prepara um pedido técnico para ChatGPT, Gemini ou Claude. Depois você importa o JSON, valida o contrato e pré-visualiza a animação no motor temporal integrado.</p><div class="row"><div><label for="ml-title">Título do projeto</label><input id="ml-title" data-motion="title" value="' + esc(m.title) + '" placeholder="Ex.: Função quadrática"></div><div><label for="ml-discipline">Disciplina</label><input id="ml-discipline" data-motion="discipline" value="' + esc(m.discipline) + '" placeholder="Matemática"></div><div><label for="ml-level">Etapa</label><input id="ml-level" data-motion="level" value="' + esc(m.level) + '" placeholder="9º ano EF ou 1ª série EM"></div><div><label for="ml-topic">Tema</label><input id="ml-topic" data-motion="topic" value="' + esc(m.topic) + '" placeholder="Parábola e pontos notáveis"></div></div><label for="ml-objective">Objetivo de aprendizagem</label><textarea id="ml-objective" rows="2" data-motion="objective" placeholder="O que o estudante deverá compreender?">' + esc(m.objective) + '</textarea><div class="row"><div><label for="ml-duration">Duração em segundos</label><input id="ml-duration" type="number" min="1" max="600" data-motion="duration" value="' + esc(m.duration) + '"></div><div><label for="ml-fps">Quadros por segundo</label><input id="ml-fps" type="number" min="1" max="120" data-motion="fps" value="' + esc(m.fps) + '"></div><div><label for="ml-width">Largura lógica</label><input id="ml-width" type="number" min="320" max="7680" data-motion="width" value="' + esc(m.width) + '"></div><div><label for="ml-height">Altura lógica</label><input id="ml-height" type="number" min="240" max="4320" data-motion="height" value="' + esc(m.height) + '"></div></div></section>' +
      '<section class="card"><h3>Referências da Biblioteca MRD (serviço global)</h3><p class="muted">O Motion Lab consome a biblioteca importada na aba central <b>Biblioteca MRD</b> (grupo Organizar), sem importação independente.</p><div class="btns"><button class="b ghost sm" type="button" data-a="tab" data-t="mrd">Abrir Biblioteca MRD</button><span class="pill">' + (works.length ? works.length + ' obra(s) · versão ' + esc(st.version || 'não informada') : 'Nenhuma biblioteca importada') + '</span></div>' + (works.length ? '<div class="row"><div><label for="ml-mrd-work">Obra de referência</label><select id="ml-mrd-work" data-motion="mrdWork">' + opt('', 'Selecione uma obra', m.mrdWork) + works.map((x) => opt(x.id, x.titulo + ' · ' + x.id, m.mrdWork)).join('') + '</select></div><div><label for="ml-mrd-section">Seção ou jornada</label><select id="ml-mrd-section" data-motion="mrdSection">' + opt('', 'Todas as seções', m.mrdSection) + sections.map((x) => opt(x.titulo, x.titulo, m.mrdSection)).join('') + '</select></div></div><p class="muted">' + (selected ? esc(selected.obra.referencia || selected.obra.titulo) + ' · ' + sections.length + ' seção(ões) disponível(eis)' : 'Selecione uma obra aqui ou na Biblioteca MRD.') + '</p>' : '') + '</section>' +
      '<section class="card"><h3>Gerar projeto</h3><div class="btns"><button class="b gold" data-a="motionPrompt">Preparar pedido para a IA</button><button class="b ghost" data-a="motionCopyPrompt"' + (!m.prompt ? ' disabled' : '') + '>Copiar pedido</button></div><label for="ml-prompt">Pedido técnico</label><textarea id="ml-prompt" rows="9" readonly>' + esc(m.prompt) + '</textarea><p class="muted">A geração é externa. Cole o pedido na IA escolhida e retorne com o JSON completo do contrato Motion Lab 0.1.0.</p></section>' +
      '<section class="card"><h3>Importar projeto Motion Lab</h3><label for="ml-json">Projeto JSON</label><textarea id="ml-json" rows="12" data-motion="json" spellcheck="false" placeholder="Cole aqui o JSON completo do Motion Lab 0.1.0">' + esc(m.json) + '</textarea><div class="btns"><button class="b" data-a="motionValidate">Validar e pré-visualizar</button></div><div id="motion-validation" role="status" aria-live="polite">' + (project ? '<span class="pill ok">Contrato validado nesta sessão</span>' : '<span class="pill warn">Aguardando projeto</span>') + '</div></section>' + preview;
  }

  function planoMrdContexto() {
    const svc = mrdSvc();
    const st = svc ? svc.getStatus() : { disponivel: false, version: null, hash: null, hashAlgorithm: null, isCryptographicHash: false };
    const mrdReferencias = svc ? svc.getSelectedReferences() : [];
    const reg = window.MathLabCurriculumData;
    const P = window.MathLabPlanejamento;
    const anoRaw = S.form && S.form.currAno ? Number(S.form.currAno) : null;
    const bimRaw = S.form && S.form.currBim ? Number(S.form.currBim) : null;
    const anoNum = anoRaw && Number.isFinite(anoRaw) ? anoRaw : null;
    const bimNum = bimRaw && bimRaw >= 1 && bimRaw <= 4 ? bimRaw : null;
    const versaoCurricular = reg && reg.curriculum && typeof reg.curriculum.versaoCurricular === 'string' && reg.curriculum.versaoCurricular.trim()
      ? reg.curriculum.versaoCurricular.trim()
      : null;
    const objetivos = (anoNum && bimNum && reg && reg.curriculum && P)
      ? P.objetivosDoBimestre(reg.curriculum, anoNum, bimNum)
      : [];
    const habilidades = Array.from(new Set(objetivos.flatMap((o) => Array.isArray(o.bnccCodigos) ? o.bnccCodigos : [])));
    let contextoMotivo = null;
    if (!anoNum || !bimNum) contextoMotivo = 'informe ano/série e bimestre';
    else if (!versaoCurricular) contextoMotivo = 'versão curricular ausente na base local';
    else if (!objetivos.length) contextoMotivo = 'objetivos curriculares vazios para o ano e bimestre selecionados';
    const contextoCompleto = Boolean(anoNum && bimNum && versaoCurricular && objetivos.length > 0);
    const mrdCruzamento = (contextoCompleto && P && mrdReferencias.length && objetivos.length)
      ? P.cruzarObjetivosComMrd(objetivos, mrdReferencias, { ano: anoNum, bimestre: bimNum })
      : null;
    return {
      ano: anoNum,
      bimestre: bimNum,
      contextoCompleto,
      contextoMotivo,
      versaoCurricular,
      objetivos,
      habilidades,
      mrdDisponivel: Boolean(st.disponivel),
      mrdVersion: st.version || null,
      mrdHash: st.hash || null,
      mrdHashAlgorithm: st.hashAlgorithm || null,
      mrdIsCryptographic: Boolean(st.isCryptographicHash),
      mrdReferencias,
      mrdCruzamento,
      configuracoes: {
        interiorStyle: (S.form && S.form.interiorStyle) || 'editorial',
        duration: (S.form && S.form.duration) || ''
      }
    };
  }

  function vPlano() {
    const f = S.form, plans = lib.plans || [], bp = curPlan(), ctx = planoMrdContexto();
    const anosOpts = [[6, '6º ano EF'], [7, '7º ano EF'], [8, '8º ano EF'], [9, '9º ano EF'], [10, '1ª série EM'], [11, '2ª série EM'], [12, '3ª série EM']];
    let h = '<div class="card"><h2>Plano por unidades</h2><p class="muted">Para materiais grandes: primeiro o plano, que você aprova; depois uma unidade por vez, sempre dentro do que foi aprovado.</p>' +
      '<div class="ae-heading" style="margin-bottom:8px"><span class="pill ' + (ctx.mrdDisponivel ? 'ok' : 'warn') + '">' +
        (ctx.mrdDisponivel ? ('MRD global: versão ' + esc(ctx.mrdVersion || 'não informada') + ' · ' + ctx.mrdReferencias.length + ' referência(s) selecionada(s)') : 'MRD global não importada') +
      '</span><button class="b ghost sm" type="button" data-a="tab" data-t="mrd">Selecionar na Biblioteca MRD</button></div>' +
      '<div class="row">' +
        '<div><label for="pl-curr-ano">Ano ou série curricular</label><select id="pl-curr-ano" data-form="currAno"><option value="">Selecione o ano</option>' +
          anosOpts.map(([v, l]) => '<option value="' + v + '"' + (String(f.currAno || '') === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') +
        '</select></div>' +
        '<div><label for="pl-curr-bim">Bimestre</label><select id="pl-curr-bim" data-form="currBim"><option value="">Selecione o bimestre</option>' +
          [1, 2, 3, 4].map((b) => '<option value="' + b + '"' + (String(f.currBim || '') === String(b) ? ' selected' : '') + '>' + b + 'º bimestre</option>').join('') +
        '</select></div>' +
      '</div>' +
      (ctx.contextoCompleto
        ? '<div class="find ok" id="pl-ctx-status">Contexto curricular completo: ' + esc(ctx.ano) + 'º ano/série, ' + esc(ctx.bimestre) + 'º bimestre · versão ' + esc(ctx.versaoCurricular) + ' (' + ctx.objetivos.length + ' objetivo(s), ' + ctx.habilidades.length + ' habilidade(s) BNCC' +
            (ctx.mrdCruzamento ? (', ' + ctx.mrdCruzamento.porObjetivo.filter((x) => (x.melhorClassificacao === 'documental_por_codigo_declarado' || x.melhorClassificacao === 'confirmada_por_evidencia')).length + ' documental(is) por código BNCC declarado na MRD (validação pedagógica pendente)') : '') +
          ').</div>'
        : '<div class="find warn" id="pl-ctx-status">Contexto curricular incompleto: ' + esc(ctx.contextoMotivo || 'informe ano/série e bimestre') + '. O sistema não infere bimestre nem declara compatibilidade curricular definitiva sem essa seleção.</div>') +
      (ctx.mrdReferencias.length
        ? '<p class="muted">Referências incluídas no pedido: ' + ctx.mrdReferencias.map((r) => esc(r.title + (r.sectionTitle ? ' / ' + r.sectionTitle : ''))).join(' · ') + '</p>'
        : '') +
      '<div class="step"><b>1. Peça o plano ao Gem.</b> Usa a disciplina, etapa, tema e duração da aba Criar.<div class="row"><div><label for="pl-disc">Disciplina</label><input id="pl-disc" data-form="discipline" value="' + esc(f.discipline || '') + '"></div><div><label for="pl-lvl">Etapa</label><input id="pl-lvl" data-form="level" value="' + esc(f.level || '') + '"></div></div>' +
      '<div class="row"><div><label for="pl-top">Tema</label><input id="pl-top" data-form="topic" value="' + esc(f.topic || '') + '"></div><div><label for="pl-dur">Duração</label><input id="pl-dur" data-form="duration" value="' + esc(f.duration || '') + '"></div></div>' +
      '<div class="btns"><button class="b gold" data-a="copyplanreq">Copiar pedido de plano</button></div></div>' +
      '<div class="step"><b>2. Cole o plano que ele devolveu.</b><textarea data-form="planoResp" id="pl-resp" rows="5" placeholder="Cole o JSON mathlab.blueprint/1…">' + esc(f.planoResp || '') + '</textarea><div class="btns"><button class="b" data-a="importplan">Importar plano</button></div></div>';
    if (plans.length) h += '<label for="pl-sel">Plano em andamento</label><select id="pl-sel" data-form-plan="1">' + plans.map((x) => '<option value="' + esc(x.id) + '"' + (bp && bp.id === x.id ? ' selected' : '') + '>' + esc(x.title || x.topic || 'Plano') + '</option>').join('') + '</select>';
    h += '</div>';
    if (!bp) return h;
    const e = C.estadoBlueprint(bp, ctx), prox = C.proximaUnidade(bp);
    h += '<div class="card" id="card-plano"><h3>' + esc(bp.title) + '</h3><p><span class="pill ' + (e.aprovado ? 'ok' : e.adulterado ? 'bad' : 'warn') + '" id="plano-estado">' + esc(e.texto) + '</span></p>' +
      (bp.snapshotAprovado && bp.snapshotAprovado.mrdReferencias && bp.snapshotAprovado.mrdReferencias.length
        ? '<p class="muted">Proveniência MRD congelada na aprovação (' + esc(bp.snapshotAprovado.snapshotHash || bp.snapshotAprovado.blueprintHash || '') + '): ' + bp.snapshotAprovado.mrdReferencias.map((r) => esc(r.title + (r.sectionTitle ? ' / ' + r.sectionTitle : ''))).join(' · ') + '</p>'
        : '') +
      '<ol class="units">' + bp.units.map((u, i) => {
        const feito = bp.progress && bp.progress[u.id];
        return '<li><b>' + esc(u.id) + '</b> ' + (feito ? '<span class="pill ok">gerada</span>' : prox && prox.id === u.id ? '<span class="pill warn">próxima</span>' : '<span class="pill">pendente</span>') +
          '<label for="pu-t-' + i + '">Título</label><input id="pu-t-' + i + '" data-pu="' + i + '.title" value="' + esc(u.title) + '">' +
          '<label for="pu-g-' + i + '">Objetivo</label><input id="pu-g-' + i + '" data-pu="' + i + '.goal" value="' + esc(u.goal) + '">' +
          (u.mustCover.length ? '<p class="muted">Cobrir: ' + esc(u.mustCover.join('; ')) + '</p>' : '') + '</li>';
      }).join('') + '</ol>' +
      '<p class="muted">Se você mudar título, objetivo ou seleção MRD após aprovar, a aprovação fica desatualizada e é preciso aprovar de novo.</p>' +
      '<div class="row"><div><label for="pl-quem">Quem aprova (pessoa)</label><input id="pl-quem" data-form="planoQuem" value="' + esc(f.planoQuem || '') + '" placeholder="Nome do professor"></div><div class="btns"><button class="b" data-a="approveplan">Aprovar plano</button><button class="b ghost" type="button" data-a="dlplanrast">Exportar rastreabilidade (JSON)</button></div></div></div>';
    if (e.aprovado) {
      h += '<div class="card"><h3>Gerar por unidade</h3>' + (prox
        ? '<p>Próxima: <b>' + esc(prox.id) + '</b> ' + esc(prox.title) + '</p>' + estadoAcumHtml(bp, prox) + '<div class="btns"><button class="b gold" data-a="copyunitreq">Copiar pedido da unidade</button></div>' +
          '<label for="pl-ures">Cole a resposta do Gem (formato ' + C.UNIT_SCHEMA + ')</label><textarea id="pl-ures" data-form="unidadeResp" rows="5">' + esc(f.unidadeResp || '') + '</textarea><div class="btns"><button class="b" data-a="applyunit">Aplicar unidade</button></div>'
        : '<p>Todas as unidades foram geradas.</p>') +
        (bp.material && bp.material.blocks.length ? '<div class="btns"><button class="b" data-a="openplanmat">Abrir o material montado no editor</button></div><p class="muted">' + bp.material.blocks.length + ' blocos até agora.</p>' : '') + '</div>';
    }
    return h;
  }

  /* ---------- Planejamento do bimestre (mathlab.plano-bimestre/1) ---------- */
  function bimLoad() {
    if (S.bim) return S.bim;
    let d = null; try { d = JSON.parse(localStorage.getItem('mathlab.bim') || 'null'); } catch (e) { d = null; }
    S.bim = Object.assign({ ano: '6', bimestre: '1', maxAulas: '', min: '50', fontes: [], fn: '', ft: 'livro_bimestre', fs: '', resp: '', res: null, aprovPor: '', motivoRev: '', editorial: null, fila: null, validacoesDocentes: [] }, d || {}, { res: null });
    return S.bim;
  }
  function bimPersist() {
    try {
      const b = S.bim;
      localStorage.setItem('mathlab.bim', JSON.stringify({
        ano: b.ano, bimestre: b.bimestre, maxAulas: b.maxAulas, min: b.min,
        fontes: b.fontes, resp: b.resp, aprovPor: b.aprovPor || '', motivoRev: b.motivoRev || '',
        editorial: b.editorial || null, fila: b.fila || null, validacoesDocentes: Array.isArray(b.validacoesDocentes) ? b.validacoesDocentes : []
      }));
    } catch (e) { /* ignora */ }
  }
  function bimContexto() {
    const b = bimLoad(), reg = window.MathLabCurriculumData, P = window.MathLabPlanejamento;
    const curr = reg && reg.curriculum;
    const objetivos = curr && P ? P.objetivosDoBimestre(curr, b.ano, b.bimestre) : [];
    const fontes = P ? P.normalizarFontes(b.fontes) : [];
    const svc = mrdSvc();
    const st = svc ? svc.getStatus() : { disponivel: false, version: null, hash: null, hashAlgorithm: null, isCryptographicHash: false };
    const mrdReferencias = svc ? svc.getSelectedReferences() : [];
    const cruzamentoMrd = P ? P.cruzarObjetivosComMrd(objetivos, mrdReferencias, { ano: Number(b.ano), bimestre: Number(b.bimestre), validacoesDocentes: b.validacoesDocentes || [] }) : null;
    /* Fiscal atuante: obra selecionada inteira vira suas seções para ele
       procurar dentro dela, e o livro da SEDUC do ano e do volume do
       bimestre é achado no acervo importado e entra junto, com a
       procedência declarada no cartão. Ambiguidade não escolhe em silêncio. */
    let fiscalReferencias = [];
    let fiscalSeduc = null;
    let cruzamentoFiscal = null;
    try {
      if (svc && svc.getWorkReferences) {
        const vistas = new Set();
        const empurrar = (r) => {
          const chave = (r.workId || '') + '::' + (r.sectionTitle || '');
          if (!vistas.has(chave)) { vistas.add(chave); fiscalReferencias.push(r); }
        };
        for (const r of mrdReferencias) {
          if (!r.sectionTitle && r.workId) svc.getWorkReferences(r.workId).forEach(empurrar);
          else empurrar(r);
        }
        if (svc.buscarLivroSeduc) {
          fiscalSeduc = svc.buscarLivroSeduc(Number(b.ano), Number(b.bimestre));
          if (fiscalSeduc.status === 'encontrado') fiscalSeduc.referencias.forEach(empurrar);
        }
        if (P && fiscalReferencias.length) {
          cruzamentoFiscal = P.cruzarObjetivosComMrd(objetivos, fiscalReferencias, { ano: Number(b.ano), bimestre: Number(b.bimestre), validacoesDocentes: b.validacoesDocentes || [] });
        }
      }
    } catch (_) { fiscalReferencias = []; fiscalSeduc = null; cruzamentoFiscal = null; }
    const versaoCurricular = curr && curr.versaoCurricular;
    const contextoAtual = {
      ano: Number(b.ano),
      bimestre: Number(b.bimestre),
      versaoCurricular,
      objetivos,
      mrdVersion: st.version || null,
      mrdHash: st.hash || null,
      mrdHashAlgorithm: st.hashAlgorithm || null,
      mrdIsCryptographic: Boolean(st.isCryptographicHash),
      mrdReferencias,
      validacoesDocentes: b.validacoesDocentes || [],
      fontes,
      minutosPorAula: Number(b.min) || 50,
      maxAulas: b.maxAulas
    };
    let foraDoBimestre = [];
    try {
      const svcV = mrdSvc();
      if (P && cruzamentoMrd && svcV && svcV.getVolumeReferences && Number(b.ano) === 6) {
        /* Documental (ou alias legado) não suprime a busca em outros volumes.
           Validação docente suprime só a referência exata validada
           (objetivo+obra+volume+seção), nunca o objetivo inteiro. */
        const refsValidadas = P.referenciasComValidacaoDocente ? P.referenciasComValidacaoDocente(cruzamentoMrd) : [];
        foraDoBimestre = P.localizarEmOutroVolume(objetivos, svcV.getVolumeReferences(), Number(b.bimestre), refsValidadas);
      }
    } catch (_) { foraDoBimestre = []; }
    return { b, P, curr, objetivos, fontes, mrdReferencias, cruzamentoMrd, fiscalReferencias, cruzamentoFiscal, fiscalSeduc, foraDoBimestre, versaoCurricular, mrdStatus: st, contextoAtual };
  }
  function validacaoDocenteHtml(c, b) {
    if (!c.obra || c.classificacao === 'ausencia_de_referencia' || c.classificacao === 'inconclusivo') return '';
    const idRef = c.identidadeReferencia || null;
    if (!idRef) return '<div style="margin-top:6px"><span class="pill warn">Validação pedagógica pendente</span><br><small class="muted">Identificação da referência incompleta (obra, volume ou seção ausente): não é possível registrar validação inequívoca desta referência.</small></div>';
    const chave = [idRef.codigoObjetivo, idRef.obra, idRef.volume, idRef.secao].map(encodeURIComponent).join('|');
    if (c.validacaoDocenteRegistrada && c.validacaoDocente) {
      return '<div class="find ok" style="margin-top:6px" role="status"><b>Validação docente registrada</b> por ' + esc(c.validacaoDocente.validadoPor) +
        (c.validacaoDocente.validadoEm ? ' em ' + esc(fmt(c.validacaoDocente.validadoEm)) : '') + ': ' + esc(c.validacaoDocente.justificativa) +
        '<div class="btns"><button class="b ghost sm" type="button" data-a="bimrevogarvalidacao" data-chave="' + chave + '" aria-label="Revogar validação docente de ' + esc(c.codigoObjetivo) + ', ' + esc(idRef.obra) + ', ' + esc(idRef.volume) + ', ' + esc(idRef.secao) + '">Revogar validação</button></div></div>';
    }
    const idJ = 'bim-val-just-' + esc(c.codigoObjetivo) + '-' + Array.from(chave).reduce((a, ch) => ((a * 31 + ch.charCodeAt(0)) >>> 0), 7).toString(36);
    return '<div style="margin-top:6px"><span class="pill warn">Validação pedagógica pendente</span>' +
      '<label for="' + idJ + '">Justificativa da validação docente (' + esc(c.codigoObjetivo) + ')</label>' +
      '<input id="' + idJ + '" data-val-just="' + chave + '" placeholder="Por que esta seção desenvolve o objetivo?">' +
      '<div class="btns"><button class="b sm" type="button" data-a="bimregistrarvalidacao" data-chave="' + chave + '" data-just="' + idJ + '" aria-label="Registrar validação docente de ' + esc(c.codigoObjetivo) + ', ' + esc(idRef.obra) + ', ' + esc(idRef.volume) + ', ' + esc(idRef.secao) + '">Registrar validação docente</button></div>' +
      '<small class="muted">Usa o nome em “Professor responsável” (portão editorial). Sem registro, a busca em outros volumes continua.</small></div>';
  }
  function vBimestre() {
    const x = bimContexto(), b = x.b, P = x.P;
    if (!P || !x.curr) return '<section class="card" role="alert"><h2>Planejamento indisponível</h2><p>Recarregue o aplicativo. A base curricular ou o módulo de planejamento não foi carregado.</p></section>';
    const grupos = P.agregar(x.objetivos);
    const mapa = x.fontes.some((f) => f.sumario.trim()) ? P.mapaFontes(x.objetivos, x.fontes) : null;
    const opt = (v, t, cur) => '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
    let h = '<div class="card"><h2>Planejar o bimestre</h2><p class="muted">Escolha ano e bimestre, consulte as referências da Biblioteca MRD e as fontes cadastradas, copie o pedido e cole numa IA (Gemini, Claude ou ChatGPT). A resposta volta aqui para conferência. Nada é enviado pelo MathLab.</p>' +
      (window.MathLabBuscaFuncao ? (() => { const est = window.MathLabBuscaFuncao.estadoBimestre({ objetivos: x.objetivos.length, mrdDisponivel: !!(x.mrdStatus && x.mrdStatus.disponivel), referencias: x.mrdReferencias.length, planoOk: !!(b.res && b.res.ok), aprovado: !!(b.editorial && b.editorial.status === 'aprovado') }); return '<div class="continue-strip" role="status" aria-label="O que falta no bimestre"><p><b>O que falta:</b> ' + esc(est.falta) + '</p><button class="b sm gold" type="button" data-a="tab" data-t="' + est.proximo.tab + '">' + esc(est.proximo.rotulo) + '</button></div>'; })() : '') +
      mrdStatusStripHtml('Planejar bimestre') +
      '<div class="row"><div><label for="bim-ano">Ano ou série</label><select id="bim-ano" data-a="bimsel" data-k="ano">' + Object.keys(P.ANOS).map((k) => opt(k, P.ANOS[k], b.ano)).join('') + '</select></div>' +
      '<div><label for="bim-bi">Bimestre</label><select id="bim-bi" data-a="bimsel" data-k="bimestre">' + [1, 2, 3, 4].map((k) => opt(k, k + 'º bimestre', b.bimestre)).join('') + '</select></div>' +
      '<div><label for="bim-max">Máximo de aulas</label><input id="bim-max" type="number" min="1" data-bim="maxAulas" value="' + esc(b.maxAulas) + '" placeholder="automático"></div>' +
      '<div><label for="bim-min">Minutos por aula</label><input id="bim-min" type="number" min="10" data-bim="min" value="' + esc(b.min) + '"></div></div></div>';
    h += '<div class="card"><h3>Objetivos do bimestre (Currículo Priorizado 2027)</h3>' + (x.objetivos.length
      ? '<ul>' + x.objetivos.map((o) => '<li><code>' + esc(o.id) + '</code> ' + esc(o.descricao) + ' <span class="muted">(' + esc((o.bnccCodigos || []).join(', ')) + ')</span></li>').join('') + '</ul>' +
        (grupos.some((g) => g.agregado) ? '<div class="find warn"><b>Indicação de possível agrupamento (aguardando validação docente):</b> ' + grupos.filter((g) => g.agregado).map((g) => esc(g.objetivos.join(' + ')) + ' (' + esc(g.bnccCodigos.join(', ')) + ' · proximidade ' + esc(g.criteriosAnalise.proximidadeConceitual.nivel) + ')').join('; ') + '. Compartilhar habilidade BNCC não equivale a equivalência didática automática; avalie pré-requisitos, progressão e procedimentos.</div>' : '<p class="muted">Nenhum par de objetivos compartilha habilidade BNCC neste bimestre. A fusão, se houver, dependerá de análise conceitual e validação docente.</p>')
      : '<p class="muted">Não há objetivos cadastrados para este ano e bimestre.</p>') + '</div>';
    h += '<div class="card"><h3>Fontes (livro do bimestre, slides e outros livros)</h3><p class="muted">Cadastre o nome e, se quiser o mapa automático, cole o sumário. Os PDFs você anexa direto na IA.</p>' +
      (x.fontes.length ? '<ol>' + x.fontes.map((f, i) => '<li><b>' + esc(f.id) + '</b> ' + esc(f.nome) + ' <span class="pill">' + esc(P.ROTULO_FONTE[f.tipo]) + '</span> <button class="b ghost" data-a="bimdelfonte" data-i="' + i + '">Remover</button></li>').join('') + '</ol>' : '') +
      '<div class="row"><div><label for="bim-fn">Nome da fonte</label><input id="bim-fn" data-bim="fn" value="' + esc(b.fn) + '" placeholder="Ex.: Caderno do Aluno 6º ano, volume 1"></div>' +
      '<div><label for="bim-ft">Tipo</label><select id="bim-ft" data-a="bimsel" data-k="ft">' + P.TIPOS_FONTE.map((k) => opt(k, P.ROTULO_FONTE[k], b.ft)).join('') + '</select></div></div>' +
      '<label for="bim-fs">Sumário (opcional, uma linha por capítulo ou tópico)</label><textarea id="bim-fs" rows="4" data-bim="fs">' + esc(b.fs) + '</textarea>' +
      '<div class="btns"><button class="b" data-a="bimaddfonte">Adicionar fonte</button></div></div>';
    if (mapa) {
      const rotTipo = { lexical: 'lexical', semantica: 'semântica', inferencia: 'inferência', sem_evidencia: 'sem evidência' };
      const sep = mapa.separacaoDocumental || {};
      h += '<div class="card"><h3>Mapa das fontes (aguardando validação docente)</h3><p class="muted">Correspondências classificadas como lexical, semântica, inferência ou sem evidência. Nenhuma correspondência é confirmada sem sua validação.</p><table><thead><tr><th>Objetivo (Guia)</th><th>Correspondências nas fontes</th></tr></thead><tbody>' +
        mapa.porObjetivo.map((r) => '<tr><td><code>' + esc(r.objetivoId) + '</code> ' + esc(r.descricao) + '</td><td>' + (r.ocorrencias.length ? r.ocorrencias.map((c) => '<span class="pill">' + esc(rotTipo[c.tipoCorrespondencia] || c.tipoCorrespondencia) + '</span> ' + esc(c.fonte) + ': ' + esc(c.linha)).join('<br>') : '<span class="pill warn">sem evidência</span>') + '</td></tr>').join('') +
        '</tbody></table>' +
        '<p class="muted" style="margin-top:8px"><b>Separação documental:</b> Guia (' + (sep.guiaCurriculoPriorizado ? sep.guiaCurriculoPriorizado.length : 0) + ' objetivos) · BNCC (' + (sep.habilidadesBncc ? sep.habilidadesBncc.length : 0) + ' habilidades) · Conteúdo das fontes (' + (sep.conteudoApostila ? sep.conteudoApostila.length : 0) + ' itens) · Complementações propostas (' + (sep.complementacoesPropostas ? sep.complementacoesPropostas.length : 0) + ') · Divergências documentais (' + (sep.divergenciasDocumentais ? sep.divergenciasDocumentais.length : 0) + ').</p>' +
        (mapa.foraDoGuia.length ? '<p class="muted">Divergências: tópicos nas fontes sem correspondência neste bimestre (' + mapa.foraDoGuia.length + '): ' + mapa.foraDoGuia.slice(0, 12).map((c) => esc(c.linha)).join('; ') + (mapa.foraDoGuia.length > 12 ? '…' : '') + '</p>' : '') + '</div>';
    }
    if (x.cruzamentoMrd && x.objetivos.length) {
      const cr = x.cruzamentoMrd;
      const badgeCls = { documental_por_codigo_declarado: 'warn', confirmada_por_evidencia: 'warn', parcialmente_sustentada: 'warn', inconclusivo: 'warn', divergente: 'bad' };
      h += '<div class="card" id="bim-mrd-cruzamento"><h3>Relatório de correspondência MRD x Currículo 2027</h3>' +
        '<p class="muted">Cruzamento com as referências selecionadas na Biblioteca MRD (' + x.mrdReferencias.length + ' marcada(s)). Código BNCC declarado em comum é correspondência apenas documental e não valida pedagogicamente a seção; similaridade textual é apenas indício; ausência de evidência resulta em Inconclusivo.</p>' +
        '<table><thead><tr><th>Objetivo</th><th>Habilidade</th><th>Obra / Volume / Seção</th><th>Páginas / Bimestre</th><th>Classificação e evidência</th></tr></thead><tbody>' +
        cr.porObjetivo.flatMap((po) => po.correspondencias.map((c) =>
          '<tr><td><code>' + esc(c.codigoObjetivo) + '</code> ' + esc(c.descricao) + '</td>' +
          '<td>' + esc((c.habilidadeRelacionada || []).join(', ') || 'Não declarada') + '</td>' +
          '<td><b>' + esc(c.obra) + '</b><br><span class="muted">' + esc(c.volume) + ' · ' + esc(c.secao) + '</span></td>' +
          '<td>' + esc(c.paginas) + '<br><span class="muted">' + esc(c.bimestreDeclarado) + '</span></td>' +
          '<td><span class="pill ' + (badgeCls[c.classificacao] || 'warn') + '">' + esc(c.classificacaoRotulo) + '</span><br><small class="muted">' + esc(c.evidencia) + '</small>' + validacaoDocenteHtml(c, b) + '</td></tr>'
        )).join('') +
        '</tbody></table>' +
        (cr.divergenciasSequencia.length ? '<div class="find warn" style="margin-top:8px"><b>Divergências de sequência / outro bimestre (' + cr.divergenciasSequencia.length + '):</b> ' + cr.divergenciasSequencia.map((d) => esc(d)).join(' | ') + '</div>' : '') +
        (x.foraDoBimestre && x.foraDoBimestre.length ? '<div class="find warn" style="margin-top:8px"><b>Conteúdo do Guia que o livro traz em outro volume (' + x.foraDoBimestre.length + '):</b><ul>' + x.foraDoBimestre.map((f) => '<li><code>' + esc(f.codigoObjetivo) + '</code> ' + esc(f.descricao) + '<br><span class="muted">' + f.achados.slice(0, 3).map((a) => esc(a.volume + ' (' + a.bimestre + 'º bimestre): ' + a.secao + ', ' + a.paginas + ' · ' + a.habilidades.join(', '))).join(' | ') + '</span></li>').join('') + '</ul><span class="muted">O Guia e o livro divergem na ordem. Decida se antecipa ou retoma o conteúdo; o MathLab só informa onde o livro o traz.</span></div>' : '') +
        (cr.objetivosSemSecao.length ? '<p class="muted"><b>Objetivos sem seção correspondente (' + cr.objetivosSemSecao.length + '):</b> ' + cr.objetivosSemSecao.map((o) => esc(o.codigoObjetivo)).join(', ') + '</p>' : '') +
        (cr.secoesSemObjetivo.length ? '<p class="muted"><b>Seções MRD sem objetivo correspondente neste bimestre (' + cr.secoesSemObjetivo.length + '):</b> ' + cr.secoesSemObjetivo.map((s) => esc(s.obra + ' / ' + s.secao)).join('; ') + '</p>' : '') +
        (cr.metadadosAusentes.length ? '<p class="muted"><b>Metadados ausentes (' + cr.metadadosAusentes.length + '):</b> ' + cr.metadadosAusentes.slice(0, 6).map((m) => esc(m)).join(' · ') + '</p>' : '') +
        '</div>';
    }
    h += '<div class="card"><h3>Pedido e resposta da IA</h3><div class="btns"><button class="b gold" data-a="bimcopy"' + (x.objetivos.length ? '' : ' disabled') + '>Copiar pedido de plano</button></div>' +
      '<label for="bim-resp">Cole aqui o JSON que a IA devolveu</label><textarea id="bim-resp" rows="7" data-bim="resp" placeholder="{&quot;schema&quot;:&quot;mathlab.plano-bimestre/1&quot;, ...}">' + esc(b.resp) + '</textarea>' +
      '<div class="btns"><button class="b" data-a="bimvalidar">Conferir plano</button></div>';
    const r = b.res;
    if (r) {
      if (r.erro) h += '<div class="find bad">' + esc(r.erro) + '</div>';
      else {
        h += '<div class="find ' + (r.ok ? 'ok' : 'bad') + '"><b>' + (r.ok ? 'Plano conferido.' : 'O plano tem problemas que bloqueiam.') + '</b> ' + r.resumo.aulas + ' aulas' + (r.resumo.minutos ? ' (' + r.resumo.minutos + ' minutos)' : '') + ', ' + r.resumo.objetivosCobertos + ' de ' + r.resumo.objetivosTotal + ' objetivos cobertos.</div>';
        if (r.bloqueantes.length) h += '<h4>Bloqueantes</h4><ul>' + r.bloqueantes.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>';
        if (r.avisos.length) h += '<h4>Avisos</h4><ul>' + r.avisos.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>';
        h += '<p class="muted">A conferência não aprova o plano: referências de metodologia precisam ser verificadas por você, e a adequação pedagógica é decisão sua.</p>';
        if (r.plano && Array.isArray(r.plano.aulas)) h += '<ol>' + r.plano.aulas.map((a) => '<li><b>' + esc(a.titulo) + '</b> <span class="muted">(' + esc((a.objetivos || []).join(', ')) + ')</span><br>' + esc(a.atividadeCentral || '') + '</li>').join('') + '</ol>';
      }
    }
    const ed = b.editorial;
    const snapCheck = P && P.verificarValidadeSnapshotEditorial ? P.verificarValidadeSnapshotEditorial(ed, x.contextoAtual) : { valid: Boolean(ed && ed.status === 'aprovado'), reason: null, invalidated: false };
    const aprovado = Boolean(ed && ed.status === 'aprovado' && snapCheck.valid);
    h += '<hr style="margin:14px 0"><div id="bim-portao"><h3>Portão editorial do plano</h3>' +
      '<p class="muted">Fluxo obrigatório: Currículo + MRD, Planejamento, Conferência do professor, Aprovação (snapshot imutável) e Fila de produção. Nenhuma fila é gerada sem aprovação válida.</p>' +
      '<p><span class="pill ' + (aprovado ? 'ok' : (ed && ed.status === 'rejeitado' ? 'bad' : 'warn')) + '" id="bim-editorial-status">' +
      (aprovado
        ? 'Aprovado por ' + esc(ed.aprovadoPor) + ' em ' + esc(fmt(ed.aprovadoEm)) + ' (' + esc(ed.hashAprovado) + ')'
        : snapCheck.invalidated
          ? ('Aprovação invalidada: ' + esc(snapCheck.reason || 'Contexto alterado após aprovação.'))
          : ed && ed.status === 'rejeitado'
            ? 'Rejeitado: ' + esc(ed.motivoRevisao || '')
            : ed && ed.status === 'em_revisao'
              ? 'Devolvido para revisão: ' + esc(ed.motivoRevisao || '')
              : 'Aguardando conferência e aprovação do professor') +
      '</span></p>' +
      (snapCheck.invalidated ? '<div class="find warn" role="status">' + esc(snapCheck.reason) + '</div>' : '') +
      '<div class="row"><div><label for="bim-aprov-por">Professor responsável</label><input id="bim-aprov-por" data-bim="aprovPor" value="' + esc(b.aprovPor || '') + '" placeholder="Nome completo"></div>' +
      '<div><label for="bim-motivo-rev">Observação ou motivo (revisão/rejeição)</label><input id="bim-motivo-rev" data-bim="motivoRev" value="' + esc(b.motivoRev || '') + '" placeholder="Opcional ao aprovar; recomendado ao devolver"></div></div>' +
      '<div class="btns">' +
        '<button class="b gold" type="button" data-a="bimaprovar"' + (r && r.ok ? '' : ' disabled') + '>Aprovar plano</button>' +
        '<button class="b ghost" type="button" data-a="bimdevolver"' + (ed ? '' : ' disabled') + '>Devolver para revisão</button>' +
        '<button class="b ghost" type="button" data-a="bimrejeitar"' + (ed ? '' : ' disabled') + '>Rejeitar plano</button>' +
      '</div>' +
      (aprovado && ed.versaoAprovada ? '<details style="margin-top:8px"><summary>Consultar versão aprovada (' + esc(ed.hashAprovado) + ')</summary><pre class="code">' + esc(JSON.stringify(ed.versaoAprovada, null, 2)) + '</pre></details>' : '') +
      '</div>';

    h += '<div id="bim-fila" style="margin-top:14px"><h3>Fila de produção por unidade</h3>' +
      '<div class="btns">' +
        '<button class="b gold" type="button" data-a="bimgerarfila"' + (aprovado ? '' : ' disabled') + '>Gerar pedidos de produção</button>' +
        (b.fila && b.fila.pedidos && b.fila.pedidos.length ? '<button class="b ghost" type="button" data-a="bimdlrastreio">Exportar rastreabilidade e fila (JSON)</button>' : '') +
      '</div>' +
      (!aprovado ? '<p class="muted">A geração de pedidos permanece bloqueada até a aprovação explícita do plano acima.</p>' : '') +
      (b.fila && Array.isArray(b.fila.pedidos) && b.fila.pedidos.length
        ? '<p class="muted">' + b.fila.pedidos.length + ' pedido(s) gerados a partir do plano aprovado (' + esc(b.fila.planoHash) + ').</p>' +
          b.fila.pedidos.map((ped) => {
            const satTxt = [
              ped.satelites && ped.satelites.motionLab ? 'Motion Lab' : '',
              ped.satelites && ped.satelites.isolab ? 'IsoLab (' + ped.satelites.isolab.vinculosAprovados.length + ' vínculo(s))' : ''
            ].filter(Boolean).join(' · ') || 'Sem satélite vinculado';
            return '<div class="list-item" style="display:block;padding:10px;margin:6px 0">' +
              '<div class="btns" style="justify-content:space-between;align-items:center">' +
                '<div><b>' + esc(ped.id) + ' · ' + esc(ped.tipoRotulo) + '</b> <span class="pill">' + esc(ped.unidade) + '</span></div>' +
                '<div class="btns" style="margin:0"><select aria-label="Estado do pedido ' + esc(ped.id) + '" data-a="bimpedstatus" data-id="' + esc(ped.id) + '">' +
                  P.ESTADOS_PEDIDO_PRODUCAO.map((st) => opt(st, st, ped.status)).join('') +
                '</select><button class="b ghost sm" type="button" data-a="bimabrirpedido" data-id="' + esc(ped.id) + '">Abrir na produção</button></div>' +
              '</div>' +
              '<p class="muted" style="margin:4px 0">Objetivos: ' + esc((ped.objetivosCurriculares || []).join(', ')) + ' · Referências MRD: ' + (ped.referenciasMrdAprovadas ? ped.referenciasMrdAprovadas.length : 0) + ' · Satélites: ' + esc(satTxt) + '</p>' +
            '</div>';
          }).join('')
        : '') +
      '</div>';
    /* Fiscal de Homologação: cartão sempre visível ao fim da tela. Sem
       obra selecionada ele diz o próximo clique em vez de sumir em
       silêncio, achado da homologação real de 2026-12-30. */
    if (window.MathLabFiscalPainel) {
      try {
        h += window.MathLabFiscalPainel.html(window.MathLabFiscalPainel.revisar(x));
      } catch (e) {
        h += '<section class="card" aria-label="Fiscal de Homologação, revisão somente leitura"><h2>Fiscal de Homologação</h2>' +
          '<div class="find warn" role="alert"><b>Sem recomendação por enquanto.</b> O Fiscal não conseguiu montar a proposta: ' + esc(e && e.message ? e.message : 'erro desconhecido') + '</div></section>';
      }
    }
    return h + '</div>';
  }

  /* ---------- Currículo Priorizado SP 2027 e evidências por dimensão ---------- */
  function vCurriculo() {
    const registry = window.MathLabCurriculumData;
    if (!registry || !registry.curriculum || !window.MathLabCurriculum) return '<section class="card" role="alert"><h2>Base curricular indisponível</h2><p>Recarregue o aplicativo. A base curricular versionada não foi carregada.</p></section>';
    const curr = registry.curriculum, filter = S.curriculumFilter || (S.curriculumFilter = { segmento: '', bimestre: '', busca: '' });
    const years = new Map([[6,'6º ano EF'],[7,'7º ano EF'],[8,'8º ano EF'],[9,'9º ano EF'],[10,'1ª série EM'],[11,'2ª série EM'],[12,'3ª série EM']]);
    const mats = matsDaBiblioteca().map((x) => x.data);
    const coverage = window.MathLabCurriculum.coverageReport(curr, registry.blueprint, mats);
    const live = new Map(coverage.objetivos.map((x) => [x.objetivoId, x]));
    const skill = new Map(curr.habilidadesBncc.map((x) => [x.codigo, x]));
    const query = String(filter.busca || '').trim().toLocaleLowerCase('pt-BR');
    const visible = curr.objetivos.filter((o) => {
      if (filter.segmento && String(o.ano) !== String(filter.segmento)) return false;
      if (filter.bimestre && !(o.bimestres || [o.bimestre]).includes(Number(filter.bimestre))) return false;
      if (!query) return true;
      const hay = [o.localizador, o.descricao, o.id, ...(o.bnccCodigos || []), ...(o.evidenciasBaselineMathLab.modulos || []), ...(o.dimensoes || []).map((d) => d.descricao)].join(' ').toLocaleLowerCase('pt-BR');
      return hay.includes(query);
    });
    const baseline = curr.objetivos.reduce((acc, o) => { const s = o.evidenciasBaselineMathLab.status; acc[s] = (acc[s] || 0) + 1; return acc; }, {});
    const stateLabel = (s) => ({ coberto: 'Demonstrado na biblioteca', parcial: 'Evidência parcial na biblioteca', mencionado: 'Planejado/mencionado, sem evidência completa', sem_destino: 'Sem material vinculado' }[s] || 'Sem verificação');
    const aeCards = visible.map((o) => {
      const evidence = o.evidenciasBaselineMathLab, current = live.get(o.id) || { estado: 'sem_destino', dimensoes: [] };
      const dimStatus = new Map((current.dimensoes || []).map((d) => [d.dimensaoId, d.estado]));
      const bncc = (o.bnccCodigos || []).map((code) => {
        const h = skill.get(code);
        return '<li><code>' + esc(code) + '</code>' + (h ? ': ' + esc(h.descricao) + ' <span class="muted">(PDF BNCC, p. ' + esc(h.paginaPdf) + ')</span>' : ': descritor não encontrado na base local.') + '</li>';
      }).join('');
      const dims = (o.dimensoes || []).map((d) => '<li><b>' + esc(d.id) + '</b> ' + esc(d.descricao) + '<span class="muted"> · desdobramento observável autoral · ' + esc(dimStatus.get(d.id) === 'coberto' ? 'evidência completa' : dimStatus.get(d.id) === 'parcial' ? 'evidência parcial' : 'sem evidência vinculada') + '</span></li>').join('');
      const groups = evidence.referenciasDeGrupoLegadas.length ? evidence.referenciasDeGrupoLegadas.join(', ') : 'A auditoria não encontrou localizador G/Q exportável.';
      const modules = evidence.modulos.length ? evidence.modulos.map((id) => '<code>' + esc(id) + '</code>').join(', ') : 'Nenhum módulo relacionado identificado.';
      return '<article class="card ae-card"><div class="ae-heading"><span class="pill">' + esc(o.id) + ' · ID interno</span><span class="pill">' + esc(o.localizador) + '</span><span class="pill ' + (evidence.status === 'COBERTO' ? 'ok' : evidence.status === 'NÃO COBERTO' ? 'bad' : 'warn') + '">Auditoria MathLab: ' + esc(evidence.status) + '</span><span class="pill ' + (current.estado === 'coberto' ? 'ok' : current.estado === 'parcial' ? 'warn' : '') + '">' + esc(stateLabel(current.estado)) + '</span></div>' +
        '<h3>' + esc(o.descricao) + '</h3><p class="muted">' + esc(years.get(o.ano) || '') + ' · ' + esc(o.bimestres.map((b) => 'B' + b).join(' e ')) + ' · Currículo Priorizado 2027, p. ' + esc(o.paginaOrigem) + '. Código oficial específico de AE: não publicado na fonte consultada.</p>' +
        '<div class="ae-subsection"><b>Habilidades BNCC relacionadas</b><ul>' + (bncc || '<li>Nenhuma habilidade BNCC listada na fonte consultada.</li>') + '</ul></div>' +
        '<div class="ae-subsection"><b>Dimensões observáveis</b><ul>' + dims + '</ul><p class="muted">As dimensões servem para rastreabilidade do ensino e avaliação; não são códigos nem objetivos oficiais adicionais.</p></div>' +
        '<details class="ae-evidence"><summary>Evidência técnica do MathLab no commit auditado</summary><dl><dt>Módulos</dt><dd>' + modules + '</dd><dt>Grupos legados</dt><dd>' + esc(groups) + ', referências ordinais da auditoria; não eram IDs persistidos no sistema.</dd><dt>Simulador</dt><dd>' + esc(evidence.simulador || 'Sem evidência de simulador no relatório-base.') + '</dd><dt>Competências observadas</dt><dd>' + esc(evidence.competencias || 'Não registrada.') + '</dd><dt>Lacunas e justificativa</dt><dd>' + esc(evidence.lacunaEJustificativa || 'Não registrada.') + '</dd></dl></details></article>';
    }).join('');
    const liveCounts = { coberto: coverage.cobertos.length, parcial: coverage.parciais.length, mencionado: coverage.mencionados.length, sem_destino: coverage.semDestino.length };
    return '<section class="curriculum-page" aria-labelledby="curriculum-title"><div class="card curriculum-intro"><div><p class="eyebrow">MATRIZ CURRICULAR · VERSÃO 2027.1</p><h2 id="curriculum-title">Currículo Priorizado de Matemática de São Paulo</h2><p>Base oficial estruturada para os sete segmentos, relacionada à BNCC e ao mapa de planejamento MathLab. A cobertura atual da sua Biblioteca depende de materiais com objetivos e dimensões vinculados.</p></div><button class="b ghost" type="button" data-a="downloadcurriculum">Baixar dados curriculares (JSON)</button></div>' +
      '<div class="curriculum-stats" aria-label="Resumo da base curricular"><div class="card"><b>' + curr.objetivos.length + '</b><span>objetivos oficiais examinados</span></div><div class="card"><b>' + curr.habilidadesBncc.length + '</b><span>códigos BNCC relacionados</span></div><div class="card"><b>' + curr.objetivos.reduce((n,o)=>n+o.dimensoes.length,0) + '</b><span>dimensões observáveis autorais</span></div><div class="card"><b>' + liveCounts.coberto + ' / ' + curr.objetivos.length + '</b><span>objetivos demonstrados na Biblioteca local</span></div></div>' +
      '<div class="card curriculum-note"><b>Como ler os estados</b><p>“Auditoria MathLab” registra a análise histórica do código no commit <code>f45927e</code> e preserva as diferenças do relatório. “Biblioteca local” conta somente materiais deste navegador vinculados por AE e por dimensão a bloco, atividade e questão/evidência. Um capítulo planejado, um nome de módulo ou um código BNCC isolado não bastam para demonstrar cobertura.</p><p>Na análise histórica: ' + (baseline.COBERTO || 0) + ' cobertos, ' + (baseline.PARCIAL || 0) + ' parciais e ' + (baseline['NÃO COBERTO'] || 0) + ' não coberto. Essa contagem usa o relatório técnico Codex; a divergência com a reconferência Antigravity fica registrada nos dados de cada AE e no documento de divergências.</p></div>' +
      '<fieldset class="card curriculum-filter"><legend>Filtrar objetivos</legend><div class="row"><div><label for="cur-segmento">Ano ou série</label><select id="cur-segmento" data-cur-filter="segmento"><option value="">Todos os segmentos</option>' + [...years].map(([year,label])=>'<option value="'+year+'"'+(String(filter.segmento)===String(year)?' selected':'')+'>'+esc(label)+'</option>').join('') + '</select></div><div><label for="cur-bimestre">Bimestre</label><select id="cur-bimestre" data-cur-filter="bimestre"><option value="">Todos os bimestres</option>' + [1,2,3,4].map((b)=>'<option value="'+b+'"'+(String(filter.bimestre)===String(b)?' selected':'')+'>Bimestre '+b+'</option>').join('') + '</select></div><div><label for="cur-busca">Buscar por descrição, código, módulo ou dimensão</label><input id="cur-busca" type="search" data-cur-filter="busca" value="'+esc(filter.busca||'')+'" placeholder="Ex.: reta numérica, EF06MA01, nat"></div></div></fieldset>' +
      '<p class="curriculum-results" role="status" aria-live="polite">' + visible.length + ' de ' + curr.objetivos.length + ' objetivos exibidos. Biblioteca: ' + liveCounts.coberto + ' demonstrados, ' + liveCounts.parcial + ' parciais, ' + liveCounts.mencionado + ' planejados/mencionados e ' + liveCounts.sem_destino + ' sem destino.</p>' +
      (visible.length ? '<div class="curriculum-list">' + aeCards + '</div>' : '<div class="card"><p>Nenhum objetivo corresponde aos filtros. Limpe a busca ou escolha outro segmento.</p></div>') + '</section>';
  }

  /* ---------- Livro (compilador) ---------- */
  function matsDaBiblioteca() { const L = []; lib.projects.filter((p) => !p.archived).forEach((p) => p.materials.forEach((r) => L.push({ key: p.id + '|' + r.id, pid: p.id, mid: r.id, proj: p.name, data: curData(r) }))); return L; }
  function avulsosPersist() { try { localStorage.setItem('mathlab.livro.avulsos', JSON.stringify(S.book.extra)); } catch (e) { /* ignora */ } }
  function avulsosLoad() { try { const j = JSON.parse(localStorage.getItem('mathlab.livro.avulsos') || '[]'); if (Array.isArray(j)) S.book.extra = j.filter((x) => x && x.id && typeof x.md === 'string'); } catch (e) { /* ignora */ } }
  function avulsosComoItens() {
    const L = [];
    S.book.extra.forEach((x) => { const r = C.fromMarkdown(x.md, { author: S.book.author }); if (r.ok) L.push({ key: 'x:' + x.id, avulso: true, proj: 'Capítulo escrito aqui', data: r.material }); });
    return L;
  }
  function bookMats() { const all = matsDaBiblioteca().concat(avulsosComoItens()); return S.book.sel.map((k) => all.find((x) => x.key === k)).filter(Boolean); }
  const APRES_EXEMPLO = '# Frações no dia a dia\nDisciplina: Matemática\nEtapa: 6º ano\n\n## Pergunta inicial\nUma pizza tem 8 fatias e você comeu 3. Que parte da pizza ficou no prato?\n\n## Conceito de fração\nUma fração compara uma parte com o todo. O número de baixo diz em quantas partes iguais o todo foi dividido. O de cima diz quantas partes foram tomadas.\n\n## Exemplo\nDe 8 fatias, comi 3. Comi 3/8 da pizza e sobraram 5/8.\n\n## Exercícios\n1. Uma barra de chocolate tem 12 pedaços. Se você come 4, que fração comeu?\n2. Escreva a fração que representa 5 pedaços de uma torta de 6.\n\n## Gabarito\n1. 4/12, que simplifica para 1/3.\n2. 5/6.\n';
  function apresPersist() { try { localStorage.setItem('mathlab.apres', JSON.stringify({ fonte: S.apres.fonte, md: S.apres.md, gab: S.apres.gab })); } catch (e) { /* ignora */ } }
  function apresLoad() { try { const j = JSON.parse(localStorage.getItem('mathlab.apres') || 'null'); if (j) { S.apres.fonte = j.fonte || 'md'; S.apres.md = j.md || ''; S.apres.gab = !!j.gab; } } catch (e) { /* ignora */ } }
  function apresMaterial() {
    const f = S.apres.fonte;
    if (f === 'aberto') return S.draft ? { ok: true, material: S.draft, warnings: [] } : { ok: false, error: 'Não há material aberto no editor.' };
    if (f.indexOf('lib:') === 0) { const it = matsDaBiblioteca().find((x) => x.key === f.slice(4)); return it ? { ok: true, material: it.data, warnings: [] } : { ok: false, error: 'Material da biblioteca não encontrado.' }; }
    return C.fromMarkdown(S.apres.md, {});
  }
  function sugestoesModulo(d) {
    const curr = window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum;
    return C.sugerirModulosParaMaterial(d, curr ? curr.objetivos : []);
  }
  function fixacaoHtml(d) {
    const K = C.CATALOGO_MATHLAB;
    if (!K) return '';
    const etapa = C.calibrateStage(d.level).id;
    const ano = C.anoDoNivel(d.level);
    const mods = K.porEtapa(etapa).filter((m) => !ano || m.ano === ano);
    const sugestoes = sugestoesModulo(d);
    const sugHtml = sugestoes.length
      ? '<div id="sugestoes-modulo" style="margin-top:.8rem"><h4 style="margin:0 0 .3rem">Sugestões de módulo para esta unidade</h4>' +
        '<p class="muted" style="margin:0 0 .5rem">Sugestão automática determinística (primeiro a BNCC declarada da unidade, depois o texto). Nada é adicionado sem o seu clique: código BNCC em comum é correspondência documental, não validação pedagógica automática.</p>' +
        sugestoes.map((s) => '<div class="find info" style="margin:0 0 .5rem"><b>' + esc(s.nome) + '</b> (' + esc(K.serieRotulo(s.ano)) + ') ' +
          '<span class="pill warn">sugerido</span> <span class="pill">' + esc(s.criterio === 'bncc+texto' ? 'BNCC + texto' : s.criterio === 'bncc' ? 'BNCC' : 'texto') + '</span>' +
          '<p style="margin:.35rem 0">' + esc(s.explicacao) + '</p>' +
          '<button class="b sm" type="button" data-a="aprovarmodulo" data-id="' + esc(s.moduloId) + '">Aprovar e adicionar bloco</button></div>').join('') + '</div>'
      : '';
    if (!mods.length) return sugHtml;
    return sugHtml + '<div class="btns" style="margin-top:.6rem"><label for="fixmod" class="sr-only">Módulo do MathLab</label><select id="fixmod" aria-label="Módulo do MathLab para fixação" style="width:auto;max-width:100%">' +
      mods.map((m) => '<option value="' + esc(m.id) + '">' + esc(m.nome + ' (' + K.serieRotulo(m.ano) + ')') + '</option>').join('') +
      '</select><button class="b ghost" data-a="addfixacao">+ Para fixar no MathLab</button></div><p class="muted">Cria um bloco de atividade com o módulo, o link direto e a meta de acertos.</p>';
  }
  /* ---------- gerador de vídeo no navegador (video-render.js) ---------- */
  let rvAudio = null, rvCancel = false;
  function rvCardHtml(a, r) {
    const rv = a.rv; const R = window.MathLabVideoRender;
    const roteiroOk = !!(a.vid.res && a.vid.res.ok);
    if (rv.modo === 'roteiro' && !roteiroOk) rv.modo = 'slides';
    const fmt = R && R.formatoSuportado();
    let h = '<div class="card" id="rv-card" tabindex="-1"><h2>🎬 Gerar o vídeo agora (MP4 ou WebM, 9:16)</h2>' +
      '<p class="muted">O vídeo é feito aqui, no seu navegador, sem servidor e sem custo. Leva o mesmo tempo do vídeo (a gravação é em tempo real). Mantenha esta aba aberta e visível até terminar.</p>';
    if (!R || !fmt) return h + '<div class="find err">Este navegador não grava vídeo. Abra o site no Chrome, Edge ou Firefox atualizados.</div></div>';
    h += '<span id="rv-modo-lbl" class="field-label">De onde vem o vídeo</span><div class="seg" role="radiogroup" aria-labelledby="rv-modo-lbl">' +
      '<button type="button" role="radio" aria-checked="' + (rv.modo === 'slides') + '" class="' + (rv.modo === 'slides' ? 'on' : '') + '" data-a="rvmodo" data-v="slides"><b>Dos slides</b><small>Sem IA: usa o texto dos slides</small></button>' +
      '<button type="button" role="radio" aria-checked="' + (rv.modo === 'roteiro') + '" class="' + (rv.modo === 'roteiro' ? 'on' : '') + '" data-a="rvmodo" data-v="roteiro"' + (roteiroOk ? '' : ' disabled title="Confira um roteiro no cartão abaixo primeiro"') + '><b>Do roteiro conferido</b><small>' + (roteiroOk ? 'Narração, rótulos e professor' : 'Confira o roteiro abaixo (passo 3)') + '</small></button></div>';
    h += '<label for="rv-audio">Narração (opcional): arquivo mp3, wav ou m4a</label><input id="rv-audio" type="file" accept="audio/*">' +
      (rv.audioNome ? '<p class="muted">Áudio: ' + esc(rv.audioNome) + '. Os tempos do vídeo serão ajustados à duração dele.</p>' : '<p class="muted">Sem áudio, o vídeo sai mudo, com legendas. O navegador não consegue gravar a voz do sintetizador; grave ou gere a narração (ElevenLabs, celular, etc.) e anexe aqui.</p>');
    if (rv.modo === 'slides' && rv.audioNome) h += '<p class="muted">Dica: no modo "Dos slides" o áudio é só trilha de fundo ou voz corrida; o ajuste fino por frase só existe no modo "Do roteiro".</p>';
    h += '<div class="btns"><button class="b gold" data-a="rvgerar"' + (rv.busy ? ' disabled' : '') + '>' + (rv.busy ? 'Gravando…' : '▶ Gerar vídeo') + '</button>' + (rv.busy ? '<button class="b ghost" data-a="rvparar">Parar</button>' : '') + '</div>' +
      '<p class="muted" id="rv-prog" role="status" aria-live="polite">' + (rv.busy ? 'Gravando: ' + Math.round(rv.prog * 100) + '%' : '') + '</p>';
    if (rv.erro) h += '<div class="find err">' + esc(rv.erro) + '</div>';
    if (rv.url) h += '<video controls playsinline style="max-width:100%;max-height:70vh;border-radius:10px;background:#000" src="' + rv.url + '"></video><div class="btns"><a class="b gold" href="' + rv.url + '" download="' + esc(slug(r.material.title)) + '-video.' + esc(rv.ext) + '">⬇️ Baixar vídeo (.' + esc(rv.ext) + ')</a></div>' + (rv.ext === 'webm' ? '<p class="muted">Este navegador gera WebM. Funciona em YouTube, Instagram e na maioria dos editores; se precisar de MP4, converta no CapCut ou use o Chrome/Edge mais recentes.</p>' : '');
    return h + '</div>';
  }
  function videoCardHtml(a) {
    const v = a.vid; const res = v.res;
    const seg = (c, val, itens, lblId) => '<div class="seg" role="radiogroup"' + (lblId ? ' aria-labelledby="' + lblId + '"' : '') + '>' + itens.map((x) => '<button type="button" role="radio" aria-checked="' + (String(val) === String(x[0])) + '" class="' + (String(val) === String(x[0]) ? 'on' : '') + '" data-a="vidset" data-c="' + c + '" data-v="' + x[0] + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</div>';
    let h = '<div class="card" id="vid-card" tabindex="-1"><h2>Gerar pacote de roteiro para o estúdio de vídeo</h2><p class="muted">O MathLab gera e confere o roteiro (30 a 45 s) e empacota os arquivos em <code>.zip</code>. <b>O vídeo (MP4) não é renderizado aqui:</b> ele é montado no <a href="https://github.com/Prof-Ale/studio-animacao-2d" target="_blank" rel="noopener noreferrer">Estúdio Animação 2D</a>.</p>' +
      '<ol class="muted" style="margin:6px 0 12px 18px;padding:0"><li>Copie o pedido e cole na sua IA (ChatGPT, Gemini ou Claude) para gerar o JSON do roteiro.</li><li>Cole o JSON abaixo para o MathLab conferir narração e rastreio dos fatos no material.</li><li>Baixe o pacote <code>.zip</code> (com <code>LEIA-ME.txt</code>) e descompacte no Estúdio Animação 2D para criar as cenas e renderizar o vídeo.</li></ol>' +
      '<span id="vid-dur-lbl" class="field-label">Duração</span>' + seg('palavras', v.palavras, [[90, 'Curto', 'cerca de 30 s'], [115, 'Padrão', 'cerca de 38 s'], [135, 'Longo', 'cerca de 45 s']], 'vid-dur-lbl') +
      '<span id="vid-av-lbl" class="field-label">Personagem Prof. Alê</span>' + seg('avatar', v.avatar, [['sim', 'Usar avatar', 'Pose escolhida por frase'], ['nao', 'Sem personagem', 'Só cenas e texto']], 'vid-av-lbl') +
      '<div class="btns"><button class="b gold" data-a="vidpedido">1. Copiar pedido para a IA</button></div>' +
      '<label for="vid-txt">2. Cole aqui o JSON que a IA devolveu</label><textarea id="vid-txt" data-vid="txt" rows="8" placeholder="{&quot;schema&quot;:&quot;mathlab.video/2&quot;, ...}">' + esc(v.txt) + '</textarea>' +
      '<label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" style="width:auto" data-a="vidlivre"' + (v.livre ? ' checked' : '') + '> Permitir roteiro sem rastreio (não recomendado)</label>' +
      '<div class="btns"><button class="b" data-a="vidconferir">3. Conferir roteiro</button>' + (res && res.ok ? '<button class="b gold" data-a="vidbaixar">4. Baixar pacote do estúdio (.zip)</button>' : '') + '</div>';
    if (res) {
      if (res.leitura) h += '<div class="find err">' + esc(res.leitura) + '</div>';
      else {
        h += '<p class="muted">' + res.stats.frases + ' frases, ' + res.stats.palavras + ' palavras, cerca de ' + res.stats.duracaoSeg + ' segundos.</p>';
        if (res.erros.length) h += '<div class="find err"><b>Corrija antes de seguir:</b><br>' + res.erros.map((x) => '• ' + esc(x)).join('<br>') + '<br><br>Peça à IA: "Corrija só estes pontos e reenvie o JSON inteiro."</div>';
        if (res.avisos.length) h += '<div class="find warn"><b>Atenção:</b><br>' + res.avisos.map((x) => '• ' + esc(x)).join('<br>') + '</div>';
        if (res.ok) h += '<div class="find ok">Roteiro conferido. No estúdio, rode <code>node kit/importar-roteiro.mjs arquivo.zip</code> para criar o projeto com cenas automáticas e depois o render (na máquina ou em Actions, "Render Video"). Para cenas feitas à mão, edite <code>web/shots.js</code>.</div>';
      }
    }
    return h + '</div>';
  }
  function vApres() {
    if (!S._apLoaded) { S._apLoaded = true; apresLoad(); }
    const a = S.apres;
    // com material aberto e nenhum texto próprio, a aba já nasce usando o material aberto (senão o cartão de vídeo some)
    if (!S._apAuto && S.draft && a.fonte === 'md' && !String(a.md || '').trim()) { a.fonte = 'aberto'; S._apAuto = true; }
    const opts = '<option value="md"' + (a.fonte === 'md' ? ' selected' : '') + '>Texto que escrevo ou colo aqui (Markdown)</option>' +
      (S.draft ? '<option value="aberto"' + (a.fonte === 'aberto' ? ' selected' : '') + '>Material aberto no editor: ' + esc(S.draft.title) + '</option>' : '') +
      matsDaBiblioteca().map((x) => '<option value="lib:' + esc(x.key) + '"' + (a.fonte === 'lib:' + x.key ? ' selected' : '') + '>Biblioteca: ' + esc(x.data.title) + '</option>').join('');
    let h = '<div class="card"><h2>Slides (aula em sala)</h2>' + mrdStatusStripHtml('Apresentação') + '<div class="btns"><button class="b gold sm" type="button" data-a="vidabrir">🎬 Ir para o vídeo curto</button></div><p class="muted">O vídeo curto (Reels, Shorts) fica no cartão logo abaixo, "Gerar pacote de roteiro para o estúdio de vídeo". Aqui você cria slides direto de um texto, sem precisar de apostila. Também funciona a partir de um material aberto ou da biblioteca. Saídas: slides HTML interativos para a sala e arquivo PowerPoint (.pptx).</p>' +
      '<label for="ap-f">De onde vêm os slides</label><select id="ap-f" data-a="apresfonte">' + opts + '</select>';
    if (a.fonte === 'md') h += '<label for="ap-md">Roteiro em Markdown</label><textarea id="ap-md" data-apres="md" rows="12" placeholder="# Título da aula&#10;## Pergunta inicial&#10;...&#10;## Exercícios&#10;...">' + esc(a.md) + '</textarea><div class="btns"><button class="b ghost sm" data-a="apresexemplo">Carregar um exemplo</button></div>';
    const r = apresMaterial();
    h += '<label><input type="checkbox" style="width:auto" data-a="apresopt"' + (a.gab ? ' checked' : '') + '> Incluir gabarito nos slides</label>';
    if (r.ok) {
      const pl = C.slidePlan(r.material, { gabarito: a.gab });
      h += '<p class="muted">' + pl.slides.length + ' slide(s) a partir de "' + esc(r.material.title) + '".</p>' + (r.warnings && r.warnings.length ? '<div class="find warn">' + r.warnings.map((w) => '⚠️ ' + esc(w)).join('<br>') + '</div>' : '');
      h += '<div class="btns"><button class="b gold" data-a="apresprev">👁️ Ver prévia</button><button class="b" data-a="apresabrir">▶️ Abrir em tela cheia</button><button class="b" data-a="apresppt">⬇️ Baixar PowerPoint (.pptx)</button><button class="b ghost" data-a="apreshtml">⬇️ Baixar slides HTML</button></div>';
    } else h += '<p class="muted">' + esc(r.error) + '</p>';
    h += '</div>';
    if (r.ok) h += rvCardHtml(a, r) + videoCardHtml(a);
    if (a.show && r.ok) h += '<div class="card"><h3>Prévia</h3><iframe title="Prévia dos slides" style="width:100%;height:70vh;border:0;border-radius:10px;background:#0b1220" srcdoc="' + esc(C.toSlides(r.material, { gabarito: a.gab })) + '"></iframe></div>';
    return h;
  }
  function capituloAvulsoHtml(b) {
    const lista = b.extra.map((x) => {
      const r = C.fromMarkdown(x.md, {}); const t = r.ok ? r.material.title : '(texto inválido)';
      return '<div class="list-item"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:auto" data-a="booktoggle" data-k="x:' + esc(x.id) + '"' + (b.sel.includes('x:' + x.id) ? ' checked' : '') + '> <span><b>' + esc(t) + '</b><br><span class="muted">Capítulo escrito aqui</span></span></label> <span class="btns" style="display:inline-flex"><button class="b ghost sm" data-a="bookedit" data-id="' + esc(x.id) + '">Editar</button><button class="b ghost sm" data-a="bookdel" data-id="' + esc(x.id) + '">Remover</button></span></div>';
    }).join('');
    return '<div class="card"><h3>Escrever um capítulo do zero</h3><p class="muted">Use Markdown simples: <code># Título</code> na primeira linha e <code>## Seções</code> para dividir. Seções chamadas Exercícios, Gabarito, Exemplo, Atividade e parecidas viram o tipo certo sozinhas. Dá para colar texto de um documento seu.</p>' +
      (lista ? '<h4>Seus capítulos avulsos</h4>' + lista : '') +
      '<label for="bk-md">' + (b.editId ? 'Editando capítulo' : 'Novo capítulo') + '</label><textarea id="bk-md" data-book="draftMd" rows="10" placeholder="# Frações no dia a dia&#10;## Pergunta inicial&#10;Se uma pizza tem 8 fatias e você come 3...&#10;## Conceito&#10;...">' + esc(b.draftMd) + '</textarea>' +
      '<div class="btns"><button class="b gold" data-a="bookaddmd">' + (b.editId ? 'Salvar alterações' : 'Adicionar ao livro') + '</button>' + (b.editId ? '<button class="b ghost" data-a="bookcancel">Cancelar edição</button>' : '') + '</div></div>';
  }
  function vLivro() {
    if (!S._avLoaded) { S._avLoaded = true; avulsosLoad(); }
    const b = S.book, all = matsDaBiblioteca(), sel = bookMats();
    if (!LV) return '<div class="card"><p>O compilador de livro não foi carregado.</p></div>';
    let h = '<div class="card"><h2>Compilar livro ou caderno</h2><p class="muted">Monte uma obra só, com materiais da biblioteca, capítulos que você escreve aqui ou os dois juntos. Você não precisa de apostila nem de biblioteca para começar: capa, sumário, capítulos na ordem que você escolher, glossário, caderno de respostas e referências. O livro mostra o estado real de revisão de cada capítulo e nunca se declara validado por conta própria.</p>';
    h += all.length ? '<h3>Materiais da biblioteca</h3>' + all.map((x) => '<div class="list-item"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:auto" data-a="booktoggle" data-k="' + esc(x.key) + '"' + (b.sel.includes(x.key) ? ' checked' : '') + '> <span><b>' + esc(x.data.title) + '</b><br><span class="muted">' + esc(x.proj) + '</span></span></label></div>').join('')
      : '<p class="muted">A biblioteca está vazia. Tudo bem: escreva o primeiro capítulo logo abaixo.</p>';
    h += '</div>' + capituloAvulsoHtml(b);
    if (!sel.length) return h;
    h += '<div class="card"><h3>Ordem dos capítulos</h3><ol>' + sel.map((x, i) => '<li>' + esc(x.data.title) + ' <span class="btns" style="display:inline-flex"><button class="b ghost sm" data-a="bookup" data-i="' + i + '" aria-label="Subir">↑</button><button class="b ghost sm" data-a="bookdown" data-i="' + i + '" aria-label="Descer">↓</button></span></li>').join('') + '</ol>' +
      '<div class="row"><div><label for="bk-t">Título do livro</label><input id="bk-t" data-book="title" value="' + esc(b.title) + '" placeholder="Ex.: Caderno do 8º ano"></div><div><label for="bk-s">Subtítulo</label><input id="bk-s" data-book="subtitle" value="' + esc(b.subtitle) + '"></div><div><label for="bk-a">Autor</label><input id="bk-a" data-book="author" value="' + esc(b.author) + '" placeholder="' + esc(C.DEFAULT_AUTHOR) + '"></div></div>' +
      '<label><input type="checkbox" style="width:auto" data-a="bookopt" data-o="glossary"' + (b.glossary ? ' checked' : '') + '> Glossário</label> <label><input type="checkbox" style="width:auto" data-a="bookopt" data-o="answers"' + (b.answers ? ' checked' : '') + '> Caderno de respostas</label> <label><input type="checkbox" style="width:auto" data-a="bookopt" data-o="references"' + (b.references ? ' checked' : '') + '> Referências</label>' +
      '<div class="btns"><button class="b gold" data-a="bookprev">👁️ Compilar e ver</button><button class="b" data-a="dlbook2">⬇️ Baixar HTML</button><button class="b ghost" data-a="printbook2">🖨️ Imprimir / salvar PDF</button><button class="b ghost" data-a="dlbookmd" title="Texto em Markdown para gerar PDF editorial e EPUB com o Pandoc">📚 Baixar Markdown (livro de alta qualidade)</button></div>' +
      '<p class="muted" style="margin-top:8px">Livro de alta qualidade: baixe o Markdown e rode <code>node tools/livro.mjs</code> no seu computador (Pandoc + XeLaTeX) para obter PDF editorial e EPUB. Veja o README.</p></div>';
    if (b.show) { const r = compilar(); h += r.ok ? '<div class="card"><h3>Prévia</h3>' + (r.warnings.length ? '<div class="find warn">' + r.warnings.map((w) => '⚠️ ' + esc(w)).join('<br>') + '</div>' : '') + '<p class="muted">' + r.chapters + ' capítulo(s) · ' + r.glossary.length + ' termo(s) no glossário · ' + r.validated + ' de ' + r.chapters + ' com validação do professor</p><iframe title="Prévia do livro" style="width:100%;height:70vh;border:0;border-radius:10px;background:#e9edf5" srcdoc="' + esc(r.html) + '"></iframe></div>' : '<div class="card"><p>' + esc(r.error) + '</p></div>'; }
    return h;
  }
  function compilarMd() { const b = S.book; return LV.compileBookMarkdown(bookMats().map((x) => x.data), { title: b.title, subtitle: b.subtitle, author: b.author, glossary: b.glossary, answers: b.answers, references: b.references, inlineFigures: true }); }
  function compilar() { const b = S.book; return LV.compileBook(bookMats().map((x) => x.data), { title: b.title, subtitle: b.subtitle, author: b.author, glossary: b.glossary, answers: b.answers, references: b.references }); }

  function estadoAcumHtml(bp, prox) {
    const i = bp.units.indexOf(prox); if (i < 1) return '';
    const a = C.estadoAcumulado(bp, i), n = a.terms.length + a.notation.length + a.assumed.length + a.usados.length; if (!n) return '';
    return '<details id="plano-acum"><summary>O que as unidades 1 a ' + i + ' já ensinaram (vai junto com o pedido)</summary><ul>' +
      [['Termos', a.terms], ['Notação', a.notation], ['Já ensinado', a.assumed], ['Exemplos e atividades usados', a.usados]].filter((x) => x[1].length).map((x) => '<li><b>' + x[0] + ':</b> ' + esc(x[1].join('; ')) + '</li>').join('') + '</ul></details>';
  }

  /* ---------- Escritor Inteligente de Livros (módulo js/escritor-livro.js) ---------- */
  function vEscritor() {
    return window.MathLabEscritorLivro ? window.MathLabEscritorLivro.render()
      : '<div class="card empty"><h2>Escritor de Livros indisponível</h2><p>O módulo js/escritor-livro.js não carregou nesta página.</p></div>';
  }

  /* ---------- Biblioteca ---------- */
  function vBib() {
    const p = S.pid && proj();
    if (p) {
      return '<div class="card"><div class="btns"><button class="b ghost" data-a="closeproj">← Todos os projetos</button></div><h2>' + esc(p.name) + '</h2><p class="muted">' + esc([p.discipline, p.level].filter(Boolean).join(' · ')) + '</p>' +
        '<div class="btns"><button class="b ghost sm" data-a="dupproj" data-id="' + p.id + '">Duplicar projeto</button><button class="b ghost sm" data-a="arch" data-id="' + p.id + '">' + (p.archived ? 'Desarquivar' : 'Arquivar') + '</button><button class="b danger sm" data-a="delproj" data-id="' + p.id + '">Excluir projeto</button><button class="b danger sm" data-a="delprojnobk" data-id="' + p.id + '">Excluir sem backup</button></div></div>' +
        '<div class="card"><h3>Materiais (' + p.materials.length + ')</h3>' + (p.materials.length ? p.materials.map((r) => {
          const d = curData(r), last = r.versions[r.versions.length - 1];
          return '<div class="list-item"><div><b>' + esc(d.title) + '</b><br><span class="muted">' + r.versions.length + ' versão(ões) · atualizado ' + fmt(last.at) + '</span> ' + lvlPill(last.audit.level) + '</div><div class="btns"><button class="b sm" data-a="openmat" data-p="' + p.id + '" data-m="' + r.id + '">Abrir</button><button class="b ghost sm" data-a="dupmat" data-m="' + r.id + '">Duplicar</button><button class="b danger sm" data-a="delmat" data-m="' + r.id + '">Excluir</button></div></div>';
        }).join('') : '<p class="muted">Nenhum material ainda. Vá em <b>Criar</b>.</p>') + '</div>' +
        '<div class="card"><details><summary>Histórico do projeto</summary>' + p.log.slice().reverse().slice(0, 40).map((l) => '<div class="muted">' + fmt(l.at) + ', ' + esc(l.msg) + '</div>').join('') + '</details></div>';
    }
    const q = (S.libQuery || '').trim().toLowerCase();
    const vis = lib.projects.filter((x) => (S.showArch || !x.archived) && (!q || [x.name, x.discipline, x.level].concat(x.materials.map((m) => curData(m).title)).join(' ').toLowerCase().includes(q)));
    return '<div class="card"><h2>Seus projetos</h2>' +
      (lib.projects.length ? '<div class="search-row"><input id="libSearch" type="search" data-libsearch="1" value="' + esc(S.libQuery) + '" placeholder="Buscar por projeto, disciplina, etapa ou título do material…" aria-label="Buscar na biblioteca"></div>' : '') +
      (vis.length ? vis.map((x) =>
        '<div class="list-item"><div><b>' + esc(x.name) + '</b> ' + (x.archived ? '<span class="pill">arquivado</span>' : '') + '<br><span class="muted">' + esc([x.discipline, x.level].filter(Boolean).join(' · ')) + ' · ' + x.materials.length + ' material(is)</span></div><div class="btns"><button class="b sm" data-a="openproj" data-id="' + x.id + '">Abrir</button><button class="b danger sm" data-a="delprojnobk" data-id="' + x.id + '">Excluir sem backup</button></div></div>').join('')
        : (q ? '<p class="muted">Nenhum projeto corresponde a “' + esc(S.libQuery) + '”.</p>' : '<p class="muted">Nenhum projeto ainda. Crie o primeiro abaixo ou explore o exemplo completo.</p>')) +
      '<label><input type="checkbox" data-a="toggleArch" ' + (S.showArch ? 'checked' : '') + ' style="width:auto"> mostrar arquivados</label></div>' +
      '<div class="card"><h3>Novo projeto</h3><div class="row"><div><label for="np-name">Nome</label><input id="np-name" placeholder="Ex.: 7º ano, Matemática"></div><div><label for="np-disc">Disciplina</label><input id="np-disc" placeholder="Ex.: Matemática"></div><div><label for="np-level">Etapa de ensino</label><input id="np-level" placeholder="Ex.: 7º ano do Ensino Fundamental"></div></div><div class="btns"><button class="b gold" data-a="newproj">Criar projeto</button><button class="b ghost" data-a="previewdemo">👁️ Ver exemplo completo</button></div></div>' +
      '<div class="card"><h3>Backup e armazenamento da Biblioteca</h3>' +
      (() => {
        const u = storageUsageInfo();
        const lastBk = lib.meta && lib.meta.ultimoBackupEm ? lib.meta.ultimoBackupEm : '';
        const daysSince = lastBk ? Math.floor((Date.now() - new Date(lastBk).getTime()) / 86400000) : null;
        const novos = (lib.meta && lib.meta.materiaisDesdeBackup) || 0;
        const needReminder = (!lastBk && lib.projects.length > 0) || (daysSince !== null && daysSince >= 7) || novos >= 5;
        return '<p class="muted">Nenhum conteúdo seu sai do navegador. <b>Último backup:</b> ' + (lastBk ? esc(fmt(lastBk)) + (daysSince !== null ? ' (há ' + daysSince + ' dia(s))' : '') : 'ainda não realizado') + '.</p>' +
          (needReminder ? '<div class="find warn">⚠️ Lembrete: ' + (!lastBk ? 'você ainda não baixou um backup da sua Biblioteca.' : daysSince >= 7 ? 'já se passaram ' + daysSince + ' dias desde o último backup.' : 'você criou ' + novos + ' materiais desde o último backup.') + '</div>' : '') +
          '<p class="muted" style="margin:6px 0 2px">Espaço usado neste navegador: <b>' + u.kb + ' KB</b> (~' + u.pct + '% de ~5 MB)</p>' +
          '<div class="quota-bar' + (u.pct >= 80 ? ' bad' : u.pct >= 55 ? ' warn' : '') + '" role="progressbar" aria-valuenow="' + u.pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Uso do armazenamento do navegador"><i style="width:' + u.pct + '%"></i></div>';
      })() +
      '<div class="btns"><button class="b" data-a="backup">⬇️ Baixar backup da biblioteca</button><label class="b" style="display:inline-flex;align-items:center;margin:0;cursor:pointer">⬆️ Restaurar backup<input type="file" accept=".json,application/json" data-a="restore" style="display:none"></label></div></div>';
  }

  /* ---------- Fontes do autor (base obrigatória do pedido) ---------- */
  function fontesEscolhidas() { return FT ? (lib.sources || []).filter((x) => S.form.srcSel.includes(x.id)) : []; }
  function cardFontes() {
    if (!FT) return '';
    const L = lib.sources || [], d = S.form.srcDraft, sel = fontesEscolhidas(), pre = FT.blocoDeFontes(sel);
    return '<div class="card" id="card-fontes"><h3>Fontes do autor</h3><p class="muted">Cole trechos do livro, da norma ou das suas anotações. As fontes marcadas vão no pedido como base obrigatória, com [F1], [F2]. Tudo fica só neste navegador.</p>' +
      (L.length ? L.map((x) => '<div class="list-item"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:auto" data-a="srctoggle" data-k="' + esc(x.id) + '"' + (S.form.srcSel.includes(x.id) ? ' checked' : '') + '> <span><b>' + esc(x.title) + '</b> <span class="muted">' + esc([x.authors, x.year].filter(Boolean).join(', ')) + ' · ' + x.text.length + ' caracteres</span></span></label> <button class="b ghost sm" data-a="srcdel" data-k="' + esc(x.id) + '" aria-label="Remover fonte">✕</button></div>').join('') : '<p class="muted">Nenhuma fonte ainda.</p>') +
      (pre.avisos.length ? '<div class="find warn">' + pre.avisos.map((w) => '⚠️ ' + esc(w)).join('<br>') + '</div>' : '') +
      '<details><summary>Adicionar fonte</summary><div class="row"><div><label for="sr-t">Título</label><input id="sr-t" data-src="title" value="' + esc(d.title) + '"></div><div><label for="sr-a">Autoria</label><input id="sr-a" data-src="authors" value="' + esc(d.authors) + '"></div><div><label for="sr-y">Ano</label><input id="sr-y" data-src="year" value="' + esc(d.year) + '"></div></div>' +
      '<label for="sr-x">Trecho (até ' + FT.LIM.trecho + ' caracteres)</label><textarea id="sr-x" data-src="text" rows="5">' + esc(d.text) + '</textarea><label for="sr-c">Quanto da obra você leu?</label><select id="sr-c" data-src="access"><option value="FULL"' + (d.access === 'FULL' ? ' selected' : '') + '>A obra inteira</option><option value="PARTIAL"' + (d.access === 'PARTIAL' ? ' selected' : '') + '>Parte da obra</option><option value="SUMMARY"' + (d.access === 'SUMMARY' ? ' selected' : '') + '>Só resumo</option></select>' +
      '<div class="btns"><button class="b" data-a="addsource">Guardar fonte</button></div></details></div>';
  }
  function fonteAud(d) {
    if (!FT || !d) return '';
    const sel = fontesEscolhidas(); if (!sel.length) return '';
    const L = FT.auditarUso(d, sel);
    return '<div class="card"><h3>Uso das fontes do autor</h3>' + (L.length ? L.map((x) => '<div class="find ' + (x.nivel === 'warn' ? 'warn' : 'info') + '">' + (x.nivel === 'warn' ? '⚠️' : 'ℹ️') + ' ' + esc(x.msg) + '</div>').join('') : '<p class="muted">Todas as fontes escolhidas foram citadas e não há cópia literal.</p>') + '<p class="muted">Conferência automática por marcadores e sequência de palavras. Não substitui a sua leitura.</p></div>';
  }

  /* ---------- Domínio do assunto (Passe 0) ---------- */
  function tipoDoForm(f) { return f.type && f.type !== 'auto' && C.EPISTEMIC[f.type] ? f.type : C.detectType(f.discipline); }
  function packDoForm(f) { return D ? D.achar(f.domainId, lib.domains, tipoDoForm(f)) : null; }
  function cardDominio() {
    if (!D) return '';
    const f = S.form, packs = D.listar(lib.domains), p = packDoForm(f);
    return '<div class="card" id="card-dominio"><h3>Regras do domínio</h3><p class="muted">O pedido leva as regras do tipo de assunto: blocos que não podem faltar, erros típicos e cuidados. Para um assunto fora dos 7 tipos (por exemplo mecânica automotiva), peça um pacote novo ao Gem.</p>' +
      '<label for="dm-sel">Pacote em uso</label><select id="dm-sel" data-form="domainId"><option value=""' + (f.domainId ? '' : ' selected') + '>Automático: ' + esc((D.achar('', lib.domains, tipoDoForm(f)) || {}).nome || '') + '</option>' +
      packs.map((x) => '<option value="' + esc(x.id) + '"' + (f.domainId === x.id ? ' selected' : '') + '>' + esc(x.nome) + (x.origem === 'meta-adaptador' ? ' (seu pacote)' : '') + '</option>').join('') + '</select>' +
      (p ? '<details><summary>Ver as regras que vão no pedido</summary><pre style="white-space:pre-wrap">' + esc(D.regrasTexto(p)) + '</pre></details>' : '') +
      '<details><summary>Assunto novo: pedir um pacote ao Gem</summary><div class="btns"><button class="b ghost" data-a="copydomainreq">Copiar pedido de pacote</button></div>' +
      '<label for="dm-resp">Cole a resposta (formato ' + D.DOMAIN_SCHEMA + ')</label><textarea id="dm-resp" data-form="domainResp" rows="4">' + esc(f.domainResp || '') + '</textarea><div class="btns"><button class="b" data-a="importdomain">Importar pacote</button></div></details></div>';
  }
  function dominioAud(d) {
    if (!D || !d) return '';
    const f = { type: d.epistemicType, discipline: d.discipline, domainId: S.form.domainId }, p = D.achar(f.domainId, lib.domains, tipoDoForm(f));
    if (!p) return '';
    const L = D.auditar(d, p);
    return '<div class="card"><h3>Regras do domínio: ' + esc(p.nome) + '</h3>' + (L.length ? L.map((x) => '<div class="find ' + (x.nivel === 'warn' ? 'warn' : 'info') + '">' + (x.nivel === 'warn' ? '⚠️' : 'ℹ️') + ' ' + esc(x.msg) + '</div>').join('') : '<p class="muted">O material atende às regras deste domínio.</p>') + '<p class="muted">São conferências por tipos de bloco e palavras. Não substituem a sua leitura.</p></div>';
  }

  /* ---------- Criar ---------- */
  function epistHintHtml(f) {
    const det = C.detectType(f.discipline);
    const manual = f.type && f.type !== 'auto' && C.EPISTEMIC[f.type];
    const eff = manual ? f.type : det;
    const msg = manual
      ? '<b>Epistemologia definida manualmente:</b> ' + esc(C.EPISTEMIC[eff].label) + (f.discipline ? ' <span class="muted">(sugestão automática pela disciplina seria ' + esc(C.EPISTEMIC[det].label.split(' (')[0]) + ')</span>' : '')
      : (f.discipline
        ? '<b>Detecção epistemológica inteligente:</b> para “' + esc(f.discipline) + '”, sugerimos <b>' + esc(C.EPISTEMIC[det].label) + '</b>: você pode alterar manualmente no seletor acima.'
        : '<b>Detecção epistemológica inteligente:</b> digite a disciplina para sugerir automaticamente o tipo de conhecimento (editável manualmente).');
    return msg + '<small>A <b>Psicologia Histórico-Cultural</b> fundamenta a organização pedagógica (mediação, ZDP), mas não substitui a epistemologia própria da disciplina.</small>';
  }
  function calibBodyHtml(f) {
    const cal = C.calibrateStage(f.level, f.stageOverride);
    return '<div class="calib-grid">' +
      '<div class="calib-cell"><b>Profundidade conceitual</b>' + esc(cal.profundidade) + '</div>' +
      '<div class="calib-cell"><b>Linguagem e registro</b>' + esc(cal.linguagem) + '</div>' +
      '<div class="calib-cell"><b>Exemplos</b>' + esc(cal.exemplos) + '</div>' +
      '<div class="calib-cell"><b>Complexidade das atividades</b>' + esc(cal.atividades) + '</div></div>';
  }
  /* ---------- Máquina de 7 estados explícitos do retorno da IA + Stepper único ---------- */
  const EXPORT_FORMAT_LABELS = {
    pdf: 'PDF',
    markdown: 'Markdown (.md)',
    json: 'JSON (.json)',
    'html-apostila': 'Apostila HTML',
    'html-visual': 'Apostila visual HTML',
    html: 'HTML',
    'slides-html': 'Slides HTML',
    pptx: 'PowerPoint (.pptx)',
    'banco-json': 'Banco de questões (.json)',
    'lista-html': 'Lista de exercícios (.html)',
  };
  function exportFormatLabel(fmt) {
    return EXPORT_FORMAT_LABELS[fmt] || (fmt ? String(fmt) : 'Documento');
  }
  const AI_STATES = [
    { id: 'pedido_preparado', label: 'Pedido preparado', icon: '📋', stage: 2, tone: 'ok', desc: 'Pedido gerado e salvo localmente. Revise ou copie para a ferramenta de IA escolhida.' },
    { id: 'execucao_externa', label: 'Execução externa', icon: '↗️', stage: 2, tone: 'warn', desc: 'A geração acontece fora do MathLab (ChatGPT, Gemini ou Claude). Retorne com o JSON completo.' },
    { id: 'resposta_recebida', label: 'Resposta recebida', icon: '📥', stage: 3, tone: 'ok', desc: 'Arquivo ou texto recebido no campo abaixo. Ainda não foi validado nem aprovado.' },
    { id: 'validacao_em_andamento', label: 'Validação em andamento', icon: '⏳', stage: 3, tone: 'warn', desc: 'Verificando estrutura JSON, contrato, critérios pedagógicos e integridade.' },
    { id: 'material_com_pendencias', label: 'Material com pendências', icon: '⚠️', stage: 3, tone: 'bad', desc: 'Há erros ou pendências que exigem correção antes da aprovação. Nenhum conteúdo foi descartado.' },
    { id: 'material_aprovado', label: 'Material aprovado', icon: '✅', stage: 4, tone: 'ok', desc: 'Sem falhas graves e validado explicitamente pelo professor (nome, data e hash íntegro).' },
    { id: 'documento_exportado', label: 'Documento exportado', icon: '📄', stage: 4, tone: 'ok', desc: 'Documento exportado com sucesso a partir da versão atual, com formato e rastreabilidade registrados.' },
  ];
  function deriveAiState() {
    if (S.aiBusy) return 'validacao_em_andamento';
    if (S.importError) return 'material_com_pendencias';
    if (S.draft && !S.isPreviewExample) {
      const rv = C.estadoRevisao(S.draft);
      if (S.draft.meta && S.draft.meta.lastExportedAt) return 'documento_exportado';
      if (rv.validado) return 'material_aprovado';
      const probs = C.problemasParaReparo(S.draft, avisosAtuais());
      if (probs.length) return 'material_com_pendencias';
      return 'resposta_recebida';
    }
    if (String(S.form.pasted || '').trim()) return 'resposta_recebida';
    if ((S.form.aiState === 'execucao_externa' || S.form.externalConfirmed) && S.form.lastPedido) return 'execucao_externa';
    if (S.form.lastPedido) return 'pedido_preparado';
    return '';
  }
  function exportBadgeText() {
    const meta = S.draft && S.draft.meta;
    if (!meta || !meta.lastExportedAt) return 'Documento exportado';
    if (meta.lastExportFormat === 'pdf' && meta.lastPdfExportedAt) return 'Documento exportado · PDF gerado';
    return 'Documento exportado · ' + exportFormatLabel(meta.lastExportFormat);
  }
  function heroCriar() {
    const aiId = deriveAiState();
    const aiObj = AI_STATES.find((x) => x.id === aiId);
    const st = aiObj ? aiObj.stage : 1;
    const activeLabel = aiId === 'documento_exportado' ? exportBadgeText() : (aiObj ? aiObj.label : 'Você está aqui');
    const passo = (n, t, sub) => '<li class="' + (st === n ? 'now' : st > n ? 'done' : '') + '"' + (st === n ? ' aria-current="step"' : '') + '><span class="n">' + (st > n ? '✓' : n) + '</span><span><strong>' + t + '</strong><small>' + (st === n ? activeLabel : sub) + '</small></span></li>';
    return '<ol class="cr-steps" aria-label="Progresso da criação da unidade">' +
      passo(1, 'Configurar unidade', '4 grupos progressivos') +
      passo(2, 'Gerar na IA externa', 'ChatGPT, Gemini ou Claude') +
      passo(3, 'Retorno e validação', 'Upload ou colagem JSON') +
      passo(4, 'Revisar e documentos', 'Revisão docente e exportação') + '</ol>';
  }
  function fluxoIaRetornoHtml(f) {
    const aiId = deriveAiState();
    const aiObj = AI_STATES.find((x) => x.id === aiId) || null;
    const curIdx = aiObj ? AI_STATES.indexOf(aiObj) : -1;
    const curr = window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum;
    const track = '<ol class="ai-state-track" aria-label="Estados do fluxo com IA externa">' + AI_STATES.map((st, idx) => {
      let cls = '';
      if (st.id === aiId) cls = st.id === 'material_com_pendencias' ? 'err' : 'now';
      else if (curIdx > idx && st.id !== 'material_com_pendencias') cls = 'done';
      return '<li class="' + cls + '"' + (st.id === aiId ? ' aria-current="step"' : '') + '><span>' + st.icon + '</span> ' + esc(st.label) + '</li>';
    }).join('') + '</ol>';
    const statusLabel = aiId === 'documento_exportado' ? exportBadgeText() : (aiObj ? aiObj.label : '');
    const statusPill = aiObj
      ? '<span class="pill ' + (aiObj.tone === 'bad' ? 'bad' : aiObj.tone === 'warn' ? 'warn' : 'ok') + '" id="aiStateBadge">' + aiObj.icon + ' ' + esc(statusLabel) + '</span>'
      : '<span class="pill" id="aiStateBadge">Aguardando geração do pedido</span>';
    const verMeta = '<p class="muted" style="margin:4px 0 0;font-size:.82rem">Contrato: <code>' + esc(C.SCHEMA) + '</code>' + (hasStructuredCurriculum(f.discipline) && curr ? ' · Cadastro curricular: <code>' + esc(curr.versaoCurricular || curr.versao) + '</code>' : '') + '</p>';
    const pedidoHtml = f.lastPedido
      ? '<div class="ai-panel"><h4>Pedido preparado (' + f.lastPedido.length + ' caracteres)</h4><div class="btns"><button class="b ghost sm" type="button" data-a="copyreq">📋 Copiar pedido novamente</button>' + (aiId === 'pedido_preparado' ? '<button class="b sm" type="button" data-a="gotoexternal">Confirmar ida para IA externa →</button>' : '') + '</div><details class="pedido-box"' + (aiId === 'pedido_preparado' ? ' open' : '') + '><summary>Ver rascunho completo do pedido salvo</summary><pre>' + esc(f.lastPedido) + '</pre></details></div>'
      : '';
    const extHtml = '<div class="ai-panel"><h4>Execução na IA externa (fora do MathLab)</h4><p class="muted" style="margin:0 0 8px">A geração do texto ocorre na ferramenta externa que você escolher. Cole o pedido copiado e traga de volta o bloco JSON completo.</p>' +
      '<div class="ext-links"><a class="b ghost sm" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Abrir ChatGPT ↗</a><a class="b ghost sm" href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer">Abrir Gemini ↗</a><a class="b ghost sm" href="https://claude.ai/" target="_blank" rel="noopener noreferrer">Abrir Claude ↗</a><button class="b sm" type="button" data-a="gotostep3">Já copiei o JSON, entregar resposta ↓</button></div></div>';
    const busyHtml = S.aiBusy ? '<div class="ai-busy" role="status" aria-live="polite">⏳ Validando JSON, estrutura pedagógica e metadados…</div>' : '';
    const errHtml = S.importError
      ? '<div id="importFeedback" class="import-error" role="alert"><b>Material com pendências: não foi possível importar</b><p>' + esc(S.importError) + '</p><p class="muted">Seu conteúdo, os objetivos curriculares e as configurações acima foram preservados. Corrija ou peça à IA externa para reenviar o JSON completo.</p><div class="btns"><button class="b ghost sm" type="button" data-a="copyimporterror">Copiar instrução de correção para a IA</button><button class="b ghost sm" type="button" data-a="clearimporterror">Fechar aviso</button></div></div>'
      : '';
    const expInfo = S.draft && S.draft.meta && S.draft.meta.lastExportedAt
      ? ' · Exportado em ' + esc(fmt(S.draft.meta.lastExportedAt)) + ' (' + esc(exportFormatLabel(S.draft.meta.lastExportFormat)) + ')'
      : '';
    const printInfo = S.draft && S.draft.meta && S.draft.meta.lastPrintRequestedAt
      ? ' · Impressão solicitada em ' + esc(fmt(S.draft.meta.lastPrintRequestedAt)) + ' (o navegador não confirma se o PDF foi salvo)'
      : '';
    const expErr = S.draft && S.draft.meta && S.draft.meta.lastExportError
      ? '<div class="find warn" role="alert">Última tentativa de exportação não concluída: ' + esc(S.draft.meta.lastExportError) + '</div>'
      : '';
    const draftBanner = (S.draft && !S.isPreviewExample)
      ? '<div class="ai-panel"><h4>Material ativo: “' + esc(S.draft.title) + '”</h4><p class="muted" style="margin:0 0 8px">' + esc(C.estadoRevisao(S.draft).texto) + expInfo + printInfo + '</p>' + expErr + '<div class="btns"><button class="b gold sm" type="button" data-a="tab" data-t="editor">Abrir no Editor</button><button class="b ghost sm" type="button" data-a="tab" data-t="auditoria">Abrir Auditoria e Revisão</button><button class="b ghost sm" type="button" data-a="tab" data-t="exportar">Documentos / Exportar</button></div></div>'
      : '';
    const retHtml = '<div class="ai-panel"><h4>Retorno do JSON e validação</h4>' +
      '<div class="dropzone" id="importDropzone"><p class="muted" style="margin:0 0 8px">Arraste um arquivo <code>.json</code> (até 5 MB) aqui ou selecione do seu dispositivo (mesma validação e avisos da colagem).</p><label class="b ghost sm" style="display:inline-flex;margin:0;cursor:pointer">📂 Escolher arquivo .json<input type="file" accept=".json,application/json" data-a="importfile" style="display:none"></label></div>' +
      '<label for="cr-pasted">Resposta JSON devolvida pela IA</label><textarea id="cr-pasted" data-form="pasted" rows="6"' + (S.importError ? ' aria-invalid="true" aria-describedby="importFeedback"' : '') + ' placeholder="Ou cole aqui a resposta completa devolvida pela IA…">' + esc(f.pasted) + '</textarea>' +
      busyHtml + errHtml +
      '<div class="btns"><button class="b" type="button" data-a="importjson"' + (S.aiBusy ? ' disabled aria-busy="true"' : '') + '>' + (S.aiBusy ? '⏳ Validando…' : 'Validar e importar material') + '</button></div></div>';
    return '<section class="card ai-flow-card" id="card-fluxo-ia" aria-labelledby="ai-flow-title">' +
      '<div class="ai-state-head"><div><h3 id="ai-flow-title" style="margin:0">Retorno e validação da IA externa</h3>' + verMeta + '</div>' + statusPill + '</div>' +
      '<p class="muted" style="margin:0 0 6px">' + esc(aiObj ? aiObj.desc : 'Preencha os grupos acima e clique em "Gerar pedido para a IA externa" para iniciar o ciclo.') + '</p>' +
      track + pedidoHtml + extHtml + retHtml + draftBanner + '</section>';
  }
  function estiloHtml(f) {
    const seg = (campo, val, itens, lblId) => '<div class="seg" role="radiogroup"' + (lblId ? ' aria-labelledby="' + lblId + '"' : '') + '>' + itens.map((x) => '<button type="button" role="radio" aria-checked="' + (val === x[0]) + '" class="' + (val === x[0] ? 'on' : '') + '" data-a="crset" data-c="' + campo + '" data-v="' + x[0] + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</div>';
    return '<div class="cr-estilo"><span id="cr-estilo-lbl" class="field-label">Tom textual da apostila</span>' +
      seg('estilo', f.estilo || 'equilibrado', [['ludico', 'Lúdico', 'Exemplos concretos do dia a dia'], ['equilibrado', 'Equilibrado', 'Claro e rigoroso'], ['academico', 'Acadêmico', 'Técnico e formal']], 'cr-estilo-lbl') +
      '<div style="margin-top:10px"><span id="cr-visual-lbl" class="field-label">Estilo visual (capa e miolo)</span>' +
      seg('interiorStyle', f.interiorStyle || 'editorial', [
        ['editorial', 'Editorial Clean', 'Visual sóbrio com emblema da área e caixas suaves'],
        ['ludico', 'Lúdico / HQ', 'Fundo creme, título com contorno e caixas numeradas'],
        ['caderno', 'Caderno ilustrado', 'Pauta azul, fonte manuscrita e ilustrações vetoriais automáticas']
      ], 'cr-visual-lbl') + '</div>' +
      '<div class="cr-estilo-linha"><div><span id="cr-pers-lbl" class="field-label">Personagem Prof. Alê</span>' +
      seg('personagem', f.personagem || 'nao', [['sim', 'Usar avatar', 'Caixa do autor, infográfico e balões (sem avatar na Capa Clean)'], ['nao', 'Sem personagem', 'Visual editorial limpo']], 'cr-pers-lbl') + '</div></div></div>';
  }
  const CURR_YEARS = [[6, '6º ano EF'], [7, '7º ano EF'], [8, '8º ano EF'], [9, '9º ano EF'], [10, '1ª série EM'], [11, '2ª série EM'], [12, '3ª série EM']];
  function hasStructuredCurriculum(disc) {
    const norm = String(disc || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return !!(window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum && /matem/.test(norm));
  }
  function selectedCurriculumObjs(f) {
    const curr = window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum;
    if (!curr || !Array.isArray(f.currObjIds) || !f.currObjIds.length) return [];
    const byId = new Map(curr.objetivos.map((o) => [o.id, o]));
    return f.currObjIds.map((id) => byId.get(id)).filter(Boolean);
  }
  function currBaseHtml(f) {
    const structured = hasStructuredCurriculum(f.discipline);
    const curr = window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum;
    if (structured && curr) {
      const anoSel = f.currAno || String(C.anoDoNivel(f.level) || '');
      const bimSel = String(f.currBim || '');
      const q = String(f.currBusca || '').trim().toLocaleLowerCase('pt-BR');
      const objs = curr.objetivos.filter((o) => {
        if (anoSel && String(o.ano) !== String(anoSel)) return false;
        if (bimSel && !(o.bimestres || [o.bimestre]).includes(Number(bimSel))) return false;
        if (!q) return true;
        return [o.id, o.localizador, o.descricao, ...(o.bnccCodigos || [])].join(' ').toLocaleLowerCase('pt-BR').includes(q);
      });
      const selObjs = selectedCurriculumObjs(f);
      const customNote = (f.currCustom && (f.currCustom.documento || f.currCustom.codigos || f.currCustom.habilidades))
        ? '<p class="muted" style="margin:6px 0 0">Seus dados curriculares de outra disciplina continuam preservados caso você troque a disciplina novamente.</p>' : '';
      return '<div class="cr-curr-box">' +
        '<div class="ae-heading"><span class="pill ok">Cadastro estruturado ativo</span><span class="pill">' + esc(curr.versaoCurricular || curr.versao) + '</span><span class="pill">Versão ' + esc(curr.versao) + '</span></div>' +
        '<p class="muted" style="margin:6px 0">Selecione os objetivos oficiais do Currículo Priorizado SP 2027. Os estados de rastreabilidade do crosswalk são preservados sem conversão automática.</p>' +
        '<div class="row">' +
          '<div><label for="cr-curr-ano">Segmento / Ano ou série</label><select id="cr-curr-ano" data-cur-form="currAno"><option value="">Todos os segmentos</option>' + CURR_YEARS.map(([y, l]) => '<option value="' + y + '"' + (String(anoSel) === String(y) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></div>' +
          '<div><label for="cr-curr-bim">Bimestre</label><select id="cr-curr-bim" data-cur-form="currBim"><option value="">Todos os bimestres</option>' + [1, 2, 3, 4].map((b) => '<option value="' + b + '"' + (bimSel === String(b) ? ' selected' : '') + '>' + b + 'º bimestre</option>').join('') + '</select></div>' +
          '<div><label for="cr-curr-busca">Filtrar objetivo ou BNCC</label><input id="cr-curr-busca" type="search" data-cur-form="currBusca" value="' + esc(f.currBusca || '') + '" placeholder="Ex.: EF07MA18, frações, OBJ-021"></div>' +
        '</div>' +
        (selObjs.length ? '<div class="cr-sel-chips" aria-label="Objetivos selecionados">' + selObjs.map((o) => '<span class="cr-chip"><span>' + esc(o.id) + ' · ' + esc((o.bnccCodigos || []).join(', ') || 'sem BNCC') + ' (' + esc(o.evidenciasBaselineMathLab.status) + ')</span><button type="button" data-a="crae_rm" data-id="' + esc(o.id) + '" aria-label="Remover objetivo ' + esc(o.id) + '">✕</button></span>').join('') + '</div>' : '<p class="muted" style="margin:8px 0 0">Nenhum objetivo selecionado ainda. Marque abaixo os objetivos desta unidade.</p>') +
        '<div class="cr-curr-list" role="region" aria-label="Objetivos do Currículo Priorizado 2027">' +
          (objs.length ? objs.slice(0, 20).map((o) => {
            const on = (f.currObjIds || []).includes(o.id);
            const st = o.evidenciasBaselineMathLab && o.evidenciasBaselineMathLab.status ? o.evidenciasBaselineMathLab.status : 'PENDENTE';
            const stCl = st === 'COBERTO' ? 'ok' : st === 'NÃO COBERTO' ? 'bad' : 'warn';
            return '<label class="cr-ae-opt' + (on ? ' sel' : '') + '"><input type="checkbox" data-a="crae_toggle" data-id="' + esc(o.id) + '"' + (on ? ' checked' : '') + '><span><span class="cr-ae-meta"><span class="pill">' + esc(o.id) + '</span><span class="pill">' + esc((o.bnccCodigos || []).join(', ') || 'Sem BNCC') + '</span><span class="pill ' + stCl + '">Crosswalk: ' + esc(st) + '</span></span>' + esc(o.descricao) + '</span></label>';
          }).join('') + (objs.length > 20 ? '<p class="muted">Mostrando 20 de ' + objs.length + ' objetivos. Filtre por ano, bimestre ou busca para localizar outros.</p>' : '')
          : '<p class="muted">Nenhum objetivo encontrado para esse filtro.</p>') +
        '</div>' + customNote + '</div>';
    }
    const cc = f.currCustom || {};
    const prevMathNote = (f.currObjIds && f.currObjIds.length)
      ? '<p class="muted" style="margin:6px 0 0">Os ' + f.currObjIds.length + ' objetivo(s) de Matemática selecionados anteriormente foram preservados caso volte para Matemática.</p>' : '';
    return '<div class="cr-curr-box">' +
      '<div class="ae-heading"><span class="pill warn">Base curricular configurável</span><span class="pill">Rastreabilidade autoral</span></div>' +
      '<p class="muted" style="margin:6px 0">' + (f.discipline ? 'Ainda não há cadastro estruturado embutido para “' + esc(f.discipline) + '”.' : 'Informe a disciplina acima (para Matemática, o cadastro SP 2027 ativa automaticamente).') + ' Preencha os campos curriculares abaixo para manter rastreabilidade no pedido.</p>' +
      '<div class="cr-id-grid">' +
        '<div><label for="cr-curr-doc">Documento curricular</label><input id="cr-curr-doc" data-curr-custom="documento" value="' + esc(cc.documento || '') + '" placeholder="Ex.: BNCC, Currículo Paulista, Ementa do curso"></div>' +
        '<div><label for="cr-curr-cod">Códigos / habilidades</label><input id="cr-curr-cod" data-curr-custom="codigos" value="' + esc(cc.codigos || '') + '" placeholder="Ex.: EF08HI04, EM13CHS102"></div>' +
        '<div class="span2"><label for="cr-curr-hab">Habilidades e objetos de conhecimento</label><textarea id="cr-curr-hab" data-curr-custom="habilidades" rows="2" placeholder="Descreva habilidades, objetos de conhecimento ou competências previstas…">' + esc(cc.habilidades || '') + '</textarea></div>' +
        '<div class="span2"><label for="cr-obj">Objetivos de aprendizagem</label><textarea id="cr-obj" data-form="objectives" rows="2" placeholder="O que o estudante deverá compreender e demonstrar ao final da unidade…">' + esc(f.objectives || '') + '</textarea></div>' +
        '<div class="span2"><label for="cr-curr-ref">Fonte de referência curricular / bibliográfica</label><input id="cr-curr-ref" data-curr-custom="fonte" value="' + esc(cc.fonte || '') + '" placeholder="Ex.: BNCC p. 424; Plano de Ensino 2027"></div>' +
      '</div>' + prevMathNote + '</div>';
  }
  function pedagogiaDuaHtml(f) {
    const DUA = window.MathLabDUA;
    const ativos = Array.isArray(f.duaDiretrizes) && f.duaDiretrizes.length ? f.duaDiretrizes : FORM_DEFAULTS.duaDiretrizes;
    let pillarsHtml = '';
    if (DUA && DUA.PRINCIPIOS && DUA.DIRETRIZES) {
      pillarsHtml = '<div class="dua-pillars">' + Object.keys(DUA.PRINCIPIOS).map((pk) => {
        const p = DUA.PRINCIPIOS[pk];
        return '<div class="dua-card"><b>' + esc(p.nome) + '</b>' + p.diretrizes.map((dNum) => {
          const d = DUA.DIRETRIZES[dNum];
          const checked = ativos.includes(String(dNum));
          return '<label><input type="checkbox" data-a="crdua_toggle" data-d="' + dNum + '"' + (checked ? ' checked' : '') + '><span>' + esc(d.nome) + '</span></label>';
        }).join('') + '</div>';
      }).join('') + '</div>';
    }
    return '<div class="ae-heading" style="margin-bottom:8px"><span class="pill ok">Psicologia Histórico-Cultural (PHC)</span><span class="pill ok">DUA 3.0 transversal (CAST)</span></div>' +
      '<p class="muted" style="margin:0 0 8px">A mediação histórico-cultural (ZDP, conceitos cotidianos → científicos) e o DUA 3.0 orientam planejamento, materiais, métodos e avaliações desde a concepção: não são opcionais nem restritos a exercícios.</p>' +
      pillarsHtml +
      '<label for="cr-dua-notas">Barreiras previstas e apoios planejados para a turma (opcional)</label><textarea id="cr-dua-notas" data-form="duaNotas" rows="2" placeholder="Ex.: vocabulário matemático novo, apoio visual na reta numérica, múltiplas formas de resposta…">' + esc(f.duaNotas || '') + '</textarea>' +
      '<div class="epist-hint" id="epistemicHint" aria-live="polite">' + epistHintHtml(f) + '</div>';
  }
  function resumoCriarHtml(f, selSecs) {
    const structured = hasStructuredCurriculum(f.discipline);
    const selObjs = structured ? selectedCurriculumObjs(f) : [];
    const curr = window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum;
    const cc = f.currCustom || {};
    const currSummary = structured
      ? (selObjs.length ? selObjs.length + ' objetivo(s) SP 2027 (' + selObjs.map((o) => o.id).join(', ') + ') · ' + esc(curr.versaoCurricular || curr.versao) : 'Matemática SP 2027 pronto (nenhum objetivo selecionado)')
      : ([cc.documento, cc.codigos].filter(Boolean).join(' · ') || 'Campos configuráveis (preencha no grupo 2)');
    const duaCount = (f.duaDiretrizes || FORM_DEFAULTS.duaDiretrizes).length;
    return '<aside class="cr-summary" aria-label="Resumo das configurações da unidade"><h3>Resumo da unidade</h3>' +
      '<dl class="cr-sum-dl">' +
        '<div><dt>Identificação</dt><dd>' + esc([f.discipline || 'Disciplina a informar', f.level || 'Etapa a informar'].join(' · ')) + '<br><span class="muted">' + esc(f.topic || 'Tema a informar') + ' · ' + esc(f.duration || '1 aula de 50 minutos') + '</span></dd></div>' +
        '<div><dt>Base curricular</dt><dd>' + currSummary + '</dd></div>' +
        '<div><dt>Arquitetura pedagógica</dt><dd>PHC + DUA 3.0 transversal (' + duaCount + '/9 diretrizes ativas)</dd></div>' +
        '<div><dt>Identidade editorial</dt><dd>' + esc(C.ESTILOS[f.estilo || 'equilibrado'][0]) + ' · ' + (f.personagem === 'sim' ? 'Com Prof. Alê' : 'Sem personagem') + ' · ' + selSecs.length + '/' + C.SECTION_CATALOG.length + ' seções</dd></div>' +
      '</dl>' +
      '<div class="cr-cta"><button class="b gold lg" type="button" data-a="copyreq">📋 Gerar pedido para a IA externa</button>' +
      '<button class="b ghost" type="button" data-a="tab" data-t="plano">🧭 Planejar por unidades</button>' +
      '<p class="muted" style="margin:2px 0 0;font-size:.82rem">Ação única: prepara e copia o pedido para você executar no ChatGPT, Gemini ou Claude.</p></div></aside>';
  }
  function buildCurricularAndDuaBlock(f) {
    const out = [];
    const structured = hasStructuredCurriculum(f.discipline);
    const curr = window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum;
    if (structured && curr) {
      const selObjs = selectedCurriculumObjs(f);
      if (selObjs.length) {
        out.push('Base curricular oficial vinculada (' + (curr.versaoCurricular || curr.versao) + '):');
        out.push('No JSON de retorno, inclua curriculum: {"curriculoId": "' + (curr.curriculoId || 'curr-sp-2027') + '", "versaoCurricular": "' + (curr.versaoCurricular || curr.versao) + '", "objetivoIds": [os ids abaixo]}.');
        selObjs.forEach((o) => {
          const st = o.evidenciasBaselineMathLab && o.evidenciasBaselineMathLab.status ? o.evidenciasBaselineMathLab.status : 'PENDENTE';
          out.push('  - [' + o.id + '] ' + o.descricao + ' | BNCC: ' + ((o.bnccCodigos || []).join(', ') || 'não publicada') + ' | Cobertura MathLab (snapshot 02/12/2026): ' + st + ' (não promover estado automaticamente).');
          const cw = (window.MathLabCurriculumData && window.MathLabCurriculumData.crosswalk) || {};
          (cw.correspondencias || []).filter((c) => c.mappedAEId === o.id).forEach((c) => out.push('      Sequência do Guia, p. ' + c.page + ', ' + c.lessonReference + ': rótulo impresso ' + c.printedAELabel + ' lido como ' + c.mappedAELabel + ' [' + c.mappingStatus + (c.mappingStatus === 'CONFIRMED' ? ', revisado em ' + c.reviewDate : ', não citar como referência oficial validada') + '].'));
          (cw.divergenciasNormativas || []).filter((d) => d.objetivoId === o.id).forEach((d) => out.push('      Divergência normativa aberta: ' + d.codigoDeclarado + (d.codigoApoioNaSequencia ? ' x ' + d.codigoApoioNaSequencia : '') + '. Manter o código da síntese.'));
        });
      }
    } else if (f.currCustom) {
      const cc = f.currCustom;
      const lines = [
        cc.documento ? '  - Documento curricular: ' + cc.documento : '',
        cc.codigos ? '  - Códigos/habilidades: ' + cc.codigos : '',
        cc.habilidades ? '  - Habilidades e objetos: ' + cc.habilidades : '',
        cc.fonte ? '  - Fonte de referência: ' + cc.fonte : ''
      ].filter(Boolean);
      if (lines.length) out.push('Base curricular configurada pelo professor (disciplina sem cadastro estruturado):\n' + lines.join('\n'));
    }
    const DUA = window.MathLabDUA;
    if (DUA && DUA.DIRETRIZES) {
      const ativos = (f.duaDiretrizes && f.duaDiretrizes.length ? f.duaDiretrizes : FORM_DEFAULTS.duaDiretrizes)
        .map((id) => DUA.DIRETRIZES[id] ? id + '. ' + DUA.DIRETRIZES[id].nome : '').filter(Boolean);
      if (ativos.length) out.push('DUA 3.0 transversal (aplicar ao planejamento, materiais, métodos e avaliações):\n  - ' + ativos.join('\n  - '));
      out.push('Decisões DUA verificáveis: em cada bloco de atividade, devolva dua.decisoes como lista de {"ponto": "2.2", "barreira": "...", "decisao": "...", "relacaoObjetivo": "..."}, com pontos que existam nas Diretrizes 3.0. Não preencha dua.revisaoProfessor: quem revisa é o professor.');
    }
    if (f.duaNotas && f.duaNotas.trim()) out.push('Barreiras previstas e apoios da turma: ' + f.duaNotas.trim());
    return out.join('\n\n');
  }
  function vCriar() {
    const f = S.form;
    const opt = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>';
    const selSecs = Array.isArray(f.sections) ? f.sections : C.PROFILE_SECTIONS.completo;
    return heroCriar() +
      '<div class="cr-layout"><div class="cr-groups">' +
      '<section class="cr-group" id="cr-grp-1" aria-labelledby="cr-h1"><div class="cr-group-head"><h2 id="cr-h1" class="cr-group-num"><span class="gn">1</span> Identificação da unidade</h2><span class="muted">O que você vai ensinar</span></div>' +
      '<div class="cr-id-grid">' +
        '<div><label for="cr-disc">Disciplina</label><input id="cr-disc" data-form="discipline" value="' + esc(f.discipline) + '" placeholder="Ex.: Matemática, História, Biologia…"></div>' +
        '<div><label for="cr-level">Etapa / ano ou série</label><input id="cr-level" data-form="level" value="' + esc(f.level) + '" placeholder="Ex.: 7º ano EF, 2ª série EM, Graduação…"></div>' +
        '<div class="span2"><label for="cr-topic">Tema da unidade</label><input id="cr-topic" data-form="topic" value="' + esc(f.topic) + '" placeholder="Ex.: Equações do 1º grau ou Revolução Francesa"></div>' +
        '<div class="span2"><label for="cr-dur">Duração / formato</label><input id="cr-dur" list="cr-dur-opts" data-form="duration" value="' + esc(f.duration) + '"><datalist id="cr-dur-opts"><option value="1 aula de 50 minutos"><option value="Sequência didática (2 a 4 aulas)"><option value="Unidade didática completa"></datalist></div>' +
      '</div></section>' +
      '<section class="cr-group" id="cr-grp-2" aria-labelledby="cr-h2"><div class="cr-group-head"><h2 id="cr-h2" class="cr-group-num"><span class="gn">2</span> Base curricular</h2><span class="muted">Rastreabilidade normativa</span></div>' +
      mrdStatusStripHtml('tela Criar') +
      currBaseHtml(f) + '</section>' +
      '<section class="cr-group" id="cr-grp-3" aria-labelledby="cr-h3"><div class="cr-group-head"><h2 id="cr-h3" class="cr-group-num"><span class="gn">3</span> Arquitetura pedagógica</h2><span class="muted">PHC + DUA 3.0 integrados</span></div>' +
      pedagogiaDuaHtml(f) + '</section>' +
      '<section class="cr-group" id="cr-grp-4" aria-labelledby="cr-h4"><div class="cr-group-head"><h2 id="cr-h4" class="cr-group-num"><span class="gn">4</span> Identidade editorial</h2><span class="muted">Estilo, personagem e estrutura</span></div>' +
      estiloHtml(f) +
      '<details class="personalizar"' + (S.persOpen ? ' open' : '') + '><summary><b>Personalizar apostila</b> <span class="muted">(opcional) · ' + esc(C.ESTILOS[f.estilo || 'equilibrado'][0]) + ' · ' + selSecs.length + ' de ' + C.SECTION_CATALOG.length + ' seções</span></summary><div class="pers-body">' +
      '<div class="row"><div><label for="cr-author">Autor</label><input id="cr-author" data-form="author" value="' + esc(f.author) + '" placeholder="Prof. Alê Barbosa"></div></div>' +
      '<div class="row"><div><label for="cr-type">Tipo de conhecimento (epistemologia)</label><select id="cr-type" data-form="type">' + opt('auto', 'Automático pela disciplina', f.type === 'auto') + Object.keys(C.EPISTEMIC).map((k) => opt(k, C.EPISTEMIC[k].label, f.type === k)).join('') + '</select></div>' +
      '<div><label for="cr-prof">Atalho de perfil (ajusta as seções abaixo)</label><select id="cr-prof" data-form="contentProfile">' + Object.keys(C.CONTENT_PROFILES).map((k) => opt(k, C.CONTENT_PROFILES[k], f.contentProfile === k)).join('') + '</select></div>' +
      '<div><label for="cr-reg">Registro de linguagem</label><select id="cr-reg" data-form="registro">' + Object.keys(C.REGISTROS).map((k) => opt(k, C.REGISTROS[k], f.registro === k)).join('') + '</select></div>' +
      '<div><label for="cr-dest">Destinatário</label><select id="cr-dest" data-form="destinatario">' + Object.keys(C.DESTINATARIOS).map((k) => opt(k, C.DESTINATARIOS[k], f.destinatario === k)).join('') + '</select></div>' +
      '<div><label for="cr-target">Salvar no projeto</label><select id="cr-target" data-form="target">' + opt('', '(criar projeto novo)', !f.target) + lib.projects.filter((p) => !p.archived).map((p) => opt(p.id, p.name, f.target === p.id)).join('') + '</select></div></div>' +
      '<div class="mod-wrap" id="modularSections"><div class="mod-head"><b>Seleção modular de seções (' + selSecs.length + ' de ' + C.SECTION_CATALOG.length + ' ativas)</b><span class="muted">Marque exatamente o que deseja incluir, sem modelo fechado</span></div>' +
      '<div class="mod-grid">' + C.SECTION_CATALOG.map((s) => '<label class="mod-item"><input type="checkbox" data-a="sectoggle" data-k="' + esc(s[0]) + '"' + (selSecs.includes(s[0]) ? ' checked' : '') + '> <span>' + esc(s[1]) + '</span></label>').join('') + '</div></div>' +
      '<div class="calib-box" id="stageCalibration"><div class="calib-head"><b>Calibração pedagógica automática por etapa</b><select id="cr-stage" data-form="stageOverride" aria-label="Calibração por etapa">' + opt('auto', 'Automático (' + C.calibrateStage(f.level, 'auto').label + ')', !f.stageOverride || f.stageOverride === 'auto') + Object.keys(C.STAGE_PROFILES).map((k) => opt(k, C.STAGE_PROFILES[k].label, f.stageOverride === k)).join('') + '</select></div><div id="stageCalibrationBody">' + calibBodyHtml(f) + '</div></div>' +
      (hasStructuredCurriculum(f.discipline) ? '<label for="cr-obj">Objetivos adicionais do professor (opcional)</label><textarea id="cr-obj" data-form="objectives" rows="2">' + esc(f.objectives) + '</textarea>' : '') +
      cardDominio() +
      cardFontes() +
      '</div></details></section></div>' +
      resumoCriarHtml(f, selSecs) + '</div>' +
      fluxoIaRetornoHtml(f) +
      '<div class="card"><h3>Outras opções</h3><div class="btns"><button class="b ghost" data-a="scaffold">Criar esqueleto offline (sem IA)</button><button class="b ghost" data-a="previewdemo">👁️ Ver exemplo completo (sem salvar)</button><button class="b ghost" data-a="demo">Salvar exemplo na Biblioteca</button></div><p class="muted">O esqueleto offline só monta a estrutura certa para o tipo de conhecimento, com marcadores [PREENCHER]. Ele não escreve conteúdo e a auditoria o reprova até você preencher.</p></div>';
  }

  /* ---------- Validação docente unificada (fonte única de verdade: d.revisao) ---------- */
  function revisaoDocenteCardHtml(d, rec) {
    if (!d.revisao) d.revisao = { aprovado: false, revisadoPor: '', data: '', hash: '' };
    const rv = C.estadoRevisao(d);
    const valVer = rv.desatualizada && rec && d.revisao && d.revisao.hash
      ? rec.versions.slice().reverse().find((v) => C.hashConteudo(v.data) === d.revisao.hash)
      : null;
    const deltaList = valVer ? C.diffMaterialBlocks(valVer.data, d) : [];
    return '<div class="card" id="card-revisao"><h3>Validação do professor</h3>' +
      '<p class="muted">Fonte única de revisão humana. A IA e a auditoria automática nunca validam. Se o conteúdo mudar depois, a validação fica desatualizada automaticamente. O código de integridade (hash) garante consistência do conteúdo desde a revisão, mas não comprova identidade nem constitui assinatura digital criptográfica.</p>' +
      '<p><span class="pill ' + (rv.validado ? 'ok' : 'warn') + '" id="revisao-estado">' + esc(rv.texto) + '</span>' + (d.revisao.nota ? ' <span class="muted">(' + esc(d.revisao.nota) + ')</span>' : '') + '</p>' +
      (rv.desatualizada && deltaList.length ? '<div class="btns"><button class="b ghost sm" type="button" data-a="togglediff">🔎 Ver o que mudou desde a validação (' + deltaList.length + ' alteração(ões))</button><button class="b gold sm" type="button" data-a="revalidatedelta">✓ Revalidar a partir do delta</button></div>' +
        (S.showDiff ? deltaList.map((ch) => '<div class="diff-box"><b>' + (ch.kind === 'added' ? '➕ Adicionado: ' : ch.kind === 'removed' ? '➖ Removido: ' : '✏️ Alterado: ') + esc(ch.label) + '</b><div class="diff-cols">' + (ch.before ? '<div class="diff-old"><b>Antes (validado)</b>\n' + esc(ch.before.slice(0, 600)) + '</div>' : '') + (ch.after ? '<div class="diff-new"><b>Agora (atual)</b>\n' + esc(ch.after.slice(0, 600)) + '</div>' : '') + '</div></div>').join('') : '') : '') +
      '<div class="row"><div><label for="f_revisao_revisadoPor">Quem revisou</label><input id="f_revisao_revisadoPor" data-f="revisao.revisadoPor" value="' + esc(d.revisao.revisadoPor || '') + '" placeholder="Nome do professor"></div>' +
      '<div><label><input type="checkbox" id="f_revisao_aprovado" data-f="revisao.aprovado"' + (d.revisao.aprovado ? ' checked' : '') + '> Revisei e valido este material</label>' + (d.revisao.data ? '<p class="muted">Data da validação: ' + esc(d.revisao.data) + '</p>' : '') + '</div></div></div>';
  }

  /* ---------- Gancho de aula no Editor (Fase 1) ---------- */
  function ganchoEditorHtml(b, i) {
    if (b.type !== 'problematizacao') return '';
    if (!b.gancho) {
      return '<div class="gancho-box"><h4>🎣 Gancho de aula</h4><p class="muted">Transforme esta problematização em abertura dinâmica: cena, aposta da turma, dados concretos, revelação separada e ponte para o conceito. Nos slides viram três momentos. Na apostila do aluno entra só a aposta, sem a resposta.</p>'
        + '<div class="btns"><button class="b gold sm" data-a="addgancho" data-i="' + i + '">+ Criar gancho neste bloco</button></div></div>';
    }
    const g = b.gancho, base = 'blocks.' + i + '.gancho.';
    const sel = (path, label, opcoes, atual) => '<div><label for="' + fid(path) + '">' + label + '</label><select id="' + fid(path) + '" data-f="' + path + '">'
      + Object.keys(opcoes).map((k) => '<option value="' + k + '"' + (atual === k ? ' selected' : '') + '>' + esc(opcoes[k]) + '</option>').join('') + '</select></div>';
    if (!g.visual) g.visual = { kind: 'nenhum', descricao: '', textoAlternativo: '', parametros: {} };
    if (!g.visual.parametros || typeof g.visual.parametros !== 'object') g.visual.parametros = {};
    if (C.ganchoParametrosPadrao) {
      const padrao = C.ganchoParametrosPadrao(g.visual.kind);
      Object.keys(padrao).forEach((k) => { if (g.visual.parametros[k] == null) g.visual.parametros[k] = padrao[k]; });
    }
    const par = g.visual.parametros, pbase = base + 'visual.parametros.';
    const numInp = (path, label, min, max, step) => '<div><label for="' + fid(path) + '">' + label + '</label>'
      + '<input id="' + fid(path) + '" type="number" inputmode="decimal" data-f="' + path + '" data-gancho-num="1" data-min="' + min + '" data-max="' + max + '" min="' + min + '" max="' + max + '" step="' + (step || 'any') + '" value="' + esc(get(path)) + '" aria-describedby="' + fid(path) + '_erro">'
      + '<p class="gancho-num-erro" id="' + fid(path) + '_erro" role="alert" hidden></p></div>';
    const itemBtns = (lista, k, max) => '<div class="btns">'
      + ((par[lista] || []).length < max ? '<button class="b ghost sm" data-a="addganchovisual" data-i="' + i + '" data-lista="' + lista + '">+ Adicionar</button>' : '')
      + ((par[lista] || []).length > 1 ? '<button class="b danger sm" data-a="rmganchovisual" data-i="' + i + '" data-lista="' + lista + '" data-k="' + k + '">Remover este</button>' : '')
      + '</div>';
    let visualParams = '';
    if (g.visual.kind === 'grafico-retas') {
      visualParams = '<fieldset class="gancho-params"><legend>Números do gráfico de retas</legend>'
        + '<p class="muted">Cada opção é uma reta: valor fixo mais taxa vezes a quantidade. A prévia abaixo atualiza ao sair do campo.</p>'
        + '<div class="row"><div>' + inp(pbase + 'rotuloX', 'Rótulo do eixo horizontal') + '</div><div>' + inp(pbase + 'rotuloY', 'Rótulo do eixo vertical') + '</div>'
        + numInp(pbase + 'xMax', 'Quantidade máxima no gráfico', 1, 10000, 1) + '</div>'
        + (par.linhas || []).map((l, k) => '<div class="gancho-param-item"><strong>Opção ' + (k + 1) + '</strong><div class="row"><div>'
          + inp(pbase + 'linhas.' + k + '.rotulo', 'Nome da opção') + '</div>'
          + numInp(pbase + 'linhas.' + k + '.fixo', 'Valor fixo inicial', -1000000, 1000000)
          + numInp(pbase + 'linhas.' + k + '.taxa', 'Taxa por unidade', -1000000, 1000000)
          + '</div>' + itemBtns('linhas', k, 4) + '</div>').join('')
        + '</fieldset>';
    } else if (g.visual.kind === 'barra-100') {
      visualParams = '<fieldset class="gancho-params"><legend>Números da barra de 100 blocos</legend>'
        + '<p class="muted">Cada etapa pinta de 0 a 100 blocos. A prévia abaixo atualiza ao sair do campo.</p>'
        + (par.etapas || []).map((e, k) => '<div class="gancho-param-item"><strong>Etapa ' + (k + 1) + '</strong><div class="row"><div>'
          + inp(pbase + 'etapas.' + k + '.rotulo', 'Nome da etapa') + '</div>'
          + numInp(pbase + 'etapas.' + k + '.valor', 'Blocos pintados, de 0 a 100', 0, 100)
          + '</div>' + itemBtns('etapas', k, 6) + '</div>').join('')
        + '</fieldset>';
    } else if (g.visual.kind === 'quadriculado') {
      visualParams = '<fieldset class="gancho-params"><legend>Números do desenho quadriculado</legend>'
        + '<p class="muted">Largura e altura em quadradinhos, de 1 a 60. A prévia abaixo atualiza ao sair do campo.</p>'
        + (par.retangulos || []).map((r, k) => '<div class="gancho-param-item"><strong>Figura ' + (k + 1) + '</strong><div class="row"><div>'
          + inp(pbase + 'retangulos.' + k + '.rotulo', 'Nome da figura') + '</div>'
          + numInp(pbase + 'retangulos.' + k + '.largura', 'Largura', 1, 60, 1)
          + numInp(pbase + 'retangulos.' + k + '.altura', 'Altura', 1, 60, 1)
          + '</div>' + itemBtns('retangulos', k, 4) + '</div>').join('')
        + '</fieldset>';
    } else if (g.visual.kind === 'svg') {
      visualParams = '<p class="muted">O SVG deste bloco é o visual da revelação: ele só aparece no terceiro slide e nas saídas do professor, nunca na apostila ou no livro do aluno. Cole ou edite o SVG no campo Figura SVG deste bloco.</p>';
    } else if (g.visual.kind === 'imagem') {
      visualParams = '<p class="muted">A imagem anexada a este bloco é o visual da revelação: ela não entra na apostila nem no livro do aluno. Anexe ou troque a imagem nos botões de figura deste bloco.</p>';
    }
    return '<div class="gancho-box"><h4>🎣 Gancho de aula <span class="pill ' + (g.status === 'aprovado' ? 'ok' : 'warn') + '">' + esc(C.GANCHO_STATUS[g.status] || g.status) + '</span></h4>'
      + '<div class="row">' + sel(base + 'tipo', 'Tipo de gancho', C.GANCHO_TIPOS, g.tipo)
      + sel(base + 'publico', 'Público e faixa etária', C.GANCHO_PUBLICOS, g.publico)
      + sel(base + 'status', 'Status editorial', C.GANCHO_STATUS, g.status)
      + '<div>' + inp(base + 'tempoMinutos', 'Tempo de condução (minutos)') + '</div></div>'
      + area(base + 'cena', 'Cena ou contexto (curto, reconhecível)', 3)
      + area(base + 'pergunta', 'Pergunta que a turma precisa responder', 2)
      + area(base + 'dados', 'Dados concretos, com unidades (Markdown simples)', 3)
      + area(base + 'opcoes', 'Opções de aposta (uma por linha)', 3, true)
      + '<div class="row">' + sel(base + 'visual.kind', 'Visual da revelação', C.GANCHO_VISUAIS, g.visual.kind)
      + '<div>' + inp(base + 'visual.descricao', 'Descrição do visual') + '</div></div>'
      + inp(base + 'visual.textoAlternativo', 'Texto alternativo do visual (acessibilidade)')
      + visualParams
      + '<div class="row"><div>' + inp(base + 'fonteDados', 'Fonte dos dados, com data se forem reais') + '</div>'
      + '<div><label><input type="checkbox" style="width:auto" data-f="' + base + 'dadosFicticios"' + (g.dadosFicticios ? ' checked' : '') + '> Dados fictícios, criados para esta aula</label></div></div>'
      + area(base + 'revelacao', 'Revelação (só depois da aposta; não vai para a apostila do aluno)', 3)
      + area(base + 'ponteConceito', 'Ponte para o conceito', 2)
      + area(base + 'erroAlvo', 'Erro alvo que o gancho expõe', 2)
      + area(base + 'conducao', 'Condução do professor', 2)
      + '<label><input type="checkbox" style="width:auto" data-f="' + base + 'gamificacao.ativa"' + (g.gamificacao.ativa ? ' checked' : '') + '> Gamificação ligada neste gancho</label>'
      + (g.gamificacao.ativa
        ? '<div class="row"><div>' + inp(base + 'gamificacao.modo', 'Modo de jogo') + '</div><div>' + inp(base + 'gamificacao.criterio', 'Critério de pontuação') + '</div></div>'
          + area(base + 'gamificacao.regras', 'Regras, em uma ou duas frases', 2)
        : '')
      + area(base + 'suporteDUA', 'Suporte DUA (leitura, cálculo, linguagem, participação)', 2)
      + '<details open><summary>Prévia do gancho</summary><div class="gancho-preview"><p class="gancho-preview-rotulo">Como o aluno vê na apostila:</p>' + C.ganchoHtml(b, 'estudante')
      + '<details class="gancho-docente"><summary>Como o professor vê, com revelação (toque para abrir)</summary>' + C.ganchoHtml(b, 'docente') + '</details></div></details>'
      + '<div class="btns"><button class="b danger sm" data-a="rmgancho" data-i="' + i + '">Remover o gancho deste bloco</button></div></div>';
  }
  function ganchosExemploHtml() {
    if (!C.ganchosExemplo) return '';
    const nomes = ['Função afim: dois planos de entregas', 'Porcentagem: 50% mais 50%', 'Área e perímetro: a mesma cerca'];
    return '<div class="gancho-box"><h4>🎣 Exemplos de gancho da Fase 1</h4><p class="muted">Três ganchos originais, editáveis e em rascunho, com dados fictícios. São a prova do motor: a biblioteca vai crescer com muitos modelos por faixa etária e público. Inserir um exemplo não apaga nada do seu material.</p><div class="btns">'
      + nomes.map((n, k) => '<button class="b ghost sm" data-a="addganchoexemplo" data-i="' + k + '">+ ' + esc(n) + '</button>').join('') + '</div></div>';
  }

  /* ---------- Editor ---------- */
  function folhaEditorHtml(b, i, d) {
    if (!FOLHA) return '';
    const recipe = b.illustration && b.illustration.recipe;
    const sugestao = FOLHA.sugerir({ title: b.title, topic: d.topic, discipline: d.discipline, content: b.content });
    if (!recipe) {
      return '<section class="ml-folha-editor" aria-label="Folha de Investigação do bloco ' + (i + 1) + '"><div class="ml-folha-head"><div><h4>🔎 Folha de Investigação</h4><p>Receita visual com parâmetros explícitos, desenho e conta coerentes na apostila.</p>'
        + (sugestao ? '<p class="pill warn">Sugestão por assunto: ' + esc(sugestao.titulo) + '. Quem escolhe é você.</p>' : '')
        + '</div></div><div class="btns">' + FOLHA.catalogo().map((r) => '<button class="b ghost sm" data-a="addfolha" data-i="' + i + '" data-kind="' + esc(r.kind) + '">Adicionar: ' + esc(r.titulo) + '</button>').join('') + '</div></section>';
    }
    const cat = FOLHA.catalogo();
    const rec = cat.find((r) => r.kind === recipe.kind);
    const erros = FOLHA.validar(recipe);
    const preview = FOLHA.renderizar(recipe, { perfil: 'estudante' });
    const paramHtml = rec ? rec.params.map((spec) => {
      const path = 'blocks.' + i + '.illustration.recipe.params.' + spec.id;
      const valor = recipe.params ? recipe.params[spec.id] : '';
      if (spec.tipo === 'escolha') return '<div><label for="' + fid(path) + '">' + esc(spec.rotulo) + '</label><select id="' + fid(path) + '" data-folha-field="' + path + '">' + spec.opcoes.map((op) => '<option value="' + esc(op) + '"' + (valor === op ? ' selected' : '') + '>' + esc(op) + '</option>').join('') + '</select></div>';
      const display = typeof valor === 'number' ? String(valor).replace('.', ',') : String(valor == null ? '' : valor);
      return '<div><label for="' + fid(path) + '">' + esc(spec.rotulo) + (spec.tipo !== 'texto' ? ' (' + esc(spec.min) + ' a ' + esc(spec.max) + ')' : '') + '</label><input id="' + fid(path) + '" data-folha-field="' + path + '" data-folha-tipo="' + spec.tipo + '" inputmode="decimal" value="' + esc(display) + '"></div>';
    }).join('') : '';
    const textField = (id, label, rows) => {
      const path = 'blocks.' + i + '.illustration.recipe.texts.' + id;
      return '<div><label for="' + fid(path) + '">' + label + '</label><textarea id="' + fid(path) + '" rows="' + rows + '" data-folha-field="' + path + '">' + esc(recipe.texts ? recipe.texts[id] : '') + '</textarea></div>';
    };
    return '<section class="ml-folha-editor" aria-label="Folha de Investigação do bloco ' + (i + 1) + '"><div class="ml-folha-head"><div><h4>🔎 Folha de Investigação</h4><p>Edite receita, contexto, parâmetros e textos. A prévia abaixo é a do aluno, sem resposta docente.</p></div>'
      + '<button class="b danger sm" data-a="rmfolha" data-i="' + i + '">Remover folha</button></div>'
      + (b.svg || b.image ? '<p class="pill warn">Este bloco também tem SVG ou imagem do professor. A folha é a representação principal; confira se não competem.</p>' : '')
      + '<div class="row"><div><label for="folha-kind-' + i + '">Receita visual</label><select id="folha-kind-' + i + '" data-a="trocarreceitafolha" data-i="' + i + '">' + cat.map((r) => '<option value="' + esc(r.kind) + '"' + (recipe.kind === r.kind ? ' selected' : '') + '>' + esc(r.titulo) + '</option>').join('') + (rec ? '' : '<option value="' + esc(recipe.kind) + '" selected>Receita desconhecida: ' + esc(recipe.kind) + '</option>') + '</select></div>'
      + (rec ? '<div><label for="folha-context-' + i + '">Contexto</label><select id="folha-context-' + i + '" data-a="trocarcontextofolha" data-i="' + i + '">' + rec.contexts.map((c) => '<option value="' + esc(c.id) + '"' + (recipe.context === c.id ? ' selected' : '') + '>' + esc(c.titulo) + '</option>').join('') + '</select></div>' : '')
      + '</div><div class="row">' + paramHtml + '</div>'
      + '<div class="row">' + textField('pergunta', 'Pergunta disparadora', 2) + textField('regraBolso', 'Regra de bolso', 2) + textField('erroComum', 'Erro comum', 2) + textField('desafio', 'Mini desafio', 2) + '</div>'
      + '<div class="row">' + textField('respostaDesafio', 'Resposta do desafio, só professor', 2) + textField('notaProfessor', 'Nota do professor, opcional', 2) + textField('textoAlternativo', 'Texto alternativo, deixe vazio para gerar dos dados', 3) + '</div>'
      + '<div id="folha-erros-' + i + '" role="status">' + (erros.length ? '<div class="ml-folha-erros"><strong>Corrija antes de revisar:</strong><ul>' + erros.map((e) => '<li>' + esc(e.mensagem) + '</li>').join('') + '</ul></div>' : '<p class="pill ok">Parâmetros válidos. Revise a folha abaixo para liberar o estudante.</p>') + '</div>'
      + '<h5>Prévia do aluno</h5><div class="ml-folha-preview" id="folha-preview-' + i + '">' + preview + '</div></section>';
  }
  function vEditor() {
    const d = S.draft, rec = mat();
    if (!d.revisao) d.revisao = { aprovado: false, revisadoPor: '', data: '', hash: '' };
    const bc = { exemplo: '#22a559', atividade: '#f28a1f', exercicios: '#7a4bd1', gabarito: '#1e6fd9', nota: '#d6453d', acessibilidade: '#0e8f8f', problematizacao: '#f2b705' };
    let h = '<div class="card"><div class="btns" style="justify-content:space-between"><h2 style="margin:0">' + esc(d.title) + ' ' + (S.dirty ? '<span class="dirty" id="dirtymark">● alterações não salvas</span>' : '<span class="pill ok" id="dirtymark">salvo</span>') + '</h2>' +
      '<div class="btns"><button class="b gold" data-a="save">💾 Salvar nova versão</button><button class="b ghost" data-a="prev">👁️ Prévia</button><button class="b ghost" data-a="vers">🕘 Versões (' + (rec ? rec.versions.length : 0) + ')</button></div></div>';
    if (S.showPrev) h += '<iframe class="pv" sandbox="" srcdoc="' + esc(C.toHTML(d)) + '"></iframe>';
    if (S.showVers && rec) h += '<h3>Versões</h3>' + rec.versions.slice().reverse().map((v, i) => '<div class="list-item"><div>' + fmt(v.at) + ', ' + esc(v.note || '') + ' ' + (v.vid === rec.cur ? '<span class="pill ok">atual</span>' : '') + ' ' + lvlPill(v.audit.level) + ' <span class="muted">nota ' + v.audit.score + '</span></div>' + (v.vid === rec.cur ? '' : '<button class="b ghost sm" data-a="restorever" data-v="' + v.vid + '">Restaurar como nova versão</button>') + '</div>').join('');
    h += '</div>';
    h += '<div class="card"><h3>Contexto do Conhecimento & Identificação</h3>' +
      '<div class="ctx-bar" aria-label="Resumo do contexto do conhecimento"><span class="pill">🧠 ' + esc(C.EPISTEMIC[d.epistemicType].label) + '</span><span class="pill">📘 Perfil: ' + esc(d.contentProfile || 'completo') + '</span><span class="pill">🗣️ ' + esc(d.registro || 'escolar') + '</span><span class="pill">👤 ' + esc(d.destinatario || 'estudante') + '</span><span class="pill ok">Psicologia Histórico-Cultural</span></div>' +
      '<div class="row"><div>' + inp('title', 'Título') + '</div><div>' + inp('author', 'Autor') + '</div><div>' + inp('discipline', 'Disciplina') + '</div><div>' + inp('level', 'Etapa de ensino') + '</div><div>' + inp('topic', 'Tema') + '</div><div>' + inp('duration', 'Duração') + '</div>' +
      '<div><label for="ed-epistemic">Tipo de conhecimento</label><select id="ed-epistemic" data-f="epistemicType">' + Object.keys(C.EPISTEMIC).map((k) => '<option value="' + k + '"' + (d.epistemicType === k ? ' selected' : '') + '>' + esc(C.EPISTEMIC[k].label) + '</option>').join('') + '</select></div>' +
      '<div><label for="ed-profile">Perfil do material</label><select id="ed-profile" data-f="contentProfile">' + Object.keys(C.CONTENT_PROFILES).map((k) => '<option value="' + k + '"' + (d.contentProfile === k ? ' selected' : '') + '>' + esc(C.CONTENT_PROFILES[k]) + '</option>').join('') + '</select></div>' +
      '<div><label for="ed-registro">Registro de linguagem</label><select id="ed-registro" data-f="registro">' + Object.keys(C.REGISTROS).map((k) => '<option value="' + k + '"' + ((d.registro || 'escolar') === k ? ' selected' : '') + '>' + esc(C.REGISTROS[k]) + '</option>').join('') + '</select></div>' +
      '<div><label for="ed-dest">Destinatário</label><select id="ed-dest" data-f="destinatario">' + Object.keys(C.DESTINATARIOS).map((k) => '<option value="' + k + '"' + ((d.destinatario || 'estudante') === k ? ' selected' : '') + '>' + esc(C.DESTINATARIOS[k]) + '</option>').join('') + '</select></div></div>' +
      area('objectives', 'Objetivos de aprendizagem (um por linha)', 4, true) + area('prerequisites', 'Conhecimentos prévios (um por linha)', 3, true) +
      '<label style="margin:12px 0 0;display:block"><input type="checkbox" style="width:auto" data-f="qrPlataforma"' + (d.qrPlataforma !== false ? ' checked' : '') + '> Cartão final com QR do MathLab</label>' +
      '<p class="muted" style="margin:4px 0 0">Fecha a apostila (estudante e docente), o slide final e o PowerPoint com o QR e o endereço mathlabeducação.com.br. Desmarque neste material quando não quiser o cartão, por exemplo numa prova. A escolha fica salva neste material.</p></div>';
    h += revisaoDocenteCardHtml(d, rec);
    h += '<div class="card" id="card-reparo"><h3>Conferência e reparo</h3><p class="muted">O ciclo de correção (pedir à IA, colar o JSON, auditar de novo e comparar) fica na barra de ações no topo desta página. Para revisar sem sair do Editor, use os botões dela.</p></div>';
    h += '<div class="card"><h3>Blocos do material</h3>' + d.blocks.map((b, i) => {
      const autoPreview = C.previewIllustration(b, d);
      const hasVisual = !!(b.svg || b.image || autoPreview || (b.illustration && b.illustration.recipe));
      const review = C.illustrationReviewStatus(b);
      const imagePreview = b.image ? '<div class="preview ml-block-image-preview">' + C.renderBlockImageHtml(b.image) + '</div>' : '';
      const visualActions = '<div class="btns"><button class="b ghost sm" data-a="copyblockvisual" data-i="' + i + '">Copiar prompt visual</button><label class="b ghost sm" style="display:inline-block;cursor:pointer">Anexar imagem<input type="file" accept="image/png,image/jpeg,image/webp" data-a="setblockimage" data-i="' + i + '" style="display:none"></label>' + (b.image ? '<button class="b danger sm" data-a="rmblockimage" data-i="' + i + '">Remover imagem</button>' : '') + '</div>';
      const reviewControls = hasVisual
        ? '<div class="ml-illustration-review ' + (review.reviewed ? 'reviewed' : review.stale ? 'stale' : 'pending') + '" style="padding:12px;border:1px solid ' + (review.reviewed ? '#15803d' : review.stale ? '#b45309' : '#94a3b8') + ';border-radius:10px;margin:12px 0;background:var(--surface,#f8fafc)"><strong>' + esc(review.label) + '</strong><div class="row"><div>' + inp('blocks.' + i + '.illustration.reviewedBy', 'Nome de quem revisou') + '</div><div class="btns"><button class="b sm" data-a="reviewillustration" data-i="' + i + '">' + (review.reviewed ? 'Atualizar revisão' : 'Registrar revisão') + '</button>' + (b.illustration.reviewed ? '<button class="b ghost sm" data-a="clearillustrationreview" data-i="' + i + '">Retirar revisão</button>' : '') + '</div></div><small>A revisão fica vinculada ao conteúdo, à figura, à composição e à versão do motor. Qualquer alteração relevante exige nova conferência.</small></div>'
        : '<p class="muted">A revisão docente ficará disponível quando este bloco tiver uma figura automática, SVG autoral ou imagem anexada.</p>';
      return '<div class="blk" style="border-left-color:' + (bc[b.type] || '#14264f') + '"><div class="head"><div><label for="ed-bt-' + i + '">Tipo</label><select id="ed-bt-' + i + '" data-f="blocks.' + i + '.type">' + Object.keys(C.BLOCK_TYPES).map((k) => '<option value="' + k + '"' + (b.type === k ? ' selected' : '') + '>' + C.BLOCK_TYPES[k][1] + ' ' + C.BLOCK_TYPES[k][0] + '</option>').join('') + '</select></div><div>' + inp('blocks.' + i + '.title', 'Título do bloco') + '</div>' +
      '<div class="btns"><button class="b ghost sm" data-a="bup" data-i="' + i + '" title="Subir" aria-label="Subir bloco ' + (i + 1) + '">↑</button><button class="b ghost sm" data-a="bdn" data-i="' + i + '" title="Descer" aria-label="Descer bloco ' + (i + 1) + '">↓</button><button class="b danger sm" data-a="bdel" data-i="' + i + '" title="Remover" aria-label="Remover bloco ' + (i + 1) + '">✕</button></div></div>' +
      ((b.type === 'atividade' || (b.mathlab && b.mathlab.moduloId)) && C.CATALOGO_MATHLAB ? '<div><label for="ed-mod-' + i + '">Módulo do MathLab deste bloco</label><select id="ed-mod-' + i + '" data-a="trocarmodulo" data-i="' + i + '" aria-label="Trocar o módulo do MathLab do bloco ' + (i + 1) + '"><option value="">(sem módulo)</option>' + C.CATALOGO_MATHLAB.MODULOS.map((m) => '<option value="' + esc(m.id) + '"' + (b.mathlab && b.mathlab.moduloId === m.id ? ' selected' : '') + '>' + esc(m.nome + ' (' + C.CATALOGO_MATHLAB.serieRotulo(m.ano) + ')') + '</option>').join('') + '</select><p class="muted">Trocar aqui atualiza o moduloId, a evidência esperada e o link do texto, sem apagar o bloco.</p>' + (b.mathlab && b.mathlab.sugestao && b.mathlab.sugestao.status === 'aprovado' ? '<p class="muted">Vínculo aprovado pelo professor (' + esc(b.mathlab.sugestao.criterio) + (b.mathlab.sugestao.aprovadoEm ? ', ' + esc(b.mathlab.sugestao.aprovadoEm) : '') + '): ' + esc(b.mathlab.sugestao.explicacao) + '</p>' : '') + '</div>' : '') +
      area('blocks.' + i + '.content', 'Conteúdo (Markdown simples: # título, **negrito**, listas, tabelas, $fórmula$)', 7) + ganchoEditorHtml(b, i) + folhaEditorHtml(b, i, d) +
      ((b.illustration && b.illustration.recipe) ? '' : '<div class="row ml-illustration-controls"><label><input type="checkbox" style="width:auto" data-f="blocks.' + i + '.illustration.enabled"' + (b.illustration.enabled !== false ? ' checked' : '') + '> Permitir ilustração automática neste bloco</label><div><label for="ml-layout-' + i + '">Composição visual</label><select id="ml-layout-' + i + '" data-f="blocks.' + i + '.illustration.layout"><option value="auto"' + (b.illustration.layout === 'auto' ? ' selected' : '') + '>Automática</option><option value="side"' + (b.illustration.layout === 'side' ? ' selected' : '') + '>Ao lado do texto</option><option value="stacked"' + (b.illustration.layout === 'stacked' ? ' selected' : '') + '>Abaixo do texto</option><option value="focus"' + (b.illustration.layout === 'focus' ? ' selected' : '') + '>Destaque central</option></select></div></div>') + autoPreview +
      (b.svg ? '<p class="muted">O SVG autoral deste bloco tem prioridade sobre a geração automática.</p>' : '') +
      '<details' + (b.svg ? ' open' : '') + '><summary>Figura SVG ' + (b.svg ? '(com figura)' : '(sem figura)') + '</summary><textarea rows="4" data-f="blocks.' + i + '.svg" aria-label="Código SVG do bloco ' + (i + 1) + '" placeholder="Cole aqui um SVG ou use “Inserir figura” abaixo">' + esc(b.svg) + '</textarea>' + (b.svg ? '<div class="preview">' + C.sanitizeSvg(b.svg) + '</div>' : '') + '</details>' +
      visualActions + imagePreview + (b.image ? inp('blocks.' + i + '.image.alt', 'Texto alternativo da imagem') : '') + reviewControls + '</div>';
    }).join('') +
      '<div class="btns"><select id="newtype" aria-label="Tipo do novo bloco" style="width:auto">' + Object.keys(C.BLOCK_TYPES).map((k) => '<option value="' + k + '">' + C.BLOCK_TYPES[k][0] + '</option>').join('') + '</select><button class="b" data-a="addblock">+ Adicionar bloco</button></div>' + ganchosExemploHtml() + fixacaoHtml(d) + '</div>';
    h += '<div class="card"><h3>Inserir figura (gerada offline)</h3><div class="row"><div><label for="vis-kind">Tipo de figura</label><select id="vis-kind" data-vis="kind">' + [['numberLine', 'Reta numérica'], ['timeline', 'Linha do tempo'], ['flow', 'Fluxograma'], ['conceptMap', 'Mapa conceitual']].map((x) => '<option value="' + x[0] + '"' + (S.vis.kind === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div><div><label for="vis-title">Título da figura</label><input id="vis-title" data-vis="title" value="' + esc(S.vis.title) + '"></div></div>' +
      '<label for="vis-text">Dados</label><textarea id="vis-text" data-vis="text" rows="4">' + esc(S.vis.text) + '</textarea><p class="muted" id="vishelp">' + visHelp(S.vis.kind) + '</p><div class="btns"><button class="b" data-a="addvis">+ Inserir como bloco visual</button></div></div>';
    h += '<div class="card"><h3>Referências</h3><p class="muted">Nunca invente referências. Marque o nível de acesso real: só "integral" se leu a obra inteira.</p>' + d.references.map((r, i) =>
      '<div class="blk"><div class="row"><div>' + inp('references.' + i + '.authors', 'Autor(es)') + '</div><div>' + inp('references.' + i + '.title', 'Título') + '</div><div>' + inp('references.' + i + '.year', 'Ano') + '</div><div>' + inp('references.' + i + '.venue', 'Periódico/editora') + '</div><div>' + inp('references.' + i + '.doi', 'DOI') + '</div><div>' + inp('references.' + i + '.url', 'URL') + '</div>' +
      '<div><label for="ed-ref-acc-' + i + '">Nível de acesso</label><select id="ed-ref-acc-' + i + '" data-f="references.' + i + '.accessLevel">' + ['integral', 'parcial', 'resumo', 'metadados', 'localizada', 'nao-verificado'].map((k) => '<option' + (r.accessLevel === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></div><div><label><input type="checkbox" style="width:auto" data-f="references.' + i + '.verified"' + (r.verified ? ' checked' : '') + '> verificada por mim</label></div></div><div class="btns"><button class="b danger sm" data-a="delref" data-i="' + i + '">Remover referência</button></div></div>').join('') +
      '<div class="btns"><button class="b ghost" data-a="addref">+ Adicionar referência</button></div>' + area('limitations', 'Limitações documentais (uma por linha)', 3, true) + '</div>';
    return h;
  }
  function visHelp(k) {
    return { numberLine: 'Formato: mínimo, máximo, saltoDe, saltoPor. Ex.: -6, 6, -2, 5 (deixe só "-6, 6" para reta sem salto).', timeline: 'Uma linha por evento: ano | descrição. Ex.: 1789 | Revolução Francesa', flow: 'Uma etapa por linha.', conceptMap: 'Primeira linha: tema central. Demais linhas: conceitos ligados a ele.' }[k];
  }
  function buildVis() {
    const t = S.vis.text.split('\n').map((x) => x.trim()).filter(Boolean), title = S.vis.title.trim();
    if (S.vis.kind === 'numberLine') { const n = (t[0] || '').split(/[,;\s]+/).map(Number); if (n.length < 2 || n.some(isNaN) || n[1] <= n[0]) return null; return C.VISUALS.numberLine({ min: n[0], max: n[1], jump: n.length >= 4 ? { from: n[2], by: n[3] } : null, title }); }
    if (S.vis.kind === 'timeline') { const ev = t.map((l) => { const [a, ...b] = l.split('|'); return { when: (a || '').trim(), label: b.join('|').trim() }; }).filter((e) => e.when && e.label); return ev.length >= 2 ? C.VISUALS.timeline({ events: ev, title }) : null; }
    if (S.vis.kind === 'flow') return t.length >= 2 ? C.VISUALS.flow({ steps: t, title }) : null;
    return t.length >= 3 ? C.VISUALS.conceptMap({ center: t[0], nodes: t.slice(1), title }) : null;
  }

  /* ---------- Apostila visual ---------- */
  function vPoster() {
    const d = S.draft, p = d.poster;
    if (!p) return '<div class="card empty"><h2>Este material ainda não tem apostila visual</h2><p>A apostila visual é o pôster de uma página com caixas numeradas, dicas e resumo.</p><button class="b gold" data-a="mkposter">Criar apostila visual</button></div>';
    const L = C.EPISTEMIC[d.epistemicType].labels;
    return '<div class="two"><div class="card"><h2>Capa Clean & Folha de Rosto</h2><p class="muted">A Capa Clean abre a apostila (título, subtítulo, logo, ilustração e autor; nunca leva foto do autor); a Folha de Rosto traz o mapa visual com caixas curtas (até 25 palavras).</p>' +
      '<label><input type="checkbox" style="width:auto" data-f="poster.coverClean"' + (p.coverClean !== false ? ' checked' : '') + '> Incluir Capa Editorial Clean (Página 1) antes da Folha de Rosto</label>' +
      '<label><input type="checkbox" style="width:auto" data-f="poster.showCharacter"' + (p.showCharacter ? ' checked' : '') + '> Usar personagem Professor Alê no material (capa com balão de fala, infográfico, caixas de destaque e prompts de arte)</label>' +
      (p.showCharacter ? '<label for="ps-charpose">Pose do personagem Professor Alê na capa</label><select id="ps-charpose" data-f="poster.characterPose">' + Object.keys(C.CHARACTER_POSES).map((k) => '<option value="' + k + '"' + ((p.characterPose || 'avatars/prof-ale_confiante.png') === k ? ' selected' : '') + '>' + esc(C.CHARACTER_POSES[k]) + '</option>').join('') + '</select>' : '') +
      '<label><input type="checkbox" style="width:auto" data-f="poster.openingInfographic"' + (p.openingInfographic ? ' checked' : '') + '> Incluir Infográfico de Abertura (sequência editorial em 4 camadas: Capa → Folha de Rosto → Infográfico → Miolo)</label>' +
      '<label for="ps-avatar">Foto do autor em “Sobre o Autor” (a capa nunca leva foto)</label><select id="ps-avatar" data-f="poster.avatarChoice">' + Object.keys(C.AVATAR_OPTIONS).map((k) => '<option value="' + k + '"' + ((p.avatarChoice || 'none') === k ? ' selected' : '') + '>' + esc(C.AVATAR_OPTIONS[k]) + '</option>').join('') + '</select>' +
      '<label for="ps-profale">Variação contextual do Professor Alê por disciplina (opcional para prompt de imagem)</label><select id="ps-profale" data-f="poster.profAleDiscipline"><option value="none"' + ((!p.profAleDiscipline || p.profAleDiscipline === 'none') ? ' selected' : '') + '>Padrão editorial limpo (sem personagem no prompt)</option>' + Object.keys(C.PROFESSOR_ALE_DISCIPLINE_LABELS).map((k) => '<option value="' + k + '"' + (p.profAleDiscipline === k ? ' selected' : '') + '>' + esc(C.PROFESSOR_ALE_DISCIPLINE_LABELS[k]) + ', ' + esc(C.PROFESSOR_ALE_IDENTITY.disciplines[k]) + '</option>').join('') + '</select>' +
      '<p class="muted" style="margin-top:4px;font-size:.82rem">Sugestão automática para “' + esc(d.discipline || 'Matemática') + '”: <b>' + esc(C.getProfessorAleContext(d.discipline).label) + '</b> (' + esc(C.getProfessorAleContext(d.discipline).visual) + ').</p>' +
      '<label for="ps-logo">Logo MathLab</label><select id="ps-logo" data-f="poster.logoChoice">' + Object.keys(C.LOGO_OPTIONS).map((k) => '<option value="' + k + '"' + ((p.logoChoice || 'logo-mathlab-clean.jpg') === k ? ' selected' : '') + '>' + esc(C.LOGO_OPTIONS[k]) + '</option>').join('') + '</select>' +
      '<label for="ps-theme">Tema de cores</label><select id="ps-theme" data-f="poster.theme">' + Object.keys(C.POSTER_THEMES).map((k) => '<option value="' + k + '"' + (p.theme === k ? ' selected' : '') + '>' + esc(C.POSTER_THEMES[k].nome) + '</option>').join('') + '</select>' +
      inp('poster.title', 'Título do pôster') + inp('poster.subtitle', 'Subtítulo') + inp('poster.author', 'Autor na capa', C.DEFAULT_AUTHOR) + inp('poster.videoTitle', 'Link de videoaula já publicada (título opcional)', 'Ex.: Aula em vídeo, Prof. Alê') + inp('poster.videoUrl', 'Endereço da videoaula já publicada (YouTube, Drive…, o MathLab não cria o vídeo)', 'https://youtube.com/...') + inp('poster.mascot', 'Elemento visual (descrição opcional para a IA de imagem)', 'Ex.: emblema geométrico ou diagrama próprio da disciplina') +
      '<h3>Caixas numeradas</h3>' + p.sections.map((s, i) => '<div class="blk"><div class="row"><div>' + inp('poster.sections.' + i + '.label', 'Rótulo ' + (i + 1), L[i] || '') + '</div><div>' + inp('poster.sections.' + i + '.title', 'Subtítulo (opcional)') + '</div></div>' + area('poster.sections.' + i + '.text', 'Texto', 3) + '<button class="b danger sm" data-a="delsec" data-i="' + i + '">Remover caixa</button></div>').join('') +
      (p.sections.length < 6 ? '<div class="btns"><button class="b ghost" data-a="addsec">+ Caixa numerada</button></div>' : '') +
      '<h3>Caixas extras</h3>' + inp('poster.goldTip', '💡 Dica de ouro') + inp('poster.didYouKnow', 'Você sabia?') + inp('poster.attention', '⚠️ Atenção aos detalhes') +
      '<h3>Faixa “Em resumo”</h3>' + p.summary.map((s, i) => '<div class="row"><div>' + inp('poster.summary.' + i + '.icon', 'Ícone (emoji)') + '</div><div>' + inp('poster.summary.' + i + '.label', 'Rótulo') + '</div><div>' + inp('poster.summary.' + i + '.text', 'Texto') + '</div><div><span class="muted" style="display:block;font-size:.82rem;margin:8px 0 3px">&nbsp;</span><button class="b danger sm" data-a="delsum" data-i="' + i + '" aria-label="Remover item ' + (i + 1) + ' do resumo">✕</button></div></div>').join('') +
      (p.summary.length < 5 ? '<div class="btns"><button class="b ghost" data-a="addsum">+ Item</button></div>' : '') + '</div>' +
      '<div><div class="card"><h3>Prévia (Capa Clean + Folha de Rosto)</h3><div id="posterPreview" class="preview">' + (p.coverClean !== false ? '<div style="margin-bottom:16px">' + C.renderCleanCover(d) + '</div>' : '') + C.renderPoster(p, d.author, d.epistemicType) + '</div></div>' +
      '<div class="card"><h3>' + (p.showCharacter ? 'Arte da capa com o Professor Alê (sem texto)' : 'Arte da capa (sem texto e sem pessoas)') + '</h3><p class="muted">A capa é montada pelo site, com título, subtítulo e autor em HTML, sem erro de letra. A IA desenha só a ilustração. Copie o prompt, gere no Gemini (Nano Banana) e traga o arquivo (PNG, JPEG ou WebP, até 3 MB).</p>' + (p.showCharacter ? '<div class="find ok" style="margin:8px 0">O personagem entra em uma pose e situação nova, seguindo a <a href="assets/identidade/ficha-oficial-personagem-prof-ale-v1.0.jpg" target="_blank" rel="noopener">ficha oficial</a>. <b>Anexe a ficha no Gemini junto com o prompt.</b> O balão de fala é desenhado pelo site, no canto superior direito, com o texto exato que você escolher abaixo.</div>' + inp('poster.balloons.capa', 'Fala do personagem na capa (balão)', C.balaoCapa(d)) : '') + '<div class="btns"><button class="b gold" data-a="copycover">Copiar prompt da arte da capa</button>' + (C.coverArtOk(p.coverArt) ? '<button class="b ghost" data-a="rmcoverart">Remover arte</button>' : '') + '</div><label class="b ghost" style="display:inline-block;margin:8px 0 0;cursor:pointer">Anexar arte da capa<input type="file" accept="image/png,image/jpeg,image/webp" data-a="setcoverart" style="display:none"></label>' + inp('poster.coverArtAlt', 'Texto alternativo da arte (descreva o que aparece)') + '<details><summary>Ver o prompt</summary><pre class="code">' + esc(C.buildCoverPrompt(d)) + '</pre></details></div>' +
      '<div class="card"><h3>Infográfico ilustrado com IA</h3><p class="muted">Copie o prompt, abra o Gemini (Nano Banana) e cole' + (p.showCharacter ? ', junto com a <a href="assets/identidade/ficha-oficial-personagem-prof-ale-v1.0.jpg" target="_blank" rel="noopener">ficha oficial do personagem</a>' : '') + '. O formato da imagem você escolhe no próprio app. IA de imagem às vezes erra letras: confira o texto na imagem. Depois anexe a imagem aqui para ela entrar na apostila, na página do Infográfico de Abertura. O pôster em HTML ao lado é sempre a versão exata.</p>' + (p.showCharacter ? inp('poster.balloons.infografico', 'Fala do personagem no infográfico (balão)', C.balaoInfo(d)) : '') + '<div class="btns"><button class="b gold" data-a="copyimg">Copiar prompt da imagem</button>' + (C.coverArtOk(p.infographicArt) ? '<button class="b ghost" data-a="rminfoart">Remover arte do infográfico</button>' : '') + '</div><label class="b ghost" style="display:inline-block;margin:8px 0 0;cursor:pointer">Anexar arte do infográfico<input type="file" accept="image/png,image/jpeg,image/webp" data-a="setinfoart" style="display:none"></label>' + (C.coverArtOk(p.infographicArt) ? inp('poster.infographicArtAlt', 'Texto alternativo do infográfico (descreva o que aparece)') + '<p class="muted">Arte anexada: ela aparece na apostila no lugar das caixas do Infográfico de Abertura. O texto das caixas continua disponível para leitor de tela.</p>' : '') + '<div class="btns"><button class="b ghost" data-a="dlposter">Baixar pôster (HTML)</button><button class="b ghost" data-a="printposter">Imprimir / PDF</button></div><details><summary>Ver o prompt</summary><pre class="code">' + esc(C.buildImagePrompt(d)) + '</pre></details></div></div></div>';
  }

  /* ---------- Auditoria ---------- */
  /* ---------- Ortografia pt-BR offline (motor compartilhado com o ScriptaLab) ---------- */
  const ORTO_KEY = 'mathlab.ortografia.ignorar';
  function ortoIgnorar() { try { return String(localStorage.getItem(ORTO_KEY) || ''); } catch (e) { return ''; } }
  function ortografiaCard() {
    const file = location.protocol === 'file:';
    return '<div class="card"><h3>Ortografia (offline)</h3>' +
      (file ? '<p class="muted">Este arquivo único offline não embute o dicionário (5,4 MB). A conferência de ortografia funciona na versão publicada (GitHub Pages) ou servindo a pasta com um servidor local.</p>'
        : '<p class="muted">Confere a grafia do texto com o dicionário pt-BR (VERO 3.2), sem enviar nada para fora. Só sinaliza: fórmulas, código e links ficam de fora. Pode apontar termos técnicos e nomes próprios como suspeitos; use a lista abaixo para ignorá-los.</p>' +
          '<label class="muted" for="ortoIgn">Palavras a ignorar (uma por linha ou separadas por vírgula)</label><textarea id="ortoIgn" rows="2" style="width:100%" placeholder="ex.: BNCC, mediação, Vigotski">' + esc(ortoIgnorar()) + '</textarea>' +
          '<div class="btns"><button class="b" data-a="ortografia">🔤 Conferir ortografia</button></div><div id="ortoOut" aria-live="polite"></div>') + '</div>';
  }
  let ortoMod = null, ortoChecker = null;
  async function ortografiaAcao() {
    const out = $('#ortoOut'); if (!out) return;
    const ign = ($('#ortoIgn') || {}).value || '';
    try { localStorage.setItem(ORTO_KEY, ign); } catch (e) { /* ignora */ }
    out.innerHTML = '<p class="muted">Carregando o dicionário (5,4 MB, só na primeira vez)…</p>';
    try {
      if (!ortoMod) ortoMod = await import('./ortografia.mjs');
      if (!ortoChecker) { const r = await fetch('assets/ortografia/pt-br.bloom'); if (!r.ok) throw new Error('HTTP ' + r.status); ortoChecker = ortoMod.createSpellChecker(new Uint8Array(await r.arrayBuffer())); }
      const lista = ign.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
      const ach = ortoMod.conferirOrtografiaMaterial(S.draft, ortoChecker, { ignorar: lista });
      out.innerHTML = ach.length
        ? '<p><b>' + ach.length + '</b> palavra(s) suspeita(s). Pode ser erro de grafia ou termo técnico/nome próprio.</p>' + ach.map((x) => '<div class="find warn">🔤 <b>' + esc(x.palavra) + '</b> · ' + esc(x.rotulo) + (x.sugestoes.length ? ' · talvez: ' + x.sugestoes.map(esc).join(', ') : '') + '<br><span class="muted">…' + esc(x.contexto) + '…</span></div>').join('')
        : '<p>Nenhuma palavra suspeita. Isso não garante ausência de erros: o dicionário não pega erro de uso (por exemplo, “mas” × “mais”).</p>';
    } catch (e) {
      out.innerHTML = '<p class="muted">Não foi possível carregar a conferência de ortografia (' + esc(e.message) + '). Ela precisa de http(s); no arquivo aberto direto do disco (file://) o navegador bloqueia.</p>';
    }
  }

  /* ---------- Revisão de português por regras (motor compartilhado com o ScriptaLab) ---------- */
  const PT_KEY = 'mathlab.revisaopt.registro';
  function revisaoPtCard() {
    const file = location.protocol === 'file:';
    let reg = 'didatico'; try { reg = localStorage.getItem(PT_KEY) === 'divulgacao' ? 'divulgacao' : 'didatico'; } catch (e) { /* ignora */ }
    return '<div class="card"><h3>Revisão de português (regras locais)</h3>' +
      (file ? '<p class="muted">Esta revisão funciona na versão publicada (GitHub Pages) ou servindo a pasta com um servidor local. No arquivo aberto direto do disco (file://) o navegador bloqueia os módulos.</p>'
        : '<p class="muted">Aponta crase, concordância, vícios de linguagem, coloquialismos, períodos longos, gerúndios em série e repetição próxima. Tudo no seu navegador, sem enviar nada. Só sinaliza: nada é trocado sozinho, e fórmulas, links e marcadores [F#] ficam de fora.</p>' +
          '<label class="muted" for="ptReg">Registro</label> <select id="ptReg"><option value="didatico"' + (reg === 'didatico' ? ' selected' : '') + '>Didático (apostila, aula)</option><option value="divulgacao"' + (reg === 'divulgacao' ? ' selected' : '') + '>Divulgação (público geral)</option></select> ' +
          '<div class="btns"><button class="b" data-a="revisarpt">📝 Revisar português</button></div><div id="ptOut" aria-live="polite"></div>') + '</div>';
  }
  let ortoModPt = null;
  async function revisarPtAcao() {
    const out = $('#ptOut'); if (!out) return;
    const reg = ($('#ptReg') || {}).value || 'didatico';
    try { localStorage.setItem(PT_KEY, reg); } catch (e) { /* ignora */ }
    try {
      if (!ortoModPt) ortoModPt = await import('./ortografia.mjs');
      const r = ortoModPt.revisarPortuguesMaterial(S.draft, { registro: reg });
      const ic = { erro: '⛔', aviso: '⚠️', estilo: 'ℹ️' }, cl = { erro: 'hard', aviso: 'warn', estilo: 'info' };
      out.innerHTML = r.resumo.total
        ? '<p><b>' + r.resumo.total + '</b> sinal(is): ' + r.resumo.erro + ' erro(s), ' + r.resumo.aviso + ' aviso(s), ' + r.resumo.estilo + ' de estilo' + (r.resumo.total > r.achados.length ? ' (mostrando os ' + r.achados.length + ' mais importantes)' : '') + '.</p>' +
          r.achados.map((x) => '<div class="find ' + cl[x.severidade] + '">' + ic[x.severidade] + ' <b>' + esc(x.trecho.trim() || '(espaço)') + '</b> · ' + esc(x.rotulo) + '<br><span class="muted">' + esc(x.msg) + (x.fix ? ' Sugestão: <b>' + esc(x.fix) + '</b>.' : '') + '<br>…' + esc(x.contexto) + '…</span></div>').join('')
        : '<p>Nenhum sinal encontrado pelas regras. Isso não garante texto perfeito: a revisão humana continua necessária.</p>';
    } catch (e) {
      out.innerHTML = '<p class="muted">Não foi possível carregar a revisão (' + esc(e.message) + '). Ela precisa de http(s) e de um navegador recente.</p>';
    }
  }

  function editorialAuditExtHtml(d) {
    const EA = window.MathLabEditorialAuditExt;
    if (!EA || !d) return '';
    const res = EA.auditarEditorial(d, { autorEsperado: d.author || C.DEFAULT_AUTHOR });
    const r = res.resumo || {};
    const ach = res.achados || [];
    const hum = Array.isArray(r.verificacoesHumanas) ? r.verificacoesHumanas : (EA.listarVerificacoesHumanas ? EA.listarVerificacoesHumanas() : []);
    const pagInfo = r.paginacaoRealVerificada
      ? 'Paginação real verificada no PDF renderizado.'
      : 'Paginação real ainda não disponível (somente estrutura lógica do JSON examinada).';
    const ocupInfo = r.ocupacaoVisualVerificada
      ? 'Ocupação visual verificada no PDF renderizado.'
      : 'EDA06 opera aqui como heurística textual sobre o JSON (ocupação visual real requer PDF renderizado).';
    const autoCard = '<div class="card" id="card-auditoria-editorial" style="border-left:5px solid ' + (r.bloqueantes ? 'var(--bad)' : r.avisos ? 'var(--warn)' : 'var(--ok)') + '">' +
      '<h3>Auditoria Editorial Estendida (EDA01–EDA09 · verificações automatizadas)</h3>' +
      '<p class="muted">' + (r.bloqueantes || 0) + ' bloqueante(s) · ' + (r.avisos || 0) + ' aviso(s) · ' + (r.pendencias || 0) + ' pendência(s) · ' + esc(pagInfo) + ' ' + esc(ocupInfo) + ' <b>Verificação automatizada não substitui nem declara aprovação editorial integral enquanto houver itens de revisão humana pendentes.</b></p>' +
      (ach.length
        ? ach.map((x) => '<div class="find ' + (x.nivel === 'bloqueante' ? 'hard' : x.nivel === 'aviso' ? 'warn' : 'info') + '">' + (x.nivel === 'bloqueante' ? '⛔' : x.nivel === 'aviso' ? '⚠️' : '⏳') + ' <b>' + esc(x.regra) + '</b> (' + esc(x.onde) + '): ' + esc(x.msg) + '</div>').join('')
        : '<div class="find ok">✅ Nenhum achado editorial automatizado (EDA01–EDA09). Prossiga com o checklist de revisão humana abaixo.</div>') +
      '</div>';
    const humCard = '<div class="card" id="card-revisao-humana">' +
      '<h3>Checklist de Revisão Humana (HUM01–HUM05 · julgamento docente obrigatório)</h3>' +
      '<p class="muted">As verificações abaixo dependem exclusivamente do julgamento pedagógico do professor e nunca são aprovadas automaticamente pelo sistema.</p>' +
      '<ul style="margin:6px 0 0 18px;padding:0">' + hum.map((h) => '<li style="margin-bottom:6px"><b>' + esc(h.id || h.codigo) + ': ' + esc(h.descricao) + ':</b> <span class="muted">' + esc(h.criterio || (Array.isArray(h.criterios) ? h.criterios.join(' ') : '')) + '</span></li>').join('') + '</ul></div>';
    return autoCard + humCard;
  }


  function scriptalabCard(){return '<div class="card"><h3>ScriptaLab: revisão textual completa</h3><p class="muted">Envie os blocos de texto ao ScriptaLab, escolha os serviços lá, aprove item a item e importe o pacote de revisão. Só o conteúdo dos blocos vai; validação humana nunca volta carregada.</p><div class="btns"><button class="b" data-a="dlscriptalab">Enviar ao ScriptaLab</button><label class="b ghost">Importar revisão ScriptaLab<input type="file" accept=".json,application/json" data-a="importscriptalab" hidden></label></div><div id="scriptalabOut" aria-live="polite"></div></div>';}
  function vAud() {
    const d = S.draft, rec = mat(), a = C.audit(d), rv = C.estadoRevisao(d);
    d.meta = d.meta || {};
    if (!d.meta.lastAuditedAt) d.meta.lastAuditedAt = new Date().toISOString();
    let v2Html = '';
    if (d._v2 && window.MathLabAuditV2) {
      const ach = window.MathLabAuditV2.auditar(d._v2, { final: rv.validado });
      const nb = ach.filter((x) => x.nivel === 'bloqueante').length;
      const np = ach.filter((x) => x.nivel === 'pendencia').length;
      v2Html = '<div class="card" style="border-left:5px solid ' + (nb ? 'var(--bad)' : 'var(--ok)') + '"><h3>Auditoria v2 (R01–R18 + Aritmética Racional Exata)</h3>' +
        '<p class="muted">' + nb + ' bloqueante(s) · ' + np + ' pendência(s) · ' + (ach.length - nb - np) + ' aviso(s)</p>' +
        (ach.length ? ach.map((x) => '<div class="find ' + (x.nivel === 'bloqueante' ? 'hard' : x.nivel === 'pendencia' ? 'warn' : 'info') + '">' + (x.nivel === 'bloqueante' ? '⛔' : x.nivel === 'pendencia' ? '⏳' : 'ℹ️') + ' <b>' + esc(x.regra) + '</b> (' + esc(x.onde) + '): ' + esc(x.msg) + '</div>').join('') : '<div class="find">✅ Nenhum achado na auditoria v2.</div>') + '</div>';
    }
    return '<div class="card"><h2>Auditoria de qualidade</h2><div style="display:flex;gap:24px;align-items:center;flex-wrap:wrap"><div><div class="score">' + a.score + '</div><span class="muted">de 100 · ' + a.words + ' palavras</span></div><div>' + lvlPill(a.level) + '<p class="muted" style="max-width:520px">' + esc(a.note) + '</p></div></div></div>' +
      v2Html +
      editorialAuditExtHtml(d) +
      (a.hard.length ? '<div class="card" style="border-color:var(--bad)"><h3 style="color:var(--bad)">Falhas graves (' + a.hard.length + ')</h3>' + a.hard.map((x) => '<div class="find hard">⛔ <b>' + esc(x.cat) + ':</b> ' + esc(x.msg) + '</div>').join('') + '</div>' : '') +
      dominioAud(d) +
      fonteAud(d) +
      '<div class="card"><h3>10 categorias</h3>' + a.categories.map((c) => '<div class="cat"><span>' + esc(c.name) + '</span><div class="bar"><i style="width:' + c.score * 10 + '%;background:' + (c.score >= 8 ? 'var(--ok)' : c.score >= 5 ? 'var(--warn)' : 'var(--bad)') + '"></i></div><b>' + c.score + '</b></div>' + c.findings.map((f) => '<div class="find ' + f.sev + '">' + (f.sev === 'hard' ? '⛔' : f.sev === 'warn' ? '⚠️' : 'ℹ️') + ' ' + esc(f.msg) + '</div>').join('')).join('') + '</div>' +
      revisaoDocenteCardHtml(d, rec) +
      revisaoPtCard() + ortografiaCard() + scriptalabCard();
  }

  /* ---------- Apostila completa ---------- */
  function vApostila() {
    const d = S.draft;
    const style = (d.poster && d.poster.interiorStyle) || 'editorial';
    let apostilaAluno = '', bloqueioAluno = '';
    try { apostilaAluno = C.toApostila(d, { perfil: 'estudante' }); } catch (e) { bloqueioAluno = e.message; }
    const pg = (apostilaAluno.match(/class="mlpage/g) || []).length;
    return '<div class="card"><h2>Apostila completa</h2><p class="muted">Capa Clean + Folha de Rosto + miolo em páginas A4 (' + pg + ' páginas neste material). O arquivo HTML baixado embute as imagens para funcionar offline. Para PDF, use “Imprimir / salvar PDF”.</p>' +
      '<div class="style-grid">' +
      '<button type="button" class="style-opt' + (style === 'editorial' ? ' on' : '') + '" data-a="setstyle" data-v="editorial"><b>📄 Editorial Clean (padrão)</b><small>Muda a capa e o miolo: visual sóbrio, cabeçalho com número da página, guia com emblema da área e caixas suaves.</small></button>' +
      '<button type="button" class="style-opt' + (style === 'ludico' ? ' on' : '') + '" data-a="setstyle" data-v="ludico"><b>🎨 Lúdico / HQ</b><small>Muda a capa e o miolo: fundo creme, título amarelo com contorno, caixas coloridas e numeradas, estilo pôster.</small></button>' +
      '<button type="button" class="style-opt' + (style === 'caderno' ? ' on' : '') + '" data-a="setstyle" data-v="caderno"><b>📓 Caderno ilustrado</b><small>Capa e miolo como página de caderno: pauta azul, fonte manuscrita, números em azul, termos grifados, caixas por função e ilustrações vetoriais automáticas de Matemática e padrões selecionados de Física, Química, Biologia e História, somente quando o conteúdo oferece evidência suficiente. Funciona offline.</small></button></div>' +
      (style === 'caderno' && d.poster ? '<label style="margin:8px 0;display:block"><input type="checkbox" style="width:auto" data-f="poster.cadernoSemPauta"' + (d.poster.cadernoSemPauta ? ' checked' : '') + '> Modo econômico sem linhas (remove as pautas na tela e no PDF para economizar tinta)</label>' : '') +
      (style === 'caderno' && d.poster ? '<label style="margin:8px 0;display:block"><input type="checkbox" style="width:auto" data-f="poster.illustrationsEnabled"' + (d.poster.illustrationsEnabled !== false ? ' checked' : '') + '> Ativar ilustrações pedagógicas automáticas (pode ser desativado bloco a bloco no Editor)</label><p class="muted">A prévia aparece junto ao bloco quando há correspondência segura. Um SVG autoral sempre prevalece.</p>' : '') +
      (d.poster ? '<label style="margin:8px 0;display:block"><input type="checkbox" style="width:auto" data-f="poster.openingInfographic"' + (d.poster.openingInfographic ? ' checked' : '') + '> Incluir Infográfico de Abertura (4 camadas: Capa → Folha de Rosto → Infográfico → Miolo)</label>' : '') +
      '<div class="btns"><button class="b gold" data-a="dlbook">📘 Apostila do Estudante (HTML)</button><button class="b" data-a="printbook">🖨️ Estudante: Imprimir / PDF</button></div>' +
      '<div class="btns" style="margin-top:4px"><button class="b" data-a="dlbookdoc">📗 Caderno do Professor (HTML)</button><button class="b ghost" data-a="printbookdoc">🖨️ Professor: Imprimir / PDF</button></div></div>' +
      (bloqueioAluno ? '<div class="card" role="alert" style="border-color:var(--bad)"><h3>Estudante bloqueado por revisão</h3><p>' + esc(bloqueioAluno) + '</p><p class="muted">Revise a Folha de Investigação no Editor. O Caderno do Professor continua disponível.</p></div>' : '<div class="card"><iframe id="bookFrame" title="Prévia da apostila do estudante" style="width:100%;height:78vh;border:0;border-radius:10px;background:#e9edf5" srcdoc="' + esc(apostilaAluno) + '"></iframe></div>');
  }

  /* ---------- Exportar (organizado por intenção — F-08) ---------- */
  function vExp() {
    const d = S.draft, svgs = d.blocks.map((b, i) => [b, i]).filter((x) => x[0].svg);
    return '<div class="card"><h2>Exportar material</h2><p class="muted">Escolha pelo objetivo de uso. Exporta o que está aberto no Editor agora.</p>' +
      '<div class="exp-group"><h3>🖨️ Para imprimir (entregar à turma)</h3>' +
      '<div class="exp-row"><div class="exp-meta"><b>Apostila do Estudante em A4</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Capa, folha de rosto, sumário e miolo sem gabarito, pronto para imprimir ou salvar em PDF.</span></div><div class="btns" style="margin:0"><button class="b gold sm" data-a="dlbook">📘 Estudante (HTML)</button><button class="b sm" data-a="printbook">🖨️ Estudante PDF</button></div></div>' +
      '<div class="exp-row"><div class="exp-meta"><b>Caderno do Professor em A4</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Versão completa com gabarito e notas didáticas para uso exclusivo do docente.</span></div><div class="btns" style="margin:0"><button class="b ghost sm" data-a="dlbookdoc">📗 Professor (HTML)</button><button class="b ghost sm" data-a="printbookdoc">🖨️ Professor PDF</button></div></div>' +
      '<div class="exp-row"><div class="exp-meta"><b>Material simples em página corrida</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Versão leve para impressão econômica sem capa em pôster.</span></div><div class="btns" style="margin:0"><button class="b ghost sm" data-a="dlhtml">📄 Baixar HTML</button><button class="b ghost sm" data-a="printall">🖨️ Imprimir</button></div></div>' +
      '<div class="exp-row"><div class="exp-meta"><b>PDF acessível marcado ou livro editorial (LaTeX/EPUB)</b> <span class="exp-badge cli">Requer programa no computador</span><br><span class="muted">PDF acessível: requer Node + Playwright (<code>npm run pdf</code>). Livro editorial via Pandoc/XeLaTeX: <b>atenção, o PDF gerado via LaTeX não é PDF/UA acessível para leitores de tela</b>; use a apostila ou o EPUB3 quando acessibilidade digital for prioridade.</span></div></div></div>' +
      '<div class="exp-group"><h3>📽️ Para projetar em sala</h3>' +
      '<div class="exp-row"><div class="exp-meta"><b>Apresentação PowerPoint (.pptx)</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Arquivo .pptx 16:9 editável para PowerPoint, LibreOffice Impress ou Google Slides (converte figuras SVG automaticamente).</span></div><div class="btns" style="margin:0"><button class="b gold sm" data-a="dlpptx">📊 Baixar PowerPoint (.pptx)</button><button class="b ghost sm" data-a="dlpptxgab">📊 .pptx com gabarito</button></div></div>' +
      '<div class="exp-row"><div class="exp-meta"><b>Apresentação em sala (slides interativos HTML)</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">HTML único offline com setas, índice (O) e tela cheia (F). Gabarito fora por padrão.</span></div><div class="btns" style="margin:0"><button class="b sm" data-a="openslides">▶️ Abrir apresentação</button><button class="b ghost sm" data-a="dlslides">🎞️ Sem gabarito</button><button class="b ghost sm" data-a="dlslidesgab">🎞️ Com gabarito</button></div></div>' +
      '<div class="exp-row"><div class="exp-meta"><b>Pôster visual de 1 página</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Mapa visual resumido para projetar ou afixar no mural da sala.</span></div><div class="btns" style="margin:0"><button class="b ghost sm" data-a="dlposter">🖼️ Baixar pôster</button></div></div></div>' +
      '<div class="exp-group"><h3>✏️ Para continuar editando e reaproveitar</h3>' +
      '<div class="exp-row"><div class="exp-meta"><b>Arquivo do material (para reimportar)</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Guarda blocos, objetivos, referências e imagens para reabrir aqui ou no App.</span></div><div class="btns" style="margin:0"><button class="b ghost sm" data-a="dljson">💾 Baixar arquivo do material</button><button class="b ghost sm" data-a="dlmd">📝 Baixar Markdown</button></div></div>' +
      '<div class="exp-row"><div class="exp-meta"><b>Banco de questões e lista de exercícios</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Extrai questões numeradas e habilidades BNCC já escritas no material (nunca inventa código).</span></div><div class="btns" style="margin:0"><button class="b ghost sm" data-a="dlbanco">🧮 Banco desta aula</button><button class="b ghost sm" data-a="dllista">📝 Lista de exercícios</button><button class="b ghost sm" data-a="dlbancolib">📚 Banco da biblioteca</button></div></div>' +
      (svgs.length ? '<div class="exp-row"><div class="exp-meta"><b>Figuras vetoriais individuais</b> <span class="exp-badge">Disponível neste navegador</span></div><div class="btns" style="margin:0">' + svgs.map((x) => '<button class="b ghost sm" data-a="dlsvg" data-i="' + x[1] + '">' + esc(x[0].title) + '.svg</button>').join('') + '</div></div>' : '') +
      '</div><details><summary>Detalhes técnicos</summary><p class="muted">Formato de intercâmbio: <code>' + C.SCHEMA + '</code>. Banco de questões: <code>' + C.BANK_SCHEMA + '</code>. Word (.docx) e PowerPoint (.pptx) ficam no App Node complementar.</p></details></div>';
  }

  /* ---------- Diário & Portfólio Docente ---------- */
  function saveDiario() { try { localStorage.setItem('mathlab.diario.v1', JSON.stringify(S.diario)); } catch (e) { /* ignora */ } }
  function savePort() { try { localStorage.setItem('mathlab.portfolio.cfg', JSON.stringify({ perfil: S.portPerfil || 'escolar', cfg: S.portCfg || null })); } catch (e) { /* ignora */ } }
  function loadPort() { try { const j = JSON.parse(localStorage.getItem('mathlab.portfolio.cfg') || 'null'); if (j) { S.portPerfil = j.perfil; S.portCfg = j.cfg; } } catch (e) { /* ignora */ } }
  function demoDiario() {
    return {
      schema_versao: 'diario.1', ano_letivo: new Date().getFullYear(), professor: C.DEFAULT_AUTHOR, escola: 'Escola MathLab', area: 'Matemática',
      periodos: [{ id: 'b1', nome: '1º bimestre', inicio: '2026-02-01', fim: '2026-04-30' }, { id: 'b2', nome: '2º bimestre', inicio: '2026-05-01', fim: '2026-07-15' }],
      turmas: [{ id: '6a', nome: '6º A', etapa: 'ef2', habilidades_previstas: ['EF06MA08', 'EF06MA11'] }],
      habilidades: [{ codigo: 'EF06MA08', descricao: 'Frações e suas representações', verificado: false }, { codigo: 'EF06MA11', descricao: 'Operações com números decimais', verificado: false }],
      entradas: [
        { id: 'e1', data: '2026-02-24', turma_id: '6a', periodo_id: 'b1', tipo: 'aula', tema: 'Frações: parte de um todo', habilidades: ['EF06MA08'], resumo: 'Construção de barras de papel para comparar frações.', destaque: true },
        { id: 'e2', data: '2026-04-14', turma_id: '6a', periodo_id: 'b1', tipo: 'retomada', tema: 'Retomada dos erros mais frequentes', habilidades: ['EF06MA08'], resumo: 'Correção coletiva com desenho antes do cálculo.', destaque: true, reflexao: 'Desenhar antes de calcular reduziu a soma de denominadores.' },
      ],
      avaliacoes: [
        { id: 'av1', data: '2026-03-24', turma_id: '6a', instrumento: 'prova', n_participantes: 28, itens: [{ item: 'Q1: fração de fração', habilidade: 'EF06MA08', acertos: 12, n: 28, erros_tipicos: [{ descricao: 'Somou numeradores e denominadores', contagem: 9 }] }], intervencao: 'Retomada com barras de papel (14/04).' },
      ],
    };
  }
  function portCfg(d) {
    const P = window.MathLabPortfolio;
    const perfil = P.PERFIS[S.portPerfil] ? S.portPerfil : (S.portCfg && P.PERFIS[S.portCfg.perfil] ? S.portCfg.perfil : 'escolar');
    if (!S.portCfg) return P.CFG_PADRAO(d, perfil);
    const cfg = Object.assign({}, S.portCfg, { perfil: perfil });
    if ((S.portCfg.perfil || 'escolar') !== perfil) delete cfg.secoes;
    if (!Array.isArray(cfg.periodos_ids) || !cfg.periodos_ids.length) cfg.periodos_ids = d.periodos.map((x) => x.id);
    return cfg;
  }
  function perfilSelectHtml(cfg) {
    const P = window.MathLabPortfolio;
    return '<div class="row" style="align-items:end"><div><label for="pf-perfil">Perfil do portfólio</label><select id="pf-perfil" data-a="portperfil">' +
      Object.keys(P.PERFIS).map((k) => '<option value="' + k + '"' + (cfg.perfil === k ? ' selected' : '') + '>' + esc(P.PERFIS[k].rotulo) + '</option>').join('') + '</select></div>' +
      '<div><label class="b ghost sm" style="display:inline-block;margin:0;cursor:pointer">Importar configuração (portfolio.json)<input type="file" accept=".json,application/json" data-a="importportcfg" style="display:none"></label>' +
      (S.portCfg ? ' <button class="b ghost sm" data-a="limparportcfg">Voltar ao padrão</button>' : '') + '</div></div>' +
      '<p class="muted">' + (cfg.perfil === 'processo_seletivo' ? 'Processo seletivo: trajetória, competências com evidências e até 3 práticas por turma. Peça para o Claude montar o portfolio.json com seus dados.' : cfg.perfil === 'pos_graduacao' ? 'Pós-graduação: fundamentação, questão de investigação e reflexão em cada prática. As referências são suas; o MathLab não cria citações.' : 'Portfólio escolar: cobertura curricular, linha do período, avaliações e evolução, para direção e coordenação.') +
      (cfg.perfil !== 'escolar' && !S.portCfg ? ' Sem o portfolio.json, as seções de trajetória, competências e fundamentação saem vazias e o gerador avisa.' : '') + '</p>';
  }
  function criarDiarioVazio() {
    const ano = new Date().getFullYear();
    return {
      schema_versao: 'diario.1',
      estrutura_versao: 'etapa1-captura-estruturada/1',
      ano_letivo: ano,
      professor: (S.form && S.form.author) || C.DEFAULT_AUTHOR,
      escola: '',
      area: (S.form && S.form.discipline) || '',
      periodos: [
        { id: 'b1', nome: '1º bimestre', inicio: ano + '-02-01', fim: ano + '-04-30' },
        { id: 'b2', nome: '2º bimestre', inicio: ano + '-05-01', fim: ano + '-07-15' },
        { id: 'b3', nome: '3º bimestre', inicio: ano + '-07-16', fim: ano + '-09-30' },
        { id: 'b4', nome: '4º bimestre', inicio: ano + '-10-01', fim: ano + '-12-20' }
      ],
      turmas: [{ id: 'turma-1', nome: 'Turma 1', etapa: 'ef2', habilidades_previstas: [] }],
      habilidades: [],
      entradas: [],
      avaliacoes: []
    };
  }
  function vDiario() {
    const P = window.MathLabPortfolio;
    if (!S._portLoaded) { S._portLoaded = true; loadPort(); }
    const betaNotice = '<div class="find warn" style="margin:0 0 12px"><b>Beta (em evolução):</b> faça backup antes de usar como registro oficial.</div>';
    if (!S.diario) {
      return '<div class="card empty">' + betaNotice + '<h2>Diário de Aula & Portfólio Docente <span class="beta-tag">Beta</span></h2><p>Registre aulas de forma estruturada (preparado para o Portfólio Docente 2027), sem preenchimento inventado, e gere o portfólio em A4 com privacidade garantida.</p>' +
        '<div class="btns" style="justify-content:center"><button class="b gold" type="button" data-a="novodiario">Iniciar diário real (em branco)</button><button class="b ghost" data-a="demodiario">Carregar exemplo de diário</button>' +
        '<label class="b ghost" style="display:inline-block;margin:0;cursor:pointer">Importar arquivo do diário<input type="file" accept=".json,application/json" data-a="importdiario" style="display:none"></label></div></div>';
    }
    const d = S.diario, cfg = portCfg(d), ach = P.verificar(d, cfg);
    const nb = ach.filter((x) => x.nivel === 'bloqueante').length;
    const htmlPort = nb ? '' : P.montarHtml(d, cfg);
    const svc = mrdSvc();
    const mrdRefs = svc ? svc.getSelectedReferences() : [];
    const bimAtual = bimLoad();
    const unidadeSug = S.form && S.form.topic ? S.form.topic : (bimAtual && bimAtual.fila && bimAtual.fila.pedidos && bimAtual.fila.pedidos[0] ? bimAtual.fila.pedidos[0].unidade : '');
    const mrdSug = mrdRefs.map((r) => r.title + (r.sectionTitle ? ' / ' + r.sectionTitle : '')).join('; ');
    const matSug = S.draft ? S.draft.title : '';
    return '<div class="card">' + betaNotice + '<div class="btns" style="justify-content:space-between"><h2 style="margin:0">Diário & Portfólio <span class="beta-tag">Beta</span> - ' + esc(d.professor || C.DEFAULT_AUTHOR) + '</h2>' +
      '<div class="btns"><button class="b ghost sm" data-a="dldiario">Baixar diario.json</button><label class="b ghost sm" style="display:inline-block;margin:0;cursor:pointer">Importar JSON<input type="file" accept=".json,application/json" data-a="importdiario" style="display:none"></label></div></div>' +
      '<p class="muted">' + d.turmas.length + ' turma(s) · ' + d.entradas.length + ' registro(s) · ' + (d.avaliacoes || []).length + ' avaliação(ões)</p>' +
      (ach.length ? '<div style="margin:8px 0">' + ach.map((x) => '<div class="find ' + (x.nivel === 'bloqueante' ? 'hard' : 'warn') + '"><b>' + esc(x.regra) + '</b>: ' + esc(x.msg) + '</div>').join('') + '</div>' : '') +
      perfilSelectHtml(cfg) +
      '<div class="btns"><button class="b gold" data-a="dlportfolio"' + (nb ? ' disabled' : '') + '>Baixar Portfólio (HTML)</button><button class="b" data-a="dlflipbook"' + (nb ? ' disabled' : '') + '>Baixar para folhear (flipbook)</button><button class="b" data-a="dlmural"' + (nb ? ' disabled' : '') + '>Baixar mural por turma</button><button class="b" data-a="printportfolio"' + (nb ? ' disabled' : '') + '>Imprimir / salvar PDF</button></div>' +
      '<p class="muted">Um registro, três vistas: documento, livro para folhear e mural por turma em colunas de bimestre. PDF acessível (marcado, com estrutura e marcadores): use <code>node tools/portfolio.mjs diario.json portfolio.json --pacote pasta</code>, que gera HTML, flipbook, mural e PDF juntos. O PDF do navegador (Imprimir) não garante a marcação para leitor de tela.</p></div>' +
      '<div class="card"><h3>Novo registro estruturado no diário</h3>' +
      '<p class="muted">Preencha apenas o que efetivamente ocorreu em aula. Campos deixados vazios permanecem vazios, sem geração automática.</p>' +
      '<div class="row">' +
        '<div><label for="dr-data">Data</label><input id="dr-data" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
        '<div><label for="dr-turma">Turma</label><select id="dr-turma">' + d.turmas.map((t) => '<option value="' + esc(t.id) + '">' + esc(t.nome) + '</option>').join('') + '</select></div>' +
        '<div><label for="dr-ano-escolar">Ano escolar</label><input id="dr-ano-escolar" value="' + esc((S.form && S.form.level) || '') + '" placeholder="Ex.: 6º ano EF"></div>' +
        '<div><label for="dr-comp">Componente curricular</label><input id="dr-comp" value="' + esc((S.form && S.form.discipline) || d.area || '') + '" placeholder="Ex.: Matemática"></div>' +
      '</div>' +
      '<div class="row">' +
        '<div><label for="dr-tipo">Tipo</label><select id="dr-tipo"><option value="aula">Aula</option><option value="retomada">Retomada</option><option value="avaliacao">Avaliação</option><option value="projeto">Projeto</option></select></div>' +
        '<div><label for="dr-unidade">Unidade ou planejamento relacionado</label><input id="dr-unidade" value="' + esc(unidadeSug) + '" placeholder="Ex.: Unidade 1 - Frações"></div>' +
        '<div><label for="dr-hab">Habilidades BNCC (vírgula)</label><input id="dr-hab" placeholder="Ex.: EF06MA08"></div>' +
        '<div><label for="dr-obj">Objetivos trabalhados (vírgula)</label><input id="dr-obj" placeholder="Ex.: OBJ-004, OBJ-005"></div>' +
      '</div>' +
      '<label for="dr-tema">Tema da aula</label><input id="dr-tema" placeholder="Ex.: Frações equivalentes na reta numérica">' +
      '<div class="row">' +
        '<div><label for="dr-atividades">Atividades realizadas</label><textarea id="dr-atividades" rows="2" placeholder="Descreva as atividades efetivamente conduzidas"></textarea></div>' +
        '<div><label for="dr-evidencias">Evidências de aprendizagem</label><textarea id="dr-evidencias" rows="2" placeholder="Registre produções, resoluções ou falas observadas"></textarea></div>' +
      '</div>' +
      '<div class="row">' +
        '<div><label for="dr-dificuldades">Dificuldades observadas</label><textarea id="dr-dificuldades" rows="2" placeholder="Opcional"></textarea></div>' +
        '<div><label for="dr-intervencoes">Intervenções pedagógicas</label><textarea id="dr-intervencoes" rows="2" placeholder="Opcional"></textarea></div>' +
      '</div>' +
      '<div class="row">' +
        '<div><label for="dr-encaminhamentos">Encaminhamentos</label><input id="dr-encaminhamentos" placeholder="Próximos passos ou retomadas"></div>' +
        '<div><label for="dr-materiais">Materiais utilizados</label><input id="dr-materiais" value="' + esc(matSug) + '" placeholder="Ex.: Apostila Unidade 1, slides"></div>' +
      '</div>' +
      '<label for="dr-mrd-plan">Referências MRD planejadas (contexto do planejamento, não registradas como uso efetivo)</label><input id="dr-mrd-plan" value="' + esc(mrdSug) + '" readonly placeholder="Nenhuma referência selecionada no planejamento">' +
      '<div class="row"><div><label for="dr-mrd-refs">Referências MRD efetivamente utilizadas em aula</label><input id="dr-mrd-refs" value="" placeholder="Preencha apenas as referências realmente utilizadas"></div>' +
      (mrdSug ? '<div class="btns" style="align-items:flex-end"><button class="b ghost sm" type="button" data-a="diariousarplanejadas">Confirmar uso das referências planejadas</button></div>' : '<div></div>') + '</div>' +
      '<label for="dr-refl">Observações reflexivas (opcional)</label><textarea id="dr-refl" rows="2"></textarea>' +
      '<div class="btns"><button class="b gold" data-a="adddiario">+ Adicionar ao diário</button></div></div>' +
      (d.entradas.length ? '<div class="card"><h3>Registros gravados (' + d.entradas.length + ')</h3>' + d.entradas.slice().reverse().slice(0, 10).map((en) => '<div class="list-item" style="display:block;padding:8px;margin:6px 0"><b>' + esc(en.data) + ' · ' + esc(en.tema) + '</b> <span class="pill">' + esc(en.tipo) + '</span>' + (en.unidade_relacionada ? ' <span class="muted">(' + esc(en.unidade_relacionada) + ')</span>' : '') + (en.resumo ? '<br><span class="muted">' + esc(en.resumo) + '</span>' : '') + '</div>').join('') + '</div>' : '') +
      (htmlPort ? '<div class="card"><h3>Prévia do Portfólio Docente (A4)</h3><iframe title="Prévia do portfólio" style="width:100%;height:72vh;border:0;border-radius:10px;background:#eef1f6" srcdoc="' + esc(htmlPort) + '"></iframe></div>' : '');
  }

  /* ---------- Ajuda (linguagem pedagógica + detalhes técnicos em <details> — F-07) ---------- */
  function vAjuda() {
    return '<div class="card steps"><h2>Como usar o MathLab</h2>' +
      '<div class="step"><b>1. Configure sua IA favorita (uma única vez):</b> use as instruções oficiais do MathLab no Gemini (Gem), no Claude (Skill) ou no ChatGPT (Custom GPT).</div>' +
      '<div class="step"><b>2. Monte o pedido em Criar:</b> escolha disciplina, etapa, tema e seções; copie o pedido e cole na IA.</div>' +
      '<div class="step"><b>3. Traga o material de volta:</b> importe o arquivo <code>.json</code> (por clique ou arrastar-e-soltar) ou cole a resposta no passo 3.</div>' +
      '<div class="step"><b>4. Revise, valide e exporte:</b> edite blocos, rode a Auditoria, valide como professor e escolha o formato certo para imprimir ou projetar.</div>' +
      '<div class="btns"><a class="b ghost" href="dist/mathlab-standalone.html" download="mathlab-standalone.html" style="text-decoration:none">⬇️ Baixar versão offline (arquivo único)</a></div>' +
      '<details><summary>Detalhes técnicos (arquivos de instrução, contrato e publicação)</summary><ul><li>Instruções para Gemini: <code>gemini/GEM_INSTRUCOES.md</code></li><li>Instruções para Claude: <code>skill/SKILL.md</code> (skill <code>mathlab-aulas-visuais</code>)</li><li>Instruções para ChatGPT: <code>chatgpt/CHATGPT_GPT_INSTRUCOES.md</code></li><li>Contrato de intercâmbio: <code>' + C.SCHEMA + '</code> (versão menor 2.1)</li><li>Publicação no GitHub Pages: workflow <code>.github/workflows/pages.yml</code></li></ul></details></div>' +
      '<div class="card"><h3>Privacidade e limites</h3><ul><li>Nenhum conteúdo seu sai do navegador: não há servidor nem conta.</li><li>A revisão automática por regras não substitui a validação do professor.</li><li>Seus projetos ficam guardados neste navegador: faça backup periódico na Biblioteca.</li></ul></div>';
  }

  /* ---------- helpers de importação por arquivo e exportação ---------- */
  const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
  function importJsonFile(f) {
    if (!f) return;
    if (!/\.json$/i.test(f.name || '') && f.type && !/json|text/.test(f.type)) {
      S.importError = 'Formato inválido: envie um arquivo .json gerado pela IA ou exportado pelo MathLab.';
      S.flowStep = 3;
      render();
      toast('Envie um arquivo .json gerado pela IA ou exportado pelo MathLab.', true);
      return;
    }
    if (typeof f.size === 'number' && f.size > MAX_IMPORT_BYTES) {
      S.importError = 'Arquivo muito grande (' + (f.size / (1024 * 1024)).toFixed(1) + ' MB). O limite para importação é 5 MB.';
      S.flowStep = 3;
      render();
      toast('Arquivo acima do limite de 5 MB.', true);
      return;
    }
    const rd = new FileReader();
    rd.onload = () => {
      S.form.pasted = String(rd.result || '');
      A.importjson();
    };
    rd.onerror = () => {
      S.importError = 'Não foi possível ler o arquivo selecionado. Tente selecionar novamente ou colar o JSON.';
      S.flowStep = 3;
      render();
      toast('Não foi possível ler o arquivo selecionado.', true);
    };
    rd.readAsText(f);
  }
  function markExported(format) {
    if (!S.draft) return;
    const fmtId = format || 'documento';
    const now = new Date().toISOString();
    S.draft.meta = S.draft.meta || {};
    S.draft.meta.lastExportedAt = now;
    S.draft.meta.lastExportFormat = fmtId;
    if (fmtId === 'pdf') S.draft.meta.lastPdfExportedAt = now;
    delete S.draft.meta.lastExportError;
    const hist = Array.isArray(S.draft.meta.exports) ? S.draft.meta.exports.slice(-19) : [];
    hist.push({ format: fmtId, at: now, pdfGenerated: fmtId === 'pdf' });
    S.draft.meta.exports = hist;
    S.form.aiState = 'documento_exportado';
    saveFormDraft();
    saveAutosaveNow();
  }
  function markPrintRequested() {
    if (!S.draft) return;
    const now = new Date().toISOString();
    S.draft.meta = S.draft.meta || {};
    S.draft.meta.lastPrintRequestedAt = now;
    S.draft.meta.printStatus = 'impressao_solicitada';
    delete S.draft.meta.lastExportError;
    const reqs = Array.isArray(S.draft.meta.printRequests) ? S.draft.meta.printRequests.slice(-19) : [];
    reqs.push({ at: now, mode: 'print_dialog', pdfConfirmed: false });
    S.draft.meta.printRequests = reqs;
    saveAutosaveNow();
  }
  async function exportPdf(htmlPromise, opts) {
    try {
      const html = await htmlPromise;
      if (S.draft) {
        S.draft.meta = S.draft.meta || {};
        S.draft.meta.lastPreparedPrintAt = new Date().toISOString();
        S.draft.meta.printStatus = 'documento_preparado';
      }
      const res = (opts && typeof opts.pdfGenerator === 'function')
        ? await opts.pdfGenerator(html, opts)
        : await printHTML(html, opts);
      if (res && res.ok && res.pdfConfirmed === true) {
        if (S.draft) S.draft.meta.printStatus = 'pdf_efetivamente_gerado';
        markExported('pdf');
        render();
        return { ok: true, status: 'pdf_efetivamente_gerado', format: 'pdf', pdfConfirmed: true, fileName: res.fileName || '' };
      }
      if (res && res.ok) {
        markPrintRequested();
        toast('Impressão solicitada no diálogo do navegador. O navegador não confirma se o arquivo PDF foi salvo.');
        render();
        return { ok: true, status: 'impressao_solicitada', mode: res.mode || 'print_dialog', pdfConfirmed: false };
      }
      const errMsg = (res && res.error) || 'Falha ao solicitar impressão/PDF.';
      if (S.draft) {
        S.draft.meta = S.draft.meta || {};
        S.draft.meta.printStatus = 'falha';
        S.draft.meta.lastExportError = errMsg;
      }
      toast(errMsg, true);
      render();
      return { ok: false, status: 'falha', cancelled: !!(res && res.cancelled), pdfConfirmed: false, error: errMsg };
    } catch (e) {
      const errMsg = (e && e.message) || 'Falha ao preparar documento para impressão/PDF.';
      if (S.draft) {
        S.draft.meta = S.draft.meta || {};
        S.draft.meta.printStatus = 'falha';
        S.draft.meta.lastExportError = errMsg;
      }
      toast(errMsg, true);
      render();
      return { ok: false, status: 'falha', pdfConfirmed: false, error: errMsg };
    }
  }
    function anexarArte(el, campo, campoAlt, prefixoAlt) {
    const f = el.files && el.files[0]; if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { toast('Use PNG, JPEG ou WebP.'); el.value = ''; return; }
    if (f.size > 3 * 1024 * 1024) { toast('A imagem passa de 3 MB. Exporte de novo em JPEG ou reduza a largura.'); el.value = ''; return; }
    const fr = new FileReader();
    fr.onload = () => {
      if (!C.coverArtOk(fr.result)) { toast('Não consegui ler essa imagem.'); return; }
      resizeCoverIfLarge(fr.result, f.size, (finalUrl, pct, resized) => {
        S.draft.poster[campo] = finalUrl;
        if (!S.draft.poster[campoAlt]) S.draft.poster[campoAlt] = prefixoAlt + (S.draft.topic || S.draft.title);
        if (campo === 'infographicArt') S.draft.poster.openingInfographic = true;
        S.dirty = true; scheduleAutosave(); render();
        if (resized) toast('Imagem grande (~' + pct + '% da cota de 5 MB) otimizada automaticamente para caber no navegador. Confira o texto alternativo.');
        else if (pct > 10) toast('Arte anexada (~' + pct + '% da cota de 5 MB do navegador). Faça backup periódico.', false);
        else toast('Arte anexada' + (campo === 'infographicArt' ? ' e Infográfico de Abertura ligado' : '') + '. Confira o texto alternativo.');
      });
    };
    fr.readAsDataURL(f);
  }
function anexarImagemBloco(el, index) {
    const file = el.files && el.files[0];
    const block = S.draft && S.draft.blocks && S.draft.blocks[index];
    if (!file || !block) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { toast('Use PNG, JPEG ou WebP.', true); el.value = ''; return; }
    if (file.size > 3 * 1024 * 1024) { toast('A imagem do bloco passa de 3 MB. Reduza a largura ou exporte em JPEG.', true); el.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => {
      resizeCoverIfLarge(reader.result, file.size, (finalUrl, pct, resized) => {
        const match = String(finalUrl).match(/^data:(image\/(?:png|jpeg|webp));base64,(.*)$/);
        if (!match) { toast('Não consegui interpretar a imagem anexada.', true); return; }
        const image = C.normalizeBridgeImage({ mime: match[1], data: match[2], alt: (block.image && block.image.alt) || block.title || 'Ilustração de apoio' });
        if (!image) { toast('A imagem não passou pela validação local.', true); return; }
        block.image = image;
        block.illustration.reviewed = false;
        block.illustration.reviewHash = '';
        S.dirty = true; scheduleAutosave(); render();
        toast(resized ? 'Imagem anexada e otimizada. Revise o texto alternativo e a adequação pedagógica.' : 'Imagem anexada. Revise o texto alternativo e a adequação pedagógica.', false);
      });
    };
    reader.onerror = () => toast('Falha ao ler a imagem do bloco.', true);
    reader.readAsDataURL(file);
    el.value = '';
  }

function resizeCoverIfLarge(dataUrl, rawSize, cb) {
    const pct = Math.round((rawSize / (5 * 1024 * 1024)) * 100);
    if (pct <= 10 || typeof Image !== 'function' || typeof document === 'undefined') {
      cb(dataUrl, pct, false);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const maxW = 1200;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * scale));
        cv.height = Math.max(1, Math.round(img.height * scale));
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        const out = cv.toDataURL('image/jpeg', 0.82);
        cb(out.length < dataUrl.length ? out : dataUrl, pct, out.length < dataUrl.length);
      } catch (e) { cb(dataUrl, pct, false); }
    };
    img.onerror = () => cb(dataUrl, pct, false);
    img.src = dataUrl;
  }


  function saveMotionMaterial(openSlides) {
    const m = S.motion, project = m.project;
    if (!project || !window.MathLabMotion) { toast('Valide um projeto Motion Lab antes de salvar.', true); return; }
    const svc = mrdSvc();
    const globalRefs = svc ? svc.getSelectedReferences() : [];
    const selected = motionSelectedMrd();
    const section = selected ? selected.sec : null;
    const directRef = selected ? [{
      exportSchema: 'mathlab.biblioteca-export/1',
      workId: selected.obra.id,
      title: selected.obra.titulo,
      bibliographicReference: selected.obra.referencia || null,
      year: selected.obra.anoPublicacao ?? null,
      publisher: selected.obra.editora || null,
      sectionTitle: section ? section.titulo : null,
      pages: section ? { start: section.paginaInicio ?? null, end: section.paginaFim ?? null } : null,
      declaredSkills: section && Array.isArray(section.habilidadesBncc) ? section.habilidadesBncc.slice() : [],
      note: 'Metadados de referência importados pelo professor. Não equivalem a validação curricular automática.'
    }] : [];
    const mergedRefs = [];
    const seenKeys = new Set();
    [...directRef, ...globalRefs].forEach((r) => {
      const k = (r.workId || '') + '::' + (r.sectionTitle || '');
      if (seenKeys.has(k)) return;
      seenKeys.add(k);
      mergedRefs.push(r);
    });
    const mrdReferences = mergedRefs;
    const result = window.MathLabMotion.toMaterial(project, { mrdReferences });
    if(!result.ok){toast(result.error||'Não foi possível converter o projeto em material.',true);return;}
    const material=result.material;
    material.meta=material.meta||{};
    material.meta.motionLab=Object.assign({},material.meta.motionLab,{renderStatus:m.runtime?'previewed':'not-rendered'});
    if(m.runtime) material.limitations=(material.limitations||[]).filter(x=>!/não executa nem renderiza a animação/i.test(x));
    const p=newProject(material.title,material.discipline,material.level);
    const rec=addMaterial(p,material,'Animação criada no MathLab Motion Lab 0.1.0');
    openMat(p.id,rec.id);
    if(openSlides){S.apres.fonte='aberto';S.apres.md='';S._apAuto=true;S.tab='apresentacao';render();toast('Material salvo. Slides abertos com os blocos e a referência à animação Motion Lab.',false);}
    else toast('Material salvo na Biblioteca e aberto no Editor.',false);
  }

  /* ---------- ações ---------- */
  const A = {

    motionPrompt: () => {
      const m=S.motion;
      ['title','discipline','level','topic','objective','duration','fps','width','height','mrdWork','mrdSection'].forEach(k=>{
        const el=$('#ml-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase()));
        if(el) m[k]=['duration','fps','width','height'].includes(k)?Number(el.value):el.value;
      });
      m.prompt=buildMotionPrompt(); saveMotionState(); render();
      toast('Pedido técnico preparado com o contexto curricular e as referências selecionadas.',false);
    },
    motionCopyPrompt: async () => {
      if(!S.motion.prompt){S.motion.prompt=buildMotionPrompt();saveMotionState();}
      toast((await copy(S.motion.prompt))?'Pedido Motion Lab copiado. Cole no ChatGPT, Gemini ou Claude.':'Não consegui copiar automaticamente.',false);
    },
    motionValidate: async () => {
      const m=S.motion, field=$('#ml-json'); if(field)m.json=field.value;
      const parsed=C.parseModelJson(m.json||'');
      if(!parsed.ok){m.project=null;saveMotionState();render();toast(parsed.error||'JSON inválido.',true);return;}
      if(!window.MathLabMotion){toast('Adaptador Motion Lab indisponível. Recarregue o MathLab.',true);return;}
      const result=window.MathLabMotion.validateProject(parsed.data);
      if(!result.valid){m.project=null;saveMotionState();render();const box=$('#motion-validation');if(box)box.innerHTML='<div class="find bad"><b>Projeto rejeitado pelo adaptador.</b><ul>'+result.errors.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>';toast('O projeto não passou pela validação local.',true);return;}
      m.project=parsed.data;saveMotionState();render();
      try {
        await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
        const module=await import('./motion-runtime.js');
        const canvas=$('#motion-preview');
        if(!canvas)throw new Error('Área de prévia não foi montada.');
        if(m.runtime)m.runtime.dispose();
        m.runtime=module.createMotionRuntime(canvas,m.project,{textTarget:$('#motion-equivalent')});
        m.runtime.controller.play();
        const box=$('#motion-validation');if(box)box.innerHTML='<span class="pill ok">Estrutura aceita pelo adaptador local · '+m.project.scenes.length+' cenas</span><p class="muted">A aprovação pedagógica e matemática continua sob responsabilidade do professor.</p>';
        toast('Projeto validado localmente e pré-visualização iniciada.',false);
      } catch(error) {
        const box=$('#motion-validation');if(box)box.innerHTML='<div class="find bad">Falha ao iniciar o renderer: '+esc(error.message)+'</div>';
        toast('Falha no renderer Motion Lab: '+error.message,true);
      }
    },
    motionPlay: () => { if(S.motion.runtime)S.motion.runtime.controller.play(); },
    motionPause: () => { if(S.motion.runtime)S.motion.runtime.controller.pause(); },
    motionSeek: (el) => { if(S.motion.runtime)S.motion.runtime.controller.seek(Number(el.value)); },
    motionSaveEditor: () => saveMotionMaterial(false),
    motionSaveSlides: () => saveMotionMaterial(true),

    group: (el) => { const g = GROUPS[el.dataset.g]; if (!g) return; if (!g.tabs.some((t) => t[0] === S.tab)) S.tab = g.tabs[0][0]; render(); },
    tab: (el) => { S.tab = el.dataset.t; render(); },
    bimsel: (el) => { const b = bimLoad(); b[el.dataset.k] = el.value; if (el.dataset.k === 'ano' || el.dataset.k === 'bimestre') b.res = null; bimPersist(); render(); },
    bimaddfonte: () => { const b = bimLoad(); if (!b.fn.trim()) { toast('Dê um nome à fonte.', true); return; } b.fontes.push({ nome: b.fn.trim(), tipo: b.ft, sumario: b.fs }); b.fn = ''; b.fs = ''; b.res = null; bimPersist(); render(); },
    bimdelfonte: (el) => { const b = bimLoad(); b.fontes.splice(Number(el.dataset.i), 1); bimPersist(); render(); },
    bimregistrarvalidacao: (el) => {
      const b = bimLoad(), P = window.MathLabPlanejamento;
      const [codigoObjetivo, obra, volume, secao] = String(el.dataset.chave || '').split('|').map(decodeURIComponent);
      const input = document.getElementById(el.dataset.just);
      const r = P.registrarValidacaoDocente(b.validacoesDocentes || [], { codigoObjetivo, obra, volume, secao, validadoPor: b.aprovPor, justificativa: input ? input.value : '' });
      if (!r.ok) { toast(r.error + ' Preencha “Professor responsável” no portão editorial e a justificativa.', true); return; }
      b.validacoesDocentes = r.validacoes; bimPersist(); render();
      toast('Validação docente registrada para ' + codigoObjetivo + '.', false);
    },
    bimrevogarvalidacao: (el) => {
      const b = bimLoad(), P = window.MathLabPlanejamento;
      const [codigoObjetivo, obra, volume, secao] = String(el.dataset.chave || '').split('|').map(decodeURIComponent);
      b.validacoesDocentes = P.revogarValidacaoDocente(b.validacoesDocentes || [], { codigoObjetivo, obra, volume, secao });
      bimPersist(); render();
      toast('Validação docente revogada para ' + codigoObjetivo + '; volta a pendente.', false);
    },
    bimcopy: async () => {
      const x = bimContexto(); if (!x.objetivos.length) { toast('Não há objetivos para este ano e bimestre.', true); return; }
      const txt = x.P.buildPlanoRequest({ ano: Number(x.b.ano), bimestre: Number(x.b.bimestre), objetivos: x.objetivos, fontes: x.fontes, mrdReferencias: x.mrdReferencias, cruzamentoMrd: x.cruzamentoMrd, maxAulas: x.b.maxAulas, minutosPorAula: x.b.min, versaoCurricular: x.versaoCurricular });
      toast((await copy(txt)) ? 'Pedido copiado com objetivos, referências MRD e evidências.' : 'Não consegui copiar automaticamente.', false);
    },
    bimvalidar: () => {
      const x = bimContexto(), p = x.P.parsePlano(x.b.resp);
      if (!p.ok) { x.b.res = { erro: p.error }; render(); return; }
      const maxAulas = x.P.limiteAulas(x.objetivos, x.b.maxAulas);
      const minutosPorAula = x.P.duracaoAula(x.b.min);
      const val = x.P.validarPlano(p.data, { objetivos: x.objetivos, fontes: x.fontes, maxAulas, minutosPorAula });
      x.b.res = Object.assign({ plano: p.data }, val);
      x.b.editorial = x.b.editorial ? x.P.editarPlanoEditorial(x.b.editorial, p.data, 'Nova conferência do plano') : x.P.criarEstadoEditorialPlano(p.data);
      bimPersist(); render();
    },
    bimaprovar: () => {
      const x = bimContexto();
      if (!x.b.res || !x.b.res.ok || !x.b.res.plano) { toast('Confira um plano válido antes de aprovar.', true); return; }
      const r = x.P.aprovarPlanoEditorial(x.b.editorial, Object.assign({}, x.contextoAtual, {
        plano: x.b.res.plano,
        aprovadoPor: x.b.aprovPor,
        observacao: x.b.motivoRev,
        validacao: x.b.res,
        cruzamentoMrd: x.cruzamentoMrd
      }));
      if (!r.ok) { toast(r.error, true); return; }
      x.b.editorial = r.estado; bimPersist(); render();
      toast('Plano aprovado por ' + r.estado.aprovadoPor + '. Portão editorial liberado para a fila de produção.', false);
    },
    bimdevolver: () => {
      const x = bimContexto();
      const r = x.P.devolverOuRejeitarPlano(x.b.editorial, { status: 'em_revisao', revisadoPor: x.b.aprovPor, motivo: x.b.motivoRev });
      x.b.editorial = r.estado; bimPersist(); render();
      toast('Plano devolvido para revisão.', false);
    },
    bimrejeitar: () => {
      const x = bimContexto();
      const r = x.P.devolverOuRejeitarPlano(x.b.editorial, { status: 'rejeitado', revisadoPor: x.b.aprovPor, motivo: x.b.motivoRev });
      x.b.editorial = r.estado; bimPersist(); render();
      toast('Plano rejeitado na conferência docente.', true);
    },
    bimgerarfila: () => {
      const x = bimContexto();
      const isolabVinculos = window.MathLabIsoLab && typeof window.MathLabIsoLab.vinculosAprovados === 'function' ? window.MathLabIsoLab.vinculosAprovados() : [];
      const r = x.P.gerarFilaProducao(x.b.editorial, {
        contextoAtual: x.contextoAtual,
        incluirVideoCurto: Boolean(window.MathLabVideo),
        motionDisponivel: Boolean(window.MathLabMotion),
        isolabVinculos
      });
      if (!r.ok) {
        if (x.b.editorial && x.b.editorial.status === 'aprovado') {
          x.b.editorial = x.P.invalidarAprovacaoPorContexto(x.b.editorial, r.error);
          bimPersist();
          render();
        }
        toast(r.error, true);
        return;
      }
      x.b.fila = r.fila; bimPersist(); render();
      toast('Fila de produção gerada: ' + r.fila.totalPedidos + ' pedido(s) organizado(s) por unidade.', false);
    },
    bimdlrastreio: () => {
      const x = bimContexto();
      const exp = x.P.exportarFilaProducaoJson(x.b.fila);
      if (!exp) { toast('Nenhuma fila de produção gerada.', true); return; }
      const blob = new Blob([JSON.stringify(exp, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'mathlab-fila-rastreabilidade-ano' + x.b.ano + '-b' + x.b.bimestre + '.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    bimabrirpedido: (el) => {
      const x = bimContexto(), ped = x.b.fila && x.b.fila.pedidos ? x.b.fila.pedidos.find((p) => p.id === el.dataset.id) : null;
      if (!ped) return;
      if (ped.tipoMaterial === 'slides' || ped.tipoMaterial === 'apresentacao_unidade' || ped.tipoMaterial === 'video_curto') {
        S.tab = ped.tipoMaterial === 'video_curto' ? 'apresentacao' : 'apresentacao';
        render();
        toast('Pedido ' + ped.id + ' (' + ped.tipoRotulo + ') aberto para produção.', false);
        return;
      }
      S.form.discipline = 'Matemática';
      S.form.currAno = String(x.b.ano);
      S.form.currBim = String(x.b.bimestre);
      S.form.topic = ped.unidade;
      S.form.currObjIds = (ped.objetivosCurriculares || []).slice();
      saveFormDraft(); S.tab = 'criar'; render();
      toast('Pedido ' + ped.id + ' carregado na tela Criar com objetivos e referências preservados.', false);
    },
    downloadcurriculum: () => {
      const data = window.MathLabCurriculumData;
      if (!data) { toast('A matriz curricular não foi carregada.', true); return; }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'mathlab-curriculo-sp-2027-evidencias.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    // atalho da tela Revisar: abre a aba Apresentação já com o material aberto e leva até o cartão de vídeo
    vidabrir: () => {
      if (S.draft) S.apres.fonte = 'aberto';
      S.apres.vid.res = null; apresPersist(); S.tab = 'apresentacao'; render();
      const c = document.getElementById('vid-card');
      if (c) { c.scrollIntoView({ block: 'start' }); try { c.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }
    },
    restoreautosave: () => {
      const pending = readPendingAutosave();
      if (!pending || !pending.draft) { clearAutosave(); render(); return; }
      S.pid = pending.pid || null;
      S.mid = pending.mid || null;
      S.isPreviewExample = false;
      S.draft = C.normalize(pending.draft);
      S.dirty = true;
      S.tab = 'editor';
      clearAutosave();
      render();
      toast('Rascunho recuperado. Clique em "Salvar nova versão" para fixar na Biblioteca.');
    },
    discardautosave: () => {
      clearAutosave();
      render();
      toast('Rascunho descartado.');
    },
    previewdemo: () => {
      if (S.dirty && !S.isPreviewExample && !confirm('Há alterações não salvas no material aberto. Abrir o exemplo assim mesmo?')) return;
      S.pid = null; S.mid = null; S.isPreviewExample = true; S.draft = C.clone(C.demo()); S.dirty = false; S.tab = 'editor'; render();
      toast('Exemplo completo de Matemática aberto em modo prévia (sua Biblioteca não foi alterada).');
    },
    previewdemohist: () => {
      if (S.dirty && !S.isPreviewExample && !confirm('Há alterações não salvas no material aberto. Abrir o exemplo assim mesmo?')) return;
      S.pid = null; S.mid = null; S.isPreviewExample = true; S.draft = C.clone(C.demoHistoria()); S.dirty = false; S.tab = 'editor'; render();
      toast('Exemplo completo de História aberto em modo prévia (sua Biblioteca não foi alterada).');
    },
    importfile: (el) => { const f = el.files && el.files[0]; if (f) importJsonFile(f); el.value = ''; },
    togglediff: () => { S.showDiff = !S.showDiff; render(); },
    revalidatedelta: () => {
      if (!S.draft) return;
      const quem = (S.draft.revisao && S.draft.revisao.revisadoPor || '').trim();
      if (!quem) { toast('Informe o nome em "Quem revisou" antes de revalidar.', true); const el = $('#f_revisao_revisadoPor'); if (el) el.focus(); return; }
      const today = new Date().toISOString().slice(0, 10);
      S.draft.revisao = Object.assign({}, S.draft.revisao, {
        aprovado: true,
        revisadoPor: quem,
        data: today,
        hash: C.hashConteudo(S.draft),
        nota: 'revisão do delta de ' + today
      });
      S.showDiff = false;
      S.dirty = true;
      saveDraft();
      toast('Material revalidado a partir do delta (' + today + ').');
    },
    savepreviewdemo: () => {
      if (!S.draft) return;
      let p = lib.projects.find((x) => x.name === 'Exemplos');
      if (!p) p = newProject('Exemplos', S.draft.discipline || 'Matemática', S.draft.level || '7º ano');
      const rec = addMaterial(p, C.normalize(S.draft), 'Exemplo salvo da prévia');
      S.pid = p.id; S.mid = rec.id; S.isPreviewExample = false; S.dirty = false; render();
      toast('Exemplo salvo na sua Biblioteca (projeto "Exemplos").');
    },
    exitpreviewdemo: () => { S.draft = null; S.pid = null; S.mid = null; S.isPreviewExample = false; S.dirty = false; S.tab = lib.projects.length ? 'biblioteca' : 'criar'; render(); },
    gotoexternal: () => { S.form.externalConfirmed = true; S.form.aiState = 'execucao_externa'; S.flowStep = 2; saveFormDraft(); render(); },
    gotostep3: () => {
      if (S.form.lastPedido) S.form.externalConfirmed = true;
      S.form.aiState = String(S.form.pasted || '').trim() ? 'resposta_recebida' : (S.form.lastPedido ? 'execucao_externa' : '');
      S.flowStep = 3; saveFormDraft(); render();
      const ta = $('[data-form="pasted"]'); if (ta) { ta.focus(); ta.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    },
    openproj: (el) => { S.pid = el.dataset.id; render(); },
    closeproj: () => { S.pid = null; render(); },
    toggleArch: (el) => { S.showArch = el.checked; render(); },
    newproj: () => { const p = newProject($('#np-name').value.trim(), $('#np-disc').value.trim(), $('#np-level').value.trim()); persist(); S.pid = p.id; render(); },
    dupproj: (el) => {
      const p = proj(el.dataset.id), c = C.clone(p); c.id = C.uid('p'); c.name += ' (cópia)'; c.materials.forEach((r) => { r.id = C.uid('m'); }); logp(c, 'Duplicado de "' + p.name + '"');
      lib.projects.unshift(c); persist(); S.pid = c.id; render(); toast('Projeto duplicado.');
    },
    arch: (el) => { const p = proj(el.dataset.id); p.archived = !p.archived; logp(p, p.archived ? 'Arquivado' : 'Desarquivado'); persist(); S.pid = null; render(); },
    delproj: (el) => {
      const p = proj(el.dataset.id);
      if (!confirm('Excluir o projeto "' + p.name + '" e seus ' + p.materials.length + ' material(is)? Um backup dele será baixado antes.')) return;
      const t = prompt('Para confirmar, digite o nome do projeto:\n' + p.name); if (t !== p.name) { toast('Nome diferente. Nada foi excluído.', true); return; }
      dl('backup-' + slug(p.name) + '.json', 'application/json', JSON.stringify({ app: 'mathlab', version: 2, projects: [p] }, null, 2));
      lib.projects = lib.projects.filter((x) => x !== p); if (S.pid === p.id) { S.pid = null; S.mid = null; S.draft = null; S.dirty = false; } persist(); render();
    },
    delprojnobk: (el) => {
      const p = proj(el.dataset.id);
      if (!p) return;
      if (!confirm('Excluir permanentemente o projeto "' + p.name + '" e seus ' + p.materials.length + ' material(is) SEM baixar backup? Isso não pode ser desfeito.')) return;
      lib.projects = lib.projects.filter((x) => x !== p);
      if (S.pid === p.id) { S.pid = null; S.mid = null; S.draft = null; S.dirty = false; }
      persist();
      render();
      toast('Projeto "' + p.name + '" excluído sem backup.');
    },
    openmat: (el) => openMat(el.dataset.p, el.dataset.m),
    dupmat: (el) => { const p = proj(), r = p.materials.find((x) => x.id === el.dataset.m), c = C.clone(r); c.id = C.uid('m'); const d = curData(c); d.title += ' (cópia)'; p.materials.unshift(c); logp(p, 'Material duplicado'); persist(); render(); },
    delmat: (el) => { const p = proj(), r = p.materials.find((x) => x.id === el.dataset.m); if (!confirm('Excluir "' + curData(r).title + '" com todas as versões? Isso não pode ser desfeito.')) return; p.materials = p.materials.filter((x) => x !== r); if (S.mid === r.id) { S.draft = null; S.mid = null; S.dirty = false; } logp(p, 'Material excluído'); persist(); render(); },
    backup: () => {
      dl('mathlab-backup-' + new Date().toISOString().slice(0, 10) + '.json', 'application/json', JSON.stringify({ app: 'mathlab', version: 2, projects: lib.projects, plans: lib.plans || [], domains: lib.domains || [], sources: lib.sources || [] }, null, 2));
      lib.meta = lib.meta || {};
      lib.meta.ultimoBackupEm = new Date().toISOString();
      lib.meta.materiaisDesdeBackup = 0;
      persist();
      render();
      toast('Backup baixado e data registrada na Biblioteca.');
    },
    restore: (el) => {
      const f = el.files[0]; if (!f) return;
      const rd = new FileReader(); rd.onload = () => {
        try { const j = JSON.parse(rd.result); if (!Array.isArray(j.projects)) throw new Error('arquivo sem projetos'); let n = 0; j.projects.forEach((p) => { if (!lib.projects.some((x) => x.id === p.id)) { lib.projects.push(p); n++; } });
          ['plans', 'domains', 'sources'].forEach((k) => { if (Array.isArray(j[k])) { lib[k] = lib[k] || []; j[k].forEach((o) => { if (o && o.id && !lib[k].some((x) => x.id === o.id)) lib[k].push(o); }); } }); persist(); render(); toast(n + ' projeto(s) restaurado(s); os que já existiam foram mantidos.'); }
        catch (e) { toast('Backup inválido: ' + e.message, true); }
      }; rd.readAsText(f);
    },
    crset: (el) => { S.form[el.dataset.c] = el.dataset.v; S.persOpen = !!document.querySelector('details.personalizar[open]'); saveFormDraft(); render(); },
    crinclusivo: () => { S.form.inclusivo = true; saveFormDraft(); },
    crae_toggle: (el) => {
      const id = el.dataset.id; if (!id) return;
      S.form.currObjIds = Array.isArray(S.form.currObjIds) ? S.form.currObjIds : [];
      if (el.checked) { if (!S.form.currObjIds.includes(id)) S.form.currObjIds.push(id); }
      else S.form.currObjIds = S.form.currObjIds.filter((x) => x !== id);
      saveFormDraft(); render();
    },
    crae_rm: (el) => {
      const id = el.dataset.id;
      S.form.currObjIds = (S.form.currObjIds || []).filter((x) => x !== id);
      saveFormDraft(); render();
    },
    crdua_toggle: (el) => {
      const d = String(el.dataset.d || ''); if (!d) return;
      const cur = Array.isArray(S.form.duaDiretrizes) ? S.form.duaDiretrizes.slice() : FORM_DEFAULTS.duaDiretrizes.slice();
      if (el.checked) { if (!cur.includes(d)) cur.push(d); }
      else if (cur.length > 1) { const idx = cur.indexOf(d); if (idx >= 0) cur.splice(idx, 1); }
      else { el.checked = true; toast('Mantenha ao menos uma diretriz DUA 3.0 ativa.', true); return; }
      S.form.duaDiretrizes = cur; saveFormDraft(); render();
    },
    copyreq: async () => {
      S.form.inclusivo = true;
      const extraCurrDua = buildCurricularAndDuaBlock(S.form);
      let extraEditorial = '';
      if (window.MathLabEditorialPrompt && typeof window.MathLabEditorialPrompt.gerarSecaoEditorial === 'function') {
        const curr = window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum;
        const structured = hasStructuredCurriculum(S.form.discipline);
        const versaoCurricular = structured && curr
          ? (curr.versaoCurricular || curr.versao || 'SP-2027')
          : ((S.form.currCustom && S.form.currCustom.documento) || 'Currículo configurável');
        const objetivoIds = structured
          ? (Array.isArray(S.form.currObjIds) ? S.form.currObjIds.slice() : [])
          : (S.form.currCustom && S.form.currCustom.codigos ? String(S.form.currCustom.codigos).split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean) : []);
        const cfgEd = {
          autor: (S.form.author || C.DEFAULT_AUTHOR).trim(),
          disciplina: (S.form.discipline || 'Geral').trim(),
          etapa: (S.form.level || 'Não especificada').trim(),
          versaoCurricular,
          objetivoIds,
          phc: true,
          dua: true,
          estilo: S.form.estilo || 'equilibrado',
          personagem: S.form.personagem || 'nao'
        };
        if (Array.isArray(S.form.documentos) && S.form.documentos.length) cfgEd.documentos = S.form.documentos.slice();
        try { extraEditorial = window.MathLabEditorialPrompt.gerarSecaoEditorial(cfgEd); } catch (e) { /* fallback seguro */ }
      }
      const t = C.buildRequestText(S.form) + (extraEditorial ? '\n\n' + extraEditorial : '') + (extraCurrDua ? '\n\n' + extraCurrDua : '') + (D && packDoForm(S.form) ? '\n\n' + D.regrasTexto(packDoForm(S.form)) : '') + (FT && fontesEscolhidas().length ? '\n\n' + FT.blocoDeFontes(fontesEscolhidas()).texto : '');
      S.form.lastPedido = t; S.form.externalConfirmed = false; S.form.aiState = 'pedido_preparado'; S.flowStep = 2; S.importError = null; saveFormDraft();
      const ok = await copy(t); render();
      toast(ok ? 'Pedido copiado e salvo abaixo. Cole no ChatGPT, Gemini ou Claude.' : 'Pedido salvo abaixo. Copie manualmente do rascunho.', !ok);
    },
    booktoggle: (el) => { const k = el.dataset.k, a = S.book.sel; if (el.checked) { if (!a.includes(k)) a.push(k); } else S.book.sel = a.filter((x) => x !== k); S.book.show = false; render(); },
    bookopt: (el) => { S.book[el.dataset.o] = el.checked; S.book.show = false; },
    bookup: (el) => { const i = +el.dataset.i, a = S.book.sel; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; S.book.show = false; render(); } },
    bookdown: (el) => { const i = +el.dataset.i, a = S.book.sel; if (i < a.length - 1) { [a[i + 1], a[i]] = [a[i], a[i + 1]]; S.book.show = false; render(); } },
    bookaddmd: () => {
      const r = C.fromMarkdown(S.book.draftMd, { author: S.book.author });
      if (!r.ok) { toast(r.error, true); return; }
      if (S.book.editId) { const x = S.book.extra.find((y) => y.id === S.book.editId); if (x) x.md = S.book.draftMd; }
      else { const id = C.uid('x'); S.book.extra.push({ id, md: S.book.draftMd }); S.book.sel.push('x:' + id); }
      S.book.draftMd = ''; S.book.editId = null; S.book.show = false; avulsosPersist();
      toast(r.warnings.length ? r.warnings[0] : 'Capítulo salvo no livro.', !!r.warnings.length); render();
    },
    bookedit: (el) => { const x = S.book.extra.find((y) => y.id === el.dataset.id); if (x) { S.book.draftMd = x.md; S.book.editId = x.id; render(); } },
    bookcancel: () => { S.book.draftMd = ''; S.book.editId = null; render(); },
    bookdel: (el) => { const id = el.dataset.id; S.book.extra = S.book.extra.filter((y) => y.id !== id); S.book.sel = S.book.sel.filter((k) => k !== 'x:' + id); if (S.book.editId === id) { S.book.editId = null; S.book.draftMd = ''; } S.book.show = false; avulsosPersist(); render(); },
    rvmodo: (el) => { S.apres.rv.modo = el.dataset.v; S.apres.rv.url = ''; S.apres.rv.erro = ''; render(); },
    rvparar: () => { rvCancel = true; },
    rvgerar: async () => {
      const R = window.MathLabVideoRender; const rv = S.apres.rv; const r = apresMaterial();
      if (!r.ok) { toast(r.error, true); return; }
      rv.erro = ''; rv.url = ''; rv.busy = true; rv.prog = 0; rvCancel = false; render();
      try {
        const dur = rvAudio && rvAudio.buf ? rvAudio.buf.duration : 0;
        let plano;
        if (rv.modo === 'roteiro' && S.apres.vid.res && S.apres.vid.res.ok) plano = R.planoDoRoteiro(S.apres.vid.res.data, { material: r.material, duracaoAudio: dur ? Math.max(1, dur - (S.apres.vid.res.data.cta ? 0 : 0)) : 0 });
        else plano = R.planoDosSlides(r.material, { core: C });
        if (!plano.ok) throw new Error(plano.erro || 'Não foi possível montar o vídeo.');
        const canvas = document.createElement('canvas');
        const out = await R.gravarVideo(plano, { canvas, audio: rvAudio, cancelado: () => rvCancel, onProgresso: (f) => { rv.prog = f; const el = document.getElementById('rv-prog'); if (el) el.textContent = 'Gravando: ' + Math.round(f * 100) + '%'; } });
        rv.url = URL.createObjectURL(out.blob); rv.ext = out.ext;
        toast(rvCancel ? 'Gravação interrompida. O vídeo vai até onde parou.' : 'Vídeo pronto.');
      } catch (e) { rv.erro = (e && e.message) || 'Falha ao gerar o vídeo.'; }
      rv.busy = false; render();
    },
    vidset: (el) => { S.apres.vid[el.dataset.c] = el.dataset.v; S.apres.vid.res = null; render(); },
    vidlivre: (el) => { S.apres.vid.livre = !!el.checked; S.apres.vid.res = null; render(); },
    vidpedido: async () => {
      const r = apresMaterial(); if (!r.ok) { toast(r.error, true); return; }
      const ok = await copy(window.MathLabVideo.buildVideoRequest(r.material, { palavras: S.apres.vid.palavras, avatar: S.apres.vid.avatar }));
      toast(ok ? 'Pedido de roteiro copiado. Cole no ChatGPT, Gemini ou Claude.' : 'Não consegui copiar. Tente de novo.', !ok);
    },
    vidconferir: () => {
      const r = apresMaterial(); if (!r.ok) { toast(r.error, true); return; }
      const V = window.MathLabVideo; const p = V.parseVideo(S.apres.vid.txt);
      if (!p.ok) { S.apres.vid.res = { leitura: p.error }; render(); return; }
      S.apres.vid.res = Object.assign({ data: p.data }, V.validateVideo(p.data, r.material, { rigoroso: !S.apres.vid.livre })); render();
    },
    vidbaixar: async () => {
      const r = apresMaterial(); const res = S.apres.vid.res; if (!r.ok || !res || !res.ok) { toast('Confira o roteiro antes de baixar.', true); return; }
      const pk = window.MathLabVideo.videoPacote(res.data, r.material, { avatar: S.apres.vid.avatar === 'sim', rigoroso: !S.apres.vid.livre });
      if (!pk.ok) { toast(pk.erros[0], true); return; }
      const bytes = window.MathLabPptx.buildZip(pk.files);
      const u = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' })); const a = document.createElement('a'); a.href = u; a.download = pk.slug + '-video.zip'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
      toast('Pacote baixado. Descompacte na raiz do estúdio.');
    },
    apresfonte: (el) => { S.apres.fonte = el.value; S.apres.show = false; S.apres.vid.res = null; apresPersist(); render(); },
    apresopt: (el) => { S.apres.gab = el.checked; S.apres.show = false; apresPersist(); },
    apresprev: async () => { await C.prepararKatexCss(); S.apres.show = true; render(); },
    apresexemplo: () => { S.apres.md = APRES_EXEMPLO; S.apres.fonte = 'md'; S.apres.show = false; apresPersist(); render(); },
    apreshtml: async () => { await C.prepararKatexCss(); const r = apresMaterial(); if (!r.ok) { toast(r.error, true); return; } dl(slug(r.material.title) + '-slides.html', 'text/html', await inlineAssets(C.toSlides(r.material, { gabarito: S.apres.gab }))); },
    apresabrir: async () => { await C.prepararKatexCss(); const r = apresMaterial(); if (!r.ok) { toast(r.error, true); return; } const u = URL.createObjectURL(new Blob([C.toSlides(r.material, { gabarito: S.apres.gab })], { type: 'text/html;charset=utf-8' })); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60000); },
    apresppt: async () => {
      const r = apresMaterial(); if (!r.ok) { toast(r.error, true); return; }
      if (!window.MathLabPptx) { toast('Módulo PPTX indisponível.', true); return; }
      const blob = await window.MathLabPptx.toPptxBlob(r.material, { gabarito: S.apres.gab });
      const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = slug(r.material.title) + '.pptx'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
      toast('Apresentação PowerPoint (.pptx) baixada.');
    },
    bookprev: () => { S.book.show = true; render(); },
    dlbookmd: () => { const r = compilarMd(); if (!r.ok) { toast(r.error, true); return; } dl(slug(r.title) + '-livro.md', 'text/markdown', r.markdown); },
    dlbook2: () => { const r = compilar(); if (!r.ok) { toast(r.error, true); return; } dl(slug(r.title) + '-livro.html', 'text/html', r.html); },
    printbook2: () => { const r = compilar(); if (!r.ok) { toast(r.error, true); return; } printHTML(r.html); },
    sectoggle: (el) => {
      const k = el.dataset.k;
      if (!Array.isArray(S.form.sections)) S.form.sections = C.PROFILE_SECTIONS.completo.slice();
      if (el.checked) { if (!S.form.sections.includes(k)) S.form.sections.push(k); }
      else S.form.sections = S.form.sections.filter((x) => x !== k);
      render();
    },
    srctoggle: (el) => { const k = el.dataset.k, a = S.form.srcSel; if (el.checked) { if (!a.includes(k)) a.push(k); } else S.form.srcSel = a.filter((x) => x !== k); render(); },
    srcdel: (el) => { lib.sources = (lib.sources || []).filter((x) => x.id !== el.dataset.k); S.form.srcSel = S.form.srcSel.filter((x) => x !== el.dataset.k); persist(); render(); },
    addsource: () => {
      if (!FT) return; const r = FT.normalizarFonte(S.form.srcDraft); if (!r.ok) { toast(r.erros.join(' '), true); return; }
      lib.sources = lib.sources || []; lib.sources.push(r.fonte); S.form.srcSel.push(r.fonte.id); S.form.srcDraft = { title: '', authors: '', year: '', venue: '', url: '', text: '', access: 'PARTIAL' }; persist();
      toast('Fonte guardada e marcada para o pedido.' + (r.fonte.truncated ? ' O trecho foi cortado no limite.' : ''), false); render();
    },
    copydomainreq: async () => { if (!D) return; toast((await copy(D.buildDomainRequest({ topic: S.form.topic, discipline: S.form.discipline, level: S.form.level }))) ? 'Pedido de pacote copiado. Cole no seu Gem.' : 'Não consegui copiar automaticamente.', false); },
    importdomain: () => {
      if (!D) return; const r = D.importDomain(S.form.domainResp); if (!r.ok) { toast(r.error, true); return; }
      lib.domains = (lib.domains || []).filter((x) => x.id !== r.pack.id); lib.domains.unshift(r.pack); S.form.domainId = r.pack.id; S.form.domainResp = ''; persist();
      toast('Pacote "' + r.pack.nome + '" importado e em uso.' + (r.warnings.length ? ' ' + r.warnings.join(' ') : ''), false); render();
    },
    copyplanreq: async () => {
      const ctx = planoMrdContexto();
      toast((await copy(C.buildBlueprintRequest(Object.assign({}, S.form, ctx)))) ? 'Pedido de plano copiado (com referências MRD). Cole no seu Gem.' : 'Não consegui copiar automaticamente.', false);
    },
    importplan: () => {
      const r = C.importBlueprint(S.form.planoResp); if (!r.ok) { toast(r.error, true); return; }
      lib.plans = lib.plans || []; lib.plans.unshift(r.blueprint); S.planId = r.blueprint.id; S.form.planoResp = ''; persist();
      toast('Plano importado. Revise e aprove.' + (r.warnings.length ? ' ' + r.warnings.join(' ') : ''), false); render();
    },
    approveplan: () => {
      const bp = curPlan(); if (!bp) return;
      const ctx = planoMrdContexto();
      const r = C.approveBlueprint(bp, S.form.planoQuem, null, ctx); if (!r.ok) { toast(r.error, true); return; }
      Object.assign(bp, r.blueprint); persist(); toast('Plano aprovado com snapshot MRD.', false); render();
    },
    copyunitreq: async () => {
      const bp = curPlan(); const r = C.buildUnitRequest(bp, planoMrdContexto()); if (!r.ok) { toast(r.error, true); return; }
      toast((await copy(r.texto)) ? 'Pedido da unidade ' + r.unitId + ' copiado.' : 'Não consegui copiar automaticamente.', false);
    },
    applyunit: () => {
      const bp = curPlan(); const r = C.applyUnit(bp, S.form.unidadeResp, planoMrdContexto()); if (!r.ok) { toast(r.error, true); return; }
      Object.assign(bp, r.blueprint); S.form.unidadeResp = ''; persist();
      toast('Unidade ' + r.unitId + ' aplicada (' + r.added + ' blocos).' + (r.completo ? ' Plano completo.' : '') + (r.warnings.length ? ' ' + r.warnings.join(' ') : ''), false); render();
    },
    dlplanrast: () => {
      const bp = curPlan(); if (!bp || !C.exportarRastreabilidadeBlueprint) return;
      const exp = C.exportarRastreabilidadeBlueprint(bp);
      if (exp) dl('rastreabilidade-plano-' + (bp.id || 'unidades') + '.json', 'application/json', JSON.stringify(exp, null, 2));
    },
    openplanmat: () => {
      const bp = curPlan(); if (!bp || !bp.material) return;
      const p = newProject(bp.discipline || bp.title, bp.discipline, bp.level); const rec = addMaterial(p, bp.material, 'Montado por unidades'); openMat(p.id, rec.id);
    },
    copyrepair: async () => {
      const pr = C.buildRepairPrompt(S.draft, C.problemasParaReparo(S.draft, S.avisosImport && S.avisosImport.mid === S.mid ? S.avisosImport.list : []));
      if (!pr.ok) { toast(pr.error, true); return; }
      toast((await copy(pr.texto)) ? 'Pedido de reparo copiado. Cole no mesmo Gem que gerou o material.' : 'Não consegui copiar automaticamente.', false);
    },

    dlscriptalab: () => { try{ const src=window.MathLabScriptaLabBridge.exportSource(S.draft,S.mid); dl(slug(S.draft.title)+'.mathlab.json','application/json',JSON.stringify(src,null,2)); toast('Arquivo para o ScriptaLab baixado. Abra lá, escolha os serviços e aprove.',false);}catch(e){toast(e.message,true);} },
    importscriptalab: async (el) => { const f=el.files&&el.files[0]; if(!f)return; const antes=C.clone(S.draft),snapAntes=snapshotRevisao(S.draft); const r=window.MathLabScriptaLabBridge.applyReview(S.draft,await f.text(),{materialId:S.mid}); el.value=''; if(!r.ok){toast(r.error,true);return;} S.revUndo=antes;S.draft=r.material;S.dirty=true;const snapDepois=snapshotRevisao(S.draft);S.audSnap=snapDepois;S.revDelta={mid:S.mid,titulo:'Depois da revisão ScriptaLab ('+r.changed.length+' bloco(s))',before:snapAntes,after:snapDepois,changed:r.changed.length};toast('Revisão ScriptaLab aplicada. Confira e salve; validação docente precisa ser refeita.',false);render(); },
    applyrepair: () => {
      const antes = C.clone(S.draft), snapAntes = snapshotRevisao(S.draft);
      let r;
      const pj = C.parseModelJson(S.form.reparo || '');
      if (pj.ok && pj.data && pj.data.schema !== C.REPAIR_SCHEMA && (Array.isArray(pj.data.blocks) || Array.isArray(pj.data.blocos))) {
        // a IA devolveu o material inteiro revisado: troca o material (com opção de desfazer) e mantém identidade do projeto
        const imp = C.importFromText(S.form.reparo);
        if (!imp.ok) { toast(imp.error, true); return; }
        const mudou = C.diffMaterialBlocks(S.draft, imp.material);
        r = { ok: true, material: imp.material, changed: mudou.filter((x) => x.before !== x.after), warnings: ['Material inteiro substituído; a validação do professor volta a zero.'].concat(imp.warnings && imp.warnings.length ? [imp.warnings.length + ' aviso(s) de importação.'] : []) };
      } else r = C.applyRepair(S.draft, S.form.reparo);
      if (!r.ok) { toast(r.error, true); return; }
      S.revUndo = antes; S.draft = r.material; S.dirty = true; S.form.reparo = '';
      const snapDepois = snapshotRevisao(S.draft); S.audSnap = snapDepois;
      S.draft.meta = S.draft.meta || {}; S.draft.meta.lastAuditedAt = snapDepois.at;
      S.revDelta = { mid: S.mid, titulo: 'Depois da correção (' + r.changed.length + (r.changed.length === 1 ? ' bloco trocado)' : ' blocos trocados)'), before: snapAntes, after: snapDepois, changed: r.changed.length };
      S.revOpen = false;
      toast('Correção aplicada e auditoria refeita.' + (r.warnings.length ? ' ' + r.warnings.join(' ') : '') + ' Confira o antes e o depois e salve.', false); render();
    },
    undorepair: () => { if (!S.revUndo) return; S.draft = S.revUndo; S.revUndo = null; S.dirty = true; S.revDelta = null; S.audSnap = snapshotRevisao(S.draft); render(); toast('Correção desfeita.', false); },
    auditagain: () => {
      const ant = S.audSnap, atual = snapshotRevisao(S.draft);
      S.draft.meta = S.draft.meta || {}; S.draft.meta.lastAuditedAt = atual.at; S.audSnap = atual;
      S.revDelta = ant && ant.hash !== atual.hash ? { mid: S.mid, titulo: 'Desde a última auditoria', before: ant, after: atual, changed: 0 } : (S.revDelta && S.revDelta.mid === S.mid ? S.revDelta : null);
      render(); toast('Auditoria refeita: nota ' + atual.score + ', ' + atual.probs.length + ' ponto(s) pendente(s).', false);
    },
    togglerepair: () => { S.revOpen = !S.revOpen; render(); if (S.revOpen) { const t = $('#rp-resp'); if (t) t.focus(); } },
    gotopt: () => { S.tab = 'auditoria'; render(); setTimeout(() => { const c = $('#ptOut'); if (c) { c.scrollIntoView({ block: 'center' }); A.revisarpt(); } }, 60); },
    gotoorto: () => { S.tab = 'auditoria'; render(); setTimeout(() => { const c = $('#ortoOut'); if (c) { c.scrollIntoView({ block: 'center' }); A.ortografia(); } }, 60); },
    gotovalidar: () => { S.tab = 'editor'; render(); setTimeout(() => { const c = $('#f_revisao_revisadoPor'); if (c) { c.scrollIntoView({ block: 'center' }); c.focus(); } }, 60); },
    copyimporterror: async () => {
      if (!S.importError) return;
      const msg = 'O JSON devolvido falhou na validação do MathLab Aulas Visuais com o seguinte erro:\n' + S.importError + '\n\nCorrija o problema e reenvie SOMENTE o bloco JSON completo e válido no formato ' + C.SCHEMA + '.';
      const ok = await copy(msg);
      toast(ok ? 'Instrução de correção copiada. Cole na sua IA externa.' : 'Não consegui copiar automaticamente.', !ok);
    },
    clearimporterror: () => { S.importError = null; render(); },
    importjson: () => {
      S.aiBusy = true; render();
      const parsedInput = C.parseModelJson(S.form.pasted);
      const isMotionProject = parsedInput.ok && parsedInput.data && parsedInput.data.contractVersion === '0.1.0' && Object.prototype.hasOwnProperty.call(parsedInput.data, 'projectId');
      const r = isMotionProject
        ? (window.MathLabMotion ? window.MathLabMotion.toMaterial(parsedInput.data) : { ok: false, error: 'O adaptador Motion Lab não foi carregado. Atualize a página e tente novamente.' })
        : C.importFromText(S.form.pasted);
      S.aiBusy = false;
      if (!r.ok) {
        S.importError = r.error;
        S.form.aiState = 'material_com_pendencias';
        S.flowStep = 3;
        saveFormDraft();
        render();
        const fb = $('#importFeedback'); if (fb) fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        toast(r.error, true);
        return;
      }
      S.importError = null;
      const m = r.material;
      const rawParsed = parsedInput;
      const rawRev = rawParsed && rawParsed.ok && rawParsed.data && rawParsed.data.revisao && typeof rawParsed.data.revisao === 'object' ? rawParsed.data.revisao : null;
      let importWarnings = (r.warnings || []).slice();
      if (rawRev) {
        const revPor = String(rawRev.revisadoPor || '').trim();
        const revData = String(rawRev.data || '').trim();
        const revHash = String(rawRev.hash || '').trim();
        const revNota = rawRev.nota ? String(rawRev.nota).trim() : '';
        if (rawRev.aprovado === true && revPor && revData && revHash && revHash === C.hashConteudo(m)) {
          m.revisao = { aprovado: true, revisadoPor: revPor, data: revData, hash: revHash };
          if (revNota) m.revisao.nota = revNota;
          importWarnings = importWarnings.filter((w) => !/^O JSON trazia uma revisão marcada como aprovada/.test(w));
        } else {
          m.revisao = { aprovado: false, revisadoPor: revPor, data: revData, hash: '' };
          if (revNota) m.revisao.nota = revNota;
        }
      }
      const curr = window.MathLabCurriculumData && window.MathLabCurriculumData.curriculum;
      const structured = hasStructuredCurriculum(S.form.discipline);
      if (!m.author && S.form.author) m.author = S.form.author;
      m.poster = Object.assign({}, m.poster, {
        showCharacter: S.form.personagem === 'sim',
        interiorStyle: (m.poster && m.poster.interiorStyle) || S.form.interiorStyle || 'editorial'
      });
      m.meta = Object.assign({}, m.meta, {
        estilo: S.form.estilo || 'equilibrado',
        inclusivo: true,
        duaDiretrizes: (S.form.duaDiretrizes || FORM_DEFAULTS.duaDiretrizes).slice(),
        duaNotas: S.form.duaNotas || '',
        curriculoModo: structured ? 'sp-2027' : 'configuravel',
        curriculoVersao: structured && curr ? (curr.versaoCurricular || curr.versao) : '',
        curriculoIds: structured ? (S.form.currObjIds || []).slice() : [],
        curriculoCustom: !structured && S.form.currCustom ? C.clone(S.form.currCustom) : null
      });
      const p = (S.form.target && proj(S.form.target)) || newProject(m.discipline || m.title, m.discipline, m.level);
      const rec = addMaterial(p, m, 'Importado da skill');
      const a = C.audit(m);
      const rv = C.estadoRevisao(m);
      S.form.aiState = rv.validado ? 'material_aprovado' : (a.hard.length ? 'material_com_pendencias' : 'resposta_recebida');
      toast('Material importado.' + (importWarnings.length ? ' ' + importWarnings.join(' ') : '')); S.form.pasted = ''; S.form.externalConfirmed = false; S.flowStep = 4; saveFormDraft(); S.dirty = false; openMat(p.id, rec.id); S.avisosImport = { mid: rec.id, list: importWarnings.filter((w) => !/^O JSON não declara/.test(w)) }; render();
    },
    scaffold: () => {
      if (!S.form.topic.trim()) { toast('Preencha ao menos o tema.', true); return; }
      const m = C.scaffold(S.form);
      m.poster = Object.assign({}, m.poster, {
        showCharacter: S.form.personagem === 'sim',
        interiorStyle: S.form.interiorStyle || 'editorial'
      });
      const p = (S.form.target && proj(S.form.target)) || newProject(m.discipline || m.title, m.discipline, m.level);
      const rec = addMaterial(p, m, 'Esqueleto offline'); openMat(p.id, rec.id);
    },
    demo: () => { let p = lib.projects.find((x) => x.name === 'Exemplos'); if (!p) { p = newProject('Exemplos', 'Matemática', '7º ano'); } const rec = addMaterial(p, C.demo(), 'Exemplo carregado'); openMat(p.id, rec.id); },
    save: saveDraft,
    prev: () => { S.showPrev = !S.showPrev; render(); },
    vers: () => { S.showVers = !S.showVers; render(); },
    restorever: (el) => { const rec = mat(), v = rec.versions.find((x) => x.vid === el.dataset.v); S.draft = C.clone(v.data); pushVersion(rec, S.draft, 'Restaurada de ' + fmt(v.at)); logp(proj(), 'Versão restaurada'); persist(); S.dirty = false; toast('Versão restaurada como nova versão. Nada foi apagado.'); render(); },
    bup: (el) => { const i = +el.dataset.i, b = S.draft.blocks; if (i > 0) { [b[i - 1], b[i]] = [b[i], b[i - 1]]; S.dirty = true; render(); } },
    bdn: (el) => { const i = +el.dataset.i, b = S.draft.blocks; if (i < b.length - 1) { [b[i + 1], b[i]] = [b[i], b[i + 1]]; S.dirty = true; render(); } },
    bdel: (el) => { if (confirm('Remover este bloco? (Você pode recuperar pela versão anterior.)')) { S.draft.blocks.splice(+el.dataset.i, 1); S.dirty = true; render(); } },
    addfixacao: () => {
      const K = C.CATALOGO_MATHLAB; const el = $('#fixmod'); if (!K || !el) return;
      const txt = K.textoFixacao([el.value]); if (!txt) return;
      S.draft.blocks.push({ id: C.uid('b'), type: 'atividade', title: 'Para fixar no MathLab', content: txt, svg: '', mathlab: { moduloId: el.value, grupoIds: [], evidenciaEsperada: K.evidenciaFixacao(), sugestao: { status: 'aprovado', criterio: 'manual', bnccComuns: [], termosComuns: [], explicacao: 'Módulo escolhido manualmente pelo professor no Editor.', aprovadoPor: S.draft.author || '', aprovadoEm: new Date().toISOString().slice(0, 10) } }, illustration: { enabled: true, layout: 'auto', reviewed: false, reviewHash: '', reviewedBy: '', reviewedAt: '' } }); S.dirty = true; render();
    },
    aprovarmodulo: (el) => {
      /* Recomputa a sugestão a partir da unidade e do catálogo atuais:
         o clique aprova, mas a evidência gravada não vem do DOM. */
      const sugestao = sugestoesModulo(S.draft).find((s) => s.moduloId === el.dataset.id);
      const bloco = sugestao && C.aprovarSugestaoModulo(S.draft, sugestao, { aprovadoPor: S.draft.author || '' });
      if (!bloco) { toast('Sugestão não está mais disponível para esta unidade.', true); render(); return; }
      S.dirty = true; toast('Módulo aprovado e bloco adicionado. Suas edições foram preservadas.'); render();
    },
    trocarmodulo: (el) => {
      const b = S.draft.blocks[+el.dataset.i]; if (!b) return;
      if (!el.value) { if (b.mathlab) { b.mathlab.moduloId = ''; delete b.mathlab.sugestao; } S.dirty = true; render(); return; }
      if (C.trocarModuloBloco(b, el.value, { aprovadoPor: S.draft.author || '', aprovadoEm: new Date().toISOString().slice(0, 10) })) { S.dirty = true; toast('Módulo do bloco atualizado.'); render(); }
    },
    addblock: () => { const t = $('#newtype').value; S.draft.blocks.push({ id: C.uid('b'), type: t, title: C.BLOCK_TYPES[t][0], content: '', svg: '', illustration: { enabled: true, layout: 'auto', reviewed: false, reviewHash: '', reviewedBy: '', reviewedAt: '' } }); S.dirty = true; render(); },
    addgancho: (el) => { const b = S.draft.blocks[+el.dataset.i]; if (!b || b.type !== 'problematizacao') return; b.gancho = C.ganchoVazio(); S.dirty = true; scheduleAutosave(); render(); toast('Gancho criado em rascunho. Edite a cena, a pergunta e os dados.'); },
    addganchovisual: (el) => {
      const b = S.draft.blocks[+el.dataset.i], lista = el.dataset.lista;
      if (!b || !b.gancho || !b.gancho.visual || !Array.isArray(b.gancho.visual.parametros[lista])) return;
      const novos = { linhas: { rotulo: 'Nova opção', fixo: 0, taxa: 5 }, etapas: { rotulo: 'Nova etapa', valor: 50 }, retangulos: { rotulo: 'Nova figura', largura: 5, altura: 4 } };
      const max = { linhas: 4, etapas: 6, retangulos: 4 }[lista];
      if (!novos[lista] || b.gancho.visual.parametros[lista].length >= max) return;
      b.gancho.visual.parametros[lista].push(novos[lista]);
      S.dirty = true; scheduleAutosave(); render();
    },
    rmganchovisual: (el) => {
      const b = S.draft.blocks[+el.dataset.i], lista = el.dataset.lista, k = +el.dataset.k;
      if (!b || !b.gancho || !b.gancho.visual || !Array.isArray(b.gancho.visual.parametros[lista])) return;
      if (b.gancho.visual.parametros[lista].length <= 1) return;
      b.gancho.visual.parametros[lista].splice(k, 1);
      S.dirty = true; scheduleAutosave(); render();
    },
    rmgancho: (el) => { const b = S.draft.blocks[+el.dataset.i]; if (!b) return; if (confirm('Remover o gancho deste bloco? O texto do bloco continua.')) { delete b.gancho; S.dirty = true; scheduleAutosave(); render(); } },
    addganchoexemplo: (el) => { const ex = C.ganchosExemplo()[+el.dataset.i]; if (!ex) return; const i = S.draft.blocks.findIndex((b) => b.type === 'conceito'); if (i >= 0) S.draft.blocks.splice(i, 0, ex); else S.draft.blocks.unshift(ex); S.dirty = true; scheduleAutosave(); render(); toast('Exemplo de gancho inserido em rascunho, antes do conceito. Edite à vontade.'); },
    addvis: () => {
      const svg = buildVis(); if (!svg) { toast('Dados insuficientes para esta figura. Veja o formato abaixo do campo.', true); return; }
      const desc = (svg.match(/<desc[^>]*>([^<]*)<\/desc>/) || [])[1] || '';
      S.draft.blocks.push({ id: C.uid('b'), type: 'visual', title: S.vis.title.trim() || 'Figura', content: desc.replace(/&amp;/g, '&'), svg, illustration: { enabled: true, layout: 'auto', reviewed: false, reviewHash: '', reviewedBy: '', reviewedAt: '' } }); S.dirty = true; render(); toast('Figura inserida no fim do material. Use ↑ para posicionar.');
    },
    addref: () => { S.draft.references.push({ authors: '', title: '', year: '', venue: '', doi: '', url: '', accessLevel: 'nao-verificado', verified: false }); S.dirty = true; render(); },
    delref: (el) => { S.draft.references.splice(+el.dataset.i, 1); S.dirty = true; render(); },
    mkposter: () => { const L = C.EPISTEMIC[S.draft.epistemicType].labels; S.draft.poster = { title: S.draft.title, subtitle: '', mascot: '', sections: L.map((l) => ({ label: l, title: '', text: '' })), goldTip: '', didYouKnow: '', attention: '', summary: [], theme: 'alegre' }; S.dirty = true; render(); },
    addsec: () => { S.draft.poster.sections.push({ label: 'Nova caixa', title: '', text: '' }); S.dirty = true; render(); },
    delsec: (el) => { S.draft.poster.sections.splice(+el.dataset.i, 1); S.dirty = true; render(); },
    addsum: () => { S.draft.poster.summary.push({ icon: '⭐', label: '', text: '' }); S.dirty = true; render(); },
    delsum: (el) => { S.draft.poster.summary.splice(+el.dataset.i, 1); S.dirty = true; render(); },
    copycover: async () => { toast((await copy(C.buildCoverPrompt(S.draft))) ? 'Prompt da capa copiado. Cole no Gemini (Nano Banana).' : 'Não consegui copiar automaticamente.'); },
    setcoverart: (el) => anexarArte(el, 'coverArt', 'coverArtAlt', 'Ilustração da capa sobre '),
    setinfoart: (el) => anexarArte(el, 'infographicArt', 'infographicArtAlt', 'Infográfico ilustrado sobre '),
    setblockimage: (el) => anexarImagemBloco(el, Number(el.dataset.i)),
    rmblockimage: (el) => { const b = S.draft.blocks[Number(el.dataset.i)]; if (!b) return; b.image = null; b.illustration.reviewed = false; b.illustration.reviewHash = ''; S.dirty = true; scheduleAutosave(); render(); },
    copyblockvisual: async (el) => { const b = S.draft.blocks[Number(el.dataset.i)]; const prompt = C.buildIllustrationPrompt(b, S.draft); if (!prompt) { toast('Adicione conteúdo ao bloco antes de preparar o prompt.', true); return; } toast((await copy(prompt)) ? 'Prompt visual do bloco copiado. Confira a imagem gerada antes de anexá-la.' : 'Não consegui copiar automaticamente.', false); },
    addfolha: (el) => {
      const b = S.draft.blocks[Number(el.dataset.i)]; if (!b || !FOLHA) return;
      b.illustration = b.illustration || { enabled: true, layout: 'folha', reviewed: false, reviewHash: '', reviewedBy: '', reviewedAt: '' };
      b.illustration.enabled = true; b.illustration.layout = 'folha';
      b.illustration.recipe = FOLHA.criar(el.dataset.kind);
      b.illustration.reviewed = false; b.illustration.reviewHash = ''; b.illustration.reviewedAt = '';
      S.dirty = true; scheduleAutosave(); render(); toast('Folha de Investigação adicionada. Ajuste os parâmetros e revise antes de exportar o estudante.');
    },
    rmfolha: (el) => {
      const b = S.draft.blocks[Number(el.dataset.i)]; if (!b || !b.illustration) return;
      if (!confirm('Remover a Folha de Investigação deste bloco? O texto do bloco continua.')) return;
      delete b.illustration.recipe; b.illustration.layout = 'auto';
      b.illustration.reviewed = false; b.illustration.reviewHash = ''; b.illustration.reviewedAt = '';
      S.dirty = true; scheduleAutosave(); render();
    },
    trocarreceitafolha: (el) => {
      const b = S.draft.blocks[Number(el.dataset.i)]; if (!b || !FOLHA || !b.illustration.recipe) return;
      if (el.value === b.illustration.recipe.kind) return;
      if (!confirm('Trocar a receita substitui parâmetros e textos padrão da folha. Continuar?')) { render(); return; }
      b.illustration.recipe = FOLHA.criar(el.value);
      b.illustration.reviewed = false; b.illustration.reviewHash = ''; b.illustration.reviewedAt = '';
      S.dirty = true; scheduleAutosave(); render();
    },
    trocarcontextofolha: (el) => {
      const b = S.draft.blocks[Number(el.dataset.i)]; if (!b || !FOLHA || !b.illustration.recipe) return;
      if (el.value === b.illustration.recipe.context) return;
      if (!confirm('Trocar o contexto substitui parâmetros e textos padrão da folha. Continuar?')) { render(); return; }
      b.illustration.recipe = FOLHA.criar(b.illustration.recipe.kind, el.value);
      b.illustration.reviewed = false; b.illustration.reviewHash = ''; b.illustration.reviewedAt = '';
      S.dirty = true; scheduleAutosave(); render();
    },
    reviewillustration: (el) => {
      const b = S.draft.blocks[Number(el.dataset.i)];
      if (!b) return;
      const reviewer = String(b.illustration.reviewedBy || '').trim();
      if (!reviewer) { toast('Informe o nome de quem revisou a ilustração.', true); return; }
      if (b.illustration && b.illustration.recipe && FOLHA && FOLHA.validar(b.illustration.recipe).length) { toast('Corrija os parâmetros da Folha de Investigação antes de revisar.', true); return; }
      if (!b.svg && !b.image && !(b.illustration && b.illustration.recipe) && !C.previewIllustration(b, S.draft)) { toast('Este bloco ainda não tem uma representação visual para revisar.', true); return; }
      b.illustration.reviewed = true;
      b.illustration.reviewedAt = new Date().toISOString();
      b.illustration.reviewHash = C.hashIllustrationReview(b);
      S.dirty = true; scheduleAutosave(); render();
      toast('Revisão da ilustração registrada. Ela será invalidada se o conteúdo, a figura ou a composição mudar.', false);
    },
    clearillustrationreview: (el) => {
      const b = S.draft.blocks[Number(el.dataset.i)];
      if (!b) return;
      b.illustration.reviewed = false; b.illustration.reviewHash = ''; b.illustration.reviewedAt = '';
      S.dirty = true; scheduleAutosave(); render();
    },
    rminfoart: () => { S.draft.poster.infographicArt = ''; S.draft.poster.infographicArtAlt = ''; S.dirty = true; scheduleAutosave(); render(); },
    rmcoverart: () => { S.draft.poster.coverArt = ''; S.draft.poster.coverArtAlt = ''; S.dirty = true; scheduleAutosave(); render(); },
    copyimg: async () => { toast((await copy(C.buildImagePrompt(S.draft))) ? 'Prompt copiado. Cole no Gemini (Nano Banana).' : 'Não consegui copiar automaticamente.'); },
    setstyle: (el) => { if (!S.draft.poster) A.mkposter(); S.draft.poster.interiorStyle = el.dataset.v; S.form.interiorStyle = el.dataset.v; saveFormDraft(); S.dirty = true; scheduleAutosave(); render(); },
    dlbook: async () => { try { await C.prepararKatexCss(); dl(slug(S.draft.title) + '-apostila-estudante.html', 'text/html', await inlineAssets(C.toApostila(S.draft, { perfil: 'estudante' }))); markExported('html-apostila'); render(); } catch (e) { toast(e.message, true); } },
    printbook: async () => { try { await exportPdf(inlineAssets(C.toApostila(S.draft, { perfil: 'estudante' }))); } catch (e) { toast(e.message, true); } },
    dlbookdoc: async () => { dl(slug(S.draft.title) + '-caderno-professor.html', 'text/html', await inlineAssets(C.toApostila(S.draft, { perfil: 'docente' }))); markExported('html-apostila'); render(); },
    printbookdoc: async () => exportPdf(inlineAssets(C.toApostila(S.draft, { perfil: 'docente' }))),
    dlposter: async () => { dl(slug(S.draft.title) + '-apostila-visual.html', 'text/html', await inlineAssets(C.toHTML(S.draft, { material: false }))); markExported('html-visual'); render(); },
    printposter: async () => exportPdf(inlineAssets(C.toHTML(S.draft, { material: false }))),
    dlhtml: async () => { dl(slug(S.draft.title) + '.html', 'text/html', await inlineAssets(C.toHTML(S.draft))); markExported('html'); render(); },
    printall: async () => exportPdf(inlineAssets(C.toHTML(S.draft))),
    openslides: async () => { await C.prepararKatexCss(); const u = URL.createObjectURL(new Blob([C.toSlides(S.draft)], { type: 'text/html;charset=utf-8' })); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60000); markExported('slides-html'); render(); },
    dlslides: async () => { await C.prepararKatexCss(); dl(slug(S.draft.title) + '-slides.html', 'text/html', await inlineAssets(C.toSlides(S.draft))); markExported('slides-html'); render(); },
    dlslidesgab: async () => { await C.prepararKatexCss(); dl(slug(S.draft.title) + '-slides-com-gabarito.html', 'text/html', await inlineAssets(C.toSlides(S.draft, { gabarito: true }))); markExported('slides-html'); render(); },
    dlpptx: async () => {
      if (!window.MathLabPptx) { toast('Módulo PPTX indisponível.', true); return; }
      const blob = await window.MathLabPptx.toPptxBlob(S.draft, { gabarito: false });
      const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = slug(S.draft.title) + '.pptx'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
      markExported('pptx'); render();
      toast('Apresentação PowerPoint (.pptx) baixada.');
    },
    dlpptxgab: async () => {
      if (!window.MathLabPptx) { toast('Módulo PPTX indisponível.', true); return; }
      const blob = await window.MathLabPptx.toPptxBlob(S.draft, { gabarito: true });
      const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = slug(S.draft.title) + '-com-gabarito.pptx'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
      markExported('pptx'); render();
      toast('Apresentação PowerPoint (.pptx com gabarito) baixada.');
    },
    dlbanco: () => { const b = C.bancoDeQuestoes(S.draft); dl(slug(S.draft.title) + '-banco-questoes.json', 'application/json', JSON.stringify(b, null, 2)); markExported('banco-json'); render(); toast(b.total + ' questão(ões) extraída(s).'); },
    dllista: () => { dl(slug(S.draft.title) + '-lista-exercicios.html', 'text/html', C.listaDeExercicios(C.bancoDeQuestoes(S.draft), { titulo: 'Lista de exercícios · ' + S.draft.title })); markExported('lista-html'); render(); },
    dlbancolib: () => {
      const mats = []; lib.projects.filter((p) => !p.archived).forEach((p) => p.materials.forEach((r) => { const d = curData(r); if (d) mats.push(d); }));
      const b = C.bancoDeQuestoes(mats); dl('banco-questoes-biblioteca.json', 'application/json', JSON.stringify(b, null, 2)); toast(b.total + ' questão(ões) de ' + mats.length + ' material(is).');
    },
    ortografia: () => ortografiaAcao(),
    revisarpt: () => revisarPtAcao(),
    dlmd: () => { dl(slug(S.draft.title) + '.md', 'text/markdown', C.toMarkdown(S.draft)); markExported('markdown'); render(); },
    dljson: () => { dl(slug(S.draft.title) + '.json', 'application/json', JSON.stringify(C.normalize(S.draft), null, 2)); markExported('json'); render(); },
    dlsvg: (el) => { const b = S.draft.blocks[+el.dataset.i]; dl(slug(b.title) + '.svg', 'image/svg+xml', C.sanitizeSvg(b.svg)); },
    novodiario: () => { S.diario = criarDiarioVazio(); saveDiario(); render(); toast('Diário estruturado iniciado sem registros fictícios.'); },
    demodiario: () => { S.diario = demoDiario(); saveDiario(); render(); toast('Exemplo de diário carregado.'); },
    importdiario: (el) => {
      const f = el.files[0]; if (!f) return;
      const rd = new FileReader(); rd.onload = () => {
        try { const j = JSON.parse(rd.result); if (!Array.isArray(j.entradas)) throw new Error('JSON sem "entradas"'); S.diario = j; saveDiario(); render(); toast('Diário importado.'); }
        catch (e) { toast('Diário inválido: ' + e.message, true); }
      }; rd.readAsText(f);
    },
    dldiario: () => S.diario && dl('diario-' + (S.diario.ano_letivo || '2026') + '.json', 'application/json', JSON.stringify(S.diario, null, 2)),
    diariousarplanejadas: () => {
      const planEl = $('#dr-mrd-plan'), refsEl = $('#dr-mrd-refs');
      if (planEl && refsEl && planEl.value.trim()) {
        refsEl.value = planEl.value.trim();
        toast('Referências planejadas copiadas para uso efetivo. Ajuste se necessário antes de gravar.', false);
      }
    },
    adddiario: () => {
      if (!S.diario) return;
      const tema = $('#dr-tema') ? $('#dr-tema').value.trim() : ''; if (!tema) { toast('Informe o tema da aula.', true); return; }
      const splitList = (sel) => {
        const el = $(sel);
        return el && el.value ? el.value.split(/[,;]+/).map((s) => s.trim()).filter(Boolean) : [];
      };
      const val = (sel) => { const el = $(sel); return el ? String(el.value || '').trim() : ''; };
      const habs = splitList('#dr-hab');
      habs.forEach((h) => { if (!S.diario.habilidades.some((x) => x.codigo === h)) S.diario.habilidades.push({ codigo: h, descricao: 'Habilidade ' + h, verificado: false }); });
      const atividades = val('#dr-atividades');
      const evidencias = val('#dr-evidencias');
      const reflexao = val('#dr-refl');
      const mrdPlanejadas = splitList('#dr-mrd-plan');
      const mrdUtilizadas = splitList('#dr-mrd-refs');
      const entrada = {
        id: C.uid('e'),
        data: val('#dr-data') || new Date().toISOString().slice(0, 10),
        turma_id: val('#dr-turma') || (S.diario.turmas[0] && S.diario.turmas[0].id) || 'turma-1',
        ano_escolar: val('#dr-ano-escolar'),
        componente_curricular: val('#dr-comp'),
        unidade_relacionada: val('#dr-unidade'),
        objetivos_trabalhados: splitList('#dr-obj'),
        tipo: val('#dr-tipo') || 'aula',
        tema,
        habilidades: habs,
        atividades_realizadas: atividades,
        evidencias_aprendizagem: evidencias,
        dificuldades_observadas: val('#dr-dificuldades'),
        intervencoes_pedagogicas: val('#dr-intervencoes'),
        encaminhamentos: val('#dr-encaminhamentos'),
        materiais_utilizados: splitList('#dr-materiais'),
        referencias_mrd_planejadas: mrdPlanejadas,
        referencias_mrd_utilizadas: mrdUtilizadas,
        referencias_mrd: mrdUtilizadas,
        resumo: [atividades, evidencias].filter(Boolean).join(' | '),
        reflexao,
        destaque: Boolean(atividades || evidencias)
      };
      S.diario.entradas.push(entrada);
      saveDiario(); render(); toast('Registro estruturado adicionado ao diário.');
    },
    dlportfolio: () => { const P = window.MathLabPortfolio; if (S.diario && P) dl('portfolio-docente.html', 'text/html', P.montarHtml(S.diario, portCfg(S.diario))); },
    dlmural: () => { const P = window.MathLabPortfolio; if (S.diario && P) dl('portfolio-mural-turmas.html', 'text/html', P.montarMural(S.diario, portCfg(S.diario))); },
    printportfolio: () => { const P = window.MathLabPortfolio; if (S.diario && P) printHTML(P.montarHtml(S.diario, portCfg(S.diario))); },
    dlflipbook: async () => {
      const P = window.MathLabPortfolio; if (!S.diario || !P) return;
      try {
        // Biblioteca embutida no pacote pelo build: baixar o flipbook
        // funciona também abrindo o aplicativo do disco, sem rede. A busca
        // no arquivo vendor fica só como reserva para pacotes antigos.
        let lib = P.libPageFlip;
        if (!lib) {
          const r = await fetch('assets/vendor/page-flip/page-flip.browser.js'); if (!r.ok) throw new Error('HTTP ' + r.status);
          lib = await r.text();
        }
        dl('portfolio-docente-flipbook.html', 'text/html', P.montarFlipbook(S.diario, portCfg(S.diario), { lib }));
      } catch (e) { toast('Não foi possível gerar o flipbook agora. (' + e.message + ')', true); }
    },
    portperfil: (el) => { S.portPerfil = el.value; savePort(); render(); },
    importportcfg: (el) => {
      const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader();
      rd.onload = () => {
        try { const j = JSON.parse(rd.result); if (j.schema_versao !== 'portfolio.1') throw new Error('arquivo não é portfolio.1'); S.portCfg = j; S.portPerfil = window.MathLabPortfolio.PERFIS[j.perfil] ? j.perfil : 'escolar'; savePort(); render(); toast('Configuração do portfólio importada.'); }
        catch (e) { toast('Configuração inválida: ' + e.message, true); }
      };
      rd.readAsText(f);
    },
    limparportcfg: () => { S.portCfg = null; S.portPerfil = 'escolar'; savePort(); render(); },
    mrdconnect: async () => {
      const svc = mrdSvc();
      if (!svc || !svc.connectWithPicker) return;
      const res = await svc.connectWithPicker();
      if (res && res.cancelled) return;
      if (!res || !res.ok) {
        render();
        toast((res && res.error) || 'Não foi possível conectar o arquivo da Biblioteca MRD.', true);
        return;
      }
      S.motion.mrdWork = ''; S.motion.mrdSection = '';
      saveMotionState(); render();
      toast('Biblioteca MRD conectada: ' + res.status.worksCount + ' obra(s) e ' + res.status.sectionsCount + ' seção(ões).', false);
    },
    mrdsynchandle: async () => {
      const svc = mrdSvc();
      if (!svc || !svc.reopenFromSavedHandle) return;
      const res = await svc.reopenFromSavedHandle({ requestPermission: true });
      if (!res || !res.ok) {
        render();
        toast((res && res.error) || 'Falha ao reabrir o arquivo conectado da Biblioteca MRD.', true);
        return;
      }
      S.motion.mrdWork = ''; S.motion.mrdSection = '';
      saveMotionState(); render();
      toast('Biblioteca MRD atualizada: ' + res.status.worksCount + ' obra(s) e ' + res.status.sectionsCount + ' seção(ões).', false);
    },
    mrdverify: async () => {
      const svc = mrdSvc();
      if (!svc) return;
      const r = await svc.verifyIntegrity();
      toast(r.ok ? 'Integridade da Biblioteca MRD confirmada (' + r.computedHash + ').' : ('Falha na integridade da MRD: ' + r.error), !r.ok);
    },
    mrdclear: async () => {
      const svc = mrdSvc();
      if (!svc) return;
      await svc.clearLibrary();
      S.motion.mrdWork = ''; S.motion.mrdSection = '';
      saveMotionState(); render();
      toast('Dados locais da Biblioteca MRD removidos deste navegador.', false);
    },
    mrdclearSel: async () => {
      const svc = mrdSvc();
      if (!svc) return;
      const r = await svc.clearSelections();
      if (!r.ok) { render(); toast(r.error || 'Falha ao limpar seleções.', true); return; }
      S.motion.mrdWork = ''; S.motion.mrdSection = '';
      saveMotionState(); render();
      toast('Seleções da Biblioteca MRD limpas.', false);
    },
    mrdvolfilter: (el) => { S.mrdVol = el.dataset.v || ''; render(); },
    mrdselvolume: async (el) => {
      const svc = mrdSvc(); if (!svc) return;
      const r = await svc.selectVolume(el.dataset.v || '');
      render();
      if (!r.ok) { toast(r.error || 'Não foi possível selecionar o volume.', true); return; }
      toast(el.dataset.v + ' selecionado (' + r.obras.length + ' obra(s), modo ' + (r.modo === 'oficial' ? 'volume oficial' : 'inferido por conteúdo, confira') + ').', r.modo !== 'oficial');
    },
    mrdcomando: async () => {
      toast((await copy('npm run export:aulas-visuais')) ? 'Comando copiado. Rode na pasta da MRD e depois atualize aqui.' : 'Não consegui copiar. Comando: npm run export:aulas-visuais', false);
    },
    mrdselwork: async (el) => {
      const svc = mrdSvc();
      if (!svc) return;
      const id = el.dataset.id;
      const has = svc.getSelections().some((s) => s.workId === id && !s.sectionTitle);
      const r = has ? await svc.removeSelection(id, null) : await svc.selectReference(id, null);
      if (!r.ok) toast(r.error || 'Falha ao persistir seleção no IndexedDB.', true);
      render();
    },
    isosel: (el) => {
      const I = window.MathLabIsoLab;
      const c = I ? I.cena(el.dataset.id) : null;
      if (!c) return;
      const sug = c.mediacaoSugerida || {};
      S.isolab.selectedId = c.id;
      S.isolab.passo = 1;
      S.isolab.posterLoadedFor = '';
      S.isolab.erroComum = sug.erroComum || '';
      S.isolab.perguntaDisparadora = sug.perguntaDisparadora || '';
      S.isolab.suporteDUA = sug.suporteDUA || '';
      S.isolab.aprovadoMediacao = false;
      S.isolab.aprovadoPlano = false;
      S.isolab.aprovadoRoteiro = false;
      S.isolab.saidaTipo = '';
      try { if (window.history && typeof window.history.replaceState === 'function') window.history.replaceState(null, '', '#isolab=' + encodeURIComponent(c.id) + '&passo=1'); } catch (_) {}
      render();
    },
    isopasso: (el) => {
      const I = window.MathLabIsoLab;
      const c = I && S.isolab.selectedId ? I.cena(S.isolab.selectedId) : null;
      if (!c) return;
      const delta = Number(el.dataset.d) || 0;
      const next = Math.max(1, Math.min(c.totalPassos || 1, (Number(S.isolab.passo) || 1) + delta));
      S.isolab.passo = next;
      try { if (window.history && typeof window.history.replaceState === 'function') window.history.replaceState(null, '', '#isolab=' + encodeURIComponent(c.id) + '&passo=' + next); } catch (_) {}
      render();
    },
    isoloadposter: () => {
      const I = window.MathLabIsoLab;
      const c = I && S.isolab.selectedId ? I.cena(S.isolab.selectedId) : null;
      if (!c) return;
      S.isolab.posterLoadedFor = c.id + ':' + (Number(S.isolab.passo) || 1);
      render();
    },
    isoaplicar: () => {
      const mat = isoMaterialAlvo();
      if (!mat) { toast('Selecione uma cena do IsoLab primeiro.', true); return; }
      if (!S.draft) {
        const p = newProject(mat.discipline || 'Matemática', mat.discipline || 'Matemática', mat.level || '');
        const rec = addMaterial(p, mat, 'IsoLab ' + mat.ecossistema.isolab.cenaId);
        openMat(p.id, rec.id);
      } else {
        S.draft = mat;
        S.dirty = true;
        saveAutosaveNow();
      }
      render();
      toast('Cena IsoLab aplicada ao material no contrato mathlab.material/2 (v2.4).', false);
    },
    isosaida: (el) => {
      const tipo = el.dataset.t || '';
      if (!tipo) return;
      S.isolab.saidaTipo = tipo;
      render();
    },
  };

  document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el || el.type === 'checkbox' || el.type === 'file') return; if (A[el.dataset.a]) A[el.dataset.a](el, e); });
  document.addEventListener('change', async (e) => {
    const el = e.target; if (!el) return;
    if (el.dataset.motion) {
      S.motion[el.dataset.motion] = ['duration','fps','width','height'].includes(el.dataset.motion) ? Number(el.value) : el.value;
      if (el.dataset.motion === 'mrdWork') S.motion.mrdSection = '';
      saveMotionState(); if (el.dataset.motion === 'mrdWork') render(); return;
    }
    if (el.dataset.a === 'bimpedstatus') {
      const b = bimLoad();
      const P = window.MathLabPlanejamento;
      if (P && b.fila) {
        const up = P.atualizarEstadoPedido(b.fila, el.dataset.id, el.value);
        if (up.ok) { b.fila = up.fila; bimPersist(); render(); }
      }
      return;
    }
    if (el.dataset.isoFilter) {
      S.isolab[el.dataset.isoFilter] = el.value;
      if (el.dataset.isoFilter === 'area') S.isolab.assunto = '';
      render();
      return;
    }
    if (el.dataset.isoCheck) {
      S.isolab[el.dataset.isoCheck] = Boolean(el.checked);
      render();
      return;
    }
    if (el.dataset.isoField) {
      if (el.dataset.isoField === 'passo') {
        const I = window.MathLabIsoLab;
        const c = I && S.isolab.selectedId ? I.cena(S.isolab.selectedId) : null;
        const max = c ? (c.totalPassos || 1) : 1;
        S.isolab.passo = Math.max(1, Math.min(max, Number(el.value) || 1));
        if (c) { try { if (window.history && typeof window.history.replaceState === 'function') window.history.replaceState(null, '', '#isolab=' + encodeURIComponent(c.id) + '&passo=' + S.isolab.passo); } catch (_) {} }
      } else {
        S.isolab[el.dataset.isoField] = el.value;
      }
      render();
      return;
    }
    if (el.dataset.a === 'mrdtogglesec') {
      const svc = mrdSvc();
      if (svc) {
        const r = el.checked ? await svc.selectReference(el.dataset.id, el.dataset.sec) : await svc.removeSelection(el.dataset.id, el.dataset.sec);
        if (!r.ok) toast(r.error || 'Falha ao persistir seleção no IndexedDB.', true);
        render();
      }
      return;
    }
    if (el.dataset.a === 'mrdconfirmvol') {
      const svc = mrdSvc();
      if (svc) {
        const r = await svc.confirmarVolumeObra(el.dataset.id, el.value || null);
        if (!r.ok) toast(r.error || 'Falha ao persistir confirmação de volume.', true);
        else toast(el.value ? ('Volume confirmado pelo professor: ' + el.value) : 'Classificação automática restaurada.', false);
        render();
      }
      return;
    }
    if (el.dataset.a === 'mrdfile' && el.files && el.files[0]) {
      const file = el.files[0];
      if (file.size > 5 * 1024 * 1024) { toast('Arquivo MRD acima do limite de 5 MB.', true); el.value = ''; return; }
      try {
        const svc = mrdSvc();
        if (!svc) throw new Error('Serviço MRD indisponível.');
        const text = await file.text();
        const res = svc.importFromText ? await svc.importFromText(text) : await svc.importExport(JSON.parse(text));
        if (!res.ok) { render(); throw new Error(res.error); }
        S.motion.mrdWork = ''; S.motion.mrdSection = ''; saveMotionState(); render();
        toast('Biblioteca MRD importada: ' + res.status.worksCount + ' obra(s) e ' + res.status.sectionsCount + ' seção(ões).', false);
      } catch (err) { render(); toast('Exportação MRD rejeitada: ' + err.message, true); }
      el.value = ''; return;
    }
    if (el.id !== 'rv-audio' || !el.files || !el.files[0]) return;
    const f = el.files[0]; const rv = S.apres.rv;
    try { rvAudio = await window.MathLabVideoRender.decodificarAudio(await f.arrayBuffer()); rv.audioNome = f.name; rv.erro = ''; }
    catch (err) { rvAudio = null; rv.audioNome = ''; rv.erro = 'Não consegui ler esse áudio. Tente mp3 ou wav.'; }
    rv.url = ''; render();
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.curFilter && el.dataset.curFilter !== 'busca') {
      S.curriculumFilter = S.curriculumFilter || { segmento: '', bimestre: '', busca: '' };
      S.curriculumFilter[el.dataset.curFilter] = el.value;
      render(); return;
    }
    if (el.dataset.curForm && el.dataset.curForm !== 'currBusca') {
      S.form[el.dataset.curForm] = el.value;
      if (el.dataset.curForm === 'currAno' && el.value) {
        const yObj = CURR_YEARS.find((x) => String(x[0]) === String(el.value));
        if (yObj && (!S.form.level || CURR_YEARS.some((x) => x[1] === S.form.level))) S.form.level = yObj[1];
      }
      saveFormDraft(); render(); return;
    }
    if (el.dataset.formPlan) { S.planId = el.value; render(); return; }
    if (el.dataset.form === 'contentProfile' && C.PROFILE_SECTIONS[el.value]) {
      S.form.contentProfile = el.value;
      S.form.sections = C.PROFILE_SECTIONS[el.value].slice();
      render(); return;
    }
    if (el.dataset.form === 'type' || el.dataset.form === 'stageOverride' || el.dataset.form === 'currAno' || el.dataset.form === 'currBim') {
      S.form[el.dataset.form] = el.value;
      saveFormDraft();
      render(); return;
    }
    if (el.dataset.ganchoNum && el.dataset.f) {
      const bruto = String(el.value || '').trim().replace(',', '.');
      const valor = Number(bruto), min = Number(el.dataset.min), max = Number(el.dataset.max);
      const erro = document.getElementById(el.id + '_erro');
      if (!bruto || !Number.isFinite(valor) || valor < min || valor > max) {
        el.setAttribute('aria-invalid', 'true');
        if (erro) { erro.hidden = false; erro.textContent = 'Número inválido: use um valor entre ' + min + ' e ' + max + '. O desenho continua com o valor anterior.'; }
        toast('Número inválido no visual do gancho. Confira o campo destacado.', true);
        return;
      }
      el.removeAttribute('aria-invalid');
      if (erro) { erro.hidden = true; erro.textContent = ''; }
      setPath(el.dataset.f, valor);
      S.dirty = true; scheduleAutosave(); render(); return;
    }
    if (el.dataset.f === 'poster.showCharacter' || el.dataset.f === 'poster.characterPose' || el.dataset.f === 'poster.profAleDiscipline') {
      setPath(el.dataset.f, el.type === 'checkbox' ? el.checked : el.value);
      S.dirty = true; scheduleAutosave(); render(); return;
    }
    if ((el.type === 'checkbox' || el.type === 'file' || el.tagName === 'SELECT') && el.dataset.a && A[el.dataset.a]) A[el.dataset.a](el, e);
    else if (el.dataset.vis === 'kind') { S.vis.kind = el.value; S.vis.text = { numberLine: '-6, 6, -2, 5', timeline: '1789 | Revolução Francesa\n1822 | Independência do Brasil', flow: 'Observar\nFormular hipótese\nTestar\nConcluir', conceptMap: 'Tema central\nConceito A\nConceito B\nConceito C' }[el.value]; render(); }
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.motion) { S.motion[el.dataset.motion] = ['duration','fps','width','height'].includes(el.dataset.motion) ? Number(el.value) : el.value; saveMotionState(); return; }
    if (el.dataset.a === 'motionSeek' && S.motion.runtime) { S.motion.runtime.controller.seek(Number(el.value)); return; }
    if (el.dataset.curFilter === 'busca') {
      const pos = el.selectionStart;
      S.curriculumFilter = S.curriculumFilter || { segmento: '', bimestre: '', busca: '' };
      S.curriculumFilter.busca = el.value;
      render();
      const search = $('#cur-busca');
      if (search) { search.focus(); try { search.setSelectionRange(pos, pos); } catch (_) { /* input search nem sempre aceita seleção */ } }
      return;
    }
    if (el.dataset.libsearch) {
      const pos = el.selectionStart; S.libQuery = el.value; render();
      const inp2 = $('#libSearch'); if (inp2) { inp2.focus(); try { inp2.setSelectionRange(pos, pos); } catch (_) { /* ignora */ } }
      return;
    }
    if (el.dataset.a === 'mrdsearch') {
      const pos = el.selectionStart; S.mrdQuery = el.value; render();
      const inp2 = $('#mrd-search'); if (inp2) { inp2.focus(); try { inp2.setSelectionRange(pos, pos); } catch (_) { /* ignora */ } }
      return;
    }
    if (el.dataset.isoFilter === 'busca') {
      const pos = el.selectionStart; S.isolab.busca = el.value; render();
      const inp2 = $('#iso-busca'); if (inp2) { inp2.focus(); try { inp2.setSelectionRange(pos, pos); } catch (_) { /* ignora */ } }
      return;
    }
    if (el.dataset.pu) {
      const bp = curPlan(); const [i, k] = el.dataset.pu.split('.'); if (bp && bp.units[+i]) { bp.units[+i][k] = el.value; persist(); const st = $('#plano-estado'); if (st) { const e2 = C.estadoBlueprint(bp); st.textContent = e2.texto; st.className = 'pill ' + (e2.aprovado ? 'ok' : 'warn'); } }
      return;
    }
    if (el.dataset.bim) { const bb = bimLoad(); bb[el.dataset.bim] = el.value; bimPersist(); return; }
    if (el.dataset.src) { S.form.srcDraft[el.dataset.src] = el.value; return; }
    if (el.dataset.book) { S.book[el.dataset.book] = el.value; return; }
    if (el.dataset.vid) { S.apres.vid[el.dataset.vid] = el.value; S.apres.vid.res = null; return; }
    if (el.dataset.apres) { S.apres[el.dataset.apres] = el.value; S.apres.show = false; apresPersist(); return; }
    if (el.dataset.curForm === 'currBusca') {
      const pos = el.selectionStart;
      S.form.currBusca = el.value;
      saveFormDraft(); render();
      const s2 = $('#cr-curr-busca');
      if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (_) { /* ignora */ } }
      return;
    }
    if (el.dataset.currCustom) {
      S.form.currCustom = S.form.currCustom || {};
      S.form.currCustom[el.dataset.currCustom] = el.value;
      saveFormDraft();
      const sum = $('.cr-summary');
      if (sum && S.tab === 'criar') {
        const selSecs = Array.isArray(S.form.sections) ? S.form.sections : C.PROFILE_SECTIONS.completo;
        sum.outerHTML = resumoCriarHtml(S.form, selSecs);
      }
      return;
    }
    if (el.dataset.form) {
      const wasStructured = hasStructuredCurriculum(S.form.discipline);
      S.form[el.dataset.form] = el.value;
      saveFormDraft();
      if (el.dataset.form === 'discipline') {
        const isNowStructured = hasStructuredCurriculum(S.form.discipline);
        if (wasStructured !== isNowStructured && S.tab === 'criar') { render(); return; }
        const eh = $('#epistemicHint'); if (eh) eh.innerHTML = epistHintHtml(S.form);
      }
      if (el.dataset.form === 'level') {
        const cb = $('#stageCalibrationBody'); if (cb) cb.innerHTML = calibBodyHtml(S.form);
        const sel = $('#cr-stage'); if (sel && sel.options && sel.options[0]) sel.options[0].textContent = 'Automático (' + C.calibrateStage(S.form.level, 'auto').label + ')';
      }
      if (el.dataset.form === 'pasted') {
        const hasTxt = !!String(el.value || '').trim();
        S.form.aiState = hasTxt ? 'resposta_recebida' : (S.form.externalConfirmed && S.form.lastPedido ? 'execucao_externa' : (S.form.lastPedido ? 'pedido_preparado' : ''));
        saveFormDraft();
        const badge = $('#aiStateBadge');
        const aiObj = AI_STATES.find((x) => x.id === deriveAiState());
        if (badge && aiObj) {
          badge.className = 'pill ' + (aiObj.tone === 'bad' ? 'bad' : aiObj.tone === 'warn' ? 'warn' : 'ok');
          badge.textContent = aiObj.icon + ' ' + (aiObj.id === 'documento_exportado' ? exportBadgeText() : aiObj.label);
        }
      }
      if (S.tab === 'criar' && ['discipline', 'level', 'topic', 'duration', 'duaNotas'].includes(el.dataset.form)) {
        const sum = $('.cr-summary');
        if (sum) {
          const selSecs = Array.isArray(S.form.sections) ? S.form.sections : C.PROFILE_SECTIONS.completo;
          sum.outerHTML = resumoCriarHtml(S.form, selSecs);
        }
      }
      return;
    }
    if (el.dataset.vis) { if (el.dataset.vis !== 'kind') S.vis[el.dataset.vis] = el.value; return; }
    if (el.dataset.folhaField) {
      const tipo = el.dataset.folhaTipo;
      let valor = el.value;
      if (tipo === 'numero' || tipo === 'inteiro') {
        const n = FOLHA ? FOLHA.parseNumero(el.value) : NaN;
        valor = Number.isFinite(n) ? n : el.value;
      }
      setPath(el.dataset.folhaField, valor);
      S.dirty = true; scheduleAutosave();
      const m = $('#dirtymark'); if (m) { m.className = 'dirty'; m.textContent = '● salvando...'; }
      const idx = Number((/^blocks\.(\d+)\./.exec(el.dataset.folhaField) || [])[1]);
      const b = S.draft.blocks[idx];
      if (b && b.illustration && b.illustration.recipe && FOLHA) {
        const erros = FOLHA.validar(b.illustration.recipe);
        const pv = document.getElementById('folha-preview-' + idx);
        if (pv) pv.innerHTML = FOLHA.renderizar(b.illustration.recipe, { perfil: 'estudante' });
        const box = document.getElementById('folha-erros-' + idx);
        if (box) box.innerHTML = erros.length ? '<div class="ml-folha-erros"><strong>Corrija antes de revisar:</strong><ul>' + erros.map((e) => '<li>' + esc(e.mensagem) + '</li>').join('') + '</ul></div>' : '<p class="pill ok">Parâmetros válidos. Revise a folha abaixo para liberar o estudante.</p>';
      }
      return;
    }
    if (el.dataset.f) {
      if (el.dataset.ganchoNum) return;
      setPath(el.dataset.f, el.type === 'checkbox' ? el.checked : el.dataset.lines ? el.value.split('\n').map((x) => x.trim()).filter(Boolean) : el.value);
      const kindMatch = /^blocks\.(\d+)\.gancho\.visual\.kind$/.exec(el.dataset.f);
      if (kindMatch && C.ganchoParametrosPadrao) {
        const b = S.draft.blocks[+kindMatch[1]];
        if (b && b.gancho && b.gancho.visual) {
          if (!b.gancho.visual.parametros || typeof b.gancho.visual.parametros !== 'object') b.gancho.visual.parametros = {};
          const padrao = C.ganchoParametrosPadrao(el.value);
          Object.keys(padrao).forEach((k) => { if (b.gancho.visual.parametros[k] == null) b.gancho.visual.parametros[k] = padrao[k]; });
        }
      }
      if (el.dataset.f === 'revisao.aprovado') {
        if (el.checked) { S.draft.revisao.data = S.draft.revisao.data || new Date().toISOString().slice(0, 10); S.draft.revisao.hash = C.hashConteudo(S.draft); }
        else { S.draft.revisao.hash = ''; S.draft.revisao.data = ''; }
      }
      S.dirty = true; const m = $('#dirtymark'); if (m) { m.className = 'dirty'; m.textContent = '● salvando...'; }
      if (el.dataset.f === 'revisao.aprovado' || el.dataset.f === 'revisao.revisadoPor') saveAutosaveNow();
      else scheduleAutosave();
      const rs = $('#revisao-estado'); if (rs) { const e = C.estadoRevisao(S.draft); rs.textContent = e.texto; rs.className = 'pill ' + (e.validado ? 'ok' : 'warn'); }
      if (S.tab === 'poster' && S.draft.poster) { const pv = $('#posterPreview'); if (pv) pv.innerHTML = (S.draft.poster.coverClean !== false ? '<div style="margin-bottom:16px">' + C.renderCleanCover(S.draft) + '</div>' : '') + C.renderPoster(S.draft.poster, S.draft.author, S.draft.epistemicType); }
      if (/^blocks\.\d+\.(?:type|title|content|svg|image\.alt|illustration\.|gancho\.)/.test(el.dataset.f) || el.dataset.f === 'poster.illustrationsEnabled' || el.dataset.f === 'qrPlataforma') render();
    }
  });
  /* ---------- navegação por teclado WAI-ARIA em tablists (#groups e #tabs) e radiogroups ---------- */
  document.addEventListener('keydown', (e) => {
    const radio = e.target && e.target.closest && e.target.closest('[role="radio"]');
    if (radio) {
      const rg = radio.closest('[role="radiogroup"]');
      if (rg && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        const items = Array.from(rg.querySelectorAll('[role="radio"]'));
        const cur = items.indexOf(radio);
        if (cur >= 0 && items.length > 1) {
          e.preventDefault();
          const step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
          const next = items[(cur + step + items.length) % items.length];
          if (next && next.dataset.a && A[next.dataset.a]) {
            const c = next.dataset.c, v = next.dataset.v;
            A[next.dataset.a](next, e);
            const fresh = document.querySelector('[role="radio"][data-c="' + c + '"][data-v="' + v + '"]');
            if (fresh) fresh.focus();
          }
          return;
        }
      }
    }
    const tab = e.target && e.target.closest && e.target.closest('[role="tab"]');
    if (!tab) return;
    const list = tab.closest('[role="tablist"]');
    if (!list) return;
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const items = Array.from(list.querySelectorAll('[role="tab"]'));
    if (!items.length) return;
    const cur = items.indexOf(tab);
    let next = cur;
    if (e.key === 'ArrowRight') next = (cur + 1) % items.length;
    else if (e.key === 'ArrowLeft') next = (cur - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    e.preventDefault();
    const target = items[next];
    if (!target) return;
    if (target.dataset.a && A[target.dataset.a]) A[target.dataset.a](target, e);
    const sel = target.dataset.g ? '[data-g="' + target.dataset.g + '"]' : (target.dataset.t ? '[data-t="' + target.dataset.t + '"]' : null);
    const fresh = sel ? list.querySelector(sel) : null;
    if (fresh) fresh.focus();
  });

  /* ---------- drag-and-drop de .json na dropzone de Criar ---------- */
  document.addEventListener('dragover', (e) => {
    const dz = e.target && e.target.closest && e.target.closest('#importDropzone');
    if (!dz) return;
    e.preventDefault();
    dz.classList.add('dragover');
  });
  document.addEventListener('dragleave', (e) => {
    const dz = e.target && e.target.closest && e.target.closest('#importDropzone');
    if (dz) dz.classList.remove('dragover');
  });
  document.addEventListener('drop', (e) => {
    const dz = e.target && e.target.closest && e.target.closest('#importDropzone');
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove('dragover');
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) importJsonFile(f);
  });

  window.addEventListener('beforeunload', (e) => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- tema claro/escuro (respeita prefers-color-scheme; toggle na sessão) ---------- */
  function applyTheme(t) {
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
    const btn = $('#themeBtn');
    if (btn) {
      const isDark = t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.innerHTML = (isDark ? '☀️' : '🌙') + ' <span>' + (isDark ? 'Claro' : 'Escuro') + '</span>';
    }
  }
  try { applyTheme(sessionStorage.getItem('mathlab.theme') || ''); } catch (e) { applyTheme(''); }
  const themeBtn = $('#themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const next = cur ? (cur === 'dark' ? 'light' : 'dark') : (sysDark ? 'light' : 'dark');
      try { sessionStorage.setItem('mathlab.theme', next); } catch (e) { /* ignora */ }
      applyTheme(next);
    });
  }

  /* ---------- versão unificada a partir do manifest.json ---------- */
  function setVersionText(verTopText, verFootText) {
    const vt = $('#verTop'), vf = $('#ver');
    if (vt) vt.textContent = verTopText;
    if (vf) vf.textContent = verFootText;
  }
  function applyManifestVersion(m) {
    if (!m || !m.motor) return;
    const top = 'motor v' + m.motor;
    const foot = 'motor v' + m.motor + (m.pacote ? ' · pacote ' + m.pacote : '') + (m.contrato && m.contrato.schema ? ' · ' + m.contrato.schema : '');
    setVersionText(top, foot);
  }
  setVersionText('motor v' + C.VERSION, 'motor v' + C.VERSION);
  if (window.MATHLAB_MANIFEST) {
    applyManifestVersion(window.MATHLAB_MANIFEST);
  } else if (typeof fetch === 'function') {
    fetch('manifest.json').then((r) => (r.ok ? r.json() : null)).then(applyManifestVersion).catch(() => { /* offline / standalone usa C.VERSION */ });
  }

  const st = document.createElement('style'); st.textContent = C.COVER_CSS + '\n' + C.POSTER_CSS; document.head.appendChild(st);
  /* CSS do KaTeX embutido (slides em blob:, srcdoc e arquivo baixado não enxergam href relativo) */
  if (typeof C.prepararKatexCss === 'function') C.prepararKatexCss().catch(() => {});
  /* UX1: busca de função pelo nome, fora do #main para o render não
     apagar o que o professor está digitando. */
  (function ligarBuscaFuncao() {
    const inp = $('#buscaFuncao'), box = $('#buscaFuncaoResultados');
    if (!inp || !box || !window.MathLabBuscaFuncao) return;
    const mostrar = () => {
      const termo = inp.value.trim();
      const achados = window.MathLabBuscaFuncao.buscar(termo);
      box.hidden = false;
      box.innerHTML = (termo ? '' : '<p class="muted" style="margin:4px 2px">Missões frequentes. Digite o nome da função, por exemplo fiscal, capa ou exportar.</p>') +
        (achados.length
          ? achados.map((e) => '<button class="busca-funcao-item" type="button" role="option" data-a="tab" data-t="' + e.tab + '"><b>' + esc(e.nome) + '</b> <span class="pill">' + esc(e.grupo) + '</span><br><span class="muted">' + esc(e.frase) + '</span></button>').join('')
          : '<p class="muted" style="margin:4px 2px">Nenhuma função com esse nome. Tente bimestre, capa, slides, referência ou ajuda.</p>');
    };
    inp.addEventListener('input', mostrar);
    inp.addEventListener('focus', mostrar);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { inp.value = ''; box.hidden = true; }
      if (e.key === 'Enter') { const primeiro = box.querySelector('[data-a="tab"]'); if (primeiro) { e.preventDefault(); primeiro.click(); box.hidden = true; } }
    });
    box.addEventListener('click', () => { box.hidden = true; });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inp.focus(); inp.select(); }
    });
  })();
  render();
  if (mrdSvc()) {
    mrdSvc().hydrate().then(() => { render(); }).catch(() => {});
  }
  window.__mathlab = { S, lib: () => lib, mrd: () => mrdSvc(), A, render, AI_STATES, deriveAiState, exportFormatLabel, exportBadgeText, markExported, printHTML, exportPdf, saveAutosaveNow, readPendingAutosave, clearAutosave, storageUsageInfo };
})();
