/* Serviço global da Biblioteca MRD e validador de fronteira.
   Aceita somente mathlab.biblioteca-export/1 e campos de metadados permitidos.
   Política de persistência:
   - IndexedDB: armazenamento principal do catálogo completo, seleções, confirmações de volume e hash.
   - localStorage: apenas cache mínimo de metadados para hidratação inicial (nunca duplica o catálogo quando IndexedDB está ativo). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabMRD = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SCHEMA = 'mathlab.biblioteca-export/1';
  const STORAGE_KEY = 'mathlab.mrd.global.v1';
  const CACHE_META_SCHEMA = 'mathlab.mrd.cache-meta/1';
  const RECORD_VERSION = 2;
  const IDB_NAME = 'mathlab_mrd_db';
  const IDB_STORE = 'mrd_store';
  const IDB_KEY = 'biblioteca_global_v1';
  const IDB_HANDLE_DB = 'mathlab_mrd_handles_db';
  const IDB_HANDLE_STORE = 'mrd_handles';
  const IDB_HANDLE_KEY = 'linked_export_handle';
  const DEFAULT_STALE_DAYS = 14;

  const MRD_UI_STATES = Object.freeze({
    nao_configurada: 'nao_configurada',
    disponivel: 'disponivel',
    desatualizada: 'desatualizada',
    importacao_em_andamento: 'importacao_em_andamento',
    importacao_concluida: 'importacao_concluida',
    arquivo_invalido: 'arquivo_invalido',
    versao_incompativel: 'versao_incompativel',
    falha_conexao: 'falha_conexao',
    atualizacao_disponivel: 'atualizacao_disponivel'
  });

  const TOP = new Set(['schema', 'geradoEm', 'versaoCatalogo', 'aviso', 'gate', 'obras']);
  const WORK = new Set([
    'id', 'referencia', 'titulo', 'subtitulo', 'editora', 'anoPublicacao',
    'anoEscolar', 'etapa', 'tipoMaterial', 'colecao', 'disciplina', 'bimestres', 'nivelAnalise', 'secoes', 'componentesDormentes', 'limites'
  ]);
  const SECTION = new Set([
    'titulo', 'paginaInicio', 'paginaFim', 'habilidadesBncc', 'bimestre',
    'eixo', 'topicos', 'grupo', 'anoEscolar', 'componente'
  ]);
  const GATE = new Set(['estado', 'modo', 'autorizadoPor', 'justificativa', 'aviso']);
  const DORMANT_COMPONENT = new Set(['disciplina', 'estado', 'secoes']);
  const DISCIPLINAS = new Set(['MAT', 'FIS', 'CIE', 'BIO', 'QUI', 'TEC', 'ROB', 'HIS', 'GEO', 'FIL', 'SOC', 'POR', 'EST', 'ART', 'INT', 'CUR', 'PNLD', 'PESQ']);
  const FORBIDDEN = /^(driveId|drive_id|localizacaoDrive|localizacao_drive|observacoes|caminhoDrive|caminho_drive|caminhoInterno|urlInterna|arquivoLocal|pdf|pdfUrl|pdfBase64|textoIntegral|conteudoIntegral|fullText|textoCompleto)$/i;

  const RE_DRIVE_OR_URL = /drive\.google\.com|docs\.google\.com|onedrive\.live\.com|sharepoint\.com|ID Drive\s+[A-Za-z0-9_-]{20,}|(^|[^A-Za-z0-9_-])[A-Za-z0-9_-]{28,}($|[^A-Za-z0-9_-])/i;
  const RE_INTERNAL_PATH = /(^|[\s"'`(])([A-Za-z]:\\|\\\\[A-Za-z0-9_.-]+\\|\/Users\/|\/home\/|\/var\/|\/etc\/|file:\/\/\/)/i;
  const RE_PRIVATE_URL = /https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)/i;
  const RE_EMBEDDED_PDF = /data:application\/pdf|%PDF-1\.|;base64,[A-Za-z0-9+/]{40,}/i;

  const VOLUME_SPECS = [
    { volume: 1, rotulo: 'Volume 1', pistas: ['sistema de numeracao', 'operacoes fundamentais', 'multiplos e divisores', 'volume 1', 'vol 1', 'vol. 1'] },
    { volume: 2, rotulo: 'Volume 2', pistas: ['conceito de fracao', 'numeros fracionarios', 'poligonos', 'triangulos e quadrilateros', 'volume 2', 'vol 2', 'vol. 2'] },
    { volume: 3, rotulo: 'Volume 3', pistas: ['numero racional', 'numeros decimais', 'porcentagem', 'volume 3', 'vol 3', 'vol. 3'] },
    { volume: 4, rotulo: 'Volume 4', pistas: ['figuras geometricas espaciais', 'tempo, massa e capacidade', 'area e volume', 'volume 4', 'vol 4', 'vol. 4'] }
  ];

  const ESTADOS_VOLUME = Object.freeze({
    confirmado_professor: 'Volume confirmado pelo professor',
    anual_sem_volume: 'Obra anual sem volume, declarado pelo professor',
    declarado_metadados: 'Volume declarado nos metadados',
    inferido_conteudo: 'Volume inferido por conteúdo (requer confirmação)',
    sem_evidencia_suficiente: 'Volume sem evidência suficiente',
    ausente: 'Volume ausente'
  });

  const fail = (error, extra) => Object.assign({ ok: false, error }, extra || {});
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const normText = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  function diagnoseImportData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { errorCode: 'arquivo_invalido', detectedType: 'invalid_root', error: 'O arquivo selecionado não possui estrutura válida de biblioteca.' };
    }
    if (data.schema === 'mathlab.motion/1' || data.contractVersion === '0.1.0' || (!data.obras && (Array.isArray(data.cenas) || Array.isArray(data.timeline) || data.motion))) {
      return {
        errorCode: 'arquivo_invalido',
        detectedType: 'motion_lab',
        error: 'Este arquivo é um projeto de animação do Motion Lab, e não da Biblioteca MRD. Abra a aba Motion Lab para importá-lo.'
      };
    }
    if ((typeof data.schema === 'string' && data.schema.indexOf('mathlab.material/') === 0) || (!data.obras && Array.isArray(data.blocks) && typeof data.title === 'string')) {
      return {
        errorCode: 'arquivo_invalido',
        detectedType: 'material',
        error: 'Este arquivo é uma aula ou material do MathLab, e não a exportação da Biblioteca MRD. Use Importar Material na Biblioteca.'
      };
    }
    if (typeof data.schema === 'string' && data.schema.indexOf('mathlab.biblioteca-export/') === 0 && data.schema !== SCHEMA) {
      return {
        errorCode: 'versao_incompativel',
        detectedType: 'mrd_outdated_schema',
        error: 'Versão incompatível da Biblioteca MRD (' + data.schema + '). Gere uma nova exportação atualizada pela MRD.'
      };
    }
    return {
      errorCode: 'arquivo_invalido',
      detectedType: 'unknown',
      error: 'Arquivo incompatível. Esperado mathlab.biblioteca-export/1 com a lista obras.'
    };
  }

  /* Serialização canônica determinística: ordena chaves de objetos mantendo a ordem dos arrays */
  function canonicalValue(val) {
    if (Array.isArray(val)) return val.map(canonicalValue);
    if (val && typeof val === 'object') {
      const out = {};
      for (const k of Object.keys(val).sort()) {
        if (val[k] !== undefined) out[k] = canonicalValue(val[k]);
      }
      return out;
    }
    return val;
  }

  function canonicalStringify(data) {
    return JSON.stringify(canonicalValue(data));
  }

  function containsForbiddenPayload(val) {
    if (typeof val === 'string') {
      if (RE_DRIVE_OR_URL.test(val)) return 'O arquivo contém identificador ou endereço interno do Google Drive.';
      if (RE_INTERNAL_PATH.test(val)) return 'O arquivo contém caminho interno de sistema de arquivos.';
      if (RE_PRIVATE_URL.test(val)) return 'O arquivo contém URL privada ou endereço local não autorizado.';
      if (RE_EMBEDDED_PDF.test(val)) return 'O arquivo contém payload PDF ou conteúdo binário embutido não autorizado.';
      return null;
    }
    if (Array.isArray(val)) {
      for (const item of val) {
        const err = containsForbiddenPayload(item);
        if (err) return err;
      }
      return null;
    }
    if (val && typeof val === 'object') {
      for (const k of Object.keys(val)) {
        if (FORBIDDEN.test(k)) return 'O arquivo contém campo interno proibido (' + k + ').';
        const err = containsForbiddenPayload(val[k]);
        if (err) return err;
      }
    }
    return null;
  }

  const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  const textoValido = (v, max, obrigatorio) => {
    if (v == null) return !obrigatorio;
    return typeof v === 'string' && v.length <= max && (!obrigatorio || Boolean(v.trim()));
  };
  const listaTextosValida = (v, maxItens, maxTexto) => v == null ||
    (Array.isArray(v) && v.length <= maxItens && v.every((x) => textoValido(x, maxTexto, true)));

  function validateGate(gate) {
    if (gate == null) return null;
    if (!isPlainObject(gate) || Object.keys(gate).some((k) => !GATE.has(k) || FORBIDDEN.test(k))) {
      return 'A declaração do gate contém campos não autorizados.';
    }
    if (gate.estado !== 'nao_executado_homologacao_local' || gate.modo !== 'exportacao_local_homologacao' ||
        !textoValido(gate.autorizadoPor, 120, true) || gate.autorizadoPor.trim().length < 3 ||
        !textoValido(gate.justificativa, 500, true) || gate.justificativa.trim().length < 10 ||
        !textoValido(gate.aviso, 500, true)) {
      return 'A declaração do gate local está incompleta ou fora do formato autorizado.';
    }
    return null;
  }

  function gateWarning(data) {
    return data && data.gate && data.gate.estado === 'nao_executado_homologacao_local'
      ? 'Exportação local de homologação: o gate do Drive não foi executado. Isto não é aprovação do gate nem prova de sincronização com o Drive.'
      : null;
  }

  function validateSection(sec, componenteEsperado) {
    if (!isPlainObject(sec) || Object.keys(sec).some((k) => !SECTION.has(k) || FORBIDDEN.test(k))) {
      return 'Uma seção contém campos não autorizados.';
    }
    if (!textoValido(sec.titulo, 500, true) || !listaTextosValida(sec.habilidadesBncc, 50, 30) ||
        !listaTextosValida(sec.topicos, 100, 300)) {
      return 'Uma seção possui título, habilidades ou tópicos em formato inválido.';
    }
    if ((sec.paginaInicio != null && (!Number.isInteger(sec.paginaInicio) || sec.paginaInicio < 0 || sec.paginaInicio > 10000)) ||
        (sec.paginaFim != null && (!Number.isInteger(sec.paginaFim) || sec.paginaFim < 0 || sec.paginaFim > 10000))) {
      return 'Uma seção possui página inválida.';
    }
    if (!textoValido(sec.eixo, 200) || !textoValido(sec.grupo, 300) || !textoValido(sec.anoEscolar, 80)) {
      return 'Uma seção possui metadado textual inválido.';
    }
    if (sec.bimestre != null && typeof sec.bimestre !== 'string' &&
        !(Number.isInteger(sec.bimestre) && sec.bimestre >= 1 && sec.bimestre <= 4)) {
      return 'Uma seção possui bimestre inválido.';
    }
    if (typeof sec.bimestre === 'string' && sec.bimestre.length > 80) {
      return 'Uma seção possui bimestre inválido.';
    }
    if (sec.componente != null && !DISCIPLINAS.has(sec.componente)) {
      return 'Uma seção declara componente não autorizado.';
    }
    if (componenteEsperado && sec.componente !== componenteEsperado) {
      return 'Uma seção dormente declara componente divergente do componente guardado.';
    }
    return null;
  }

  function validateDormantComponents(componentes) {
    if (componentes == null) return null;
    if (!isPlainObject(componentes) || Object.keys(componentes).length > DISCIPLINAS.size) {
      return 'Os componentes dormentes de uma obra estão em formato inválido.';
    }
    for (const [codigo, comp] of Object.entries(componentes)) {
      if (!DISCIPLINAS.has(codigo) || !isPlainObject(comp) ||
          Object.keys(comp).some((k) => !DORMANT_COMPONENT.has(k) || FORBIDDEN.test(k)) ||
          comp.disciplina !== codigo ||
          !['dormente', 'caderno_pareado_nao_ativo'].includes(comp.estado) ||
          !Array.isArray(comp.secoes) || comp.secoes.length > 1000) {
        return 'Um componente dormente contém campos ou valores não autorizados.';
      }
      for (const sec of comp.secoes) {
        const err = validateSection(sec, codigo);
        if (err) return err;
      }
    }
    return null;
  }

  function validateExport(data) {
    if (!isPlainObject(data) || data.schema !== SCHEMA || !Array.isArray(data.obras)) {
      const diag = diagnoseImportData(data);
      return fail(diag.error, { errorCode: diag.errorCode, detectedType: diag.detectedType });
    }
    if (Object.keys(data).some((k) => !TOP.has(k))) {
      return fail('O arquivo contém campos não autorizados no nível principal.', { errorCode: 'arquivo_invalido', detectedType: 'forbidden_top_fields' });
    }
    if (data.obras.length > 500 || !textoValido(data.geradoEm, 40) ||
        !textoValido(data.versaoCatalogo, 40) || !textoValido(data.aviso, 500)) {
      return fail('Os metadados principais da exportação estão fora dos limites autorizados.');
    }
    const gateErr = validateGate(data.gate);
    if (gateErr) return fail(gateErr, { errorCode: 'arquivo_invalido', detectedType: 'invalid_gate' });

    /* Erro nomeia obra (título) e campo, sem caminho nem identificador interno.
       Título só entra na mensagem depois de passar na varredura de payload. */
    const nomeObra = (obra) => {
      const bruto = obra && typeof obra.titulo === 'string' && obra.titulo.trim() ? obra.titulo.trim() : 'sem título declarado';
      const t = containsForbiddenPayload(bruto) ? 'sem título declarado' : bruto;
      return '"' + (t.length > 120 ? t.slice(0, 117) + '...' : t) + '"';
    };
    const erroCampo = (obra, campo, esperado) => fail(
      'Obra ' + nomeObra(obra) + ': campo ' + campo + ' inválido (esperado ' + esperado + '). Corrija na MRD e gere a exportação de novo.',
      { errorCode: 'arquivo_invalido', detectedType: 'invalid_work_field', campo });
    /* Campo desconhecido ou proibido na obra é nomeado antes da varredura
       genérica de payload, para o erro dizer obra e campo. */
    for (const obra of data.obras) {
      if (isPlainObject(obra)) {
        const campo = Object.keys(obra).find((k) => !WORK.has(k) || FORBIDDEN.test(k));
        if (campo) return erroCampo(obra, campo, 'somente campos autorizados do export, sem dados internos');
      }
    }
    /* Os enums já validados do gate têm mais de 28 caracteres e não são ID do Drive. */
    const payloadData = data.gate ? Object.assign({}, data, { gate: Object.assign({}, data.gate, { estado: null, modo: null }) }) : data;
    const payloadErr = containsForbiddenPayload(payloadData);
    if (payloadErr) return fail(payloadErr, { errorCode: 'arquivo_invalido', detectedType: 'forbidden_payload' });
    /* Mapas antigos da MRD guardam nivel_analise como número (ex.: 2 nas obras
       de 2018). O contrato aceita o número e normaliza para o nome canônico;
       campo bibliográfico ausente (null) é "não declarado", nunca inventado. */
    const NIVEIS_ANALISE = {
      1: 'nivel_1_catalogacao', 2: 'nivel_2_estrutural',
      3: 'nivel_3_didatico_conceitual', 4: 'nivel_4_critica_comparativa',
      5: 'nivel_5_sintese_autoral'
    };
    let normalizado = null;
    for (let idx = 0; idx < data.obras.length; idx++) {
      const obra = data.obras[idx];
      if (!isPlainObject(obra) || Object.keys(obra).some((k) => !WORK.has(k) || FORBIDDEN.test(k))) {
        const campo = isPlainObject(obra) ? Object.keys(obra).find((k) => !WORK.has(k) || FORBIDDEN.test(k)) : null;
        return erroCampo(obra, campo || '(estrutura da obra)', 'somente campos autorizados do export, sem dados internos');
      }
      if (!textoValido(obra.id, 80, true)) return erroCampo(obra, 'id', 'texto não vazio de até 80 caracteres');
      if (!textoValido(obra.titulo, 500, true)) return erroCampo(obra, 'titulo', 'texto não vazio de até 500 caracteres');
      if (!Array.isArray(obra.secoes) || obra.secoes.length > 1000) return erroCampo(obra, 'secoes', 'lista de até 1000 seções');
      if (!Array.isArray(obra.limites) || obra.limites.length > 20 ||
          obra.limites.some((x) => !textoValido(x, 500, true))) {
        return erroCampo(obra, 'limites', 'lista de até 20 textos de até 500 caracteres');
      }
      const camposTexto = [
        ['referencia', 1000], ['subtitulo', 500], ['editora', 300], ['anoEscolar', 80],
        ['etapa', 80], ['tipoMaterial', 80], ['colecao', 300]
      ];
      for (const [campo, max] of camposTexto) {
        if (!textoValido(obra[campo], max)) {
          return erroCampo(obra, campo, 'texto de até ' + max + ' caracteres ou null quando não declarado');
        }
      }
      if (obra.nivelAnalise != null && !textoValido(obra.nivelAnalise, 80) &&
          !(Number.isInteger(obra.nivelAnalise) && NIVEIS_ANALISE[obra.nivelAnalise])) {
        return erroCampo(obra, 'nivelAnalise', 'texto de até 80 caracteres, número de nível de 1 a 5 ou null quando não declarado');
      }
      if (obra.anoPublicacao != null && (!Number.isInteger(obra.anoPublicacao) || obra.anoPublicacao < 1000 || obra.anoPublicacao > 3000)) {
        return erroCampo(obra, 'anoPublicacao', 'ano inteiro ou null quando não declarado');
      }
      if (obra.disciplina != null && !DISCIPLINAS.has(obra.disciplina)) {
        return erroCampo(obra, 'disciplina', 'código de disciplina autorizado ou null');
      }
      if (obra.bimestres != null && (!Array.isArray(obra.bimestres) || obra.bimestres.length > 4 ||
          new Set(obra.bimestres).size !== obra.bimestres.length ||
          obra.bimestres.some((b) => !Number.isInteger(b) || b < 1 || b > 4))) {
        return erroCampo(obra, 'bimestres', 'lista de bimestres únicos de 1 a 4 ou null');
      }
      for (const sec of obra.secoes) {
        const err = validateSection(sec, null);
        if (err) return fail('Obra ' + nomeObra(obra) + ': ' + err, { errorCode: 'arquivo_invalido', detectedType: 'invalid_section' });
      }
      const dormantErr = validateDormantComponents(obra.componentesDormentes);
      if (dormantErr) return fail('Obra ' + nomeObra(obra) + ': ' + dormantErr, { errorCode: 'arquivo_invalido', detectedType: 'invalid_dormant' });
      if (Number.isInteger(obra.nivelAnalise)) {
        if (!normalizado) normalizado = Object.assign({}, data, { obras: data.obras.slice() });
        normalizado.obras[idx] = Object.assign({}, obra, { nivelAnalise: NIVEIS_ANALISE[obra.nivelAnalise] });
      }
    }
    const dadosValidos = normalizado || data;
    return { ok: true, data: dadosValidos, gateWarning: gateWarning(dadosValidos) };
  }

  function findReference(data, workId, sectionTitle) {
    const check = validateExport(data);
    if (!check.ok) return null;
    const obra = check.data.obras.find((x) => x.id === workId);
    if (!obra) return null;
    const sec = sectionTitle ? obra.secoes.find((x) => x.titulo === sectionTitle) : null;
    return { obra, sec: sec || null };
  }

  /* Fingerprint síncrono não criptográfico (FNV-1a 64 bits) usado apenas como contingência sem garantia criptográfica */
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

  function parseHashInfo(hashStr) {
    const raw = String(hashStr || '').trim();
    if (/^sha256-[0-9a-f]{64}$/i.test(raw)) {
      return { value: raw, algorithm: 'SHA-256', isCryptographic: true };
    }
    if (/^fnv-[0-9a-f]{16}$/i.test(raw)) {
      return { value: raw, algorithm: 'FNV-1a-64 (contingencia nao criptografica)', isCryptographic: false };
    }
    return { value: raw || null, algorithm: raw ? 'Desconhecido' : 'Ausente', isCryptographic: false };
  }

  async function computeExportHashDetailed(data, opts) {
    const o = opts || {};
    const canonical = canonicalStringify(data);
    if (!o.forceFallback) {
      try {
        if (typeof require === 'function' && typeof window === 'undefined') {
          const nodeCrypto = require('node:crypto');
          const value = 'sha256-' + nodeCrypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
          return { value, algorithm: 'SHA-256', isCryptographic: true, warning: null };
        }
      } catch (_) { /* segue para WebCrypto ou contingência */ }
      try {
        if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
          const buf = new TextEncoder().encode(canonical);
          const dig = await crypto.subtle.digest('SHA-256', buf);
          const hex = Array.from(new Uint8Array(dig)).map((b) => b.toString(16).padStart(2, '0')).join('');
          return { value: 'sha256-' + hex, algorithm: 'SHA-256', isCryptographic: true, warning: null };
        }
      } catch (_) { /* segue para contingência */ }
    }
    return {
      value: syncFingerprint(canonical),
      algorithm: 'FNV-1a-64 (contingencia nao criptografica)',
      isCryptographic: false,
      warning: 'WebCrypto SHA-256 indisponivel neste ambiente; fingerprint FNV-1a-64 nao possui garantia criptografica.'
    };
  }

  async function computeExportHash(data, opts) {
    const detailed = await computeExportHashDetailed(data, opts);
    return detailed.value;
  }

  function parseVolumeLabel(vol) {
    const m = /\bvol(?:ume)?\.?\s*([1-4])\b/i.exec(String(vol || ''));
    return m ? Number(m[1]) : null;
  }


  /* Identidade SEDUC declarada nos metadados, em qualquer ano. A regra do
     professor: nos livros do estudante da SEDUC, Volume N corresponde ao
     N-ésimo bimestre. Identidade inferida por conteúdo não entra aqui. */
  function identidadeSeducObra(obra) {
    if (!obra || typeof obra !== 'object') return null;
    const campos = [
      ['editora', obra.editora], ['coleção', obra.colecao],
      ['título', obra.titulo], ['subtítulo', obra.subtitulo],
      ['referência', obra.referencia]
    ];
    const tudo = normText(campos.map((c) => c[1] || '').join(' ') + ' ' + (obra.tipoMaterial || ''));
    const livroEstudante = /livro do estudante|livro_didatico_estudante|material do estudante/.test(tudo);
    for (const [campo, valor] of campos) {
      const txt = normText(valor);
      if (/secretaria (da|de estado da) educacao|\bseduc\b/.test(txt)) {
        return { nivel: 'declarada', origem: campo, livroEstudante };
      }
    }
    if (/curriculo em acao/.test(tudo) && livroEstudante) {
      return { nivel: 'declarada', origem: 'coleção Currículo em Ação', livroEstudante };
    }
    if (/governo do estado de sao paulo/.test(tudo) && livroEstudante) {
      return { nivel: 'declarada', origem: 'editora Governo do Estado de São Paulo', livroEstudante };
    }
    return null;
  }

  /* "Livro do Estudante — 2º Bimestre" declara o bimestre; pela regra
     volume N = bimestre N, o volume derivado é o Volume 2. Só vale com
     identidade SEDUC declarada, nunca para obra de outra editora. */
  function bimestreDeclaradoNosMetadados(obra) {
    const identidade = identidadeSeducObra(obra);
    if (!identidade || !identidade.livroEstudante) return null;
    const hay = normText([obra.titulo, obra.subtitulo, obra.colecao].filter(Boolean).join(' '));
    const m = /\b([1-4])\s*[ºo°]?\s*bimestre\b/.exec(hay);
    return m ? Number(m[1]) : null;
  }

  /* Classificador unificado de volume para detecção e filtro.
     Distingue volume confirmado pelo professor, declarado em metadados, inferido por conteúdo, sem evidência suficiente e ausente. */
  function classificarVolumeObra(obra, confirmacoesProfessor) {
    if (!obra || typeof obra !== 'object') {
      return {
        volume: null,
        volumeNumero: null,
        estado: 'ausente',
        estadoRotulo: ESTADOS_VOLUME.ausente,
        confirmadoProfessor: false,
        ordemInferida: false,
        requerConfirmacaoProfessor: false,
        conflitoMetadados: false,
        volumesCandidatos: [],
        motivo: 'Obra inválida ou sem metadados.'
      };
    }

    const confMap = confirmacoesProfessor && typeof confirmacoesProfessor === 'object' ? confirmacoesProfessor : {};
    const confAnual = /obra anual/i.test(String(confMap[obra.id] || ''));
    const confNum = confAnual ? null : parseVolumeLabel(confMap[obra.id]);

    const hayMeta = [obra.titulo, obra.subtitulo, obra.colecao].filter(Boolean).join(' ');
    const mMeta = /\bvol(?:ume)?\.?\s*([1-4])\b/i.exec(hayMeta);
    const bimMeta = mMeta ? null : bimestreDeclaradoNosMetadados(obra);
    const metaNum = mMeta ? Number(mMeta[1]) : bimMeta;

    const secText = normText((Array.isArray(obra.secoes) ? obra.secoes : []).map((s) => [s.titulo, ...(Array.isArray(s.topicos) ? s.topicos : [])].join(' ')).join(' '));
    const candidatosSecao = [];
    if (secText) {
      for (const esp of VOLUME_SPECS) {
        if (esp.pistas.some((p) => secText.includes(p))) {
          candidatosSecao.push(esp.volume);
        }
      }
    }

    if (confAnual) {
      return {
        volume: 'Obra anual (sem volume)',
        volumeNumero: null,
        estado: 'anual_sem_volume',
        estadoRotulo: ESTADOS_VOLUME.anual_sem_volume,
        confirmadoProfessor: true,
        anualSemVolume: true,
        ordemInferida: false,
        requerConfirmacaoProfessor: false,
        conflitoMetadados: false,
        volumesCandidatos: [],
        motivo: 'Declarado pelo professor como obra anual, sem volume. O ano escolar nunca entra no lugar do volume.'
      };
    }

    if (confNum) {
      const conflitoComMeta = Boolean(metaNum && metaNum !== confNum);
      return {
        volume: 'Volume ' + confNum,
        volumeNumero: confNum,
        estado: 'confirmado_professor',
        estadoRotulo: ESTADOS_VOLUME.confirmado_professor,
        confirmadoProfessor: true,
        ordemInferida: false,
        requerConfirmacaoProfessor: false,
        conflitoMetadados: conflitoComMeta,
        volumesCandidatos: Array.from(new Set([confNum, ...candidatosSecao])),
        motivo: conflitoComMeta
          ? ('Confirmado pelo professor como Volume ' + confNum + ' (metadado editorial citava Volume ' + metaNum + ').')
          : ('Confirmado explicitamente pelo professor como Volume ' + confNum + '.')
      };
    }

    if (metaNum) {
      const outrosSecao = candidatosSecao.filter((n) => n !== metaNum);
      const conflito = outrosSecao.length > 0;
      return {
        volume: 'Volume ' + metaNum,
        volumeNumero: metaNum,
        estado: 'declarado_metadados',
        estadoRotulo: ESTADOS_VOLUME.declarado_metadados,
        confirmadoProfessor: false,
        ordemInferida: false,
        requerConfirmacaoProfessor: conflito,
        conflitoMetadados: conflito,
        volumesCandidatos: Array.from(new Set([metaNum, ...candidatosSecao])),
        motivo: conflito
          ? ('Metadados declaram Volume ' + metaNum + ', mas o conteúdo das seções apresenta pistas de Volume ' + outrosSecao.join(', ') + '. Requer confirmação do professor.')
          : (bimMeta
            ? ('Volume ' + metaNum + ' derivado do ' + bimMeta + 'º bimestre declarado nos metadados do Livro do Estudante da SEDUC (regra: volume N = bimestre N).')
            : ('Volume ' + metaNum + ' declarado nos metadados bibliográficos.'))
      };
    }

    if (candidatosSecao.length === 1) {
      const vNum = candidatosSecao[0];
      return {
        volume: 'Volume ' + vNum,
        volumeNumero: vNum,
        estado: 'inferido_conteudo',
        estadoRotulo: ESTADOS_VOLUME.inferido_conteudo,
        confirmadoProfessor: false,
        ordemInferida: true,
        requerConfirmacaoProfessor: true,
        conflitoMetadados: false,
        volumesCandidatos: [vNum],
        motivo: 'Volume inferido exclusivamente pelo conteúdo das seções (hipótese não confirmada editorialmente).'
      };
    }

    if (candidatosSecao.length > 1) {
      return {
        volume: null,
        volumeNumero: null,
        estado: 'sem_evidencia_suficiente',
        estadoRotulo: ESTADOS_VOLUME.sem_evidencia_suficiente,
        confirmadoProfessor: false,
        ordemInferida: true,
        requerConfirmacaoProfessor: true,
        conflitoMetadados: true,
        volumesCandidatos: candidatosSecao.slice(),
        motivo: 'Múltiplas hipóteses de volume encontradas nas seções (' + candidatosSecao.map((n) => 'Volume ' + n).join(', ') + '). Requer confirmação do professor.'
      };
    }

    const temSecoes = Array.isArray(obra.secoes) && obra.secoes.length > 0;
    return {
      volume: null,
      volumeNumero: null,
      estado: temSecoes ? 'sem_evidencia_suficiente' : 'ausente',
      estadoRotulo: temSecoes ? ESTADOS_VOLUME.sem_evidencia_suficiente : ESTADOS_VOLUME.ausente,
      confirmadoProfessor: false,
      ordemInferida: false,
      requerConfirmacaoProfessor: false,
      conflitoMetadados: false,
      volumesCandidatos: [],
      motivo: temSecoes
        ? 'Metadados e seções não apresentam evidência suficiente para identificar o volume.'
        : 'Volume ausente nos metadados e sem seções declaradas.'
    };
  }

  function isObra6Ano(obra) {
    if (!obra || typeof obra !== 'object') return false;
    const txt = [
      obra.anoEscolar,
      obra.titulo,
      obra.subtitulo,
      obra.colecao,
      ...(Array.isArray(obra.secoes) ? obra.secoes.map((s) => s.anoEscolar) : [])
    ].filter(Boolean).join(' ').toLowerCase();
    return /6\s*[ºo°]?\s*ano/.test(txt);
  }

  /* Detecção sobre o acervo importado para os 4 volumes do 6º ano usando o mesmo classificador do filtro */
  function detectarVolumes6Ano(obras, confirmacoesProfessor) {
    const lista = Array.isArray(obras) ? obras : [];
    const sexto = lista.filter(isObra6Ano);
    const encontrados = [];
    const ausentes = [];

    for (const esp of VOLUME_SPECS) {
      const candidatos = [];
      for (const o of sexto) {
        const cls = classificarVolumeObra(o, confirmacoesProfessor);
        if (cls.volumeNumero === esp.volume || cls.volumesCandidatos.includes(esp.volume)) {
          candidatos.push({
            id: o.id,
            titulo: o.titulo,
            secoesCount: (o.secoes || []).length,
            estadoVolume: cls.estado,
            estadoRotulo: cls.estadoRotulo,
            confirmadoProfessor: cls.confirmadoProfessor,
            ordemInferida: cls.ordemInferida,
            conflitoMetadados: cls.conflitoMetadados,
            requerConfirmacaoProfessor: cls.requerConfirmacaoProfessor,
            motivo: cls.motivo
          });
        }
      }
      if (candidatos.length) {
        const todosConfirmados = candidatos.every((c) => c.confirmadoProfessor) && !candidatos.some((c) => c.conflitoMetadados);
        encontrados.push({
          volume: esp.volume,
          rotulo: esp.rotulo,
          ordemInferida: !todosConfirmados || candidatos.some((c) => c.ordemInferida),
          requerConfirmacaoProfessor: !todosConfirmados || candidatos.some((c) => c.requerConfirmacaoProfessor),
          obras: candidatos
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
      notaEpistemologica: 'A identificação dos quatro volumes é filtrada exclusivamente sobre o export importado. Classificações inferidas por conteúdo não substituem confirmação editorial do professor.'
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
            let reqError = null;
            const tx = db.transaction(IDB_STORE, 'readwrite');
            const req = tx.objectStore(IDB_STORE).put(val, IDB_KEY);
            req.onerror = () => { reqError = req.error || new Error('Falha na requisição de gravação no IndexedDB.'); };
            tx.oncomplete = () => {
              if (reqError) reject(reqError);
              else resolve(true);
            };
            tx.onerror = () => reject(reqError || tx.error || new Error('Falha ao gravar no IndexedDB.'));
            tx.onabort = () => reject(reqError || tx.error || new Error('Transação abortada no IndexedDB.'));
          });
        } finally { db.close(); }
      },
      async clear() {
        const db = await openDb();
        try {
          return await new Promise((resolve, reject) => {
            let reqError = null;
            const tx = db.transaction(IDB_STORE, 'readwrite');
            const req = tx.objectStore(IDB_STORE).delete(IDB_KEY);
            req.onerror = () => { reqError = req.error || new Error('Falha na requisição de limpeza no IndexedDB.'); };
            tx.oncomplete = () => {
              if (reqError) reject(reqError);
              else resolve(true);
            };
            tx.onerror = () => reject(reqError || tx.error || new Error('Falha ao limpar IndexedDB.'));
            tx.onabort = () => reject(reqError || tx.error || new Error('Transação de limpeza abortada no IndexedDB.'));
          });
        } finally { db.close(); }
      }
    };
  }

  function createHandleBackend() {
    if (typeof indexedDB === 'undefined') return null;
    function openDb() {
      return new Promise((resolve, reject) => {
        try {
          const req = indexedDB.open(IDB_HANDLE_DB, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_HANDLE_STORE)) db.createObjectStore(IDB_HANDLE_STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error || new Error('Falha ao abrir banco de vínculo de arquivo MRD.'));
        } catch (e) { reject(e); }
      });
    }
    return {
      async get() {
        const db = await openDb();
        try {
          return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_HANDLE_STORE, 'readonly');
            const req = tx.objectStore(IDB_HANDLE_STORE).get(IDB_HANDLE_KEY);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error || new Error('Falha ao ler vínculo de arquivo MRD.'));
          });
        } finally { db.close(); }
      },
      async set(val) {
        const db = await openDb();
        try {
          return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_HANDLE_STORE, 'readwrite');
            const req = tx.objectStore(IDB_HANDLE_STORE).put(val, IDB_HANDLE_KEY);
            req.onerror = () => reject(req.error || new Error('Falha ao salvar vínculo de arquivo MRD.'));
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error || new Error('Falha ao gravar vínculo de arquivo MRD.'));
            tx.onabort = () => reject(tx.error || new Error('Transação abortada ao salvar vínculo de arquivo MRD.'));
          });
        } finally { db.close(); }
      },
      async clear() {
        const db = await openDb();
        try {
          return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_HANDLE_STORE, 'readwrite');
            const req = tx.objectStore(IDB_HANDLE_STORE).delete(IDB_HANDLE_KEY);
            req.onerror = () => reject(req.error || new Error('Falha ao limpar vínculo de arquivo MRD.'));
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error || new Error('Falha ao remover vínculo de arquivo MRD.'));
            tx.onabort = () => reject(tx.error || new Error('Transação abortada ao limpar vínculo MRD.'));
          });
        } finally { db.close(); }
      }
    };
  }

  function createLocalStorageBackend(customStorage) {
    const ls = customStorage !== undefined ? customStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
    return {
      mode: 'localstorage',
      available: Boolean(ls),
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

  /* Número do bimestre a partir de "1º bimestre", 1 ou "1". Texto sem número vira null (nunca NaN). */
  function parseBimestre(v) {
    if (v == null || v === '') return null;
    const m = /([1-4])/.exec(String(v));
    return m ? Number(m[1]) : null;
  }

  function volumeOficial(cls) {
    return Boolean(cls && cls.volumeNumero && (cls.estado === 'declarado_metadados' || cls.estado === 'confirmado_professor'));
  }

  /* A seção declara o próprio bimestre? Senão, o Livro do Estudante da SEDUC traz o bimestre no volume
     (Volume N = N-ésimo bimestre), desde que o volume seja declarado nos metadados ou confirmado pelo professor. */
  function bimestreDaReferencia(obra, sec, cls) {
    const proprio = sec ? parseBimestre(sec.bimestre) : null;
    if (proprio != null) return proprio;
    if (volumeOficial(cls) && identidadeSeducObra(obra)) return cls.volumeNumero;
    return null;
  }

  function bimestreOrigemDaReferencia(obra, sec, cls) {
    if (sec && parseBimestre(sec.bimestre) != null) return 'secao';
    return bimestreDaReferencia(obra, sec, cls) != null ? 'volume_declarado' : null;
  }

  function toPublicReference(obra, sec, confirmacoesProfessor) {
    const cls = classificarVolumeObra(obra, confirmacoesProfessor);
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
      volume: cls.volume || null,
      volumeEstado: cls.estado,
      volumeConfirmado: cls.confirmadoProfessor,
      sectionTitle: sec ? sec.titulo : null,
      pages: sec ? { start: sec.paginaInicio ?? null, end: sec.paginaFim ?? null } : null,
      bimestreDeclarado: bimestreDaReferencia(obra, sec, cls),
      bimestreOrigem: bimestreOrigemDaReferencia(obra, sec, cls),
      declaredSkills: sec && Array.isArray(sec.habilidadesBncc) ? sec.habilidadesBncc.slice() : [],
      note: 'Metadados de referência importados pela Biblioteca MRD. Não equivalem a validação curricular automática.'
    };
  }

  function buildMinimalCacheMeta(snapshot) {
    const works = snapshot.catalog && Array.isArray(snapshot.catalog.obras) ? snapshot.catalog.obras : [];
    const sectionsCount = works.reduce((acc, o) => acc + (Array.isArray(o.secoes) ? o.secoes.length : 0), 0);
    const dormantSectionsCount = works.reduce((acc, o) => acc + Object.values(o.componentesDormentes || {}).reduce((n, c) => n + (Array.isArray(c.secoes) ? c.secoes.length : 0), 0), 0);
    return {
      cacheSchema: CACHE_META_SCHEMA,
      recordVersion: RECORD_VERSION,
      storageMode: snapshot.storageMode || 'indexeddb',
      version: snapshot.version || null,
      geradoEm: snapshot.catalog ? (snapshot.catalog.geradoEm || null) : null,
      versaoCatalogo: snapshot.catalog ? (snapshot.catalog.versaoCatalogo || null) : null,
      hash: snapshot.hash || null,
      hashAlgorithm: snapshot.hashAlgorithm || parseHashInfo(snapshot.hash).algorithm,
      isCryptographicHash: Boolean(snapshot.isCryptographicHash),
      importedAt: snapshot.importedAt || null,
      worksCount: works.length,
      sectionsCount,
      dormantSectionsCount,
      selections: clone(snapshot.selections || []),
      volumeConfirmations: clone(snapshot.volumeConfirmations || {})
    };
  }

  function isNewerRecord(a, b) {
    const tA = a && a.importedAt ? Date.parse(a.importedAt) : 0;
    const tB = b && b.importedAt ? Date.parse(b.importedAt) : 0;
    const vA = Number(a && a.recordVersion) || 1;
    const vB = Number(b && b.recordVersion) || 1;
    if (vA !== vB) return vA > vB;
    return tA > tB;
  }

  function createMrdService(options) {
    const opts = options || {};
    const lsBackend = createLocalStorageBackend(opts.storage);
    const idbBackend = opts.indexedDbBackend !== undefined
      ? opts.indexedDbBackend
      : (opts.disableIndexedDb ? null : createIndexedDbBackend());
    const handleBackend = opts.handleBackend !== undefined
      ? opts.handleBackend
      : (opts.disableIndexedDb ? null : createHandleBackend());
    const staleDays = Number(opts.staleDays) > 0 ? Number(opts.staleDays) : DEFAULT_STALE_DAYS;
    const nowFn = typeof opts.nowFn === 'function' ? opts.nowFn : () => Date.now();
    let memoryHandleRecord = null;

    let state = {
      catalog: null,
      hash: null,
      hashAlgorithm: null,
      isCryptographicHash: false,
      hashWarning: null,
      version: null,
      importedAt: null,
      selections: [],
      volumeConfirmations: {},
      recordVersion: RECORD_VERSION,
      storageMode: idbBackend ? 'indexeddb' : 'localstorage-fallback',
      lastError: null,
      lastErrorCode: null,
      detectedType: null,
      persistenceError: null,
      cacheMeta: null,
      uiPhase: 'idle',
      updateAvailable: false,
      linkedFile: null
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

    function sanitizeConfirmations(catalog, confs) {
      if (!catalog || !Array.isArray(catalog.obras) || !confs || typeof confs !== 'object') return {};
      const ids = new Set(catalog.obras.map((o) => o.id));
      const out = {};
      for (const [k, v] of Object.entries(confs)) {
        if (!ids.has(k)) continue;
        if (/obra anual/i.test(String(v || ''))) { out[k] = 'Obra anual sem volume'; continue; }
        const num = parseVolumeLabel(v);
        if (num) out[k] = 'Volume ' + num;
      }
      return out;
    }

    function restoreFromRecord(rec) {
      if (!rec || typeof rec !== 'object' || !rec.catalog) return { ok: false, error: 'Registro vazio.' };
      const check = validateExport(rec.catalog);
      if (!check.ok) return { ok: false, error: check.error };
      const hashInfo = parseHashInfo(rec.hash);
      state = {
        catalog: clone(rec.catalog),
        hash: rec.hash || null,
        hashAlgorithm: rec.hashAlgorithm || hashInfo.algorithm,
        isCryptographicHash: rec.isCryptographicHash !== undefined ? Boolean(rec.isCryptographicHash) : hashInfo.isCryptographic,
        hashWarning: (!rec.hash || !hashInfo.isCryptographic)
          ? 'Hash ausente ou nao criptografico no registro restaurado; execute verificacao de integridade.'
          : null,
        version: rec.version || rec.catalog.versaoCatalogo || rec.catalog.geradoEm || 'não informada',
        importedAt: rec.importedAt || null,
        selections: sanitizeSelections(rec.catalog, rec.selections),
        volumeConfirmations: sanitizeConfirmations(rec.catalog, rec.volumeConfirmations),
        recordVersion: Number(rec.recordVersion) || RECORD_VERSION,
        storageMode: rec.storageMode || state.storageMode,
        lastError: null,
        lastErrorCode: null,
        detectedType: null,
        persistenceError: null,
        cacheMeta: null,
        uiPhase: 'idle',
        updateAvailable: false,
        linkedFile: state.linkedFile
      };
      return { ok: true };
    }

    function writeMinimalCache(snapshot) {
      if (!lsBackend.available) return { ok: false, error: 'localStorage indisponível.' };
      try {
        const meta = buildMinimalCacheMeta(snapshot);
        lsBackend.setSync(meta);
        return { ok: true, meta };
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : 'Erro ao gravar cache mínimo no localStorage.' };
      }
    }

    function writeFallbackRecord(snapshot) {
      if (!lsBackend.available) return { ok: false, error: 'Nenhum armazenamento persistente disponível (IndexedDB e localStorage indisponíveis).' };
      try {
        lsBackend.setSync(Object.assign({}, snapshot, { storageMode: 'localstorage-fallback', recordVersion: RECORD_VERSION }));
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : 'Erro ao gravar fallback no localStorage.' };
      }
    }

    async function persistRecord(snapshot) {
      if (idbBackend) {
        try {
          await idbBackend.set(snapshot);
        } catch (e) {
          const msg = 'Falha ao gravar biblioteca no armazenamento principal (IndexedDB): ' + (e && e.message ? e.message : String(e));
          return { ok: false, error: msg };
        }
        const cacheRes = writeMinimalCache(snapshot);
        return {
          ok: true,
          mode: 'indexeddb',
          warning: cacheRes.ok ? null : ('Catálogo salvo no IndexedDB; cache mínimo indisponível: ' + cacheRes.error)
        };
      }
      /* Somente quando IndexedDB não existe no ambiente (ex.: execução Node com storage injetado) */
      const fb = writeFallbackRecord(snapshot);
      if (!fb.ok) return { ok: false, error: fb.error };
      return {
        ok: true,
        mode: 'localstorage-fallback',
        warning: 'IndexedDB indisponível neste ambiente; catálogo mantido em fallback de armazenamento local.'
      };
    }

    /* Hidratação inicial síncrona: lê metadados mínimos ou registro legado quando sem IndexedDB */
    try {
      const cached = lsBackend.getSync();
      if (cached) {
        if (cached.cacheSchema === CACHE_META_SCHEMA) {
          state.cacheMeta = cached;
        } else if (cached.catalog && !idbBackend) {
          restoreFromRecord(cached);
        } else if (cached.catalog && idbBackend) {
          /* Registro legado v1 em localStorage com catálogo completo: aguarda hydrate() para migrar e limpar duplicação */
          state.cacheMeta = buildMinimalCacheMeta(cached);
        }
      }
    } catch (e) {
      state.lastError = 'Falha ao ler cache local da biblioteca MRD: ' + (e && e.message ? e.message : String(e));
    }

    /* Recupera o vínculo com o arquivo conectado. Deve rodar em TODOS os caminhos de hydrate(), inclusive quando o catálogo já veio do IndexedDB. */
    async function recuperarVinculo() {
      if (handleBackend) {
        try {
          const savedHandle = await handleBackend.get();
          if (savedHandle && savedHandle.handle) {
            let perm = 'prompt';
            if (typeof savedHandle.handle.queryPermission === 'function') {
              perm = await savedHandle.handle.queryPermission({ mode: 'read' });
            }
            state.linkedFile = {
              fileName: savedHandle.fileName || (savedHandle.handle.name || 'mathlab-biblioteca-export.json'),
              lastModified: savedHandle.lastModified || 0,
              linkedAt: savedHandle.linkedAt || null,
              permissionState: perm,
              hasHandle: true
            };
            if (perm === 'granted' && typeof savedHandle.handle.getFile === 'function') {
              try {
                const file = await savedHandle.handle.getFile();
                if (file && file.lastModified && savedHandle.lastModified && file.lastModified !== savedHandle.lastModified) {
                  state.updateAvailable = true;
                }
              } catch (_) { /* mantém cache offline se arquivo local não estiver acessível no momento */ }
            }
          }
        } catch (_) { /* falha não bloqueante ao ler vínculo de arquivo */ }
      }
    }

    async function hydrate() {
      let cached = null;
      try {
        cached = lsBackend.getSync();
      } catch (e) {
        state.lastError = 'Falha ao ler localStorage da MRD: ' + (e && e.message ? e.message : String(e));
      }

      if (idbBackend) {
        try {
          const idbRec = await idbBackend.get();
          if (idbRec && idbRec.catalog) {
            const res = restoreFromRecord(idbRec);
            if (res.ok) {
              state.storageMode = 'indexeddb';
              let warning = null;
              if (cached && cached.cacheSchema === CACHE_META_SCHEMA) {
                if (cached.hash && idbRec.hash && cached.hash !== idbRec.hash && isNewerRecord(cached, idbRec)) {
                  warning = 'Cache local tinha referência mais recente que o IndexedDB; prevaleceu o catálogo íntegro do IndexedDB.';
                }
              }
              /* Atualiza ou migra cache mínimo para espelhar exatamente o IndexedDB (sem catálogo completo) */
              writeMinimalCache({
                catalog: state.catalog,
                hash: state.hash,
                hashAlgorithm: state.hashAlgorithm,
                isCryptographicHash: state.isCryptographicHash,
                version: state.version,
                importedAt: state.importedAt,
                selections: state.selections,
                volumeConfirmations: state.volumeConfirmations,
                storageMode: 'indexeddb'
              });
              if (warning) state.lastError = warning;
              await recuperarVinculo();
              return getStatus();
            }
          } else if (cached && cached.catalog) {
            /* Migração automática de registro legado v1 (catalog em localStorage) para IndexedDB */
            const check = validateExport(cached.catalog);
            if (check.ok) {
              const migr = Object.assign({}, cached, { recordVersion: RECORD_VERSION, storageMode: 'indexeddb' });
              try {
                await idbBackend.set(migr);
                restoreFromRecord(migr);
                state.storageMode = 'indexeddb';
                writeMinimalCache(migr);
                await recuperarVinculo();
              return getStatus();
              } catch (e) {
                state.persistenceError = 'Falha ao migrar catálogo legado para IndexedDB: ' + (e && e.message ? e.message : String(e));
                state.lastError = state.persistenceError;
              }
            }
          }
        } catch (e) {
          state.persistenceError = 'Falha ao ler IndexedDB da MRD: ' + (e && e.message ? e.message : String(e));
          state.lastError = state.persistenceError;
        }
      } else if (cached && cached.catalog) {
        restoreFromRecord(cached);
      }
      await recuperarVinculo();
      return getStatus();
    }

    async function importExport(data, importOpts) {
      state.uiPhase = 'importing';
      const check = validateExport(data);
      if (!check.ok) {
        state.uiPhase = 'idle';
        state.lastError = check.error;
        state.lastErrorCode = check.errorCode || 'arquivo_invalido';
        state.detectedType = check.detectedType || null;
        return fail(check.error, { errorCode: state.lastErrorCode, detectedType: state.detectedType });
      }
      const snapshotData = clone(check.data);
      const hashDet = await computeExportHashDetailed(snapshotData, importOpts);
      const version = snapshotData.versaoCatalogo || snapshotData.geradoEm || 'não informada';
      const importedAt = new Date(nowFn()).toISOString();
      const selections = sanitizeSelections(snapshotData, state.selections);
      const volumeConfirmations = sanitizeConfirmations(snapshotData, state.volumeConfirmations);
      const snapshot = {
        recordVersion: RECORD_VERSION,
        catalog: snapshotData,
        hash: hashDet.value,
        hashAlgorithm: hashDet.algorithm,
        isCryptographicHash: hashDet.isCryptographic,
        version,
        importedAt,
        selections,
        volumeConfirmations,
        storageMode: idbBackend ? 'indexeddb' : 'localstorage-fallback'
      };
      const saved = await persistRecord(snapshot);
      if (!saved.ok) {
        state.uiPhase = 'idle';
        state.persistenceError = saved.error;
        state.lastError = saved.error;
        state.lastErrorCode = 'falha_conexao';
        return fail(saved.error, { errorCode: 'falha_conexao' });
      }
      const combinedWarning = [gateWarning(snapshotData), hashDet.warning, saved.warning].filter(Boolean).join(' ') || null;
      state = {
        catalog: snapshotData,
        hash: hashDet.value,
        hashAlgorithm: hashDet.algorithm,
        isCryptographicHash: hashDet.isCryptographic,
        hashWarning: hashDet.warning,
        version,
        importedAt,
        selections,
        volumeConfirmations,
        recordVersion: RECORD_VERSION,
        storageMode: saved.mode,
        lastError: combinedWarning,
        lastErrorCode: null,
        detectedType: null,
        persistenceError: null,
        cacheMeta: null,
        uiPhase: 'just_imported',
        updateAvailable: false,
        linkedFile: state.linkedFile
      };
      return { ok: true, status: getStatus(), warning: combinedWarning };
    }

    async function importFromText(rawText, importOpts) {
      state.uiPhase = 'importing';
      let parsed;
      try {
        parsed = JSON.parse(String(rawText || ''));
      } catch (_) {
        state.uiPhase = 'idle';
        state.lastErrorCode = 'arquivo_invalido';
        state.detectedType = 'corrupted_json';
        state.lastError = 'O arquivo selecionado está corrompido ou não pôde ser lido como uma exportação válida da Biblioteca MRD.';
        return fail(state.lastError, { errorCode: 'arquivo_invalido', detectedType: 'corrupted_json' });
      }
      return importExport(parsed, importOpts);
    }

    function supportsFileSystemAccess() {
      if (typeof opts.pickerFn === 'function') return true;
      return typeof window !== 'undefined' && typeof window.showOpenFilePicker === 'function';
    }

    async function connectWithPicker(importOpts) {
      const picker = typeof opts.pickerFn === 'function'
        ? opts.pickerFn
        : (typeof window !== 'undefined' && typeof window.showOpenFilePicker === 'function' ? window.showOpenFilePicker.bind(window) : null);
      if (!picker) {
        return fail('A conexão direta ao arquivo não está disponível neste navegador. Use a seleção manual de arquivo.', { errorCode: 'picker_indisponivel' });
      }
      let handle;
      try {
        const picked = await picker({
          multiple: false,
          types: [{ description: 'Exportação da Biblioteca MRD (.json)', accept: { 'application/json': ['.json'] } }]
        });
        handle = Array.isArray(picked) ? picked[0] : picked;
      } catch (e) {
        if (e && e.name === 'AbortError') return { ok: false, cancelled: true };
        state.lastErrorCode = 'falha_conexao';
        state.lastError = 'Não foi possível acessar o arquivo selecionado: ' + (e && e.message ? e.message : String(e));
        return fail(state.lastError, { errorCode: 'falha_conexao' });
      }
      if (!handle || typeof handle.getFile !== 'function') {
        state.lastErrorCode = 'falha_conexao';
        state.lastError = 'Nenhum arquivo válido foi selecionado.';
        return fail(state.lastError, { errorCode: 'falha_conexao' });
      }
      try {
        state.uiPhase = 'importing';
        const file = await handle.getFile();
        if (file.size > 5 * 1024 * 1024) {
          state.uiPhase = 'idle';
          state.lastErrorCode = 'arquivo_invalido';
          state.lastError = 'O arquivo excede o limite de 5 MB permitido para metadados da MRD.';
          return fail(state.lastError, { errorCode: 'arquivo_invalido' });
        }
        const text = await file.text();
        const res = await importFromText(text, importOpts);
        if (!res.ok) return res;
        const linkedMeta = {
          fileName: file.name || handle.name || 'mathlab-biblioteca-export.json',
          lastModified: file.lastModified || 0,
          linkedAt: new Date(nowFn()).toISOString(),
          permissionState: 'granted',
          hasHandle: true
        };
        state.linkedFile = linkedMeta;
        memoryHandleRecord = Object.assign({ handle }, linkedMeta);
        if (handleBackend) {
          try {
            await handleBackend.set(memoryHandleRecord);
          } catch (_) { /* ignora caso o ambiente não serialize FileSystemFileHandle */ }
        }
        return Object.assign({}, res, { linkedFile: clone(linkedMeta) });
      } catch (e) {
        state.uiPhase = 'idle';
        state.lastErrorCode = 'falha_conexao';
        state.lastError = 'Erro ao ler o arquivo conectado: ' + (e && e.message ? e.message : String(e));
        return fail(state.lastError, { errorCode: 'falha_conexao' });
      }
    }

    async function reopenFromSavedHandle(runOpts) {
      const rOpts = runOpts || {};
      if (!handleBackend && !memoryHandleRecord) {
        return fail('Vínculo persistente de arquivo indisponível neste ambiente.', { errorCode: 'handle_indisponivel' });
      }
      let saved = memoryHandleRecord;
      if (!saved && handleBackend) {
        try {
          saved = await handleBackend.get();
        } catch (e) {
          state.lastErrorCode = 'falha_conexao';
          state.lastError = 'Não foi possível consultar o vínculo salvo da biblioteca: ' + (e && e.message ? e.message : String(e));
          return fail(state.lastError, { errorCode: 'falha_conexao' });
        }
      }
      if (!saved || !saved.handle) {
        return fail('Nenhum arquivo MRD conectado anteriormente.', { errorCode: 'handle_indisponivel' });
      }
      let perm = 'prompt';
      if (typeof saved.handle.queryPermission === 'function') {
        perm = await saved.handle.queryPermission({ mode: 'read' });
      }
      if (perm !== 'granted' && rOpts.requestPermission !== false && typeof saved.handle.requestPermission === 'function') {
        perm = await saved.handle.requestPermission({ mode: 'read' });
      }
      state.linkedFile = {
        fileName: saved.fileName || saved.handle.name || 'mathlab-biblioteca-export.json',
        lastModified: saved.lastModified || 0,
        linkedAt: saved.linkedAt || null,
        permissionState: perm,
        hasHandle: true
      };
      if (perm !== 'granted') {
        state.lastErrorCode = 'falha_conexao';
        state.lastError = 'A permissão de leitura do arquivo da MRD foi revogada pelo navegador. Clique em Conectar arquivo MRD ou use a seleção manual.';
        return fail(state.lastError, { errorCode: 'permissao_revogada', permissionState: perm });
      }
      try {
        const file = await saved.handle.getFile();
        const changedByTime = Boolean(file.lastModified && saved.lastModified && file.lastModified !== saved.lastModified);
        if (rOpts.checkOnly) {
          if (changedByTime) state.updateAvailable = true;
          return { ok: true, permissionState: perm, updateAvailable: state.updateAvailable, fileName: file.name };
        }
        const text = await file.text();
        const res = await importFromText(text, rOpts.importOpts);
        if (!res.ok) return res;
        const updatedMeta = {
          fileName: file.name || saved.fileName || 'mathlab-biblioteca-export.json',
          lastModified: file.lastModified || 0,
          linkedAt: new Date(nowFn()).toISOString(),
          permissionState: 'granted',
          hasHandle: true
        };
        state.linkedFile = updatedMeta;
        state.updateAvailable = false;
        try {
          await handleBackend.set(Object.assign({ handle: saved.handle }, updatedMeta));
        } catch (_) { /* ignora erro de persistência de handle */ }
        return Object.assign({}, res, { permissionState: perm, updated: true });
      } catch (e) {
        state.lastErrorCode = 'falha_conexao';
        state.lastError = 'Não foi possível ler o arquivo conectado (' + (e && e.message ? e.message : String(e)) + '). O cache offline anterior foi preservado.';
        return fail(state.lastError, { errorCode: 'falha_conexao' });
      }
    }

    function getCatalog() {
      return state.catalog ? clone(state.catalog) : null;
    }

    function getStatus() {
      const works = state.catalog && Array.isArray(state.catalog.obras) ? state.catalog.obras : [];
      const sectionsCount = works.reduce((acc, o) => acc + (Array.isArray(o.secoes) ? o.secoes.length : 0), 0);
      const dormantSectionsCount = works.reduce((acc, o) => acc + Object.values(o.componentesDormentes || {}).reduce((n, c) => n + (Array.isArray(c.secoes) ? c.secoes.length : 0), 0), 0);
      return {
        disponivel: Boolean(state.catalog),
        version: state.version,
        geradoEm: state.catalog ? (state.catalog.geradoEm || null) : null,
        versaoCatalogo: state.catalog ? (state.catalog.versaoCatalogo || null) : null,
        hash: state.hash,
        hashAlgorithm: state.hashAlgorithm || parseHashInfo(state.hash).algorithm,
        isCryptographicHash: Boolean(state.isCryptographicHash),
        hashWarning: state.hashWarning,
        importedAt: state.importedAt,
        worksCount: works.length,
        sectionsCount,
        dormantSectionsCount,
        gate: state.catalog && state.catalog.gate ? clone(state.catalog.gate) : null,
        gateWarning: gateWarning(state.catalog),
        selectionsCount: state.selections.length,
        volumeConfirmationsCount: Object.keys(state.volumeConfirmations || {}).length,
        recordVersion: state.recordVersion,
        storageMode: state.storageMode,
        lastError: state.lastError,
        persistenceError: state.persistenceError
      };
    }

    async function verifyIntegrity(verifyOpts) {
      if (!state.catalog) return { ok: false, error: 'Nenhuma biblioteca MRD importada.' };
      const check = validateExport(state.catalog);
      if (!check.ok) return { ok: false, error: check.error };
      if (!state.hash) {
        return {
          ok: false,
          expectedHash: null,
          computedHash: null,
          expectedAlgorithm: 'Ausente',
          computedAlgorithm: null,
          isCryptographic: false,
          error: 'Hash esperado ausente no registro armazenado.'
        };
      }
      const expectedInfo = parseHashInfo(state.hash);
      const computed = await computeExportHashDetailed(state.catalog, verifyOpts);
      if (state.hashAlgorithm && state.hashAlgorithm !== computed.algorithm) {
        return {
          ok: false,
          expectedHash: state.hash,
          computedHash: computed.value,
          expectedAlgorithm: state.hashAlgorithm,
          computedAlgorithm: computed.algorithm,
          isCryptographic: computed.isCryptographic,
          error: 'Algoritmo de integridade divergente: esperado ' + state.hashAlgorithm + ', calculado ' + computed.algorithm + '.'
        };
      }
      if (expectedInfo.algorithm !== 'Desconhecido' && expectedInfo.algorithm !== computed.algorithm) {
        return {
          ok: false,
          expectedHash: state.hash,
          computedHash: computed.value,
          expectedAlgorithm: expectedInfo.algorithm,
          computedAlgorithm: computed.algorithm,
          isCryptographic: computed.isCryptographic,
          error: 'Algoritmo do hash armazenado diverge do algoritmo calculado.'
        };
      }
      const match = computed.value === state.hash;
      return {
        ok: match,
        expectedHash: state.hash,
        computedHash: computed.value,
        expectedAlgorithm: expectedInfo.algorithm,
        computedAlgorithm: computed.algorithm,
        isCryptographic: computed.isCryptographic,
        warning: computed.warning,
        error: match ? null : 'Divergência de hash detectada nos dados locais da MRD.'
      };
    }

    function extrairAnosEscolares(valor, etapaContexto) {
      const txt = String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/º|°|ª/g, 'o');
      const contexto = String(etapaContexto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const anos = new Set();
      let isRange = false;
      if (!txt.trim()) return { anos, isRange };
      const contextoEF = /ensino fundamental|\bef\b/.test(txt);
      const contextoEM = /\b(em|ensino medio|medio|serie|series)\b/.test(txt) ||
        /ensino medio|\bmedio\b/.test(contexto);
      const forceEm = !contextoEF && contextoEM;
      const mapAno = (n, usarContextoEM) => {
        const num = Number(n);
        if (!Number.isFinite(num)) return null;
        if (num >= 10 && num <= 12) return String(num);
        if (usarContextoEM && num >= 1 && num <= 3) return String(num + 9);
        if (num >= 1 && num <= 9) return String(num);
        return null;
      };
      const reRange = /\b(1[0-2]|[1-9])\s*(?:o)?\s*(?:ao|a|-|–)\s*(1[0-2]|[1-9])\s*(?:o)?(?:\s*(?:ano|serie|series))?(?:\s*(?:do\s*)?(?:em|ensino medio))?\b/g;
      let m;
      while ((m = reRange.exec(txt)) !== null) {
        const segEm = forceEm || /\b(em|ensino medio|serie|series)\b/.test(m[0]);
        const ini = Number(mapAno(m[1], segEm));
        const fim = Number(mapAno(m[2], segEm));
        if (Number.isFinite(ini) && Number.isFinite(fim)) {
          isRange = true;
          const lo = Math.min(ini, fim);
          const hi = Math.max(ini, fim);
          for (let n = lo; n <= hi; n++) anos.add(String(n));
        }
      }
      const reNum = /\b(1[0-2]|[1-9])\s*(?:o)?(?:\s*(?:ano|serie|series))?(?:\s*(?:do\s*)?(?:em|ensino medio))?\b/g;
      while ((m = reNum.exec(txt)) !== null) {
        const segEm = forceEm || /\b(em|ensino medio|serie|series)\b/.test(m[0]);
        const mapped = mapAno(m[1], segEm);
        if (mapped) anos.add(mapped);
      }
      return { anos, isRange };
    }

    function classificarElegibilidadeCruzamento(obra, anoAlvo) {
      const secoes = Array.isArray(obra && obra.secoes) ? obra.secoes : [];
      const alvo = String(anoAlvo || '').trim();
      const alvoInfo = extrairAnosEscolares(alvo);
      const obraAnos = extrairAnosEscolares(obra && obra.anoEscolar, obra && obra.etapa);
      const secInfos = secoes.map((s) => extrairAnosEscolares(s && s.anoEscolar, (s && s.etapa) || (obra && (obra.etapa || obra.anoEscolar))));
      const secAnosDistintos = new Set();
      let hasRange = obraAnos.isRange;
      for (const info of secInfos) {
        if (info.isRange) hasRange = true;
        info.anos.forEach((a) => secAnosDistintos.add(a));
      }
      const todosAnos = new Set([...obraAnos.anos, ...secAnosDistintos]);
      const contradicaoObraSecao = obraAnos.anos.size === 1 && secAnosDistintos.size > 0 &&
        !Array.from(secAnosDistintos).some((a) => obraAnos.anos.has(a));
      const matchAlvo = alvoInfo.anos.size > 0 && Array.from(alvoInfo.anos).some((a) => todosAnos.has(a));
      const multiano = hasRange || todosAnos.size > 1;
      const tipo = normText(obra && obra.tipoMaterial);
      const titulo = normText(obra && obra.titulo);
      const apoio = /resolucao|gabarito|caderno de respostas|formacao|documento curricular/.test(tipo + ' ' + titulo);
      let categoria = 'revisao_manual';
      let motivo = 'Metadados de etapa/ano não permitem determinar elegibilidade automaticamente.';
      if (!secoes.length) {
        categoria = 'apoio_sem_secoes';
        motivo = 'Material sem seções estruturadas; permanece disponível como apoio, fora do cruzamento principal.';
      } else if (apoio) {
        categoria = 'apoio_complementar';
        motivo = 'Tipo de material identificado como apoio complementar; não integra o cruzamento principal.';
      } else if (todosAnos.size === 0 || contradicaoObraSecao) {
        categoria = 'revisao_manual';
        motivo = contradicaoObraSecao
          ? 'Metadados contraditórios entre o ano da obra e os anos declarados nas seções; requer revisão manual.'
          : 'Metadados de ano escolar ausentes ou incompletos; requer revisão manual.';
      } else if (matchAlvo && multiano) {
        categoria = 'estruturado_multiano';
        motivo = 'Material estruturado abrange múltiplos anos escolares; elegibilidade exige recorte explícito das seções.';
      } else if (matchAlvo && !multiano) {
        categoria = 'estruturado_ano_especifico';
        motivo = 'Material estruturado com metadados exclusivos correspondentes ao ano solicitado.';
      }
      return {
        categoria,
        elegivelAutomaticamente: categoria === 'estruturado_ano_especifico',
        requerRevisaoDocente: categoria === 'estruturado_multiano' || categoria === 'revisao_manual',
        anosDetectados: Array.from(todosAnos).sort((a, b) => Number(a) - Number(b)),
        motivo,
        totalSecoes: secoes.length,
        anoAlvo: alvo || null
      };
    }

    function listWorks(filter) {
      if (!state.catalog) return [];
      const f = filter || {};
      const q = normText(f.busca || '');
      const targetVolNum = f.volume ? parseVolumeLabel(f.volume) : null;
      const alvoFiltro = f.anoEscolar ? extrairAnosEscolares(f.anoEscolar) : null;
      return state.catalog.obras.filter((o) => {
        const elegibilidade = classificarElegibilidadeCruzamento(o, f.anoEscolar);
        if (f.anoEscolar) {
          const anosExpandidos = elegibilidade.anosDetectados || [];
          const correspondeAno = alvoFiltro && alvoFiltro.anos.size > 0
            ? Array.from(alvoFiltro.anos).some((a) => anosExpandidos.includes(a))
            : normText([o.anoEscolar, ...(Array.isArray(o.secoes) ? o.secoes.map((s) => s.anoEscolar) : [])].filter(Boolean).join(' ')).includes(normText(f.anoEscolar));
          if (!correspondeAno) return false;
        }
        if (f.volume) {
          if (!isObra6Ano(o)) return false;
          const cls = classificarVolumeObra(o, state.volumeConfirmations);
          if (f.oficial && !volumeOficial(cls)) return false;
          if (targetVolNum) {
            if (cls.volumeNumero !== targetVolNum && !cls.volumesCandidatos.includes(targetVolNum)) return false;
          } else if (!cls.volume || cls.volume.toLowerCase() !== String(f.volume).toLowerCase()) return false;
        }
        if (f.perfil === 'cruzamento' && !elegibilidade.elegivelAutomaticamente) return false;
        if (f.perfil === 'apoio' && !['apoio_sem_secoes', 'apoio_complementar', 'estruturado_multiano', 'revisao_manual'].includes(elegibilidade.categoria)) return false;
        if (q) {
          const text = normText([o.titulo, o.subtitulo, o.editora, o.colecao, o.id, ...(o.secoes || []).map((s) => s.titulo)].filter(Boolean).join(' '));
          if (!text.includes(q)) return false;
        }
        return true;
      }).map((o) => {
        const out = clone(o);
        out._volumeClassificacao = classificarVolumeObra(o, state.volumeConfirmations);
        out._elegibilidadeCruzamento = classificarElegibilidadeCruzamento(o, f.anoEscolar);
        return out;
      });
    }
    async function persistCurrentState(nextSelections, nextConfirmations) {
      if (!state.catalog) return { ok: false, persisted: false, error: 'Nenhuma biblioteca MRD importada.' };
      const selsToSave = nextSelections !== undefined ? nextSelections : state.selections;
      const confsToSave = nextConfirmations !== undefined ? nextConfirmations : state.volumeConfirmations;
      const snapshot = {
        recordVersion: RECORD_VERSION,
        catalog: state.catalog,
        hash: state.hash,
        hashAlgorithm: state.hashAlgorithm,
        isCryptographicHash: state.isCryptographicHash,
        version: state.version,
        importedAt: state.importedAt,
        selections: selsToSave,
        volumeConfirmations: confsToSave,
        storageMode: state.storageMode
      };
      const saved = await persistRecord(snapshot);
      if (!saved.ok) {
        state.persistenceError = saved.error;
        state.lastError = saved.error;
        return { ok: false, persisted: false, error: saved.error };
      }
      state.selections = selsToSave;
      state.volumeConfirmations = confsToSave;
      state.storageMode = saved.mode;
      state.persistenceError = null;
      if (saved.warning) state.lastError = saved.warning;
      else if (state.lastError && state.lastError.indexOf('IndexedDB') !== -1) state.lastError = null;
      return { ok: true, persisted: true, mode: saved.mode, warning: saved.warning || null };
    }

    async function confirmarVolumeObra(workId, volumeLabelOrNull) {
      if (!state.catalog) return fail('Nenhuma biblioteca MRD importada.');
      const obra = state.catalog.obras.find((x) => x.id === workId);
      if (!obra) return fail('Obra não encontrada na biblioteca importada.');
      const nextConfs = clone(state.volumeConfirmations || {});
      if (!volumeLabelOrNull) {
        delete nextConfs[workId];
      } else if (/obra anual/i.test(String(volumeLabelOrNull))) {
        nextConfs[workId] = 'Obra anual sem volume';
      } else {
        const num = parseVolumeLabel(volumeLabelOrNull);
        if (!num) return fail('Informe um volume válido (Volume 1 a Volume 4) ou declare Obra anual sem volume.');
        nextConfs[workId] = 'Volume ' + num;
      }
      const pRes = await persistCurrentState(state.selections, nextConfs);
      if (!pRes.ok) return { ok: false, persisted: false, error: pRes.error, classificacao: classificarVolumeObra(obra, state.volumeConfirmations) };
      return { ok: true, persisted: true, classificacao: classificarVolumeObra(obra, state.volumeConfirmations), confirmations: clone(state.volumeConfirmations) };
    }

    function getVolumeConfirmations() {
      return clone(state.volumeConfirmations || {});
    }

    async function selectReference(workId, sectionTitle) {
      if (!state.catalog) return fail('Nenhuma biblioteca MRD importada.');
      const found = findReference(state.catalog, workId, sectionTitle || null);
      if (!found) return fail('Obra não encontrada na biblioteca importada.');
      if (sectionTitle && !found.sec) return fail('Seção não encontrada na obra selecionada.');
      const key = selectionKey(workId, sectionTitle || '');
      if (state.selections.some((s) => selectionKey(s.workId, s.sectionTitle || '') === key)) {
        return { ok: true, persisted: true, selections: getSelections() };
      }
      const nextSels = [...state.selections, { workId, sectionTitle: sectionTitle || null, selectedAt: new Date().toISOString() }];
      const pRes = await persistCurrentState(nextSels, state.volumeConfirmations);
      if (!pRes.ok) return { ok: false, persisted: false, error: pRes.error, selections: getSelections() };
      return { ok: true, persisted: true, selections: getSelections() };
    }

    /* Seleciona as seções de um dos quatro volumes do 6º ano. Por padrão usa só as obras cujo volume é
       declarado nos metadados ou confirmado pelo professor. Sem nenhuma, cai para a detecção por conteúdo
       (modo "inferido") e avisa. Preserva filtros opcionais (anoEscolar, perfil) de elegibilidade P1.2. */
    async function selectVolume(volumeFilter, selOpts) {
      const so = selOpts || {};
      let works = so.inferido ? [] : listWorks(Object.assign({}, so, { volume: volumeFilter, oficial: true }));
      let modo = 'oficial';
      if (!works.length) { works = listWorks(Object.assign({}, so, { volume: volumeFilter })); modo = 'inferido'; }
      if (!works.length) return fail('Nenhuma obra correspondente ao volume informado.');
      const nextSels = clone(state.selections);
      const seen = new Set(nextSels.map((s) => selectionKey(s.workId, s.sectionTitle || '')));
      for (const w of works) {
        if (Array.isArray(w.secoes) && w.secoes.length) {
          for (const sec of w.secoes) {
            const key = selectionKey(w.id, sec.titulo);
            if (!seen.has(key)) {
              seen.add(key);
              nextSels.push({ workId: w.id, sectionTitle: sec.titulo, selectedAt: new Date().toISOString() });
            }
          }
        } else {
          const key = selectionKey(w.id, '');
          if (!seen.has(key)) {
            seen.add(key);
            nextSels.push({ workId: w.id, sectionTitle: null, selectedAt: new Date().toISOString() });
          }
        }
      }
      const pRes = await persistCurrentState(nextSels, state.volumeConfirmations);
      if (!pRes.ok) return { ok: false, persisted: false, error: pRes.error, selections: getSelections() };
      return { ok: true, persisted: true, modo, obras: works.map((w) => w.id), selections: getSelections() };
    }

    async function removeSelection(workId, sectionTitle) {
      const key = selectionKey(workId, sectionTitle || '');
      const nextSels = state.selections.filter((s) => selectionKey(s.workId, s.sectionTitle || '') !== key);
      const pRes = await persistCurrentState(nextSels, state.volumeConfirmations);
      if (!pRes.ok) return { ok: false, persisted: false, error: pRes.error, selections: getSelections() };
      return { ok: true, persisted: true, selections: getSelections() };
    }

    async function clearSelections() {
      const pRes = await persistCurrentState([], state.volumeConfirmations);
      if (!pRes.ok) return { ok: false, persisted: false, error: pRes.error, selections: getSelections() };
      return { ok: true, persisted: true, selections: [] };
    }

    function getSelections() {
      return clone(state.selections);
    }

    /* Referências (todas as seções) dos volumes oficiais do 6º ano, independentemente da seleção do professor. */
    function getVolumeReferences() {
      if (!state.catalog) return [];
      const refs = [];
      for (const n of [1, 2, 3, 4]) {
        for (const w of listWorks({ volume: 'Volume ' + n, oficial: true })) {
          for (const sec of (w.secoes || [])) refs.push(toPublicReference(w, sec, state.volumeConfirmations));
        }
      }
      return refs;
    }

    function getSelectedReferences() {
      if (!state.catalog) return [];
      const refs = [];
      for (const s of state.selections) {
        const found = findReference(state.catalog, s.workId, s.sectionTitle || null);
        if (!found) continue;
        refs.push(toPublicReference(found.obra, found.sec, state.volumeConfirmations));
      }
      return refs;
    }

    /* Todas as seções de uma obra como referências públicas. É assim que
       selecionar a obra inteira deixa o Fiscal procurar a seção certa
       dentro dela, em vez de enxergar só "Obra completa". */
    function getWorkReferences(workId) {
      if (!state.catalog) return [];
      const obra = state.catalog.obras.find((x) => x.id === workId);
      if (!obra) return [];
      const secoes = Array.isArray(obra.secoes) && obra.secoes.length ? obra.secoes : [null];
      return secoes.map((sec) => toPublicReference(obra, sec, state.volumeConfirmations));
    }

    /* Livro do estudante da SEDUC do ano e do bimestre, procurado só no
       acervo já importado no aparelho, para qualquer ano: identidade SEDUC
       declarada nos metadados, ano escolar declarado e volume oficial igual
       ao bimestre (regra do professor: Volume N = N-ésimo bimestre).
       Candidato só inferido por conteúdo ou sem volume declarado não entra
       em silêncio: volta como nao_confirmado para o professor confirmar em
       Gerenciar biblioteca. Zero ou mais de um forte também é declarado. */
    function buscarLivroSeduc(ano, bimestre) {
      const anoNum = Number(ano);
      const bimNum = Number(bimestre);
      const buscado = { ano: anoNum, bimestre: bimNum, volume: 'Volume ' + bimNum };
      if (!state.catalog || !Number.isFinite(anoNum) || !Number.isFinite(bimNum)) {
        return { status: 'nao_encontrado', buscado, candidatos: [], candidatosNaoConfirmados: [], referencias: [] };
      }
      const fortes = [];
      const naoConfirmados = [];
      for (const obra of state.catalog.obras) {
        const identidade = identidadeSeducObra(obra);
        if (!identidade) continue;
        let anos = extrairAnosEscolares(
          [obra.anoEscolar, ...(Array.isArray(obra.secoes) ? obra.secoes.map((sec) => sec.anoEscolar) : [])]
            .filter(Boolean).join(' ')
        ).anos;
        let anoOrigem = 'ano escolar declarado';
        if (!anos.size) {
          const hayTitulo = normText([obra.titulo, obra.subtitulo, obra.colecao].filter(Boolean).join(' '));
          const mAno = /\b(1[0-2]|[1-9])\s*[ºo°]?\s*ano\b/.exec(hayTitulo);
          if (mAno) { anos = new Set([mAno[1]]); anoOrigem = 'ano declarado no título'; }
        }
        if (!anos.has(String(anoNum))) continue;
        const cls = classificarVolumeObra(obra, state.volumeConfirmations);
        const bimMeta = bimestreDeclaradoNosMetadados(obra);
        const volumeOrigem = cls.estado === 'confirmado_professor'
          ? 'volume confirmado pelo professor'
          : (bimMeta && cls.volumeNumero === bimMeta
            ? 'Volume ' + bimMeta + ' derivado do ' + bimMeta + 'º bimestre declarado nos metadados'
            : 'volume declarado nos metadados');
        const candidato = {
          workId: obra.id,
          title: obra.titulo,
          volume: cls.volume,
          secoes: (obra.secoes || []).length,
          procedencia: 'identidade SEDUC declarada em ' + identidade.origem + '; ' +
            anoOrigem + ' (' + anoNum + 'º ano); ' + volumeOrigem +
            ' (regra: volume N = bimestre N)'
        };
        if (volumeOficial(cls) && cls.volumeNumero === bimNum) {
          fortes.push(candidato);
        } else if (identidade.livroEstudante &&
          (cls.volumeNumero === bimNum || (cls.volumesCandidatos || []).includes(bimNum) || !cls.volumeNumero)) {
          naoConfirmados.push(Object.assign({}, candidato, {
            volume: cls.volume || ('Volume ' + bimNum + ' (não confirmado)'),
            motivoNaoConfirmado: cls.volumeNumero === bimNum
              ? 'o volume só foi inferido pelo conteúdo das seções'
              : 'o volume não está declarado nos metadados'
          }));
        }
      }
      if (fortes.length > 1) {
        return { status: 'ambiguo', buscado, candidatos: fortes, candidatosNaoConfirmados: naoConfirmados, referencias: [] };
      }
      if (fortes.length === 1) {
        return {
          status: 'encontrado', buscado, candidatos: fortes,
          candidatosNaoConfirmados: naoConfirmados,
          referencias: getWorkReferences(fortes[0].workId)
        };
      }
      if (naoConfirmados.length) {
        return { status: 'nao_confirmado', buscado, candidatos: naoConfirmados, candidatosNaoConfirmados: naoConfirmados, referencias: [] };
      }
      return { status: 'nao_encontrado', buscado, candidatos: [], candidatosNaoConfirmados: [], referencias: [] };
    }

    async function clearLibrary() {
      let err = null;
      memoryHandleRecord = null;
      if (idbBackend) {
        try { await idbBackend.clear(); } catch (e) { err = e && e.message ? e.message : 'Erro ao limpar IndexedDB.'; }
      }
      if (handleBackend) {
        try { await handleBackend.clear(); } catch (_) { /* não bloqueia limpeza principal */ }
      }
      try { lsBackend.clearSync(); } catch (e) { err = err || (e && e.message ? e.message : 'Erro ao limpar localStorage.'); }
      state = {
        catalog: null,
        hash: null,
        hashAlgorithm: null,
        isCryptographicHash: false,
        hashWarning: null,
        version: null,
        importedAt: null,
        selections: [],
        volumeConfirmations: {},
        recordVersion: RECORD_VERSION,
        storageMode: idbBackend ? 'indexeddb' : 'localstorage-fallback',
        lastError: err,
        lastErrorCode: err ? 'falha_conexao' : null,
        detectedType: null,
        persistenceError: err,
        cacheMeta: null,
        uiPhase: 'idle',
        updateAvailable: false,
        linkedFile: null
      };
      return { ok: !err, error: err };
    }

    function isCatalogStale(checkOpts) {
      if (!state.catalog) return false;
      const limitDays = (checkOpts && Number(checkOpts.staleDays) > 0) ? Number(checkOpts.staleDays) : staleDays;
      const refStr = state.catalog.geradoEm || state.importedAt;
      if (!refStr) return false;
      const refTime = Date.parse(refStr);
      if (!Number.isFinite(refTime)) return false;
      return (nowFn() - refTime) > (limitDays * 86400000);
    }

    function acknowledgeImported() {
      if (state.uiPhase === 'just_imported') state.uiPhase = 'idle';
    }

    function getUiState(uiOpts) {
      const st = getStatus();
      const supportsPicker = supportsFileSystemAccess();
      const stale = isCatalogStale(uiOpts);
      if (state.uiPhase === 'importing') {
        return {
          state: MRD_UI_STATES.importacao_em_andamento,
          title: 'Importação em andamento',
          message: 'Validando a biblioteca MRD e salvando os metadados no navegador.',
          actionLabel: null,
          canUseOffline: st.disponivel,
          supportsPicker,
          linkedFile: state.linkedFile ? clone(state.linkedFile) : null
        };
      }
      if (state.lastErrorCode === 'versao_incompativel') {
        return {
          state: MRD_UI_STATES.versao_incompativel,
          title: 'Versão incompatível',
          message: state.lastError || 'Esta exportação foi gerada em uma versão não suportada da MRD.',
          actionLabel: supportsPicker ? 'Conectar arquivo atualizado' : 'Selecionar arquivo atualizado',
          canUseOffline: st.disponivel,
          supportsPicker,
          linkedFile: state.linkedFile ? clone(state.linkedFile) : null
        };
      }
      if (state.lastErrorCode === 'arquivo_invalido') {
        return {
          state: MRD_UI_STATES.arquivo_invalido,
          title: 'Arquivo inválido para a Biblioteca MRD',
          message: state.lastError || 'O arquivo escolhido não corresponde à exportação da Biblioteca MRD.',
          detectedType: state.detectedType,
          actionLabel: supportsPicker ? 'Escolher arquivo da MRD' : 'Selecionar arquivo da MRD',
          canUseOffline: st.disponivel,
          supportsPicker,
          linkedFile: state.linkedFile ? clone(state.linkedFile) : null
        };
      }
      if (state.persistenceError || state.lastErrorCode === 'falha_conexao') {
        return {
          state: MRD_UI_STATES.falha_conexao,
          title: 'Falha de conexão ou armazenamento',
          message: state.persistenceError || state.lastError || 'Não foi possível acessar ou gravar o arquivo da biblioteca neste navegador.',
          actionLabel: supportsPicker ? 'Reconectar arquivo MRD' : 'Selecionar arquivo MRD',
          canUseOffline: st.disponivel,
          supportsPicker,
          linkedFile: state.linkedFile ? clone(state.linkedFile) : null
        };
      }
      if (st.disponivel && state.updateAvailable) {
        return {
          state: MRD_UI_STATES.atualizacao_disponivel,
          title: 'Atualização disponível',
          message: 'O arquivo conectado na sua pasta MRD foi alterado desde a última importação. Você pode atualizar agora.',
          actionLabel: 'Atualizar biblioteca agora',
          canUseOffline: true,
          supportsPicker,
          linkedFile: state.linkedFile ? clone(state.linkedFile) : null
        };
      }
      if (st.disponivel && state.uiPhase === 'just_imported') {
        return {
          state: MRD_UI_STATES.importacao_concluida,
          title: 'Importação concluída',
          message: 'Biblioteca MRD pronta: ' + st.worksCount + ' obra(s) e ' + st.sectionsCount + ' seção(ões) ativas disponíveis offline.' + (st.dormantSectionsCount ? ' ' + st.dormantSectionsCount + ' seção(ões) dormentes guardadas separadas.' : '') + (st.gateWarning ? ' ' + st.gateWarning : ''),
          actionLabel: null,
          canUseOffline: true,
          supportsPicker,
          linkedFile: state.linkedFile ? clone(state.linkedFile) : null
        };
      }
      if (st.disponivel && stale) {
        return {
          state: MRD_UI_STATES.desatualizada,
          title: 'Biblioteca desatualizada',
          message: 'A exportação em cache foi gerada há mais de ' + staleDays + ' dias. Recomenda-se atualizar com uma nova exportação da MRD.',
          actionLabel: state.linkedFile && state.linkedFile.hasHandle ? 'Atualizar do arquivo conectado' : (supportsPicker ? 'Atualizar arquivo MRD' : 'Selecionar arquivo atualizado'),
          canUseOffline: true,
          supportsPicker,
          linkedFile: state.linkedFile ? clone(state.linkedFile) : null
        };
      }
      if (st.disponivel) {
        return {
          state: MRD_UI_STATES.disponivel,
          title: 'Biblioteca disponível',
          message: 'Biblioteca MRD pronta para uso offline em todos os módulos (' + st.worksCount + ' obra(s) e ' + st.sectionsCount + ' seção(ões) ativas).' + (st.dormantSectionsCount ? ' ' + st.dormantSectionsCount + ' seção(ões) dormentes guardadas separadas.' : '') + (st.gateWarning ? ' ' + st.gateWarning : ''),
          actionLabel: state.linkedFile && state.linkedFile.hasHandle ? 'Verificar atualização' : null,
          canUseOffline: true,
          supportsPicker,
          linkedFile: state.linkedFile ? clone(state.linkedFile) : null
        };
      }
      return {
        state: MRD_UI_STATES.nao_configurada,
        title: 'Biblioteca não configurada',
        message: 'Conecte o arquivo da Biblioteca MRD uma única vez para liberar as referências em todo o MathLab.',
        actionLabel: supportsPicker ? 'Conectar Biblioteca MRD' : 'Selecionar arquivo da Biblioteca MRD',
        canUseOffline: false,
        supportsPicker,
        linkedFile: state.linkedFile ? clone(state.linkedFile) : null
      };
    }

    return Object.freeze({
      hydrate,
      importExport,
      importFromText,
      supportsFileSystemAccess,
      connectWithPicker,
      reopenFromSavedHandle,
      isCatalogStale,
      acknowledgeImported,
      getUiState,
      getCatalog,
      getStatus,
      verifyIntegrity,
      listWorks,
      confirmarVolumeObra,
      getVolumeConfirmations,
      selectReference,
      selectVolume,
      removeSelection,
      clearSelections,
      getSelections,
      getVolumeReferences,
      getSelectedReferences,
      getWorkReferences,
      buscarLivroSeduc,
      clearLibrary
    });
  }

  const globalService = createMrdService();

  return Object.freeze({
    SCHEMA,
    STORAGE_KEY,
    CACHE_META_SCHEMA,
    RECORD_VERSION,
    ESTADOS_VOLUME,
    MRD_UI_STATES,
    DEFAULT_STALE_DAYS,
    canonicalStringify,
    diagnoseImportData,
    validateExport,
    gateWarning,
    findReference,
    parseHashInfo,
    computeExportHash,
    computeExportHashDetailed,
    classificarVolumeObra,
    detectarVolumes6Ano,
    toPublicReference,
    createMrdService,
    service: globalService
  });
});
