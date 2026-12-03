/* MathLab Aulas Visuais — EditorialEngine (evolucao 2.2, aditivo).
   Blueprint da colecao, IDs estaveis, Livro do Estudante + Guia do Professor pareados.
   Sem dependencias. Navegador e Node. Nao exporta PDF: usa o compilador atual (js/livro.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./curriculum-engine.js'));
  else root.MathLabEditorial = factory(root.MathLabCurriculum);
})(typeof self !== 'undefined' ? self : this, function (Cur) {
  'use strict';

  function achados() {
    const list = [];
    return { list, bloq: (r, o, m) => list.push({ nivel: 'bloqueante', regra: r, onde: o, msg: m }), aviso: (r, o, m) => list.push({ nivel: 'aviso', regra: r, onde: o, msg: m }), pend: (r, o, m) => list.push({ nivel: 'pendencia', regra: r, onde: o, msg: m }) };
  }

  function makeIds(collectionId, volumeId, unitNum, chapterNum) {
    const u = 'u' + String(unitNum).padStart(2, '0');
    const c = 'c' + String(chapterNum).padStart(2, '0');
    return { unitId: collectionId + ':' + volumeId + ':' + u, chapterId: collectionId + ':' + volumeId + ':' + u + ':' + c };
  }

  function validateBlueprint(blueprint, curr, coverage) {
    const a = achados();
    if (!blueprint || typeof blueprint !== 'object') { a.bloq('ED00', 'blueprint', 'blueprint ausente.'); return a.list; }
    const caps = Cur.chaptersOf(blueprint);
    const vistos = new Set();
    const idx = curr ? Cur.indexObjectives(curr) : null;
    caps.forEach((c) => {
      if (vistos.has(c.chapterId)) a.bloq('ED01', 'capitulo.' + c.chapterId, 'chapterId duplicado.');
      vistos.add(c.chapterId);
      if (idx) (c.objetivoIds || []).forEach((id) => { if (!idx.porId.has(id)) a.bloq('ED02', 'capitulo.' + c.chapterId, 'objetivo fora da base curricular: "' + id + '".'); });
      (c.preRequisitos || []).forEach((p) => { if (!vistos.has(p) && !caps.some((x) => x.chapterId === p)) a.bloq('ED03', 'capitulo.' + c.chapterId, 'pre-requisito de capitulo inexistente: "' + p + '".'); });
      if (c.status === 'concluido' && coverage) a.list.push(...Cur.assertChapterCompletable(c, coverage));
    });
    // ciclo de progressao entre capitulos
    const porId = new Map(caps.map((c) => [c.chapterId, c])); const estado = new Map();
    const visita = (id, pilha) => {
      if (estado.get(id) === 2) return;
      if (estado.get(id) === 1) { a.bloq('ED04', 'capitulo.' + id, 'ciclo de progressao: ' + pilha.join(' -> ') + ' -> ' + id + '.'); return; }
      estado.set(id, 1);
      const c = porId.get(id); if (c) (c.preRequisitos || []).forEach((p) => visita(p, pilha.concat(id)));
      estado.set(id, 2);
    };
    caps.forEach((c) => visita(c.chapterId, []));
    return a.list;
  }

  /* Unidade: {editorial:{unitId, versaoUnidade,...}, titulo, materiaisEstudante:[ids], materiaisProfessor:[ids], blocos:[...]}
     Gera os dois produtos pareados. Bloco destinatario=professor nunca vai ao estudante. */
  function buildPairedBooks(unidade, materiaisPorId) {
    const ed = (unidade && unidade.editorial) || {};
    const unitId = ed.unitId || '';
    const versao = ed.versaoUnidade || '';
    const pegar = (ids) => (ids || []).map((id) => (materiaisPorId || {})[id]).filter(Boolean);
    const filtrar = (mats, destinatario) => mats.map((m) => {
      const blocos = (m.blocks || m.blocos || []).filter((b) => {
        const d = b.destinatario || b.audience || 'estudante';
        return destinatario === 'professor' ? true : d !== 'professor';
      });
      return Object.assign({}, m, { blocks: blocos, blocos });
    });
    const estudante = { produto: 'livro_estudante', unitId, versaoUnidade: versao, titulo: unidade.titulo, materiais: filtrar(pegar(unidade.materiaisEstudante), 'estudante') };
    const professor = { produto: 'guia_professor', unitId, versaoUnidade: versao, titulo: unidade.titulo, materiais: filtrar(pegar(unidade.materiaisProfessor), 'professor') };
    return { estudante, professor };
  }

  function checkSync(estudante, professor) {
    const a = achados();
    if (!estudante || !professor) { a.bloq('ED10', 'pareados', 'livro pareado ausente.'); return a.list; }
    if (estudante.unitId !== professor.unitId) a.bloq('ED11', 'pareados', 'unitId divergente entre estudante e professor.');
    if (estudante.versaoUnidade !== professor.versaoUnidade) a.bloq('ED12', 'pareados', 'versaoUnidade divergente: estudante ' + estudante.versaoUnidade + ' x professor ' + professor.versaoUnidade + '.');
    const vazou = (estudante.materiais || []).some((m) => (m.blocks || []).some((b) => (b.destinatario || '') === 'professor'));
    if (vazou) a.bloq('ED13', 'livro_estudante', 'bloco do professor vazou para o Livro do Estudante.');
    return a.list;
  }

  function chapterStatus(chapter, coverage) {
    const problemas = coverage ? Cur.assertChapterCompletable(chapter, coverage) : [];
    return { chapterId: chapter.chapterId, statusDeclarado: chapter.status, podeConcluir: problemas.length === 0, problemas };
  }

  return { makeIds, validateBlueprint, buildPairedBooks, checkSync, chapterStatus };
});
