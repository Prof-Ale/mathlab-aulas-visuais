/* MathLab Aulas Visuais — QualityEngine (evolucao 2.2, aditivo).
   Auditoria agregada honesta: codigo confere o estruturado; conceitual e humano sao sinalizados.
   confereFn: funcao (expressao, esperado) -> {ok, obtido, esperado} (ex.: racional.js do repositorio). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./curriculum-engine.js'), require('./pedagogical-engine.js'), require('./editorial-engine.js'), require('./traceability.js'));
  else root.MathLabQuality = factory(root.MathLabCurriculum, root.MathLabPedagogical, root.MathLabEditorial, root.MathLabTraceability);
})(typeof self !== 'undefined' ? self : this, function (Cur, Ped, Ed, Trace) {
  'use strict';

  function achados() {
    const list = [];
    return { list, bloq: (r, o, m) => list.push({ nivel: 'bloqueante', regra: r, onde: o, msg: m }), aviso: (r, o, m) => list.push({ nivel: 'aviso', regra: r, onde: o, msg: m }), pend: (r, o, m) => list.push({ nivel: 'pendencia', regra: r, onde: o, msg: m }) };
  }

  function auditMath(material, confereFn) {
    const a = achados();
    const calcs = material.calculations || material.calculos || [];
    const porCalc = new Map(calcs.map((c) => [c.id, c]));
    calcs.forEach((c) => {
      const expr = c.expression || c.expressao; const esp = c.result || c.resultado_esperado;
      const onde = 'calculos.' + c.id;
      if (typeof confereFn !== 'function') { a.pend('QM01', onde, 'sem funcao de conferencia: calculo nao verificado por codigo.'); return; }
      try {
        const r = confereFn(expr, esp);
        if (!r.ok) a.bloq('QM02', onde, '"' + expr + '" da ' + r.obtido + ', esperado ' + r.esperado + '.');
      } catch (e) { a.bloq('QM03', onde, 'nao consegui avaliar: ' + e.message); }
    });
    (material.questions || material.questoes || []).forEach((q) => {
      const onde = 'questoes.' + (q.id || '?');
      const v = q.verificacao || {};
      if (v.modo === 'codigo') {
        const cid = v.calculoId || q.calculoId;
        if (!cid || !porCalc.has(cid)) a.bloq('QM04', onde, 'questao marcada "codigo" sem calculo estruturado ligado.');
      } else if (v.modo === 'conceitual') a.pend('QM05', onde, 'verificacao conceitual pendente de revisao (unidades/condicoes/representacoes).');
      else if (v.modo === 'humano') { if (!v.revisadoPor || !v.hash) a.pend('QM06', onde, 'verificacao humana sem revisor/hash registrados.'); }
      else a.pend('QM07', onde, 'questao sem modo de verificacao declarado (codigo|conceitual|humano). Texto livre nao e certificado por codigo.');
    });
    return a.list;
  }

  function auditAccessibility(material) {
    const a = achados();
    (material.figuras || material.figures || []).forEach((f) => { if (!f.alt || String(f.alt).trim().length < 20) a.aviso('QA01', 'figuras.' + f.id, 'figura sem texto alternativo descritivo (min. 20 caracteres).'); });
    a.pend('QA02', 'acessibilidade', 'checklist de uso real pendente: teclado, leitor de tela, impressao e dispositivos (docs/08).');
    return a.list;
  }

  function summarize(list) {
    const s = { bloqueantes: 0, avisos: 0, pendencias: 0, podeExportar: true };
    (list || []).forEach((x) => { if (x.nivel === 'bloqueante') s.bloqueantes += 1; else if (x.nivel === 'aviso') s.avisos += 1; else s.pendencias += 1; });
    s.podeExportar = s.bloqueantes === 0;
    return s;
  }

  function auditCollection(ctx) {
    const { curr, blueprint, materiais, confereFn, catalogo, final } = ctx || {};
    let list = [];
    if (curr) list.push(...Cur.validateCurriculum(curr));
    const coverage = (curr && blueprint) ? Cur.coverageReport(curr, blueprint, materiais || []) : null;
    if (blueprint) list.push(...Ed.validateBlueprint(blueprint, curr, coverage));
    if (coverage) coverage.semDestino.forEach((id) => list.push({ nivel: final ? 'bloqueante' : 'pendencia', regra: 'QC01', onde: 'objetivos.' + id, msg: 'objetivo sem destino editorial (nenhum capitulo/atividade).' }));
    (materiais || []).forEach((m, i) => {
      list.push(...Ped.auditPedagogical(m).map((x) => Object.assign({}, x, { onde: 'materiais[' + i + '].' + x.onde })));
      list.push(...auditMath(m, confereFn).map((x) => Object.assign({}, x, { onde: 'materiais[' + i + '].' + x.onde })));
      list.push(...auditAccessibility(m).map((x) => Object.assign({}, x, { onde: 'materiais[' + i + '].' + x.onde })));
      list.push(...Cur.auditMaterialVersion(m, curr).map((x) => Object.assign({}, x, { onde: 'materiais[' + i + '].' + x.onde })));
    });
    if (final) list = list.map((x) => x.nivel === 'pendencia' ? Object.assign({}, x, { nivel: 'bloqueante' }) : x);
    const trace = (curr && blueprint) ? Trace.buildTraceMatrix(curr, blueprint, materiais || [], catalogo) : null;
    return { achados: list, resumo: summarize(list), coverage, trace };
  }

  return { auditMath, auditAccessibility, auditCollection, summarize };
});
