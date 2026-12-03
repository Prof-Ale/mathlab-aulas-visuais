/* MathLab Aulas Visuais — interface. Tudo roda no navegador; nada é enviado a servidor algum. */
(function () {
  'use strict';
  const C = window.MathLabCore, esc = C.esc, D = window.MathLabDominios || null, LV = window.MathLabLivro || null, FT = window.MathLabFontes || null;
  const KEY = 'mathlab.lib.v2';
  const AUTOSAVE_KEY = 'mathlab.autosave.v1';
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

  const S = { tab: lib.projects.length ? 'biblioteca' : 'criar', pid: null, mid: null, draft: null, dirty: false, isPreviewExample: false, flowStep: 1, libQuery: '', showPrev: false, showVers: false, showArch: false,
    curriculumFilter: { segmento: '', bimestre: '', busca: '' },
    diario: (() => { try { return JSON.parse(localStorage.getItem('mathlab.diario.v1') || 'null'); } catch (e) { return null; } })(),
    apres: { fonte: 'md', md: '', gab: false, show: false, vid: { txt: '', palavras: 115, avatar: 'nao', livre: false, res: null } },
    book: { extra: [], draftMd: '', editId: null, sel: [], title: '', subtitle: '', author: '', glossary: true, answers: true, references: true, show: false },
    form: { estilo: 'equilibrado', inclusivo: true, personagem: 'nao', author: C.DEFAULT_AUTHOR, discipline: '', level: '', topic: '', duration: '1 aula de 50 minutos', objectives: '', type: 'auto', contentProfile: 'completo', sections: C.PROFILE_SECTIONS.completo.slice(), stageOverride: 'auto', registro: 'escolar', destinatario: 'estudante', target: '', pasted: '', lastPedido: '', domainId: '', domainResp: '', srcSel: [], srcDraft: { title: '', authors: '', year: '', venue: '', url: '', text: '', access: 'PARTIAL' } }, vis: { kind: 'numberLine', text: '-6, 6, -2, 5', title: '' } };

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
      if (m) { m.className = 'pill bad'; m.innerHTML = '⚠️ falha ao salvar automaticamente — <button class="b danger sm" type="button" data-a="backup">Baixar backup</button>'; }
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
  function printHTML(html) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    f.onload = () => setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 3000); }, 300); f.srcdoc = html;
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
      desc: '<strong>Criar</strong> — monte o pedido, gere com a IA externa e importe o JSON. As abas de Revisar abrem quando houver um material.',
      tabs: [['criar', '✨ Criar'], ['plano', '🧭 Plano por unidades'], ['curriculo', '🗂 Currículo 2027']]
    },
    revisar: {
      label: 'Revisar',
      desc: '<strong>Revisar</strong> — ferramentas sobre o material aberto (edição, capa, apostila A4, auditoria e exportação).',
      tabs: [['editor', '✏️ Editor'], ['poster', '🖼️ Capa (pôster)'], ['apostila', '📘 Apostila completa'], ['auditoria', '🔍 Auditoria'], ['exportar', '📤 Exportar']]
    },
    organizar: {
      label: 'Organizar',
      desc: '<strong>Organizar</strong> — sua biblioteca, livros, slides e vídeo curto, e diário docente.',
      tabs: [['biblioteca', '📚 Biblioteca'], ['livro', '📖 Livro'], ['apresentacao', '🎞️ Slides e vídeo'], ['diario', '📒 Diário & Portfólio <span class="beta-tag">Beta</span>']]
    }
  };
  const NEED = ['editor', 'poster', 'apostila', 'auditoria', 'exportar'];
  const EMPTY_HELP = {
    editor: ['O Editor', 'organiza o material em blocos editáveis, histórico de versões e validação humana do professor.'],
    poster: ['A Capa (pôster)', 'monta a capa visual da apostila com caixas numeradas, destaque e prompt de imagem.'],
    apostila: ['A Apostila completa', 'junta capa e miolo paginado em A4 com sumário, blocos didáticos e referências.'],
    auditoria: ['A Auditoria', 'confere o material em 10 categorias e aponta o que verificar — sem nunca aprovar por você.'],
    exportar: ['Exportar', 'gera apostila para imprimir, slides para projetar e arquivo do material para continuar editando, direto no navegador.']
  };
  function groupOf(tab) {
    if (tab === 'criar' || tab === 'plano' || tab === 'curriculo') return 'criar';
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
    if (gdEl) gdEl.innerHTML = S.tab === 'ajuda' ? '<strong>Ajuda</strong> — como configurar sua IA externa, gerar PDF e entender as opções do MathLab.' : GROUPS[activeGroup].desc;

    $('#tabs').innerHTML = GROUPS[activeGroup].tabs.map((t) => {
      const locked = NEED.includes(t[0]) && !S.draft;
      const sel = S.tab === t[0];
      return '<button id="tab-' + t[0] + '" class="subtab' + (sel ? ' on' : '') + (locked ? ' locked' : '') + '" type="button" role="tab" aria-selected="' + (sel ? 'true' : 'false') + '" aria-controls="main" tabindex="' + (sel ? '0' : '-1') + '" data-a="tab" data-t="' + t[0] + '"' + (locked ? ' title="Precisa de um material aberto — clique para ver o que faz ou abrir o exemplo"' : '') + '>' + t[1] + (locked ? ' 🔒' : '') + '</button>';
    }).join('');

    const v = { biblioteca: vBib, criar: vCriar, plano: vPlano, curriculo: vCurriculo, livro: vLivro, apresentacao: vApres, editor: vEditor, poster: vPoster, apostila: vApostila, auditoria: vAud, exportar: vExp, diario: vDiario, ajuda: vAjuda }[S.tab];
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
  function vPlano() {
    const f = S.form, plans = lib.plans || [], bp = curPlan();
    let h = '<div class="card"><h2>Plano por unidades</h2><p class="muted">Para materiais grandes: primeiro o plano, que você aprova; depois uma unidade por vez, sempre dentro do que foi aprovado.</p>' +
      '<div class="step"><b>1. Peça o plano ao Gem.</b> Usa a disciplina, etapa, tema e duração da aba Criar.<div class="row"><div><label for="pl-disc">Disciplina</label><input id="pl-disc" data-form="discipline" value="' + esc(f.discipline || '') + '"></div><div><label for="pl-lvl">Etapa</label><input id="pl-lvl" data-form="level" value="' + esc(f.level || '') + '"></div></div>' +
      '<div class="row"><div><label for="pl-top">Tema</label><input id="pl-top" data-form="topic" value="' + esc(f.topic || '') + '"></div><div><label for="pl-dur">Duração</label><input id="pl-dur" data-form="duration" value="' + esc(f.duration || '') + '"></div></div>' +
      '<div class="btns"><button class="b gold" data-a="copyplanreq">Copiar pedido de plano</button></div></div>' +
      '<div class="step"><b>2. Cole o plano que ele devolveu.</b><textarea data-form="planoResp" id="pl-resp" rows="5" placeholder="Cole o JSON mathlab.blueprint/1…">' + esc(f.planoResp || '') + '</textarea><div class="btns"><button class="b" data-a="importplan">Importar plano</button></div></div>';
    if (plans.length) h += '<label for="pl-sel">Plano em andamento</label><select id="pl-sel" data-form-plan="1">' + plans.map((x) => '<option value="' + esc(x.id) + '"' + (bp && bp.id === x.id ? ' selected' : '') + '>' + esc(x.title || x.topic || 'Plano') + '</option>').join('') + '</select>';
    h += '</div>';
    if (!bp) return h;
    const e = C.estadoBlueprint(bp), prox = C.proximaUnidade(bp);
    h += '<div class="card" id="card-plano"><h3>' + esc(bp.title) + '</h3><p><span class="pill ' + (e.aprovado ? 'ok' : 'warn') + '" id="plano-estado">' + esc(e.texto) + '</span></p>' +
      '<ol class="units">' + bp.units.map((u, i) => {
        const feito = bp.progress && bp.progress[u.id];
        return '<li><b>' + esc(u.id) + '</b> ' + (feito ? '<span class="pill ok">gerada</span>' : prox && prox.id === u.id ? '<span class="pill warn">próxima</span>' : '<span class="pill">pendente</span>') +
          '<label for="pu-t-' + i + '">Título</label><input id="pu-t-' + i + '" data-pu="' + i + '.title" value="' + esc(u.title) + '">' +
          '<label for="pu-g-' + i + '">Objetivo</label><input id="pu-g-' + i + '" data-pu="' + i + '.goal" value="' + esc(u.goal) + '">' +
          (u.mustCover.length ? '<p class="muted">Cobrir: ' + esc(u.mustCover.join('; ')) + '</p>' : '') + '</li>';
      }).join('') + '</ol>' +
      '<p class="muted">Se você mudar título ou objetivo de uma unidade, a aprovação fica desatualizada e é preciso aprovar de novo.</p>' +
      '<div class="row"><div><label for="pl-quem">Quem aprova (pessoa)</label><input id="pl-quem" data-form="planoQuem" value="' + esc(f.planoQuem || '') + '" placeholder="Nome do professor"></div><div class="btns"><button class="b" data-a="approveplan">Aprovar plano</button></div></div></div>';
    if (e.aprovado) {
      h += '<div class="card"><h3>Gerar por unidade</h3>' + (prox
        ? '<p>Próxima: <b>' + esc(prox.id) + '</b> ' + esc(prox.title) + '</p>' + estadoAcumHtml(bp, prox) + '<div class="btns"><button class="b gold" data-a="copyunitreq">Copiar pedido da unidade</button></div>' +
          '<label for="pl-ures">Cole a resposta do Gem (formato ' + C.UNIT_SCHEMA + ')</label><textarea id="pl-ures" data-form="unidadeResp" rows="5">' + esc(f.unidadeResp || '') + '</textarea><div class="btns"><button class="b" data-a="applyunit">Aplicar unidade</button></div>'
        : '<p>Todas as unidades foram geradas.</p>') +
        (bp.material && bp.material.blocks.length ? '<div class="btns"><button class="b" data-a="openplanmat">Abrir o material montado no editor</button></div><p class="muted">' + bp.material.blocks.length + ' blocos até agora.</p>' : '') + '</div>';
    }
    return h;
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
        return '<li><code>' + esc(code) + '</code>' + (h ? ' — ' + esc(h.descricao) + ' <span class="muted">(PDF BNCC, p. ' + esc(h.paginaPdf) + ')</span>' : ' — descritor não encontrado na base local.') + '</li>';
      }).join('');
      const dims = (o.dimensoes || []).map((d) => '<li><b>' + esc(d.id) + '</b> ' + esc(d.descricao) + '<span class="muted"> · desdobramento observável autoral · ' + esc(dimStatus.get(d.id) === 'coberto' ? 'evidência completa' : dimStatus.get(d.id) === 'parcial' ? 'evidência parcial' : 'sem evidência vinculada') + '</span></li>').join('');
      const groups = evidence.referenciasDeGrupoLegadas.length ? evidence.referenciasDeGrupoLegadas.join(', ') : 'A auditoria não encontrou localizador G/Q exportável.';
      const modules = evidence.modulos.length ? evidence.modulos.map((id) => '<code>' + esc(id) + '</code>').join(', ') : 'Nenhum módulo relacionado identificado.';
      return '<article class="card ae-card"><div class="ae-heading"><span class="pill">' + esc(o.id) + ' · ID interno</span><span class="pill">' + esc(o.localizador) + '</span><span class="pill ' + (evidence.status === 'COBERTO' ? 'ok' : evidence.status === 'NÃO COBERTO' ? 'bad' : 'warn') + '">Auditoria MathLab: ' + esc(evidence.status) + '</span><span class="pill ' + (current.estado === 'coberto' ? 'ok' : current.estado === 'parcial' ? 'warn' : '') + '">' + esc(stateLabel(current.estado)) + '</span></div>' +
        '<h3>' + esc(o.descricao) + '</h3><p class="muted">' + esc(years.get(o.ano) || '') + ' · ' + esc(o.bimestres.map((b) => 'B' + b).join(' e ')) + ' · Currículo Priorizado 2027, p. ' + esc(o.paginaOrigem) + '. Código oficial específico de AE: não publicado na fonte consultada.</p>' +
        '<div class="ae-subsection"><b>Habilidades BNCC relacionadas</b><ul>' + (bncc || '<li>Nenhuma habilidade BNCC listada na fonte consultada.</li>') + '</ul></div>' +
        '<div class="ae-subsection"><b>Dimensões observáveis</b><ul>' + dims + '</ul><p class="muted">As dimensões servem para rastreabilidade do ensino e avaliação; não são códigos nem objetivos oficiais adicionais.</p></div>' +
        '<details class="ae-evidence"><summary>Evidência técnica do MathLab no commit auditado</summary><dl><dt>Módulos</dt><dd>' + modules + '</dd><dt>Grupos legados</dt><dd>' + esc(groups) + ' — referências ordinais da auditoria; não eram IDs persistidos no sistema.</dd><dt>Simulador</dt><dd>' + esc(evidence.simulador || 'Sem evidência de simulador no relatório-base.') + '</dd><dt>Competências observadas</dt><dd>' + esc(evidence.competencias || 'Não registrada.') + '</dd><dt>Lacunas e justificativa</dt><dd>' + esc(evidence.lacunaEJustificativa || 'Não registrada.') + '</dd></dl></details></article>';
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
  function fixacaoHtml(d) {
    const K = C.CATALOGO_MATHLAB;
    if (!K) return '';
    const etapa = C.calibrateStage(d.level).id;
    const ano = C.anoDoNivel(d.level);
    const mods = K.porEtapa(etapa).filter((m) => !ano || m.ano === ano);
    if (!mods.length) return '';
    return '<div class="btns" style="margin-top:.6rem"><label for="fixmod" class="sr-only">Módulo do MathLab</label><select id="fixmod" aria-label="Módulo do MathLab para fixação" style="width:auto;max-width:100%">' +
      mods.map((m) => '<option value="' + esc(m.id) + '">' + esc(m.nome + ' (' + K.serieRotulo(m.ano) + ')') + '</option>').join('') +
      '</select><button class="b ghost" data-a="addfixacao">+ Para fixar no MathLab</button></div><p class="muted">Cria um bloco de atividade com o módulo, o link direto e a meta de acertos.</p>';
  }
  function videoCardHtml(a) {
    const v = a.vid; const res = v.res;
    const seg = (c, val, itens) => '<div class="seg" role="radiogroup">' + itens.map((x) => '<button type="button" role="radio" aria-checked="' + (String(val) === String(x[0])) + '" class="' + (String(val) === String(x[0]) ? 'on' : '') + '" data-a="vidset" data-c="' + c + '" data-v="' + x[0] + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</div>';
    let h = '<div class="card" id="vid-card" tabindex="-1"><h2>Gerar pacote de roteiro para o estúdio de vídeo</h2><p class="muted">O MathLab gera e confere o roteiro (30 a 45 s) e empacota os arquivos em <code>.zip</code>. <b>O vídeo (MP4) não é renderizado aqui:</b> ele é montado no <a href="https://github.com/Prof-Ale/studio-animacao-2d" target="_blank" rel="noopener noreferrer">Estúdio Animação 2D</a>.</p>' +
      '<ol class="muted" style="margin:6px 0 12px 18px;padding:0"><li>Copie o pedido e cole na sua IA (ChatGPT, Gemini ou Claude) para gerar o JSON do roteiro.</li><li>Cole o JSON abaixo para o MathLab conferir narração e rastreio dos fatos no material.</li><li>Baixe o pacote <code>.zip</code> (com <code>LEIA-ME.txt</code>) e descompacte no Estúdio Animação 2D para criar as cenas e renderizar o vídeo.</li></ol>' +
      '<label>Duração</label>' + seg('palavras', v.palavras, [[90, 'Curto', 'cerca de 30 s'], [115, 'Padrão', 'cerca de 38 s'], [135, 'Longo', 'cerca de 45 s']]) +
      '<label>Personagem Prof. Alê</label>' + seg('avatar', v.avatar, [['sim', 'Usar avatar', 'Pose escolhida por frase'], ['nao', 'Sem personagem', 'Só cenas e texto']]) +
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
    let h = '<div class="card"><h2>Slides (aula em sala)</h2><div class="btns"><button class="b gold sm" type="button" data-a="vidabrir">🎬 Ir para o vídeo curto</button></div><p class="muted">O vídeo curto (Reels, Shorts) fica no cartão logo abaixo, "Gerar pacote de roteiro para o estúdio de vídeo". Aqui você cria slides direto de um texto, sem precisar de apostila. Também funciona a partir de um material aberto ou da biblioteca. Saídas: slides HTML interativos para a sala e arquivo PowerPoint (.pptx).</p>' +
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
    if (r.ok) h += videoCardHtml(a);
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

  /* ---------- Biblioteca ---------- */
  function vBib() {
    const p = S.pid && proj();
    if (p) {
      return '<div class="card"><div class="btns"><button class="b ghost" data-a="closeproj">← Todos os projetos</button></div><h2>' + esc(p.name) + '</h2><p class="muted">' + esc([p.discipline, p.level].filter(Boolean).join(' · ')) + '</p>' +
        '<div class="btns"><button class="b ghost sm" data-a="dupproj" data-id="' + p.id + '">Duplicar projeto</button><button class="b ghost sm" data-a="arch" data-id="' + p.id + '">' + (p.archived ? 'Desarquivar' : 'Arquivar') + '</button><button class="b danger sm" data-a="delproj" data-id="' + p.id + '">Excluir projeto</button></div></div>' +
        '<div class="card"><h3>Materiais (' + p.materials.length + ')</h3>' + (p.materials.length ? p.materials.map((r) => {
          const d = curData(r), last = r.versions[r.versions.length - 1];
          return '<div class="list-item"><div><b>' + esc(d.title) + '</b><br><span class="muted">' + r.versions.length + ' versão(ões) · atualizado ' + fmt(last.at) + '</span> ' + lvlPill(last.audit.level) + '</div><div class="btns"><button class="b sm" data-a="openmat" data-p="' + p.id + '" data-m="' + r.id + '">Abrir</button><button class="b ghost sm" data-a="dupmat" data-m="' + r.id + '">Duplicar</button><button class="b danger sm" data-a="delmat" data-m="' + r.id + '">Excluir</button></div></div>';
        }).join('') : '<p class="muted">Nenhum material ainda. Vá em <b>Criar</b>.</p>') + '</div>' +
        '<div class="card"><details><summary>Histórico do projeto</summary>' + p.log.slice().reverse().slice(0, 40).map((l) => '<div class="muted">' + fmt(l.at) + ' — ' + esc(l.msg) + '</div>').join('') + '</details></div>';
    }
    const q = (S.libQuery || '').trim().toLowerCase();
    const vis = lib.projects.filter((x) => (S.showArch || !x.archived) && (!q || [x.name, x.discipline, x.level].concat(x.materials.map((m) => curData(m).title)).join(' ').toLowerCase().includes(q)));
    return '<div class="card"><h2>Seus projetos</h2>' +
      (lib.projects.length ? '<div class="search-row"><input id="libSearch" type="search" data-libsearch="1" value="' + esc(S.libQuery) + '" placeholder="Buscar por projeto, disciplina, etapa ou título do material…" aria-label="Buscar na biblioteca"></div>' : '') +
      (vis.length ? vis.map((x) =>
        '<div class="list-item"><div><b>' + esc(x.name) + '</b> ' + (x.archived ? '<span class="pill">arquivado</span>' : '') + '<br><span class="muted">' + esc([x.discipline, x.level].filter(Boolean).join(' · ')) + ' · ' + x.materials.length + ' material(is)</span></div><div class="btns"><button class="b sm" data-a="openproj" data-id="' + x.id + '">Abrir</button></div></div>').join('')
        : (q ? '<p class="muted">Nenhum projeto corresponde a “' + esc(S.libQuery) + '”.</p>' : '<p class="muted">Nenhum projeto ainda. Crie o primeiro abaixo ou explore o exemplo completo.</p>')) +
      '<label><input type="checkbox" data-a="toggleArch" ' + (S.showArch ? 'checked' : '') + ' style="width:auto"> mostrar arquivados</label></div>' +
      '<div class="card"><h3>Novo projeto</h3><div class="row"><div><label for="np-name">Nome</label><input id="np-name" placeholder="Ex.: 7º ano — Matemática"></div><div><label for="np-disc">Disciplina</label><input id="np-disc" placeholder="Ex.: Matemática"></div><div><label for="np-level">Etapa de ensino</label><input id="np-level" placeholder="Ex.: 7º ano do Ensino Fundamental"></div></div><div class="btns"><button class="b gold" data-a="newproj">Criar projeto</button><button class="b ghost" data-a="previewdemo">👁️ Ver exemplo completo</button></div></div>' +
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
        ? '<b>Detecção epistemológica inteligente:</b> para “' + esc(f.discipline) + '”, sugerimos <b>' + esc(C.EPISTEMIC[det].label) + '</b> — você pode alterar manualmente no seletor acima.'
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
  function heroCriar() {
    const st = S.flowStep || 1;
    const passo = (n, t, sub) => '<li class="' + (st === n ? 'now' : st > n ? 'done' : '') + '"><span class="n">' + (st > n ? '✓' : n) + '</span><span><strong>' + t + '</strong><small>' + (st === n ? 'Você está aqui' : sub) + '</small></span></li>';
    return '<ol class="cr-steps">' + passo(1, 'Descrever a aula', 'Quatro campos') + passo(2, 'Gerar na IA', 'ChatGPT, Gemini ou Claude') + passo(3, 'Importar e revisar', 'Depois do passo 2') + '</ol>';
  }
  function estiloHtml(f) {
    const seg = (campo, val, itens) => '<div class="seg" role="radiogroup">' + itens.map((x) => '<button type="button" role="radio" aria-checked="' + (val === x[0]) + '" class="' + (val === x[0] ? 'on' : '') + '" data-a="crset" data-c="' + campo + '" data-v="' + x[0] + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</div>';
    return '<div class="cr-estilo"><label>Estilo da apostila</label>' +
      seg('estilo', f.estilo || 'equilibrado', [['ludico', 'Lúdico', 'Exemplos concretos do dia a dia'], ['equilibrado', 'Equilibrado', 'Claro e correto'], ['academico', 'Acadêmico', 'Técnico e profissional']]) +
      '<div class="cr-estilo-linha"><label class="chk"><input type="checkbox" style="width:auto" data-a="crinclusivo"' + (f.inclusivo !== false ? ' checked' : '') + '> Inclusiva (DUA) nos exercícios</label>' +
      '<div><label>Personagem Prof. Alê</label>' + seg('personagem', f.personagem || 'nao', [['sim', 'Usar avatar', 'Falas e capa com o personagem'], ['nao', 'Sem personagem', 'Visual limpo']]) + '</div></div></div>';
  }
  function vCriar() {
    const f = S.form;
    const opt = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>';
    const selSecs = Array.isArray(f.sections) ? f.sections : C.PROFILE_SECTIONS.completo;
    return heroCriar() +
      '<div class="card cr-main"><h2>Descreva sua aula</h2><p class="muted">Quatro campos bastam. O resto já vem preenchido e você ajusta se quiser.</p>' +
      '<div class="row"><div><label for="cr-disc">Disciplina</label><input id="cr-disc" data-form="discipline" value="' + esc(f.discipline) + '" placeholder="Ex.: História, Matemática, Biologia…"></div><div><label for="cr-level">Etapa de ensino</label><input id="cr-level" data-form="level" value="' + esc(f.level) + '" placeholder="Ex.: 8º ano EF, 2º ano EM, Graduação…"></div><div><label for="cr-topic">Tema</label><input id="cr-topic" data-form="topic" value="' + esc(f.topic) + '" placeholder="Ex.: Revolução Francesa"></div><div><label for="cr-dur">Duração</label><input id="cr-dur" data-form="duration" value="' + esc(f.duration) + '"></div></div>' +
      estiloHtml(f) +
      '<details class="personalizar"' + (S.persOpen ? ' open' : '') + '><summary><b>Personalizar apostila</b> <span class="muted">(opcional) · ' + esc(C.ESTILOS[f.estilo || 'equilibrado'][0]) + ' · ' + selSecs.length + ' de ' + C.SECTION_CATALOG.length + ' seções</span></summary><div class="pers-body">' +
      '<div class="row"><div><label for="cr-author">Autor</label><input id="cr-author" data-form="author" value="' + esc(f.author) + '" placeholder="Prof. Alê Barbosa"></div></div>' +
      '<div class="row"><div><label for="cr-type">Tipo de conhecimento (epistemologia)</label><select id="cr-type" data-form="type">' + opt('auto', 'Automático pela disciplina', f.type === 'auto') + Object.keys(C.EPISTEMIC).map((k) => opt(k, C.EPISTEMIC[k].label, f.type === k)).join('') + '</select></div>' +
      '<div><label for="cr-prof">Atalho de perfil (ajusta as seções abaixo)</label><select id="cr-prof" data-form="contentProfile">' + Object.keys(C.CONTENT_PROFILES).map((k) => opt(k, C.CONTENT_PROFILES[k], f.contentProfile === k)).join('') + '</select></div>' +
      '<div><label for="cr-reg">Registro de linguagem</label><select id="cr-reg" data-form="registro">' + Object.keys(C.REGISTROS).map((k) => opt(k, C.REGISTROS[k], f.registro === k)).join('') + '</select></div>' +
      '<div><label for="cr-dest">Destinatário</label><select id="cr-dest" data-form="destinatario">' + Object.keys(C.DESTINATARIOS).map((k) => opt(k, C.DESTINATARIOS[k], f.destinatario === k)).join('') + '</select></div>' +
      '<div><label for="cr-target">Salvar no projeto</label><select id="cr-target" data-form="target">' + opt('', '(criar projeto novo)', !f.target) + lib.projects.filter((p) => !p.archived).map((p) => opt(p.id, p.name, f.target === p.id)).join('') + '</select></div></div>' +
      '<div class="epist-hint" id="epistemicHint" aria-live="polite">' + epistHintHtml(f) + '</div>' +
      '<div class="mod-wrap" id="modularSections"><div class="mod-head"><b>Seleção modular de seções (' + selSecs.length + ' de ' + C.SECTION_CATALOG.length + ' ativas)</b><span class="muted">Marque exatamente o que deseja incluir, sem modelo fechado</span></div>' +
      '<div class="mod-grid">' + C.SECTION_CATALOG.map((s) => '<label class="mod-item"><input type="checkbox" data-a="sectoggle" data-k="' + esc(s[0]) + '"' + (selSecs.includes(s[0]) ? ' checked' : '') + '> <span>' + esc(s[1]) + '</span></label>').join('') + '</div></div>' +
      '<div class="calib-box" id="stageCalibration"><div class="calib-head"><b>Calibração pedagógica automática por etapa</b><select id="cr-stage" data-form="stageOverride" aria-label="Calibração por etapa">' + opt('auto', 'Automático (' + C.calibrateStage(f.level, 'auto').label + ')', !f.stageOverride || f.stageOverride === 'auto') + Object.keys(C.STAGE_PROFILES).map((k) => opt(k, C.STAGE_PROFILES[k].label, f.stageOverride === k)).join('') + '</select></div><div id="stageCalibrationBody">' + calibBodyHtml(f) + '</div></div>' +
      '<label for="cr-obj">Objetivos desejados (opcional)</label><textarea id="cr-obj" data-form="objectives" rows="2">' + esc(f.objectives) + '</textarea>' +
      cardDominio() +
      cardFontes() +
      '</div></details>' +
      '<div class="btns cr-cta"><button class="b gold lg" data-a="copyreq">📋 Gerar pedido para a IA</button><button class="b ghost lg" data-a="tab" data-t="plano">Planejar por unidades</button><span class="muted">Próximo passo: o pedido é copiado, cole no ChatGPT, Gemini ou Claude.</span></div></div>' +
      '<div class="card steps" id="card-fluxo-ia"><h3>Fluxo com IA externa (sem custo · 4 passos)</h3>' +
      '<div class="step' + (S.flowStep === 1 ? ' now' : S.flowStep > 1 ? ' done' : '') + '"><b>1. Gerar e copiar o pedido</b> — monta o texto completo com tema, regras do domínio e fontes marcadas.<div class="btns"><button class="b gold" data-a="copyreq">📋 Copiar pedido</button></div>' +
      (f.lastPedido ? '<details class="pedido-box"' + (S.flowStep === 2 ? ' open' : '') + '><summary>Rascunho do último pedido salvo (' + f.lastPedido.length + ' caracteres)</summary><pre>' + esc(f.lastPedido) + '</pre></details>' : '') + '</div>' +
      '<div class="step' + (S.flowStep === 2 ? ' now' : S.flowStep > 2 ? ' done' : '') + '"><b>2. Executar na IA externa</b> — cole o pedido no plugin do ChatGPT, no seu Gem do Gemini ou no Claude (com a skill <code>mathlab-aulas-visuais</code>) e copie o JSON devolvido.<div class="ext-links"><a class="b ghost sm" href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer">Abrir Gemini ↗</a><a class="b ghost sm" href="https://claude.ai/" target="_blank" rel="noopener noreferrer">Abrir Claude ↗</a><button class="b sm" data-a="gotostep3">Já copiei o JSON, continuar ↓</button></div></div>' +
      '<div class="step' + (S.flowStep === 3 ? ' now' : S.flowStep > 3 ? ' done' : '') + '"><b>3. Trazer o arquivo ou colar a resposta da IA</b>' +
      '<div class="dropzone" id="importDropzone"><p class="muted" style="margin:0 0 8px">Arraste um arquivo <code>.json</code> aqui ou selecione do seu dispositivo (mesma validação e avisos da colagem).</p><label class="b ghost sm" style="display:inline-flex;margin:0;cursor:pointer">📂 Escolher arquivo .json<input type="file" accept=".json,application/json" data-a="importfile" style="display:none"></label></div>' +
      '<textarea id="cr-pasted" data-form="pasted" rows="6" placeholder="Ou cole aqui a resposta completa devolvida pela IA…">' + esc(f.pasted) + '</textarea><div class="btns"><button class="b" data-a="importjson">Importar material</button></div></div>' +
      '<div class="step' + (S.flowStep === 4 ? ' now' : '') + '"><b>4. Revisar e validar</b> — revise no <b>Editor</b>, ajuste a <b>Capa</b> e a <b>Apostila</b>, rode a <b>Auditoria</b> e valide como professor.' + (S.draft ? '<div class="btns"><button class="b sm gold" data-a="tab" data-t="editor">Abrir no Editor →</button></div>' : '') + '</div></div>' +
      '<div class="card"><h3>Outras opções</h3><div class="btns"><button class="b ghost" data-a="scaffold">Criar esqueleto offline (sem IA)</button><button class="b ghost" data-a="previewdemo">👁️ Ver exemplo completo (sem salvar)</button><button class="b ghost" data-a="demo">Salvar exemplo na Biblioteca</button></div><p class="muted">O esqueleto offline só monta a estrutura certa para o tipo de conhecimento, com marcadores [PREENCHER]. Ele não escreve conteúdo e a auditoria o reprova até você preencher.</p></div>';
  }

  /* ---------- Editor ---------- */
  function vEditor() {
    const d = S.draft, rec = mat();
    if (!d.revisao) d.revisao = { aprovado: false, revisadoPor: '', data: '', hash: '' };
    const bc = { exemplo: '#22a559', atividade: '#f28a1f', exercicios: '#7a4bd1', gabarito: '#1e6fd9', nota: '#d6453d', acessibilidade: '#0e8f8f', problematizacao: '#f2b705' };
    let h = '<div class="card"><div class="btns" style="justify-content:space-between"><h2 style="margin:0">' + esc(d.title) + ' ' + (S.dirty ? '<span class="dirty" id="dirtymark">● alterações não salvas</span>' : '<span class="pill ok" id="dirtymark">salvo</span>') + '</h2>' +
      '<div class="btns"><button class="b gold" data-a="save">💾 Salvar nova versão</button><button class="b ghost" data-a="prev">👁️ Prévia</button><button class="b ghost" data-a="vers">🕘 Versões (' + (rec ? rec.versions.length : 0) + ')</button></div></div>';
    if (S.showPrev) h += '<iframe class="pv" sandbox="" srcdoc="' + esc(C.toHTML(d)) + '"></iframe>';
    if (S.showVers && rec) h += '<h3>Versões</h3>' + rec.versions.slice().reverse().map((v, i) => '<div class="list-item"><div>' + fmt(v.at) + ' — ' + esc(v.note || '') + ' ' + (v.vid === rec.cur ? '<span class="pill ok">atual</span>' : '') + ' ' + lvlPill(v.audit.level) + ' <span class="muted">nota ' + v.audit.score + '</span></div>' + (v.vid === rec.cur ? '' : '<button class="b ghost sm" data-a="restorever" data-v="' + v.vid + '">Restaurar como nova versão</button>') + '</div>').join('');
    h += '</div>';
    h += '<div class="card"><h3>Contexto do Conhecimento & Identificação</h3>' +
      '<div class="ctx-bar" aria-label="Resumo do contexto do conhecimento"><span class="pill">🧠 ' + esc(C.EPISTEMIC[d.epistemicType].label) + '</span><span class="pill">📘 Perfil: ' + esc(d.contentProfile || 'completo') + '</span><span class="pill">🗣️ ' + esc(d.registro || 'escolar') + '</span><span class="pill">👤 ' + esc(d.destinatario || 'estudante') + '</span><span class="pill ok">Psicologia Histórico-Cultural</span></div>' +
      '<div class="row"><div>' + inp('title', 'Título') + '</div><div>' + inp('author', 'Autor') + '</div><div>' + inp('discipline', 'Disciplina') + '</div><div>' + inp('level', 'Etapa de ensino') + '</div><div>' + inp('topic', 'Tema') + '</div><div>' + inp('duration', 'Duração') + '</div>' +
      '<div><label for="ed-epistemic">Tipo de conhecimento</label><select id="ed-epistemic" data-f="epistemicType">' + Object.keys(C.EPISTEMIC).map((k) => '<option value="' + k + '"' + (d.epistemicType === k ? ' selected' : '') + '>' + esc(C.EPISTEMIC[k].label) + '</option>').join('') + '</select></div>' +
      '<div><label for="ed-profile">Perfil do material</label><select id="ed-profile" data-f="contentProfile">' + Object.keys(C.CONTENT_PROFILES).map((k) => '<option value="' + k + '"' + (d.contentProfile === k ? ' selected' : '') + '>' + esc(C.CONTENT_PROFILES[k]) + '</option>').join('') + '</select></div>' +
      '<div><label for="ed-registro">Registro de linguagem</label><select id="ed-registro" data-f="registro">' + Object.keys(C.REGISTROS).map((k) => '<option value="' + k + '"' + ((d.registro || 'escolar') === k ? ' selected' : '') + '>' + esc(C.REGISTROS[k]) + '</option>').join('') + '</select></div>' +
      '<div><label for="ed-dest">Destinatário</label><select id="ed-dest" data-f="destinatario">' + Object.keys(C.DESTINATARIOS).map((k) => '<option value="' + k + '"' + ((d.destinatario || 'estudante') === k ? ' selected' : '') + '>' + esc(C.DESTINATARIOS[k]) + '</option>').join('') + '</select></div></div>' +
      area('objectives', 'Objetivos de aprendizagem (um por linha)', 4, true) + area('prerequisites', 'Conhecimentos prévios (um por linha)', 3, true) + '</div>';
    const rv = C.estadoRevisao(d);
    const valVer = rv.desatualizada && rec && d.revisao && d.revisao.hash
      ? rec.versions.slice().reverse().find((v) => C.hashConteudo(v.data) === d.revisao.hash)
      : null;
    const deltaList = valVer ? C.diffMaterialBlocks(valVer.data, d) : [];
    h += '<div class="card" id="card-revisao"><h3>Validação do professor</h3>' +
      '<p class="muted">Este campo só você preenche, depois de conferir o material. A IA e a auditoria nunca validam. Se você alterar o conteúdo depois, o material fica desatualizado após edição.</p>' +
      '<p><span class="pill ' + (rv.validado ? 'ok' : 'warn') + '" id="revisao-estado">' + esc(rv.texto) + '</span>' + (d.revisao.nota ? ' <span class="muted">(' + esc(d.revisao.nota) + ')</span>' : '') + '</p>' +
      (rv.desatualizada && deltaList.length ? '<div class="btns"><button class="b ghost sm" type="button" data-a="togglediff">🔎 Ver o que mudou desde a validação (' + deltaList.length + ' alteração(ões))</button><button class="b gold sm" type="button" data-a="revalidatedelta">✓ Revalidar a partir do delta</button></div>' +
        (S.showDiff ? deltaList.map((ch) => '<div class="diff-box"><b>' + (ch.kind === 'added' ? '➕ Adicionado: ' : ch.kind === 'removed' ? '➖ Removido: ' : '✏️ Alterado: ') + esc(ch.label) + '</b><div class="diff-cols">' + (ch.before ? '<div class="diff-old"><b>Antes (validado)</b>\n' + esc(ch.before.slice(0, 600)) + '</div>' : '') + (ch.after ? '<div class="diff-new"><b>Agora (atual)</b>\n' + esc(ch.after.slice(0, 600)) + '</div>' : '') + '</div></div>').join('') : '') : '') +
      '<div class="row"><div><label for="f_revisao_revisadoPor">Quem revisou</label><input id="f_revisao_revisadoPor" data-f="revisao.revisadoPor" value="' + esc(d.revisao.revisadoPor || '') + '" placeholder="Nome do professor"></div>' +
      '<div><label><input type="checkbox" id="f_revisao_aprovado" data-f="revisao.aprovado"' + (d.revisao.aprovado ? ' checked' : '') + '> Revisei e valido este material</label>' + (d.revisao.data ? '<p class="muted">Data da validação: ' + esc(d.revisao.data) + '</p>' : '') + '</div></div></div>';
    h += '<div class="card" id="card-reparo"><h3>Conferência e reparo</h3><p class="muted">O ciclo de correção (pedir à IA, colar o JSON, auditar de novo e comparar) fica na barra de ações no topo desta página. Para revisar sem sair do Editor, use os botões dela.</p></div>';
    h += '<div class="card"><h3>Blocos do material</h3>' + d.blocks.map((b, i) =>
      '<div class="blk" style="border-left-color:' + (bc[b.type] || '#14264f') + '"><div class="head"><div><label for="ed-bt-' + i + '">Tipo</label><select id="ed-bt-' + i + '" data-f="blocks.' + i + '.type">' + Object.keys(C.BLOCK_TYPES).map((k) => '<option value="' + k + '"' + (b.type === k ? ' selected' : '') + '>' + C.BLOCK_TYPES[k][1] + ' ' + C.BLOCK_TYPES[k][0] + '</option>').join('') + '</select></div><div>' + inp('blocks.' + i + '.title', 'Título do bloco') + '</div>' +
      '<div class="btns"><button class="b ghost sm" data-a="bup" data-i="' + i + '" title="Subir" aria-label="Subir bloco ' + (i + 1) + '">↑</button><button class="b ghost sm" data-a="bdn" data-i="' + i + '" title="Descer" aria-label="Descer bloco ' + (i + 1) + '">↓</button><button class="b danger sm" data-a="bdel" data-i="' + i + '" title="Remover" aria-label="Remover bloco ' + (i + 1) + '">✕</button></div></div>' +
      area('blocks.' + i + '.content', 'Conteúdo (Markdown simples: # título, **negrito**, listas, tabelas, $fórmula$)', 7) +
      '<details' + (b.svg ? ' open' : '') + '><summary>Figura SVG ' + (b.svg ? '(com figura)' : '(sem figura)') + '</summary><textarea rows="4" data-f="blocks.' + i + '.svg" aria-label="Código SVG do bloco ' + (i + 1) + '" placeholder="Cole aqui um SVG ou use “Inserir figura” abaixo">' + esc(b.svg) + '</textarea>' + (b.svg ? '<div class="preview">' + C.sanitizeSvg(b.svg) + '</div>' : '') + '</details></div>').join('') +
      '<div class="btns"><select id="newtype" aria-label="Tipo do novo bloco" style="width:auto">' + Object.keys(C.BLOCK_TYPES).map((k) => '<option value="' + k + '">' + C.BLOCK_TYPES[k][0] + '</option>').join('') + '</select><button class="b" data-a="addblock">+ Adicionar bloco</button></div>' + fixacaoHtml(d) + '</div>';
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
      '<label for="ps-profale">Variação contextual do Professor Alê por disciplina (opcional para prompt de imagem)</label><select id="ps-profale" data-f="poster.profAleDiscipline"><option value="none"' + ((!p.profAleDiscipline || p.profAleDiscipline === 'none') ? ' selected' : '') + '>Padrão editorial limpo (sem personagem no prompt)</option>' + Object.keys(C.PROFESSOR_ALE_DISCIPLINE_LABELS).map((k) => '<option value="' + k + '"' + (p.profAleDiscipline === k ? ' selected' : '') + '>' + esc(C.PROFESSOR_ALE_DISCIPLINE_LABELS[k]) + ' — ' + esc(C.PROFESSOR_ALE_IDENTITY.disciplines[k]) + '</option>').join('') + '</select>' +
      '<p class="muted" style="margin-top:4px;font-size:.82rem">Sugestão automática para “' + esc(d.discipline || 'Matemática') + '”: <b>' + esc(C.getProfessorAleContext(d.discipline).label) + '</b> (' + esc(C.getProfessorAleContext(d.discipline).visual) + ').</p>' +
      '<label for="ps-logo">Logo MathLab</label><select id="ps-logo" data-f="poster.logoChoice">' + Object.keys(C.LOGO_OPTIONS).map((k) => '<option value="' + k + '"' + ((p.logoChoice || 'logo-mathlab-clean.jpg') === k ? ' selected' : '') + '>' + esc(C.LOGO_OPTIONS[k]) + '</option>').join('') + '</select>' +
      '<label for="ps-theme">Tema de cores</label><select id="ps-theme" data-f="poster.theme">' + Object.keys(C.POSTER_THEMES).map((k) => '<option value="' + k + '"' + (p.theme === k ? ' selected' : '') + '>' + esc(C.POSTER_THEMES[k].nome) + '</option>').join('') + '</select>' +
      inp('poster.title', 'Título do pôster') + inp('poster.subtitle', 'Subtítulo') + inp('poster.author', 'Autor na capa', C.DEFAULT_AUTHOR) + inp('poster.videoTitle', 'Link de videoaula já publicada (título opcional)', 'Ex.: Aula em vídeo — Prof. Alê') + inp('poster.videoUrl', 'Endereço da videoaula já publicada (YouTube, Drive… — o MathLab não cria o vídeo)', 'https://youtube.com/...') + inp('poster.mascot', 'Elemento visual (descrição opcional para a IA de imagem)', 'Ex.: emblema geométrico ou diagrama próprio da disciplina') +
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

  function vAud() {
    const d = S.draft, a = C.audit(d), tr = d.meta.teacherReview;
    d.meta = d.meta || {};
    if (!d.meta.lastAuditedAt) d.meta.lastAuditedAt = new Date().toISOString();
    let v2Html = '';
    if (d._v2 && window.MathLabAuditV2) {
      const ach = window.MathLabAuditV2.auditar(d._v2, { final: !!(tr && tr.done) });
      const nb = ach.filter((x) => x.nivel === 'bloqueante').length;
      const np = ach.filter((x) => x.nivel === 'pendencia').length;
      v2Html = '<div class="card" style="border-left:5px solid ' + (nb ? 'var(--bad)' : 'var(--ok)') + '"><h3>Auditoria v2 (R01–R18 + Aritmética Racional Exata)</h3>' +
        '<p class="muted">' + nb + ' bloqueante(s) · ' + np + ' pendência(s) · ' + (ach.length - nb - np) + ' aviso(s)</p>' +
        (ach.length ? ach.map((x) => '<div class="find ' + (x.nivel === 'bloqueante' ? 'hard' : x.nivel === 'pendencia' ? 'warn' : 'info') + '">' + (x.nivel === 'bloqueante' ? '⛔' : x.nivel === 'pendencia' ? '⏳' : 'ℹ️') + ' <b>' + esc(x.regra) + '</b> (' + esc(x.onde) + '): ' + esc(x.msg) + '</div>').join('') : '<div class="find">✅ Nenhum achado na auditoria v2.</div>') + '</div>';
    }
    return '<div class="card"><h2>Auditoria de qualidade</h2><div style="display:flex;gap:24px;align-items:center;flex-wrap:wrap"><div><div class="score">' + a.score + '</div><span class="muted">de 100 · ' + a.words + ' palavras</span></div><div>' + lvlPill(a.level) + '<p class="muted" style="max-width:520px">' + esc(a.note) + '</p></div></div></div>' +
      v2Html +
      (a.hard.length ? '<div class="card" style="border-color:var(--bad)"><h3 style="color:var(--bad)">Falhas graves (' + a.hard.length + ')</h3>' + a.hard.map((x) => '<div class="find hard">⛔ <b>' + esc(x.cat) + ':</b> ' + esc(x.msg) + '</div>').join('') + '</div>' : '') +
      dominioAud(d) +
      fonteAud(d) +
      '<div class="card"><h3>10 categorias</h3>' + a.categories.map((c) => '<div class="cat"><span>' + esc(c.name) + '</span><div class="bar"><i style="width:' + c.score * 10 + '%;background:' + (c.score >= 8 ? 'var(--ok)' : c.score >= 5 ? 'var(--warn)' : 'var(--bad)') + '"></i></div><b>' + c.score + '</b></div>' + c.findings.map((f) => '<div class="find ' + f.sev + '">' + (f.sev === 'hard' ? '⛔' : f.sev === 'warn' ? '⚠️' : 'ℹ️') + ' ' + esc(f.msg) + '</div>').join('')).join('') + '</div>' +
      '<div class="card"><h3>Revisão do professor</h3><p class="muted">A auditoria automática não confirma se o conteúdo está certo. Só você faz isso.</p><label><input type="checkbox" style="width:auto" data-a="review" ' + (tr && tr.done ? 'checked' : '') + '> Revisei o conteúdo e assumo a validação final' + (tr && tr.at ? ' (em ' + fmt(tr.at) + ')' : '') + '</label><p class="muted">Salve uma nova versão para registrar a revisão.</p></div>' +
      revisaoPtCard() + ortografiaCard();
  }

  /* ---------- Apostila completa ---------- */
  function vApostila() {
    const d = S.draft;
    const style = (d.poster && d.poster.interiorStyle) || 'editorial';
    const pg = (C.toApostila(d).match(/class="mlpage/g) || []).length;
    return '<div class="card"><h2>Apostila completa</h2><p class="muted">Capa Clean + Folha de Rosto + miolo em páginas A4 (' + pg + ' páginas neste material). O arquivo HTML baixado embute as imagens para funcionar offline. Para PDF, use “Imprimir / salvar PDF”.</p>' +
      '<div class="style-grid">' +
      '<button type="button" class="style-opt' + (style === 'editorial' ? ' on' : '') + '" data-a="setstyle" data-v="editorial"><b>📄 Editorial Clean (padrão)</b><small>Muda a capa e o miolo: visual sóbrio, cabeçalho com número da página, guia com emblema da área e caixas suaves.</small></button>' +
      '<button type="button" class="style-opt' + (style === 'ludico' ? ' on' : '') + '" data-a="setstyle" data-v="ludico"><b>🎨 Lúdico / HQ</b><small>Muda a capa e o miolo: fundo creme, título amarelo com contorno, caixas coloridas e numeradas, estilo pôster.</small></button></div>' +
      (d.poster ? '<label style="margin:8px 0;display:block"><input type="checkbox" style="width:auto" data-f="poster.openingInfographic"' + (d.poster.openingInfographic ? ' checked' : '') + '> Incluir Infográfico de Abertura (4 camadas: Capa → Folha de Rosto → Infográfico → Miolo)</label>' : '') +
      '<div class="btns"><button class="b gold" data-a="dlbook">📘 Baixar apostila (HTML autocontido)</button><button class="b" data-a="printbook">🖨️ Imprimir / salvar PDF</button></div></div>' +
      '<div class="card"><iframe id="bookFrame" title="Prévia da apostila completa" style="width:100%;height:78vh;border:0;border-radius:10px;background:#e9edf5" srcdoc="' + esc(C.toApostila(d)) + '"></iframe></div>';
  }

  /* ---------- Exportar (organizado por intenção — F-08) ---------- */
  function vExp() {
    const d = S.draft, svgs = d.blocks.map((b, i) => [b, i]).filter((x) => x[0].svg);
    return '<div class="card"><h2>Exportar material</h2><p class="muted">Escolha pelo objetivo de uso. Exporta o que está aberto no Editor agora.</p>' +
      '<div class="exp-group"><h3>🖨️ Para imprimir (entregar à turma)</h3>' +
      '<div class="exp-row"><div class="exp-meta"><b>Apostila completa em A4</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Capa, folha de rosto, sumário e miolo pronto para imprimir ou salvar em PDF.</span></div><div class="btns" style="margin:0"><button class="b gold sm" data-a="dlbook">📘 Baixar apostila (HTML)</button><button class="b sm" data-a="printbook">🖨️ Imprimir / salvar PDF</button></div></div>' +
      '<div class="exp-row"><div class="exp-meta"><b>Material simples em página corrida</b> <span class="exp-badge">Disponível neste navegador</span><br><span class="muted">Versão leve para impressão econômica sem capa em pôster.</span></div><div class="btns" style="margin:0"><button class="b ghost sm" data-a="dlhtml">📄 Baixar HTML</button><button class="b ghost sm" data-a="printall">🖨️ Imprimir</button></div></div>' +
      '<div class="exp-row"><div class="exp-meta"><b>PDF acessível marcado ou livro editorial (LaTeX/EPUB)</b> <span class="exp-badge cli">Requer programa no computador</span><br><span class="muted">PDF acessível: requer Node + Playwright (<code>npm run pdf</code>). Livro editorial via Pandoc/XeLaTeX: <b>atenção — o PDF gerado via LaTeX não é PDF/UA acessível para leitores de tela</b>; use a apostila ou o EPUB3 quando acessibilidade digital for prioridade.</span></div></div></div>' +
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
        { id: 'av1', data: '2026-03-24', turma_id: '6a', instrumento: 'prova', n_participantes: 28, itens: [{ item: 'Q1 — fração de fração', habilidade: 'EF06MA08', acertos: 12, n: 28, erros_tipicos: [{ descricao: 'Somou numeradores e denominadores', contagem: 9 }] }], intervencao: 'Retomada com barras de papel (14/04).' },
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
  function vDiario() {
    const P = window.MathLabPortfolio;
    if (!S._portLoaded) { S._portLoaded = true; loadPort(); }
    const betaNotice = '<div class="find warn" style="margin:0 0 12px">⚠️ <b>Beta (em evolução):</b> faça backup antes de usar como registro oficial.</div>';
    if (!S.diario) {
      return '<div class="card empty">' + betaNotice + '<h2>Diário de Aula & Portfólio Docente <span class="beta-tag">Beta</span></h2><p>Registre suas aulas e avaliações e gere um portfólio em A4 com cobertura curricular por habilidade, evolução e privacidade garantida.</p>' +
        '<div class="btns" style="justify-content:center"><button class="b gold" data-a="demodiario">Carregar exemplo de diário</button>' +
        '<label class="b ghost" style="display:inline-block;margin:0;cursor:pointer">Importar arquivo do diário<input type="file" accept=".json,application/json" data-a="importdiario" style="display:none"></label></div></div>';
    }
    const d = S.diario, cfg = portCfg(d), ach = P.verificar(d, cfg);
    const nb = ach.filter((x) => x.nivel === 'bloqueante').length;
    const htmlPort = nb ? '' : P.montarHtml(d, cfg);
    return '<div class="card">' + betaNotice + '<div class="btns" style="justify-content:space-between"><h2 style="margin:0">Diário & Portfólio <span class="beta-tag">Beta</span> — ' + esc(d.professor || C.DEFAULT_AUTHOR) + '</h2>' +
      '<div class="btns"><button class="b ghost sm" data-a="dldiario">Baixar diario.json</button><label class="b ghost sm" style="display:inline-block;margin:0;cursor:pointer">Importar JSON<input type="file" accept=".json,application/json" data-a="importdiario" style="display:none"></label></div></div>' +
      '<p class="muted">' + d.turmas.length + ' turma(s) · ' + d.entradas.length + ' registro(s) · ' + (d.avaliacoes || []).length + ' avaliação(ões)</p>' +
      (ach.length ? '<div style="margin:8px 0">' + ach.map((x) => '<div class="find ' + (x.nivel === 'bloqueante' ? 'hard' : 'warn') + '">' + (x.nivel === 'bloqueante' ? '⛔' : '⚠️') + ' <b>' + esc(x.regra) + '</b>: ' + esc(x.msg) + '</div>').join('') + '</div>' : '') +
      perfilSelectHtml(cfg) +
      '<div class="btns"><button class="b gold" data-a="dlportfolio"' + (nb ? ' disabled' : '') + '>📘 Baixar Portfólio (HTML)</button><button class="b" data-a="dlflipbook"' + (nb ? ' disabled' : '') + '>📖 Baixar para folhear (flipbook)</button><button class="b" data-a="printportfolio"' + (nb ? ' disabled' : '') + '>🖨️ Imprimir / salvar PDF</button></div>' +
      '<p class="muted">PDF acessível (marcado, com estrutura e marcadores): use <code>node tools/portfolio.mjs diario.json portfolio.json --pacote pasta</code>, que gera HTML, flipbook e PDF juntos. O PDF do navegador (Imprimir) não garante a marcação para leitor de tela.</p></div>' +
      '<div class="card"><h3>Novo registro no diário</h3><div class="row"><div><label for="dr-data">Data</label><input id="dr-data" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
      '<div><label for="dr-turma">Turma</label><select id="dr-turma">' + d.turmas.map((t) => '<option value="' + esc(t.id) + '">' + esc(t.nome) + '</option>').join('') + '</select></div>' +
      '<div><label for="dr-tipo">Tipo</label><select id="dr-tipo"><option value="aula">Aula</option><option value="retomada">Retomada</option><option value="avaliacao">Avaliação</option><option value="projeto">Projeto</option></select></div>' +
      '<div><label for="dr-hab">Habilidades (vírgula)</label><input id="dr-hab" placeholder="Ex.: EF06MA08"></div></div>' +
      '<label for="dr-tema">Tema da aula</label><input id="dr-tema" placeholder="Ex.: Frações equivalentes na reta numérica">' +
      '<label for="dr-resumo">Resumo / evidência</label><textarea id="dr-resumo" rows="2"></textarea>' +
      '<label for="dr-refl">Reflexão docente (opcional)</label><textarea id="dr-refl" rows="2"></textarea>' +
      '<div class="btns"><button class="b gold" data-a="adddiario">+ Adicionar ao diário</button></div></div>' +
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
  function importJsonFile(f) {
    if (!f) return;
    if (!/\.json$/i.test(f.name || '') && f.type && !/json|text/.test(f.type)) {
      toast('Envie um arquivo .json gerado pela IA ou exportado pelo MathLab.', true);
      return;
    }
    const rd = new FileReader();
    rd.onload = () => {
      S.form.pasted = String(rd.result || '');
      A.importjson();
    };
    rd.onerror = () => toast('Não foi possível ler o arquivo selecionado.', true);
    rd.readAsText(f);
  }
  function markExported() {
    if (!S.draft) return;
    S.draft.meta = S.draft.meta || {};
    S.draft.meta.lastExportedAt = new Date().toISOString();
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

  /* ---------- ações ---------- */
  const A = {
    group: (el) => { const g = GROUPS[el.dataset.g]; if (!g) return; if (!g.tabs.some((t) => t[0] === S.tab)) S.tab = g.tabs[0][0]; render(); },
    tab: (el) => { S.tab = el.dataset.t; render(); },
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
    gotostep3: () => { S.flowStep = 3; render(); const ta = $('[data-form="pasted"]'); if (ta) { ta.focus(); ta.scrollIntoView({ behavior: 'smooth', block: 'center' }); } },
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
    crset: (el) => { S.form[el.dataset.c] = el.dataset.v; S.persOpen = !!document.querySelector('details.personalizar[open]'); render(); },
    crinclusivo: (el) => { S.form.inclusivo = el.checked; },
    copyreq: async () => {
      const t = C.buildRequestText(S.form) + (D && packDoForm(S.form) ? '\n\n' + D.regrasTexto(packDoForm(S.form)) : '') + (FT && fontesEscolhidas().length ? '\n\n' + FT.blocoDeFontes(fontesEscolhidas()).texto : '');
      S.form.lastPedido = t; S.flowStep = 2;
      const ok = await copy(t); render();
      toast(ok ? 'Pedido copiado e salvo abaixo. Cole no seu Gem ou no Claude.' : 'Pedido salvo abaixo. Copie manualmente do rascunho.', !ok);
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
    apresprev: () => { S.apres.show = true; render(); },
    apresexemplo: () => { S.apres.md = APRES_EXEMPLO; S.apres.fonte = 'md'; S.apres.show = false; apresPersist(); render(); },
    apreshtml: async () => { const r = apresMaterial(); if (!r.ok) { toast(r.error, true); return; } dl(slug(r.material.title) + '-slides.html', 'text/html', await inlineAssets(C.toSlides(r.material, { gabarito: S.apres.gab }))); },
    apresabrir: () => { const r = apresMaterial(); if (!r.ok) { toast(r.error, true); return; } const u = URL.createObjectURL(new Blob([C.toSlides(r.material, { gabarito: S.apres.gab })], { type: 'text/html;charset=utf-8' })); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60000); },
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
    copyplanreq: async () => { toast((await copy(C.buildBlueprintRequest(S.form))) ? 'Pedido de plano copiado. Cole no seu Gem.' : 'Não consegui copiar automaticamente.', false); },
    importplan: () => {
      const r = C.importBlueprint(S.form.planoResp); if (!r.ok) { toast(r.error, true); return; }
      lib.plans = lib.plans || []; lib.plans.unshift(r.blueprint); S.planId = r.blueprint.id; S.form.planoResp = ''; persist();
      toast('Plano importado. Revise e aprove.' + (r.warnings.length ? ' ' + r.warnings.join(' ') : ''), false); render();
    },
    approveplan: () => {
      const bp = curPlan(); if (!bp) return;
      const r = C.approveBlueprint(bp, S.form.planoQuem); if (!r.ok) { toast(r.error, true); return; }
      Object.assign(bp, r.blueprint); persist(); toast('Plano aprovado.', false); render();
    },
    copyunitreq: async () => {
      const bp = curPlan(); const r = C.buildUnitRequest(bp); if (!r.ok) { toast(r.error, true); return; }
      toast((await copy(r.texto)) ? 'Pedido da unidade ' + r.unitId + ' copiado.' : 'Não consegui copiar automaticamente.', false);
    },
    applyunit: () => {
      const bp = curPlan(); const r = C.applyUnit(bp, S.form.unidadeResp); if (!r.ok) { toast(r.error, true); return; }
      Object.assign(bp, r.blueprint); S.form.unidadeResp = ''; persist();
      toast('Unidade ' + r.unitId + ' aplicada (' + r.added + ' blocos).' + (r.completo ? ' Plano completo.' : '') + (r.warnings.length ? ' ' + r.warnings.join(' ') : ''), false); render();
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
    importjson: () => {
      const r = C.importFromText(S.form.pasted); if (!r.ok) { toast(r.error, true); return; }
      const m = r.material; m.poster = Object.assign({}, m.poster, { showCharacter: S.form.personagem === 'sim' }); m.meta = Object.assign({}, m.meta, { estilo: S.form.estilo || 'equilibrado', inclusivo: S.form.inclusivo !== false }); const p = (S.form.target && proj(S.form.target)) || newProject(m.discipline || m.title, m.discipline, m.level);
      const rec = addMaterial(p, m, 'Importado da skill'); toast('Material importado.' + (r.warnings.length ? ' ' + r.warnings.join(' ') : '')); S.form.pasted = ''; S.flowStep = 4; S.dirty = false; openMat(p.id, rec.id); S.avisosImport = { mid: rec.id, list: r.warnings.filter((w) => !/^O JSON não declara/.test(w)) }; render();
    },
    scaffold: () => {
      if (!S.form.topic.trim()) { toast('Preencha ao menos o tema.', true); return; }
      const m = C.scaffold(S.form); const p = (S.form.target && proj(S.form.target)) || newProject(m.discipline || m.title, m.discipline, m.level);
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
      S.draft.blocks.push({ id: C.uid('b'), type: 'atividade', title: 'Para fixar no MathLab', content: txt, svg: '' }); S.dirty = true; render();
    },
    addblock: () => { const t = $('#newtype').value; S.draft.blocks.push({ id: C.uid('b'), type: t, title: C.BLOCK_TYPES[t][0], content: '', svg: '' }); S.dirty = true; render(); },
    addvis: () => {
      const svg = buildVis(); if (!svg) { toast('Dados insuficientes para esta figura. Veja o formato abaixo do campo.', true); return; }
      const desc = (svg.match(/<desc[^>]*>([^<]*)<\/desc>/) || [])[1] || '';
      S.draft.blocks.push({ id: C.uid('b'), type: 'visual', title: S.vis.title.trim() || 'Figura', content: desc.replace(/&amp;/g, '&'), svg }); S.dirty = true; render(); toast('Figura inserida no fim do material. Use ↑ para posicionar.');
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
    rminfoart: () => { S.draft.poster.infographicArt = ''; S.draft.poster.infographicArtAlt = ''; S.dirty = true; scheduleAutosave(); render(); },
    rmcoverart: () => { S.draft.poster.coverArt = ''; S.draft.poster.coverArtAlt = ''; S.dirty = true; scheduleAutosave(); render(); },
    copyimg: async () => { toast((await copy(C.buildImagePrompt(S.draft))) ? 'Prompt copiado. Cole no Gemini (Nano Banana).' : 'Não consegui copiar automaticamente.'); },
    setstyle: (el) => { if (!S.draft.poster) A.mkposter(); S.draft.poster.interiorStyle = el.dataset.v; S.dirty = true; scheduleAutosave(); render(); },
    dlbook: async () => { markExported(); dl(slug(S.draft.title) + '-apostila-completa.html', 'text/html', await inlineAssets(C.toApostila(S.draft))); },
    printbook: async () => { markExported(); printHTML(await inlineAssets(C.toApostila(S.draft))); },
    dlposter: async () => { markExported(); dl(slug(S.draft.title) + '-apostila-visual.html', 'text/html', await inlineAssets(C.toHTML(S.draft, { material: false }))); },
    printposter: async () => { markExported(); printHTML(await inlineAssets(C.toHTML(S.draft, { material: false }))); },
    dlhtml: async () => { markExported(); dl(slug(S.draft.title) + '.html', 'text/html', await inlineAssets(C.toHTML(S.draft))); },
    printall: async () => { markExported(); printHTML(await inlineAssets(C.toHTML(S.draft))); },
    openslides: () => { markExported(); const u = URL.createObjectURL(new Blob([C.toSlides(S.draft)], { type: 'text/html;charset=utf-8' })); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60000); },
    dlslides: async () => { markExported(); dl(slug(S.draft.title) + '-slides.html', 'text/html', await inlineAssets(C.toSlides(S.draft))); },
    dlslidesgab: async () => { markExported(); dl(slug(S.draft.title) + '-slides-com-gabarito.html', 'text/html', await inlineAssets(C.toSlides(S.draft, { gabarito: true }))); },
    dlpptx: async () => {
      if (!window.MathLabPptx) { toast('Módulo PPTX indisponível.', true); return; }
      markExported();
      const blob = await window.MathLabPptx.toPptxBlob(S.draft, { gabarito: false });
      const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = slug(S.draft.title) + '.pptx'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
      toast('Apresentação PowerPoint (.pptx) baixada.');
    },
    dlpptxgab: async () => {
      if (!window.MathLabPptx) { toast('Módulo PPTX indisponível.', true); return; }
      markExported();
      const blob = await window.MathLabPptx.toPptxBlob(S.draft, { gabarito: true });
      const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = slug(S.draft.title) + '-com-gabarito.pptx'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
      toast('Apresentação PowerPoint (.pptx com gabarito) baixada.');
    },
    dlbanco: () => { markExported(); const b = C.bancoDeQuestoes(S.draft); dl(slug(S.draft.title) + '-banco-questoes.json', 'application/json', JSON.stringify(b, null, 2)); toast(b.total + ' questão(ões) extraída(s).'); },
    dllista: () => { markExported(); dl(slug(S.draft.title) + '-lista-exercicios.html', 'text/html', C.listaDeExercicios(C.bancoDeQuestoes(S.draft), { titulo: 'Lista de exercícios · ' + S.draft.title })); },
    dlbancolib: () => {
      const mats = []; lib.projects.filter((p) => !p.archived).forEach((p) => p.materials.forEach((r) => { const d = curData(r); if (d) mats.push(d); }));
      const b = C.bancoDeQuestoes(mats); dl('banco-questoes-biblioteca.json', 'application/json', JSON.stringify(b, null, 2)); toast(b.total + ' questão(ões) de ' + mats.length + ' material(is).');
    },
    ortografia: () => ortografiaAcao(),
    revisarpt: () => revisarPtAcao(),
    dlmd: () => { markExported(); dl(slug(S.draft.title) + '.md', 'text/markdown', C.toMarkdown(S.draft)); },
    dljson: () => { markExported(); dl(slug(S.draft.title) + '.json', 'application/json', JSON.stringify(C.normalize(S.draft), null, 2)); },
    dlsvg: (el) => { const b = S.draft.blocks[+el.dataset.i]; dl(slug(b.title) + '.svg', 'image/svg+xml', C.sanitizeSvg(b.svg)); },
    review: (el) => { S.draft.meta.teacherReview = el.checked ? { done: true, at: new Date().toISOString() } : { done: false }; S.dirty = true; render(); },
    demodiario: () => { S.diario = demoDiario(); saveDiario(); render(); toast('Exemplo de diário carregado.'); },
    importdiario: (el) => {
      const f = el.files[0]; if (!f) return;
      const rd = new FileReader(); rd.onload = () => {
        try { const j = JSON.parse(rd.result); if (!Array.isArray(j.entradas)) throw new Error('JSON sem "entradas"'); S.diario = j; saveDiario(); render(); toast('Diário importado.'); }
        catch (e) { toast('Diário inválido: ' + e.message, true); }
      }; rd.readAsText(f);
    },
    dldiario: () => S.diario && dl('diario-' + (S.diario.ano_letivo || '2026') + '.json', 'application/json', JSON.stringify(S.diario, null, 2)),
    adddiario: () => {
      if (!S.diario) return;
      const tema = $('#dr-tema').value.trim(); if (!tema) { toast('Informe o tema da aula.', true); return; }
      const habs = $('#dr-hab').value.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean);
      habs.forEach((h) => { if (!S.diario.habilidades.some((x) => x.codigo === h)) S.diario.habilidades.push({ codigo: h, descricao: 'Habilidade ' + h, verificado: false }); });
      S.diario.entradas.push({ id: C.uid('e'), data: $('#dr-data').value || new Date().toISOString().slice(0, 10), turma_id: $('#dr-turma').value, tipo: $('#dr-tipo').value, tema, habilidades: habs, resumo: $('#dr-resumo').value.trim(), reflexao: $('#dr-refl').value.trim(), destaque: !!$('#dr-resumo').value.trim() });
      saveDiario(); render(); toast('Registro adicionado ao diário.');
    },
    dlportfolio: () => { const P = window.MathLabPortfolio; if (S.diario && P) dl('portfolio-docente.html', 'text/html', P.montarHtml(S.diario, portCfg(S.diario))); },
    printportfolio: () => { const P = window.MathLabPortfolio; if (S.diario && P) printHTML(P.montarHtml(S.diario, portCfg(S.diario))); },
    dlflipbook: async () => {
      const P = window.MathLabPortfolio; if (!S.diario || !P) return;
      try {
        const r = await fetch('assets/vendor/page-flip/page-flip.browser.js'); if (!r.ok) throw new Error('HTTP ' + r.status);
        dl('portfolio-docente-flipbook.html', 'text/html', P.montarFlipbook(S.diario, portCfg(S.diario), { lib: await r.text() }));
      } catch (e) { toast('O flipbook precisa da versão publicada (http) ou de um servidor local; no arquivo aberto do disco use o comando node tools/portfolio.mjs. (' + e.message + ')', true); }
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
  };

  document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el || el.type === 'checkbox' || el.type === 'file') return; if (A[el.dataset.a]) A[el.dataset.a](el, e); });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.curFilter && el.dataset.curFilter !== 'busca') {
      S.curriculumFilter = S.curriculumFilter || { segmento: '', bimestre: '', busca: '' };
      S.curriculumFilter[el.dataset.curFilter] = el.value;
      render(); return;
    }
    if (el.dataset.formPlan) { S.planId = el.value; render(); return; }
    if (el.dataset.form === 'contentProfile' && C.PROFILE_SECTIONS[el.value]) {
      S.form.contentProfile = el.value;
      S.form.sections = C.PROFILE_SECTIONS[el.value].slice();
      render(); return;
    }
    if (el.dataset.form === 'type' || el.dataset.form === 'stageOverride') {
      S.form[el.dataset.form] = el.value;
      render(); return;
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
    if (el.dataset.pu) {
      const bp = curPlan(); const [i, k] = el.dataset.pu.split('.'); if (bp && bp.units[+i]) { bp.units[+i][k] = el.value; persist(); const st = $('#plano-estado'); if (st) { const e2 = C.estadoBlueprint(bp); st.textContent = e2.texto; st.className = 'pill ' + (e2.aprovado ? 'ok' : 'warn'); } }
      return;
    }
    if (el.dataset.src) { S.form.srcDraft[el.dataset.src] = el.value; return; }
    if (el.dataset.book) { S.book[el.dataset.book] = el.value; return; }
    if (el.dataset.vid) { S.apres.vid[el.dataset.vid] = el.value; S.apres.vid.res = null; return; }
    if (el.dataset.apres) { S.apres[el.dataset.apres] = el.value; S.apres.show = false; apresPersist(); return; }
    if (el.dataset.form) {
      S.form[el.dataset.form] = el.value;
      if (el.dataset.form === 'discipline') {
        const eh = $('#epistemicHint'); if (eh) eh.innerHTML = epistHintHtml(S.form);
      }
      if (el.dataset.form === 'level') {
        const cb = $('#stageCalibrationBody'); if (cb) cb.innerHTML = calibBodyHtml(S.form);
        const sel = $('#cr-stage'); if (sel && sel.options && sel.options[0]) sel.options[0].textContent = 'Automático (' + C.calibrateStage(S.form.level, 'auto').label + ')';
      }
      return;
    }
    if (el.dataset.vis) { if (el.dataset.vis !== 'kind') S.vis[el.dataset.vis] = el.value; return; }
    if (el.dataset.f) {
      setPath(el.dataset.f, el.type === 'checkbox' ? el.checked : el.dataset.lines ? el.value.split('\n').map((x) => x.trim()).filter(Boolean) : el.value);
      if (el.dataset.f === 'revisao.aprovado') {
        if (el.checked) { S.draft.revisao.data = S.draft.revisao.data || new Date().toISOString().slice(0, 10); S.draft.revisao.hash = C.hashConteudo(S.draft); }
        else { S.draft.revisao.hash = ''; S.draft.revisao.data = ''; }
      }
      S.dirty = true; const m = $('#dirtymark'); if (m) { m.className = 'dirty'; m.textContent = '● salvando...'; }
      scheduleAutosave();
      const rs = $('#revisao-estado'); if (rs) { const e = C.estadoRevisao(S.draft); rs.textContent = e.texto; rs.className = 'pill ' + (e.validado ? 'ok' : 'warn'); }
      if (S.tab === 'poster' && S.draft.poster) { const pv = $('#posterPreview'); if (pv) pv.innerHTML = (S.draft.poster.coverClean !== false ? '<div style="margin-bottom:16px">' + C.renderCleanCover(S.draft) + '</div>' : '') + C.renderPoster(S.draft.poster, S.draft.author, S.draft.epistemicType); }
    }
  });
  /* ---------- navegação por teclado WAI-ARIA em tablists (#groups e #tabs) ---------- */
  document.addEventListener('keydown', (e) => {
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
  setVersionText('motor v' + C.VERSION, 'motor v' + C.VERSION);
  if (typeof fetch === 'function') {
    fetch('manifest.json').then((r) => (r.ok ? r.json() : null)).then((m) => {
      if (!m || !m.motor) return;
      const top = 'motor v' + m.motor;
      const foot = 'motor v' + m.motor + (m.pacote ? ' · pacote ' + m.pacote : '') + (m.contrato && m.contrato.schema ? ' · ' + m.contrato.schema : '');
      setVersionText(top, foot);
    }).catch(() => { /* offline / standalone usa C.VERSION */ });
  }

  const st = document.createElement('style'); st.textContent = C.COVER_CSS + '\n' + C.POSTER_CSS; document.head.appendChild(st);
  render();
  window.__mathlab = { S, lib: () => lib, A, render, saveAutosaveNow, readPendingAutosave, clearAutosave, storageUsageInfo };
})();
