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
    const porId = new Map(); const porBncc = new Map();
    habilidades.forEach((h) => {
      if (!RE_BNCC.test(String(h.codigo || ''))) a.bloq('CUR01', 'habilidadesBncc.' + h.codigo, 'codigo BNCC fora do padrao (EF06MA01, EF04MA01A ou EM13MAT103).');
      if (porBncc.has(h.codigo)) a.bloq('CUR02', 'habilidadesBncc.' + h.codigo, 'codigo BNCC duplicado.');
      porBncc.set(h.codigo, h);
      if (!h.verificado) a.pend('CUR03', 'habilidadesBncc.' + h.codigo, 'habilidade BNCC ainda nao conferida contra o documento oficial.');
    });
    objetivos.forEach((o) => {
      if (porId.has(o.id)) a.bloq('CUR04', 'objetivos.' + o.id, 'id de objetivo duplicado.');
      porId.set(o.id, o);
      if (!String(o.codigoOficial || '').trim()) a.pend('CUR05', 'objetivos.' + o.id, 'objetivo sem codigo oficial.');
      if (o.paginaOrigem == null) a.pend('CUR06', 'objetivos.' + o.id, 'objetivo sem pagina de origem.');
      if (!o.verificado) a.pend('CUR07', 'objetivos.' + o.id, 'objetivo ainda nao conferido contra o documento oficial.');
      (o.bnccCodigos || []).forEach((c) => { if (!porBncc.has(c)) a.bloq('CUR08', 'objetivos.' + o.id, 'cita habilidade BNCC inexistente "' + c + '".'); });
      (o.preRequisitos || []).forEach((p) => { if (p === o.id) a.bloq('CUR09', 'objetivos.' + o.id, 'objetivo e pre-requisito de si mesmo.'); });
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
    const porId = new Map(); const porBncc = new Map(); const porAnoBimestre = new Map();
    (curr.objetivos || []).forEach((o) => {
      porId.set(o.id, o);
      (o.bnccCodigos || []).forEach((c) => { if (!porBncc.has(c)) porBncc.set(c, []); porBncc.get(c).push(o.id); });
      const k = o.ano + '/' + o.bimestre;
      if (!porAnoBimestre.has(k)) porAnoBimestre.set(k, []);
      porAnoBimestre.get(k).push(o.id);
    });
    return { porId, porBncc, porAnoBimestre };
  }

  function chaptersOf(blueprint) {
    const caps = [];
    (blueprint.volumes || []).forEach((v) => (v.segmentos || []).forEach((s) => (s.unidades || []).forEach((u) => (u.capitulos || []).forEach((c) => caps.push(Object.assign({}, c, { volumeId: v.volumeId, unitId: u.unitId }))))));
    return caps;
  }

  /* Cobertura: objetivo coberto = >=1 bloco + >=1 atividade + >=1 questao/evidencia ligados por objetivoIds. */
  function coverageReport(curr, blueprint, materiais) {
    const idx = indexObjectives(curr || { objetivos: [] });
    const caps = chaptersOf(blueprint || {});
    const porObjetivo = new Map();
    idx.porId.forEach((o, id) => porObjetivo.set(id, { objetivoId: id, capitulos: [], blocos: 0, atividades: 0, questoes: 0, evidencias: 0, estado: 'sem_destino' }));
    caps.forEach((c) => (c.objetivoIds || []).forEach((id) => { const r = porObjetivo.get(id); if (r) r.capitulos.push(c.chapterId); }));
    (materiais || []).forEach((m) => {
      const idsMat = new Set([...(m.curriculum?.objetivoIds || []), ...((m.blocks || []).flatMap((b) => b.objetivoIds || []))]);
      (m.blocks || []).forEach((b) => (b.objetivoIds || []).forEach((id) => {
        const r = porObjetivo.get(id); if (!r) return;
        if (b.type === 'atividade' || b.tipo === 'atividade') r.atividades += 1; else r.blocos += 1;
        if (b.mathlab && b.mathlab.evidenciaEsperada) r.evidencias += 1;
      }));
      (m.questions || m.questoes || []).forEach((q) => (q.objetivoIds || []).forEach((id) => { const r = porObjetivo.get(id); if (r) r.questoes += 1; }));
      idsMat.forEach((id) => { const r = porObjetivo.get(id); if (r && r.estado === 'sem_destino' && !r.capitulos.length) r.estado = 'mencionado'; });
    });
    porObjetivo.forEach((r) => {
      if (r.blocos + r.atividades > 0 && r.atividades > 0 && (r.questoes > 0 || r.evidencias > 0)) r.estado = 'coberto';
      else if (r.capitulos.length || r.blocos || r.atividades) r.estado = r.estado === 'sem_destino' ? 'mencionado' : r.estado;
    });
    const lista = [...porObjetivo.values()];
    return { objetivos: lista, semDestino: lista.filter((r) => r.estado === 'sem_destino').map((r) => r.objetivoId), mencionados: lista.filter((r) => r.estado === 'mencionado').map((r) => r.objetivoId), cobertos: lista.filter((r) => r.estado === 'coberto').map((r) => r.objetivoId) };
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

  return { RE_BNCC, validateCurriculum, indexObjectives, coverageReport, assertChapterCompletable, chaptersOf };
});
