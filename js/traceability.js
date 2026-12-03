/* MathLab Aulas Visuais — Traceability (evolucao 2.2, aditivo).
   Matriz: objetivo -> BNCC -> capitulo -> bloco -> atividade -> questao MathLab -> evidencia -> retomada. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabTraceability = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function buildTraceMatrix(curr, blueprint, materiais, catalogo) {
    const porId = new Map((curr.objetivos || []).map((o) => [o.id, o]));
    const linhas = [];
    const caps = [];
    (blueprint.volumes || []).forEach((v) => (v.segmentos || []).forEach((s) => (s.unidades || []).forEach((u) => (u.capitulos || []).forEach((c) => caps.push(c)))));
    (materiais || []).forEach((m) => {
      (m.blocks || m.blocos || []).forEach((b) => (b.objetivoIds || []).forEach((oid) => {
        const o = porId.get(oid);
        linhas.push({
          objetivoId: oid,
          bnccCodigos: o ? o.bnccCodigos : [],
          chapterId: (m.editorial && m.editorial.chapterId) || '',
          blocoId: b.id || '',
          atividade: (b.type || b.tipo) === 'atividade' ? (b.id || '') : '',
          mathlabModuloId: (b.mathlab && b.mathlab.moduloId) || '',
          mathlabValido: catalogo ? !!catalogo[b.mathlab && b.mathlab.moduloId] : null,
          evidencia: (b.mathlab && b.mathlab.evidenciaEsperada) || '',
          retomada: (b.clinicaErro && b.clinicaErro.retomada) || (b.mathlab && b.mathlab.retomadaSeDificuldade) || '',
        });
      }));
      (m.questions || m.questoes || []).forEach((q) => (q.objetivoIds || []).forEach((oid) => {
        const o = porId.get(oid);
        linhas.push({ objetivoId: oid, bnccCodigos: o ? o.bnccCodigos : [], chapterId: (m.editorial && m.editorial.chapterId) || '', blocoId: '', atividade: '', questaoId: q.id || '', mathlabModuloId: (q.mathlab && q.mathlab.moduloId) || '', mathlabValido: catalogo ? !!catalogo[q.mathlab && q.mathlab.moduloId] : null, evidencia: (q.mathlab && q.mathlab.evidenciaEsperada) || '', retomada: (q.mathlab && q.mathlab.retomadaSeDificuldade) || '' });
      }));
    });
    const cobertos = new Set(linhas.map((l) => l.objetivoId));
    const semLinha = [...porId.keys()].filter((id) => !cobertos.has(id));
    return { linhas, objetivosSemRastreabilidade: semLinha };
  }

  return { buildTraceMatrix };
});
