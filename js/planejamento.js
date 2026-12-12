/* MathLab Aulas Visuais: planejamento do bimestre (contrato mathlab.plano-bimestre/1).
   Parte determinística (sem IA e sem rede): objetivos do bimestre no Currículo Priorizado, indicação de
   possíveis agrupamentos (sem equivalência didática automática), mapa das fontes com classificação de
   correspondência (lexical, semântica, inferência, sem evidência) e conferência rigorosa do plano.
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

  const strip = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const PARADAS = new Set(('de da do das dos e em no na nos nas um uma uns umas o a os as para por com sem que se ao aos como entre sobre ou seu sua suas seus mais menos ate ser ter pelo pela pelos pelas eh sao foi ha isso esse essa este esta numeros numero problemas problema resolver usar uso').split(' '));
  function radicais(texto) {
    const out = new Set();
    strip(texto).split(/[^a-z0-9]+/).forEach((w) => {
      if (w.length < 4 || PARADAS.has(w)) return;
      out.add(w.length > 6 ? w.slice(0, 6) : w.length > 4 ? w.slice(0, w.length - 1) : w);
    });
    return out;
  }

  /* Verbos procedimentais para análise de proximidade entre objetivos */
  const VERBOS_PROCEDIMENTO = [
    'comparar', 'ordenar', 'calcular', 'resolver', 'representar', 'identificar', 'classificar',
    'converter', 'simplificar', 'medir', 'construir', 'interpretar', 'analisar', 'estimar',
    'decompor', 'reconhecer', 'utilizar', 'compreender', 'relacionar', 'elaborar', 'determinar',
    'aplicar', 'modelar', 'localizar', 'operar', 'investigar', 'justificar',
  ];
  function extrairProcedimentos(texto) {
    const t = strip(texto);
    return VERBOS_PROCEDIMENTO.filter((v) => new RegExp('\\b' + v.slice(0, Math.max(4, v.length - 2))).test(t));
  }

  /* Famílias semânticas disciplinares (apenas apoio para distinguir correspondência semântica de lexical) */
  const FAMILIAS_SEMANTICAS = {
    fracoes: ['fracao', 'fracoe', 'numera', 'denomi', 'equiva', 'irredu', 'racion', 'partes', 'inteir', 'meio', 'terco', 'quarto', 'reta'],
    decimais: ['decima', 'centes', 'milesi', 'virgul', 'dizi', 'racion', 'aproxi', 'arredo'],
    operacoes: ['adicao', 'subtra', 'multip', 'divisa', 'algori', 'potenc', 'radici', 'expres', 'parent', 'calcul'],
    proporcionalidade: ['propor', 'razao', 'porcen', 'regra', 'escala', 'grandez', 'direta', 'invers', 'taxa'],
    algebra: ['equaca', 'inequa', 'incogn', 'variav', 'funcao', 'polino', 'fatora', 'sistem', 'expres', 'sequen'],
    geometria: ['poligo', 'triang', 'quadri', 'angulo', 'perime', 'area', 'volume', 'simetr', 'plano', 'cartes', 'circun', 'semelh', 'pitago'],
    estatistica: ['estati', 'probab', 'grafic', 'tabela', 'media', 'median', 'moda', 'amostr', 'evento', 'chance', 'frequen'],
    numeros_inteiros: ['inteir', 'negati', 'positi', 'modulo', 'oposto', 'simetr', 'reta', 'ordena'],
    divisibilidade: ['multipl', 'diviso', 'primos', 'compos', 'fatora', 'mmc', 'mdc', 'criter'],
  };
  function familiasDoTexto(texto) {
    const r = radicais(texto);
    const out = new Set();
    Object.keys(FAMILIAS_SEMANTICAS).forEach((fam) => {
      if (FAMILIAS_SEMANTICAS[fam].some((tok) => {
        for (const w of r) { if (w.startsWith(tok.slice(0, 5)) || tok.startsWith(w.slice(0, 5))) return true; }
        return false;
      })) out.add(fam);
    });
    return out;
  }

  function limiteAulas(objs, maxAulas) {
    const n = Number(maxAulas);
    if (Number.isFinite(n) && n > 0) return Math.floor(n);
    const total = Array.isArray(objs) ? objs.length : Number(objs) || 0;
    return Math.max(3, Math.ceil(total * 1.5));
  }

  function duracaoAula(minutosPorAula) {
    const n = Number(minutosPorAula);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 50;
  }

  function objetivosDoBimestre(curr, ano, bimestre) {
    const lista = (curr && curr.objetivos) || [];
    return lista.filter((o) => Number(o.ano) === Number(ano) && (o.bimestres || [o.bimestre]).includes(Number(bimestre)));
  }

  /* Indica possíveis agrupamentos de objetivos que compartilham habilidade BNCC.
     IMPORTANTE: compartilhar habilidade BNCC gera apenas indicação de possível agrupamento,
     nunca conclusão automática de equivalência didática. Avalia proximidade conceitual,
     pré-requisitos, progressão, procedimentos e objetivos. */
  function agregar(objs) {
    const lista = Array.isArray(objs) ? objs : [];
    const pai = lista.map((_, i) => i);
    const raiz = (i) => (pai[i] === i ? i : (pai[i] = raiz(pai[i])));
    const porCodigo = new Map();
    lista.forEach((o, i) => (o.bnccCodigos || []).forEach((c) => {
      if (porCodigo.has(c)) pai[raiz(i)] = raiz(porCodigo.get(c)); else porCodigo.set(c, i);
    }));
    const grupos = new Map();
    lista.forEach((o, i) => { const r = raiz(i); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(o); });
    return Array.from(grupos.values()).map((g) => {
      const bnccContagem = new Map();
      g.forEach((o) => (o.bnccCodigos || []).forEach((c) => bnccContagem.set(c, (bnccContagem.get(c) || 0) + 1)));
      const habilidadesComuns = Array.from(bnccContagem.entries()).filter((e) => e[1] > 1).map((e) => e[0]);

      const radsPorObj = g.map((o) => radicais([o.descricao].concat((o.dimensoes || []).map((d) => d.descricao || '')).join(' ')));
      const uniao = new Set();
      radsPorObj.forEach((s) => s.forEach((w) => uniao.add(w)));
      const intersecao = g.length > 1
        ? Array.from(radsPorObj[0]).filter((w) => radsPorObj.slice(1).every((s) => s.has(w)))
        : Array.from(radsPorObj[0] || []);
      const jaccard = uniao.size ? Number((intersecao.length / uniao.size).toFixed(2)) : 0;
      const nivelProximidade = g.length <= 1 ? 'unico' : (jaccard >= 0.35 || intersecao.length >= 3) ? 'alta' : (jaccard >= 0.15 || intersecao.length >= 1) ? 'media' : 'baixa';

      const procedimentosPorObjetivo = g.map((o) => ({
        objetivoId: o.id,
        procedimentos: extrairProcedimentos([o.descricao].concat((o.dimensoes || []).map((d) => d.descricao || '')).join(' ')),
      }));
      const procSets = procedimentosPorObjetivo.map((x) => new Set(x.procedimentos));
      const procComuns = g.length > 1
        ? Array.from(procSets[0]).filter((p) => procSets.slice(1).every((s) => s.has(p)))
        : Array.from(procSets[0] || []);
      const procedimentosDistintos = g.length > 1 && procSets.some((s) => s.size > procComuns.length);

      const preRequisitos = g.flatMap((o) => (Array.isArray(o.preRequisitos) ? o.preRequisitos : []).map((pr) => ({ objetivoId: o.id, preRequisito: pr })));
      const dimensoesPorObjetivo = g.map((o) => ({
        objetivoId: o.id,
        totalDimensoes: Array.isArray(o.dimensoes) ? o.dimensoes.length : 0,
      }));
      const totalDimensoes = dimensoesPorObjetivo.reduce((acc, x) => acc + x.totalDimensoes, 0);

      let notaDidatica = 'Objetivo isolado neste bimestre; planejar progressão própria.';
      if (g.length > 1) {
        const alertas = [];
        if (nivelProximidade === 'baixa') alertas.push('baixa proximidade conceitual lexical');
        if (procedimentosDistintos) alertas.push('procedimentos cognitivos distintos entre os objetivos');
        if (totalDimensoes >= 6) alertas.push('alta carga de dimensões curriculares (' + totalDimensoes + ')');
        if (preRequisitos.length) alertas.push('pré-requisitos explícitos a respeitar na sequência');
        notaDidatica = 'Indicação de possível agrupamento por compartilharem ' + (habilidadesComuns.join(', ') || 'habilidade BNCC') +
          '. Não equivale a equivalência didática automática; requer validação docente' +
          (alertas.length ? ' (atenção: ' + alertas.join('; ') + ').' : '.');
      }

      return {
        objetivos: g.map((o) => o.id),
        bnccCodigos: Array.from(new Set(g.flatMap((o) => o.bnccCodigos || []))),
        descricoes: g.map((o) => o.descricao),
        agregado: g.length > 1,
        tipoIndicacao: g.length > 1 ? 'possivel_agrupamento' : 'objetivo_isolado',
        equivalenciaDidaticaAutomatica: false,
        requerValidacaoDocente: true,
        criteriosAnalise: {
          habilidadesComuns,
          proximidadeConceitual: { nivel: nivelProximidade, radicaisComuns: intersecao, indiceJaccard: jaccard },
          preRequisitos: { registrados: preRequisitos, alertaProgressao: g.length > 1 ? 'Verifique se um objetivo é pré-requisito conceitual do outro antes de reuni-los na mesma aula.' : null },
          progressao: { ordemIds: g.map((o) => o.id), dimensoesPorObjetivo, totalDimensoes },
          procedimentos: { porObjetivo: procedimentosPorObjetivo, comuns: procComuns, procedimentosDistintos },
          notaDidatica,
        },
      };
    });
  }

  /* Mapa das fontes: classifica cada correspondência em 'lexical', 'semantica', 'inferencia' ou 'sem_evidencia'.
     NUNCA marca correspondência como confirmada sem validação do professor.
     Preserva separadamente: Guia do Currículo Priorizado, Habilidades BNCC, Conteúdo da apostila/fontes,
     Complementações propostas e Divergências documentais. */
  function mapaFontes(objs, fontes) {
    const listaObjs = Array.isArray(objs) ? objs : [];
    const listaFontes = normalizarFontes(fontes);
    const alvo = listaObjs.map((o) => {
      const txt = [o.descricao].concat((o.dimensoes || []).map((d) => d.descricao || '')).join(' ');
      return {
        id: o.id,
        codigos: (o.bnccCodigos || []).map((c) => strip(c)),
        rad: radicais(txt),
        fams: familiasDoTexto(txt),
      };
    });
    const cobertura = new Map(listaObjs.map((o) => [o.id, []]));
    const foraDoGuia = [];
    const conteudoApostila = [];

    listaFontes.forEach((f) => {
      String(f.sumario || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 3).forEach((linha) => {
        const rl = radicais(linha);
        const fl = familiasDoTexto(linha);
        const lStrip = strip(linha);
        let melhor = null, melhorScore = 0, melhorTipo = 'sem_evidencia', melhorRads = [], melhorFams = [];

        alvo.forEach((a) => {
          const radComuns = [];
          rl.forEach((r) => { if (a.rad.has(r)) radComuns.push(r); });
          const famComuns = [];
          fl.forEach((fm) => { if (a.fams.has(fm)) famComuns.push(fm); });
          const temCodigoBncc = a.codigos.some((c) => c && lStrip.includes(c));

          let tipo = 'sem_evidencia';
          let score = 0;
          if (temCodigoBncc || radComuns.length >= 2) {
            tipo = 'lexical';
            score = (temCodigoBncc ? 10 : 0) + radComuns.length * 3 + famComuns.length;
          } else if (radComuns.length === 1 && famComuns.length >= 1) {
            tipo = 'semantica';
            score = 4 + famComuns.length;
          } else if (famComuns.length >= 1) {
            tipo = 'semantica';
            score = 2 + famComuns.length;
          } else if (radComuns.length === 1) {
            tipo = 'inferencia';
            score = 1;
          }

          if (score > melhorScore) {
            melhorScore = score;
            melhor = a.id;
            melhorTipo = tipo;
            melhorRads = radComuns;
            melhorFams = famComuns;
          }
        });

        if (melhor && melhorTipo !== 'sem_evidencia') {
          const item = {
            fonte: f.nome,
            fonteId: f.id,
            tipoFonte: f.tipo,
            linha,
            tipoCorrespondencia: melhorTipo,
            radicaisComuns: melhorRads,
            familiasSemanticas: melhorFams,
            confirmadoPeloProfessor: false,
            statusValidacao: 'aguardando_validacao_docente',
          };
          cobertura.get(melhor).push(item);
          conteudoApostila.push(Object.assign({ objetivoSugerido: melhor }, item));
        } else {
          const itemFora = {
            fonte: f.nome,
            fonteId: f.id,
            tipoFonte: f.tipo,
            linha,
            tipoCorrespondencia: 'sem_evidencia',
            confirmadoPeloProfessor: false,
            statusValidacao: 'aguardando_validacao_docente',
          };
          foraDoGuia.push(itemFora);
          conteudoApostila.push(Object.assign({ objetivoSugerido: null }, itemFora));
        }
      });
    });

    const porObjetivo = listaObjs.map((o) => {
      const ocs = cobertura.get(o.id) || [];
      const resumoTipos = { lexical: 0, semantica: 0, inferencia: 0 };
      ocs.forEach((c) => { if (resumoTipos[c.tipoCorrespondencia] != null) resumoTipos[c.tipoCorrespondencia]++; });
      return {
        objetivoId: o.id,
        descricao: o.descricao,
        bnccCodigos: o.bnccCodigos || [],
        ocorrencias: ocs,
        tipoCorrespondenciaPredominante: !ocs.length ? 'sem_evidencia' : resumoTipos.lexical ? 'lexical' : resumoTipos.semantica ? 'semantica' : 'inferencia',
        resumoTipos,
        confirmadoPeloProfessor: false,
      };
    });

    const semFonte = listaObjs.filter((o) => !cobertura.get(o.id).length).map((o) => o.id);

    const bnccMap = new Map();
    listaObjs.forEach((o) => (o.bnccCodigos || []).forEach((c) => {
      if (!bnccMap.has(c)) bnccMap.set(c, []);
      bnccMap.get(c).push(o.id);
    }));

    const complementacoesPropostas = [];
    semFonte.forEach((id) => {
      const o = listaObjs.find((x) => x.id === id);
      complementacoesPropostas.push({
        tipo: 'lacuna_sem_evidencia_nas_fontes',
        objetivoId: id,
        descricao: o ? o.descricao : '',
        sugestao: 'Objetivo presente no Guia do Currículo Priorizado sem evidência nos sumários cadastrados; requer complementação didática ou nova fonte.',
        confirmadoPeloProfessor: false,
      });
    });
    porObjetivo.forEach((po) => {
      if (po.ocorrencias.length && po.tipoCorrespondenciaPredominante === 'inferencia') {
        complementacoesPropostas.push({
          tipo: 'revisao_inferencia_fraca',
          objetivoId: po.objetivoId,
          descricao: po.descricao,
          sugestao: 'Correspondência apenas por inferência lexical fraca; conferir se a fonte realmente cobre o objetivo ou se há necessidade de complementação.',
          confirmadoPeloProfessor: false,
        });
      }
    });

    const divergenciasDocumentais = [
      ...foraDoGuia.map((f) => ({
        tipo: 'topico_na_fonte_fora_do_guia',
        fonte: f.fonte,
        linha: f.linha,
        detalhe: 'Tópico presente na fonte cadastrada sem evidência de correspondência com os objetivos deste bimestre no Guia.',
      })),
      ...semFonte.map((id) => ({
        tipo: 'objetivo_do_guia_ausente_nas_fontes',
        objetivoId: id,
        detalhe: 'Objetivo previsto no Guia do Currículo Priorizado sem correspondência encontrada nos sumários das fontes.',
      })),
    ];

    return {
      porObjetivo,
      foraDoGuia,
      semFonte,
      confirmadoPeloProfessor: false,
      separacaoDocumental: {
        guiaCurriculoPriorizado: listaObjs.map((o) => ({
          objetivoId: o.id,
          descricao: o.descricao,
          ano: o.ano,
          bimestres: o.bimestres || (o.bimestre != null ? [o.bimestre] : []),
          dimensoes: Array.isArray(o.dimensoes) ? o.dimensoes.map((d) => ({ id: d.id, descricao: d.descricao })) : [],
        })),
        habilidadesBncc: Array.from(bnccMap.entries()).map(([codigo, objetivoIds]) => ({ codigo, objetivoIds })),
        conteudoApostila,
        complementacoesPropostas,
        divergenciasDocumentais,
      },
    };
  }

  function normalizarFontes(fontes) {
    return (Array.isArray(fontes) ? fontes : []).map((f, i) => ({
      id: (f && f.id) ? String(f.id) : ('F' + (i + 1)),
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
    const maxAulas = limiteAulas(objs, opts.maxAulas);
    const min = duracaoAula(opts.minutosPorAula);
    const L = [];
    L.push('Você é um planejador pedagógico de Matemática. Monte o PLANO DO BIMESTRE em JSON no contrato ' + SCHEMA + ', para o ' + (ANOS[opts.ano] || ('ano ' + opts.ano)) + ', ' + opts.bimestre + 'º bimestre, com no máximo ' + maxAulas + ' aulas de ' + min + ' minutos.');
    L.push('Versão curricular: ' + (opts.versaoCurricular || 'não informada') + '. Use somente os objetivos listados abaixo (ids OBJ) e seus códigos BNCC exatos. Não invente objetivos, códigos BNCC nem páginas.');
    L.push('\nOBJETIVOS DO BIMESTRE (Currículo Priorizado SP 2027):');
    objs.forEach((o) => L.push('- ' + o.id + ' [' + (o.bnccCodigos || []).join(', ') + ']: ' + o.descricao));
    const agr = grupos.filter((g) => g.agregado);
    if (agr.length) {
      L.push('\nINDICAÇÕES DE POSSÍVEL AGRUPAMENTO POR HABILIDADE BNCC (não implica equivalência didática automática; avalie proximidade conceitual, pré-requisitos, progressão e procedimentos antes de fundir):');
      agr.forEach((g) => L.push('- ' + g.objetivos.join(' + ') + ' (BNCC ' + g.bnccCodigos.join(', ') + '; proximidade: ' + g.criteriosAnalise.proximidadeConceitual.nivel + ')'));
    }
    if (fontes.length) {
      L.push('\nFONTES QUE O PROFESSOR ANEXA NA CONVERSA (leia os anexos; preserve separadamente Guia, BNCC, conteúdo da apostila/fontes, complementações propostas e divergências documentais; sem copiar trechos longos):');
      fontes.forEach((f) => L.push('- ' + f.id + ' · ' + ROTULO_FONTE[f.tipo] + ': ' + f.nome));
    }
    L.push('\nCRITÉRIOS DO PLANO:');
    L.push('1. Menos aulas e mais eficientes: só junte objetivos quando houver coerência conceitual, de pré-requisitos e de procedimentos, explicando cada fusão em "fusao.justificativa". Toda aula cobre pelo menos um objetivo, traz os códigos BNCC exatos dos seus objetivos vinculados, e todo objetivo precisa aparecer em alguma aula.');
    L.push('2. Duração obrigatória: mantenha "minutosPorAula": ' + min + ' (e, se informar duração por aula, respeite exatamente ' + min + ' minutos) e respeite o limite máximo de ' + maxAulas + ' aulas.');
    L.push('3. Fundamente cada aula em pelo menos uma metodologia com referência verificável (autores, título, ano). Panorama a considerar: ' + METODOLOGIAS_REFERENCIA.map((x) => x[0] + ' (' + x[1] + ')').join('; ') + '. Só cite o que você conhece com segurança; marque "verificado": false quando não tiver certeza da referência.');
    L.push('4. Use metodologias ativas e o Desenho Universal para a Aprendizagem 3.0 (CAST): em cada aula, descreva a ação de engajamento, de representação e de ação e expressão.');
    L.push('5. Cada aula traz: título, objetivos, habilidades BNCC exatas dos objetivos vinculados, atividade central, avaliação formativa, fontes usadas (ids F) e, quando houver, onde buscar exercícios nos livros anexados (capítulo e tipo de exercício, sem copiar enunciados).');
    L.push('6. Em "lacunas", liste o que as fontes não cobrem e o que você não conseguiu confirmar. Nunca preencha lacuna com invenção.');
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
    try {
      const parsed = JSON.parse(t.slice(i, j + 1));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, error: 'JSON inválido: o plano deve ser um objeto.' };
      return { ok: true, data: parsed };
    } catch (e) { return { ok: false, error: 'JSON inválido: ' + e.message }; }
  }

  function validarPlano(plano, ctx) {
    ctx = ctx || {};
    const bloq = [], avisos = [];
    const objs = Array.isArray(ctx.objetivos) ? ctx.objetivos : [];
    const objPorId = new Map(objs.map((o) => [o.id, o]));
    const ids = new Set(objs.map((o) => o.id));
    if (!plano || typeof plano !== 'object' || Array.isArray(plano)) {
      return {
        ok: false,
        bloqueantes: ['O plano precisa ser um objeto JSON válido no contrato ' + SCHEMA + '.'],
        avisos: [],
        resumo: { aulas: 0, minutos: 0, objetivosCobertos: 0, objetivosTotal: objs.length, sobreposicoes: [], limiteAulas: limiteAulas(objs, ctx.maxAulas) },
      };
    }
    if (plano.schema !== SCHEMA) bloq.push('O campo schema precisa ser ' + SCHEMA + '.');
    const aulas = Array.isArray(plano.aulas) ? plano.aulas : [];
    if (!aulas.length) bloq.push('O plano não traz aulas.');
    const mets = new Map((Array.isArray(plano.metodologias) ? plano.metodologias : []).filter((m) => m && typeof m === 'object' && m.id).map((m) => [m.id, m]));
    const coberto = new Map();
    const numeros = new Set();

    const minEsperado = (ctx.minutosPorAula !== undefined && ctx.minutosPorAula !== null && ctx.minutosPorAula !== '')
      ? duracaoAula(ctx.minutosPorAula)
      : 0;
    const minPlano = Number(plano.minutosPorAula);
    if (!Number.isFinite(minPlano) || minPlano <= 0) {
      bloq.push('O campo "minutosPorAula" precisa ser um número positivo.');
    } else if (minEsperado && minPlano !== minEsperado) {
      bloq.push('Duração divergente: o plano informa ' + minPlano + ' minutos por aula, mas o solicitado foi ' + minEsperado + ' minutos.');
    }

    aulas.forEach((a, i) => {
      if (!a || typeof a !== 'object' || Array.isArray(a)) {
        bloq.push('Aula ' + (i + 1) + ': item malformado (deve ser um objeto).');
        return;
      }
      const nome = 'Aula ' + (a.numero != null ? a.numero : i + 1);
      if (numeros.has(a.numero)) bloq.push(nome + ': número de aula repetido.');
      numeros.add(a.numero);
      if (!String(a.titulo || '').trim()) bloq.push(nome + ': falta o título.');

      const minAulaRaw = a.minutos != null ? a.minutos : a.duracaoMinutos != null ? a.duracaoMinutos : a.minutosPorAula != null ? a.minutosPorAula : null;
      if (minAulaRaw !== null) {
        const minAula = Number(minAulaRaw);
        if (!Number.isFinite(minAula) || minAula <= 0) {
          bloq.push(nome + ': duração da aula inválida.');
        } else if (minEsperado && minAula !== minEsperado) {
          bloq.push(nome + ': duração de ' + minAula + ' min diverge dos ' + minEsperado + ' min solicitados.');
        } else if (!minEsperado && Number.isFinite(minPlano) && minPlano > 0 && minAula !== minPlano) {
          bloq.push(nome + ': duração de ' + minAula + ' min diverge de minutosPorAula (' + minPlano + ' min).');
        }
      }

      const lista = Array.isArray(a.objetivos) ? a.objetivos : [];
      if (!lista.length) bloq.push(nome + ': nenhum objetivo vinculado.');
      const validObjs = [];
      lista.forEach((id) => {
        if (ids.size && !ids.has(id)) bloq.push(nome + ': objetivo ' + id + ' não pertence ao bimestre escolhido.');
        else {
          coberto.set(id, (coberto.get(id) || 0) + 1);
          if (objPorId.has(id)) validObjs.push(objPorId.get(id));
        }
      });

      /* Achado 1 (PR 76): validar bnccCodigos da aula contra os códigos dos objetivos efetivamente vinculados */
      if (ids.size && validObjs.length) {
        const esperados = new Set(validObjs.flatMap((o) => (Array.isArray(o.bnccCodigos) ? o.bnccCodigos : []).map((c) => String(c || '').trim()).filter(Boolean)));
        const informados = Array.isArray(a.bnccCodigos) ? a.bnccCodigos.map((c) => String(c || '').trim()).filter(Boolean) : [];
        const infSet = new Set(informados);
        if (esperados.size) {
          if (!informados.length) {
            bloq.push(nome + ': faltam os códigos BNCC compatíveis com os objetivos vinculados (' + Array.from(esperados).join(', ') + ').');
          } else {
            informados.forEach((c) => {
              if (!esperados.has(c)) {
                bloq.push(nome + ': código BNCC ' + c + ' não corresponde aos objetivos vinculados (' + Array.from(esperados).join(', ') + ').');
              }
            });
            const faltando = Array.from(esperados).filter((c) => !infSet.has(c));
            if (faltando.length) {
              bloq.push(nome + ': códigos BNCC ausentes para os objetivos vinculados (' + faltando.join(', ') + ').');
            }
          }
        } else if (informados.length) {
          bloq.push(nome + ': códigos BNCC informados (' + informados.join(', ') + ') sem correspondência nos objetivos vinculados.');
        }
      }

      const ms = Array.isArray(a.metodologias) ? a.metodologias : [];
      if (!ms.length) bloq.push(nome + ': sem metodologia fundamentada.');
      ms.forEach((id) => {
        const m = mets.get(id);
        if (!m) bloq.push(nome + ': metodologia ' + id + ' não está descrita em "metodologias".');
        else if (!(Array.isArray(m.referencias) && m.referencias.length)) bloq.push(nome + ': a metodologia ' + id + ' não tem referência.');
        else if (m.verificado !== true) avisos.push(nome + ': a referência de ' + id + ' (' + (m.pais || '') + ') não foi marcada como verificada. Confira antes de citar.');
      });
      const d = (a.dua && typeof a.dua === 'object') ? a.dua : {};
      ['engajamento', 'representacao', 'acaoExpressao'].forEach((k) => { if (!String(d[k] || '').trim()) avisos.push(nome + ': falta o princípio DUA "' + k + '".'); });
      if (!String(a.avaliacaoFormativa || '').trim()) avisos.push(nome + ': falta avaliação formativa.');
      if (lista.length > 1 && !(a.fusao && String(a.fusao.justificativa || '').trim())) avisos.push(nome + ': junta ' + lista.length + ' objetivos sem justificar a fusão.');
      (Array.isArray(a.fontesUsadas) ? a.fontesUsadas : []).forEach((f) => { if (ctx.fontes && ctx.fontes.length && !ctx.fontes.some((x) => x.id === f)) avisos.push(nome + ': fonte ' + f + ' não foi cadastrada.'); });
    });

    objs.forEach((o) => { if (!coberto.has(o.id)) bloq.push('Objetivo ' + o.id + ' não aparece em nenhuma aula.'); });

    /* Achado 2 (PR 76): aplicar o mesmo limite de aulas calculado e enviado no pedido, inclusive quando opcional em branco */
    const maxAulasEfetivo = (objs.length > 0 || (Number(ctx.maxAulas) > 0)) ? limiteAulas(objs, ctx.maxAulas) : 0;
    if (maxAulasEfetivo && aulas.length > maxAulasEfetivo) {
      bloq.push('O plano tem ' + aulas.length + ' aulas e o limite é ' + maxAulasEfetivo + '.');
    }

    if (!(Array.isArray(plano.lacunas))) avisos.push('Faltou o campo "lacunas" (use lista vazia se não houver).');
    const minVal = (Number.isFinite(minPlano) && minPlano > 0) ? minPlano : 0;
    return {
      ok: bloq.length === 0,
      bloqueantes: bloq,
      avisos,
      resumo: {
        aulas: aulas.length,
        limiteAulas: maxAulasEfetivo,
        minutosPorAula: minVal,
        minutosEsperados: minEsperado || minVal,
        minutos: minVal ? aulas.length * minVal : 0,
        objetivosCobertos: coberto.size,
        objetivosTotal: objs.length,
        sobreposicoes: Array.from(coberto.entries()).filter((e) => e[1] > 1).map((e) => e[0]),
      },
    };
  }

  return { SCHEMA, ANOS, TIPOS_FONTE, ROTULO_FONTE, METODOLOGIAS_REFERENCIA, radicais, limiteAulas, duracaoAula, objetivosDoBimestre, agregar, mapaFontes, normalizarFontes, buildPlanoRequest, parsePlano, validarPlano };
});
