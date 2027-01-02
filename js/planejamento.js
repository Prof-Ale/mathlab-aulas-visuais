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

  /* P0.1: código BNCC declarado em comum é correspondência DOCUMENTAL, não
     validação pedagógica do conteúdo nem homologação docente. O nome antigo
     confirmada_por_evidencia é mantido só como alias de leitura. */
  const CLASSIFICACAO_DOCUMENTAL = 'documental_por_codigo_declarado';
  const ALIAS_CLASSIFICACAO_LEGADA = { confirmada_por_evidencia: CLASSIFICACAO_DOCUMENTAL };
  const CLASSIFICACAO_EPISTEMOLOGICA = {
    documental_por_codigo_declarado: 'Documental por código BNCC declarado (validação pedagógica pendente)',
    confirmada_por_evidencia: 'Documental por código BNCC declarado (validação pedagógica pendente)',
    parcialmente_sustentada: 'Parcialmente sustentada (validação pedagógica pendente)',
    inconclusivo: 'Inconclusivo',
    divergente: 'Divergente',
    ausencia_de_referencia: 'Ausência de referência'
  };
  function normalizarClassificacao(cls) {
    return ALIAS_CLASSIFICACAO_LEGADA[cls] || cls || 'inconclusivo';
  }
  /* Origem do bimestre com força documental distinta:
     declarado na seção > derivado do volume oficial SEDUC > não verificável. */
  function normalizarBimestreOrigem(ref) {
    const bim = ref && ref.bimestreDeclarado != null && ref.bimestreDeclarado !== '' ? Number(ref.bimestreDeclarado) : null;
    const origem = ref && ref.bimestreOrigem;
    if (origem === 'secao' || origem === 'declarado_na_secao') return 'declarado_na_secao';
    if (origem === 'volume_declarado' || origem === 'derivado_volume_oficial') return 'derivado_volume_oficial';
    if (bim == null) return 'nao_verificavel';
    return 'origem_nao_registrada';
  }
  const ROTULO_BIMESTRE_ORIGEM = {
    declarado_na_secao: 'declarado na seção',
    derivado_volume_oficial: 'derivado do volume oficial SEDUC (não declarado na seção)',
    nao_verificavel: 'não verificável (bimestre não declarado)',
    origem_nao_registrada: 'origem não registrada (força documental não verificável)'
  };
  function motivosPendenciaDocente(cor) {
    const motivos = [];
    const cls = normalizarClassificacao(cor && cor.classificacao);
    const validada = Boolean(validacaoDocenteCompleta(cor, cor && cor.codigoObjetivo));
    if (cls === CLASSIFICACAO_DOCUMENTAL && !validada) motivos.push('correspondência apenas documental por código BNCC declarado; validação pedagógica do conteúdo pendente');
    else if (cls === 'parcialmente_sustentada' && !validada) motivos.push('evidência parcial/lexical; validação pedagógica pendente');
    else if (!validada) motivos.push('classificação ' + cls + '; sem confirmação docente');
    if (cor && cor.conflitoBncc) motivos.push('conflito entre códigos BNCC declarados e objetivo');
    if (cor && cor.divergenciaSequencia) motivos.push('divergência de sequência/bimestre: antecipar ou retomar é decisão docente');
    const origem = cor && cor.bimestreOrigemNormalizada;
    if ((cor && cor.sequenciaNaoVerificavel) || origem === 'nao_verificavel') motivos.push('bimestre não declarado/não verificável');
    else if (origem === 'origem_nao_registrada') motivos.push('origem do bimestre não registrada; força documental não verificável');
    else if (origem === 'derivado_volume_oficial') motivos.push('bimestre derivado do volume oficial, não declarado na seção');
    if (cor && cor.conflitoMetadados) motivos.push('conflito de metadados entre duplicatas da mesma referência');
    return motivos;
  }

  /* Política de supressão da busca em outros volumes (revisão PR #105/#106):
     correspondência documental — inclusive via alias legado
     confirmada_por_evidencia — NUNCA suprime a busca por alternativas.
     Validação docente é decisão humana sobre UMA referência identificada
     sem ambiguidade (objetivo + obra + volume + seção): suprime apenas a
     busca daquela referência exata, nunca a do objetivo inteiro nem a de
     outras referências (mesma obra/seção em outro volume continua pendente
     e buscável). Ausência de volume nunca é correspondência genérica. */
  const PLACEHOLDERS_IDENTIDADE = new Set(['Não informado', 'Obra completa (sem seção específica)', 'Nenhuma seção correspondente encontrada', 'Biblioteca MRD não selecionada']);
  function campoIdentidade(v) {
    if (v == null) return null;
    const t = String(v).trim();
    return t && !PLACEHOLDERS_IDENTIDADE.has(t) ? t : null;
  }
  function identidadeReferencia(v) {
    if (!v || typeof v !== 'object') return null;
    const id = {
      codigoObjetivo: campoIdentidade(v.codigoObjetivo || v.objetivoId),
      obra: campoIdentidade(v.obra),
      volume: campoIdentidade(v.volume),
      secao: campoIdentidade(v.secao)
    };
    return id.codigoObjetivo && id.obra && id.volume && id.secao ? id : null;
  }
  function chaveIdentidadeReferencia(v) {
    const id = identidadeReferencia(v);
    return id ? JSON.stringify([id.codigoObjetivo, id.obra, id.volume, id.secao]) : null;
  }
  /* Referências (não objetivos) com validação docente registrada no cruzamento. */
  function referenciasComValidacaoDocente(cruzamento) {
    const porObjetivo = cruzamento && Array.isArray(cruzamento.porObjetivo) ? cruzamento.porObjetivo : [];
    const out = [];
    porObjetivo.forEach((po) => (po.correspondencias || []).forEach((c) => {
      const v = validacaoDocenteCompleta(c, po.codigoObjetivo || c.codigoObjetivo);
      if (!v) return;
      const id = identidadeReferencia(v);
      out.push(Object.assign({}, id, { chave: chaveIdentidadeReferencia(id) }));
    }));
    return out;
  }

  /* Registro de validação docente (evolução pós-PR #105): decisão humana
     explícita, com quem/quando/justificativa obrigatória e identificação
     inequívoca da referência. Nunca presumida da classificação documental
     nem do alias legado; registros legados incompletos (sem volume, obra
     ou seção) não são promovidos a validação válida. Funções puras: a
     persistência (localStorage) vive na interface. */
  function normalizarValidacoesDocentes(lista) {
    return (Array.isArray(lista) ? lista : [])
      .map((v) => {
        const id = identidadeReferencia(v);
        if (!id) return null;
        return Object.assign({}, id, {
          validadoPor: String(v.validadoPor || '').trim(),
          validadoEm: v.validadoEm || null,
          justificativa: String(v.justificativa || '').trim()
        });
      })
      .filter((v) => v && v.validadoPor && v.justificativa);
  }
  function mesmaValidacao(a, b) {
    const ca = chaveIdentidadeReferencia(a);
    return Boolean(ca) && ca === chaveIdentidadeReferencia(b);
  }
  /* Validação completa numa correspondência: flag sozinha não basta.
     Cruzamentos/snapshots legados podem trazer validacaoDocenteRegistrada
     sem quem/justificativa ou com identidade divergente — isso NÃO é
     validação, não suprime busca e não vai à IA como decisão humana. */
  function validacaoDocenteCompleta(cor, codigoObjetivo) {
    if (!cor || cor.validacaoDocenteRegistrada !== true) return null;
    const id = identidadeReferencia({ codigoObjetivo: codigoObjetivo || cor.codigoObjetivo, obra: cor.obra, volume: cor.volume, secao: cor.secao });
    const v = cor.validacaoDocente;
    if (!id || !v || typeof v !== 'object') return null;
    const idV = identidadeReferencia(v);
    if (!idV || !mesmaValidacao(id, idV)) return null;
    const norm = normalizarValidacoesDocentes([v])[0];
    return norm || null;
  }
  function registrarValidacaoDocente(lista, registro) {
    const reg = normalizarValidacoesDocentes([registro])[0];
    if (!reg) return { ok: false, error: 'Validação docente exige identificação completa da referência (objetivo, obra, volume e seção), nome do professor e justificativa.' };
    const atual = normalizarValidacoesDocentes(lista).filter((v) => !mesmaValidacao(v, reg));
    return { ok: true, validacoes: atual.concat([Object.assign({}, reg, { validadoEm: reg.validadoEm || new Date().toISOString() })]) };
  }
  function revogarValidacaoDocente(lista, alvo) {
    /* Revogação só atinge a referência exata; alvo incompleto não revoga nada. */
    if (!identidadeReferencia(alvo)) return normalizarValidacoesDocentes(lista);
    return normalizarValidacoesDocentes(lista).filter((v) => !mesmaValidacao(v, alvo));
  }

  function formatarPaginasRef(pages) {
    if (!pages || typeof pages !== 'object') return 'Não informado';
    if (pages.start == null && pages.end == null) return 'Não informado';
    if (pages.start != null && pages.end != null && pages.end !== pages.start) return 'p. ' + pages.start + ' a ' + pages.end;
    return 'p. ' + (pages.start != null ? pages.start : pages.end);
  }

  /* Cruzamento MRD x Currículo: conteúdo e sequência são dimensões independentes.
     Referência exata BNCC sustenta conteúdo mesmo quando o bimestre é ausente ou diferente.
     Evidência lexical nunca usa o título bibliográfico da obra. */
  function cruzarObjetivosComMrd(objs, mrdRefs, opts) {
    const o = opts || {};
    const listaObjs = Array.isArray(objs) ? objs : [];
    const entrada = Array.isArray(mrdRefs) ? mrdRefs.filter((r) => r && typeof r === 'object') : [];
    const chaveRef = (r) => [r.workId || r.id || '', r.sectionTitle || '', r.title || '', r.pages && r.pages.start || '', r.pages && r.pages.end || ''].join('|');
    const refs = [];
    const indicePorChave = new Map();
    const referenciasDuplicadas = [];
    const conflitosMetadadosDuplicadas = [];
    /* P1.2: duplicata só é descartada se os metadados curriculares concordarem.
       BNCC/bimestre/origem/volume divergentes = conflito preservado e sinalizado,
       nunca perda silenciosa de uma das versões. */
    const assinaturaMetadados = (r) => JSON.stringify({
      bncc: (Array.isArray(r.declaredSkills) ? r.declaredSkills.map((c) => String(c).trim().toUpperCase()).sort() : []),
      bimestre: r.bimestreDeclarado != null && r.bimestreDeclarado !== '' ? Number(r.bimestreDeclarado) : null,
      bimestreOrigem: normalizarBimestreOrigem(r),
      volume: r.volume || null
    });
    entrada.forEach((r, indiceOriginal) => {
      const chave = chaveRef(r);
      if (indicePorChave.has(chave)) {
        const registroMantida = indicePorChave.get(chave);
        const mantida = entrada[registroMantida.indiceOriginal];
        const camposDivergentes = [];
        const a = JSON.parse(assinaturaMetadados(mantida)), b = JSON.parse(assinaturaMetadados(r));
        if (JSON.stringify(a.bncc) !== JSON.stringify(b.bncc)) camposDivergentes.push('habilidadesBnccDeclaradas');
        if (a.bimestre !== b.bimestre) camposDivergentes.push('bimestreDeclarado');
        if (a.bimestreOrigem !== b.bimestreOrigem) camposDivergentes.push('bimestreOrigem');
        if (a.volume !== b.volume) camposDivergentes.push('volume');
        if (camposDivergentes.length) {
          /* P1.2 complementar: AMBAS as versões recebem a identificação
             rastreável do MESMO conflito (id compartilhado), preservando
             metadados originais; sinalizar só a segunda não basta. */
          const conflitoId = 'conflito-metadados-duplicata-' + registroMantida.indiceOriginal + '-' + indiceOriginal;
          const conflito = { conflitoId, indicesOriginais: [registroMantida.indiceOriginal, indiceOriginal], indiceOriginal, indiceMantido: registroMantida.indiceOriginal, chave, conflitoMetadados: true, camposDivergentes, mantidasAmbas: true, motivo: 'Mesma referência com metadados curriculares divergentes (' + camposDivergentes.join(', ') + '); ambas as versões preservadas para decisão docente, nenhuma descartada.' };
          referenciasDuplicadas.push(conflito);
          conflitosMetadadosDuplicadas.push(conflito);
          const primeira = refs[registroMantida.posicaoRefs];
          refs[registroMantida.posicaoRefs] = Object.assign({}, primeira, {
            conflitoMetadadosDuplicata: Array.from(new Set([].concat(primeira.conflitoMetadadosDuplicata || [], camposDivergentes))),
            conflitoMetadadosId: primeira.conflitoMetadadosId || conflitoId,
            conflitoMetadadosIds: Array.from(new Set([].concat(primeira.conflitoMetadadosIds || [], [conflitoId])))
          });
          refs.push(Object.assign({}, r, {
            conflitoMetadadosDuplicata: camposDivergentes.slice(),
            conflitoMetadadosId: conflitoId,
            conflitoMetadadosIds: [conflitoId]
          }));
          return;
        }
        referenciasDuplicadas.push({ indiceOriginal, indiceMantido: registroMantida.indiceOriginal, chave, conflitoMetadados: false, motivo: 'Referência repetida na entrada com metadados concordantes; mantida uma única ocorrência no cruzamento.' });
        return;
      }
      indicePorChave.set(chave, { indiceOriginal, posicaoRefs: refs.length });
      refs.push(r);
    });
    const bimSolicitado = o.bimestre != null && o.bimestre !== '' ? Number(o.bimestre) : null;
    /* Validação docente só existe se explicitamente registrada em
       opts.validacoesDocentes com identidade completa
       { codigoObjetivo, obra, volume, secao }. Ausência = pendente (false);
       nunca presumida da classificação nem casada genericamente. */
    const validacoesDocentes = normalizarValidacoesDocentes(o.validacoesDocentes);
    const validacaoDocenteDe = (objId, ref) => {
      const chave = chaveIdentidadeReferencia({ codigoObjetivo: objId, obra: ref.title, volume: ref.volume, secao: ref.sectionTitle });
      return chave ? (validacoesDocentes.find((v) => mesmaValidacao(v, { codigoObjetivo: objId, obra: ref.title, volume: ref.volume, secao: ref.sectionTitle })) || null) : null;
    };
    const temValidacaoDocente = (objId, ref) => Boolean(validacaoDocenteDe(objId, ref));
    const metadadosAusentes = [];
    const metadadosAusentesDetalhes = [];
    const seenAusentes = new Set();
    const addAusente = (chave, msg, detalhe) => { if (!seenAusentes.has(chave)) { seenAusentes.add(chave); metadadosAusentes.push(msg); metadadosAusentesDetalhes.push(Object.assign({ mensagem: msg }, detalhe || {})); } };
    refs.forEach((r) => {
      const rot = (r.title || 'Obra sem título') + (r.sectionTitle ? ' / ' + r.sectionTitle : '');
      const base = { obra: r.title || null, volume: r.volume || null, secao: r.sectionTitle || null };
      if (!r.volume) addAusente(rot + ':vol', rot + ': volume não informado no export.', Object.assign({ campo: 'volume' }, base));
      if (r.sectionTitle && (!r.pages || (r.pages.start == null && r.pages.end == null))) addAusente(rot + ':pag', rot + ': páginas não informadas.', Object.assign({ campo: 'paginas' }, base));
      if (r.bimestreDeclarado == null) addAusente(rot + ':bim', rot + ': bimestre não declarado pela obra.', Object.assign({ campo: 'bimestreDeclarado', bimestreOrigem: normalizarBimestreOrigem(r) }, base));
      else if (normalizarBimestreOrigem(r) === 'origem_nao_registrada') addAusente(rot + ':bimorigem', rot + ': origem do bimestre não registrada (seção ou volume oficial não distinguível).', Object.assign({ campo: 'bimestreOrigem', bimestreOrigem: 'origem_nao_registrada' }, base));
      if (!Array.isArray(r.declaredSkills) || !r.declaredSkills.length) addAusente(rot + ':bncc', rot + ': habilidades BNCC não declaradas na seção.', Object.assign({ campo: 'habilidadesBnccDeclaradas' }, base));
    });
    const secUsadas = new Set();
    const porObjetivo = [];
    const objetivosEmOutroBimestre = [];
    const divergenciasSequencia = [];
    const objetivosSemSecao = [];
    const relacoesInconclusivas = [];
    const referenciasSemEvidencia = [];
    const auditoriaPorRef = refs.map((r, indice) => ({ indice, referencia: chaveRef(r), obra: r.title || null, secao: r.sectionTitle || null, status: 'nao_avaliada', objetivosComEvidencia: [], objetivosSemEvidencia: [], motivos: [] }));
    const normCode = (v) => String(v || '').trim().toUpperCase();
    for (const obj of listaObjs) {
      const objBncc = Array.isArray(obj.bnccCodigos) ? obj.bnccCodigos : [];
      const codigosObj = objBncc.map(normCode).filter(Boolean);
      const textoObj = [obj.descricao || '', ...(Array.isArray(obj.dimensoes) ? obj.dimensoes.map((d) => d.descricao || '') : [])].join(' ');
      const radObj = radicais(textoObj);
      const famObj = familiasDoTexto(textoObj);
      const correspondencias = [];
      for (let ri = 0; ri < refs.length; ri++) {
        const ref = refs[ri];
        const secBncc = Array.isArray(ref.declaredSkills) ? ref.declaredSkills : [];
        const codigosSec = secBncc.map(normCode).filter(Boolean);
        const bnccComum = codigosObj.filter((c) => codigosSec.includes(c));
        const bnccIncompativel = codigosSec.length > 0 && codigosObj.length > 0 && bnccComum.length === 0;
        const textoSec = String(ref.sectionTitle || '');
        const radSec = radicais(textoSec);
        const famSec = familiasDoTexto(textoSec);
        const radComuns = Array.from(radObj).filter((w) => radSec.has(w));
        const famComuns = Array.from(famObj).filter((f) => famSec.has(f));
        const lexicalForte = radComuns.length >= 2 || (radComuns.length >= 1 && famComuns.length >= 1);
        const bimRef = ref.bimestreDeclarado != null && ref.bimestreDeclarado !== '' ? Number(ref.bimestreDeclarado) : null;
        const divBimestre = bimSolicitado != null && bimRef != null && bimRef !== bimSolicitado;
        const sequenciaNaoVerificavel = bimSolicitado != null && bimRef == null;
        const temEvidenciaConteudo = bnccComum.length > 0 || lexicalForte;
        if (!temEvidenciaConteudo) {
          const motivo = bnccIncompativel
            ? 'Código BNCC declarado na seção é incompatível com o objetivo e não há evidência lexical suficiente.'
            : 'Evidência insuficiente: não há BNCC exata nem limiar lexical/conceitual forte.';
          auditoriaPorRef[ri].objetivosSemEvidencia.push(obj.id);
          auditoriaPorRef[ri].motivos.push({ objetivo: obj.id, motivo, conflitoBncc: bnccIncompativel });
          let excluida = referenciasSemEvidencia.find((x) => x.indiceReferencia === ri);
          if (!excluida) {
            excluida = { indiceReferencia: ri, obra: ref.title || null, volume: ref.volume || null, secao: ref.sectionTitle || null, paginas: formatarPaginasRef(ref.pages), status: 'excluida_do_cruzamento_por_evidencia_insuficiente', motivo, objetivosAvaliados: [], conflitoBncc: bnccIncompativel };
            referenciasSemEvidencia.push(excluida);
          }
          excluida.objetivosAvaliados.push(obj.id);
          if (bnccIncompativel) excluida.conflitoBncc = true;
          continue;
        }
        secUsadas.add(ri);
        const evidencias = [];
        if (bnccComum.length) evidencias.push('Habilidade BNCC declarada em comum: ' + bnccComum.join(', '));
        if (lexicalForte) evidencias.push('Evidência lexical/conceitual forte na seção (' + radComuns.join(', ') + (famComuns.length ? '; famílias: ' + famComuns.join(', ') : '') + ').');
        if (bnccIncompativel) evidencias.push('Conflito BNCC: a seção declara códigos diferentes dos códigos do objetivo; a proximidade lexical não valida o vínculo curricular.');
        const classificacao = bnccComum.length ? CLASSIFICACAO_DOCUMENTAL : 'parcialmente_sustentada';
        if (bnccComum.length) evidencias.push('Correspondência documental por código BNCC declarado em comum; não comprova que a seção desenvolve o conteúdo do objetivo e não é validação pedagógica nem homologação docente. Classificação independente da sequência bimestral.');
        else evidencias.push('Similaridade textual é indício de conteúdo e requer validação docente; não equivale a confirmação curricular.');
        if (divBimestre) evidencias.push('Divergência de sequência: seção declara ' + bimRef + 'º bimestre, planejamento solicita ' + bimSolicitado + 'º bimestre.');
        if (sequenciaNaoVerificavel) evidencias.push('Sequência não verificável: a seção não declara bimestre.');
        const item = {
          codigoObjetivo: obj.id, descricao: obj.descricao,
          habilidadeRelacionada: bnccComum.length ? bnccComum : objBncc,
          habilidadesDeclaradas: secBncc,
          obra: ref.title || 'Não informado', volume: ref.volume || 'Não informado',
          secao: ref.sectionTitle || 'Obra completa (sem seção específica)',
          paginas: formatarPaginasRef(ref.pages),
          bimestreDeclarado: bimRef != null ? (bimRef + 'º bimestre') : 'Não informado',
          bimestreOrigem: ref.bimestreOrigem || null,
          bimestreOrigemNormalizada: normalizarBimestreOrigem(ref),
          bimestreOrigemRotulo: ROTULO_BIMESTRE_ORIGEM[normalizarBimestreOrigem(ref)],
          classificacao, classificacaoRotulo: CLASSIFICACAO_EPISTEMOLOGICA[classificacao],
          identidadeReferencia: identidadeReferencia({ codigoObjetivo: obj.id, obra: ref.title, volume: ref.volume, secao: ref.sectionTitle }),
          validacaoDocenteRegistrada: temValidacaoDocente(obj.id, ref),
          validacaoDocente: validacaoDocenteDe(obj.id, ref),
          validacaoPedagogicaPendente: !temValidacaoDocente(obj.id, ref),
          conflitoMetadados: Boolean(ref.conflitoMetadadosDuplicata),
          conflitoMetadadosId: ref.conflitoMetadadosId || null,
          conflitoMetadadosIds: Array.isArray(ref.conflitoMetadadosIds) ? ref.conflitoMetadadosIds.slice() : [],
          evidencia: evidencias.join(' | '), conflitoBncc: bnccIncompativel,
          /* Força só para ordenar e resumir a lista: não muda classificação.
             BNCC declarado pesa mais que título parecido; título com mais
             radicais e famílias em comum pesa mais que relação fraca. */
          forcaCorrespondencia: {
            pontuacao: (bnccComum.length * 10) + (radComuns.length * 3) +
              (famComuns.length * 2) + (lexicalForte ? 2 : 0) -
              (bnccIncompativel ? 5 : 0) - (divBimestre ? 1 : 0),
            bnccComum: bnccComum.slice(),
            radicaisComuns: radComuns.slice(),
            familiasComuns: famComuns.slice(),
            lexicalForte
          },
          divergenciaSequencia: divBimestre, sequenciaNaoVerificavel,
          notaSequencia: divBimestre
            ? ('A seção declara ' + bimRef + 'º bimestre, diferente do ' + bimSolicitado + 'º solicitado. Isso sinaliza sequência, não divergência de conteúdo.')
            : sequenciaNaoVerificavel ? 'O bimestre não foi declarado; a sequência não pode ser verificada.' : null
        };
        item.motivosPendenciaDocente = motivosPendenciaDocente(item);
        item.pendenciaConfirmacaoDocente = item.motivosPendenciaDocente.length > 0;
        correspondencias.push(item);
        auditoriaPorRef[ri].status = 'considerada_com_evidencia';
        auditoriaPorRef[ri].objetivosComEvidencia.push(obj.id);
        auditoriaPorRef[ri].motivos.push({ objetivo: obj.id, classificacao, conflitoBncc: bnccIncompativel, divergenciaSequencia: divBimestre, sequenciaNaoVerificavel });
        if (divBimestre) {
          objetivosEmOutroBimestre.push({ codigoObjetivo: obj.id, obra: item.obra, volume: item.volume, secao: item.secao, bimestreDeclarado: bimRef, bimestreSolicitado: bimSolicitado });
          divergenciasSequencia.push(obj.id + ': "' + item.secao + '" (' + item.obra + ', ' + item.volume + ') declara ' + bimRef + 'º bimestre vs ' + bimSolicitado + 'º solicitado.');
        }
      }
      if (!correspondencias.length) {
        const estadoSemRef = refs.length ? 'inconclusivo' : 'ausencia_de_referencia';
        const incItem = {
          codigoObjetivo: obj.id, descricao: obj.descricao, habilidadeRelacionada: objBncc,
          obra: null, volume: null, secao: null, paginas: null, bimestreDeclarado: null,
          habilidadesDeclaradas: [], classificacao: estadoSemRef,
          classificacaoRotulo: CLASSIFICACAO_EPISTEMOLOGICA[estadoSemRef],
          evidencia: refs.length ? 'Nenhuma seção selecionada apresentou BNCC exata ou evidência lexical/conceitual forte.' : 'Nenhuma referência MRD selecionada para cruzamento.',
          justificativa: refs.length ? 'As referências sem evidência suficiente foram preservadas na trilha de auditoria; nenhum vínculo foi atribuído.' : 'Biblioteca MRD sem seleção ativa.',
          divergenciaSequencia: false, sequenciaNaoVerificavel: false, conflitoBncc: false,
          notaSequencia: null, pendenciaConfirmacaoDocente: true
        };
        objetivosSemSecao.push({ codigoObjetivo: obj.id, descricao: obj.descricao, habilidades: objBncc });
        relacoesInconclusivas.push(incItem);
        porObjetivo.push({ codigoObjetivo: obj.id, descricao: obj.descricao, habilidadesRelacionadas: objBncc, correspondencias: [incItem], melhorClassificacao: estadoSemRef, semSecaoCorrespondente: true });
      } else {
        const prioridade = { documental_por_codigo_declarado: 3, confirmada_por_evidencia: 3, parcialmente_sustentada: 2, inconclusivo: 0 };
        correspondencias.sort((a, b) => (prioridade[b.classificacao] || 0) - (prioridade[a.classificacao] || 0));
        porObjetivo.push({ codigoObjetivo: obj.id, descricao: obj.descricao, habilidadesRelacionadas: objBncc, correspondencias, melhorClassificacao: correspondencias[0].classificacao, semSecaoCorrespondente: false });
      }
    }
    const secoesSemObjetivo = refs.filter((_, idx) => !secUsadas.has(idx)).map((r) => ({
      obra: r.title || 'Não informado', volume: r.volume || 'Não informado',
      secao: r.sectionTitle || 'Obra completa', paginas: formatarPaginasRef(r.pages),
      bimestreDeclarado: r.bimestreDeclarado != null ? (r.bimestreDeclarado + 'º bimestre') : 'Não informado',
      bimestreOrigem: r.bimestreOrigem || null,
      bimestreOrigemNormalizada: normalizarBimestreOrigem(r),
      bimestreOrigemRotulo: ROTULO_BIMESTRE_ORIGEM[normalizarBimestreOrigem(r)],
      conflitoMetadados: Boolean(r.conflitoMetadadosDuplicata),
      conflitoMetadadosId: r.conflitoMetadadosId || null,
      conflitoMetadadosIds: Array.isArray(r.conflitoMetadadosIds) ? r.conflitoMetadadosIds.slice() : [],
      habilidadesDeclaradas: Array.isArray(r.declaredSkills) ? r.declaredSkills : []
    }));
    referenciasSemEvidencia.forEach((x) => {
      const aud = auditoriaPorRef[x.indiceReferencia];
      if (aud.status !== 'considerada_com_evidencia') {
        aud.status = 'excluida_com_rastreabilidade';
      } else {
        aud.status = 'considerada_com_evidencia_e_sem_match_para_outros_objetivos';
        x.status = 'sem_evidencia_para_objetivos_especificos';
      }
    });
    return {
      porObjetivo, objetivosEmOutroBimestre, secoesSemObjetivo, objetivosSemSecao,
      metadadosAusentes, metadadosAusentesDetalhes, relacoesInconclusivas, divergenciasSequencia, conflitosMetadadosDuplicadas,
      referenciasSemEvidencia, referenciasDuplicadas, auditoriaReferencias: auditoriaPorRef,
      resumoAuditoria: {
        totalReferenciasEntrada: entrada.length, totalReferenciasUnicas: refs.length,
        totalDuplicadas: referenciasDuplicadas.length, totalConflitosMetadadosDuplicadas: conflitosMetadadosDuplicadas.length,
        totalConsideradasComEvidencia: auditoriaPorRef.filter((x) => x.status === 'considerada_com_evidencia' || x.status === 'considerada_com_evidencia_e_sem_match_para_outros_objetivos').length,
        totalResultadosMistos: auditoriaPorRef.filter((x) => x.status === 'considerada_com_evidencia_e_sem_match_para_outros_objetivos').length,
        totalExcluidasComRastreabilidade: auditoriaPorRef.filter((x) => x.status === 'excluida_com_rastreabilidade').length
      }
    };
  }

  /* Onde um objetivo do bimestre aparece nos outros volumes. Serve para o caso do Guia colocar um conteúdo
     num bimestre e o livro da SEDUC trazer em outro volume (ex.: porcentagem no Volume 3). Só lista
     evidência forte (habilidade BNCC declarada em comum) fora do bimestre solicitado.
     Supressão é por referência exata validada pelo docente
     (objetivo+obra+volume+seção): validar uma referência não valida o
     objetivo nem suprime achados de outras referências/volumes.
     Correspondência documental (ou alias legado) não suprime esta busca.
     Informa, não decide. */
  function localizarEmOutroVolume(objs, refsVolumes, bimestre, referenciasValidadas) {
    const bim = Number(bimestre);
    const refs = (Array.isArray(refsVolumes) ? refsVolumes : []).filter((r) => r && r.bimestreDeclarado != null && Number(r.bimestreDeclarado) !== bim);
    /* Aceita objetos de identidade ou chaves JSON de identidade completa.
       Códigos de objetivo soltos (formato antigo) são ignorados: não
       identificam referência alguma e não podem suprimir busca. */
    const validadas = new Set((Array.isArray(referenciasValidadas) ? referenciasValidadas : [])
      .map((v) => (typeof v === 'string' ? chaveIdentidadeReferencia((() => { try { const a = JSON.parse(v); return Array.isArray(a) && a.length === 4 ? { codigoObjetivo: a[0], obra: a[1], volume: a[2], secao: a[3] } : null; } catch (_) { return null; } })()) : chaveIdentidadeReferencia(v)))
      .filter(Boolean));
    const out = [];
    (Array.isArray(objs) ? objs : []).forEach((o) => {
      const cod = Array.isArray(o.bnccCodigos) ? o.bnccCodigos : [];
      const achados = [];
      refs.forEach((r) => {
        const comum = cod.filter((c) => (r.declaredSkills || []).includes(c));
        if (!comum.length || !r.sectionTitle) return;
        const chave = chaveIdentidadeReferencia({ codigoObjetivo: o.id, obra: r.title, volume: r.volume, secao: r.sectionTitle });
        if (chave && validadas.has(chave)) return; /* só esta referência exata sai da busca */
        achados.push({ volume: r.volume, bimestre: Number(r.bimestreDeclarado), obra: r.title, secao: r.sectionTitle, paginas: formatarPaginasRef(r.pages), habilidades: comum });
      });
      if (achados.length) out.push({ codigoObjetivo: o.id, descricao: o.descricao, bimestreSolicitado: bim, achados });
    });
    return out;
  }

  function gerarRastreabilidadePlano(plano, cruzamento, mrdRefs) {
    const aulas = plano && Array.isArray(plano.aulas) ? plano.aulas : [];
    const cruz = cruzamento || { porObjetivo: [] };
    const refs = Array.isArray(mrdRefs) ? mrdRefs : [];
    const porObj = new Map((cruz.porObjetivo || []).map((x) => [x.codigoObjetivo, x]));

    const registros = [];
    for (const aula of aulas) {
      const objsAula = Array.isArray(aula.objetivos) ? aula.objetivos : [];
      const origens = [];
      for (const oid of objsAula) {
        const cObj = porObj.get(oid);
        if (cObj && Array.isArray(cObj.correspondencias) && cObj.correspondencias.length) {
          cObj.correspondencias.forEach((cor) => {
            const temObraReal = Boolean(cor.obra && cor.obra !== 'Nenhuma seção correspondente encontrada' && cor.obra !== 'Biblioteca MRD não selecionada');
            const clsBruta = cor.classificacao || (refs.length ? 'inconclusivo' : 'ausencia_de_referencia');
            const cls = normalizarClassificacao(clsBruta);
            /* P1.1: pendência não depende só da classificação — conflito BNCC,
               divergência de sequência e bimestre ausente/não verificável mantêm
               a decisão com o professor mesmo com código declarado em comum.
               Snapshots antigos sem flags: inferir bimestre ausente do campo. */
            const bimAusenteLegado = cor.bimestreDeclarado == null || cor.bimestreDeclarado === 'Não informado';
            const validacaoCompleta = validacaoDocenteCompleta(cor, oid);
            const corNorm = Object.assign({}, cor, {
              codigoObjetivo: oid,
              validacaoDocenteRegistrada: Boolean(validacaoCompleta),
              validacaoDocente: validacaoCompleta,
              classificacao: cls,
              sequenciaNaoVerificavel: Boolean(cor.sequenciaNaoVerificavel || (temObraReal && bimAusenteLegado && !cor.bimestreOrigemNormalizada)),
              bimestreOrigemNormalizada: cor.bimestreOrigemNormalizada || (temObraReal ? (bimAusenteLegado ? 'nao_verificavel' : 'origem_nao_registrada') : null)
            });
            const motivosPend = temObraReal ? motivosPendenciaDocente(corNorm) : ['sem referência com evidência; decisão docente pendente'];
            origens.push({
              obra: temObraReal ? cor.obra : null,
              volume: temObraReal ? (cor.volume || null) : null,
              secao: temObraReal ? (cor.secao || null) : null,
              paginas: temObraReal ? (cor.paginas || null) : null,
              habilidadesDeclaradas: Array.isArray(cor.habilidadesDeclaradas) ? cor.habilidadesDeclaradas.slice() : [],
              objetivoCurricular: oid,
              habilidadeBncc: Array.isArray(cor.habilidadeRelacionada) && cor.habilidadeRelacionada.length ? cor.habilidadeRelacionada : null,
              aulaNumero: aula.numero,
              evidencia: cor.evidencia,
              classificacaoEpistemologica: cls,
              classificacaoLegada: clsBruta !== cls ? clsBruta : null,
              classificacaoRotulo: CLASSIFICACAO_EPISTEMOLOGICA[cls] || cls,
              validacaoDocenteRegistrada: Boolean(validacaoCompleta),
              validacaoDocente: validacaoCompleta,
              validacaoPedagogicaPendente: !validacaoCompleta,
              conflitoBncc: Boolean(cor.conflitoBncc),
              divergenciaSequencia: Boolean(cor.divergenciaSequencia),
              sequenciaNaoVerificavel: corNorm.sequenciaNaoVerificavel,
              bimestreDeclarado: temObraReal ? (cor.bimestreDeclarado || null) : null,
              bimestreOrigem: temObraReal ? (cor.bimestreOrigem || null) : null,
              bimestreOrigemNormalizada: temObraReal ? corNorm.bimestreOrigemNormalizada : null,
              bimestreOrigemRotulo: temObraReal ? (ROTULO_BIMESTRE_ORIGEM[corNorm.bimestreOrigemNormalizada] || null) : null,
              conflitoMetadados: Boolean(cor.conflitoMetadados),
              conflitoMetadadosId: cor.conflitoMetadadosId || null,
              conflitoMetadadosIds: Array.isArray(cor.conflitoMetadadosIds) ? cor.conflitoMetadadosIds.slice() : [],
              justificativa: cor.justificativa || cor.notaSequencia || cor.evidencia,
              motivosPendenciaDocente: motivosPend,
              pendenciaConfirmacaoDocente: motivosPend.length > 0
            });
          });
        } else {
          const estadoSemRef = refs.length ? 'inconclusivo' : 'ausencia_de_referencia';
          origens.push({
            obra: null,
            volume: null,
            secao: null,
            paginas: null,
            habilidadesDeclaradas: [],
            objetivoCurricular: oid,
            habilidadeBncc: Array.isArray(aula.bnccCodigos) && aula.bnccCodigos.length ? aula.bnccCodigos : null,
            aulaNumero: aula.numero,
            evidencia: refs.length
              ? 'Nenhuma referência MRD selecionada apresentou evidência para este objetivo.'
              : 'Nenhuma referência MRD selecionada no planejamento.',
            classificacaoEpistemologica: estadoSemRef,
            classificacaoRotulo: CLASSIFICACAO_EPISTEMOLOGICA[estadoSemRef],
            justificativa: 'Ausência de evidência documental; obra, seção e páginas mantidos nulos sem atribuição automática.',
            pendenciaConfirmacaoDocente: true
          });
        }
      }
      registros.push({
        aulaNumero: aula.numero,
        aulaTitulo: aula.titulo,
        objetivos: objsAula,
        bnccCodigos: Array.isArray(aula.bnccCodigos) ? aula.bnccCodigos : [],
        origens
      });
    }
    return {
      schema: 'mathlab.rastreabilidade-plano/1',
      geradoEm: new Date().toISOString(),
      totalAulas: registros.length,
      aulas: registros
    };
  }

  function buildPlanoRequest(opts) {
    opts = opts || {};
    const objs = Array.isArray(opts.objetivos) ? opts.objetivos : [];
    const grupos = agregar(objs);
    const fontes = normalizarFontes(opts.fontes);
    const mrdRefs = Array.isArray(opts.mrdReferencias) ? opts.mrdReferencias : [];
    const cruz = opts.cruzamentoMrd || (mrdRefs.length ? cruzarObjetivosComMrd(objs, mrdRefs, { bimestre: opts.bimestre, ano: opts.ano }) : null);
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
    if (mrdRefs.length && cruz) {
      L.push('\nREFERÊNCIAS SELECIONADAS NA BIBLIOTECA MRD (somente metadados):');
      L.push('REGRA EPISTEMOLÓGICA OBRIGATÓRIA: código BNCC declarado em comum é correspondência apenas documental, não comprova que a seção desenvolve o conteúdo do objetivo e não é validação pedagógica. Relações parcialmente sustentadas, inconclusivas, divergentes, sem seção ou com conflito são NÃO confirmadas: nunca as trate como fontes confirmadas, mantenha as lacunas explícitas em "lacunas" e sinalize toda decisão que depende do professor (antecipar/retomar conteúdo, validar seção, suprir metadado ausente).');
      mrdRefs.forEach((r) => {
        const rels = [];
        (cruz.porObjetivo || []).forEach((po) => {
          (po.correspondencias || []).forEach((c) => {
            if (c.obra === (r.title || 'Não informado') && c.secao === (r.sectionTitle || 'Obra completa (sem seção específica)')) {
              rels.push(po.codigoObjetivo + ' (' + c.classificacaoRotulo + ')');
            }
          });
        });
        const bimOrigemNorm = normalizarBimestreOrigem(r);
        L.push('- Obra: ' + (r.title || 'Não informada') +
          ' | Volume: ' + (r.volume || 'Não informado') +
          ' | Seção: ' + (r.sectionTitle || 'Obra completa') +
          ' | Páginas: ' + formatarPaginasRef(r.pages) +
          ' | Bimestre: ' + (r.bimestreDeclarado != null && r.bimestreDeclarado !== '' ? (r.bimestreDeclarado + 'º bimestre') : 'não declarado') +
          ' (origem: ' + ROTULO_BIMESTRE_ORIGEM[bimOrigemNorm] + ')' +
          ' | Habilidades BNCC declaradas na seção: ' + ((Array.isArray(r.declaredSkills) && r.declaredSkills.length) ? r.declaredSkills.join(', ') : 'nenhuma declarada') +
          ' | Objetivos relacionados: ' + (rels.length ? rels.join(', ') : 'nenhum (inconclusivo)') +
          ' | Situação da evidência: ' + (rels.length ? 'conforme classificação acima; validação pedagógica pendente' : 'inconclusivo (não tratar como confirmada)'));
      });
      /* P0.2: todas as ressalvas do relatório viajam estruturadas no pedido. */
      const ressalvas = {
        divergenciasSequencia: cruz.divergenciasSequencia || [],
        objetivosSemSecaoCorrespondente: (cruz.objetivosSemSecao || []).map((x) => ({ codigoObjetivo: x.codigoObjetivo, habilidades: x.habilidades || [] })),
        secoesSemObjetivoCorrespondente: cruz.secoesSemObjetivo || [],
        metadadosAusentes: cruz.metadadosAusentesDetalhes || cruz.metadadosAusentes || [],
        correspondenciasParciaisOuInconclusivas: (cruz.porObjetivo || []).flatMap((po) => (po.correspondencias || [])
          .filter((c) => normalizarClassificacao(c.classificacao) !== CLASSIFICACAO_DOCUMENTAL || c.conflitoBncc || c.divergenciaSequencia || c.sequenciaNaoVerificavel)
          .map((c) => ({ codigoObjetivo: po.codigoObjetivo, obra: c.obra, secao: c.secao, classificacao: normalizarClassificacao(c.classificacao), conflitoBncc: Boolean(c.conflitoBncc), divergenciaSequencia: Boolean(c.divergenciaSequencia), sequenciaNaoVerificavel: Boolean(c.sequenciaNaoVerificavel), bimestreDeclarado: c.bimestreDeclarado || null, bimestreOrigem: c.bimestreOrigemNormalizada || null, pendenciaConfirmacaoDocente: true, motivosPendenciaDocente: c.motivosPendenciaDocente || motivosPendenciaDocente(c) }))),
        validacoesDocentesRegistradas: (cruz.porObjetivo || []).flatMap((po) => (po.correspondencias || []).map((c) => ({ c, v: validacaoDocenteCompleta(c, po.codigoObjetivo) })).filter((x) => x.v).map(({ c, v }) => ({ codigoObjetivo: po.codigoObjetivo, obra: c.obra, volume: c.volume, secao: c.secao, escopo: 'somente esta referência exata (objetivo+obra+volume+seção); decisão humana, não ampliar para outras referências nem para o objetivo inteiro', validadoPor: v.validadoPor, validadoEm: v.validadoEm, justificativa: v.justificativa }))),
        conflitosMetadadosDuplicadas: cruz.conflitosMetadadosDuplicadas || [],
        referenciasDuplicadas: cruz.referenciasDuplicadas || []
      };
      L.push('RESSALVAS DO CRUZAMENTO MRD x CURRÍCULO (JSON estruturado; nenhuma ressalva pode ser omitida nem convertida em confirmação):');
      L.push(JSON.stringify(ressalvas, null, 1));
      if (ressalvas.divergenciasSequencia.length) {
        L.push('DIVERGÊNCIAS DE SEQUÊNCIA/BIMESTRE DETECTADAS: ' + ressalvas.divergenciasSequencia.join(' ; '));
      }
      if (ressalvas.objetivosSemSecaoCorrespondente.length) {
        L.push('LACUNAS SEM SEÇÃO NA MRD (manter como lacuna): ' + ressalvas.objetivosSemSecaoCorrespondente.map((x) => x.codigoObjetivo).join(', '));
      }
      if (ressalvas.secoesSemObjetivoCorrespondente.length) {
        L.push('SEÇÕES SEM OBJETIVO CORRESPONDENTE NESTE BIMESTRE (não forçar vínculo): ' + ressalvas.secoesSemObjetivoCorrespondente.map((x) => x.obra + ' / ' + x.secao).join('; '));
      }
      if (ressalvas.metadadosAusentes.length) {
        L.push('METADADOS AUSENTES (não inventar os valores): ' + ressalvas.metadadosAusentes.map((x) => x.mensagem || x).join(' ; '));
      }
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

  const TIPOS_PEDIDO_PRODUCAO = {
    apostila_unidade: 'Apostila por unidade',
    apresentacao_unidade: 'Apresentação por unidade',
    slides: 'Slides',
    video_curto: 'Vídeo curto'
  };
  const ESTADOS_PEDIDO_PRODUCAO = ['pendente', 'em_producao', 'concluido', 'revisao'];

  function canonicalObj(val) {
    if (Array.isArray(val)) return val.map(canonicalObj);
    if (val && typeof val === 'object') {
      const out = {};
      for (const k of Object.keys(val).sort()) {
        if (val[k] !== undefined) out[k] = canonicalObj(val[k]);
      }
      return out;
    }
    return val;
  }

  function deepFreeze(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    Object.freeze(obj);
    for (const k of Object.keys(obj)) {
      if (obj[k] && typeof obj[k] === 'object' && !Object.isFrozen(obj[k])) deepFreeze(obj[k]);
    }
    return obj;
  }

  function hashPlanoSimples(obj) {
    const str = JSON.stringify(canonicalObj(obj || {}));
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= c + (i & 255);
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return 'pln-' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  function normalizarContextoParaHash(ctx) {
    const c = ctx || {};
    const objs = Array.isArray(c.objetivos)
      ? c.objetivos.map((o) => ({ id: o.id, bnccCodigos: Array.isArray(o.bnccCodigos) ? o.bnccCodigos.slice() : [] }))
      : [];
    const refs = Array.isArray(c.mrdReferencias)
      ? c.mrdReferencias.map((r) => ({
          workId: r.workId || null,
          sectionTitle: r.sectionTitle || null,
          volume: r.volume || null,
          bimestreDeclarado: r.bimestreDeclarado ?? null,
          declaredSkills: Array.isArray(r.declaredSkills) ? r.declaredSkills.slice() : []
        }))
      : [];
    const fontes = normalizarFontes(c.fontes).map((f) => ({ id: f.id, tipo: f.tipo, nome: f.nome }));
    /* Registrar/revogar validação muda o contexto aprovado: sem isto,
       snapshot editorial continuaria válido após revogação. */
    const validacoes = normalizarValidacoesDocentes(c.validacoesDocentes)
      .map((v) => ({ chave: chaveIdentidadeReferencia(v), validadoPor: v.validadoPor, validadoEm: v.validadoEm, justificativa: v.justificativa }))
      .sort((a, b) => a.chave.localeCompare(b.chave));
    return {
      ano: c.ano != null ? Number(c.ano) : null,
      bimestre: c.bimestre != null ? Number(c.bimestre) : null,
      versaoCurricular: c.versaoCurricular || null,
      objetivos: objs,
      mrdVersion: c.mrdVersion || null,
      mrdHash: c.mrdHash || null,
      mrdHashAlgorithm: c.mrdHashAlgorithm || null,
      mrdReferencias: refs,
      validacoesDocentes: validacoes,
      fontes,
      configuracoes: {
        minutosPorAula: c.minutosPorAula != null ? Number(c.minutosPorAula) : null,
        maxAulas: c.maxAulas != null && c.maxAulas !== '' ? Number(c.maxAulas) : null
      }
    };
  }

  function construirContextoHash(ctx) {
    return hashPlanoSimples(normalizarContextoParaHash(ctx));
  }

  function criarEstadoEditorialPlano(plano) {
    return {
      status: 'rascunho',
      aprovadoPor: '',
      aprovadoEm: '',
      motivoRevisao: '',
      hashAprovado: null,
      contextHashAprovado: null,
      snapshotHash: null,
      versaoAprovada: null,
      snapshotAprovado: null,
      planoAtual: plano ? JSON.parse(JSON.stringify(plano)) : null,
      historico: []
    };
  }

  function editarPlanoEditorial(estado, planoEditado, nota) {
    const base = estado || criarEstadoEditorialPlano(planoEditado);
    const clonePlano = planoEditado ? JSON.parse(JSON.stringify(planoEditado)) : null;
    const novo = Object.assign({}, base, {
      status: 'rascunho',
      planoAtual: clonePlano,
      motivoRevisao: base.status === 'aprovado' ? 'Plano editado após aprovação; requer nova conferência e aprovação.' : (base.motivoRevisao || '')
    });
    novo.historico = [...(base.historico || []), { em: new Date().toISOString(), acao: 'edicao', nota: nota || 'Edição no plano' }];
    return novo;
  }

  function invalidarAprovacaoPorContexto(estado, motivo) {
    if (!estado || typeof estado !== 'object') return estado;
    if (estado.status !== 'aprovado') return estado;
    const msg = String(motivo || 'Contexto alterado após aprovação; requer nova conferência e aprovação.');
    return Object.assign({}, estado, {
      status: 'desatualizado',
      motivoRevisao: msg,
      historico: [...(estado.historico || []), { em: new Date().toISOString(), acao: 'invalidado_contexto', motivo: msg }]
    });
  }

  function aprovarPlanoEditorial(estado, opts) {
    const o = opts || {};
    const base = estado || criarEstadoEditorialPlano(o.plano);
    const plano = o.plano || base.planoAtual;
    if (!plano || typeof plano !== 'object') return { ok: false, error: 'Nenhum plano conferido disponível para aprovação.' };
    const quem = String(o.aprovadoPor || '').trim();
    if (quem.length < 3) return { ok: false, error: 'Informe o nome completo do professor para aprovar o plano.' };
    if (o.validacao && o.validacao.ok === false) {
      return { ok: false, error: 'Não é possível aprovar um plano com itens bloqueantes na conferência.' };
    }
    const snapPlano = JSON.parse(JSON.stringify(plano));
    const em = new Date().toISOString();
    const hashPlano = hashPlanoSimples(snapPlano);
    const normCtx = normalizarContextoParaHash({
      ano: o.ano != null ? o.ano : snapPlano.ano,
      bimestre: o.bimestre != null ? o.bimestre : snapPlano.bimestre,
      versaoCurricular: o.versaoCurricular != null ? o.versaoCurricular : (snapPlano.versaoCurricular || null),
      objetivos: o.objetivos,
      mrdVersion: o.mrdVersion,
      mrdHash: o.mrdHash,
      mrdHashAlgorithm: o.mrdHashAlgorithm,
      mrdReferencias: o.mrdReferencias,
      fontes: o.fontes,
      minutosPorAula: o.minutosPorAula != null ? o.minutosPorAula : snapPlano.minutosPorAula,
      maxAulas: o.maxAulas
    });
    const contextHash = hashPlanoSimples(normCtx);
    const mrdRefsSnap = JSON.parse(JSON.stringify(Array.isArray(o.mrdReferencias) ? o.mrdReferencias : []));
    const cruzSnap = o.cruzamentoMrd
      ? JSON.parse(JSON.stringify(o.cruzamentoMrd))
      : cruzarObjetivosComMrd(o.objetivos || [], mrdRefsSnap, { ano: normCtx.ano, bimestre: normCtx.bimestre });
    const rastSnap = gerarRastreabilidadePlano(snapPlano, cruzSnap, mrdRefsSnap);

    const snapshotAprovado = {
      schema: 'mathlab.snapshot-aprovacao/1',
      plano: snapPlano,
      hashPlano,
      aprovadoPor: quem,
      aprovadoEm: em,
      motivoRevisao: String(o.observacao || '').trim(),
      ano: normCtx.ano,
      bimestre: normCtx.bimestre,
      versaoCurricular: normCtx.versaoCurricular,
      objetivos: JSON.parse(JSON.stringify(Array.isArray(o.objetivos) ? o.objetivos : [])),
      mrd: {
        versao: o.mrdVersion || null,
        hash: o.mrdHash || null,
        algoritmoHash: o.mrdHashAlgorithm || null,
        isCriptografico: Boolean(o.mrdIsCryptographic),
        referenciasSelecionadas: mrdRefsSnap
      },
      cruzamentoMrd: cruzSnap,
      classificacaoEpistemologica: (cruzSnap.porObjetivo || []).map((po) => ({
        codigoObjetivo: po.codigoObjetivo,
        melhorClassificacao: po.melhorClassificacao
      })),
      evidenciasELimitacoes: {
        lacunas: Array.isArray(snapPlano.lacunas) ? snapPlano.lacunas.slice() : [],
        divergenciasSequencia: Array.isArray(cruzSnap.divergenciasSequencia) ? cruzSnap.divergenciasSequencia.slice() : [],
        metadadosAusentes: Array.isArray(cruzSnap.metadadosAusentes) ? JSON.parse(JSON.stringify(cruzSnap.metadadosAusentes)) : []
      },
      rastreabilidade: rastSnap,
      fontes: JSON.parse(JSON.stringify(normalizarFontes(o.fontes))),
      configuracoes: normCtx.configuracoes,
      contextHash
    };
    const snapshotHash = hashPlanoSimples(snapshotAprovado);
    deepFreeze(snapshotAprovado);

    const novo = {
      status: 'aprovado',
      aprovadoPor: quem,
      aprovadoEm: em,
      motivoRevisao: String(o.observacao || '').trim(),
      hashAprovado: hashPlano,
      contextHashAprovado: contextHash,
      snapshotHash,
      versaoAprovada: snapPlano,
      snapshotAprovado,
      planoAtual: JSON.parse(JSON.stringify(snapPlano)),
      historico: [...(base.historico || []), { em, acao: 'aprovado', por: quem, contextHash, snapshotHash }]
    };
    return { ok: true, estado: novo };
  }

  function verificarValidadeSnapshotEditorial(estadoEditorial, contextoAtual) {
    if (!estadoEditorial || estadoEditorial.status !== 'aprovado') {
      const msg = estadoEditorial && estadoEditorial.status === 'desatualizado'
        ? (estadoEditorial.motivoRevisao || 'Aprovação invalidada por alteração de contexto; confira e aprove novamente.')
        : 'Portão editorial bloqueado: o plano precisa estar explicitamente aprovado pelo professor antes de gerar pedidos de produção.';
      return { valid: false, reason: msg, invalidated: estadoEditorial && estadoEditorial.status === 'desatualizado' };
    }
    const snap = estadoEditorial.snapshotAprovado;
    if (!snap || !snap.plano) {
      return { valid: false, reason: 'Snapshot de aprovação ausente; aprove o plano novamente.', invalidated: true };
    }
    const planoHashAtual = hashPlanoSimples(snap.plano);
    if (planoHashAtual !== estadoEditorial.hashAprovado || planoHashAtual !== snap.hashPlano) {
      return { valid: false, reason: 'Integridade violada: hash do plano no snapshot diverge do registro aprovado.', invalidated: true };
    }
    if (estadoEditorial.snapshotHash && hashPlanoSimples(snap) !== estadoEditorial.snapshotHash) {
      return { valid: false, reason: 'Integridade violada: snapshot de aprovação foi alterado após a aprovação.', invalidated: true };
    }
    if (contextoAtual) {
      const ctxHashAtual = construirContextoHash(contextoAtual);
      if (estadoEditorial.contextHashAprovado && ctxHashAtual !== estadoEditorial.contextHashAprovado) {
        return {
          valid: false,
          reason: 'Contexto alterado após aprovação (ano, bimestre, objetivos, currículo, MRD ou fontes). Gere nova conferência e aprovação.',
          invalidated: true
        };
      }
    }
    return { valid: true, reason: null, invalidated: false };
  }

  function devolverOuRejeitarPlano(estado, opts) {
    const o = opts || {};
    const base = estado || criarEstadoEditorialPlano(o.plano);
    const acao = o.status === 'rejeitado' ? 'rejeitado' : 'em_revisao';
    const quem = String(o.revisadoPor || '').trim() || 'Professor';
    const motivo = String(o.motivo || '').trim() || (acao === 'rejeitado' ? 'Plano rejeitado na conferência docente.' : 'Devolvido para ajustes pedagógicos.');
    const em = new Date().toISOString();
    const novo = Object.assign({}, base, {
      status: acao,
      motivoRevisao: motivo,
      historico: [...(base.historico || []), { em, acao, por: quem, motivo }]
    });
    return { ok: true, estado: novo };
  }

  function gerarFilaProducao(estadoEditorial, opts) {
    const o = opts || {};
    const check = verificarValidadeSnapshotEditorial(estadoEditorial, o.contextoAtual);
    if (!check.valid) {
      return { ok: false, error: check.reason };
    }
    const snap = estadoEditorial.snapshotAprovado;
    const plano = snap.plano;
    const aulas = Array.isArray(plano.aulas) ? plano.aulas : [];
    if (!aulas.length) return { ok: false, error: 'O plano aprovado não possui aulas para gerar pedidos.' };

    /* Consome exclusivamente o snapshot aprovado (nunca contexto mutável atual) */
    const rast = snap.rastreabilidade || gerarRastreabilidadePlano(plano, snap.cruzamentoMrd, snap.mrd ? snap.mrd.referenciasSelecionadas : []);
    const tiposSolicitados = Array.isArray(o.tipos) && o.tipos.length
      ? o.tipos.filter((t) => TIPOS_PEDIDO_PRODUCAO[t])
      : ['apostila_unidade', 'apresentacao_unidade', 'slides', ...(o.incluirVideoCurto ? ['video_curto'] : [])];

    const isolabVinculos = Array.isArray(o.isolabVinculos) ? o.isolabVinculos : [];
    const motionDisponivel = Boolean(o.motionDisponivel);

    /* Agrupa aulas por unidade declarada ou 1 unidade por aula/agrupamento */
    const porUnidade = new Map();
    aulas.forEach((a, idx) => {
      const unidadeNome = String(a.unidade || ('Unidade ' + (a.numero != null ? a.numero : (idx + 1)) + ' - ' + (a.titulo || 'Aula'))).trim();
      if (!porUnidade.has(unidadeNome)) porUnidade.set(unidadeNome, []);
      porUnidade.get(unidadeNome).push(a);
    });

    const pedidos = [];
    let seq = 1;
    for (const [unidade, aulasUnid] of porUnidade.entries()) {
      const objsUnid = Array.from(new Set(aulasUnid.flatMap((a) => Array.isArray(a.objetivos) ? a.objetivos : [])));
      const bnccUnid = Array.from(new Set(aulasUnid.flatMap((a) => Array.isArray(a.bnccCodigos) ? a.bnccCodigos : [])));
      const rastUnid = (rast.aulas || []).filter((ra) => aulasUnid.some((au) => au.numero === ra.aulaNumero));
      const refsUnid = [];
      const seenRef = new Set();
      rastUnid.forEach((ra) => (ra.origens || []).forEach((orig) => {
        const k = String(orig.obra) + '::' + String(orig.secao) + '::' + String(orig.objetivoCurricular);
        if (seenRef.has(k)) return;
        seenRef.add(k);
        refsUnid.push({
          obra: orig.obra,
          volume: orig.volume,
          secao: orig.secao,
          paginas: orig.paginas,
          objetivoCurricular: orig.objetivoCurricular,
          habilidadeBncc: orig.habilidadeBncc,
          evidencia: orig.evidencia,
          classificacaoEpistemologica: orig.classificacaoEpistemologica,
          pendenciaConfirmacaoDocente: Boolean(orig.pendenciaConfirmacaoDocente)
        });
      }));

      const isoMatch = isolabVinculos.filter((v) => v && v.status === 'aprovado' && objsUnid.includes(v.objetivoId));
      const satelites = {
        motionLab: motionDisponivel ? { habilitado: true, motivo: 'Apoio visual animado compatível com MathLab Motion Lab 0.1.0.' } : null,
        isolab: isoMatch.length ? { habilitado: true, vinculosAprovados: isoMatch.map((x) => ({ sceneId: x.sceneId, objetivoId: x.objetivoId })) } : null
      };

      for (const tipo of tiposSolicitados) {
        pedidos.push({
          id: 'PED-' + String(seq++).padStart(3, '0'),
          unidade,
          tipoMaterial: tipo,
          tipoRotulo: TIPOS_PEDIDO_PRODUCAO[tipo],
          status: 'pendente',
          planoHash: estadoEditorial.hashAprovado,
          snapshotHash: estadoEditorial.snapshotHash,
          contextHash: estadoEditorial.contextHashAprovado,
          ano: snap.ano,
          bimestre: snap.bimestre,
          versaoCurricular: snap.versaoCurricular,
          aprovadoPor: snap.aprovadoPor,
          objetivosCurriculares: objsUnid,
          bnccCodigos: bnccUnid,
          aulasPlanejadas: aulasUnid.map((a) => ({ numero: a.numero, titulo: a.titulo, objetivos: a.objetivos || [] })),
          referenciasMrdAprovadas: refsUnid,
          evidenciasCorrespondencias: refsUnid.map((r) => ({ objetivo: r.objetivoCurricular, classificacao: r.classificacaoEpistemologica, evidencia: r.evidencia })),
          satelites,
          rastreabilidadeAulas: rastUnid,
          criadoEm: new Date().toISOString()
        });
      }
    }

    return {
      ok: true,
      fila: {
        schema: 'mathlab.fila-producao/1',
        geradoEm: new Date().toISOString(),
        planoHash: estadoEditorial.hashAprovado,
        snapshotHash: estadoEditorial.snapshotHash,
        contextHash: estadoEditorial.contextHashAprovado,
        ano: snap.ano,
        bimestre: snap.bimestre,
        versaoCurricular: snap.versaoCurricular,
        mrdVersao: snap.mrd ? snap.mrd.versao : null,
        mrdHash: snap.mrd ? snap.mrd.hash : null,
        aprovadoPor: snap.aprovadoPor,
        aprovadoEm: snap.aprovadoEm,
        totalPedidos: pedidos.length,
        pedidos,
        rastreabilidade: rast
      }
    };
  }

  function atualizarEstadoPedido(fila, pedidoId, novoStatus) {
    if (!fila || !Array.isArray(fila.pedidos)) return { ok: false, error: 'Fila de produção vazia.' };
    if (!ESTADOS_PEDIDO_PRODUCAO.includes(novoStatus)) return { ok: false, error: 'Estado de pedido inválido: ' + novoStatus };
    let achou = false;
    const pedidos = fila.pedidos.map((p) => {
      if (p.id !== pedidoId) return p;
      achou = true;
      return Object.assign({}, p, { status: novoStatus, atualizadoEm: new Date().toISOString() });
    });
    if (!achou) return { ok: false, error: 'Pedido não encontrado: ' + pedidoId };
    return { ok: true, fila: Object.assign({}, fila, { pedidos }) };
  }

  function exportarFilaProducaoJson(fila) {
    if (!fila || !Array.isArray(fila.pedidos)) return null;
    const limpo = JSON.parse(JSON.stringify(fila));
    return limpo;
  }

  return { SCHEMA, ANOS, TIPOS_FONTE, ROTULO_FONTE, METODOLOGIAS_REFERENCIA, CLASSIFICACAO_EPISTEMOLOGICA, CLASSIFICACAO_DOCUMENTAL, normalizarClassificacao, normalizarBimestreOrigem, ROTULO_BIMESTRE_ORIGEM, motivosPendenciaDocente, referenciasComValidacaoDocente, validacaoDocenteCompleta, identidadeReferencia, chaveIdentidadeReferencia, mesmaValidacao, normalizarValidacoesDocentes, registrarValidacaoDocente, revogarValidacaoDocente, TIPOS_PEDIDO_PRODUCAO, ESTADOS_PEDIDO_PRODUCAO, radicais, limiteAulas, duracaoAula, objetivosDoBimestre, agregar, mapaFontes, normalizarFontes, cruzarObjetivosComMrd, localizarEmOutroVolume, gerarRastreabilidadePlano, construirContextoHash, verificarValidadeSnapshotEditorial, invalidarAprovacaoPorContexto, criarEstadoEditorialPlano, editarPlanoEditorial, aprovarPlanoEditorial, devolverOuRejeitarPlano, gerarFilaProducao, atualizarEstadoPedido, exportarFilaProducaoJson, buildPlanoRequest, parsePlano, validarPlano };
});
