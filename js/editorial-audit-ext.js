/**
 * editorial-audit-ext.js — MathLab Aulas Visuais v2.2+
 *
 * Extensão de auditoria editorial: 9 novas regras automáticas (EDA01–EDA09)
 * que complementam as regras existentes em auditar-v2.js (R01–R18).
 *
 * Foca nos 7 problemas editoriais do primeiro piloto:
 *   1. Palavra proibida no logotipo (EDA08)
 *   2. Símbolo genérico de certificação (EDA08)
 *   3. Páginas com grande área vazia (EDA06)
 *   4. Informações técnicas de auditoria no material do estudante (EDA07)
 *   5. Inconsistência entre capa, sumário e objetivos (EDA01, EDA02)
 *   6. Fórmulas e frações sem controle (EDA04)
 *   7. Ausência de separação documental (EDA07)
 *
 * Achado: { nivel: 'bloqueante'|'aviso'|'pendencia', regra: string, onde: string, msg: string }
 *
 * Sem dependências externas. UMD: Node.js e navegador.
 *
 * @module MathLabEditorialAuditExt
 * @version 1.0.0
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else {
    root.MathLabEditorialAuditExt = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ── Constantes ─────────────────────────────────────────────────── */

  const PALAVRAS_PROIBIDAS = [
    'FORMAL', 'EQUILIBRADO', 'ACADÊMICO', 'ACADEMICO',
    'PREMIUM', 'AVANÇADO', 'AVANCADO', 'BÁSICO', 'BASICO',
    'INTERMEDIÁRIO', 'INTERMEDIARIO', 'CLÁSSICO', 'CLASSICO',
    'MODERNO', 'DINÂMICO', 'DINAMICO'
  ];

  /**
   * Padrões que denunciam conteúdo de auditoria técnica no texto.
   * Estas strings jamais devem aparecer no material do estudante.
   */
  const PADROES_AUDITORIA = [
    /\b(QM|QA|QC|R|EDA|ED)\d{2,3}\b/,          // códigos de regra
    /\b(bloqueante|aviso|pendencia|achado)\b/i,  // terminologia de auditoria
    /\b(mathlab\.repair|mathlab\.material)\b/i,  // contratos JSON
    /\b(auditoria|audit|hash|checksum)\b/i,
    /\b(schema|payload|contrato)\b/i,
    /\{".*"\s*:/,                                // fragmento JSON
    /\b(null|undefined|NaN|Infinity)\b/,         // literais JS
    /\btrue\b.*\bfalse\b|\bfalse\b.*\btrue\b/   // valores booleanos
  ];

  const PALAVRAS_AUTORIA = ['Prof.', 'prof.', 'Professor', 'Professora'];

  /* ── Utilitários internos ───────────────────────────────────────── */

  function achado(nivel, regra, onde, msg) {
    return { nivel, regra, onde, msg };
  }

  /**
   * Extrai texto puro recursivamente de um bloco de conteúdo.
   * Suporta strings e objetos {texto, text, conteudo, content, label, titulo, title}.
   */
  function extrairTexto(bloco) {
    if (!bloco) return '';
    if (typeof bloco === 'string') return bloco;
    if (Array.isArray(bloco)) return bloco.map(extrairTexto).join(' ');
    if (typeof bloco === 'object') {
      const campos = ['texto', 'text', 'conteudo', 'content', 'label', 'titulo', 'title', 'descricao', 'description'];
      return campos
        .filter(c => bloco[c])
        .map(c => extrairTexto(bloco[c]))
        .join(' ');
    }
    return String(bloco);
  }

  /**
   * Conta tokens de texto de forma aproximada (palavras + pontuação).
   */
  function contarTokens(texto) {
    return String(texto || '').trim().split(/\s+/).filter(Boolean).length;
  }

  /**
   * Acessa caminhos aninhados com segurança.
   * get(obj, 'a.b.c') equivale a obj?.a?.b?.c
   */
  function get(obj, caminho) {
    return caminho.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  }

  /* ── Regras individuais ─────────────────────────────────────────── */

  /**
   * EDA01 — Inconsistência entre capa e sumário
   * Verifica se os títulos do sumário correspondem às seções declaradas na capa/abertura.
   * Nível: aviso (pode ser intencional em material em construção)
   */
  function verificarCapaSumario(material, opcoes) {
    const achados = [];
    const capa = get(material, 'capa') || get(material, 'abertura') || null;
    const sumario = get(material, 'sumario') || get(material, 'toc') || [];
    const aulas = get(material, 'aulas') || get(material, 'licoes') || get(material, 'lessons') || [];
    const pdfMetricas = opcoes && opcoes.pdfMetricas;
    const origemPag = get(material, '_metaAdaptacao.origemPaginacao');

    if (!capa || typeof capa !== 'object' || (!capa.titulo && !capa.title)) {
      achados.push(achado('aviso', 'EDA01', 'capa', 'EDA01: Capa ausente ou sem título declarado.'));
    }

    // Se não há sumário declarado, não há inconsistência verificável
    if (!Array.isArray(sumario) || sumario.length === 0) {
      if (aulas.length > 0) {
        achados.push(achado('pendencia', 'EDA01',
          'sumário',
          `EDA01: Sumário ausente ou vazio, mas o material possui ${aulas.length} aula(s). Sumário deve listar todas as aulas.`
        ));
      }
      return achados;
    }

    const norm = (s) => String(s || '').trim().toLowerCase();
    const titulosAulas = aulas.map(a => norm(get(a, 'titulo') || get(a, 'title'))).filter(Boolean);
    const titulosSumario = sumario.map(item => norm(get(item, 'titulo') || get(item, 'title') || (typeof item === 'string' ? item : ''))).filter(Boolean);
    const combina = (a, b) => a === b || a.includes(b) || b.includes(a);

    if (titulosAulas.length > 0) {
      titulosAulas.forEach((tituloAula, i) => {
        if (!titulosSumario.some(ts => combina(ts, tituloAula))) {
          achados.push(achado('aviso', 'EDA01',
            `aulas[${i}]`,
            `EDA01: Aula "${tituloAula}" não aparece no sumário.`
          ));
        }
      });
    }

    if (capa && (capa.titulo || capa.title)) {
      const tituloCapa = norm(capa.titulo || capa.title);
      const sumarioTemOutroTitulo = capa.tituloSumario && norm(capa.tituloSumario) !== tituloCapa;
      if (sumarioTemOutroTitulo) {
        achados.push(achado('aviso', 'EDA01', 'capa / sumário', 'EDA01: Título na capa diverge do título declarado para o sumário.'));
      }
    }

    if (pdfMetricas && typeof pdfMetricas === 'object') {
      if (typeof pdfMetricas.paginasNoPdf === 'number' && typeof pdfMetricas.paginasNoDom === 'number' && pdfMetricas.paginasNoPdf !== pdfMetricas.paginasNoDom) {
        achados.push(achado('aviso', 'EDA01', 'paginação PDF',
          `EDA01: Transbordo de paginação no PDF renderizado (${pdfMetricas.paginasNoPdf} páginas no PDF para ${pdfMetricas.paginasNoDom} páginas estruturais no DOM).`
        ));
      }
      if (Array.isArray(pdfMetricas.paginasCortadas) && pdfMetricas.paginasCortadas.length > 0) {
        achados.push(achado('aviso', 'EDA01', 'paginação PDF',
          `EDA01: Páginas com corte/estouro detectado no PDF renderizado: ${pdfMetricas.paginasCortadas.join(', ')}.`
        ));
      }
    } else if (origemPag === 'indisponivel') {
      achados.push(achado('pendencia', 'EDA01', 'paginação',
        'EDA01: Apenas a estrutura lógica do JSON foi verificada; a paginação real do PDF ainda não está disponível e não foi validada.'
      ));
    }

    return achados;
  }

  /**
   * EDA02 — Objetivos curriculares ausentes
   * Verifica se o material (abertura ou aulas) possui objetivos curriculares declarados.
   * Nível: bloqueante (material sem objetivo curricular é inválido)
   */
  function verificarObjetivosCurriculares(material) {
    const achados = [];
    const abertura = get(material, 'abertura');
    const objAbertura = abertura && typeof abertura === 'object'
      ? (abertura.objetivosCurriculares ?? abertura.objetivos ?? abertura.objectives)
      : undefined;

    if (objAbertura !== undefined) {
      if (!Array.isArray(objAbertura) || objAbertura.length === 0) {
        achados.push(achado('bloqueante', 'EDA02',
          'abertura.objetivosCurriculares',
          'EDA02: abertura.objetivosCurriculares deve ser um array não-vazio de objetivos curriculares.'
        ));
      }
      return achados;
    }

    const aulas = get(material, 'aulas') || get(material, 'licoes') || get(material, 'lessons') || [];
    if (aulas.length === 0) {
      achados.push(achado('bloqueante', 'EDA02',
        'abertura',
        'EDA02: Nenhum objetivo curricular encontrado em abertura nem nas aulas.'
      ));
      return achados;
    }

    aulas.forEach((aula, i) => {
      const objetivos = get(aula, 'objetivos') || get(aula, 'objectives') || get(aula, 'habilidades') || [];
      const temObjetivo = Array.isArray(objetivos) && objetivos.length > 0;
      if (!temObjetivo) {
        const titulo = get(aula, 'titulo') || get(aula, 'title') || `aula ${i + 1}`;
        achados.push(achado('bloqueante', 'EDA02',
          `aulas[${i}] "${titulo}"`,
          `EDA02: Aula "${titulo}" não possui objetivos curriculares declarados. Vinculação ao currículo SP-2027 é obrigatória.`
        ));
      }
    });

    return achados;
  }

  /**
   * EDA03 — Numeração incorreta de questões
   * Verifica se as questões são numeradas sequencialmente, sem saltos ou duplicatas.
   * Nível: aviso
   */
  function verificarNumeracao(material) {
    const achados = [];

    function verificarQuestoes(questoes, contexto) {
      if (!Array.isArray(questoes) || questoes.length === 0) return;

      const numerosEncontrados = [];
      questoes.forEach((q, i) => {
        const num = get(q, 'numero') || get(q, 'number') || get(q, 'id');
        if (num != null) {
          numerosEncontrados.push({ num: parseInt(num, 10) || num, indice: i });
        }
      });

      if (numerosEncontrados.length === 0) return;

      // Detecta duplicatas
      const nums = numerosEncontrados.map(n => n.num);
      const duplicatas = nums.filter((n, i) => nums.indexOf(n) !== i);
      if (duplicatas.length > 0) {
        achados.push(achado('aviso', 'EDA03',
          contexto,
          `EDA03: Numeração duplicada em ${contexto}: ${[...new Set(duplicatas)].join(', ')}. Questões devem ter números únicos.`
        ));
      }

      // Detecta saltos em sequências numéricas
      const numericos = nums.filter(n => typeof n === 'number').sort((a, b) => a - b);
      for (let i = 1; i < numericos.length; i++) {
        if (numericos[i] - numericos[i - 1] > 1) {
          achados.push(achado('aviso', 'EDA03',
            contexto,
            `EDA03: Salto na numeração de questões em ${contexto}: falta(m) questão(ões) entre ${numericos[i - 1]} e ${numericos[i]}.`
          ));
        }
      }
    }

    // Verifica IDs duplicados entre aulas e questões em cada aula
    const aulas = get(material, 'aulas') || get(material, 'licoes') || [];
    const idsAulas = aulas.map(a => get(a, 'id')).filter(Boolean);
    const aulasDup = idsAulas.filter((id, i) => idsAulas.indexOf(id) !== i);
    if (aulasDup.length > 0) {
      achados.push(achado('aviso', 'EDA03', 'aulas', `EDA03: IDs de aula duplicados: ${[...new Set(aulasDup)].join(', ')}.`));
    }
    aulas.forEach((aula, i) => {
      const titulo = get(aula, 'titulo') || `aula ${i + 1}`;
      const questoes = get(aula, 'questoes') || get(aula, 'exercicios') || get(aula, 'activities') || [];
      verificarQuestoes(questoes, `aulas[${i}] "${titulo}"`);
    });

    // Verifica questões no nível raiz do material
    const questoesRaiz = get(material, 'questoes') || get(material, 'exercicios') || [];
    verificarQuestoes(questoesRaiz, 'material (nível raiz)');

    return achados;
  }

  /**
   * EDA04 — Fórmulas malformadas (heurística de texto)
   * Detecta padrões comuns de fórmulas incorretas ou ambíguas.
   * Nível: aviso (revisão humana obrigatória)
   */
  function verificarFormulas(material) {
    const achados = [];

    // Padrões de fórmula potencialmente problemáticos
    const padroes = [
      { re: /\d\s*\/\s*0\b/,                     msg: 'divisão por zero detectada' },
      { re: /[+\-×÷*]\s*[+\-×÷*]/,              msg: 'operadores duplicados consecutivos' },
      { re: /\b(\d+)\s+(\d+)\s*\/\s*(\d+)\b/,   msg: 'fração mista sem separador explícito (ex: "2 3/4")' },
      { re: /=\s*=\s*=/,                          msg: 'múltiplos sinais de igual consecutivos' },
      { re: /\d+\s*:\s*\d+\s*:\s*\d+/,           msg: 'razão tripla — verifique se a notação é intencional' },
    ];

    function limparFormatacaoMarkdown(s) {
      return String(s || '')
        // Remove delimitadores de negrito/negrito-itálico Markdown (**texto**, ***texto***)
        // preservando expressões com operadores separados por espaço (ex.: "5 * * 3", "2 ** 3")
        .replace(/\*{2,3}([^\s*](?:[^*]*[^\s*])?)\*{2,3}/g, '$1')
        // Remove regras horizontais Markdown isoladas (--- ou ***)
        .replace(/^\s*(?:-{3,}|\*{3,})\s*$/gm, '');
    }

    function verificarTexto(texto, contexto) {
      const str = String(texto || '');
      const strSemMd = limparFormatacaoMarkdown(str);
      padroes.forEach(({ re, msg }) => {
        if (re.test(strSemMd)) {
          achados.push(achado('aviso', 'EDA04',
            contexto,
            `EDA04: Possível fórmula malformada em "${contexto}": ${msg}. Trecho: "${str.slice(0, 60)}…"`
          ));
        }
      });
    }

    function percorrer(obj, caminho) {
      if (!obj || typeof obj !== 'object') {
        if (typeof obj === 'string') verificarTexto(obj, caminho);
        return;
      }
      if (Array.isArray(obj)) {
        obj.forEach((item, i) => percorrer(item, `${caminho}[${i}]`));
        return;
      }
      Object.entries(obj).forEach(([k, v]) => {
        const campoBloqueado = ['objetivos', 'schema', 'type', 'nivel', 'id'].includes(k);
        if (!campoBloqueado) percorrer(v, `${caminho}.${k}`);
      });
    }

    percorrer(material, 'material');
    return achados;
  }

  /**
   * EDA05 — Questões sem correspondência no gabarito
   * Verifica se cada questão numerada tem uma entrada no gabarito.
   * Nível: bloqueante
   */
  function verificarGabarito(material) {
    const achados = [];
    const gabarito = get(material, 'gabarito') || get(material, 'respostas') || get(material, 'answers') || null;
    const tipoDoc = String(get(material, 'metadados.tipo_documento') || get(material, 'metadados.tipoDocumento') || '').toLowerCase();
    const subtitulo = String(get(material, 'capa.subtitulo') || '').toLowerCase();
    const ehGuiaProfessor = /professor|docente/.test(tipoDoc) || /professor|docente/.test(subtitulo);
    const ehCadernoAluno = !ehGuiaProfessor && (/aluno|estudante/.test(tipoDoc) || /aluno|estudante/.test(subtitulo));

    const temGabarito = gabarito && (Array.isArray(gabarito) ? gabarito.length > 0 : (typeof gabarito === 'object' ? Object.keys(gabarito).length > 0 : String(gabarito).trim().length > 0));

    if (ehCadernoAluno && temGabarito) {
      achados.push(achado('bloqueante', 'EDA05',
        'gabarito',
        'EDA05: Caderno do Aluno contém gabarito embutido. O gabarito deve ficar separado no Guia do Professor.'
      ));
      return achados;
    }

    if (ehCadernoAluno && !temGabarito) {
      return achados;
    }

    if (ehGuiaProfessor && temGabarito) {
      return achados;
    }

    function coletarQuestoes(aulas) {
      const questoes = [];
      aulas.forEach((aula, i) => {
        const titulo = get(aula, 'titulo') || `aula ${i + 1}`;
        const qs = get(aula, 'questoes') || get(aula, 'exercicios') || get(aula, 'activities') || [];
        qs.forEach(q => {
          const id = get(q, 'id') || get(q, 'numero') || get(q, 'number');
          if (id != null) questoes.push({ id, contexto: titulo });
        });
      });
      return questoes;
    }

    const aulas = get(material, 'aulas') || get(material, 'licoes') || [];
    const questoesRaiz = get(material, 'questoes') || get(material, 'exercicios') || [];
    const todasQuestoes = [
      ...coletarQuestoes(aulas),
      ...questoesRaiz.map(q => ({
        id: get(q, 'id') || get(q, 'numero'),
        contexto: 'raiz'
      }))
    ].filter(q => q.id != null);

    if (todasQuestoes.length === 0) return achados;

    // Sem gabarito e há questões
    if (!temGabarito) {
      if (todasQuestoes.length > 0) {
        achados.push(achado('bloqueante', 'EDA05',
          'gabarito',
          `EDA05: Gabarito ausente. O material possui ${todasQuestoes.length} questão(ões) com ID, mas nenhuma resposta declarada em "gabarito".`
        ));
      }
      return achados;
    }

    // Verifica questões sem resposta
    todasQuestoes.forEach(({ id, contexto }) => {
      const chaves = [String(id), `q${id}`, `questao${id}`, `questão${id}`];
      const temResposta = chaves.some(c => gabarito[c] != null);
      if (!temResposta) {
        achados.push(achado('bloqueante', 'EDA05',
          `questao ${id} em "${contexto}"`,
          `EDA05: Questão ${id} (em "${contexto}") não possui entrada no gabarito. Correspondência biunívoca questão ↔ gabarito é obrigatória.`
        ));
      }
    });

    // Verifica respostas sem questão correspondente (gabarito fantasma)
    const idsQuestoes = new Set(todasQuestoes.map(q => String(q.id)));
    Object.keys(gabarito).forEach(chave => {
      const idNormalizado = chave.replace(/^(q|questao|questão)/i, '');
      if (!idsQuestoes.has(chave) && !idsQuestoes.has(idNormalizado)) {
        achados.push(achado('aviso', 'EDA05',
          `gabarito["${chave}"]`,
          `EDA05: Entrada de gabarito "${chave}" não corresponde a nenhuma questão do material. Verificar se questão foi removida.`
        ));
      }
    });

    return achados;
  }

  /**
   * EDA06 — Ocupação de páginas / densidade textual
   * - Quando `opcoes.pdfMetricas.paginas` é fornecido: avalia páginas reais do PDF renderizado
   *   (páginas vazias/baixa ocupação, excessivamente ocupadas/cortadas e títulos isolados).
   * - Quando apenas o JSON é fornecido: aplica heurística textual por seção (< limiteTokens),
   *   sem afirmar que a ocupação visual das páginas foi verificada.
   * Nível: aviso
   */
  function verificarOcupacaoPaginas(material, opcoes) {
    const achados = [];
    const limite = (opcoes && opcoes.limiteTokens) || 30;
    const pdfPaginas = opcoes && opcoes.pdfMetricas && Array.isArray(opcoes.pdfMetricas.paginas)
      ? opcoes.pdfMetricas.paginas
      : null;

    if (pdfPaginas) {
      pdfPaginas.forEach((pg, idx) => {
        const num = (pg && pg.numero != null) ? pg.numero : (idx + 1);
        const palavras = typeof pg.palavras === 'number' ? pg.palavras : contarTokens(pg && pg.texto);
        const ocup = typeof pg.ocupacaoEstimada === 'number' ? pg.ocupacaoEstimada : null;
        if (pg && (pg.vazia === true || (ocup !== null && ocup < 0.25) || (ocup === null && palavras < 20))) {
          achados.push(achado('aviso', 'EDA06', `PDF página ${num}`,
            `EDA06 (PDF renderizado): Página ${num} com ocupação muito baixa (${ocup !== null ? Math.round(ocup * 100) + '%' : palavras + ' palavras'}).`
          ));
        }
        if (pg && (pg.cortada === true || (ocup !== null && ocup > 0.95))) {
          achados.push(achado('aviso', 'EDA06', `PDF página ${num}`,
            `EDA06 (PDF renderizado): Página ${num} excessivamente ocupada ou com corte de conteúdo.`
          ));
        }
        if (pg && pg.tituloIsolado === true) {
          achados.push(achado('aviso', 'EDA06', `PDF página ${num}`,
            `EDA06 (PDF renderizado): Possível título isolado no final da página ${num}.`
          ));
        }
      });
      return achados;
    }

    function verificarBloco(bloco, contexto) {
      const texto = extrairTexto(bloco);
      const tokens = contarTokens(texto);
      if (tokens > 0 && tokens < limite) {
        achados.push(achado('aviso', 'EDA06',
          contexto,
          `EDA06 (heurística textual sobre JSON): Bloco "${contexto}" tem apenas ${tokens} palavras (referência mínima: ${limite}). A ocupação visual real das páginas só pode ser verificada no PDF renderizado.`
        ));
      }
    }

    // Verifica cada aula
    const aulas = get(material, 'aulas') || get(material, 'licoes') || [];
    aulas.forEach((aula, i) => {
      const titulo = get(aula, 'titulo') || `aula ${i + 1}`;

      // Verifica seções dentro da aula
      const secoes = get(aula, 'secoes') || get(aula, 'sections') || get(aula, 'conteudo') || [];
      if (Array.isArray(secoes)) {
        secoes.forEach((s, j) => verificarBloco(s, `aulas[${i}] "${titulo}" > seção[${j}]`));
      } else if (secoes) {
        verificarBloco(secoes, `aulas[${i}] "${titulo}" > conteúdo`);
      }

      // A aula em si, sem seções internas
      if (!Array.isArray(secoes) || secoes.length === 0) {
        const textoAula = extrairTexto({
          ...aula,
          questoes: undefined,
          exercicios: undefined
        });
        if (contarTokens(textoAula) < limite) {
          verificarBloco(aula, `aulas[${i}] "${titulo}"`);
        }
      }
    });

    return achados;
  }

  /**
   * EDA07 — Elementos de auditoria no documento do estudante
   * Verifica se há códigos de regra, terminologia técnica ou fragmentos JSON
   * que não deveriam aparecer no material do estudante.
   * Nível: bloqueante
   */
  function verificarAuditoriaNaMaterial(material) {
    const achados = [];

    function verificarTexto(texto, contexto) {
      const str = String(texto || '');
      PADROES_AUDITORIA.forEach(padrao => {
        if (padrao.test(str)) {
          const trecho = str.slice(0, 80).replace(/\n/g, ' ');
          achados.push(achado('bloqueante', 'EDA07',
            contexto,
            `EDA07: Conteúdo técnico de auditoria detectado em "${contexto}". Trecho: "${trecho}…". Informações de auditoria pertencem ao Relatório Técnico, não ao material do estudante.`
          ));
        }
      });
    }

    // Percorre recursivamente evitando campos técnicos conhecidos
    const CAMPOS_TECNICOS = new Set(['schema', 'tipo', 'type', 'nivel', 'id', '_meta', 'audit', 'debug']);

    function percorrer(obj, caminho) {
      if (!obj) return;
      if (typeof obj === 'string') {
        verificarTexto(obj, caminho);
        return;
      }
      if (Array.isArray(obj)) {
        obj.forEach((item, i) => percorrer(item, `${caminho}[${i}]`));
        return;
      }
      if (typeof obj === 'object') {
        Object.entries(obj).forEach(([k, v]) => {
          if (!CAMPOS_TECNICOS.has(k)) percorrer(v, `${caminho}.${k}`);
        });
      }
    }

    // Verifica apenas o conteúdo textual (aulas, capa, sumário, objetivos)
    percorrer(get(material, 'aulas'), 'material.aulas');
    percorrer(get(material, 'capa'), 'material.capa');
    percorrer(get(material, 'sumario'), 'material.sumario');
    percorrer(get(material, 'abertura'), 'material.abertura');

    return achados;
  }

  /**
   * EDA08 — Palavras proibidas como identidade gráfica
   * Verifica se palavras de configuração interna aparecem em campos de identidade visual.
   * Nível: bloqueante
   */
  function verificarPalavrasProibidas(material) {
    const achados = [];

    // Campos onde palavras proibidas NÃO devem aparecer
    const camposIdentidade = [
      'capa.titulo', 'capa.subtitulo', 'capa.estilo', 'capa.selo',
      'capa.logo', 'capa.etiqueta',
      'abertura.titulo', 'abertura.subtitulo',
      'metadados.estilo', 'metadados.colecao', 'metadados.volume',
      'config.estilo', 'config.perfil', 'config.nivel'
    ];

    camposIdentidade.forEach(caminho => {
      const valor = get(material, caminho);
      if (!valor) return;
      const texto = String(valor).toUpperCase();
      PALAVRAS_PROIBIDAS.forEach(palavra => {
        if (palavra === 'FORMAL' && /\bÁREA\s+FORMAL\b|\bEPISTEMOLOGIA\s+FORMAL\b|\bCLASSIFICA[ÇC][ÃA]O\s+FORMAL\b/i.test(texto) && !/\bFORMAL\b/.test(texto.replace(/\b(ÁREA|EPISTEMOLOGIA|CLASSIFICA[ÇC][ÃA]O)\s+FORMAL\b/gi, ''))) {
          return;
        }
        if (texto.includes(palavra)) {
          achados.push(achado('bloqueante', 'EDA08',
            caminho,
            `EDA08: Palavra proibida "${palavra}" encontrada em campo de identidade visual "${caminho}". Esta palavra é metadado interno de configuração e não pode aparecer em elementos gráficos do material.`
          ));
        }
      });
    });

    // Verifica também em campos de texto livre da capa e abertura
    ['capa', 'abertura'].forEach(campo => {
      const bloco = get(material, campo);
      if (!bloco || typeof bloco !== 'object') return;
      const textoCompleto = extrairTexto(bloco).toUpperCase();
      PALAVRAS_PROIBIDAS.forEach(palavra => {
        if (textoCompleto.includes(palavra)) {
          achados.push(achado('bloqueante', 'EDA08',
            campo,
            `EDA08: Palavra proibida "${palavra}" encontrada em "${campo}". Verificar toda a seção — metadados internos não podem aparecer como elementos visuais.`
          ));
        }
      });
    });

    return achados;
  }

  /**
   * EDA09 — Ausência de identificação autoral
   * Verifica se o material declara o nome do autor em campos obrigatórios.
   * Nível: aviso
   * @param {Object} material
   * @param {Object} [opcoes]
   * @param {string} [opcoes.autorEsperado] Nome do autor a verificar (parcial)
   */
  function verificarIdentificacaoAutoral(material, opcoes) {
    const achados = [];
    const autorEsperado = (opcoes && opcoes.autorEsperado) || 'Alê Barbosa';

    // Campos onde o autor deve aparecer
    const camposAutoria = [
      get(material, 'metadados.autor'),
      get(material, 'metadados.autores'),
      get(material, 'capa.autor'),
      get(material, 'abertura.autor'),
      get(material, 'autor'),
      get(material, 'author')
    ];

    const textoAutoria = camposAutoria
      .filter(Boolean)
      .map(a => Array.isArray(a) ? a.join(' ') : String(a))
      .join(' ');

    if (!textoAutoria.trim()) {
      achados.push(achado('aviso', 'EDA09',
        'metadados / capa',
        `EDA09: Nenhum campo de autoria encontrado no material. A identificação do autor (esperado: "${autorEsperado}") deve aparecer nos metadados e na capa.`
      ));
      return achados;
    }

    // Verifica se o nome esperado aparece (ignorando prefixos genéricos como Prof./Professor)
    const partes = autorEsperado
      .split(/\s+/)
      .filter(p => p.length > 2 && !/^prof\.?$|^professor(a)?$/i.test(p));
    const encontrado = partes.length === 0 || partes.every(parte =>
      textoAutoria.toLowerCase().includes(parte.toLowerCase())
    );

    if (!encontrado) {
      achados.push(achado('aviso', 'EDA09',
        'metadados.autor',
        `EDA09: Autor declarado não corresponde ao esperado. Encontrado: "${textoAutoria.slice(0, 60)}". Esperado (parcial): "${autorEsperado}". Verificar se o nome está correto e completo.`
      ));
    }

    // Verifica prefixo de títulos acadêmicos
    const temPrefixo = PALAVRAS_AUTORIA.some(p => textoAutoria.includes(p));
    if (!temPrefixo) {
      achados.push(achado('pendencia', 'EDA09',
        'metadados.autor',
        `EDA09: Identificação autoral pode estar sem prefixo de título (Prof., Professor). Verificar se o formato está correto.`
      ));
    }

    return achados;
  }

  /* ── Verificações não automatizáveis (HUM) ──────────────────────── */

  /**
   * Retorna a lista de verificações que requerem julgamento humano.
   * Essas verificações são documentadas mas não executadas automaticamente.
   * @returns {Array<{codigo: string, descricao: string, criterios: string[]}>}
   */
  function listarVerificacoesHumanas() {
    return [
      {
        id: 'HUM01',
        codigo: 'HUM01',
        descricao: 'Adequação da linguagem ao nível etário',
        criterio: 'Vocabulário adequado à faixa etária, mediação clara e instruções compreensíveis.',
        criterios: [
          'O vocabulário é adequado para o 6º ano (11-12 anos)?',
          'Há conceitos que precisam de mais mediação?',
          'As instruções das atividades são claras para o estudante?'
        ]
      },
      {
        id: 'HUM02',
        codigo: 'HUM02',
        descricao: 'Qualidade pedagógica das mediações (PHC)',
        criterio: 'Aprendizagem parte do social para o individual com mediações estruturais na ZDP.',
        criterios: [
          'A aprendizagem parte do social para o individual?',
          'A ZDP (zona de desenvolvimento proximal) é trabalhada?',
          'As mediações são estruturais ou apenas decorativas?'
        ]
      },
      {
        id: 'HUM03',
        codigo: 'HUM03',
        descricao: 'Coerência visual geral do layout',
        criterio: 'Diagramação consistente entre aulas, respeitando paleta oficial e equilíbrio visual.',
        criterios: [
          'A diagramação é visualmente consistente entre as aulas?',
          'Os elementos gráficos respeitam a paleta MathLab?',
          'Há páginas que parecem sobrecarregadas ou vazias?'
        ]
      },
      {
        id: 'HUM04',
        codigo: 'HUM04',
        descricao: 'Adequação das representações matemáticas',
        criterio: 'Frações verticais quando possível, diagramas precisos e exemplos matematicamente corretos.',
        criterios: [
          'As frações estão representadas verticalmente quando possível?',
          'Os diagramas matemáticos são precisos e não apenas ilustrativos?',
          'Os exemplos resolvidos são matematicamente corretos?'
        ]
      },
      {
        id: 'HUM05',
        codigo: 'HUM05',
        descricao: 'DUA integrado no design (não como lista de adaptações)',
        criterio: 'Múltiplas representações, engajamento e ação/expressão integrados na arquitetura das atividades.',
        criterios: [
          'Múltiplas representações estão integradas nas atividades?',
          'O engajamento é construído na arquitetura, não em notas laterais?',
          'A ação e expressão do estudante está prevista em todas as aulas?'
        ]
      }
    ];
  }

  /* ── Função principal ───────────────────────────────────────────── */

  /**
   * Adapta um material no formato nativo mathlab.material/2 (blocks, poster, meta, author, objectives)
   * para a visão normalizada esperada pelas regras EDA01–EDA09, sem mutar o objeto original.
   * Se o material já estiver na estrutura editorial estendida (aulas/capa/metadados), devolve-o intacto.
   */
  function adaptarMaterialV2(material) {
    if (!material || typeof material !== 'object') return material;
    if (Array.isArray(material.aulas) || Array.isArray(material.licoes) || material.capa || material.metadados) {
      return material;
    }
    if (!Array.isArray(material.blocks)) return material;

    const blocks = material.blocks.filter(Boolean);
    const poster = (material.poster && typeof material.poster === 'object') ? material.poster : {};
    const meta = (material.meta && typeof material.meta === 'object') ? material.meta : {};
    const curriculum = (material.curriculum && typeof material.curriculum === 'object') ? material.curriculum : {};
    const gabaritoBlocks = blocks.filter(b => b.type === 'gabarito');
    const contentBlocks = blocks.filter(b => b.type !== 'gabarito');

    // Extrai gabarito numerado (ex.: "1. resposta") quando houver bloco de gabarito
    const gabaritoMap = {};
    gabaritoBlocks.forEach((gb) => {
      String(gb.content || '').split(/\r?\n/).forEach((ln) => {
        const m = ln.trim().match(/^(\d+)[\)\.\-:]\s*(.+)$/);
        if (m) gabaritoMap[m[1]] = m[2].trim();
      });
    });

    const aulas = contentBlocks.map((b, idx) => {
      const questoes = [];
      if (['exercicios', 'atividade', 'avaliacao'].includes(b.type)) {
        String(b.content || '').split(/\r?\n/).forEach((ln) => {
          const m = ln.trim().match(/^(\d+)[\)\.\-:]\s*(.+)$/);
          if (m) questoes.push({ id: m[1], numero: parseInt(m[1], 10), enunciado: m[2].trim() });
        });
      }
      return {
        id: b.id || ('bloco-' + (idx + 1)),
        titulo: b.title || ('Seção ' + (idx + 1)),
        conteudo: [{ tipo: b.type || 'texto', valor: String(b.content || '') }],
        exercicios: questoes
      };
    });

    const objs = (Array.isArray(curriculum.objetivoIds) && curriculum.objetivoIds.length > 0)
      ? curriculum.objetivoIds.slice()
      : ((Array.isArray(meta.curriculoIds) && meta.curriculoIds.length > 0)
        ? meta.curriculoIds.slice()
        : (Array.isArray(material.objectives) ? material.objectives.slice() : []));

    const versaoCurricular = String(
      curriculum.versaoCurricular ||
      meta.curriculoVersao ||
      meta.versaoCurricular ||
      material.versaoCurricular ||
      ''
    ).trim();

    const temGabaritoBloco = gabaritoBlocks.length > 0;
    return {
      tipo: material.schema || 'mathlab.material/2',
      metadados: {
        autor: material.author || '',
        disciplina: material.discipline || '',
        etapa: material.level || '',
        curriculoId: String(curriculum.curriculoId || '').trim(),
        versaoCurricular,
        tipo_documento: temGabaritoBloco ? 'guia_professor' : 'caderno_aluno'
      },
      capa: {
        titulo: poster.title || material.title || '',
        subtitulo: poster.subtitle || '',
        estilo: poster.interiorStyle || '',
        selo: ''
      },
      // Estrutura lógica apenas — NÃO cria números artificiais de página a partir da posição dos blocos
      sumario: contentBlocks.map((b, i) => ({ titulo: b.title || ('Seção ' + (i + 1)), ordemLogica: i + 1, pagina: null })),
      abertura: {
        objetivosCurriculares: objs,
        descricao: material.topic || ''
      },
      aulas,
      gabarito: Object.keys(gabaritoMap).length > 0 ? gabaritoMap : (temGabaritoBloco ? { geral: gabaritoBlocks.map(b => b.content).join('\n') } : undefined),
      _metaAdaptacao: {
        formatoOriginal: 'mathlab.material/2',
        origemPaginacao: 'indisponivel',
        somenteEstruturaLogica: true
      }
    };
  }

  /**
   * Executa todas as verificações editoriais automáticas.
   * Distingue estrutura lógica (JSON), paginação declarada e paginação real do PDF renderizado.
   * @param {Object} material O material JSON a auditar (mathlab.material/2 ou formato estendido)
   * @param {Object} [opcoes]
   * @param {string}  [opcoes.autorEsperado] Nome do autor (parcial, para EDA09)
   * @param {number}  [opcoes.limiteTokens]  Mínimo de palavras por seção (para EDA06)
   * @param {Object}  [opcoes.pdfMetricas]   Métricas reais extraídas do PDF renderizado (opcional)
   * @returns {{ achados: Array, resumo: Object }}
   */
  function auditarEditorial(material, opcoes) {
    const opts = opcoes || {};
    const mat = adaptarMaterialV2(material);

    const todosAchados = [
      ...verificarCapaSumario(mat, opts),
      ...verificarObjetivosCurriculares(mat),
      ...verificarNumeracao(mat),
      ...verificarFormulas(mat),
      ...verificarGabarito(mat),
      ...verificarOcupacaoPaginas(mat, opts),
      ...verificarAuditoriaNaMaterial(mat),
      ...verificarPalavrasProibidas(mat),
      ...verificarIdentificacaoAutoral(mat, opts)
    ];

    const bloqueantes = todosAchados.filter(a => a.nivel === 'bloqueante');
    const avisos = todosAchados.filter(a => a.nivel === 'aviso');
    const pendencias = todosAchados.filter(a => a.nivel === 'pendencia');
    const humanas = listarVerificacoesHumanas();

    const temPdfMetricas = !!(opts.pdfMetricas && (
      typeof opts.pdfMetricas.paginasNoPdf === 'number' ||
      typeof opts.pdfMetricas.totalPaginas === 'number' ||
      Array.isArray(opts.pdfMetricas.paginas)
    ));
    const temPagDeclaradaJson = !get(mat, '_metaAdaptacao.somenteEstruturaLogica') &&
      Array.isArray(get(mat, 'sumario')) &&
      get(mat, 'sumario').some(s => s && typeof s.pagina === 'number');
    const origemPaginacao = temPdfMetricas
      ? 'pdf_renderizado'
      : (temPagDeclaradaJson ? 'declarada_no_json' : 'indisponivel');

    return {
      achados: todosAchados,
      resumo: {
        total: todosAchados.length,
        bloqueantes: bloqueantes.length,
        avisos: avisos.length,
        pendencias: pendencias.length,
        exportacaoPermitida: bloqueantes.length === 0,
        origemPaginacao,
        paginacaoRealVerificada: origemPaginacao === 'pdf_renderizado',
        sumarioPaginacaoVerificada: origemPaginacao === 'pdf_renderizado',
        ocupacaoVisualVerificada: origemPaginacao === 'pdf_renderizado',
        naturezaEDA06: origemPaginacao === 'pdf_renderizado' ? 'verificacao_pdf_renderizado' : 'heuristica_textual_json',
        requerRevisaoHumana: humanas.length > 0,
        aprovacaoEditorialIntegral: false,
        verificacoesHumanas: humanas
      }
    };
  }

  /* ── API pública ────────────────────────────────────────────────── */

  return {
    /** Auditoria editorial completa */
    auditarEditorial,
    /** Adaptador para contrato mathlab.material/2 */
    adaptarMaterialV2,
    /** Regras individuais (para testes) */
    verificarCapaSumario,
    verificarObjetivosCurriculares,
    verificarNumeracao,
    verificarFormulas,
    verificarGabarito,
    verificarOcupacaoPaginas,
    verificarAuditoriaNaMaterial,
    verificarPalavrasProibidas,
    verificarIdentificacaoAutoral,
    /** Verificações humanas documentadas */
    listarVerificacoesHumanas,
    /** Versão do módulo */
    VERSION: '1.0.0'
  };
}));
