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
  // Os seis sprites do Prof. Alê que existem em assets/prof_ale no estúdio.
  const POSES = ['explicar', 'dialogar', 'investigar', 'concluir', 'surpresa', 'reflexao'];
  const POSE_POR_BLOCO = { problematizacao: 'surpresa', contexto: 'dialogar', conceito: 'explicar', exemplo: 'investigar', visual: 'explicar', atividade: 'dialogar', exercicios: 'investigar', gabarito: 'concluir', avaliacao: 'reflexao', nota: 'reflexao', acessibilidade: 'dialogar' };
  const META = { minPalavras: 90, idealPalavras: 115, maxPalavras: 140, limitePalavras: 170, pisoPalavras: 50, palavrasPorSegundo: 3.0, maxPalavrasFrase: 22, avisoPalavrasFrase: 25 };

  const strip = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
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
      'RASTREIO: em "afirmacoes", para cada frase que afirma um fato, um conceito, um número ou uma regra, informe "frase" (índice a partir de 0), "bloco" (o id do material) e "trecho" (copie até 15 palavras do bloco que sustentam a frase). Gancho e fechamento podem ficar de fora se só retomam a ideia.',
      '',
      'BLOCOS DO MATERIAL (use estes ids):',
      lista,
      '',
      'Responda com UM bloco de código JSON, sem texto antes nem depois, neste formato:',
      '{"schema":"' + SCHEMA + '","origem":{"titulo":"' + String(m.title).replace(/"/g, '\\"') + '"},"frases":["..."],"legendas":{},"poses":[{"frase":0,"pose":"surpresa"}],"afirmacoes":[{"frase":2,"bloco":"ID_REAL","trecho":"..."}],"notes":"o que ficou de fora e por quê"}',
    ].join('\n');
  }

  /* ---------- leitura e conferência ---------- */
  function parseVideo(text) {
    const r = C.parseModelJson(text);
    if (!r.ok) return r;
    if (!r.data || typeof r.data !== 'object' || Array.isArray(r.data)) return { ok: false, error: 'O JSON não é um objeto mathlab.video/1.' };
    return { ok: true, data: r.data };
  }

  function validateVideo(v, material) {
    const erros = [], avisos = [];
    const E = (t) => erros.push(t), A = (t) => avisos.push(t);
    if (!v || typeof v !== 'object') return { ok: false, erros: ['Roteiro vazio.'], avisos, stats: { frases: 0, palavras: 0, duracaoSeg: 0 } };
    if (v.schema !== SCHEMA) E('O campo "schema" deve ser "' + SCHEMA + '".');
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
    if (!afs.length && fr.length) A('Sem "afirmacoes": não dá para conferir de onde vem cada fato do vídeo.');
    afs.forEach((a, i) => {
      const n = i + 1;
      if (!a || !Number.isInteger(a.frase) || a.frase < 0 || a.frase >= fr.length) { E('Afirmação ' + n + ': a frase indicada não existe.'); return; }
      if (!material) return;
      const b = (material.blocks || []).find((x) => x.id === a.bloco);
      if (!b) { E('Afirmação ' + n + ': o bloco "' + a.bloco + '" não existe neste material.'); return; }
      const t = strip(a.trecho).replace(/\s+/g, ' ').trim();
      if (t && !strip(plano(b.title + ' ' + b.content)).replace(/\s+/g, ' ').includes(t)) A('Afirmação ' + n + ': o trecho não foi achado literalmente no bloco "' + b.title + '". Confira se não é invenção da IA.');
    });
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
      'As cenas (`web/shots.js`) ainda precisam ser escritas para este roteiro.', '');
    return o.join('\n');
  }

  function videoPacote(v, material, opts) {
    opts = opts || {};
    const res = validateVideo(v, material);
    if (!res.ok) return { ok: false, erros: res.erros, avisos: res.avisos, stats: res.stats };
    const slug = opts.slug || slugify((v.origem && v.origem.titulo) || (material && material.title) || 'video');
    const base = 'projetos/' + slug + '/';
    const origem = Object.assign({}, v.origem || {}, material ? { titulo: material.title, disciplina: material.discipline || '', etapa: material.level || '', hash: C.hashConteudo(material) } : {});
    const contrato = Object.assign({}, v, { origem, poses: opts.avatar ? posesFinais(v, material).map((pose, frase) => ({ frase, pose })) : [] });
    const files = [
      { name: base + 'script.json', data: JSON.stringify(v.frases, null, 2) + '\n' },
      { name: base + 'captions.json', data: JSON.stringify(v.legendas || {}, null, 2) + '\n' },
      { name: base + 'brief.md', data: briefMd(v, material, slug, res.stats, opts) },
      { name: base + 'mathlab-video.json', data: JSON.stringify(contrato, null, 2) + '\n' },
    ];
    return { ok: true, slug, files, avisos: res.avisos, stats: res.stats };
  }

  return { SCHEMA, POSES, META, buildVideoRequest, parseVideo, validateVideo, videoPacote, posesFinais, slugify };
});
