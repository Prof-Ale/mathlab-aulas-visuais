/* MathLab Aulas Visuais — CurriculumEngine (evolucao 2.2, aditivo).
   Base curricular estruturada, validacao, cobertura e rastreabilidade.
   Sem dependencias. Funciona no navegador e no Node (testes).
   Achados no formato de js/auditar-v2.js: {nivel, regra, onde, msg}. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabCurriculum = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Códigos reais: EF06MA01, EF04MA01A (com letra final) e EM13MAT103 (Ensino Médio, 3 letras e 3 dígitos). */
  const RE_BNCC = /^(EF[0-9]{2}[A-Z]{2}[0-9]{2}[A-Z]?|EM13[A-Z]{3}[0-9]{3})$/;

  function achados() {
    const list = [];
    return {
      list,
      bloq: (regra, onde, msg) => list.push({ nivel: 'bloqueante', regra, onde, msg }),
      aviso: (regra, onde, msg) => list.push({ nivel: 'aviso', regra, onde, msg }),
      pend: (regra, onde, msg) => list.push({ nivel: 'pendencia', regra, onde, msg }),
    };
  }

  function validateCurriculum(curr) {
    const a = achados();
    if (!curr || typeof curr !== 'object') { a.bloq('CUR00', 'curriculo', 'base curricular ausente.'); return a.list; }
    const objetivos = Array.isArray(curr.objetivos) ? curr.objetivos : [];
    const habilidades = Array.isArray(curr.habilidadesBncc) ? curr.habilidadesBncc : [];
    const porId = new Map(); const porBncc = new Map(); const porDimensao = new Set();
    habilidades.forEach((h) => {
      if (!RE_BNCC.test(String(h.codigo || ''))) a.bloq('CUR01', 'habilidadesBncc.' + h.codigo, 'codigo BNCC fora do padrao (EF06MA01, EF04MA01A ou EM13MAT103).');
      if (porBncc.has(h.codigo)) a.bloq('CUR02', 'habilidadesBncc.' + h.codigo, 'codigo BNCC duplicado.');
      porBncc.set(h.codigo, h);
      if (!h.verificado) a.pend('CUR03', 'habilidadesBncc.' + h.codigo, 'habilidade BNCC ainda nao conferida contra o documento oficial.');
    });
    objetivos.forEach((o) => {
      if (porId.has(o.id)) a.bloq('CUR04', 'objetivos.' + o.id, 'id de objetivo duplicado.');
      porId.set(o.id, o);
      if (!String(o.codigoOficial || '').trim() && o.codigoOficialStatus !== 'nao_publicado_na_fonte_consultada') a.pend('CUR05', 'objetivos.' + o.id, 'objetivo sem codigo oficial nem registro de ausencia na fonte.');
      if (o.paginaOrigem == null) a.pend('CUR06', 'objetivos.' + o.id, 'objetivo sem pagina de origem.');
      if (!o.verificado) a.pend('CUR07', 'objetivos.' + o.id, 'objetivo ainda nao conferido contra o documento oficial.');
      (o.bnccCodigos || []).forEach((c) => { if (!porBncc.has(c)) a.bloq('CUR08', 'objetivos.' + o.id, 'cita habilidade BNCC inexistente "' + c + '".'); });
      (o.preRequisitos || []).forEach((p) => { if (p === o.id) a.bloq('CUR09', 'objetivos.' + o.id, 'objetivo e pre-requisito de si mesmo.'); });
      if (Array.isArray(o.dimensoes)) {
        if (!o.dimensoes.length) a.bloq('CUR12', 'objetivos.' + o.id, 'objetivo com decomposicao observavel nao pode ter zero dimensoes.');
        o.dimensoes.forEach((d) => {
          if (!String(d.id || '').trim() || !String(d.descricao || '').trim() || !String(d.evidenciaEsperada || '').trim()) a.bloq('CUR13', 'objetivos.' + o.id, 'dimensao exige id, descricao e evidenciaEsperada.');
          if (porDimensao.has(d.id)) a.bloq('CUR14', 'objetivos.' + o.id + '.dimensoes.' + d.id, 'id de dimensao duplicado.');
          porDimensao.add(d.id);
        });
      }
      if (Array.isArray(o.bimestres) && o.bimestres.length && o.bimestre && !o.bimestres.includes(o.bimestre)) a.bloq('CUR15', 'objetivos.' + o.id, 'bimestre principal precisa pertencer a bimestres.');
    });
    objetivos.forEach((o) => (o.preRequisitos || []).forEach((p) => { if (!porId.has(p)) a.bloq('CUR10', 'objetivos.' + o.id, 'pre-requisito inexistente "' + p + '".'); }));
    // ciclo de pre-requisitos (DFS)
    const estado = new Map();
    const visita = (id, pilha) => {
      if (estado.get(id) === 2) return;
      if (estado.get(id) === 1) { a.bloq('CUR11', 'objetivos.' + id, 'ciclo de pre-requisitos: ' + pilha.join(' -> ') + ' -> ' + id + '.'); return; }
      estado.set(id, 1);
      const o = porId.get(id);
      if (o) (o.preRequisitos || []).forEach((p) => visita(p, pilha.concat(id)));
      estado.set(id, 2);
    };
    objetivos.forEach((o) => visita(o.id, []));
    return a.list;
  }

  function indexObjectives(curr) {
    const porId = new Map(); const porBncc = new Map(); const porAnoBimestre = new Map(); const porDimensao = new Map();
    (curr.objetivos || []).forEach((o) => {
      porId.set(o.id, o);
      (o.bnccCodigos || []).forEach((c) => { if (!porBncc.has(c)) porBncc.set(c, []); porBncc.get(c).push(o.id); });
      const bimestres = Array.isArray(o.bimestres) && o.bimestres.length ? o.bimestres : [o.bimestre].filter(Boolean);
      bimestres.forEach((b) => { const k = o.ano + '/' + b; if (!porAnoBimestre.has(k)) porAnoBimestre.set(k, []); porAnoBimestre.get(k).push(o.id); });
      (o.dimensoes || []).forEach((d) => porDimensao.set(d.id, { objetivoId: o.id, dimensao: d }));
    });
    return { porId, porBncc, porAnoBimestre, porDimensao };
  }

  function chaptersOf(blueprint) {
    const caps = [];
    (blueprint.volumes || []).forEach((v) => (v.segmentos || []).forEach((s) => (s.unidades || []).forEach((u) => (u.capitulos || []).forEach((c) => caps.push(Object.assign({}, c, { volumeId: v.volumeId, unitId: u.unitId }))))));
    return caps;
  }

  /* Cobertura exige rastreio por dimensão quando o currículo declara dimensões.
     Bases legadas sem dimensões mantêm o critério v1 para compatibilidade. */
  function coverageReport(curr, blueprint, materiais) {
    const idx = indexObjectives(curr || { objetivos: [] });
    const caps = chaptersOf(blueprint || {});
    const porObjetivo = new Map();
    const porDimensao = new Map();
    idx.porId.forEach((o, id) => {
      const ds = (o.dimensoes || []).map((d) => {
        const r = { objetivoId: id, dimensaoId: d.id, descricao: d.descricao, capitulos: [], blocos: 0, atividades: 0, questoes: 0, evidencias: 0, estado: 'sem_destino' };
        porDimensao.set(d.id, r); return r;
      });
      porObjetivo.set(id, { objetivoId: id, capitulos: [], blocos: 0, atividades: 0, questoes: 0, evidencias: 0, dimensoes: ds, estado: 'sem_destino' });
    });
    caps.forEach((c) => (c.objetivoIds || []).forEach((id) => { const r = porObjetivo.get(id); if (r) r.capitulos.push(c.chapterId); }));
    (materiais || []).forEach((m) => {
      const idsMat = new Set([...(m.curriculum?.objetivoIds || []), ...((m.blocks || []).flatMap((b) => b.objetivoIds || []))]);
      (m.blocks || []).forEach((b) => {
        const ids = new Set([...(b.objetivoIds || []), ...(m.curriculum?.objetivoIds || [])]);
        ids.forEach((id) => {
          const r = porObjetivo.get(id); if (!r) return;
          if (b.type === 'atividade' || b.tipo === 'atividade') r.atividades += 1; else r.blocos += 1;
          if (b.mathlab && b.mathlab.evidenciaEsperada) r.evidencias += 1;
        });
        (b.dimensionIds || []).forEach((dimensionId) => {
          const d = porDimensao.get(dimensionId); if (!d) return;
          if (b.type === 'atividade' || b.tipo === 'atividade') d.atividades += 1; else d.blocos += 1;
          if (b.mathlab && b.mathlab.evidenciaEsperada) d.evidencias += 1;
        });
      });
      (m.questions || m.questoes || []).forEach((q) => {
        (q.objetivoIds || []).forEach((id) => { const r = porObjetivo.get(id); if (r) r.questoes += 1; });
        (q.dimensionIds || []).forEach((dimensionId) => { const d = porDimensao.get(dimensionId); if (d) d.questoes += 1; });
      });
      idsMat.forEach((id) => { const r = porObjetivo.get(id); if (r && r.estado === 'sem_destino' && !r.capitulos.length) r.estado = 'mencionado'; });
    });
    porObjetivo.forEach((r) => {
      r.dimensoes.forEach((d) => {
        if (d.blocos > 0 && d.atividades > 0 && (d.questoes > 0 || d.evidencias > 0)) d.estado = 'coberto';
        else if (d.blocos || d.atividades || d.questoes || d.evidencias) d.estado = 'parcial';
      });
      if (r.dimensoes.length) {
        const cobertos = r.dimensoes.filter((d) => d.estado === 'coberto').length;
        const parciais = r.dimensoes.filter((d) => d.estado === 'parcial').length;
        r.blocos = r.dimensoes.reduce((n,d)=>n+d.blocos,0); r.atividades = r.dimensoes.reduce((n,d)=>n+d.atividades,0);
        r.questoes = r.dimensoes.reduce((n,d)=>n+d.questoes,0); r.evidencias = r.dimensoes.reduce((n,d)=>n+d.evidencias,0);
        if (cobertos === r.dimensoes.length) r.estado = 'coberto';
        else if (cobertos || parciais) r.estado = 'parcial';
        else if (r.capitulos.length) r.estado = 'mencionado';
      } else if (r.blocos + r.atividades > 0 && r.atividades > 0 && (r.questoes > 0 || r.evidencias > 0)) r.estado = 'coberto';
      else if (r.capitulos.length || r.blocos || r.atividades) r.estado = r.estado === 'sem_destino' ? 'mencionado' : r.estado;
    });
    const lista = [...porObjetivo.values()];
    return { objetivos: lista, dimensoes: [...porDimensao.values()], semDestino: lista.filter((r) => r.estado === 'sem_destino').map((r) => r.objetivoId), mencionados: lista.filter((r) => r.estado === 'mencionado').map((r) => r.objetivoId), parciais: lista.filter((r) => r.estado === 'parcial').map((r) => r.objetivoId), cobertos: lista.filter((r) => r.estado === 'coberto').map((r) => r.objetivoId) };
  }

  function assertChapterCompletable(chapter, report) {
    const a = achados();
    const porId = new Map((report.objetivos || []).map((r) => [r.objetivoId, r]));
    (chapter.objetivoIds || []).forEach((id) => {
      const r = porId.get(id);
      if (!r) a.bloq('CUR20', 'capitulo.' + chapter.chapterId, 'objetivo "' + id + '" fora da base curricular.');
      else if (r.estado !== 'coberto') a.bloq('CUR21', 'capitulo.' + chapter.chapterId, 'objetivo "' + id + '" esta "' + r.estado + '", nao coberto (exige bloco+atividade+questao/evidencia).');
    });
    return a.list;
  }

  const ESTADOS_CW = ['CONFIRMED', 'INFERRED', 'PENDING_REVIEW', 'DISCREPANCY', 'REJECTED'];

  /* Correspondencia entre rotulo AE impresso na sequencia de aulas e AE do cadastro.
     Nunca troca o rotulo original; so registra a leitura editorial e o estado dela. */
  function validateCrosswalk(curr, cw) {
    const a = achados();
    if (!cw || typeof cw !== 'object') { a.bloq('CRW00', 'crosswalk', 'registro de correspondencia ausente.'); return a.list; }
    const porId = new Map(((curr && curr.objetivos) || []).map((o) => [o.id, o]));
    if (curr && cw.versaoCurricular && curr.versaoCurricular && cw.versaoCurricular !== curr.versaoCurricular) a.bloq('CRW11', 'crosswalk', 'versao curricular do registro difere da base.');
    const vistos = new Set();
    (cw.correspondencias || []).forEach((c) => {
      const onde = 'crosswalk.' + c.id;
      if (vistos.has(c.id)) a.bloq('CRW07', onde, 'id duplicado.');
      vistos.add(c.id);
      ['sourceId', 'page', 'lessonReference', 'printedAELabel', 'mappedAEId', 'evidence'].forEach((k) => { if (c[k] == null || String(c[k]).trim() === '') a.bloq('CRW01', onde, 'campo obrigatorio ausente: ' + k + '.'); });
      if (!ESTADOS_CW.includes(c.mappingStatus)) a.bloq('CRW03', onde, 'estado invalido "' + c.mappingStatus + '".');
      const o = porId.get(c.mappedAEId);
      if (!o) a.bloq('CRW02', onde, 'AE mapeada inexistente "' + c.mappedAEId + '".');
      else {
        if (c.mappedAELabel && !new RegExp('\\b' + c.mappedAELabel + '\\b').test(String(o.localizador || ''))) a.bloq('CRW09', onde, 'rotulo mapeado "' + c.mappedAELabel + '" nao confere com o localizador de ' + o.id + '.');
        if (c.bimestre != null && Array.isArray(o.bimestres) && !o.bimestres.includes(c.bimestre)) a.bloq('CRW10', onde, 'bimestre da linha nao pertence ao objetivo ' + o.id + '.');
      }
      if (c.mappingStatus === 'CONFIRMED' && (!c.reviewedBy || !c.reviewDate)) a.bloq('CRW04', onde, 'correspondencia confirmada exige reviewedBy e reviewDate.');
      if (c.mappingStatus === 'INFERRED' || c.mappingStatus === 'PENDING_REVIEW') a.pend('CRW05', onde, 'rotulo impresso ' + c.printedAELabel + ' (' + c.lessonReference + ') lido como ' + (c.mappedAELabel || c.mappedAEId) + ' sem confirmacao do professor.');
      if (c.mappingStatus === 'DISCREPANCY') a.aviso('CRW06', onde, 'divergencia registrada, aguarda decisao editorial.');
    });
    (cw.divergenciasNormativas || []).forEach((d) => {
      const onde = 'crosswalk.' + d.id;
      if (!porId.has(d.objetivoId)) a.bloq('CRW02', onde, 'objetivo inexistente "' + d.objetivoId + '".');
      else if (!(porId.get(d.objetivoId).bnccCodigos || []).includes(d.codigoDeclarado)) a.bloq('CRW12', onde, 'codigo declarado "' + d.codigoDeclarado + '" nao esta no cadastro de ' + d.objetivoId + ' (o cadastro deve manter o literal da sintese).');
      if (d.mappingStatus !== 'CONFIRMED' && d.mappingStatus !== 'REJECTED') a.aviso('CRW06', onde, 'divergencia normativa aberta em ' + d.objetivoId + ': ' + d.codigoDeclarado + (d.codigoApoioNaSequencia ? ' x ' + d.codigoApoioNaSequencia : '') + '.');
    });
    return a.list;
  }

  /* Uso em material: objetivos com correspondencia nao confirmada ou divergencia aberta nao valem como referencia oficial validada. */
  function usoDeCorrespondencias(cw, objetivoIds) {
    const a = achados();
    const ids = new Set(objetivoIds || []);
    ((cw && cw.correspondencias) || []).forEach((c) => { if (ids.has(c.mappedAEId) && c.mappingStatus !== 'CONFIRMED' && c.mappingStatus !== 'REJECTED') a.pend('CRW20', 'objetivos.' + c.mappedAEId, 'usa linha de sequencia ainda nao confirmada (' + c.id + ', ' + c.lessonReference + ', pagina ' + c.page + '). Nao apresentar como referencia oficial validada.'); });
    ((cw && cw.divergenciasNormativas) || []).forEach((d) => { if (ids.has(d.objetivoId) && d.mappingStatus !== 'CONFIRMED' && d.mappingStatus !== 'REJECTED') a.aviso('CRW21', 'objetivos.' + d.objetivoId, 'divergencia normativa aberta (' + d.id + '): ' + d.codigoDeclarado + '.'); });
    return a.list;
  }

  return { RE_BNCC, ESTADOS_CW, validateCurriculum, validateCrosswalk, usoDeCorrespondencias, indexObjectives, coverageReport, assertChapterCompletable, chaptersOf };
});
