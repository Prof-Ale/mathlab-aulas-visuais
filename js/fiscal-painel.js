'use strict';
/* Painel do Fiscal de Homologação MathLab, Fase I1 corrigida na
   homologação real de 2026-12-30. Somente leitura: o Fiscal procura as
   seções dentro da obra selecionada, junta o livro da SEDUC do bimestre
   achado no acervo importado, cruza com os objetivos do Guia do
   Currículo Priorizado e monta a proposta do bimestre na ordem do guia,
   para homologação do professor. Nada é aplicado nem gravado aqui.
   O cartão fica sempre visível: sem obra selecionada ele diz o próximo
   clique em vez de sumir. Se a cópia vendorizada divergir do hash
   esperado, o painel se recusa a recomendar e diz o motivo. */
(function (global) {
  var HASH_ESPERADO = '6e1917b79e43d47b75095c12186b8305b4694de329bb8c13d4d2de240d4601e2';

  function esc(texto) {
    return String(texto == null ? '' : texto)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var ROTULO_EVIDENCIA = {
    bncc_declarado_editora: 'código BNCC declarado pela editora',
    titulo_secao_candidato_tematico: 'título da seção parecido com o objetivo',
    validacao_docente: 'sua validação docente registrada',
    conflito_metadados_duplicata: 'metadados conflitantes na biblioteca'
  };
  var ROTULO_CLASSIFICACAO = {
    direta: 'direta, com sua validação',
    indireta: 'indireta, relação temática',
    inconclusiva: 'inconclusiva, falta evidência ou sua validação'
  };

  function linhaSeduc(seduc, ano, bimestre) {
    if (!seduc) return '';
    var buscado = seduc.buscado || { ano: ano, bimestre: bimestre, volume: 'Volume ' + bimestre };
    var alvo = 'Livro do Estudante da SEDUC do ' + buscado.ano + 'º ano, ' +
      buscado.volume + ' (' + buscado.bimestre + 'º bimestre)';
    if (seduc.status === 'encontrado' && seduc.candidatos && seduc.candidatos.length) {
      var c = seduc.candidatos[0];
      var linha = 'Livro da SEDUC achado no acervo importado e incluído na proposta: "' +
        c.title + '" (' + c.volume + ', ' + c.secoes + ' seções). Procedência: ' +
        (c.procedencia || 'metadados declarados') + '.';
      if ((seduc.candidatosNaoConfirmados || []).length) {
        linha += ' Há outro possível sem volume confirmado, fora da proposta até você confirmar em Gerenciar biblioteca.';
      }
      return linha;
    }
    if (seduc.status === 'ambiguo') {
      return 'Achei ' + seduc.candidatos.length + ' candidatos a ' + alvo +
        ' no acervo importado e não escolhi nenhum em silêncio: ' +
        seduc.candidatos.map(function (cand) {
          return '"' + cand.title + '" (' + cand.volume + ')';
        }).join('; ') + '. A proposta usa só a obra que você selecionou.';
    }
    if (seduc.status === 'nao_confirmado' && seduc.candidatos && seduc.candidatos.length) {
      var possivel = seduc.candidatos[0];
      return 'Achei um possível ' + alvo + ' no acervo importado: "' + possivel.title +
        '", mas ' + (possivel.motivoNaoConfirmado || 'o volume não está confirmado') +
        '. Não usei sem confirmação: em Gerenciar biblioteca, ache a obra e confirme o ' +
        buscado.volume + ' para o Fiscal usar na próxima abertura.';
    }
    return 'Procurei o ' + alvo + ' no acervo importado e não achei. ' +
      'A proposta usa só a obra que você selecionou.';
  }

  function revisar(contexto, opcoes) {
    opcoes = opcoes || {};
    contexto = contexto || {};
    var atual = contexto.contextoAtual || {};
    var ano = atual.ano != null ? atual.ano : contexto.ano;
    var bimestre = atual.bimestre != null ? atual.bimestre : contexto.bimestre;
    var seduc = contexto.fiscalSeduc || null;
    var base = {
      fichas: [], proposta: [], divergencias: [],
      seduc: seduc, linhaSeduc: linhaSeduc(seduc, ano, bimestre),
      ano: ano, bimestre: bimestre
    };
    var Fiscal = opcoes.fiscal || global.MathLabFiscal;
    if (!Fiscal) {
      return Object.assign(base, { ok: false, recusado: true, motivos: ['O Fiscal não carregou nesta tela. Recarregue a página.'] });
    }
    if (Fiscal.FISCAL_SOURCE_HASH !== HASH_ESPERADO) {
      return Object.assign(base, { ok: false, recusado: true, motivos: ['A cópia do Fiscal nesta tela está desatualizada, então ele não recomenda nada. Atualize o aplicativo.'] });
    }
    var selecionadas = contexto.mrdReferencias || [];
    if (!selecionadas.length) {
      return Object.assign(base, {
        ok: false, aguardando: true,
        motivos: [
          'Para o Fiscal montar o bimestre, falta selecionar a obra: clique em Gerenciar biblioteca, ache a obra do ano e clique em Selecionar obra.',
          'Se a obra for anual, escolha também "Obra anual sem volume" na confirmação de volume dela.',
          'Depois volte para esta tela: o Fiscal procura as seções dentro da obra, junta o livro da SEDUC do bimestre e monta a proposta na ordem do Guia.'
        ]
      });
    }
    var montagem = Fiscal.montarRetratoFiscal(contexto, opcoes.montagem || {});
    if (!montagem.ok) {
      return Object.assign(base, {
        ok: false, recusado: true,
        motivos: montagem.erros.slice(),
        divergencias: montagem.divergencias || []
      });
    }
    var objetivos = contexto.objetivos || [];
    var descricaoPorObjetivo = {};
    objetivos.forEach(function (o) { descricaoPorObjetivo[o.id] = o.descricao || ''; });
    var idsSeduc = {};
    if (seduc && seduc.status === 'encontrado') {
      (seduc.candidatos || []).forEach(function (c) { idsSeduc[c.workId] = true; });
    }
    var fichas = Fiscal.snapshotToTasks(montagem.retrato).map(function (task) {
      var attempt = Fiscal.runAgent(task);
      var grade = Fiscal.gradeAttempt(task, attempt, {
        classification: attempt.classification,
        required_caveat_codes: []
      });
      var evidencias = {};
      task.allowed_evidence.forEach(function (ev) { evidencias[ev.id] = ev; });
      var ref = task.reference || {};
      return {
        tarefa: task.task_id,
        objetivo: task.objective.id,
        descricaoObjetivo: descricaoPorObjetivo[task.objective.id] || '',
        obra: ref.work || '',
        secao: ref.section || '',
        referencia: ref.work ? (ref.work + ' / ' + ref.section) : '',
        doLivroSeduc: Boolean(idsSeduc[ref.work_id]),
        classificacao: attempt.classification,
        buscaOutrosVolumes: attempt.claims && attempt.claims.search_other_volumes
          ? 'mantida' : 'suprimida só nesta referência',
        evidenciasCitadas: (attempt.evidence_ids || []).map(function (id) {
          var ev = evidencias[id];
          if (!ev) return id;
          var rotulo = ROTULO_EVIDENCIA[ev.kind] || ev.kind;
          return ev.declared_bncc ? (rotulo + ' (' + ev.declared_bncc + ')') : rotulo;
        }),
        ressalvas: (attempt.caveats || []).map(function (r) {
          return String(r).replace(/^\[[^\]]+\]\s*/, '');
        }).filter(function (r) { return !/aguardando homologa/i.test(r); }),
        trajetoria: (attempt.trajectory || []).map(function (passo) {
          return typeof passo === 'string' ? passo
            : (passo.name || passo.etapa || passo.stage || passo.acao || passo.type || 'passo');
        }),
        grader: {
          veredito: grade.verdict,
          nota: grade.score && grade.score.total,
          falhas: grade.failures || []
        },
        aguardandoHomologacao: true
      };
    });
    var ordem = { direta: 0, indireta: 1, inconclusiva: 2 };
    /* Força da evidência vem do cruzamento e só ordena a lista: relação
       temática continua indireta, direta só com validação docente exata. */
    var forcaPorReferencia = {};
    ((contexto.cruzamentoFiscal || {}).porObjetivo || []).forEach(function (grupo) {
      (grupo.correspondencias || []).forEach(function (cor) {
        if (cor.obra && cor.secao) {
          forcaPorReferencia[[grupo.codigoObjetivo, cor.obra, cor.secao].join('|')] =
            (cor.forcaCorrespondencia || {}).pontuacao || 0;
        }
      });
    });
    fichas.forEach(function (ficha) {
      ficha.pontuacaoEvidencia = ficha.classificacao === 'direta'
        ? 1000
        : (forcaPorReferencia[[ficha.objetivo, ficha.obra, ficha.secao].join('|')] || 0);
      ficha.forcaRotulo = ficha.classificacao === 'direta'
        ? 'validação docente exata'
        : (ficha.pontuacaoEvidencia >= 12
          ? 'evidência mais forte'
          : 'evidência fraca, conferir');
    });
    var proposta = objetivos.map(function (o) {
      var doObjetivo = fichas
        .filter(function (f) { return f.objetivo === o.id; })
        .sort(function (a, b) {
          return (b.pontuacaoEvidencia - a.pontuacaoEvidencia) ||
            ((ordem[a.classificacao] || 3) - (ordem[b.classificacao] || 3));
        });
      var temDireta = doObjetivo.some(function (f) { return f.classificacao === 'direta'; });
      return {
        objetivo: o.id,
        descricao: o.descricao || '',
        fichas: doObjetivo,
        /* Lista legível: até 3 melhores visíveis, resto recolhido sem sumir. */
        fichasVisiveis: doObjetivo.slice(0, 3),
        fichasRecolhidas: doObjetivo.slice(3),
        avisoTematica: doObjetivo.some(function (f) { return f.classificacao === 'indireta'; })
          ? 'Relação temática não vira direta sem a sua validação completa e exata desta seção.'
          : null,
        faltaValidar: temDireta ? '' : (doObjetivo.length
          ? 'Falta sua validação docente na seção que você aprovar. Sem ela, nada aqui vira direta e a busca em outros volumes continua.'
          : 'Nenhuma seção da obra nem do livro da SEDUC trouxe evidência para este objetivo. Falta escolher outra seção ou outra obra, ou registrar sua validação onde você sabe que o conteúdo está.')
      };
    });
    return Object.assign(base, {
      ok: true, recusado: false, motivos: [],
      hashRetrato: montagem.hash,
      divergencias: montagem.divergencias || [],
      fichas: fichas,
      proposta: proposta
    });
  }

  function html(resultado) {
    var h = '<section class="card" aria-label="Fiscal de Homologação, proposta do bimestre somente leitura">' +
      '<h2>Fiscal de Homologação</h2>' +
      '<p class="muted">O Fiscal monta a proposta do bimestre a partir da obra selecionada, ' +
      'do livro da SEDUC do bimestre e dos objetivos do Guia do Currículo Priorizado. ' +
      'Ele recomenda e para: nada é aplicado nem gravado aqui, a homologação é sua.</p>';
    if (resultado.linhaSeduc) {
      h += '<p class="muted">' + esc(resultado.linhaSeduc) + '</p>';
    }
    if (!resultado.ok) {
      h += '<div class="find warn" role="alert"><b>' +
        (resultado.aguardando ? 'Fiscal esperando a obra.' : 'Sem recomendação por enquanto.') +
        '</b><ul>' +
        resultado.motivos.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') +
        '</ul></div></section>';
      return h;
    }
    var avisos = {};
    (resultado.divergencias || []).forEach(function (d) {
      if (d.codigo === 'section_id_derivado' || d.codigo === 'revogacao_sem_lapide' || d.codigo === 'volume_anual_declarado') return;
      avisos[d.detalhe] = true;
    });
    var listaAvisos = Object.keys(avisos);
    if (listaAvisos.length) {
      h += '<div class="find warn"><b>Avisos do Fiscal</b><ul>' +
        listaAvisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') +
        '</ul></div>';
    }
    h += '<h3>Proposta do bimestre, na ordem do Guia</h3>';
    h += resultado.proposta.map(function (item, indice) {
      var bloco = '<article class="find" style="margin-top:8px">' +
        '<b>' + (indice + 1) + '. ' + esc(item.objetivo) + '</b> ' + esc(item.descricao);
      var fichaHtml = function (f) {
        var ressalvas = f.ressalvas.filter(function (r) {
          return !/relação temática não vira direta/i.test(r);
        });
        return '<div style="margin-top:6px">' +
          '<span class="pill">' + esc(ROTULO_CLASSIFICACAO[f.classificacao] || f.classificacao) +
          ' · ' + esc(f.forcaRotulo || '') + '</span> ' +
          '<b>' + esc(f.secao) + '</b> <span class="muted">em ' + esc(f.obra) +
          (f.doLivroSeduc ? ' (Livro da SEDUC)' : '') + '</span>' +
          (f.evidenciasCitadas.length
            ? '<br><small>Evidência: ' + f.evidenciasCitadas.map(esc).join('; ') + '</small>' : '') +
          '<br><small class="muted">Busca em outros volumes: ' + esc(f.buscaOutrosVolumes) +
          ' · conferência do Fiscal: ' + esc(f.grader.veredito) + ', nota ' + esc(f.grader.nota) + '</small>' +
          (ressalvas.length
            ? '<ul>' + ressalvas.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' : '') +
          '</div>';
      };
      bloco += (item.fichasVisiveis || item.fichas).map(fichaHtml).join('');
      if ((item.fichasRecolhidas || []).length) {
        bloco += '<details style="margin-top:8px"><summary>Mais ' +
          item.fichasRecolhidas.length +
          ' seções com relação mais fraca neste objetivo (abrir para conferir)</summary>' +
          item.fichasRecolhidas.map(fichaHtml).join('') + '</details>';
      }
      if (item.fichas.length) {
        bloco += '<p class="muted" style="margin:6px 0 0">' +
          (item.avisoTematica ? esc(item.avisoTematica) + ' ' : '') +
          '· aguardando sua homologação.</p>';
      }
      if (item.faltaValidar) {
        bloco += '<p class="muted" style="margin:6px 0 0">' + esc(item.faltaValidar) + '</p>';
      }
      return bloco + '</article>';
    }).join('');
    return h + '</section>';
  }

  var api = { revisar: revisar, html: html, HASH_ESPERADO: HASH_ESPERADO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MathLabFiscalPainel = api;
})(typeof window !== 'undefined' ? window : globalThis);
