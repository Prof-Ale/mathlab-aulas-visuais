'use strict';
/* Painel de revisão do Fiscal de Homologação MathLab, Fase I1.
   Somente leitura: mostra classificação, evidências citadas, ressalvas,
   trajetória resumida e estado do grader. Nenhum botão novo de escrita,
   nenhuma decisão gravada, nada aplicado. Registrar e revogar validação
   continuam sendo os botões que a nave-mãe já tem.
   Se a cópia vendorizada divergir do hash esperado ou o retrato
   reprovar, o painel se recusa a recomendar e diz o motivo. */
(function (global) {
  var HASH_ESPERADO = '241c96fb4da017f75ff3fde82949e577bd9c50d18e5539ab3590bb22ad8e41d1';

  function esc(texto) {
    return String(texto == null ? '' : texto)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function revisar(contexto, opcoes) {
    opcoes = opcoes || {};
    var Fiscal = opcoes.fiscal || global.MathLabFiscal;
    if (!Fiscal) {
      return { ok: false, recusado: true, motivos: ['Fiscal não carregado: painel sem recomendação.'], fichas: [], divergencias: [] };
    }
    if (Fiscal.FISCAL_SOURCE_HASH !== HASH_ESPERADO) {
      return { ok: false, recusado: true, motivos: ['Cópia do Fiscal divergente da fonte canônica: painel se recusa a recomendar. Atualize a cópia vendorizada.'], fichas: [], divergencias: [] };
    }
    var montagem = Fiscal.montarRetratoFiscal(contexto, opcoes.montagem || {});
    if (!montagem.ok) {
      return {
        ok: false, recusado: true,
        motivos: montagem.erros.slice(),
        fichas: [], divergencias: montagem.divergencias || []
      };
    }
    var fichas = Fiscal.snapshotToTasks(montagem.retrato).map(function (task) {
      var attempt = Fiscal.runAgent(task);
      var grade = Fiscal.gradeAttempt(task, attempt, {
        classification: attempt.classification,
        required_caveat_codes: []
      });
      var evidencias = {};
      task.allowed_evidence.forEach(function (ev) { evidencias[ev.id] = ev; });
      return {
        tarefa: task.task_id,
        objetivo: task.objective.id,
        referencia: task.reference ? (task.reference.work + ' / ' + task.reference.section) : '',
        classificacao: attempt.classification,
        buscaOutrosVolumes: attempt.claims && attempt.claims.search_other_volumes
          ? 'mantida' : 'suprimida só nesta referência',
        evidenciasCitadas: (attempt.evidence_ids || []).map(function (id) {
          var ev = evidencias[id];
          return ev ? (id + ' (' + ev.kind + ', ' + ev.supports + ')') : id;
        }),
        ressalvas: attempt.caveats || [],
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
    return {
      ok: true, recusado: false, motivos: [],
      hashRetrato: montagem.hash,
      divergencias: montagem.divergencias || [],
      fichas: fichas
    };
  }

  function html(resultado) {
    var h = '<section class="card" aria-label="Fiscal de Homologação, revisão somente leitura">' +
      '<h2>Fiscal de Homologação</h2>' +
      '<p class="muted">Revisão somente leitura: o Fiscal recomenda e para. Nada é aplicado nem gravado aqui. ' +
      'Registrar ou revogar validação continua nos botões de validação docente acima.</p>';
    if (!resultado.ok) {
      h += '<div class="find warn" role="alert"><b>Sem recomendação.</b><ul>' +
        resultado.motivos.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') +
        '</ul></div></section>';
      return h;
    }
    var divergencias = {};
    resultado.divergencias.forEach(function (d) { divergencias[d.codigo] = d; });
    var codigos = Object.keys(divergencias);
    if (codigos.length) {
      h += '<details><summary>Divergências declaradas (' + codigos.length + ')</summary><ul>' +
        codigos.map(function (c) {
          return '<li><b>' + esc(c) + ':</b> ' + esc(divergencias[c].detalhe) + '</li>';
        }).join('') + '</ul></details>';
    }
    h += resultado.fichas.map(function (f) {
      return '<article class="find" style="margin-top:8px">' +
        '<b>' + esc(f.objetivo) + '</b> em ' + esc(f.referencia) + '<br>' +
        '<span class="pill">' + esc(f.classificacao) + '</span> ' +
        '<small class="muted">busca em outros volumes: ' + esc(f.buscaOutrosVolumes) +
        ' · grader: ' + esc(f.grader.veredito) + ', nota ' + esc(f.grader.nota) +
        ' · aguardando homologação</small>' +
        (f.evidenciasCitadas.length
          ? '<br><small>Evidências citadas: ' + f.evidenciasCitadas.map(esc).join('; ') + '</small>' : '') +
        (f.ressalvas.length
          ? '<ul>' + f.ressalvas.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' : '') +
        (f.trajetoria.length
          ? '<small class="muted">Trajetória: ' + f.trajetoria.map(esc).join(' → ') + '</small>' : '') +
        '</article>';
    }).join('');
    return h + '</section>';
  }

  var api = { revisar: revisar, html: html, HASH_ESPERADO: HASH_ESPERADO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MathLabFiscalPainel = api;
})(typeof window !== 'undefined' ? window : globalThis);
