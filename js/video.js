/* MathLab Aulas Visuais: ponte com o Estúdio Animação 2D (contrato mathlab.video/1).
   Do material nasce o pedido de roteiro para a IA (copiar e colar, sem API). A resposta volta como
   JSON, é conferida aqui e vira o pacote que o estúdio entende: script.json, captions.json e brief.md.
   Lógica pura: sem DOM e sem rede. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.MathLabVideo = factory(root.MathLabCore);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const SCHEMA = 'mathlab.video/1';
  const SCHEMA_V2 = 'mathlab.video/2';
  const SCHEMAS = [SCHEMA, SCHEMA_V2];
  const ROTULO_TIPOS = ['fracao', 'angulo', 'razao', 'numero', 'texto'];
  // Os seis sprites do Prof. Alê que existem em assets/prof_ale no estúdio.
  const POSES = ['explicar', 'dialogar', 'investigar', 'concluir', 'surpresa', 'reflexao'];
  const POSE_POR_BLOCO = { problematizacao: 'surpresa', contexto: 'dialogar', conceito: 'explicar', exemplo: 'investigar', visual: 'explicar', atividade: 'dialogar', exercicios: 'investigar', gabarito: 'concluir', avaliacao: 'reflexao', nota: 'reflexao', acessibilidade: 'dialogar' };
  const META = { minPalavras: 90, idealPalavras: 115, maxPalavras: 140, limitePalavras: 170, pisoPalavras: 50, palavrasPorSegundo: 3.0, maxPalavrasFrase: 22, avisoPalavrasFrase: 25, coberturaMinima: 0.7 };
  const RE_RASTREIO = /\b(zero|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|mil|milhao|bilhao|terco|quarto|quinto|sexto|setimo|oitavo|nono|decimo|metade|dobro|triplo|grau|graus|por cento|sempre|nunca|significa|define|mede|mostra|regra|formula|equacao|denominador|numerador|quanto maior|quanto menor|divide|dividido|multiplica|soma|subtrai)\b/;

  const strip = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const normTexto = (s) => strip(s).replace(/\s+/g, ' ').trim();
  const fraseExigeRastreio = (texto) => RE_RASTREIO.test(strip(texto));
  const fmtNum = (n) => {
    const r = Math.round(n * 10000) / 10000;
    return Number.isInteger(r) ? String(r) : String(r).replace('.', ',');
  };
  function mdc(a, b) {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  /* ---------- rótulos calculados (mathlab.video/2) ---------- */
  function calcularRotulo(tipo, valores) {
    if (!ROTULO_TIPOS.includes(tipo)) {
      return { ok: false, error: 'Tipo de rótulo "' + tipo + '" desconhecido. Use: ' + ROTULO_TIPOS.join(', ') + '.' };
    }
    if (!valores || typeof valores !== 'object' || Array.isArray(valores)) {
      return { ok: false, error: 'Rótulo do tipo "' + tipo + '" precisa de um objeto "valores".' };
    }
    if (tipo === 'fracao') {
      const den = Number(valores.denominador != null ? valores.denominador : valores.total);
      if (!Number.isFinite(den) || den <= 0) return { ok: false, error: 'Fração inválida: "denominador" (ou "total") precisa ser maior que zero.' };
      if (valores.usado != null && valores.numerador == null) {
        const usado = Number(valores.usado);
        if (!Number.isFinite(usado) || usado < 0 || usado > den) return { ok: false, error: 'Fração inválida: "usado" precisa estar entre 0 e o total.' };
        const sobra = den - usado;
        const g = (Number.isInteger(sobra) && Number.isInteger(den)) ? mdc(sobra, den) : 1;
        const pref = valores.prefixo != null ? String(valores.prefixo).trim() : 'sobra';
        const frac = fmtNum(sobra / g) + '/' + fmtNum(den / g);
        return { ok: true, texto: pref ? pref + ' ' + frac : frac };
      }
      const num = Number(valores.numerador);
      if (!Number.isFinite(num) || num < 0) return { ok: false, error: 'Fração inválida: "numerador" precisa ser um número não negativo.' };
      const pref = valores.prefixo ? String(valores.prefixo).trim() + ' ' : '';
      return { ok: true, texto: pref + fmtNum(num) + '/' + fmtNum(den) };
    }
    if (tipo === 'angulo') {
      if (valores.total != null && valores.usado != null) {
        const total = Number(valores.total), usado = Number(valores.usado);
        if (!Number.isFinite(total) || total <= 0) return { ok: false, error: 'Ângulo inválido: "total" precisa ser maior que zero.' };
        if (!Number.isFinite(usado) || usado < 0 || usado > total) return { ok: false, error: 'Ângulo inválido: "usado" precisa estar entre 0 e "total".' };
        const sobra = total - usado;
        const pref = valores.prefixo != null ? String(valores.prefixo).trim() : 'sobra';
        return { ok: true, texto: (pref ? pref + ' ' : '') + fmtNum(sobra) + '°' };
      }
      const val = Number(valores.valor);
      if (!Number.isFinite(val) || val < 0) return { ok: false, error: 'Ângulo inválido: informe "valor" (>= 0) ou "total" e "usado".' };
      const pref = valores.prefixo ? String(valores.prefixo).trim() + ' ' : '';
      return { ok: true, texto: pref + fmtNum(val) + '°' };
    }
    if (tipo === 'razao') {
      const a = Number(valores.a), b = Number(valores.b);
      if (!Number.isFinite(a) || a < 0 || !Number.isFinite(b) || b <= 0) return { ok: false, error: 'Razão inválida: informe "a" (>= 0) e "b" (> 0).' };
      const pref = valores.prefixo ? String(valores.prefixo).trim() + ' ' : '';
      return { ok: true, texto: pref + fmtNum(a) + ':' + fmtNum(b) };
    }
    if (tipo === 'numero') {
      const val = Number(valores.valor);
      if (!Number.isFinite(val)) return { ok: false, error: 'Número inválido: informe "valor" numérico.' };
      const pref = valores.prefixo ? String(valores.prefixo).trim() + ' ' : '';
      const un = valores.unidade ? (/^[%°]/.test(String(valores.unidade)) ? String(valores.unidade) : ' ' + String(valores.unidade).trim()) : '';
      return { ok: true, texto: pref + fmtNum(val) + un };
    }
    const txt = String(valores.texto || '').trim();
    if (!txt) return { ok: false, error: 'Rótulo de texto precisa de "valores.texto" preenchido.' };
    return { ok: true, texto: txt };
  }

  function validarRotulos(v) {
    const erros = [], calculados = [];
    if (!v || v.rotulos == null) return { ok: true, erros, calculados };
    if (!Array.isArray(v.rotulos)) return { ok: false, erros: ['"rotulos" deve ser uma lista.'], calculados };
    const frLen = Array.isArray(v.frases) ? v.frases.length : 0;
    v.rotulos.forEach((r, i) => {
      const n = i + 1;
      if (!r || typeof r !== 'object') { erros.push('Rótulo ' + n + ': item inválido.'); return; }
      if (!Number.isInteger(r.frase) || r.frase < 0 || (frLen && r.frase >= frLen)) {
        erros.push('Rótulo ' + n + ': a frase indicada não existe.'); return;
      }
      const vals = r.tipo === 'texto' && !r.valores && r.texto ? { texto: r.texto } : r.valores;
      const calc = calcularRotulo(r.tipo, vals);
      if (!calc.ok) { erros.push('Rótulo ' + n + ' (frase ' + (r.frase + 1) + '): ' + calc.error); return; }
      if (r.tipo !== 'texto' && r.texto != null && String(r.texto).trim()) {
        if (normTexto(r.texto) !== normTexto(calc.texto)) {
          erros.push('Rótulo ' + n + ' (frase ' + (r.frase + 1) + '): O rótulo diz "' + String(r.texto).trim() + '", mas a conta dá "' + calc.texto + '".');
          return;
        }
      }
      calculados.push({ frase: r.frase, tipo: r.tipo, valores: vals, texto: calc.texto });
    });
    return { ok: !erros.length, erros, calculados };
  }
  const palavras = (s) => (String(s).trim().match(/\S+/g) || []).length;
  const plano = (md) => String(md || '').replace(/```[\s\S]*?```/g, ' ').replace(/<svg[\s\S]*?<\/svg>/gi, ' ').replace(/[#>*_`|]/g, ' ').replace(/\s+/g, ' ').trim();
  function slugify(t) {
    const s = strip(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
    return s || 'video';
  }

  /* ---------- pedido para a IA ---------- */
  function buildVideoRequest(m, opts) {
    opts = opts || {};
    const alvo = Math.max(60, Math.min(META.maxPalavras, Number(opts.palavras) || META.idealPalavras));
    const avatar = opts.avatar === 'sim';
    const estilo = (m.meta && m.meta.estilo) || opts.estilo || 'equilibrado';
    const tom = { ludico: 'lúdico, caloroso, com exemplos do dia a dia, sem perder o rigor', academico: 'sóbrio e preciso, sem gírias e sem exclamações', equilibrado: 'claro e acolhedor, direto ao ponto' }[estilo] || 'claro e acolhedor, direto ao ponto';
    const blocos = (m.blocks || []).filter((b) => b.type !== 'acessibilidade');
    let usado = 0;
    const lista = blocos.map((b) => {
      const txt = plano(b.content).slice(0, 1400);
      usado += txt.length;
      return usado > 14000 ? '' : '- id "' + b.id + '" | ' + b.type + ' | ' + b.title + '\n  ' + txt;
    }).filter(Boolean).join('\n');
    return [
      'Você vai escrever o ROTEIRO de um vídeo curto vertical (Shorts e Reels, de 30 a 45 segundos) a partir do material "' + m.title + '" (' + (m.discipline || 'disciplina') + (m.level ? ', ' + m.level : '') + '). Use SOMENTE o que o material abaixo sustenta. Não invente fatos, números, datas, nomes nem fontes.',
      '',
      'ESTRUTURA, uma ideia por frase:',
      '1. Gancho: uma pergunta ou um paradoxo que o estudante já sentiu.',
      '2. A crença comum ou o erro típico (o material traz erros comuns).',
      '3. A virada, começando por "Só que" ou "Mas".',
      '4. Um exemplo concreto, construído passo a passo.',
      '5. Uma frase que mostre o mecanismo por trás do exemplo.',
      '6. Fechamento que responde ao gancho.',
      '',
      'REGRAS DA NARRAÇÃO (a voz é sintetizada, então o texto precisa soar bem):',
      '- Cerca de ' + alvo + ' palavras no total, de 8 a 16 frases, no máximo ' + META.maxPalavrasFrase + ' palavras por frase.',
      '- Escreva por extenso tudo o que é falado: "um terço", "três quartos", "quarenta e cinco graus", "dois mais três". Nada de dígitos, %, /, =, +, ×, ÷, potências ou fórmulas dentro das frases.',
      '- Sem travessão longo, sem aspas decorativas, sem emojis e sem frases de efeito prontas. Português do Brasil, voz ativa.',
      '- Tom: ' + tom + '.',
      '',
      'LEGENDAS: o campo "legendas" troca o que a voz diz pelo que aparece escrito na tela, por exemplo {"um terço":"1/3"}. Use só para números e símbolos.',
      avatar
        ? 'PERSONAGEM: o vídeo usa o Prof. Alê. Em "poses" escolha, para cada frase, uma destas poses: ' + POSES.join(', ') + '. Não descreva nem desenhe o personagem.'
        : 'PERSONAGEM: não use personagem. Deixe "poses" como lista vazia.',
      'RASTREIO (obrigatório): em "afirmacoes", informe "frase" (índice a partir de 0), "bloco" (o id real do material) e "trecho" (obrigatório: copie literalmente até 15 palavras do bloco que sustentam a frase). Cubra ao menos 70% das frases internas e toda frase que afirme número, regra, conceito ou dado. Só o gancho (frase 0) e o fechamento (última frase) podem ficar de fora.',
      'RÓTULOS CALCULADOS: em "rotulos", para cada número, fração, ângulo ou razão que aparece na tela, informe "frase", "tipo" ("fracao", "angulo", "razao", "numero" ou "texto") e "valores" numéricos (nunca escreva só o texto à mão: o MathLab calcula e confere o rótulo, ex.: {"frase":4,"tipo":"fracao","valores":{"numerador":1,"denominador":3}} ou {"frase":8,"tipo":"angulo","valores":{"total":90,"usado":60}}).',
      'CTA (opcional): em "cta", informe "falado" (sem dígitos/símbolos, até 8 palavras), "escrito" (pode ter símbolos, até 8 palavras) e "quando" ("final").',
      'PLANO DE CENAS: em "cenas", informe para cada frase {"frase":0,"visual":"o que aparece","evento":"o que muda na tela"}. Frases com mais de 2 segundos precisam de "evento".',
      '',
      'BLOCOS DO MATERIAL (use estes ids):',
      lista,
      '',
      'Responda com UM bloco de código JSON, sem texto antes nem depois, neste formato:',
      '{"schema":"' + SCHEMA_V2 + '","origem":{"titulo":"' + String(m.title).replace(/"/g, '\\"') + '"},"frases":["..."],"legendas":{},"poses":[{"frase":0,"pose":"surpresa"}],"afirmacoes":[{"frase":2,"bloco":"ID_REAL","trecho":"..."}],"rotulos":[{"frase":2,"tipo":"fracao","valores":{"numerador":1,"denominador":3}}],"cta":{"falado":"...","escrito":"...","quando":"final"},"cenas":[{"frase":0,"visual":"...","evento":"..."}],"notes":"o que ficou de fora e por quê"}',
    ].join('\n');
  }

  /* ---------- leitura e conferência ---------- */
  function parseVideo(text) {
    const r = C.parseModelJson(text);
    if (!r.ok) return r;
    if (!r.data || typeof r.data !== 'object' || Array.isArray(r.data)) return { ok: false, error: 'O JSON não é um objeto mathlab.video/1 ou mathlab.video/2.' };
    return { ok: true, data: r.data };
  }

  function validateVideo(v, material, opts) {
    opts = opts || {};
    const rigoroso = opts.rigoroso !== false;
    const erros = [], avisos = [];
    const E = (t) => erros.push(t), A = (t) => avisos.push(t);
    if (!v || typeof v !== 'object') return { ok: false, erros: ['Roteiro vazio.'], avisos, stats: { frases: 0, palavras: 0, duracaoSeg: 0, cobertura: 0 } };
    if (!SCHEMAS.includes(v.schema)) E('O campo "schema" deve ser "' + SCHEMA + '" ou "' + SCHEMA_V2 + '".');
    const frases = Array.isArray(v.frases) ? v.frases : [];
    if (!frases.length || frases.some((f) => typeof f !== 'string' || !f.trim())) E('"frases" precisa ser uma lista de textos, sem itens vazios.');
    const fr = frases.filter((f) => typeof f === 'string');
    const total = fr.reduce((n, f) => n + palavras(f), 0);
    const stats = { frases: fr.length, palavras: total, duracaoSeg: Math.round(total / META.palavrasPorSegundo) };
    if (fr.length && fr.length < 4) E('Poucas frases (' + fr.length + '). Use de 8 a 16.');
    else if (fr.length > 30) E('Frases demais (' + fr.length + '). Use de 8 a 16.');
    else if (fr.length && (fr.length < 8 || fr.length > 16)) A('São ' + fr.length + ' frases; o ideal fica entre 8 e 16.');
    if (fr.length) {
      if (total > META.limitePalavras) E('A narração tem ' + total + ' palavras (cerca de ' + stats.duracaoSeg + ' s). O limite é ' + META.limitePalavras + '. Corte.');
      else if (total < META.pisoPalavras) E('A narração tem só ' + total + ' palavras. Falta conteúdo para um vídeo.');
      else if (total < META.minPalavras || total > META.maxPalavras) A('A narração tem ' + total + ' palavras (cerca de ' + stats.duracaoSeg + ' s). O ideal fica entre ' + META.minPalavras + ' e ' + META.maxPalavras + '.');
    }
    fr.forEach((f, i) => {
      const n = i + 1;
      if (/[—–]/.test(f)) E('Frase ' + n + ': tem travessão longo. Use vírgula ou ponto.');
      if (/[0-9%=+×÷^²³√\/]/.test(f)) E('Frase ' + n + ': tem dígito ou símbolo ("' + (f.match(/[0-9%=+×÷^²³√\/]+/) || [''])[0] + '"). A voz lê mal; escreva por extenso e use "legendas" para a tela.');
      if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(f)) A('Frase ' + n + ': tem emoji.');
      if (palavras(f) > META.avisoPalavrasFrase) A('Frase ' + n + ': tem ' + palavras(f) + ' palavras. Frases longas atropelam as cenas.');
    });
    // legendas
    if (v.legendas != null) {
      if (typeof v.legendas !== 'object' || Array.isArray(v.legendas) || Object.values(v.legendas).some((x) => typeof x !== 'string')) E('"legendas" deve ser um objeto de textos, como {"um terço":"1/3"}.');
      else {
        const corpo = strip(fr.join(' '));
        Object.keys(v.legendas).forEach((k) => { if (!corpo.includes(strip(k))) A('Legenda "' + k + '" não aparece na narração.'); });
      }
    }
    // poses
    if (v.poses != null) {
      if (!Array.isArray(v.poses)) E('"poses" deve ser uma lista.');
      else v.poses.forEach((p, i) => {
        if (!p || !POSES.includes(p.pose)) E('Pose ' + (i + 1) + ': "' + (p && p.pose) + '" não existe. Use: ' + POSES.join(', ') + '.');
        if (!p || !Number.isInteger(p.frase) || p.frase < 0 || p.frase >= fr.length) E('Pose ' + (i + 1) + ': a frase indicada não existe.');
      });
    }
    // rastreio
    const afs = Array.isArray(v.afirmacoes) ? v.afirmacoes : [];
    if (v.afirmacoes != null && !Array.isArray(v.afirmacoes)) E('"afirmacoes" deve ser uma lista.');
    if (!afs.length && fr.length) {
      if (rigoroso) E('Falta o rastreio em "afirmacoes": informe "frase", "bloco" e um "trecho" literal do material para cada frase factual.');
      else A('Sem "afirmacoes": não dá para conferir de onde vem cada fato do vídeo.');
    }
    const cobertas = new Set();
    afs.forEach((a, i) => {
      const n = i + 1;
      if (!a || !Number.isInteger(a.frase) || a.frase < 0 || a.frase >= fr.length) { E('Afirmação ' + n + ': a frase indicada não existe.'); return; }
      if (!a.bloco || typeof a.bloco !== 'string' || !a.bloco.trim()) { E('Afirmação ' + n + ' (frase ' + (a.frase + 1) + '): informe o id do "bloco" do material.'); return; }
      const t = strip(a.trecho).replace(/\s+/g, ' ').trim();
      if (!t) {
        if (rigoroso) { E('Afirmação ' + n + ' (frase ' + (a.frase + 1) + '): falta o "trecho" copiado do bloco "' + a.bloco + '".'); return; }
        A('Afirmação ' + n + ' (frase ' + (a.frase + 1) + '): sem "trecho" para conferir.');
      }
      if (material) {
        const b = (material.blocks || []).find((x) => x.id === a.bloco);
        if (!b) { E('Afirmação ' + n + ': o bloco "' + a.bloco + '" não existe neste material.'); return; }
        if (t && !strip(plano(b.title + ' ' + b.content)).replace(/\s+/g, ' ').includes(t)) {
          if (rigoroso) { E('Afirmação ' + n + ' (frase ' + (a.frase + 1) + '): o trecho "' + String(a.trecho).trim() + '" não foi achado literalmente no bloco "' + b.title + '". Copie um trecho exato do material.'); return; }
          A('Afirmação ' + n + ': o trecho não foi achado literalmente no bloco "' + b.title + '". Confira se não é invenção da IA.');
        }
      }
      if (t || !rigoroso) cobertas.add(a.frase);
    });
    const internas = [];
    for (let i = 1; i < fr.length - 1; i++) internas.push(i);
    const cobertasInternas = internas.filter((i) => cobertas.has(i));
    const pct = internas.length ? cobertasInternas.length / internas.length : 1;
    stats.cobertura = Math.round(pct * 100);
    if (internas.length && afs.length) {
      if (rigoroso) {
        internas.forEach((i) => {
          if (!cobertas.has(i) && fraseExigeRastreio(fr[i])) {
            E('Frase ' + (i + 1) + ' afirma um número, regra ou conceito sem rastreio. Adicione em "afirmacoes" o "bloco" e um "trecho" literal do material.');
          }
        });
        if (pct < META.coberturaMinima) {
          E('Cobertura de rastreio baixa: só ' + cobertasInternas.length + ' de ' + internas.length + ' frases internas têm "afirmacoes" válidas (' + stats.cobertura + '%). O mínimo é ' + Math.round(META.coberturaMinima * 100) + '%.');
        }
      } else if (pct < META.coberturaMinima) {
        A('Cobertura de rastreio baixa: ' + cobertasInternas.length + ' de ' + internas.length + ' frases internas (' + stats.cobertura + '%).');
      }
    }
    // rótulos calculados (mathlab.video/2, opcionais)
    if (v.rotulos != null) {
      const vr = validarRotulos(v);
      vr.erros.forEach((e) => E(e));
    }
    // CTA (mathlab.video/2, opcional)
    if (v.cta != null) {
      if (typeof v.cta !== 'object' || Array.isArray(v.cta)) E('"cta" deve ser um objeto com "falado" e "escrito".');
      else {
        const falado = String(v.cta.falado || '').trim();
        const escrito = String(v.cta.escrito || '').trim();
        if (falado && !escrito) E('CTA incompleto: há "falado", mas falta "escrito" para a tela.');
        else if (escrito && !falado) E('CTA incompleto: há "escrito", mas falta "falado" para a narração.');
        else if (!falado && !escrito) E('CTA vazio: informe "falado" e "escrito" ou remova "cta".');
        if (falado && palavras(falado) > 8) E('CTA "falado" tem ' + palavras(falado) + ' palavras (máximo 8).');
        if (escrito && palavras(escrito) > 8) E('CTA "escrito" tem ' + palavras(escrito) + ' palavras (máximo 8).');
        if (falado && /[0-9%=+×÷^²³√\/—–]/.test(falado)) E('CTA "falado" não pode ter dígitos, símbolos ou travessão longo.');
      }
    }
    // plano de cenas (mathlab.video/2, opcional)
    if (v.cenas != null) {
      if (!Array.isArray(v.cenas)) E('"cenas" deve ser uma lista.');
      else {
        const eventos = new Map();
        v.cenas.forEach((c, i) => {
          const n = i + 1;
          if (!c || typeof c !== 'object') { E('Cena ' + n + ': item inválido.'); return; }
          if (!Number.isInteger(c.frase) || c.frase < 0 || c.frase >= fr.length) { E('Cena ' + n + ': a frase indicada não existe.'); return; }
          if (!c.visual || typeof c.visual !== 'string' || !c.visual.trim()) E('Cena ' + n + ' (frase ' + (c.frase + 1) + '): informe o campo "visual".');
          if (c.evento && typeof c.evento === 'string' && c.evento.trim()) eventos.set(c.frase, c.evento.trim());
        });
        fr.forEach((f, i) => {
          const dur = palavras(f) / META.palavrasPorSegundo;
          if (dur > 2 && !eventos.has(i)) {
            A('Frase ' + (i + 1) + ' dura cerca de ' + dur.toFixed(1).replace('.', ',') + ' s (mais de 2 s) e está sem "evento" visual em "cenas".');
          }
        });
      }
    }
    if (material && v.origem && v.origem.hash && v.origem.hash !== C.hashConteudo(material)) A('O material mudou depois que este roteiro foi gerado. Confira se ainda vale.');
    return { ok: !erros.length, erros, avisos, stats };
  }

  /* ---------- pacote para o estúdio ---------- */
  function posesFinais(v, material) {
    const n = (v.frases || []).length;
    const dadas = new Map((v.poses || []).map((p) => [p.frase, p.pose]));
    const porBloco = new Map();
    (v.afirmacoes || []).forEach((a) => { const b = material && (material.blocks || []).find((x) => x.id === a.bloco); if (b && !porBloco.has(a.frase)) porBloco.set(a.frase, POSE_POR_BLOCO[b.type]); });
    const out = [];
    for (let i = 0; i < n; i++) out.push(dadas.get(i) || porBloco.get(i) || (i === 0 ? 'surpresa' : i === n - 1 ? 'concluir' : 'explicar'));
    return out;
  }

  function briefMd(v, material, slug, st, opts) {
    const poses = posesFinais(v, material);
    const o = [];
    o.push('# Roteiro de vídeo: ' + ((v.origem && v.origem.titulo) || (material && material.title) || slug), '');
    if (opts && opts.rigoroso === false) o.push('> Atenção: Este roteiro foi gerado sem rastreio completo. Revise os fatos.', '');
    if (material) o.push('Material de origem: ' + material.title + (material.discipline ? ' (' + material.discipline + (material.level ? ', ' + material.level : '') + ')' : ''), '');
    o.push('Narração: ' + st.palavras + ' palavras em ' + st.frases + ' frases, cerca de ' + st.duracaoSeg + ' segundos.', '', '## Frases', '');
    (v.frases || []).forEach((f, i) => o.push((i + 1) + '. ' + f + (opts.avatar ? '  [pose: ' + poses[i] + ']' : '')));
    const leg = Object.entries(v.legendas || {});
    if (leg.length) { o.push('', '## Legendas (voz, tela)', ''); leg.forEach(([k, x]) => o.push('- ' + k + ' → ' + x)); }
    const afs = v.afirmacoes || [];
    if (afs.length) {
      o.push('', '## De onde vem cada fato', '');
      afs.forEach((a) => { const b = material && (material.blocks || []).find((x) => x.id === a.bloco); o.push('- Frase ' + (a.frase + 1) + ': ' + (b ? b.title : a.bloco) + (a.trecho ? ' ("' + String(a.trecho).replace(/\s+/g, ' ').trim() + '")' : '')); });
    }
    const vis = material ? (material.blocks || []).filter((b) => b.type === 'visual' || b.svg) : [];
    if (vis.length) { o.push('', '## Visuais do material que dão boas cenas', ''); vis.forEach((b) => o.push('- ' + b.title)); }
    if (v.notes) o.push('', '## Notas da IA', '', String(v.notes));
    o.push('', '## Como renderizar', '',
      'Na máquina: `bash skills/skill-stick-figure/engine/make_pt.sh projetos/' + slug + ' edge:antonio 1.05`',
      'Na nuvem: Actions, "Render Video", projeto `projetos/' + slug + '`.',
      'No estúdio: `node kit/importar-roteiro.mjs <pacote.zip>` cria o projeto com cenas automáticas (`web/shots.js`). Para cenas feitas à mão, edite esse arquivo usando este brief e o `cenas.json`.', '');
    return o.join('\n');
  }

  function leiaMeTxt(slug, opts) {
    const o = [
      'PACOTE DE ROTEIRO - MATHLAB AULAS VISUAIS',
      '=========================================',
      '',
      'O MathLab gera o roteiro conferido e este pacote (.zip).',
      'O video final (MP4) NAO e gerado pelo MathLab: ele e renderizado no Estudio Animacao 2D.',
      'Repositorio do estudio: https://github.com/Prof-Ale/studio-animacao-2d',
      '',
    ];
    if (opts && opts.rigoroso === false) {
      o.push('ATENCAO: Este roteiro foi gerado sem rastreio completo. Revise os fatos antes de renderizar.', '');
    }
    o.push(
      'COMO USAR EM 3 PASSOS:',
      '1. No repositorio studio-animacao-2d, rode: node kit/importar-roteiro.mjs caminho/deste-pacote.zip (isso cria projetos/' + slug + '/ com cenas automaticas).',
      '   Se preferir, descompacte o .zip na raiz do estudio (cria a pasta projetos/' + slug + '/).',
      '2. Se quiser cenas feitas a mao, ajuste projetos/' + slug + '/web/shots.js usando o brief.md e o cenas.json como guia.',
      '3. Renderize o video no estudio:',
      '   - No computador: bash skills/skill-stick-figure/engine/make_pt.sh projetos/' + slug + ' edge:antonio 1.05',
      '   - Na nuvem (GitHub): aba Actions -> "Render Video" -> projeto projetos/' + slug,
      '',
      'ARQUIVOS DESTE PACOTE:',
      '- script.json: frases da narracao (lido direto pelo estudio)',
      '- captions.json: trocas entre fala e legenda na tela',
      '- rotulos.json: rotulos de tela ja calculados pelo MathLab',
      '- cta.json: chamada final falada e escrita (quando houver)',
      '- cenas.json: plano de cenas e eventos visuais (quando houver)',
      '- brief.md: roteiro legivel, rastreio dos fatos e poses sugeridas',
      '- mathlab-video.json: contrato completo de origem e metadados',
      '- LEIA-ME.txt: estas instrucoes',
      ''
    );
    return o.join('\n');
  }

  function videoPacote(v, material, opts) {
    opts = opts || {};
    const rigoroso = opts.rigoroso !== false;
    const res = validateVideo(v, material, { rigoroso });
    if (!res.ok) return { ok: false, erros: res.erros, avisos: res.avisos, stats: res.stats };
    const slug = opts.slug || slugify((v.origem && v.origem.titulo) || (material && material.title) || 'video');
    const base = 'projetos/' + slug + '/';
    const origem = Object.assign({}, v.origem || {}, material ? { titulo: material.title, disciplina: material.discipline || '', etapa: material.level || '', hash: C.hashConteudo(material) } : {});
    const rotCalc = validarRotulos(v).calculados;
    const contrato = Object.assign({}, v, { origem, poses: opts.avatar ? posesFinais(v, material).map((pose, frase) => ({ frase, pose })) : [] });
    if (v.rotulos != null) contrato.rotulos = rotCalc;
    const files = [
      { name: base + 'script.json', data: JSON.stringify(v.frases, null, 2) + '\n' },
      { name: base + 'captions.json', data: JSON.stringify(v.legendas || {}, null, 2) + '\n' },
      { name: base + 'rotulos.json', data: JSON.stringify(rotCalc, null, 2) + '\n' },
      { name: base + 'cta.json', data: JSON.stringify(v.cta || null, null, 2) + '\n' },
      { name: base + 'cenas.json', data: JSON.stringify(v.cenas || [], null, 2) + '\n' },
      { name: base + 'brief.md', data: briefMd(v, material, slug, res.stats, Object.assign({}, opts, { rigoroso })) },
      { name: base + 'mathlab-video.json', data: JSON.stringify(contrato, null, 2) + '\n' },
      { name: base + 'LEIA-ME.txt', data: leiaMeTxt(slug, { rigoroso }) },
    ];
    return { ok: true, slug, files, avisos: res.avisos, stats: res.stats };
  }

  return { SCHEMA, SCHEMA_V2, SCHEMAS, POSES, ROTULO_TIPOS, META, buildVideoRequest, parseVideo, validateVideo, videoPacote, posesFinais, slugify, fraseExigeRastreio, calcularRotulo, validarRotulos };
});
