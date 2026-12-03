/* MathLab Aulas Visuais — PedagogicalEngine (evolucao 2.2, aditivo).
   DUA 3.0 auditavel, Clinica do Erro, 3 niveis com criterios, atividade pratica.
   Sem dependencias. Navegador e Node. Achados {nivel, regra, onde, msg}. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./dua-diretrizes.js'));
  else root.MathLabPedagogical = factory(root.MathLabDUA);
})(typeof self !== 'undefined' ? self : this, function (DUA3) {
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
    validateDecisoesDUA(d, o, a);
    return a.list;
  }

  /* Decisões de desenho ligadas aos pontos de verificação das Diretrizes 3.0.
     Cada decisão diz: qual ponto, qual barreira, o que foi decidido e como o objetivo matemático se mantém.
     O motor confere a forma e a coerência mínima. Se o desenho é bom, só o professor decide. */
  function validateDecisoesDUA(d, o, a) {
    const dec = Array.isArray(d.decisoes) ? d.decisoes : [];
    if (!dec.length) { a.pend('DUA14', o + '.dua.decisoes', 'DUA sem decisoes ligadas aos pontos das Diretrizes 3.0 (ponto, barreira, decisao, relacao com o objetivo).'); }
    const principios = new Set(); const vistos = new Map();
    dec.forEach((x, i) => {
      const w = o + '.dua.decisoes[' + i + ']';
      const p = DUA3 && DUA3.ponto(x.ponto);
      if (DUA3 && !p) a.bloq('DUA10', w, 'ponto "' + x.ponto + '" nao existe nas Diretrizes do DUA 3.0 (ex.: 2.2, 5.3, 8.2).');
      else if (p) principios.add(p.principio);
      if (vazio(x.barreira)) a.bloq('DUA11', w + '.barreira', 'decisao sem a barreira que ela pretende reduzir.');
      if (vazio(x.decisao)) a.bloq('DUA11', w + '.decisao', 'decisao DUA sem descricao do que foi decidido.');
      else {
        if (String(x.decisao).trim().length < 25) a.aviso('DUA16', w + '.decisao', 'decisao muito curta para ser verificavel: diga o que o estudante pode fazer de diferente.');
        const chave = strip(x.decisao).replace(/\s+/g, ' ').trim();
        if (vistos.has(chave)) a.aviso('DUA15', w + '.decisao', 'texto igual ao da decisao ' + vistos.get(chave) + ': parece copia, nao decisao especifica da atividade.');
        else vistos.set(chave, i);
      }
      if (vazio(x.relacaoObjetivo)) a.aviso('DUA12', w + '.relacaoObjetivo', 'nao diz como o objetivo matematico se mantem enquanto o caminho varia.');
    });
    if (dec.length && DUA3) {
      Object.keys(DUA3.PRINCIPIOS).filter((p) => !principios.has(p)).forEach((p) => a.aviso('DUA13', o + '.dua.decisoes', 'nenhuma decisao toca o principio "' + DUA3.PRINCIPIOS[p].nome + '". Nem toda atividade precisa de todos, mas confira se foi escolha.'));
    }
    const r = d.revisaoProfessor;
    if (!r || vazio(r.revisadoPor) || vazio(r.hash)) a.pend('DUA20', o + '.dua.revisaoProfessor', 'revisao do professor sobre o desenho DUA pendente (revisadoPor e hash). O motor nao aprova o desenho.');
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

  return { NIVEIS, validateDUA, validateDecisoesDUA, validateClinicaErro, validateNiveis, validateAtividadePratica, auditPedagogical };
});
