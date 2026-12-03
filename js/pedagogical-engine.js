/* MathLab Aulas Visuais — PedagogicalEngine (evolucao 2.2, aditivo).
   DUA 3.0 auditavel, Clinica do Erro, 3 niveis com criterios, atividade pratica.
   Sem dependencias. Navegador e Node. Achados {nivel, regra, onde, msg}. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabPedagogical = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NIVEIS = {
    1: { nome: 'Apropriacao conceitual', criterio: 'reconhecer, compreender, representar e aplicar inicialmente', ancoras: ['identifique', 'represente', 'calcule', 'complete', 'reconheca'] },
    2: { nome: 'Consolidacao', criterio: 'resolver problemas, articular conceitos e escolher procedimentos', ancoras: ['resolva', 'compare', 'escolha', 'justifique a escolha', 'relacione'] },
    3: { nome: 'Aprofundamento', criterio: 'transferir, investigar, modelar, argumentar em situacoes nao rotineiras', ancoras: ['investigue', 'modele', 'argumente', 'conjecture', 'proponha'] },
  };

  function achados() {
    const list = [];
    return { list, bloq: (r, o, m) => list.push({ nivel: 'bloqueante', regra: r, onde: o, msg: m }), aviso: (r, o, m) => list.push({ nivel: 'aviso', regra: r, onde: o, msg: m }), pend: (r, o, m) => list.push({ nivel: 'pendencia', regra: r, onde: o, msg: m }) };
  }
  const vazio = (v) => v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
  const strip = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function validateDUA(atividade, onde) {
    const a = achados(); const o = onde || 'atividade';
    const d = atividade && atividade.dua;
    if (!d) { a.pend('DUA01', o, 'atividade sem objeto DUA 3.0 (engajamento, representacao, acao/expressao).'); return a.list; }
    ['engajamento', 'representacao', 'acaoExpressao'].forEach((k) => { if (vazio(d[k])) a.bloq('DUA02', o + '.dua.' + k, 'principio DUA "' + k + '" vazio.'); });
    if (vazio(d.barreirasPrevistas)) a.bloq('DUA03', o + '.dua.barreirasPrevistas', 'nenhuma barreira prevista declarada.');
    if (vazio(d.apoios)) a.bloq('DUA04', o + '.dua.apoios', 'nenhum apoio/recurso declarado para as barreiras.');
    if (vazio(d.alternativasResposta)) a.aviso('DUA05', o + '.dua.alternativasResposta', 'sem alternativas de participacao/resposta declaradas.');
    if (vazio(d.justificativa)) a.bloq('DUA06', o + '.dua.justificativa', 'decisoes DUA sem justificativa pedagogica.');
    return a.list;
  }

  function validateClinicaErro(bloco, onde) {
    const a = achados(); const o = onde || 'bloco';
    const c = bloco && bloco.clinicaErro;
    if (!c) { a.pend('CE01', o, 'bloco sem Clinica do Erro estruturada.'); return a.list; }
    const campos = { erroObservado: 'erro observado', hipoteseExplicativa: 'hipotese explicativa', intervencaoMediadora: 'intervencao mediadora', retomada: 'retomada' };
    Object.entries(campos).forEach(([k, rot]) => { if (vazio(c[k])) a.bloq('CE02', o + '.clinicaErro.' + k, 'Clinica do Erro sem "' + rot + '".'); });
    return a.list;
  }

  function validateNiveis(atividades) {
    const a = achados();
    (atividades || []).forEach((at, i) => {
      const o = 'atividades[' + i + ']' + (at.id ? '.' + at.id : '');
      const n = at.nivel;
      if (![1, 2, 3].includes(n)) { a.pend('NV01', o, 'atividade sem nivel declarado (1, 2 ou 3).'); return; }
      if (vazio(at.criterioNivel)) a.aviso('NV02', o, 'nivel ' + n + ' declarado sem criterioNivel.');
      const texto = strip(at.enunciado || at.content || at.texto || '');
      const bate = NIVEIS[n].ancoras.some((x) => texto.includes(x));
      if (texto && !bate) a.aviso('NV03', o, 'enunciado nao mostra sinais do nivel ' + n + ' (' + NIVEIS[n].criterio + '). Revisar: o motor nao reclassifica sozinho.');
    });
    const presentes = new Set((atividades || []).map((x) => x.nivel).filter((n) => [1, 2, 3].includes(n)));
    if ((atividades || []).length >= 3 && presentes.size < 3) a.aviso('NV04', 'atividades', 'conjunto nao cobre os 3 niveis (presentes: ' + [...presentes].join(', ') + ').');
    return a.list;
  }

  function validateAtividadePratica(bloco, onde) {
    const a = achados(); const o = onde || 'bloco';
    const p = bloco && bloco.atividadePratica;
    if (!p) return a.list; // bloco comum: nao exige pratica
    const req = ['objetivoMatematico', 'materiais', 'procedimento', 'mediacaoDocente', 'registroObservacoes', 'sistematizacao'];
    req.forEach((k) => { if (vazio(p[k])) a.bloq('AP01', o + '.atividadePratica.' + k, 'atividade pratica sem "' + k + '".'); });
    if (vazio(p.alternativaEscola)) a.aviso('AP02', o + '.atividadePratica.alternativaEscola', 'sem alternativa com materiais disponiveis na escola (baixo custo).');
    if (vazio(p.custoEstimado)) a.aviso('AP03', o + '.atividadePratica.custoEstimado', 'sem custo estimado.');
    return a.list;
  }

  function auditPedagogical(material) {
    const todos = [];
    const blocos = material.blocks || material.blocos || [];
    const atividades = [];
    blocos.forEach((b) => {
      const onde = 'blocos.' + (b.id || '?');
      const tipo = b.type || b.tipo;
      if (tipo === 'atividade') { atividades.push(b); todos.push(...validateDUA(b, onde)); }
      if (b.clinicaErro || tipo === 'erros_comuns') todos.push(...validateClinicaErro(b, onde));
      todos.push(...validateAtividadePratica(b, onde));
    });
    todos.push(...validateNiveis(atividades));
    return todos;
  }

  return { NIVEIS, validateDUA, validateClinicaErro, validateNiveis, validateAtividadePratica, auditPedagogical };
});
