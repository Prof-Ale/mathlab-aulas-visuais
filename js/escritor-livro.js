/* MathLab Aulas Visuais — Escritor Inteligente de Livros (mathlab.book/1)
   Módulo aditivo e offline: organiza briefing, voz do autor, pesquisa, esqueleto,
   lotes de prompts para LLM externa, importação das respostas, montagem de capítulos,
   revisão conjunta, análise local de linguagem e diagramação/exportação.
   Nenhuma chamada de rede e nenhuma chave de API: o autor leva o prompt à LLM que
   preferir (Claude, ChatGPT, Gemini ou outra) e traz a resposta de volta. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabEscritorLivro = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SCHEMA = 'mathlab.book/1';
  var VERSION = '1.0.0';
  var STORAGE_KEY = 'mathlab.book.v1';
  /* Trecho máximo de uma seção enviado aos lotes de linguagem/humanização.
     A resposta só pode substituir esse trecho; o restante é preservado. */
  var REVIEW_LIMIT = 16000;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function now() { return new Date().toISOString(); }
  function clone(x) { return JSON.parse(JSON.stringify(x == null ? null : x)); }
  function num(x, fallback) { var n = Number(x); return Number.isFinite(n) ? n : fallback; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function stripAccents(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function wordsOf(text) {
    var m = String(text || '').replace(/```[\s\S]*?```/g, ' ').match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu);
    return m || [];
  }
  function wordCount(text) { return wordsOf(text).length; }
  function sentencesOf(text) {
    return String(text || '').replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ"“—-])/)
      .map(function (s) { return s.trim(); }).filter(function (s) { return wordCount(s) >= 2; });
  }
  function syllables(word) {
    var w = stripAccents(word).replace(/[^a-z]/g, '');
    if (!w) return 0;
    var groups = w.match(/[aeiouy]+/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  var TYPES = {
    didatico: 'Livro didático / apostila',
    tecnico: 'Livro técnico ou profissional',
    naoficcao: 'Não ficção / ensaio',
    ficcao: 'Ficção / romance / conto longo',
    memorias: 'Memórias / biografia'
  };
  var BATCH_KINDS = {
    pesquisa: 'Pesquisa e fontes',
    esqueleto: 'Esqueleto da obra',
    secao: 'Escrita de seção (lote)',
    continuidade: 'Continuidade e coerência',
    factcheck: 'Checagem factual',
    linguagem: 'Correção de linguagem (PT-BR)',
    humanizar: 'Humanizar preservando a voz',
    'revisao-final': 'Revisão final da obra',
    'capa-sinopse': 'Capa, sinopse e quarta capa'
  };
  var AI_CLICHES = [
    'é importante ressaltar', 'vale ressaltar', 'no mundo atual', 'nos dias de hoje',
    'em um mundo cada vez mais', 'desempenha um papel fundamental', 'papel crucial',
    'mergulhe', 'embarque nessa jornada', 'neste capítulo, vamos explorar',
    'em suma', 'por fim, mas não menos importante', 'além disso, é importante',
    'não apenas', 'mas também', 'verdadeiro divisor de águas', 'revolucionar a forma como'
  ];
  var CLOSING_ITEMS = [
    ['estrutura', 'Estrutura e sumário conferidos capítulo a capítulo'],
    ['fontes', 'Fontes verificadas; nenhuma referência inventada ou sem conferência'],
    ['linguagem', 'Revisão de linguagem PT-BR concluída'],
    ['voz', 'Voz do autor preservada e lida em voz alta pelo autor'],
    ['continuidade', 'Continuidade, termos, nomes e números conferidos'],
    ['direitos', 'Direitos de textos, imagens e citações conferidos'],
    ['diagramacao', 'Diagramação conferida (capa, sumário, quebras, margens)'],
    ['prova', 'Prova final lida no formato de saída (PDF/EPUB/impresso)']
  ];

  function emptySection(title) {
    return { id: uid('sec'), title: title || 'Nova seção', goal: '', targetWords: 1200,
      text: '', summary: '', notes: '', status: 'planejada', versions: [] };
  }
  function emptyChapter(title) {
    return { id: uid('cap'), title: title || 'Novo capítulo', goal: '', tension: '',
      targetWords: 3600, status: 'planejado', sections: [emptySection('Abertura')] };
  }
  function createProject(seed) {
    var p = {
      schema: SCHEMA, version: VERSION, id: uid('livro'), createdAt: now(), updatedAt: now(),
      meta: { title: '', subtitle: '', author: '', type: 'didatico', audience: '', objective: '',
        theme: '', pagesTarget: 120, wordsPerPage: 420, language: 'pt-BR', llm: 'Claude', batchWords: 1600 },
      voice: { sample: '', traits: '', avoid: '', person: '', tense: '', register: '', lockedExamples: '' },
      bible: { premise: '', thesisOrArc: '', glossary: '', charactersOrConcepts: '', rules: '', continuity: '' },
      research: [], chapters: [], batches: [], reviews: [], outlineBackups: [],
      layout: { paper: 'a5', font: 'serif', lineHeight: 1.55, includeToc: true,
        includeReferences: true, includeGlossary: true, coverNote: '' },
      closing: { checklist: {}, validatedBy: '', validatedAt: '', overrideNote: '' }
    };
    if (seed && typeof seed === 'object') {
      var merged = normalizeProject(Object.assign({}, p, seed, {
        meta: Object.assign({}, p.meta, seed.meta || {}),
        voice: Object.assign({}, p.voice, seed.voice || {}),
        bible: Object.assign({}, p.bible, seed.bible || {}),
        layout: Object.assign({}, p.layout, seed.layout || {}),
        closing: Object.assign({}, p.closing, seed.closing || {})
      }));
      return merged;
    }
    return p;
  }
  function normalizeProject(input) {
    var base = {
      schema: SCHEMA, version: VERSION, id: uid('livro'), createdAt: now(), updatedAt: now(),
      meta: { title: '', subtitle: '', author: '', type: 'didatico', audience: '', objective: '', theme: '',
        pagesTarget: 120, wordsPerPage: 420, language: 'pt-BR', llm: 'Claude', batchWords: 1600 },
      voice: { sample: '', traits: '', avoid: '', person: '', tense: '', register: '', lockedExamples: '' },
      bible: { premise: '', thesisOrArc: '', glossary: '', charactersOrConcepts: '', rules: '', continuity: '' },
      research: [], chapters: [], batches: [], reviews: [], outlineBackups: [],
      layout: { paper: 'a5', font: 'serif', lineHeight: 1.55, includeToc: true, includeReferences: true, includeGlossary: true, coverNote: '' },
      closing: { checklist: {}, validatedBy: '', validatedAt: '', overrideNote: '' }
    };
    if (!input || typeof input !== 'object') return base;
    var p = Object.assign({}, base, clone(input));
    p.schema = SCHEMA;
    p.meta = Object.assign({}, base.meta, input.meta || {});
    p.voice = Object.assign({}, base.voice, input.voice || {});
    p.bible = Object.assign({}, base.bible, input.bible || {});
    p.layout = Object.assign({}, base.layout, input.layout || {});
    p.closing = Object.assign({}, base.closing, input.closing || {});
    p.closing.checklist = (input.closing && input.closing.checklist) || {};
    p.meta.pagesTarget = clamp(num(p.meta.pagesTarget, 120), 5, 2000);
    p.meta.wordsPerPage = clamp(num(p.meta.wordsPerPage, 420), 150, 900);
    p.meta.batchWords = clamp(num(p.meta.batchWords, 1600), 400, 6000);
    if (!TYPES[p.meta.type]) p.meta.type = 'didatico';
    p.research = Array.isArray(input.research) ? input.research.map(function (r) {
      r = r || {};
      return { id: r.id || uid('fonte'), question: String(r.question || ''), source: String(r.source || ''),
        url: String(r.url || ''), notes: String(r.notes || ''),
        status: ['pendente', 'verificada', 'descartada'].includes(r.status) ? r.status : 'pendente' };
    }) : [];
    p.chapters = Array.isArray(input.chapters) ? input.chapters.map(function (c) {
      c = c || {};
      var sections = Array.isArray(c.sections) && c.sections.length ? c.sections : [emptySection('Abertura')];
      return { id: c.id || uid('cap'), title: String(c.title || 'Capítulo sem título'),
        goal: String(c.goal || ''), tension: String(c.tension || ''),
        targetWords: clamp(num(c.targetWords, 3600), 0, 200000),
        status: String(c.status || 'planejado'),
        sections: sections.map(function (s) {
          s = s || {};
          return { id: s.id || uid('sec'), title: String(s.title || 'Seção sem título'),
            goal: String(s.goal || ''), targetWords: clamp(num(s.targetWords, 1200), 0, 100000),
            text: String(s.text || ''), summary: String(s.summary || ''), notes: String(s.notes || ''),
            status: String(s.status || (s.text ? 'rascunho' : 'planejada')),
            versions: Array.isArray(s.versions) ? s.versions.slice(-20) : [] };
        }) };
    }) : [];
    p.batches = Array.isArray(input.batches) ? input.batches.filter(Boolean).map(function (b) {
      return { id: String(b.id || uid('lote')), kind: BATCH_KINDS[b.kind] ? b.kind : 'secao',
        chapterId: b.chapterId || '', sectionId: b.sectionId || '', part: num(b.part, 1), parts: num(b.parts, 1),
        title: String(b.title || ''), prompt: String(b.prompt || ''),
        sourceChars: Math.max(0, Math.floor(num(b.sourceChars, 0))),
        status: ['pendente', 'enviado', 'recebido', 'aplicado'].includes(b.status) ? b.status : 'pendente',
        createdAt: b.createdAt || now(), responseAt: b.responseAt || '' };
    }) : [];
    p.reviews = Array.isArray(input.reviews) ? input.reviews.slice(-200) : [];
    /* Cópias dos capítulos anteriores a uma troca de esqueleto (máx. 3),
       para a substituição nunca ser irreversível. */
    p.outlineBackups = Array.isArray(input.outlineBackups)
      ? input.outlineBackups.filter(function (b) { return b && Array.isArray(b.chapters); }).slice(-3)
          .map(function (b) { return { at: String(b.at || ''), chapters: clone(b.chapters) }; })
      : [];
    return p;
  }

  function allSections(p) {
    var out = [];
    (p.chapters || []).forEach(function (c, ci) {
      (c.sections || []).forEach(function (s, si) { out.push({ chapter: c, section: s, chapterIndex: ci, sectionIndex: si }); });
    });
    return out;
  }
  function findChapter(p, id) { return (p.chapters || []).find(function (c) { return c.id === id; }) || null; }
  function findSection(p, chapterId, sectionId) {
    var c = findChapter(p, chapterId);
    if (!c) return null;
    return (c.sections || []).find(function (s) { return s.id === sectionId; }) || null;
  }
  function projectWords(p) {
    return allSections(p).reduce(function (acc, x) { return acc + wordCount(x.section.text); }, 0);
  }
  function targetWords(p) { return Math.round(num(p.meta.pagesTarget, 120) * num(p.meta.wordsPerPage, 420)); }

  function voiceMetrics(text) {
    var words = wordsOf(text), sentences = sentencesOf(text);
    if (!words.length) return null;
    var lower = words.map(stripAccents);
    var unique = new Set(lower).size;
    var lengths = sentences.map(wordCount).sort(function (a, b) { return a - b; });
    var freq = {};
    lower.forEach(function (w) { if (w.length > 3) freq[w] = (freq[w] || 0) + 1; });
    var top = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 8);
    return {
      words: words.length, sentences: sentences.length,
      avgSentence: sentences.length ? +(words.length / sentences.length).toFixed(1) : 0,
      medianSentence: lengths.length ? lengths[Math.floor(lengths.length / 2)] : 0,
      lexicalDiversity: +(unique / words.length).toFixed(3),
      firstPerson: lower.filter(function (w) { return ['eu', 'meu', 'minha', 'meus', 'minhas', 'nos', 'nossa', 'nosso'].includes(w); }).length,
      questions: (String(text).match(/\?/g) || []).length,
      exclamations: (String(text).match(/!/g) || []).length,
      dialogueMarks: (String(text).match(/(^|\n)\s*—/g) || []).length,
      topWords: top
    };
  }
  function analyzeText(text, voiceSample) {
    var words = wordsOf(text), sentences = sentencesOf(text);
    var plain = stripAccents(text);
    var cliches = AI_CLICHES.filter(function (c) { return plain.includes(stripAccents(c)); });
    var longSentences = sentences.filter(function (s) { return wordCount(s) > 38; }).length;
    var repeated = [];
    var grams = {};
    var lower = words.map(stripAccents);
    for (var i = 0; i + 3 < lower.length; i++) {
      var g = lower.slice(i, i + 4).join(' ');
      if (g.length > 18) grams[g] = (grams[g] || 0) + 1;
    }
    Object.keys(grams).forEach(function (g) { if (grams[g] >= 3) repeated.push(g + ' (' + grams[g] + '×)'); });
    var syll = words.reduce(function (a, w) { return a + syllables(w); }, 0);
    var flesch = words.length && sentences.length
      ? Math.round(248.835 - 1.015 * (words.length / sentences.length) - 84.6 * (syll / words.length)) : null;
    var vm = voiceSample ? voiceMetrics(voiceSample) : null;
    var tm = voiceMetrics(text);
    return {
      words: words.length, sentences: sentences.length,
      avgSentence: sentences.length ? +(words.length / sentences.length).toFixed(1) : 0,
      longSentences: longSentences, cliches: cliches, repeated: repeated.slice(0, 8),
      placeholders: (String(text || '').match(/\[(VERIFICAR|TODO|FONTE|COMPLETAR)[^\]]*\]/gi) || []).length,
      fleschApprox: flesch,
      voiceDelta: vm && tm ? +(tm.avgSentence - vm.avgSentence).toFixed(1) : null
    };
  }
  function analyzeProject(p) {
    p = normalizeProject(p);
    var sections = allSections(p);
    var words = projectWords(p), target = targetWords(p);
    var issues = [];
    function add(level, text) { issues.push({ level: level, text: text }); }
    if (!p.meta.title.trim()) add('bloqueio', 'A obra ainda não tem título.');
    if (!p.meta.audience.trim()) add('aviso', 'Público-alvo não definido: a LLM vai chutar o nível de linguagem.');
    if (!p.voice.sample.trim() && !p.voice.traits.trim()) add('aviso', 'Sem amostra nem descrição da voz do autor: risco de texto genérico.');
    if (!p.chapters.length) add('bloqueio', 'Sem esqueleto: nenhum capítulo criado.');
    var empty = sections.filter(function (x) { return !x.section.text.trim(); });
    if (empty.length) add('bloqueio', empty.length + ' seção(ões) ainda sem texto.');
    var unverified = p.research.filter(function (r) { return r.status === 'pendente'; });
    if (unverified.length) add('aviso', unverified.length + ' fonte(s)/pergunta(s) de pesquisa pendente(s) de verificação.');
    if (p.meta.type !== 'ficcao' && !p.research.some(function (r) { return r.status === 'verificada'; })) {
      add('aviso', 'Nenhuma fonte marcada como verificada para uma obra não ficcional.');
    }
    var fullText = sections.map(function (x) { return x.section.text; }).join('\n\n');
    var a = analyzeText(fullText, p.voice.sample);
    if (a.placeholders) add('bloqueio', a.placeholders + ' marcador(es) [VERIFICAR/TODO] ainda no manuscrito.');
    if (a.cliches.length) add('aviso', 'Expressões com cara de IA detectadas: ' + a.cliches.slice(0, 5).join('; ') + '.');
    if (a.longSentences) add('aviso', a.longSentences + ' frase(s) com mais de 38 palavras: revisar clareza.');
    if (a.repeated.length) add('info', 'Trechos repetidos: ' + a.repeated.slice(0, 3).join('; ') + '.');
    if (a.voiceDelta !== null && Math.abs(a.voiceDelta) > 6) {
      add('aviso', 'Ritmo distante da amostra do autor: frases em média ' +
        (a.voiceDelta > 0 ? a.voiceDelta + ' palavras mais longas' : Math.abs(a.voiceDelta) + ' palavras mais curtas') + '.');
    }
    var titles = {};
    p.chapters.forEach(function (c) {
      var k = stripAccents(c.title);
      if (titles[k]) add('aviso', 'Título de capítulo repetido: “' + c.title + '”.');
      titles[k] = true;
      if (!c.goal.trim()) add('info', 'Capítulo “' + c.title + '” sem objetivo/argumento declarado.');
    });
    var doneChecklist = CLOSING_ITEMS.filter(function (it) { return p.closing.checklist[it[0]]; }).length;
    return {
      words: words, targetWords: target,
      pagesApprox: +(words / Math.max(1, p.meta.wordsPerPage)).toFixed(1),
      progress: target ? clamp(Math.round(words / target * 100), 0, 999) : 0,
      chapters: p.chapters.length, sections: sections.length,
      sectionsWithText: sections.length - empty.length,
      batchesPending: p.batches.filter(function (b) { return b.status === 'pendente' || b.status === 'enviado'; }).length,
      batchesApplied: p.batches.filter(function (b) { return b.status === 'aplicado'; }).length,
      analysis: a, issues: issues,
      blockers: issues.filter(function (i) { return i.level === 'bloqueio'; }),
      checklistDone: doneChecklist, checklistTotal: CLOSING_ITEMS.length,
      readyToClose: !issues.some(function (i) { return i.level === 'bloqueio'; }) && doneChecklist === CLOSING_ITEMS.length
    };
  }

  function typeGuidance(p) {
    switch (p.meta.type) {
      case 'didatico': return [
        'Obra didática: progressão do conceito cotidiano ao científico, exemplos antes da formalização quando ajudar,',
        'objetivo de aprendizagem explícito por capítulo, checagem de compreensão, erro típico e retomada.',
        'Não invente habilidade curricular, norma ou dado: sem fonte verificada, marque [VERIFICAR: ...].'
      ].join(' ');
      case 'ficcao': return [
        'Obra de ficção: cena antes de explicação, desejo/obstáculo claros, diálogo com subtexto,',
        'continuidade de nomes, tempo, lugar e ponto de vista. Não resuma o que pode ser mostrado em cena.'
      ].join(' ');
      case 'memorias': return 'Memórias/biografia: só afirme como fato o que estiver nas fontes ou na Bíblia da obra; memória incerta deve ser sinalizada como memória, nunca disfarçada de documento.';
      case 'tecnico': return 'Obra técnica: precisão terminológica, procedimento verificável, condições e limites de aplicação, alerta de segurança quando houver risco. Número sem fonte vira [VERIFICAR: ...].';
      default: return 'Não ficção: tese clara, evidência antes da opinião, contra-argumento tratado com justiça, nenhuma referência inventada.';
    }
  }
  function llmGuidance(p) {
    var llm = String(p.meta.llm || '');
    if (/claude/i.test(llm)) return 'Destino: Claude — priorize fluidez, tom natural em trecho longo e revisão fina de estilo sem engessar.';
    if (/chatgpt|gpt/i.test(llm)) return 'Destino: ChatGPT — priorize escaleta, diálogo, alternativas de passagem difícil e clareza estrutural.';
    if (/gemini/i.test(llm)) return 'Destino: Gemini — priorize pesquisa, organização de fontes e objetividade factual; separe fato, inferência e opinião.';
    return 'Destino: LLM externa à escolha do autor — siga o contrato de saída à risca para a importação funcionar.';
  }
  function sourcesBlock(p) {
    var verified = p.research.filter(function (r) { return r.status === 'verificada'; });
    var pending = p.research.filter(function (r) { return r.status === 'pendente'; });
    var lines = [];
    if (verified.length) {
      lines.push('FONTES VERIFICADAS PELO AUTOR (cite como [F1], [F2]...; reescreva com suas palavras, nunca copie trechos longos):');
      verified.forEach(function (r, i) {
        lines.push('[F' + (i + 1) + '] ' + [r.source, r.url, r.notes].filter(Boolean).join(' — '));
      });
    } else lines.push('FONTES VERIFICADAS: nenhuma ainda. Não invente referência, autor, ano, página, norma ou estatística.');
    if (pending.length) {
      lines.push('PERGUNTAS AINDA NÃO VERIFICADAS (trate como hipótese e marque [VERIFICAR: ...] onde usar):');
      pending.forEach(function (r) { lines.push('- ' + (r.question || r.source)); });
    }
    return lines.join('\n');
  }
  function voiceBlock(p) {
    var v = p.voice, lines = ['VOZ DO AUTOR (preserve; não “melhore” apagando a identidade):'];
    if (v.traits) lines.push('- Traços: ' + v.traits);
    if (v.person) lines.push('- Pessoa/narrador: ' + v.person);
    if (v.tense) lines.push('- Tempo verbal predominante: ' + v.tense);
    if (v.register) lines.push('- Registro: ' + v.register);
    if (v.avoid) lines.push('- Evitar sempre: ' + v.avoid);
    if (v.lockedExamples) lines.push('- Frases/expressões do autor a respeitar:\n' + v.lockedExamples);
    if (v.sample) {
      var m = voiceMetrics(v.sample);
      lines.push('- Amostra real do autor (imite ritmo e escolhas, sem copiar o conteúdo):\n"""' +
        v.sample.slice(0, 2500) + '"""');
      if (m) lines.push('- Ritmo medido da amostra: frases de ~' + m.avgSentence + ' palavras; diversidade lexical ' + m.lexicalDiversity + '.');
    }
    if (lines.length === 1) lines.push('- Ainda não descrita: escreva em português brasileiro claro, humano e concreto, sem clichê de IA.');
    return lines.join('\n');
  }
  function bibleBlock(p) {
    var b = p.bible, lines = ['BÍBLIA DA OBRA (continuidade travada):'];
    if (b.premise) lines.push('- Premissa: ' + b.premise);
    if (b.thesisOrArc) lines.push('- Tese/arco: ' + b.thesisOrArc);
    if (b.charactersOrConcepts) lines.push('- Personagens/conceitos e estado atual:\n' + b.charactersOrConcepts);
    if (b.glossary) lines.push('- Glossário travado (use exatamente estes termos):\n' + b.glossary);
    if (b.rules) lines.push('- Regras do universo/da obra:\n' + b.rules);
    if (b.continuity) lines.push('- Continuidade já estabelecida:\n' + b.continuity);
    if (lines.length === 1) lines.push('- Ainda vazia: não crie fato estrutural novo sem sinalizar [DECISÃO DO AUTOR: ...].');
    return lines.join('\n');
  }
  function outlineBlock(p) {
    if (!p.chapters.length) return 'ESQUELETO ATUAL: nenhum capítulo ainda.';
    return 'ESQUELETO ATUAL:\n' + p.chapters.map(function (c, i) {
      return (i + 1) + '. ' + c.title + (c.goal ? ' — ' + c.goal : '') +
        '\n   Seções: ' + c.sections.map(function (s) { return s.title; }).join(' · ');
    }).join('\n');
  }
  function contextPack(p, chapter, section) {
    var parts = [
      'OBRA: “' + (p.meta.title || '(sem título)') + '”' + (p.meta.subtitle ? ' — ' + p.meta.subtitle : ''),
      'Tipo: ' + (TYPES[p.meta.type] || p.meta.type) + ' · Público: ' + (p.meta.audience || '(definir)') +
        ' · Meta: ~' + p.meta.pagesTarget + ' páginas (~' + targetWords(p).toLocaleString('pt-BR') + ' palavras)',
      p.meta.objective ? 'Objetivo da obra: ' + p.meta.objective : '',
      p.meta.theme ? 'Tema/assunto: ' + p.meta.theme : '',
      typeGuidance(p), llmGuidance(p), voiceBlock(p), bibleBlock(p), sourcesBlock(p), outlineBlock(p)
    ];
    if (chapter) {
      parts.push('CAPÍTULO EM TRABALHO: “' + chapter.title + '”' +
        (chapter.goal ? '\nObjetivo/argumento: ' + chapter.goal : '') +
        (chapter.tension ? '\nTensão/pergunta que move o capítulo: ' + chapter.tension : ''));
    }
    if (section) {
      parts.push('SEÇÃO EM TRABALHO: “' + section.title + '”' +
        (section.goal ? '\nObjetivo da seção: ' + section.goal : '') +
        (section.summary ? '\nResumo do que já foi escrito nela: ' + section.summary : '') +
        (section.notes ? '\nNotas do autor: ' + section.notes : ''));
    }
    return parts.filter(Boolean).join('\n\n');
  }
  /* Trecho da seção que cabe num lote de revisão: corta numa fronteira de
     parágrafo quando possível e declara o corte. O que ficar fora do trecho
     NÃO foi enviado e nunca pode ser substituído pela resposta. */
  function reviewSlice(text) {
    var full = String(text || '');
    if (full.length <= REVIEW_LIMIT) return { text: full, chars: full.length, total: full.length, partial: false };
    var cut = full.lastIndexOf('\n\n', REVIEW_LIMIT);
    if (cut < REVIEW_LIMIT * 0.6) cut = REVIEW_LIMIT;
    return { text: full.slice(0, cut), chars: cut, total: full.length, partial: true };
  }
  function reviewScopeNote(section) {
    var s = reviewSlice(section ? section.text : '');
    return s.partial
      ? 'ATENÇÃO — TRECHO PARCIAL: a seção tem ' + s.total + ' caracteres e este lote envia só os ' +
        s.chars + ' primeiros. Devolva SOMENTE esse trecho revisado; o restante da seção não foi ' +
        'enviado, será preservado automaticamente e não deve ser reescrito nem resumido.'
      : 'A seção inteira vai neste lote; devolva a seção inteira revisada.';
  }
  function outputContract(batchId, kind) {
    var lines = [
      'CONTRATO DE SAÍDA (obrigatório para importar de volta ao MathLab):',
      'Responda SOMENTE com os blocos abaixo, sem preâmbulo, sem despedida e sem explicar o que fez.',
      '<<<MATHLAB_BLOCO id="' + batchId + '" tipo="' + kind + '">>>',
      kind === 'esqueleto'
        ? '{ JSON válido no formato pedido }'
        : '(conteúdo do lote aqui, em Markdown simples: ## para subtítulo, **negrito**, listas com - )',
      '<<<FIM_BLOCO>>>'
    ];
    if (kind === 'secao') {
      lines.push('<<<MATHLAB_BLOCO id="' + batchId + '-resumo" tipo="resumo-continuidade">>>');
      lines.push('(3 a 6 linhas: o que foi estabelecido, termos/nomes novos, onde parou e o que a próxima parte deve retomar)');
      lines.push('<<<FIM_BLOCO>>>');
    }
    return lines.join('\n');
  }
  function buildPrompt(p, spec) {
    p = normalizeProject(p); spec = spec || {};
    var kind = BATCH_KINDS[spec.kind] ? spec.kind : 'secao';
    var chapter = spec.chapterId ? findChapter(p, spec.chapterId) : null;
    var section = chapter && spec.sectionId ? findSection(p, chapter.id, spec.sectionId) : null;
    var batchId = spec.id || (kind + (chapter ? '-' + chapter.id : '') + (section ? '-' + section.id : '') +
      (spec.parts && spec.parts > 1 ? '-parte-' + (spec.part || 1) : ''));
    var target = clamp(num(spec.targetWords, p.meta.batchWords), 200, 8000);
    var task = '';
    if (kind === 'pesquisa') {
      task = [
        'TAREFA — PESQUISA ANTES DA PROSA.',
        'Para cada pergunta pendente abaixo, entregue: (1) resposta curta e verificável; (2) fonte real com autor/instituição, título, ano e URL quando existir;',
        '(3) nível de confiança; (4) o que continua incerto. Se não souber ou não puder verificar, escreva NÃO VERIFICADO — nunca invente fonte.',
        'Separe fato, inferência e opinião. Termine com uma lista “o que o autor precisa conferir pessoalmente”.',
        'Perguntas:\n' + (p.research.filter(function (r) { return r.status === 'pendente'; })
          .map(function (r, i) { return (i + 1) + '. ' + (r.question || r.source); }).join('\n') || '- (adicione perguntas na etapa Pesquisa)')
      ].join('\n');
    } else if (kind === 'esqueleto') {
      var chaptersGuess = clamp(Math.round(p.meta.pagesTarget / 12), 3, 40);
      task = [
        'TAREFA — ESQUELETO PRIMEIRO, SEM PROSA.',
        'Proponha a arquitetura completa da obra para ~' + p.meta.pagesTarget + ' páginas (referência inicial: cerca de ' + chaptersGuess + ' capítulos, ajuste com justificativa no campo goal).',
        'Cada capítulo precisa de: argumento/objetivo, tensão ou pergunta que o move, e seções com objetivo próprio.',
        'Nada de capítulo genérico (“Introdução”, “Conclusão” vazios): título deve prometer conteúdo concreto.',
        'Distribua targetWords somando aproximadamente ' + targetWords(p) + ' palavras.',
        'Responda o bloco principal SOMENTE com JSON válido neste formato:',
        '{"chapters":[{"title":"...","goal":"...","tension":"...","targetWords":3600,"sections":[{"title":"...","goal":"...","targetWords":1200}]}]}'
      ].join('\n');
    } else if (kind === 'secao') {
      var part = num(spec.part, 1), parts = num(spec.parts, 1);
      var tail = section && section.text ? section.text.slice(-1800) : '';
      task = [
        'TAREFA — ESCREVER ESTE LOTE, E SÓ ESTE LOTE.',
        'Escreva a ' + (parts > 1 ? 'parte ' + part + ' de ' + parts + ' da seção' : 'seção') +
          ' com aproximadamente ' + target + ' palavras (aceitável: ±15%). Bloco curto e coerente vale mais que texto longo e vago.',
        'Comece direto no conteúdo, sem anunciar o que vai fazer. Termine em ponto que puxe a próxima parte, sem fechar a obra.',
        p.meta.type === 'didatico'
          ? 'Didático: abra com situação/pergunta concreta, desenvolva o conceito, traga exemplo resolvido, aponte o erro típico e feche com checagem rápida de compreensão.'
          : p.meta.type === 'ficcao'
            ? 'Ficção: entre em cena, mostre desejo e obstáculo em ação e diálogo, e saia da cena com algo mudado.'
            : 'Desenvolva uma ideia por vez, com evidência e exemplo concreto antes de generalizar.',
        'Humanizado de verdade: frases de tamanhos variados, palavras concretas, zero clichê de IA, zero enchimento.',
        tail ? 'CONTINUAÇÃO — o texto já escrito termina assim (continue daí, sem repetir):\n"""' + tail + '"""' : 'É o início desta seção: não repita o título como primeira frase.'
      ].join('\n');
    } else if (kind === 'continuidade') {
      task = [
        'TAREFA — AUDITORIA DE CONTINUIDADE DESTE CAPÍTULO (não reescreva).',
        'Liste, com trecho citado curto: contradições, termos que mudaram de nome, números/datas divergentes, promessas não cumpridas, repetições e saltos de lógica.',
        'Para cada achado: gravidade (alta/média/baixa) e correção sugerida em uma frase. Se não houver achado, diga isso explicitamente.',
        'TEXTO DO CAPÍTULO:\n"""' + (chapter ? chapter.sections.map(function (s) { return '## ' + s.title + '\n' + s.text; }).join('\n\n').slice(0, 24000) : '') + '"""'
      ].join('\n');
    } else if (kind === 'factcheck') {
      task = [
        'TAREFA — CHECAGEM FACTUAL DESTA SEÇÃO (não reescreva o texto).',
        'Extraia cada afirmação verificável (número, data, nome, norma, citação, causa-efeito) e classifique: CONFIRMADA pela fonte indicada / SEM FONTE / SUSPEITA.',
        'Nunca invente uma fonte para “confirmar”. Para SEM FONTE e SUSPEITA, diga exatamente o que o autor deve conferir e onde.',
        'TEXTO:\n"""' + (section ? section.text.slice(0, 16000) : '') + '"""'
      ].join('\n');
    } else if (kind === 'linguagem') {
      task = [
        'TAREFA — CORREÇÃO DE LINGUAGEM EM PORTUGUÊS BRASILEIRO, PRESERVANDO A VOZ.',
        'Corrija ortografia, acentuação, concordância, regência, crase, pontuação e clareza. Corte redundância e frase enrolada.',
        'NÃO mude fato, número, nome, ordem das ideias nem o jeito de falar do autor. Não deixe o texto “com cara de IA”.',
        'Devolva o trecho corrigido no bloco principal (ele substitui só o trecho enviado, com a versão antiga guardada).',
        reviewScopeNote(section),
        'TEXTO ATUAL:\n"""' + (section ? reviewSlice(section.text).text : '') + '"""'
      ].join('\n');
    } else if (kind === 'humanizar') {
      task = [
        'TAREFA — HUMANIZAR SEM APAGAR O AUTOR.',
        'Reescreva só onde soar genérico, robótico ou com clichê de IA. Varie o ritmo das frases, troque abstração por concretude,',
        'mantenha fatos, estrutura e as expressões próprias do autor. Se um trecho já soa humano, deixe como está.',
        'Devolva o trecho humanizado no bloco principal.',
        reviewScopeNote(section),
        'TEXTO ATUAL:\n"""' + (section ? reviewSlice(section.text).text : '') + '"""'
      ].join('\n');
    } else if (kind === 'revisao-final') {
      task = [
        'TAREFA — REVISÃO FINAL DA OBRA INTEIRA (relatório, sem reescrever).',
        'Avalie: promessa do título cumprida? capítulos em ordem certa? repetições entre capítulos? buracos de argumento/enredo?',
        'começo e fim conversam? termos consistentes? o que cortar sem perda? Entregue achados priorizados (alta/média/baixa) com capítulo indicado.',
        'RESUMO POR CAPÍTULO:\n' + p.chapters.map(function (c, i) {
          return (i + 1) + '. ' + c.title + ' — ' + c.sections.map(function (s) {
            return s.title + ' (' + wordCount(s.text) + ' palavras' + (s.summary ? ': ' + s.summary.slice(0, 240) : '') + ')';
          }).join('; ');
        }).join('\n')
      ].join('\n');
    } else if (kind === 'capa-sinopse') {
      task = [
        'TAREFA — EMBALAGEM EDITORIAL.',
        'Entregue: 5 opções de título/subtítulo (se o atual puder melhorar), sinopse de contracapa (120–180 palavras),',
        'texto curto de orelha, descrição para loja online, 7 palavras-chave e um briefing visual de capa (conceito, cores, tipografia, o que evitar).',
        'Nada de promessa que o livro não cumpre, nada de superlativo vazio.'
      ].join('\n');
    }
    if (spec.instruction) task += '\n\nINSTRUÇÃO EXTRA DO AUTOR: ' + spec.instruction;
    return [
      'Você é o parceiro de escrita do autor. Criação e revisão são passagens separadas: faça só a tarefa deste lote.',
      '', contextPack(p, chapter, section), '', task, '', outputContract(batchId, kind)
    ].join('\n');
  }

  function makeBatch(p, spec) {
    var chapter = spec.chapterId ? findChapter(p, spec.chapterId) : null;
    var section = chapter && spec.sectionId ? findSection(p, chapter.id, spec.sectionId) : null;
    var id = spec.id || (spec.kind + (chapter ? '-' + chapter.id : '') + (section ? '-' + section.id : '') +
      (spec.parts && spec.parts > 1 ? '-parte-' + (spec.part || 1) : ''));
    var title = BATCH_KINDS[spec.kind] +
      (chapter ? ' · ' + chapter.title : '') + (section ? ' · ' + section.title : '') +
      (spec.parts > 1 ? ' · parte ' + spec.part + '/' + spec.parts : '');
    return { id: id, kind: spec.kind, chapterId: spec.chapterId || '', sectionId: spec.sectionId || '',
      part: num(spec.part, 1), parts: num(spec.parts, 1), title: title,
      sourceChars: (spec.kind === 'linguagem' || spec.kind === 'humanizar') && section
        ? reviewSlice(section.text).chars : 0,
      prompt: buildPrompt(p, Object.assign({}, spec, { id: id })),
      status: 'pendente', createdAt: now(), responseAt: '' };
  }
  /* Gera os lotes de escrita que faltam (e pesquisa/esqueleto quando cabem).
     Lote já aplicado nunca é recriado; lote pendente é regenerado com o contexto atual. */
  function planBatches(p, options) {
    p = normalizeProject(p); options = options || {};
    var specs = [];
    if (!p.chapters.length) specs.push({ kind: 'esqueleto' });
    if (p.research.some(function (r) { return r.status === 'pendente'; })) specs.push({ kind: 'pesquisa' });
    p.chapters.forEach(function (c) {
      c.sections.forEach(function (s) {
        var current = wordCount(s.text);
        var remaining = Math.max(0, num(s.targetWords, 1200) - current);
        if (!s.text.trim()) remaining = Math.max(remaining, Math.min(num(s.targetWords, 1200), p.meta.batchWords));
        if (remaining < 200) return;
        var parts = clamp(Math.ceil(remaining / p.meta.batchWords), 1, 60);
        for (var i = 1; i <= parts; i++) {
          specs.push({ kind: 'secao', chapterId: c.id, sectionId: s.id, part: i, parts: parts,
            targetWords: Math.min(p.meta.batchWords, remaining - (i - 1) * p.meta.batchWords) });
        }
      });
    });
    if (options.review) {
      p.chapters.forEach(function (c) {
        if (c.sections.some(function (s) { return s.text.trim(); })) {
          specs.push({ kind: 'continuidade', chapterId: c.id });
        }
        c.sections.forEach(function (s) {
          if (!s.text.trim()) return;
          specs.push({ kind: 'factcheck', chapterId: c.id, sectionId: s.id });
          specs.push({ kind: 'linguagem', chapterId: c.id, sectionId: s.id });
          specs.push({ kind: 'humanizar', chapterId: c.id, sectionId: s.id });
        });
      });
      specs.push({ kind: 'revisao-final' });
      specs.push({ kind: 'capa-sinopse' });
    }
    var applied = {};
    p.batches.forEach(function (b) { if (b.status === 'aplicado') applied[b.id] = b; });
    var fresh = specs.map(function (spec) { return makeBatch(p, spec); })
      .filter(function (b) { return !applied[b.id]; });
    p.batches = fresh.concat(Object.keys(applied).map(function (k) { return applied[k]; }));
    p.updatedAt = now();
    return p;
  }

  function parseResponse(text) {
    var raw = String(text || '');
    var blocks = [];
    var re = /<<<MATHLAB_BLOCO\s+id="([^"]+)"\s+tipo="([^"]+)"\s*>>>([\s\S]*?)<<<FIM_BLOCO>>>/g;
    var m;
    while ((m = re.exec(raw)) !== null) {
      blocks.push({ id: m[1], kind: m[2], content: m[3].trim() });
    }
    if (!blocks.length && raw.trim()) blocks.push({ id: '', kind: 'livre', content: raw.trim() });
    return blocks;
  }
  function extractJson(text) {
    var raw = String(text || '').replace(/```(?:json)?/gi, '').trim();
    var start = raw.indexOf('{'), end = raw.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try { return JSON.parse(raw.slice(start, end + 1)); } catch (e) { return null; }
  }
  function chaptersHaveText(chapters) {
    return (chapters || []).some(function (c) {
      return (c.sections || []).some(function (s) { return String(s.text || '').trim(); });
    });
  }
  function applyOutline(p, content, options) {
    var data = extractJson(content);
    if (!data || !Array.isArray(data.chapters) || !data.chapters.length) {
      return { ok: false, message: 'Não encontrei JSON de esqueleto válido na resposta.' };
    }
    /* Blindagem: esqueleto novo sobre obra com texto escrito nunca apaga em
       silêncio — exige confirmação explícita e guarda cópia recuperável. */
    var replacesText = chaptersHaveText(p.chapters);
    if (replacesText && !(options && options.confirmReplaceOutline)) {
      return { ok: false, needsConfirmation: true,
        message: 'Este esqueleto substituiria capítulos que já têm texto escrito (' +
          projectWords(p).toLocaleString('pt-BR') + ' palavras). Nada foi alterado: ' +
          'confirme explicitamente para aplicar — uma cópia dos capítulos atuais fica guardada e pode ser restaurada.' };
    }
    if (replacesText) {
      p.outlineBackups = (p.outlineBackups || [])
        .concat([{ at: now(), chapters: clone(p.chapters) }]).slice(-3);
    }
    p.chapters = data.chapters.slice(0, 80).map(function (c) {
      var chapter = emptyChapter(String(c.title || 'Capítulo sem título'));
      chapter.goal = String(c.goal || ''); chapter.tension = String(c.tension || '');
      chapter.targetWords = clamp(num(c.targetWords, 3600), 0, 200000);
      var sections = Array.isArray(c.sections) && c.sections.length ? c.sections : [{ title: 'Abertura' }];
      chapter.sections = sections.slice(0, 40).map(function (s) {
        var section = emptySection(String(s.title || 'Seção sem título'));
        section.goal = String(s.goal || '');
        section.targetWords = clamp(num(s.targetWords, 1200), 0, 100000);
        return section;
      });
      return chapter;
    });
    return { ok: true, message: 'Esqueleto aplicado: ' + p.chapters.length + ' capítulo(s).' +
      (replacesText ? ' Os capítulos anteriores ficaram guardados e podem ser restaurados na etapa 3.' : '') +
      ' Revise títulos e objetivos antes de gerar os lotes.' };
  }
  /* Restaura a cópia mais recente guardada antes de uma troca de esqueleto.
     Os capítulos atuais também são guardados, para a restauração ser reversível. */
  function restoreOutlineBackup(p) {
    p = normalizeProject(p);
    var backups = p.outlineBackups || [];
    if (!backups.length) return { project: p, ok: false, message: 'Nenhuma cópia de capítulos anteriores guardada.' };
    var last = backups[backups.length - 1];
    var current = clone(p.chapters);
    p.chapters = clone(last.chapters);
    p.outlineBackups = backups.slice(0, -1)
      .concat(chaptersHaveText(current) ? [{ at: now(), chapters: current }] : []).slice(-3);
    p.updatedAt = now();
    return { project: normalizeProject(p), ok: true,
      message: 'Capítulos anteriores restaurados (' + p.chapters.length + ' capítulo(s), ' +
        projectWords(p).toLocaleString('pt-BR') + ' palavras).' };
  }
  /* Aplica a resposta de um lote. mode: 'append' (junta) ou 'replace' (substitui guardando versão). */
  function applyResponse(p, batchId, response, mode, options) {
    p = normalizeProject(p);
    var batch = p.batches.find(function (b) { return b.id === batchId; });
    if (!batch) return { project: p, ok: false, message: 'Lote não encontrado. Gere os lotes de novo.' };
    var blocks = parseResponse(response);
    if (!blocks.length) return { project: p, ok: false, message: 'Resposta vazia.' };
    var main = blocks.find(function (b) { return b.id === batch.id; }) || blocks[0];
    var summary = blocks.find(function (b) { return b.kind === 'resumo-continuidade'; });
    var result = { ok: true, message: 'Resposta aplicada ao lote “' + batch.title + '”.' };

    if (batch.kind === 'esqueleto') {
      result = applyOutline(p, main.content, options);
      if (!result.ok) return { project: p, ok: false, needsConfirmation: !!result.needsConfirmation, message: result.message };
    } else if (batch.kind === 'secao' || batch.kind === 'linguagem' || batch.kind === 'humanizar') {
      var section = findSection(p, batch.chapterId, batch.sectionId);
      if (!section) return { project: p, ok: false, message: 'A seção deste lote não existe mais.' };
      section.versions = (section.versions || []).concat([{ at: now(), origin: batch.kind, text: section.text }]).slice(-20);
      var replace = mode === 'replace' || batch.kind !== 'secao';
      /* Blindagem: lote de revisão só substitui o trecho que foi enviado.
         Se a seção era maior que o trecho, a cauda não revisada é preservada. */
      var preservedTail = '';
      if ((batch.kind === 'linguagem' || batch.kind === 'humanizar') && section.text.length > REVIEW_LIMIT) {
        var sentChars = batch.sourceChars > 0 ? Math.min(batch.sourceChars, section.text.length) : REVIEW_LIMIT;
        preservedTail = section.text.slice(sentChars);
      }
      section.text = replace || !section.text.trim()
        ? main.content + preservedTail
        : section.text.replace(/\s+$/, '') + '\n\n' + main.content;
      if (summary) section.summary = summary.content;
      section.status = batch.kind === 'secao' ? 'rascunho' : 'revisada';
      result.message = (replace ? 'Seção substituída' : 'Texto juntado à seção') +
        ' “' + section.title + '” (' + wordCount(section.text) + ' palavras). Versão anterior guardada no histórico.' +
        (preservedTail
          ? ' A seção era maior que o trecho enviado à LLM: os ' + preservedTail.length +
            ' caracteres finais, não revisados, foram preservados intactos.'
          : '');
    } else if (batch.kind === 'pesquisa') {
      p.research.push({ id: uid('fonte'), question: 'Resultado da pesquisa (conferir fonte a fonte)',
        source: '', url: '', notes: main.content.slice(0, 8000), status: 'pendente' });
      result.message = 'Pesquisa guardada como pendente: confira cada fonte e marque como verificada só depois de abrir e confirmar.';
    } else {
      p.reviews.push({ id: uid('rev'), at: now(), scope: batch.title, note: main.content.slice(0, 12000), decision: '' });
      result.message = 'Relatório guardado em Revisão conjunta. Nada do manuscrito foi alterado por este lote.';
    }
    batch.status = 'aplicado'; batch.responseAt = now(); p.updatedAt = now();
    return { project: p, ok: true, message: result.message };
  }

  function glossaryLines(p) {
    return String(p.bible.glossary || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  }
  function yamlStr(s) { return '"' + String(s || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
  function toMarkdown(p) {
    p = normalizeProject(p);
    var out = ['---', 'title: ' + yamlStr(p.meta.title || 'Sem título')];
    if (p.meta.subtitle) out.push('subtitle: ' + yamlStr(p.meta.subtitle));
    if (p.meta.author) out.push('author: ' + yamlStr(p.meta.author));
    out.push('lang: ' + (p.meta.language || 'pt-BR'), '---', '');
    p.chapters.forEach(function (c, i) {
      out.push('# ' + (i + 1) + '. ' + c.title, '');
      c.sections.forEach(function (s) {
        out.push('## ' + s.title, '');
        out.push(s.text.trim() || '<!-- seção ainda sem texto: ' + s.title + ' -->', '');
      });
    });
    if (p.layout.includeGlossary && glossaryLines(p).length) {
      out.push('# Glossário', '');
      glossaryLines(p).forEach(function (l) { out.push('- ' + l); });
      out.push('');
    }
    var refs = p.research.filter(function (r) { return r.status === 'verificada' && (r.source || r.url); });
    if (p.layout.includeReferences && refs.length) {
      out.push('# Referências', '');
      refs.forEach(function (r) { out.push('- ' + [r.source, r.url].filter(Boolean).join('. ')); });
      out.push('');
    }
    return out.join('\n');
  }
  function mdToHtml(md) {
    var lines = String(md || '').split('\n'), html = [], inList = false;
    function inline(s) {
      return esc(s)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
    }
    lines.forEach(function (line) {
      var t = line.trim();
      if (/^[-*]\s+/.test(t)) {
        if (!inList) { html.push('<ul>'); inList = true; }
        html.push('<li>' + inline(t.replace(/^[-*]\s+/, '')) + '</li>');
        return;
      }
      if (inList) { html.push('</ul>'); inList = false; }
      if (!t) return;
      if (/^###\s+/.test(t)) html.push('<h3>' + inline(t.replace(/^###\s+/, '')) + '</h3>');
      else if (/^##\s+/.test(t)) html.push('<h2>' + inline(t.replace(/^##\s+/, '')) + '</h2>');
      else if (/^#\s+/.test(t)) html.push('<h2>' + inline(t.replace(/^#\s+/, '')) + '</h2>');
      else if (/^>\s+/.test(t)) html.push('<blockquote>' + inline(t.replace(/^>\s+/, '')) + '</blockquote>');
      else if (/^---+$/.test(t)) html.push('<hr>');
      else html.push('<p>' + inline(t) + '</p>');
    });
    if (inList) html.push('</ul>');
    return html.join('\n');
  }
  function toPrintHtml(p) {
    p = normalizeProject(p);
    var paper = { a4: 'A4', a5: 'A5', '16x23': '160mm 230mm' }[p.layout.paper] || 'A5';
    var font = p.layout.font === 'sans'
      ? '"Segoe UI", Arial, sans-serif' : 'Georgia, "Times New Roman", serif';
    var lh = clamp(num(p.layout.lineHeight, 1.55), 1.2, 2.2);
    var toc = p.layout.includeToc
      ? '<nav class="toc"><h1>Sumário</h1><ol>' + p.chapters.map(function (c, i) {
          return '<li><a href="#cap-' + (i + 1) + '">' + esc(c.title) + '</a></li>';
        }).join('') + '</ol></nav>' : '';
    var chapters = p.chapters.map(function (c, i) {
      return '<section class="chapter" id="cap-' + (i + 1) + '"><h1><span>Capítulo ' + (i + 1) + '</span>' +
        esc(c.title) + '</h1>' + c.sections.map(function (s) {
          return '<h2>' + esc(s.title) + '</h2>' + mdToHtml(s.text || '');
        }).join('\n') + '</section>';
    }).join('\n');
    var refs = p.research.filter(function (r) { return r.status === 'verificada' && (r.source || r.url); });
    var back = '';
    if (p.layout.includeGlossary && glossaryLines(p).length) {
      back += '<section class="chapter"><h1>Glossário</h1><ul>' +
        glossaryLines(p).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></section>';
    }
    if (p.layout.includeReferences && refs.length) {
      back += '<section class="chapter"><h1>Referências</h1><ul>' +
        refs.map(function (r) { return '<li>' + esc([r.source, r.url].filter(Boolean).join('. ')) + '</li>'; }).join('') + '</ul></section>';
    }
    return '<!DOCTYPE html>\n<html lang="pt-BR"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + esc(p.meta.title || 'Livro') + '</title><style>' +
      '@page{size:' + paper + ';margin:20mm 18mm 22mm 18mm;@bottom-center{content:counter(page);font-size:10pt;color:#666}}' +
      'body{font-family:' + font + ';line-height:' + lh + ';color:#1d2433;margin:0;background:#eef1f7}' +
      '.sheet{max-width:820px;margin:0 auto;background:#fff;padding:44px 52px;box-sizing:border-box}' +
      '.cover{min-height:82vh;display:flex;flex-direction:column;justify-content:center;text-align:center;border:3px solid #14264f;padding:40px;box-sizing:border-box}' +
      '.cover h1{font-size:2.5em;color:#14264f;margin:.2em 0}.cover .sub{font-size:1.25em;color:#55607a}' +
      '.cover .aut{margin-top:3em;font-weight:700;letter-spacing:.04em}' +
      '.chapter{page-break-before:always}.chapter>h1{color:#14264f;border-bottom:4px solid #f2b705;padding-bottom:8px}' +
      '.chapter>h1 span{display:block;font-size:.45em;letter-spacing:.18em;text-transform:uppercase;color:#8a6d00}' +
      'h2{color:#14264f;margin-top:1.4em}p{text-align:justify;hyphens:auto;margin:.55em 0}' +
      'blockquote{border-left:4px solid #f2b705;margin:1em 0;padding:.2em 1em;color:#36486e}' +
      '.toc{page-break-before:always}.toc a{color:#14264f;text-decoration:none}.toc li{margin:.45em 0}' +
      '@media print{body{background:#fff}.sheet{max-width:none;padding:0}}' +
      '</style></head><body><main class="sheet">' +
      '<section class="cover"><h1>' + esc(p.meta.title || 'Sem título') + '</h1>' +
      (p.meta.subtitle ? '<p class="sub">' + esc(p.meta.subtitle) + '</p>' : '') +
      (p.meta.author ? '<p class="aut">' + esc(p.meta.author) + '</p>' : '') +
      (p.layout.coverNote ? '<p>' + esc(p.layout.coverNote) + '</p>' : '') + '</section>' +
      toc + chapters + back +
      '</main></body></html>';
  }
  function promptPack(p) {
    p = normalizeProject(p);
    return p.batches.filter(function (b) { return b.status !== 'aplicado'; }).map(function (b, i) {
      return '===== LOTE ' + (i + 1) + ' — ' + b.title + ' =====\n\n' + b.prompt;
    }).join('\n\n\n') || 'Nenhum lote pendente. Gere os lotes na etapa “Lotes para a LLM”.';
  }
  function exampleProject() {
    var p = createProject({
      meta: { title: 'Frações sem medo', subtitle: 'Um caminho visual do cotidiano ao conceito',
        author: 'Prof. Alê Barbosa', type: 'didatico', audience: '6º ano do Ensino Fundamental',
        objective: 'Fazer o estudante enxergar fração como número, não como desenho decorado.',
        theme: 'Frações: significado, equivalência e operações', pagesTarget: 60, llm: 'Claude' },
      voice: { traits: 'direta, acolhedora, exemplos da feira e da cozinha, pergunta antes de definir',
        avoid: 'jargão sem explicação, frase longa enrolada, clichê de IA',
        person: 'segunda pessoa do singular, conversando com o estudante', register: 'claro e caloroso' },
      bible: { premise: 'Fração nasce de repartir e medir; o símbolo vem depois da experiência.',
        glossary: 'fração — número que expressa parte de um todo ou quociente\nnumerador — quantas partes tomamos\ndenominador — em quantas partes iguais o todo foi dividido' }
    });
    var c1 = emptyChapter('Repartir para enxergar');
    c1.goal = 'Dar significado à fração a partir de repartição justa.';
    c1.tension = 'Como repartir 3 pizzas entre 4 pessoas sem briga?';
    c1.sections = [emptySection('A pizza da turma'), emptySection('Do desenho ao símbolo')];
    c1.sections[0].goal = 'Situação concreta e registro das estratégias dos estudantes.';
    c1.sections[1].goal = 'Formalizar numerador e denominador a partir do desenho.';
    var c2 = emptyChapter('Frações que valem o mesmo');
    c2.goal = 'Equivalência como mesmo ponto na reta numérica.';
    c2.tension = '1/2 e 2/4 são números diferentes ou o mesmo número com roupas diferentes?';
    c2.sections = [emptySection('Mesmo tamanho, outro nome'), emptySection('Simplificar sem perder valor')];
    p.chapters = [c1, c2];
    p.research = [{ id: uid('fonte'), question: 'Qual habilidade da BNCC trata de frações no 6º ano? Conferir código e texto oficial.',
      source: '', url: '', notes: '', status: 'pendente' }];
    return p;
  }

  /* Persiste o projeto num armazenamento tipo localStorage e NUNCA engole a
     falha: devolve { ok:false, message } para a interface avisar o autor e
     cobrar o backup em JSON antes que o texto se perca ao fechar a aba. */
  function persistProject(storage, project) {
    var payload;
    try { payload = JSON.stringify(project); } catch (e) {
      return { ok: false, message: 'Não consegui preparar o projeto para salvar (' + e.message + '). Baixe o backup em JSON agora.' };
    }
    if (!storage || typeof storage.setItem !== 'function') {
      return { ok: false, message: 'Armazenamento do navegador indisponível: o livro está só em memória. Baixe o backup em JSON agora.' };
    }
    try {
      storage.setItem(STORAGE_KEY, payload);
      return { ok: true, bytes: payload.length };
    } catch (e) {
      return { ok: false, message: '⚠️ O navegador NÃO salvou o livro (cota do armazenamento estourada ou bloqueada). ' +
        'O texto continua nesta tela, mas some ao fechar a aba. Baixe o backup em JSON agora e libere espaço.' };
    }
  }

  /* ================= Interface (só no navegador) ================= */
  var ui = { project: null, selectedBatchId: '', responseDraft: '', mode: 'append', message: '', saveError: '' };
  function loadProject() {
    if (ui.project) return ui.project;
    try {
      var raw = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY);
      ui.project = raw ? normalizeProject(JSON.parse(raw)) : createProject();
    } catch (e) { ui.project = createProject(); }
    return ui.project;
  }
  function saveProject() {
    ui.project.updatedAt = now();
    var storage = null;
    try { storage = typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { storage = null; }
    var result = persistProject(storage, ui.project);
    if (!result.ok && !ui.saveError) toast(result.message, true);
    ui.saveError = result.ok ? '' : result.message;
    return result.ok;
  }
  function toast(msg, isError) {
    var el = typeof document !== 'undefined' && document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'show' + (isError ? ' err' : '');
    setTimeout(function () { el.className = ''; }, 4200);
  }
  function rerender() {
    var rootEl = document.getElementById('escritor-livro-root');
    if (rootEl) rootEl.outerHTML = render();
  }
  function download(name, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  function slug(s) {
    return stripAccents(s || 'livro').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'livro';
  }
  function setPath(obj, path, value) {
    var keys = path.split('.'), cur = obj;
    for (var i = 0; i < keys.length - 1; i++) cur = cur[keys[i]];
    cur[keys[keys.length - 1]] = value;
  }
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, obj);
  }

  function field(label, path, value, opts) {
    opts = opts || {};
    var id = 'esc-' + path.replace(/[^a-zA-Z0-9]+/g, '-');
    if (opts.textarea) {
      return '<div><label for="' + id + '">' + esc(label) + '</label>' +
        '<textarea id="' + id + '" rows="' + (opts.rows || 3) + '" data-book-path="' + path + '"' +
        (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + '>' + esc(value) + '</textarea></div>';
    }
    return '<div><label for="' + id + '">' + esc(label) + '</label>' +
      '<input id="' + id + '" type="' + (opts.type || 'text') + '" data-book-path="' + path + '" value="' + esc(value) + '"' +
      (opts.min ? ' min="' + opts.min + '"' : '') + (opts.max ? ' max="' + opts.max + '"' : '') +
      (opts.step ? ' step="' + opts.step + '"' : '') +
      (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + '></div>';
  }
  function selectField(label, path, value, options) {
    var id = 'esc-' + path.replace(/[^a-zA-Z0-9]+/g, '-');
    return '<div><label for="' + id + '">' + esc(label) + '</label>' +
      '<select id="' + id + '" data-book-path="' + path + '" data-book-rerender="1">' +
      options.map(function (o) {
        return '<option value="' + esc(o[0]) + '"' + (String(value) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
      }).join('') + '</select></div>';
  }

  function render() {
    var p = loadProject();
    var stats = analyzeProject(p);
    var a = stats.analysis;
    var vm = p.voice.sample ? voiceMetrics(p.voice.sample) : null;
    var selected = p.batches.find(function (b) { return b.id === ui.selectedBatchId; }) ||
      p.batches.find(function (b) { return b.status === 'pendente' || b.status === 'enviado'; }) || p.batches[0] || null;
    if (selected) ui.selectedBatchId = selected.id;

    var h = '<div id="escritor-livro-root" class="escritor-livro">';
    h += '<section class="card esc-hero"><h2>✍️ Escritor Inteligente de Livros</h2>' +
      '<p class="muted">Do briefing à diagramação, para livro didático ou não, de 30 a 500 páginas: ' +
      'o módulo pesquisa com você, monta o esqueleto, gera os <b>prompts por lotes</b> para levar à LLM que preferir ' +
      '(Claude, ChatGPT, Gemini…), junta as respostas em capítulos, revisa linguagem e coerência preservando a sua voz ' +
      'e fecha a obra. Tudo fica neste navegador; nenhum texto sai daqui sem você copiar.</p>' +
      '<div class="esc-stats">' +
      '<span class="pill">' + stats.words.toLocaleString('pt-BR') + ' palavras</span>' +
      '<span class="pill">≈ ' + String(stats.pagesApprox).replace('.', ',') + ' páginas</span>' +
      '<span class="pill">meta ' + p.meta.pagesTarget + ' pág. (' + stats.progress + '%)</span>' +
      '<span class="pill">' + stats.chapters + ' capítulo(s) · ' + stats.sectionsWithText + '/' + stats.sections + ' seções com texto</span>' +
      '<span class="pill' + (stats.batchesPending ? ' warn' : ' ok') + '">' + stats.batchesPending + ' lote(s) pendente(s)</span>' +
      '<span class="pill' + (stats.blockers.length ? ' bad' : ' ok') + '">' + stats.blockers.length + ' bloqueio(s) p/ fechar</span>' +
      '</div><div class="bar" aria-label="Progresso até a meta de páginas"><i style="width:' + clamp(stats.progress, 0, 100) + '%"></i></div>' +
      '<nav class="esc-stages" aria-label="Etapas do livro">' +
      [['esc-briefing', '1 · Briefing e voz'], ['esc-pesquisa', '2 · Pesquisa'], ['esc-esqueleto', '3 · Esqueleto e capítulos'],
       ['esc-lotes', '4 · Lotes para a LLM'], ['esc-revisao', '5 · Revisão conjunta'], ['esc-fechamento', '6 · Diagramação e fechamento']]
        .map(function (s) { return '<button class="b ghost sm" type="button" data-book-action="goto" data-target="' + s[0] + '">' + s[1] + '</button>'; }).join('') +
      '</nav>' +
      '<div class="btns"><button class="b ghost sm" type="button" data-book-action="example">Carregar exemplo</button>' +
      '<button class="b ghost sm" type="button" data-book-action="export-json">💾 Baixar projeto (JSON)</button>' +
      '<label class="b ghost sm" style="cursor:pointer">Importar projeto<input type="file" accept=".json,application/json" data-book-import="1" style="display:none"></label>' +
      '<button class="b ghost sm" type="button" data-book-action="new">Novo livro (apaga o atual)</button></div>' +
      (ui.message ? '<p class="find info" role="status">' + esc(ui.message) + '</p>' : '') +
      (ui.saveError
        ? '<p class="find hard" role="alert">' + esc(ui.saveError) +
          ' <button class="b gold sm" type="button" data-book-action="export-json">💾 Baixar backup JSON agora</button></p>'
        : '') +
      '</section>';

    /* 1 — Briefing e voz */
    h += '<section class="card" id="esc-briefing"><h3>1 · Briefing e voz do autor</h3>' +
      '<div class="row">' +
      field('Título da obra', 'meta.title', p.meta.title, { placeholder: 'Ex.: Frações sem medo' }) +
      field('Subtítulo', 'meta.subtitle', p.meta.subtitle) +
      field('Autor(a)', 'meta.author', p.meta.author) + '</div><div class="row">' +
      selectField('Tipo de obra', 'meta.type', p.meta.type, Object.keys(TYPES).map(function (k) { return [k, TYPES[k]]; })) +
      field('Público-alvo', 'meta.audience', p.meta.audience, { placeholder: 'Ex.: 6º ano; professores iniciantes; leitores de romance' }) +
      selectField('LLM de destino dos prompts', 'meta.llm', p.meta.llm,
        [['Claude', 'Claude (tom e trecho longo)'], ['ChatGPT', 'ChatGPT (escaleta e diálogo)'],
         ['Gemini', 'Gemini (pesquisa e fontes)'], ['Outra', 'Outra LLM']]) + '</div><div class="row">' +
      field('Meta de páginas (30 a 500+)', 'meta.pagesTarget', p.meta.pagesTarget, { type: 'number', min: 5, max: 2000 }) +
      field('Palavras por página (estimativa)', 'meta.wordsPerPage', p.meta.wordsPerPage, { type: 'number', min: 150, max: 900 }) +
      field('Palavras por lote de prompt', 'meta.batchWords', p.meta.batchWords, { type: 'number', min: 400, max: 6000 }) + '</div>' +
      field('Objetivo da obra (o que o leitor ganha)', 'meta.objective', p.meta.objective, { textarea: true, rows: 2 }) +
      field('Tema / assunto', 'meta.theme', p.meta.theme, { textarea: true, rows: 2 }) +
      '<h4>Voz do autor — o que a LLM deve preservar</h4><div class="row">' +
      field('Traços da sua escrita', 'voice.traits', p.voice.traits, { textarea: true, placeholder: 'Ex.: direto, exemplos da cozinha, pergunta antes de definir' }) +
      field('Evitar sempre', 'voice.avoid', p.voice.avoid, { textarea: true, placeholder: 'Ex.: jargão sem explicar, clichê, frase enrolada' }) + '</div><div class="row">' +
      field('Pessoa / narrador', 'voice.person', p.voice.person) +
      field('Tempo verbal predominante', 'voice.tense', p.voice.tense) +
      field('Registro', 'voice.register', p.voice.register, { placeholder: 'Ex.: claro e caloroso; formal acadêmico' }) + '</div>' +
      field('Amostra real da sua escrita (cole 2–5 parágrafos seus: o módulo mede o ritmo e manda a LLM imitar)', 'voice.sample', p.voice.sample, { textarea: true, rows: 5 }) +
      (vm ? '<p class="muted">Ritmo medido da amostra: frases de ~' + String(vm.avgSentence).replace('.', ',') +
        ' palavras · diversidade lexical ' + String(vm.lexicalDiversity).replace('.', ',') +
        (vm.topWords.length ? ' · palavras frequentes: ' + esc(vm.topWords.join(', ')) : '') + '.</p>' : '') +
      field('Frases/expressões suas a respeitar (uma por linha)', 'voice.lockedExamples', p.voice.lockedExamples, { textarea: true, rows: 2 }) +
      '<h4>Bíblia da obra — continuidade travada</h4>' +
      field('Premissa', 'bible.premise', p.bible.premise, { textarea: true, rows: 2 }) +
      field(p.meta.type === 'ficcao' ? 'Arco da história' : 'Tese central', 'bible.thesisOrArc', p.bible.thesisOrArc, { textarea: true, rows: 2 }) +
      '<div class="row">' +
      field(p.meta.type === 'ficcao' ? 'Personagens (nome, desejo, estado atual)' : 'Conceitos centrais', 'bible.charactersOrConcepts', p.bible.charactersOrConcepts, { textarea: true, rows: 4 }) +
      field('Glossário travado (termo — definição, um por linha)', 'bible.glossary', p.bible.glossary, { textarea: true, rows: 4 }) + '</div><div class="row">' +
      field('Regras da obra / do universo', 'bible.rules', p.bible.rules, { textarea: true, rows: 3 }) +
      field('Continuidade já estabelecida', 'bible.continuity', p.bible.continuity, { textarea: true, rows: 3 }) + '</div></section>';

    /* 2 — Pesquisa */
    h += '<section class="card" id="esc-pesquisa"><h3>2 · Pesquisa e fontes</h3>' +
      '<p class="muted">Pergunte antes de escrever. A LLM pesquisa no lote, mas <b>quem verifica é você</b>: ' +
      'só marque “verificada” depois de abrir a fonte. Fonte não verificada entra no prompt como hipótese [VERIFICAR].</p>' +
      p.research.map(function (r, i) {
        return '<div class="blk"><div class="row">' +
          '<div><label>Pergunta / o que conferir</label><input data-book-research="' + r.id + '" data-book-field="question" value="' + esc(r.question) + '"></div>' +
          '<div><label>Fonte (autor, título, ano)</label><input data-book-research="' + r.id + '" data-book-field="source" value="' + esc(r.source) + '"></div>' +
          '<div><label>URL</label><input data-book-research="' + r.id + '" data-book-field="url" value="' + esc(r.url) + '"></div>' +
          '<div><label>Estado</label><select data-book-research="' + r.id + '" data-book-field="status" data-book-rerender="1">' +
          [['pendente', '⏳ Pendente'], ['verificada', '✅ Verificada por mim'], ['descartada', '🗑 Descartada']].map(function (o) {
            return '<option value="' + o[0] + '"' + (r.status === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
          }).join('') + '</select></div></div>' +
          '<label>Notas da pesquisa</label><textarea rows="2" data-book-research="' + r.id + '" data-book-field="notes">' + esc(r.notes) + '</textarea>' +
          '<div class="btns"><span class="pill">Fonte ' + (i + 1) + '</span>' +
          '<button class="b ghost sm" type="button" data-book-action="remove-research" data-id="' + r.id + '">Remover</button></div></div>';
      }).join('') +
      '<div class="btns"><button class="b sm" type="button" data-book-action="add-research">+ Adicionar pergunta/fonte</button>' +
      '<button class="b gold sm" type="button" data-book-action="single-prompt" data-kind="pesquisa">Gerar lote de pesquisa p/ LLM</button></div></section>';

    /* 3 — Esqueleto e capítulos */
    h += '<section class="card" id="esc-esqueleto"><h3>3 · Esqueleto e capítulos</h3>' +
      '<p class="muted">Esqueleto primeiro, prosa depois: sumário, argumento por capítulo e ponto de tensão antes de gerar texto. ' +
      'Sem capítulos, gere o lote de esqueleto, leve à LLM e importe a resposta na etapa 4 — os capítulos nascem prontos aqui.</p>' +
      '<div class="btns"><button class="b gold sm" type="button" data-book-action="single-prompt" data-kind="esqueleto">Gerar lote de esqueleto p/ LLM</button>' +
      '<button class="b sm" type="button" data-book-action="add-chapter">+ Adicionar capítulo</button>' +
      (p.outlineBackups && p.outlineBackups.length
        ? '<button class="b ghost sm" type="button" data-book-action="restore-outline">↩ Restaurar capítulos anteriores à troca de esqueleto</button>'
        : '') + '</div>' +
      (p.chapters.length ? '' : '<div class="empty"><h3>Nenhum capítulo ainda</h3><p>Gere o esqueleto com a LLM ou adicione capítulos manualmente.</p></div>') +
      p.chapters.map(function (c, ci) {
        var cw = c.sections.reduce(function (acc, s) { return acc + wordCount(s.text); }, 0);
        return '<details class="esc-chapter"' + (ci === 0 ? ' open' : '') + '><summary><b>' + (ci + 1) + '. ' + esc(c.title) +
          '</b> <span class="pill">' + cw.toLocaleString('pt-BR') + '/' + num(c.targetWords, 0).toLocaleString('pt-BR') + ' palavras</span></summary>' +
          '<div class="row"><div><label>Título do capítulo</label><input data-book-chapter="' + c.id + '" data-book-field="title" value="' + esc(c.title) + '"></div>' +
          '<div><label>Meta de palavras</label><input type="number" min="0" data-book-chapter="' + c.id + '" data-book-field="targetWords" value="' + esc(c.targetWords) + '"></div></div>' +
          '<div class="row"><div><label>Objetivo / argumento</label><textarea rows="2" data-book-chapter="' + c.id + '" data-book-field="goal">' + esc(c.goal) + '</textarea></div>' +
          '<div><label>Tensão / pergunta que move</label><textarea rows="2" data-book-chapter="' + c.id + '" data-book-field="tension">' + esc(c.tension) + '</textarea></div></div>' +
          c.sections.map(function (s, si) {
            return '<details class="esc-section"' + (si === 0 ? ' open' : '') + '><summary>' + esc(s.title) +
              ' <span class="pill' + (s.text.trim() ? ' ok' : ' warn') + '">' + wordCount(s.text).toLocaleString('pt-BR') + '/' +
              num(s.targetWords, 0).toLocaleString('pt-BR') + ' palavras · ' + esc(s.status) + '</span></summary>' +
              '<div class="row"><div><label>Título da seção</label><input data-book-chapter="' + c.id + '" data-book-section="' + s.id + '" data-book-field="title" value="' + esc(s.title) + '"></div>' +
              '<div><label>Meta de palavras</label><input type="number" min="0" data-book-chapter="' + c.id + '" data-book-section="' + s.id + '" data-book-field="targetWords" value="' + esc(s.targetWords) + '"></div>' +
              '<div><label>Estado</label><select data-book-chapter="' + c.id + '" data-book-section="' + s.id + '" data-book-field="status" data-book-rerender="1">' +
              ['planejada', 'rascunho', 'revisada', 'aprovada'].map(function (st) {
                return '<option value="' + st + '"' + (s.status === st ? ' selected' : '') + '>' + st + '</option>';
              }).join('') + '</select></div></div>' +
              '<label>Objetivo da seção</label><textarea rows="2" data-book-chapter="' + c.id + '" data-book-section="' + s.id + '" data-book-field="goal">' + esc(s.goal) + '</textarea>' +
              '<label>Texto da seção (Markdown simples)</label><textarea rows="10" data-book-chapter="' + c.id + '" data-book-section="' + s.id + '" data-book-field="text" placeholder="O texto importado dos lotes aparece aqui; você também pode escrever/editar direto.">' + esc(s.text) + '</textarea>' +
              (s.summary ? '<p class="muted"><b>Resumo de continuidade:</b> ' + esc(s.summary) + '</p>' : '') +
              (s.versions && s.versions.length ? '<p class="muted">Histórico: ' + s.versions.length + ' versão(ões) anterior(es) guardada(s) no projeto.</p>' : '') +
              '<div class="btns"><button class="b ghost sm" type="button" data-book-action="remove-section" data-chapter="' + c.id + '" data-id="' + s.id + '">Remover seção</button></div></details>';
          }).join('') +
          '<div class="btns"><button class="b ghost sm" type="button" data-book-action="add-section" data-chapter="' + c.id + '">+ Seção</button>' +
          '<button class="b ghost sm" type="button" data-book-action="remove-chapter" data-id="' + c.id + '">Remover capítulo</button></div></details>';
      }).join('') + '</section>';

    /* 4 — Lotes */
    h += '<section class="card" id="esc-lotes"><h3>4 · Lotes de prompts para a LLM</h3>' +
      '<p class="muted">Cada lote é um prompt completo e autossuficiente (briefing + voz + Bíblia + fontes + tarefa + contrato de saída). ' +
      'Copie, cole na sua LLM, traga a resposta e aplique: o módulo junta na seção certa e guarda o resumo de continuidade.</p>' +
      '<div class="btns"><button class="b gold" type="button" data-book-action="plan">⚙️ Gerar lotes de escrita que faltam</button>' +
      '<button class="b" type="button" data-book-action="plan-review">Gerar lotes de revisão</button>' +
      '<button class="b ghost" type="button" data-book-action="download-prompts">⬇ Baixar todos os prompts (.txt)</button></div>' +
      (p.batches.length
        ? '<div class="esc-batch-list">' + p.batches.map(function (b) {
            return '<button type="button" class="esc-batch' + (selected && b.id === selected.id ? ' on' : '') +
              '" data-book-action="select-batch" data-id="' + esc(b.id) + '">' +
              (b.status === 'aplicado' ? '✅ ' : b.status === 'enviado' ? '📤 ' : '⏳ ') + esc(b.title) + '</button>';
          }).join('') + '</div>'
        : '<div class="empty"><h3>Nenhum lote gerado</h3><p>Monte o esqueleto e clique em “Gerar lotes de escrita que faltam”.</p></div>') +
      (selected
        ? '<label for="esc-prompt">Prompt do lote selecionado — copie e cole na LLM</label>' +
          '<textarea id="esc-prompt" rows="14" readonly>' + esc(selected.prompt) + '</textarea>' +
          '<div class="btns"><button class="b gold" type="button" data-book-action="copy-prompt">📋 Copiar prompt</button>' +
          '<button class="b ghost" type="button" data-book-action="mark-sent" data-id="' + esc(selected.id) + '">Marcar como enviado</button>' +
          '<span class="pill">estado: ' + esc(selected.status) + '</span></div>' +
          '<label for="esc-response">Resposta da LLM (cole aqui, com os marcadores MATHLAB_BLOCO se vierem)</label>' +
          '<textarea id="esc-response" rows="8" placeholder="Cole a resposta completa da LLM…">' + esc(ui.responseDraft) + '</textarea>' +
          '<div class="row"><div><label for="esc-mode">Ao aplicar</label><select id="esc-mode">' +
          '<option value="append"' + (ui.mode === 'append' ? ' selected' : '') + '>Juntar ao texto da seção</option>' +
          '<option value="replace"' + (ui.mode === 'replace' ? ' selected' : '') + '>Substituir (guarda a versão anterior)</option>' +
          '</select></div></div>' +
          '<div class="btns"><button class="b gold" type="button" data-book-action="apply-response" data-id="' + esc(selected.id) + '">✔ Aplicar resposta ao livro</button></div>'
        : '') + '</section>';

    /* 5 — Revisão conjunta */
    h += '<section class="card" id="esc-revisao"><h3>5 · Revisão conjunta</h3>' +
      '<p class="muted">Criação e revisão em passagens separadas. Análise local imediata (sem rede) + lotes de revisão para a LLM: ' +
      'continuidade, checagem factual, correção de linguagem e humanização preservando a voz.</p>' +
      '<div class="esc-stats">' +
      '<span class="pill">frases ~' + String(a.avgSentence).replace('.', ',') + ' palavras</span>' +
      '<span class="pill' + (a.longSentences ? ' warn' : ' ok') + '">' + a.longSentences + ' frase(s) longa(s)</span>' +
      '<span class="pill' + (a.cliches.length ? ' warn' : ' ok') + '">' + a.cliches.length + ' clichê(s) de IA</span>' +
      '<span class="pill' + (a.placeholders ? ' bad' : ' ok') + '">' + a.placeholders + ' [VERIFICAR]</span>' +
      (a.fleschApprox !== null ? '<span class="pill">legibilidade aprox. ' + a.fleschApprox + '/100</span>' : '') +
      '</div>' +
      (stats.issues.length
        ? stats.issues.map(function (i) {
            return '<p class="find ' + (i.level === 'bloqueio' ? 'hard' : i.level === 'aviso' ? 'warn' : 'info') + '">' +
              (i.level === 'bloqueio' ? '⛔ ' : i.level === 'aviso' ? '⚠️ ' : 'ℹ️ ') + esc(i.text) + '</p>';
          }).join('')
        : '<p class="find ok">✅ Nenhum problema automático encontrado. A leitura do autor continua obrigatória.</p>') +
      '<div class="btns"><button class="b" type="button" data-book-action="plan-review">Gerar lotes de revisão p/ LLM</button>' +
      '<button class="b ghost" type="button" data-book-action="single-prompt" data-kind="revisao-final">Lote de revisão final da obra</button></div>' +
      '<label for="esc-review-note">Nota de revisão do autor (decisão, corte, dúvida)</label>' +
      '<textarea id="esc-review-note" rows="3" placeholder="Ex.: Capítulo 2 — cortar a repetição do exemplo da pizza; manter o tom da abertura."></textarea>' +
      '<div class="btns"><button class="b ghost sm" type="button" data-book-action="add-review">Guardar nota</button></div>' +
      (p.reviews.length
        ? '<h4>Relatórios e notas guardados</h4>' + p.reviews.slice().reverse().map(function (r) {
            return '<details class="esc-section"><summary>' + esc(r.scope || 'Nota') + ' <span class="muted">' +
              esc(String(r.at || '').slice(0, 10)) + '</span></summary><pre class="code">' + esc(r.note) + '</pre></details>';
          }).join('')
        : '') + '</section>';

    /* 6 — Diagramação e fechamento */
    h += '<section class="card" id="esc-fechamento"><h3>6 · Diagramação e fechamento</h3>' +
      '<div class="row">' +
      selectField('Formato da página', 'layout.paper', p.layout.paper,
        [['a5', 'A5 (livro comum)'], ['16x23', '16 × 23 cm (editorial)'], ['a4', 'A4 (apostila)']]) +
      selectField('Fonte do miolo', 'layout.font', p.layout.font,
        [['serif', 'Serifada (livro)'], ['sans', 'Sem serifa (apostila)']]) +
      field('Entrelinha', 'layout.lineHeight', p.layout.lineHeight, { type: 'number', step: '0.05', min: 1.2, max: 2.2 }) + '</div>' +
      field('Nota de capa (opcional)', 'layout.coverNote', p.layout.coverNote) +
      '<div class="btns"><button class="b gold" type="button" data-book-action="export-html">📖 Baixar livro diagramado (HTML p/ imprimir/PDF)</button>' +
      '<button class="b" type="button" data-book-action="export-md">⬇ Manuscrito Markdown (Pandoc → PDF/EPUB/DOCX)</button>' +
      '<button class="b ghost" type="button" data-book-action="single-prompt" data-kind="capa-sinopse">Lote capa + sinopse p/ LLM</button></div>' +
      '<p class="muted">O HTML já sai com capa, sumário, quebra de capítulo e numeração para imprimir ou salvar em PDF pelo navegador. ' +
      'O Markdown alimenta o fluxo de alta qualidade do repositório (Pandoc/XeLaTeX) para PDF editorial, EPUB3 e DOCX.</p>' +
      '<h4>Checklist de fechamento (' + stats.checklistDone + '/' + stats.checklistTotal + ')</h4>' +
      CLOSING_ITEMS.map(function (it) {
        return '<label class="esc-check"><input type="checkbox" data-book-check="' + it[0] + '"' +
          (p.closing.checklist[it[0]] ? ' checked' : '') + '> ' + esc(it[1]) + '</label>';
      }).join('') +
      '<div class="row">' + field('Validado por (nome do autor/revisor)', 'closing.validatedBy', p.closing.validatedBy) +
      field('Se fechar com bloqueio aberto, justifique', 'closing.overrideNote', p.closing.overrideNote) + '</div>' +
      (p.closing.validatedAt
        ? '<p class="find ok">✅ Obra validada por ' + esc(p.closing.validatedBy) + ' em ' + esc(p.closing.validatedAt.slice(0, 10)) + '.</p>'
        : '<p class="find ' + (stats.readyToClose ? 'ok' : 'warn') + '">' +
          (stats.readyToClose ? 'Pronta para validar: sem bloqueios e checklist completo.'
            : 'Ainda não fecha: ' + stats.blockers.length + ' bloqueio(s) e checklist ' + stats.checklistDone + '/' + stats.checklistTotal + '.') + '</p>') +
      '<div class="btns"><button class="b gold" type="button" data-book-action="validate">✔ Validar e fechar a obra</button></div>' +
      '</section></div>';
    return h;
  }

  function bindUi() {
    if (typeof document === 'undefined' || bindUi.done) return;
    bindUi.done = true;
    document.addEventListener('input', function (e) {
      var el = e.target;
      if (el.id === 'esc-response') { ui.responseDraft = el.value; return; }
      var p = loadProject();
      if (el.dataset && el.dataset.bookPath) {
        var v = el.type === 'number' ? num(el.value, 0) : el.value;
        setPath(p, el.dataset.bookPath, v); saveProject(); return;
      }
      if (el.dataset && el.dataset.bookResearch) {
        var r = p.research.find(function (x) { return x.id === el.dataset.bookResearch; });
        if (r) { r[el.dataset.bookField] = el.value; saveProject(); }
        return;
      }
      if (el.dataset && el.dataset.bookChapter) {
        var c = findChapter(p, el.dataset.bookChapter); if (!c) return;
        var target = el.dataset.bookSection
          ? (c.sections || []).find(function (s) { return s.id === el.dataset.bookSection; }) : c;
        if (target) {
          target[el.dataset.bookField] = el.type === 'number' ? num(el.value, 0) : el.value;
          saveProject();
        }
      }
    });
    document.addEventListener('change', function (e) {
      var el = e.target, p = loadProject();
      if (el.id === 'esc-mode') { ui.mode = el.value; return; }
      if (el.dataset && el.dataset.bookCheck) {
        p.closing.checklist[el.dataset.bookCheck] = !!el.checked;
        saveProject(); rerender(); return;
      }
      if (el.dataset && el.dataset.bookImport && el.files && el.files[0]) {
        var reader = new FileReader();
        reader.onload = function () {
          try {
            ui.project = normalizeProject(JSON.parse(String(reader.result)));
            ui.selectedBatchId = ''; saveProject();
            ui.message = 'Projeto importado: “' + (ui.project.meta.title || 'sem título') + '”.';
          } catch (err) { ui.message = 'Arquivo inválido: não é um projeto mathlab.book/1.'; }
          rerender();
        };
        reader.readAsText(el.files[0]);
        return;
      }
      if (el.dataset && (el.dataset.bookChapter || el.dataset.bookResearch) &&
          ['title', 'targetWords'].includes(el.dataset.bookField)) { saveProject(); rerender(); return; }
      if (el.dataset && el.dataset.bookRerender) {
        if (el.dataset.bookPath) setPath(p, el.dataset.bookPath, el.value);
        if (el.dataset.bookResearch) {
          var r = p.research.find(function (x) { return x.id === el.dataset.bookResearch; });
          if (r) r[el.dataset.bookField] = el.value;
        }
        if (el.dataset.bookChapter && el.dataset.bookSection) {
          var s = findSection(p, el.dataset.bookChapter, el.dataset.bookSection);
          if (s) s[el.dataset.bookField] = el.value;
        }
        saveProject(); rerender();
      }
    });
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('[data-book-action]');
      if (!el) return;
      var action = el.dataset.bookAction, p = loadProject();
      function done(msg) { ui.message = msg || ''; saveProject(); rerender(); if (msg) toast(msg); }
      if (action === 'goto') {
        var t = document.getElementById(el.dataset.target);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (action === 'example') {
        if ((p.meta.title || projectWords(p)) && !confirm('Substituir o livro atual pelo exemplo?')) return;
        ui.project = exampleProject(); ui.selectedBatchId = ''; done('Exemplo carregado. Gere os lotes na etapa 4.');
      } else if (action === 'new') {
        if (!confirm('Apagar o livro atual deste navegador e começar outro? Baixe o JSON antes se quiser guardar.')) return;
        ui.project = createProject(); ui.selectedBatchId = ''; ui.responseDraft = ''; done('Novo livro em branco.');
      } else if (action === 'restore-outline') {
        if (!confirm('Restaurar os capítulos guardados antes da troca de esqueleto? Os capítulos atuais com texto também ficam guardados.')) return;
        var restored = restoreOutlineBackup(p);
        ui.project = restored.project; done(restored.message);
      } else if (action === 'add-chapter') { p.chapters.push(emptyChapter()); done('Capítulo adicionado.'); }
      else if (action === 'remove-chapter') {
        if (!confirm('Remover este capítulo e suas seções?')) return;
        p.chapters = p.chapters.filter(function (c) { return c.id !== el.dataset.id; }); done('Capítulo removido.');
      } else if (action === 'add-section') {
        var c = findChapter(p, el.dataset.chapter); if (c) c.sections.push(emptySection()); done('Seção adicionada.');
      } else if (action === 'remove-section') {
        var ch = findChapter(p, el.dataset.chapter);
        if (ch) ch.sections = ch.sections.filter(function (s) { return s.id !== el.dataset.id; });
        done('Seção removida.');
      } else if (action === 'add-research') {
        p.research.push({ id: uid('fonte'), question: '', source: '', url: '', notes: '', status: 'pendente' });
        done('Pergunta de pesquisa adicionada.');
      } else if (action === 'remove-research') {
        p.research = p.research.filter(function (r) { return r.id !== el.dataset.id; }); done('Fonte removida.');
      } else if (action === 'plan' || action === 'plan-review') {
        ui.project = planBatches(p, { review: action === 'plan-review' });
        var pending = ui.project.batches.filter(function (b) { return b.status !== 'aplicado'; });
        ui.selectedBatchId = pending.length ? pending[0].id : '';
        done(pending.length + ' lote(s) pendente(s) gerado(s) com o contexto atual. Copie o primeiro e leve à LLM.');
        var lotes = document.getElementById('esc-lotes');
        if (lotes) lotes.scrollIntoView({ behavior: 'smooth' });
      } else if (action === 'single-prompt') {
        var batch = makeBatch(p, { kind: el.dataset.kind });
        p.batches = [batch].concat(p.batches.filter(function (b) { return b.id !== batch.id; }));
        ui.selectedBatchId = batch.id;
        done('Lote “' + batch.title + '” gerado na etapa 4.');
        var sec = document.getElementById('esc-lotes');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      } else if (action === 'select-batch') { ui.selectedBatchId = el.dataset.id; ui.message = ''; rerender(); }
      else if (action === 'copy-prompt') {
        var ta = document.getElementById('esc-prompt');
        var text = ta ? ta.value : '';
        function copied() { toast('Prompt copiado. Cole na sua LLM e traga a resposta.'); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(copied, function () { if (ta) { ta.select(); document.execCommand('copy'); copied(); } });
        } else if (ta) { ta.select(); document.execCommand('copy'); copied(); }
      } else if (action === 'mark-sent') {
        var b = p.batches.find(function (x) { return x.id === el.dataset.id; });
        if (b && b.status === 'pendente') b.status = 'enviado';
        done('Lote marcado como enviado.');
      } else if (action === 'apply-response') {
        var resp = document.getElementById('esc-response');
        var modeEl = document.getElementById('esc-mode');
        var batch0 = p.batches.find(function (x) { return x.id === el.dataset.id; });
        var options = {};
        if (batch0 && batch0.kind === 'esqueleto' && chaptersHaveText(p.chapters)) {
          if (!confirm('Este esqueleto substituiria capítulos que já têm texto escrito (' +
              projectWords(p).toLocaleString('pt-BR') + ' palavras). Uma cópia dos capítulos atuais ' +
              'fica guardada e pode ser restaurada na etapa 3. Aplicar mesmo assim?')) return;
          options.confirmReplaceOutline = true;
        }
        var result = applyResponse(p, el.dataset.id, resp ? resp.value : ui.responseDraft,
          modeEl ? modeEl.value : ui.mode, options);
        ui.project = result.project;
        if (result.ok) ui.responseDraft = '';
        done(result.message);
      } else if (action === 'add-review') {
        var note = document.getElementById('esc-review-note');
        if (note && note.value.trim()) {
          p.reviews.push({ id: uid('rev'), at: now(), scope: 'Nota do autor', note: note.value.trim(), decision: '' });
          done('Nota guardada.');
        } else toast('Escreva a nota antes de guardar.', true);
      } else if (action === 'export-json') {
        download(slug(p.meta.title) + '.mathlab-book.json', JSON.stringify(p, null, 2), 'application/json');
        toast('Projeto baixado. Guarde este JSON: ele é o backup completo do livro.');
      } else if (action === 'export-md') {
        download(slug(p.meta.title) + '.md', toMarkdown(p), 'text/markdown;charset=utf-8');
        toast('Manuscrito Markdown baixado (pronto p/ Pandoc: PDF, EPUB, DOCX).');
      } else if (action === 'export-html') {
        download(slug(p.meta.title) + '-diagramado.html', toPrintHtml(p), 'text/html;charset=utf-8');
        toast('Livro diagramado baixado. Abra e imprima/salve em PDF.');
      } else if (action === 'download-prompts') {
        download(slug(p.meta.title) + '-prompts.txt', promptPack(p));
        toast('Pacote de prompts baixado.');
      } else if (action === 'validate') {
        var stats = analyzeProject(p);
        if (!p.closing.validatedBy.trim()) { toast('Informe quem validou a obra.', true); return; }
        if (!stats.readyToClose && !p.closing.overrideNote.trim()) {
          toast('Ainda há bloqueios ou checklist incompleto. Resolva ou justifique o fechamento.', true); return;
        }
        p.closing.validatedAt = now();
        done('Obra validada e fechada por ' + p.closing.validatedBy + '.');
      }
    });
  }
  if (typeof document !== 'undefined') bindUi();

  return {
    SCHEMA: SCHEMA, VERSION: VERSION, TYPES: TYPES, BATCH_KINDS: BATCH_KINDS,
    CLOSING_ITEMS: CLOSING_ITEMS,
    createProject: createProject, normalizeProject: normalizeProject,
    emptyChapter: emptyChapter, emptySection: emptySection,
    wordCount: wordCount, voiceMetrics: voiceMetrics,
    analyzeText: analyzeText, analyzeProject: analyzeProject,
    buildPrompt: buildPrompt, makeBatch: makeBatch, planBatches: planBatches,
    parseResponse: parseResponse, applyResponse: applyResponse,
    persistProject: persistProject, restoreOutlineBackup: restoreOutlineBackup,
    reviewSlice: reviewSlice, REVIEW_LIMIT: REVIEW_LIMIT, STORAGE_KEY: STORAGE_KEY,
    toMarkdown: toMarkdown, toPrintHtml: toPrintHtml, promptPack: promptPack,
    exampleProject: exampleProject, render: render
  };
});
