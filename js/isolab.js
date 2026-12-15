/* MathLab Aulas Visuais — integração IsoLab, Fase 1 (contrato 2.4).
   Write-once, multi-output: de uma unidade didática JSON (mathlab.material/2
   com bloco ecossistema.isolab) nascem slide HTML com deep-link, apostila A4
   com QR offline, plano de aula SEDUC-SP, roteiro de vídeo curto e card de
   contingência offline.

   Fronteiras (decisões do Prof. Alê, 13/12/2026):
   - Catálogo IsoLab é módulo congelado gerado em build
     (data/integracao/isolab-catalogo.js): zero fetch em runtime, operação
     100% offline. O deep-link é a única saída para a rede, e é opcional.
   - Só vínculos cena-objetivo aprovados no registro da nave-mãe
     (data/integracao/isolab-aprovacoes.js) aparecem nas saídas. Vínculo
     declarado no material mas ausente do registro é ignorado: aprovação
     não se inventa. Física é fora_de_escopo na base de Matemática, mas
     navegável, sem rebaixamento; as 60 cenas entram inteiras.
   - Mediação (erroComum, perguntaDisparadora, suporteDUA) mora no bloco
     ecossistema. Sem mediação no material, usa-se a sugestão não-oficial
     do piloto marcada como rascunho para revisão editorial.
   Lógica pura: sem DOM e sem rede (o fallback visual SVG é injetado por
   quem exporta, sob demanda, em vez de embutido para as 60 cenas). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./core.js'),
      require('../data/integracao/isolab-catalogo.js'),
      require('../data/integracao/isolab-aprovacoes.js'),
      require('./qr-svg.js')
    );
  } else {
    root.MathLabIsoLab = factory(root.MathLabCore, root.MathLabIsoLabCatalogo, root.MathLabIsoLabAprovacoes, root.MathLabQrSvg);
  }
})(typeof self !== 'undefined' ? self : this, function (C, CATALOGO, APROVACOES, QR) {
  'use strict';

  const esc = C.esc;
  const txt = (v) => (typeof v === 'string' ? v.trim() : '');

  function cena(id) {
    return (CATALOGO && CATALOGO.porId && CATALOGO.porId[id]) || null;
  }
  function cenas() {
    return CATALOGO ? CATALOGO.cenas.slice() : [];
  }
  /* Só o registro da nave-mãe aprova vínculo. */
  function vinculosAprovados(cenaId) {
    return APROVACOES.associacoes.filter((a) => a.status === 'aprovado' && (!cenaId || a.sceneId === cenaId));
  }
  function clampPasso(c, passo) {
    const max = c && Number.isInteger(c.totalPassos) ? c.totalPassos : 1;
    const n = Number.isInteger(passo) ? passo : 1;
    return Math.max(1, Math.min(max, n));
  }
  /* Deep-link IsoLab: passo 1-based para o professor, clamp no total. */
  function deepLink(cenaId, passo) {
    const c = cena(cenaId);
    if (!c) return null;
    const base = c.urlCanonica.split('#')[0];
    return base + '#' + c.id + '?passo=' + clampPasso(c, passo);
  }

  /* Unidade didática resolvida a partir do material 2.4. Retorna null sem
     cena válida: saída IsoLab não se inventa para material sem ecossistema. */
  function montarUnidade(material) {
    const m = C.normalize(material || {});
    const eco = m.ecossistema && m.ecossistema.isolab ? m.ecossistema.isolab : null;
    if (!eco || !eco.cenaId) return null;
    const c = cena(eco.cenaId);
    if (!c) return null;
    const passo = clampPasso(c, eco.passo);
    const sugestao = c.mediacaoSugerida || {};
    const mediacao = {
      erroComum: txt(eco.erroComum) || txt(sugestao.erroComum),
      perguntaDisparadora: txt(eco.perguntaDisparadora) || txt(sugestao.perguntaDisparadora),
      suporteDUA: txt(eco.suporteDUA) || txt(sugestao.suporteDUA),
      status: eco.statusMediacao === 'aprovado' && txt(eco.perguntaDisparadora) ? 'aprovado' : 'rascunho',
    };
    // Interseção com o registro: vínculo fora do registro não é exposto.
    const registro = vinculosAprovados(c.id);
    const declaradas = new Set((eco.vinculos || []).map((v) => v.curriculumKey));
    const vinculos = declaradas.size
      ? registro.filter((a) => declaradas.has(a.curriculumKey))
      : registro;
    const bncc = {};
    vinculos.forEach((a) => (a.bnccCodigos || []).forEach((cod) => {
      if (!bncc[cod]) bncc[cod] = [];
      bncc[cod].push(a);
    }));
    return {
      material: m,
      cena: c,
      passo,
      link: deepLink(c.id, passo),
      conceitoChave: txt(eco.conceitoChave) || c.conceitoChave,
      formulaPrincipal: c.formulaPrincipal,
      mediacao,
      vinculos,
      bnccAgrupados: bncc,
      catalogoVersao: CATALOGO.versaoIsoLab,
    };
  }

  const SELO_RASCUNHO = 'Rascunho para revisão editorial do Prof. Alê';

  /* (e) Card de contingência offline: o que a turma vê sem rede/file://. */
  function cardContingencia(u, opcoes) {
    const compacto = !!(opcoes && opcoes.compacto);
    return '<aside class="isolab-card" role="note" aria-label="Simulação IsoLab indisponível offline">'
      + '<p class="isolab-selo">🧪 Simulação interativa online · IsoLab</p>'
      + (compacto ? '' : '<h3>' + esc(u.cena.titulo) + '</h3>'
        + '<p><strong>Conceito-chave:</strong> ' + esc(u.conceitoChave) + '</p>'
        + (u.mediacao.perguntaDisparadora
          ? '<p><strong>Pergunta disparadora:</strong> ' + esc(u.mediacao.perguntaDisparadora) + '</p>' : ''))
      + '<p class="isolab-off">Você está offline (ou em arquivo local): a simulação abre quando houver conexão, '
      + 'em <span class="isolab-url">' + esc(u.link) + '</span>. A aula segue com o conceito e a pergunta acima.</p>'
      + '</aside>';
  }
  const CARD_CSS = '.isolab-card{border:3px solid #0D2B5B;border-radius:14px;background:#fffbea;color:#1d2433;padding:18px 22px;margin:18px 0;font-family:"Segoe UI",Arial,sans-serif}'
    + '.isolab-card h3{margin:.2em 0;color:#0D2B5B}.isolab-selo{display:inline-block;background:#F7B500;color:#0D2B5B;font-weight:700;border-radius:99px;padding:2px 14px;margin:0}'
    + '.isolab-url{word-break:break-all;font-weight:600}'
    + '.isolab-botao{display:inline-block;background:#0D2B5B;color:#fff;font-weight:700;font-size:24px;border:3px solid #F7B500;border-radius:12px;padding:14px 26px;text-decoration:none}'
    + '.isolab-botao:focus-visible{outline:4px solid #F7B500;outline-offset:3px}';
  /* Mostra o card e esconde o botão quando file:// ou offline. */
  const CARD_JS = '(function(){function t(){var off=location.protocol==="file:"||navigator.onLine===false;'
    + 'document.querySelectorAll("[data-isolab-offline]").forEach(function(e){e.hidden=!off});'
    + 'document.querySelectorAll("[data-isolab-online]").forEach(function(e){e.hidden=off});}'
    + 'addEventListener("online",t);addEventListener("offline",t);t();})();';

  /* (a) Slide HTML interativo: deck do core + slide IsoLab com botão
     deep-link e card de contingência. */
  function slideHtml(u) {
    const deck = C.toSlides(u.material);
    const n = (deck.match(/class="slide /g) || []).length + 1;
    const secao = '<section class="slide bloco" id="s-isolab" data-title="IsoLab: ' + esc(u.cena.titulo) + '" role="group" aria-roledescription="slide" aria-label="Slide IsoLab: ' + esc(u.cena.titulo) + '">'
      + '<span class="tag"><span aria-hidden="true">🧪</span> MathLab IsoLab · passo ' + u.passo + ' de ' + u.cena.totalPassos + '</span>'
      + '<h2>' + esc(u.cena.titulo) + '</h2><div class="body">'
      + (u.mediacao.perguntaDisparadora ? '<p><strong>' + esc(u.mediacao.perguntaDisparadora) + '</strong></p>' : '')
      + '<p>' + esc(u.conceitoChave) + '</p>'
      + '<p data-isolab-online><a class="isolab-botao" href="' + esc(u.link) + '" target="_blank" rel="noopener">Abrir simulação IsoLab · passo ' + u.passo + '</a></p>'
      + '<div data-isolab-offline hidden>' + cardContingencia(u, { compacto: true }) + '</div>'
      + (u.mediacao.status !== 'aprovado' ? '<p><small>' + SELO_RASCUNHO + ' (mediação).</small></p>' : '')
      + '</div><span class="num" aria-hidden="true">IsoLab</span></section>';
    // Slide IsoLab entra antes do slide final; numeração refeita em sequência.
    const corte = deck.lastIndexOf('<section class="slide fim"');
    let html = corte > 0 ? deck.slice(0, corte) + secao + deck.slice(corte) : deck.replace('</main>', secao + '</main>');
    let i = 0;
    html = html.replace(/<span class="num" aria-hidden="true">[^<]*<\/span>/g,
      () => '<span class="num" aria-hidden="true">' + (++i) + '/' + n + '</span>');
    return html
      .replace('</style></head>', CARD_CSS + '</style></head>')
      .replace('</body></html>', '<script>' + CARD_JS + '</script></body></html>');
  }

  /* Diagrama estático da apostila: fallback SVG real da cena quando quem
     exporta o injeta (sob demanda); sem ele, esquema textual honesto. */
  function diagramaEstatico(u, fallbackSvg) {
    if (fallbackSvg && typeof fallbackSvg === 'string' && fallbackSvg.includes('<svg')) {
      return '<figure class="isolab-fig">' + C.sanitizeSvg(fallbackSvg)
        + '<figcaption>Imagem estática da cena ' + esc(u.cena.titulo) + ' (passo ' + (u.cena.fallbackVisual ? u.cena.fallbackVisual.passo : u.passo) + '), gerada pelo motor do IsoLab. A simulação interativa está no QR ao lado.</figcaption></figure>';
    }
    return '<figure class="isolab-fig isolab-esquema" role="img" aria-label="Esquema: ' + esc(u.conceitoChave) + '">'
      + '<p class="isolab-formula">' + esc(u.formulaPrincipal) + '</p>'
      + '<figcaption>' + esc(u.conceitoChave) + '</figcaption></figure>';
  }

  /* (b) Apostila A4 imprimível: apostila do core + página IsoLab com QR
     SVG offline inline, pergunta disparadora e diagrama estático. */
  function apostilaHtml(u, opcoes) {
    const o = opcoes || {};
    const base = C.toApostila(u.material);
    const qr = QR.qrSvg(u.link, { titulo: 'QR Code para a simulação IsoLab: ' + u.cena.titulo + ', passo ' + u.passo, tamanho: 180 });
    /* Página editorial como as demais (.mlpage dentro de .mlbook): o @page
       único da apostila é margin:0; declarar outro @page aqui sobrescreveria
       a margem de TODAS as páginas e cada .mlpage vazaria para uma folha
       extra. Margens físicas vêm do padding, com border-box. */
    const pagina = '<section class="mlpage isolab-pagina" data-kind="isolab" aria-label="Página IsoLab da apostila">'
      + '<style>.isolab-pagina{max-width:210mm;margin:0 auto 16px;background:#fff;padding:14mm;box-sizing:border-box;font-family:"Segoe UI",Arial,sans-serif;color:#1d2433}'
      + '.isolab-pagina h2{color:#0D2B5B;border-left:8px solid #F7B500;padding-left:12px}'
      + '.isolab-grade{display:flex;gap:24px;align-items:flex-start;flex-wrap:wrap}'
      + '.isolab-qr{text-align:center}.isolab-qr svg{border:2px solid #0D2B5B;border-radius:10px}'
      + '.isolab-fig{flex:1;min-width:280px;margin:0}.isolab-fig svg{max-width:100%;height:auto}'
      + '.isolab-formula{font-size:22px;font-weight:700;color:#0D2B5B;background:#e8edf8;border-radius:10px;padding:16px}'
      + CARD_CSS + '@media print{.isolab-pagina{width:210mm;min-height:296mm;margin:0;padding:12mm 14mm 18mm;break-before:page;page-break-before:always;font-size:14.5px;line-height:1.45}.isolab-pagina h2{margin:.3em 0}.isolab-pagina p{margin:.55em 0}.isolab-qr svg{width:152px;height:152px}.isolab-formula{font-size:19px;padding:11px}.isolab-card{display:none}.isolab-grade,.isolab-qr,.isolab-fig,.isolab-card{break-inside:avoid;page-break-inside:avoid}}</style>'
      + '<div class="mlph"><div class="mlph-left"><div><b>' + esc(u.material.title) + '</b><small>MathLab IsoLab · simulação interativa</small></div></div><span class="mlph-pg"></span></div>'
      + '<h2>🧪 Explore no IsoLab: ' + esc(u.cena.titulo) + '</h2>'
      + (u.mediacao.perguntaDisparadora
        ? '<p><strong>Pergunta disparadora:</strong> ' + esc(u.mediacao.perguntaDisparadora) + '</p>' : '')
      + '<div class="isolab-grade"><div class="isolab-qr">' + qr
      + '<p>Aponte a câmera para abrir a simulação<br>no passo ' + u.passo + ' de ' + u.cena.totalPassos + '.<br><span class="isolab-url">' + esc(u.link) + '</span></p></div>'
      + diagramaEstatico(u, o.fallbackSvg)
      + '</div>'
      + '<p><strong>Conceito-chave:</strong> ' + esc(u.conceitoChave) + '</p>'
      + '<p><strong>Fórmula principal:</strong> ' + esc(u.formulaPrincipal) + '</p>'
      + (u.mediacao.erroComum ? '<p><strong>Cuidado:</strong> ' + esc(u.mediacao.erroComum) + '</p>' : '')
      + cardContingencia(u)
      + (u.mediacao.status !== 'aprovado' ? '<p><small>' + SELO_RASCUNHO + ' (mediação).</small></p>' : '')
      + '<div class="mlpf"><span>MathLab Educação · ' + esc(u.material.title) + (u.material.author ? ' · ' + esc(u.material.author) : '') + '</span><span></span></div>'
      + '</section>';
    /* Dentro de .mlbook, antes do script de paginação: assim a página
       IsoLab entra na numeração sequencial como as demais. */
    if (/<\/div><script>/.test(base)) return base.replace(/<\/div>(<script>)/, pagina + '</div>$1');
    return base.replace('</body></html>', pagina + '</body></html>');
  }

  /* (c) Plano de aula SEDUC-SP (Markdown): BNCC agrupados a partir dos
     vínculos aprovados + justificativa metodológica em rascunho. */
  function planoSeduc(u) {
    const m = u.material;
    const linhas = [];
    linhas.push('# Plano de aula — ' + m.title);
    linhas.push('');
    linhas.push('> ' + SELO_RASCUNHO + '. Gerado da unidade didática (mathlab.material/2, contrato 2.4) com cena IsoLab; conferir antes de protocolar.');
    linhas.push('');
    linhas.push('- **Disciplina:** ' + (m.discipline || 'Matemática'));
    if (m.level) linhas.push('- **Ano/série:** ' + m.level);
    if (m.duration) linhas.push('- **Duração prevista:** ' + m.duration);
    linhas.push('- **Recurso digital:** MathLab IsoLab, cena "' + u.cena.titulo + '" (passo ' + u.passo + ' de ' + u.cena.totalPassos + '): ' + u.link);
    linhas.push('');
    linhas.push('## Habilidades BNCC e objetivos (Currículo Priorizado SP 2027)');
    linhas.push('');
    const codigos = Object.keys(u.bnccAgrupados).sort();
    if (!codigos.length) {
      linhas.push('Sem vínculo curricular aprovado para esta cena na base atual'
        + (u.cena.escopoCurricular === 'fora_de_escopo' ? ' (cena de Física, fora do escopo da base de objetivos de Matemática; uso como recurso de exploração, sem declaração de cobertura).' : ' (nenhuma associação aprovada; não declarar cobertura).'));
    }
    codigos.forEach((cod) => {
      linhas.push('### ' + cod);
      u.bnccAgrupados[cod].forEach((a) => {
        linhas.push('- ' + a.ano + 'º ano, ' + a.bimestres.join('/') + 'º bimestre · ' + a.objetivoId + ' · ' + a.objetoMatematico);
      });
      linhas.push('');
    });
    if (m.objectives.length) {
      linhas.push('## Objetivos de aprendizagem da unidade');
      m.objectives.forEach((o) => linhas.push('- ' + o));
      linhas.push('');
    }
    linhas.push('## Conceito central e mediação');
    linhas.push('');
    linhas.push('- **Conceito-chave:** ' + u.conceitoChave);
    linhas.push('- **Fórmula principal:** ' + u.formulaPrincipal);
    if (u.mediacao.perguntaDisparadora) linhas.push('- **Pergunta disparadora:** ' + u.mediacao.perguntaDisparadora);
    if (u.mediacao.erroComum) linhas.push('- **Erro comum a enfrentar:** ' + u.mediacao.erroComum);
    if (u.mediacao.suporteDUA) linhas.push('- **Suporte DUA:** ' + u.mediacao.suporteDUA);
    linhas.push('');
    linhas.push('## Sequência da aula');
    linhas.push('');
    m.blocks.forEach((b, i) => {
      linhas.push((i + 1) + '. **' + b.title + '** (' + (C.BLOCK_TYPES[b.type] ? C.BLOCK_TYPES[b.type][0] : b.type) + ')');
    });
    linhas.push((m.blocks.length + 1) + '. **Exploração IsoLab** — abrir a cena no passo ' + u.passo + ', testar parâmetros e registrar conclusões; sem rede, usar o card de contingência e o diagrama da apostila.');
    linhas.push('');
    linhas.push('## Justificativa metodológica');
    linhas.push('');
    linhas.push('A unidade parte de uma pergunta disparadora e de exploração visual manipulável (IsoLab) antes da formalização, '
      + 'para que o conceito seja construído por comparação e teste de parâmetros, e não só por exposição. '
      + 'O erro comum mapeado é enfrentado explicitamente na mediação, e o suporte DUA garante mais de uma via de acesso '
      + '(visual, textual e manipulável), com alternativa impressa (QR + diagrama estático) para turmas sem conectividade. '
      + 'Os vínculos com habilidades BNCC acima são apenas os aprovados editorialmente; nenhuma cobertura adicional é declarada.');
    linhas.push('');
    if (m.references.length) {
      linhas.push('## Referências');
      m.references.forEach((r) => linhas.push('- ' + [r.authors, r.year ? '(' + r.year + ')' : '', r.title, r.venue].filter(Boolean).join(' ') + ' [acesso: ' + r.accessLevel + ']'));
      linhas.push('');
    }
    linhas.push('---');
    linhas.push('Catálogo IsoLab ' + u.catalogoVersao + ' (módulo congelado, sem fetch em runtime). Mediação: ' + u.mediacao.status + '.');
    return linhas.join('\n') + '\n';
  }

  /* (d) Roteiro JSON de vídeo curto (45–60s). */
  function roteiroVideo(u) {
    const cenas = [
      { inicio: 0, fim: 14, papel: 'gancho', narracao: u.mediacao.perguntaDisparadora || ('Você já viu ' + u.cena.titulo.toLowerCase() + ' assim?'), visual: 'Cena IsoLab "' + u.cena.titulo + '" no passo 1, tela cheia.' },
      { inicio: 14, fim: 29, papel: 'erro-comum', narracao: u.mediacao.erroComum ? ('Muita gente tropeça aqui: ' + u.mediacao.erroComum.charAt(0).toLowerCase() + u.mediacao.erroComum.slice(1)) : 'É aqui que a maioria tropeça — olha só.', visual: 'Parâmetros da cena mudando até o erro aparecer; pausa no passo ' + u.passo + '.' },
      { inicio: 29, fim: 44, papel: 'conceito', narracao: u.conceitoChave, visual: 'Passo ' + u.passo + ' de ' + u.cena.totalPassos + ' da cena, com a fórmula em destaque: ' + u.formulaPrincipal },
      { inicio: 44, fim: 52, papel: 'fechamento', narracao: 'Testa você também: abre a simulação, muda os valores e confere se a ideia se mantém.', visual: 'QR Code e endereço da cena: ' + u.link },
    ];
    return {
      schema: 'mathlab.video-curto/1',
      status: 'rascunho',
      observacao: SELO_RASCUNHO + ' (narração e mediação).',
      titulo: u.material.title,
      duracaoAlvoSegundos: 52,
      faixaDuracaoSegundos: [45, 60],
      isolab: { cenaId: u.cena.id, titulo: u.cena.titulo, passo: u.passo, link: u.link, catalogoVersao: u.catalogoVersao },
      erroComumAlvo: u.mediacao.erroComum,
      conceitoChave: u.conceitoChave,
      perguntaDisparadora: u.mediacao.perguntaDisparadora,
      vinculosAprovados: u.vinculos.map((a) => a.curriculumKey),
      cenas,
    };
  }

  /* Write-once: todas as saídas da mesma unidade. */
  function saidas(material, opcoes) {
    const u = montarUnidade(material);
    if (!u) return null;
    return {
      unidade: u,
      slideHtml: slideHtml(u),
      apostilaHtml: apostilaHtml(u, opcoes),
      planoSeducMarkdown: planoSeduc(u),
      roteiroVideo: roteiroVideo(u),
      cardOfflineHtml: cardContingencia(u),
    };
  }

  return Object.freeze({
    cena, cenas, vinculosAprovados, deepLink, montarUnidade,
    cardContingencia, slideHtml, apostilaHtml, planoSeduc, roteiroVideo, saidas,
    catalogoVersao: CATALOGO ? CATALOGO.versaoIsoLab : null,
  });
});
