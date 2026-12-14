/* Serviço global da Biblioteca MRD e validador de fronteira.
   Aceita somente mathlab.biblioteca-export/1 e campos de metadados permitidos.
   Armazenamento local no navegador via IndexedDB com fallback seguro em localStorage. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabMRD = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SCHEMA = 'mathlab.biblioteca-export/1';
  const STORAGE_KEY = 'mathlab.mrd.global.v1';
  const IDB_NAME = 'mathlab_mrd_db';
  const IDB_STORE = 'mrd_store';
  const IDB_KEY = 'biblioteca_global_v1';

  const TOP = new Set(['schema', 'geradoEm', 'versaoCatalogo', 'aviso', 'obras']);
  const WORK = new Set([
    'id', 'referencia', 'titulo', 'subtitulo', 'editora', 'anoPublicacao',
    'anoEscolar', 'etapa', 'tipoMaterial', 'colecao', 'nivelAnalise', 'secoes', 'limites'
  ]);
  const SECTION = new Set([
    'titulo', 'paginaInicio', 'paginaFim', 'habilidadesBncc', 'bimestre',
    'eixo', 'topicos', 'grupo', 'anoEscolar'
  ]);
  const FORBIDDEN = /^(driveId|drive_id|localizacaoDrive|localizacao_drive|observacoes|caminhoDrive|caminho_drive|pdf|pdfBase64|textoIntegral|conteudoIntegral)$/i;

  const fail = (error) => ({ ok: false, error });
  const clone = (v) => JSON.parse(JSON.stringify(v));

  function validateExport(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data) || data.schema !== SCHEMA || !Array.isArray(data.obras)) {
      return fail('Arquivo incompatível. Esperado mathlab.biblioteca-export/1 com a lista obras.');
    }
    if (Object.keys(data).some((k) => !TOP.has(k))) {
      return fail('O arquivo contém campos não autorizados no nível principal.');
    }
    const serialized = JSON.stringify(data);
    if (/drive\.google\.com|ID Drive\s+[A-Za-z0-9_-]{20,}|(^|[^A-Za-z0-9_-])[A-Za-z0-9_-]{28,}($|[^A-Za-z0-9_-])/i.test(serialized)) {
      return fail('O arquivo contém identificador ou endereço interno do Google Drive.');
    }
    for (const obra of data.obras) {
      if (!obra || typeof obra !== 'object' || Array.isArray(obra) || Object.keys(obra).some((k) => !WORK.has(k) || FORBIDDEN.test(k))) {
        return fail('Uma obra contém campos não autorizados ou dados internos.');
      }
      if (typeof obra.id !== 'string' || typeof obra.titulo !== 'string' || !Array.isArray(obra.secoes) || !Array.isArray(obra.limites)) {
        return fail('Uma obra não atende à estrutura mínima do export.');
      }
      if (obra.limites.some((x) => typeof x !== 'string')) {
        return fail('Os limites de uma obra devem ser textos curtos.');
      }
      for (const sec of obra.secoes) {
        if (!sec || typeof sec !== 'object' || Array.isArray(sec) || Object.keys(sec).some((k) => !SECTION.has(k) || FORBIDDEN.test(k))) {
          return fail('Uma seção contém campos não autorizados.');
        }
        if (typeof sec.titulo !== 'string' || (sec.habilidadesBncc != null && (!Array.isArray(sec.habilidadesBncc) || sec.habilidadesBncc.some((x) => typeof x !== 'string')))) {
          return fail('Uma seção possui título ou habilidades em formato inválido.');
        }
        if (sec.topicos != null && (!Array.isArray(sec.topicos) || sec.topicos.some((x) => typeof x !== 'string'))) {
          return fail('Os tópicos de uma seção devem ser textos.');
        }
        if (sec.paginaInicio != null && !Number.isFinite(sec.paginaInicio)) {
          return fail('Página inicial inválida.');
        }
        if (sec.paginaFim != null && !Number.isFinite(sec.paginaFim)) {
          return fail('Página final inválida.');
        }
      }
    }
    return { ok: true, data };
  }

  function findReference(data, workId, sectionTitle) {
    const check = validateExport(data);
    if (!check.ok) return null;
    const obra = data.obras.find((x) => x.id === workId);
    if (!obra) return null;
    const sec = sectionTitle ? obra.secoes.find((x) => x.titulo === sectionTitle) : null;
    return { obra, sec: sec || null };
  }

  /* Hash determinístico síncrono (FNV-1a 64 bits em hex) como fallback offline/file:// */
  function syncFingerprint(text) {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    const str = String(text || '');
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= ch + (i & 255);
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return 'fnv-' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  async function computeExportHash(data) {
    const canonical = JSON.stringify(data);
    try {
      if (typeof require === 'function' && typeof window === 'undefined') {
        const nodeCrypto = require('node:crypto');
        return 'sha256-' + nodeCrypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
      }
    } catch (_) { /* segue para WebCrypto ou fallback */ }
    try {
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
        const buf = new TextEncoder().encode(canonical);
        const dig = await crypto.subtle.digest('SHA-256', buf);
        const hex = Array.from(new Uint8Array(dig)).map((b) => b.toString(16).padStart(2, '0')).join('');
        return 'sha256-' + hex;
      }
    } catch (_) { /* fallback determinístico síncrono */ }
    return syncFingerprint(canonical);
  }

  function inferVolumeFromObra(obra) {
    if (!obra || typeof obra !== 'object') return null;
    const hay = [obra.titulo, obra.subtitulo, obra.colecao].filter(Boolean).join(' ');
    const m = /\bvol(?:ume)?\.?\s*([1-4])\b/i.exec(hay);
    if (m) return 'Volume ' + m[1];
    return null;
  }

  /* Filtro sobre o acervo já importado para os 4 volumes do 6º ano.
     Nunca cria volumes ausentes nem afirma ordem definitiva sem confirmação do professor. */
  function detectarVolumes6Ano(obras) {
    const lista = Array.isArray(obras) ? obras : [];
    const sexto = lista.filter((o) => {
      const txt = [o.anoEscolar, o.titulo, o.subtitulo, o.colecao].filter(Boolean).join(' ').toLowerCase();
      return /6\s*[ºo°]?\s*ano/.test(txt);
    });
    const esperados = [
      { volume: 1, rotulo: 'Volume 1', pistas: ['sistema de numeracao', 'operacoes fundamentais', 'multiplos e divisores', 'volume 1', 'vol 1'] },
      { volume: 2, rotulo: 'Volume 2', pistas: ['conceito de fracao', 'numeros fracionarios', 'poligonos', 'triangulos e quadrilateros', 'volume 2', 'vol 2'] },
      { volume: 3, rotulo: 'Volume 3', pistas: ['numero racional', 'numeros decimais', 'porcentagem', 'volume 3', 'vol 3'] },
      { volume: 4, rotulo: 'Volume 4', pistas: ['figuras geometricas espaciais', 'tempo, massa e capacidade', 'area e volume', 'volume 4', 'vol 4'] }
    ];
    const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const encontrados = [];
    const ausentes = [];
    for (const esp of esperados) {
      const candidatos = sexto.filter((o) => {
        const base = norm([
          o.titulo, o.subtitulo, o.colecao,
          ...(Array.isArray(o.secoes) ? o.secoes.map((s) => s.titulo) : [])
        ].join(' '));
        return esp.pistas.some((p) => base.includes(p));
      });
      if (candidatos.length) {
        encontrados.push({
          volume: esp.volume,
          rotulo: esp.rotulo,
          ordemInferida: true,
          requerConfirmacaoProfessor: true,
          obras: candidatos.map((o) => ({ id: o.id, titulo: o.titulo, secoesCount: (o.secoes || []).length }))
        });
      } else {
        ausentes.push({
          volume: esp.volume,
          rotulo: esp.rotulo,
          motivo: 'Nenhum metadado correspondente encontrado no export importado para este volume.'
        });
      }
    }
    return {
      totalObras6Ano: sexto.length,
      encontrados,
      ausentes,
      completo: ausentes.length === 0,
      notaEpistemologica: 'A identificação dos quatro volumes é filtrada exclusivamente sobre o export importado. A ordem sugerida constitui hipótese inferida pelo conteúdo e requer confirmação do professor.'
    };
  }

  function createIndexedDbBackend() {
    if (typeof indexedDB === 'undefined') return null;
    function openDb() {
      return new Promise((resolve, reject) => {
        try {
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error || new Error('Falha ao abrir IndexedDB.'));
        } catch (e) { reject(e); }
      });
    }
    return {
      mode: 'indexeddb',
      async get() {
        const db = await openDb();
        try {
          return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error || new Error('Falha ao ler IndexedDB.'));
          });
        } finally { db.close(); }
      },
      async set(val) {
        const db = await openDb();
        try {
          return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(val, IDB_KEY);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error || new Error('Falha ao gravar no IndexedDB.'));
            tx.onabort = () => reject(tx.error || new Error('Transação abortada no IndexedDB.'));
          });
        } finally { db.close(); }
      },
      async clear() {
        const db = await openDb();
        try {
          return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(IDB_KEY);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error || new Error('Falha ao limpar IndexedDB.'));
          });
        } finally { db.close(); }
      }
    };
  }

  function createLocalStorageBackend(customStorage) {
    const ls = customStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
    return {
      mode: 'localstorage',
      getSync() {
        if (!ls) return null;
        const raw = ls.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      },
      setSync(val) {
        if (!ls) return false;
        ls.setItem(STORAGE_KEY, JSON.stringify(val));
        return true;
      },
      clearSync() {
        if (!ls) return false;
        ls.removeItem(STORAGE_KEY);
        return true;
      }
    };
  }

  function selectionKey(workId, sectionTitle) {
    return String(workId || '') + '::' + String(sectionTitle || '');
  }

  function toPublicReference(obra, sec) {
    const volume = inferVolumeFromObra(obra);
    return {
      exportSchema: SCHEMA,
      workId: obra.id,
      title: obra.titulo,
      bibliographicReference: obra.referencia || null,
      year: obra.anoPublicacao ?? null,
      publisher: obra.editora || null,
      anoEscolar: obra.anoEscolar || null,
      tipoMaterial: obra.tipoMaterial || null,
      nivelAnalise: obra.nivelAnalise || null,
      volume: volume || null,
      sectionTitle: sec ? sec.titulo : null,
      pages: sec ? { start: sec.paginaInicio ?? null, end: sec.paginaFim ?? null } : null,
      bimestreDeclarado: sec && sec.bimestre != null ? sec.bimestre : null,
      declaredSkills: sec && Array.isArray(sec.habilidadesBncc) ? sec.habilidadesBncc.slice() : [],
      note: 'Metadados de referência importados pela Biblioteca MRD. Não equivalem a validação curricular automática.'
    };
  }

  function createMrdService(options) {
    const opts = options || {};
    const lsBackend = createLocalStorageBackend(opts.storage);
    const idbBackend = opts.disableIndexedDb ? null : createIndexedDbBackend();

    let state = {
      catalog: null,
      hash: null,
      version: null,
      importedAt: null,
      selections: [], // [{ workId, sectionTitle, selectedAt }]
      storageMode: idbBackend ? 'indexeddb' : 'localstorage',
      lastError: null
    };

    function sanitizeSelections(catalog, sels) {
      if (!catalog || !Array.isArray(catalog.obras) || !Array.isArray(sels)) return [];
      const valid = [];
      const seen = new Set();
      for (const s of sels) {
        if (!s || typeof s.workId !== 'string') continue;
        const found = findReference(catalog, s.workId, s.sectionTitle || null);
        if (!found) continue;
        if (s.sectionTitle && !found.sec) continue;
        const key = selectionKey(s.workId, s.sectionTitle || '');
        if (seen.has(key)) continue;
        seen.add(key);
        valid.push({ workId: s.workId, sectionTitle: s.sectionTitle || null, selectedAt: s.selectedAt || new Date().toISOString() });
      }
      return valid;
    }

    function restoreFromRecord(rec) {
      if (!rec || typeof rec !== 'object' || !rec.catalog) return { ok: false, error: 'Registro vazio.' };
      const check = validateExport(rec.catalog);
      if (!check.ok) return { ok: false, error: check.error };
      state = {
        catalog: clone(rec.catalog),
        hash: rec.hash || syncFingerprint(JSON.stringify(rec.catalog)),
        version: rec.version || rec.catalog.versaoCatalogo || rec.catalog.geradoEm || 'não informada',
        importedAt: rec.importedAt || null,
        selections: sanitizeSelections(rec.catalog, rec.selections),
        storageMode: rec.storageMode || state.storageMode,
        lastError: null
      };
      return { ok: true };
    }

    function persistSyncSnapshot(snapshot) {
      try {
        lsBackend.setSync(snapshot);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : 'Erro ao gravar no armazenamento local.' };
      }
    }

    async function persistRecord(snapshot) {
      let idbOk = false;
      let idbErr = null;
      if (idbBackend) {
        try {
          await idbBackend.set(snapshot);
          idbOk = true;
        } catch (e) {
          idbErr = e && e.message ? e.message : 'Erro no IndexedDB.';
        }
      }
      const lsRes = persistSyncSnapshot(snapshot);
      if (!idbOk && !lsRes.ok) {
        return { ok: false, error: idbErr || lsRes.error || 'Falha ao persistir biblioteca MRD.' };
      }
      return { ok: true, mode: idbOk ? 'indexeddb' : 'localstorage', warning: idbErr || (!lsRes.ok ? lsRes.error : null) };
    }

    /* Hidratação inicial síncrona do localStorage (caso disponível) */
    try {
      const cached = lsBackend.getSync();
      if (cached) restoreFromRecord(cached);
    } catch (e) {
      state.lastError = 'Falha ao ler cache local da biblioteca MRD: ' + (e && e.message ? e.message : String(e));
    }

    async function hydrate() {
      if (idbBackend) {
        try {
          const rec = await idbBackend.get();
          if (rec) {
            const res = restoreFromRecord(rec);
            if (res.ok) {
              state.storageMode = 'indexeddb';
              return getStatus();
            }
          }
        } catch (e) {
          state.lastError = 'Falha ao ler IndexedDB da MRD: ' + (e && e.message ? e.message : String(e));
        }
      }
      try {
        const cached = lsBackend.getSync();
        if (cached) restoreFromRecord(cached);
      } catch (e) {
        state.lastError = 'Falha ao ler localStorage da MRD: ' + (e && e.message ? e.message : String(e));
      }
      return getStatus();
    }

    async function importExport(data) {
      const check = validateExport(data);
      if (!check.ok) {
        state.lastError = check.error;
        return fail(check.error);
      }
      const snapshotData = clone(check.data);
      const hash = await computeExportHash(snapshotData);
      const version = snapshotData.versaoCatalogo || snapshotData.geradoEm || 'não informada';
      const importedAt = new Date().toISOString();
      const selections = sanitizeSelections(snapshotData, state.selections);
      const snapshot = {
        catalog: snapshotData,
        hash,
        version,
        importedAt,
        selections,
        storageMode: idbBackend ? 'indexeddb' : 'localstorage'
      };
      const saved = await persistRecord(snapshot);
      if (!saved.ok) {
        state.lastError = saved.error;
        return fail(saved.error);
      }
      state = {
        catalog: snapshotData,
        hash,
        version,
        importedAt,
        selections,
        storageMode: saved.mode,
        lastError: saved.warning || null
      };
      return { ok: true, status: getStatus(), warning: saved.warning || null };
    }

    function getCatalog() {
      return state.catalog ? clone(state.catalog) : null;
    }

    function getStatus() {
      const works = state.catalog && Array.isArray(state.catalog.obras) ? state.catalog.obras : [];
      const sectionsCount = works.reduce((acc, o) => acc + (Array.isArray(o.secoes) ? o.secoes.length : 0), 0);
      return {
        disponivel: Boolean(state.catalog),
        version: state.version,
        geradoEm: state.catalog ? (state.catalog.geradoEm || null) : null,
        versaoCatalogo: state.catalog ? (state.catalog.versaoCatalogo || null) : null,
        hash: state.hash,
        importedAt: state.importedAt,
        worksCount: works.length,
        sectionsCount,
        selectionsCount: state.selections.length,
        storageMode: state.storageMode,
        lastError: state.lastError
      };
    }

    async function verifyIntegrity() {
      if (!state.catalog) return { ok: false, error: 'Nenhuma biblioteca MRD importada.' };
      const check = validateExport(state.catalog);
      if (!check.ok) return { ok: false, error: check.error };
      const currentHash = await computeExportHash(state.catalog);
      const match = !state.hash || currentHash === state.hash;
      return {
        ok: match,
        expectedHash: state.hash,
        computedHash: currentHash,
        error: match ? null : 'Divergência de hash detectada nos dados locais da MRD.'
      };
    }

    function listWorks(filter) {
      if (!state.catalog) return [];
      const f = filter || {};
      const q = String(f.busca || '').trim().toLowerCase();
      return state.catalog.obras.filter((o) => {
        if (f.anoEscolar && !String(o.anoEscolar || '').toLowerCase().includes(String(f.anoEscolar).toLowerCase())) return false;
        if (f.volume) {
          const v = inferVolumeFromObra(o);
          if (!v || v.toLowerCase() !== String(f.volume).toLowerCase()) return false;
        }
        if (q) {
          const text = [o.titulo, o.subtitulo, o.editora, o.colecao, o.id, ...(o.secoes || []).map((s) => s.titulo)].filter(Boolean).join(' ').toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      }).map((o) => clone(o));
    }

    function persistSelectionsOnly() {
      if (!state.catalog) return;
      const snapshot = {
        catalog: state.catalog,
        hash: state.hash,
        version: state.version,
        importedAt: state.importedAt,
        selections: state.selections,
        storageMode: state.storageMode
      };
      persistSyncSnapshot(snapshot);
      if (idbBackend) {
        idbBackend.set(snapshot).catch(() => { /* fallback já salvo em localStorage */ });
      }
    }

    function selectReference(workId, sectionTitle) {
      if (!state.catalog) return fail('Nenhuma biblioteca MRD importada.');
      const found = findReference(state.catalog, workId, sectionTitle || null);
      if (!found) return fail('Obra não encontrada na biblioteca importada.');
      if (sectionTitle && !found.sec) return fail('Seção não encontrada na obra selecionada.');
      const key = selectionKey(workId, sectionTitle || '');
      if (!state.selections.some((s) => selectionKey(s.workId, s.sectionTitle || '') === key)) {
        state.selections.push({ workId, sectionTitle: sectionTitle || null, selectedAt: new Date().toISOString() });
        persistSelectionsOnly();
      }
      return { ok: true, selections: getSelections() };
    }

    function selectVolume(volumeFilter) {
      const works = listWorks({ volume: volumeFilter });
      if (!works.length) return fail('Nenhuma obra correspondente ao volume informado.');
      for (const w of works) {
        if (Array.isArray(w.secoes) && w.secoes.length) {
          for (const sec of w.secoes) selectReference(w.id, sec.titulo);
        } else {
          selectReference(w.id, null);
        }
      }
      return { ok: true, selections: getSelections() };
    }

    function removeSelection(workId, sectionTitle) {
      const key = selectionKey(workId, sectionTitle || '');
      state.selections = state.selections.filter((s) => selectionKey(s.workId, s.sectionTitle || '') !== key);
      persistSelectionsOnly();
      return { ok: true, selections: getSelections() };
    }

    function clearSelections() {
      state.selections = [];
      persistSelectionsOnly();
      return { ok: true, selections: [] };
    }

    function getSelections() {
      return clone(state.selections);
    }

    function getSelectedReferences() {
      if (!state.catalog) return [];
      const refs = [];
      for (const s of state.selections) {
        const found = findReference(state.catalog, s.workId, s.sectionTitle || null);
        if (!found) continue;
        refs.push(toPublicReference(found.obra, found.sec));
      }
      return refs;
    }

    async function clearLibrary() {
      let err = null;
      if (idbBackend) {
        try { await idbBackend.clear(); } catch (e) { err = e && e.message ? e.message : 'Erro ao limpar IndexedDB.'; }
      }
      try { lsBackend.clearSync(); } catch (e) { err = err || (e && e.message ? e.message : 'Erro ao limpar localStorage.'); }
      state = {
        catalog: null,
        hash: null,
        version: null,
        importedAt: null,
        selections: [],
        storageMode: idbBackend ? 'indexeddb' : 'localstorage',
        lastError: err
      };
      return { ok: !err, error: err };
    }

    return Object.freeze({
      hydrate,
      importExport,
      getCatalog,
      getStatus,
      verifyIntegrity,
      listWorks,
      selectReference,
      selectVolume,
      removeSelection,
      clearSelections,
      getSelections,
      getSelectedReferences,
      clearLibrary
    });
  }

  const globalService = createMrdService();

  return Object.freeze({
    SCHEMA,
    STORAGE_KEY,
    validateExport,
    findReference,
    computeExportHash,
    detectarVolumes6Ano,
    toPublicReference,
    createMrdService,
    service: globalService
  });
});
