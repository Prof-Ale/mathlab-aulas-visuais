/* MathLab Aulas Visuais: planejamento do bimestre (contrato mathlab.plano-bimestre/1).
   Parte determinística (sem IA e sem rede): objetivos do bimestre no Currículo Priorizado, agregação por
   habilidade BNCC em comum, mapa das fontes (sumários colados pelo professor) e conferência do plano.
   Parte com IA (copiar e colar): o pedido de plano e a leitura dos livros ficam com a LLM externa.
   Lógica pura: sem DOM e sem rede. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabPlanejamento = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SCHEMA = 'mathlab.plano-bimestre/1';
  const ANOS = { 6: '6º ano EF', 7: '7º ano EF', 8: '8º ano EF', 9: '9º ano EF', 10: '1ª série EM', 11: '2ª série EM', 12: '3ª série EM' };
  const TIPOS_FONTE = ['livro_bimestre', 'slides_bimestre', 'livro_didatico', 'outro'];
  const ROTULO_FONTE = { livro_bimestre: 'Livro do bimestre', slides_bimestre: 'Slides do bimestre', livro_didatico: 'Livro didático', outro: 'Outra fonte' };

  const strip = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const PARADAS = new Set(('de da do das dos e em no na nos nas um uma uns umas o a os as para por com sem que se ao aos como entre sobre ou seu sua suas seus mais menos entre ate ser ter pelo pela pelos pelas eh sao foi ha isso esse essa este esta numeros numero problemas problema resolver usar uso').split(' '));
  function radicais(texto) {
    const out = new Set();
    strip(texto).split(/[^a-z0-9]+/).forEach((w) => {
      if (w.length < 4 || PARADAS.has(w)) return;
      out.add(w.length > 6 ? w.slice(0, 6) : w.length > 4 ? w.slice(0, w.length - 1) : w);
    });
    return out;
  }

  function objetivosDoBimestre(curr, ano, bimestre) {
    const lista = (curr && curr.objetivos) || [];
    return lista.filter((o) => Number(o.ano) === Number(ano) && (o.bimestres || [o.bimestre]).includes(Number(bimestre)));
  }

  /* Agrega objetivos que compartilham habilidade BNCC (união por código em comum). */
  function agregar(objs) {
    const pai = objs.map((_, i) => i);
    const raiz = (i) => (pai[i] === i ? i : (pai[i] = raiz(pai[i])));
    const porCodigo = new Map();
    objs.forEach((o, i) => (o.bnccCodigos || []).forEach((c) => {
      if (porCodigo.has(c)) pai[raiz(i)] = raiz(porCodigo.get(c)); else porCodigo.set(c, i);
    }));
    const grupos = new Map();
    objs.forEach((o, i) => { const r = raiz(i); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(o); });
    return Array.from(grupos.values()).map((g) => ({
      objetivos: g.map((o) => o.id),
      bnccCodigos: Array.from(new Set(g.flatMap((o) => o.bnccCodigos || []))),
      descricoes: g.map((o) => o.descricao),
      agregado: g.length > 1,
    }));
  }

  /* Mapa das fontes: cada linha de sumário colada pelo professor é ligada ao objetivo com mais radicais em comum.
     É sugestão por palavras; o professor confere. */
  function mapaFontes(objs, fontes) {
    const alvo = objs.map((o) => ({ id: o.id, rad: radicais([o.descricao].concat((o.dimensoes || []).map((d) => d.descricao)).join(' ')) }));
    const cobertura = new Map(objs.map((o) => [o.id, []]));
    const foraDoGuia = [];
    (fontes || []).forEach((f) => {
      String(f.sumario || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 3).forEach((linha) => {
        const rl = radicais(linha);
        let melhor = null, pts = 0;
        alvo.forEach((a) => { let n = 0; rl.forEach((r) => { if (a.rad.has(r)) n++; }); if (n > pts) { pts = n; melhor = a.id; } });
        if (melhor && pts >= 1) cobertura.get(melhor).push({ fonte: f.nome, linha });
        else foraDoGuia.push({ fonte: f.nome, linha });
      });
    });
    return {
      porObjetivo: objs.map((o) => ({ objetivoId: o.id, descricao: o.descricao, ocorrencias: cobertura.get(o.id) })),
      foraDoGuia,
      semFonte: objs.filter((o) => !cobertura.get(o.id).length).map((o) => o.id),
    };
  }

  function normalizarFontes(fontes) {
    return (Array.isArray(fontes) ? fontes : []).map((f, i) => ({
      id: 'F' + (i + 1),
      nome: String((f && f.nome) || '').trim(),
      tipo: TIPOS_FONTE.includes(f && f.tipo) ? f.tipo : 'outro',
      sumario: String((f && f.sumario) || ''),
    })).filter((f) => f.nome);
  }

  const METODOLOGIAS_REFERENCIA = [
    ['Singapura', 'sequência concreto, pictórico e abstrato (CPA) e modelo de barras'],
    ['Japão', 'ensino por resolução de problemas e estudo de aula (lesson study), com síntese coletiva no quadro'],
    ['China', 'ensino com variação sistemática de exemplos e problemas encadeados'],
    ['Coreia do Sul', 'tarefas abertas com mediação do professor e ênfase em explicação do raciocínio'],
    ['Finlândia', 'avaliação formativa contínua, apoio imediato e autonomia do estudante'],
    ['Suécia', 'trabalho em pequenos grupos com tarefas de raciocínio e comunicação matemática'],
  ];

  function buildPlanoRequest(opts) {
    opts = opts || {};
    const objs = opts.objetivos || [];
    const grupos = agregar(objs);
    const fontes = normalizarFontes(opts.fontes);
    const maxAulas = Number(opts.maxAulas) > 0 ? Number(opts.maxAulas) : Math.max(3, Math.ceil(objs.length * 1.5));
    const min = Number(opts.minutosPorAula) > 0 ? Number(opts.minutosPorAula) : 50;
    const L = [];
    L.push('Você é um planejador pedagógico de Matemática. Monte o PLANO DO BIMESTRE em JSON no contrato ' + SCHEMA + ', para o ' + (ANOS[opts.ano] || ('ano ' + opts.ano)) + ', ' + opts.bimestre + 'º bimestre, com no máximo ' + maxAulas + ' aulas de ' + min + ' minutos.');
    L.push('Versão curricular: ' + (opts.versaoCurricular || 'não informada') + '. Use somente os objetivos listados abaixo (ids OBJ). Não invente objetivos, códigos BNCC nem páginas.');
    L.push('\nOBJETIVOS DO BIMESTRE (Currículo Priorizado SP 2027):');
    objs.forEach((o) => L.push('- ' + o.id + ' [' + (o.bnccCodigos || []).join(', ') + ']: ' + o.descricao));
    const agr = grupos.filter((g) => g.agregado);
    if (agr.length) {
      L.push('\nOBJETIVOS QUE COMPARTILHAM HABILIDADE BNCC (candidatos a uma aula só):');
      agr.forEach((g) => L.push('- ' + g.objetivos.join(' + ') + ' (BNCC ' + g.bnccCodigos.join(', ') + ')'));
    }
    if (fontes.length) {
      L.push('\nFONTES QUE O PROFESSOR ANEXA NA CONVERSA (leia os anexos; use como base e referência, sem copiar trechos longos):');
      fontes.forEach((f) => L.push('- ' + f.id + ' · ' + ROTULO_FONTE[f.tipo] + ': ' + f.nome));
    }
    L.push('\nCRITÉRIOS DO PLANO:');
    L.push('1. Menos aulas e mais eficientes: junte habilidades e assuntos iguais ou muito próximos, e explique cada fusão em "fusao.justificativa". Toda aula cobre pelo menos um objetivo, e todo objetivo precisa aparecer em alguma aula.');
    L.push('2. Fundamente cada aula em pelo menos uma metodologia com referência verificável (autores, título, ano). Panorama a considerar: ' + METODOLOGIAS_REFERENCIA.map((x) => x[0] + ' (' + x[1] + ')').join('; ') + '. Só cite o que você conhece com segurança; marque "verificado": false quando não tiver certeza da referência.');
    L.push('3. Use metodologias ativas e o Desenho Universal para a Aprendizagem 3.0 (CAST): em cada aula, descreva a ação de engajamento, de representação e de ação e expressão.');
    L.push('4. Cada aula traz: título, objetivos, habilidades BNCC, atividade central, avaliação formativa, fontes usadas (ids F) e, quando houver, onde buscar exercícios nos livros anexados (capítulo e tipo de exercício, sem copiar enunciados).');
    L.push('5. Em "lacunas", liste o que as fontes não cobrem e o que você não conseguiu confirmar. Nunca preencha lacuna com invenção.');
    L.push('\nFORMATO DE SAÍDA: somente JSON válido, sem texto antes ou depois:');
    L.push(JSON.stringify({
      schema: SCHEMA, ano: opts.ano, bimestre: opts.bimestre, versaoCurricular: opts.versaoCurricular || '', minutosPorAula: min,
      metodologias: [{ id: 'M1', pais: 'Singapura', nome: 'CPA e modelo de barras', descricao: '...', referencias: [{ autores: '...', titulo: '...', ano: '2020', url: '' }], verificado: false }],
      aulas: [{ numero: 1, titulo: '...', objetivos: ['OBJ-000'], bnccCodigos: ['EF00MA00'], metodologias: ['M1'], atividadeCentral: '...', dua: { engajamento: '...', representacao: '...', acaoExpressao: '...' }, avaliacaoFormativa: '...', fontesUsadas: ['F1'], fusao: { agregaObjetivos: ['OBJ-000'], justificativa: '...' } }],
      lacunas: ['...'],
    }, null, 1));
    return L.join('\n');
  }

  function parsePlano(texto) {
    let t = String(texto || '').trim();
    const cerca = /```(?:json)?\s*([\s\S]*?)```/i.exec(t);
    if (cerca) t = cerca[1].trim();
    const i = t.indexOf('{'), j = t.lastIndexOf('}');
    if (i < 0 || j < i) return { ok: false, error: 'Não encontrei um JSON na resposta.' };
    try { return { ok: true, data: JSON.parse(t.slice(i, j + 1)) }; } catch (e) { return { ok: false, error: 'JSON inválido: ' + e.message }; }
  }

  function validarPlano(plano, ctx) {
    ctx = ctx || {};
    const bloq = [], avisos = [];
    const objs = ctx.objetivos || [];
    const ids = new Set(objs.map((o) => o.id));
    if (!plano || plano.schema !== SCHEMA) bloq.push('O campo schema precisa ser ' + SCHEMA + '.');
    const aulas = Array.isArray(plano && plano.aulas) ? plano.aulas : [];
    if (!aulas.length) bloq.push('O plano não traz aulas.');
    const mets = new Map((Array.isArray(plano && plano.metodologias) ? plano.metodologias : []).map((m) => [m.id, m]));
    const coberto = new Map();
    const numeros = new Set();
    aulas.forEach((a, i) => {
      const nome = 'Aula ' + (a.numero != null ? a.numero : i + 1);
      if (numeros.has(a.numero)) bloq.push(nome + ': número de aula repetido.');
      numeros.add(a.numero);
      if (!String(a.titulo || '').trim()) bloq.push(nome + ': falta o título.');
      const lista = Array.isArray(a.objetivos) ? a.objetivos : [];
      if (!lista.length) bloq.push(nome + ': nenhum objetivo vinculado.');
      lista.forEach((id) => { if (ids.size && !ids.has(id)) bloq.push(nome + ': objetivo ' + id + ' não pertence ao bimestre escolhido.'); else coberto.set(id, (coberto.get(id) || 0) + 1); });
      const ms = Array.isArray(a.metodologias) ? a.metodologias : [];
      if (!ms.length) bloq.push(nome + ': sem metodologia fundamentada.');
      ms.forEach((id) => {
        const m = mets.get(id);
        if (!m) bloq.push(nome + ': metodologia ' + id + ' não está descrita em "metodologias".');
        else if (!(Array.isArray(m.referencias) && m.referencias.length)) bloq.push(nome + ': a metodologia ' + id + ' não tem referência.');
        else if (m.verificado !== true) avisos.push(nome + ': a referência de ' + id + ' (' + (m.pais || '') + ') não foi marcada como verificada. Confira antes de citar.');
      });
      const d = a.dua || {};
      ['engajamento', 'representacao', 'acaoExpressao'].forEach((k) => { if (!String(d[k] || '').trim()) avisos.push(nome + ': falta o princípio DUA "' + k + '".'); });
      if (!String(a.avaliacaoFormativa || '').trim()) avisos.push(nome + ': falta avaliação formativa.');
      if (lista.length > 1 && !(a.fusao && String(a.fusao.justificativa || '').trim())) avisos.push(nome + ': junta ' + lista.length + ' objetivos sem justificar a fusão.');
      (Array.isArray(a.fontesUsadas) ? a.fontesUsadas : []).forEach((f) => { if (ctx.fontes && ctx.fontes.length && !ctx.fontes.some((x) => x.id === f)) avisos.push(nome + ': fonte ' + f + ' não foi cadastrada.'); });
    });
    objs.forEach((o) => { if (!coberto.has(o.id)) bloq.push('Objetivo ' + o.id + ' não aparece em nenhuma aula.'); });
    if (ctx.maxAulas && aulas.length > ctx.maxAulas) bloq.push('O plano tem ' + aulas.length + ' aulas e o limite é ' + ctx.maxAulas + '.');
    if (!(Array.isArray(plano && plano.lacunas))) avisos.push('Faltou o campo "lacunas" (use lista vazia se não houver).');
    const min = Number(plano && plano.minutosPorAula) || 0;
    return {
      ok: bloq.length === 0, bloqueantes: bloq, avisos,
      resumo: { aulas: aulas.length, minutos: min ? aulas.length * min : 0, objetivosCobertos: coberto.size, objetivosTotal: objs.length, sobreposicoes: Array.from(coberto.entries()).filter((e) => e[1] > 1).map((e) => e[0]) },
    };
  }

  return { SCHEMA, ANOS, TIPOS_FONTE, ROTULO_FONTE, METODOLOGIAS_REFERENCIA, radicais, objetivosDoBimestre, agregar, mapaFontes, normalizarFontes, buildPlanoRequest, parsePlano, validarPlano };
});
