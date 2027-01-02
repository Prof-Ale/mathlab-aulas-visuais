/* MathLab Aulas Visuais — núcleo (sem dependências). Funciona no navegador e no Node (testes). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Catálogo dos módulos do MathLab (opcional: sem ele, o material só deixa de indicar módulos). */
  let CATALOGO = null;
  try { CATALOGO = (typeof module === 'object' && module.exports) ? require('./catalogo-mathlab.js') : (typeof self !== 'undefined' ? self.MathLabCatalogo : null); } catch (e) { CATALOGO = null; }
  /* QR offline (opcional: sem ele, o bloco impresso mostra só a URL em texto). */
  let QR_SVG = null;
  try { QR_SVG = (typeof module === 'object' && module.exports) ? require('./qr-svg.js') : (typeof self !== 'undefined' ? self.MathLabQrSvg : null); } catch (e) { QR_SVG = null; }

  let ILLUSTRATED_ENGINE = null;
  try { ILLUSTRATED_ENGINE = (typeof module === 'object' && module.exports) ? require('./illustrated-engine.js') : (typeof self !== 'undefined' ? self.MathLabIllustratedEngine : null); } catch (e) { ILLUSTRATED_ENGINE = null; }
  let FOLHA = null;
  try { FOLHA = (typeof module === 'object' && module.exports) ? require('./folha-investigacao.js') : (typeof self !== 'undefined' ? self.MathLabFolhaInvestigacao : null); } catch (e) { FOLHA = null; }

  const VERSION = '2.0.0';
  const SCHEMA = 'mathlab.material/2';
  const DEFAULT_AUTHOR = 'Prof. Alê Barbosa';

  const REGISTROS = {
    escolar: 'Escolar (anos finais e ensino médio: termo técnico com apoio)',
    ludico: 'Lúdico (crianças, anos iniciais, frases curtas e narrativa)',
    acessivel: 'Acessível (público geral: sem jargão, glossário cotidiano)',
    tecnico: 'Técnico (ensino técnico e graduação: notação formal)',
    academico: 'Acadêmico (pós-graduação e pesquisa: demonstração e limites)',
  };

  const DESTINATARIOS = {
    estudante: 'Estudante (caderno do aluno)',
    professor: 'Professor (guia docente e mediação)',
    publico_geral: 'Público geral (divulgação científica)',
    pesquisador: 'Pesquisador (rigor formal)',
  };

  const INTERIOR_STYLES = {
    editorial: 'Editorial Clean (respiro, pílula de página, abertura com guia e colofão)',
    ludico: 'Lúdico / HQ (caixas coloridas numeradas)',
    caderno: 'Caderno ilustrado (página pautada, números em destaque, caixas por função)',
  };

  const AVATAR_OPTIONS = {
    none: 'Sem foto (apenas emblema editorial da área)',
    'avatar-prof-ale-1.jpg': 'Prof. Alê: Jaleco e Livro (Pesquisa)',
    'avatar-prof-ale-2.jpg': 'Prof. Alê: Moletom MathLab',
    'avatar-prof-ale-3.jpg': 'Prof. Alê: Camisa Marinho MathLab',
    'avatar-prof-ale-4.jpg': 'Prof. Alê: Camisa Branca e Logo',
  };

  const LOGO_OPTIONS = {
    'logo-mathlab-clean.jpg': 'Logo MathLab: Fundo Claro',
    'logo-mathlab-selo.jpg': 'Selo Circular MathLab (Marinho e Dourado)',
    none: 'Sem logo',
  };

  /* ---------- Identidade editorial e Ficha Oficial do Personagem Professor Alê (v1.0) ---------- */
  const EDITORIAL_IDENTITY = Object.freeze({
    version: '1.0',
    brand: 'MathLab Aulas Visuais',
    author: DEFAULT_AUTHOR,
    motto: 'Conhecimento em diferentes campos, rigor em cada produção.',
    palette: Object.freeze({
      principal: { name: 'Azul Marinho', hex: '#0D2B5B' },
      destaque: { name: 'Amarelo Ouro', hex: '#F7B500' },
      fundo: { name: 'Bege Claro', hex: '#F8F3E6' },
      apoio: { name: 'Azul Médio', hex: '#1E88E5' },
      acesso: { name: 'Laranja', hex: '#F57C00' },
      contraste: { name: 'Verde', hex: '#2E7D32' },
      enfase: { name: 'Roxo', hex: '#6A1B9A' },
      aviso: { name: 'Vermelho', hex: '#C62828' },
    }),
    logos: Object.freeze({
      clean: 'assets/logo-mathlab-clean.jpg',
      selo: 'assets/logo-mathlab-selo.jpg',
      cleanRef: 'assets/identidade/logo-mathlab-clean-oficial.jpg',
      seloRef: 'assets/identidade/logo-mathlab-selo-oficial.jpg',
    }),
    editorialSequence: Object.freeze([
      { order: 1, id: 'capa', label: 'Capa', purpose: 'Identidade MathLab, hierarquia tipográfica clara, título, subtítulo, autoria e identificação do estudante.' },
      { order: 2, id: 'folha_de_rosto', label: 'Folha de rosto', purpose: 'Título completo, autor, disciplina, ano escolar/etapa e identificação editorial limpa (separada de infográficos).' },
      { order: 3, id: 'infografico_abertura', label: 'Infográfico de abertura', purpose: 'Síntese visual conceitual separada da folha de rosto, com linguagem e notação matemática corretas.' },
      { order: 4, id: 'miolo_didatico', label: 'Miolo didático', purpose: 'Páginas A4 com fundo claro, economia de tinta, conceitos, exemplos resolvidos, representações, situações-problema e exercícios graduados.' },
    ]),
    guidelines: Object.freeze([
      'Paleta oficial em azul marinho (#0D2B5B), amarelo ouro (#F7B500), laranja (#F57C00) e fundo claro (#F8F3E6 / branco).',
      'Identidade MathLab preservada sem alteração do logotipo ou de suas cores principais.',
      'Personagem do professor como elemento de identidade, sem repetição excessiva nas páginas internas.',
      'Capas com hierarquia tipográfica clara e contraste acessível.',
      'Miolo A4 com boa legibilidade, economia de tinta e adequação à impressão e leitura digital.',
      'Infográficos conceituais separados de folhas de rosto.',
      'Fórmulas matemáticas com notação correta.',
    ]),
  });

  const PROFESSOR_ALE_IDENTITY = Object.freeze({
    version: '1.0',
    name: 'Professor Alê (Prof. Alê Barbosa)',
    role: 'Personagem institucional multidisciplinar: professor, pesquisador e mediador do conhecimento',
    consistencyRule: 'O personagem muda de roupa complementar, pose, expressão, objetos e cenário conforme a disciplina, mas continua reconhecível como a mesma pessoa.',
    referenceSheets: Object.freeze({
      modelSheet: 'assets/identidade/ficha-oficial-personagem-prof-ale-v1.0.jpg',
      disciplineGrid: 'assets/identidade/prof-ale-disciplinas-multidisciplinar.jpg',
    }),
    permanentElements: Object.freeze([
      'Rosto inspirado nas fotografias oficiais do Prof. Alê Barbosa',
      'Óculos com formato semelhante ao original',
      'Cabelo curto e características faciais reconhecíveis',
      'Camisa azul marinho ou camiseta com a marca MathLab',
      'Logotipo MathLab em azul e amarelo',
      'Estilo de ilustração cartoon 3D / cartoon editorial, amigável, didático e confiável',
    ]),
    variableElements: Object.freeze([
      'Expressão facial (sorriso padrão, atenção, reflexão, surpresa, entusiasmo, confiança) e pose (explicar, dialogar, investigar, concluir)',
      'Figurino complementar (padrão, jaleco, moletom tecnologia, colete Educação/AEE, pesquisa/leitura, apresentação)',
      'Objetos e instrumentos próprios da disciplina',
      'Cenário, cores auxiliares e elementos conceituais',
    ]),
    disciplines: Object.freeze({
      matematica: 'Professor com régua, equações, gráficos e reta numérica',
      fisica: 'Jaleco, experimentos, pêndulo, vetores e instrumentos',
      quimica: 'Jaleco, tubos de ensaio, vidrarias e modelos moleculares',
      biologia: 'Jaleco, microscópio, células, DNA e estruturas biológicas',
      neuroanatomia: 'Jaleco, cérebro, neurônios e sistema nervoso',
      psicologia: 'Postura reflexiva, livros, símbolo Ψ e elementos da cognição',
      psicanalise: 'Livros, divã e referências aos conceitos psicanalíticos',
      educacao_aee: 'Recursos de acessibilidade, mediação, quebra-cabeça inclusivo e múltiplas formas de representação',
      terapia_ocupacional: 'Materiais sensoriais, blocos de coordenação e recursos de autonomia',
      filosofia: 'Livros, pensadores clássicos e questões filosóficas',
      historia: 'Mapas, globo, documentos e objetos históricos',
      tecnologia_robotica: 'Moletom MathLab, computador, código, circuitos e robôs',
      educacao_financeira: 'Moedas/cédulas, planejamento e gráficos financeiros',
    }),
  });

  const PROFESSOR_ALE_DISCIPLINE_LABELS = Object.freeze({
    matematica: 'Matemática',
    fisica: 'Física',
    quimica: 'Química',
    biologia: 'Biologia',
    neuroanatomia: 'Neuroanatomia',
    psicologia: 'Psicologia',
    psicanalise: 'Psicanálise',
    educacao_aee: 'Educação e AEE',
    terapia_ocupacional: 'Terapia Ocupacional',
    filosofia: 'Filosofia',
    historia: 'História',
    tecnologia_robotica: 'Tecnologia e Robótica',
    educacao_financeira: 'Educação Financeira',
  });

  function getProfessorAleContext(discipline, overrideKey) {
    if (overrideKey && PROFESSOR_ALE_IDENTITY.disciplines[overrideKey]) {
      return {
        key: overrideKey,
        label: PROFESSOR_ALE_DISCIPLINE_LABELS[overrideKey] || overrideKey,
        visual: PROFESSOR_ALE_IDENTITY.disciplines[overrideKey],
      };
    }
    const d = strip(discipline);
    const rules = [
      ['educacao_financeira', ['financeir', 'financas', 'economia pessoal', 'juros']],
      ['tecnologia_robotica', ['robotica', 'tecnologia', 'informatica', 'programacao', 'computacao']],
      ['neuroanatomia', ['neuroanatom', 'neurocienc', 'sistema nervoso']],
      ['terapia_ocupacional', ['terapia ocupacional']],
      ['educacao_aee', ['aee', 'educacao especial', 'inclusao', 'pedagogia', 'didatica']],
      ['psicanalise', ['psicanalis', 'freud', 'lacan']],
      ['psicologia', ['psicolog', 'cognicao', 'vigotski', 'vygotsky']],
      ['fisica', ['fisica', 'mecanica', 'optica', 'eletricidade']],
      ['quimica', ['quimica', 'molecul', 'estequiometr']],
      ['biologia', ['biolog', 'celula', 'genetica', 'ecologia', 'ciencias']],
      ['filosofia', ['filosof', 'etica', 'epistemolog']],
      ['historia', ['histor', 'geografia']],
      ['matematica', ['matemat', 'algebra', 'geometr', 'aritmet', 'estatist', 'calculo', 'logica']],
    ];
    for (const [key, kws] of rules) {
      if (kws.some((k) => d.includes(k))) {
        return { key, label: PROFESSOR_ALE_DISCIPLINE_LABELS[key], visual: PROFESSOR_ALE_IDENTITY.disciplines[key] };
      }
    }
    return { key: 'matematica', label: PROFESSOR_ALE_DISCIPLINE_LABELS.matematica, visual: PROFESSOR_ALE_IDENTITY.disciplines.matematica };
  }

  const BLOCK_PEDAGOGY = {
    problematizacao: 'Vivência & Problema (Conceitos Cotidianos)',
    contexto: 'Contexto Histórico-Cultural',
    conceito: 'Conceito Científico & Mediação Semiótica',
    visual: 'Mediação Visual & Signos',
    exemplo: 'Exemplo Mediado Passo a Passo',
    atividade: 'Prática na ZDP (Com Apoio / Em Dupla)',
    exercicios: 'Desafios Graduados (Níveis 1 → 3)',
    gabarito: 'Conferência Comentada & Reflexão',
    avaliacao: 'Avaliação Formativa',
    acessibilidade: 'Desenho Universal & Acessibilidade',
    nota: 'Alerta Conceitual & Erros Típicos',
  };

  const CONTENT_PROFILES = {
    completo: 'Apostila completa (problematização, desenvolvimento conceitual, exemplos, atividade, exercícios graduados e gabarito)',
    expositivo: 'Somente exposição conceitual e exemplos analisados (sem exercícios nem gabarito)',
    expositivo_visual: 'Exposição conceitual + recursos visuais + exemplos (sem exercícios)',
    pratica: 'Foco em exercícios graduados + gabarito comentado',
  };

  /* ---------- Seleção modular de seções (sem modelos fechados) ---------- */
  const SECTION_CATALOG = [
    ['problematizacao', 'Problematização inicial'],
    ['contexto', 'Contexto histórico-cultural'],
    ['conceito', 'Desenvolvimento conceitual'],
    ['visual', 'Figuras e esquemas (SVG)'],
    ['exemplo', 'Exemplos resolvidos / analisados'],
    ['atividade', 'Atividade guiada em sala'],
    ['exercicios', 'Exercícios graduados'],
    ['gabarito', 'Gabarito comentado'],
    ['avaliacao', 'Avaliação formativa'],
    ['acessibilidade', 'Acessibilidade (DUA)'],
    ['referencias', 'Referências e fontes'],
  ];

  const PROFILE_SECTIONS = {
    completo: ['problematizacao', 'conceito', 'visual', 'exemplo', 'atividade', 'exercicios', 'gabarito', 'acessibilidade'],
    expositivo: ['problematizacao', 'contexto', 'conceito', 'exemplo', 'referencias'],
    expositivo_visual: ['problematizacao', 'conceito', 'visual', 'exemplo', 'acessibilidade'],
    pratica: ['conceito', 'exemplo', 'exercicios', 'gabarito', 'avaliacao'],
  };

  /* ---------- Calibração pedagógica automática por etapa de ensino ---------- */
  const STAGE_PROFILES = {
    ef_iniciais: {
      label: 'Ensino Fundamental: Anos Iniciais (1º ao 5º ano)',
      profundidade: 'Introdutória e concreta, partindo de experiências cotidianas observáveis para primeiras generalizações.',
      linguagem: 'Clara, direta e acolhedora, frases curtas e vocabulário explicado no próprio texto.',
      exemplos: 'Situações concretas do dia a dia com forte apoio visual passo a passo.',
      atividades: 'Tarefas curtas e guiadas com apoio explícito na ZDP e progressão suave.',
      registroSugerido: 'escolar',
    },
    ef_finais: {
      label: 'Ensino Fundamental: Anos Finais (6º ao 9º ano)',
      profundidade: 'Intermediária: articula conceitos cotidianos com conceitos científicos e introduz justificativas formais.',
      linguagem: 'Escolar clara com introdução progressiva da terminologia própria da disciplina.',
      exemplos: 'Contextualizados e resolvidos passo a passo, destacando erros típicos.',
      atividades: 'Exercícios graduados em 3 níveis (básico, aplicação e desafio contextualizado).',
      registroSugerido: 'escolar',
    },
    em: {
      label: 'Ensino Médio (1º ao 3º ano / Pré-vestibular)',
      profundidade: 'Aprofundada: rigor conceitual, relações entre modelos, demonstrações/argumentação e leitura crítica.',
      linguagem: 'Formal-escolar precisa, usando a notação e os termos técnicos da área.',
      exemplos: 'Problemas articulados com justificativa completa e conexão interdisciplinar/ENEM.',
      atividades: 'Questões analíticas, interpretação de dados/fontes e problemas multi-etapas.',
      registroSugerido: 'escolar',
    },
    eja: {
      label: 'EJA: Educação de Jovens e Adultos',
      profundidade: 'Essencial e rigorosa, sem infantilização, valorizando saberes prévios de vida e trabalho.',
      linguagem: 'Adulta, respeitosa, objetiva e clara, evitando jargão desnecessário.',
      exemplos: 'Situações reais do mundo do trabalho, finanças pessoais, cidadania e cotidiano adulto.',
      atividades: 'Práticas aplicáveis, bem estruturadas e com autonomia progressiva.',
      registroSugerido: 'escolar',
    },
    superior: {
      label: 'Ensino Técnico / Graduação',
      profundidade: 'Avançada: fundamentação teórica, formalização rigorosa, limites de validade e debate metodológico.',
      linguagem: 'Técnico-acadêmica rigorosa, própria da literatura da área.',
      exemplos: 'Estudos de caso, demonstrações ou análises técnicas com referência explícita.',
      atividades: 'Problemas abertos, análise crítica e aplicação profissional/científica.',
      registroSugerido: 'academico',
    },
    pos: {
      label: 'Pós-graduação / Formação Docente',
      profundidade: 'Especializada: discussão epistemológica, revisão crítica de literatura e implicações metodológicas.',
      linguagem: 'Acadêmica avançada, precisa e dialogada com autores e fontes primárias.',
      exemplos: 'Análise de casos complexos, pesquisas empíricas ou situações didáticas reais.',
      atividades: 'Produção crítica, problematização teórica e desenho de intervenções fundamentadas.',
      registroSugerido: 'academico',
    },
  };

  function calibrateStage(level, override) {
    if (override && override !== 'auto' && STAGE_PROFILES[override]) {
      return Object.assign({ id: override, auto: false }, STAGE_PROFILES[override]);
    }
    const s = strip(level);
    let id = 'ef_finais';
    if (!s) id = 'ef_finais';
    else if (/\beja\b|jovens e adultos/.test(s)) id = 'eja';
    else if (/pos[- ]?grad|mestrad|doutorad|especializ|formacao docente|licenciatura/.test(s)) id = 'pos';
    else if (/graduac|superior|universit|faculdade|tecnic|tecnolog|bacharel/.test(s)) id = 'superior';
    else if (/ensino medio|\bem\b|vestibular|enem|pre-vest|([123][ºo°]?\s*(ano)?\s*(do\s*)?(em|medio))/.test(s)) id = 'em';
    else if (/\b[1-5][ºo°]?\s*ano\b|anos iniciais|fundamental\s*(i|1)\b|alfabetiz/.test(s)) id = 'ef_iniciais';
    else if (/\b[6-9][ºo°]?\s*ano\b|anos finais|fundamental\s*(ii|2)\b/.test(s)) id = 'ef_finais';
    return Object.assign({ id, auto: true }, STAGE_PROFILES[id]);
  }

  /* ---------- utilidades ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const uid = (p) => (p || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const wc = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const strip = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const minus = (v) => (v < 0 ? '−' + Math.abs(v) : String(v));

  /* ---------- tipos de conhecimento e blocos ---------- */
  const EPISTEMIC = {
    formal: { label: 'Formal (Matemática, Lógica, Estatística)', labels: ['Conceito', 'Desenvolvimento', 'Na prática', 'Pegadinhas', 'Resumo estratégico'] },
    empirica: { label: 'Empírica (Física, Química, Biologia, Ciências)', labels: ['O fenômeno', 'O modelo', 'Evidências', 'Erros comuns', 'Resumo estratégico'] },
    interpretativa: { label: 'Interpretativa (Filosofia, Sociologia, Literatura, Artes)', labels: ['A questão', 'Conceitos', 'Argumentos', 'Objeções', 'Resumo estratégico'] },
    historica: { label: 'Histórica (História, Geografia humana)', labels: ['Contexto', 'Fatos', 'Fontes', 'Consequências', 'Resumo estratégico'] },
    linguistica: { label: 'Linguística (Português, Línguas, Redação)', labels: ['Uso', 'Regra', 'Exemplos', 'Armadilhas', 'Resumo estratégico'] },
    pratica: { label: 'Prática (Ed. Física, Informática, Técnicos, Música)', labels: ['Para que serve', 'Passo a passo', 'Cuidados', 'Erros comuns', 'Resumo estratégico'] },
    geral: { label: 'Geral / mista', labels: ['Conceito', 'Desenvolvimento', 'Na prática', 'Pegadinhas', 'Resumo estratégico'] },
  };

  const BLOCK_TYPES = {
    problematizacao: ['Problematização', '💡'],
    contexto: ['Contexto', '🧭'],
    conceito: ['Desenvolvimento conceitual', '📘'],
    exemplo: ['Exemplo resolvido / analisado', '✏️'],
    visual: ['Recurso visual', '🖼️'],
    atividade: ['Atividade orientada', '🧩'],
    exercicios: ['Exercícios graduados', '📝'],
    gabarito: ['Gabarito comentado', '✅'],
    avaliacao: ['Avaliação formativa', '🎯'],
    acessibilidade: ['Acessibilidade', '♿'],
    nota: ['Nota', '📌'],
  };

  function detectType(discipline) {
    const d = strip(discipline);
    const has = (...k) => k.some((x) => d.includes(x));
    if (has('educacao fisica', 'informatica', 'programacao', 'musica', 'tecnic', 'culinaria', 'enfermagem', 'robotica', 'design', 'engenharia', 'administracao', 'contabil')) return 'pratica';
    if (has('matematica', 'logica', 'geometria', 'algebra', 'estatistica', 'aritmetica', 'calculo', 'trigonometria')) return 'formal';
    if (has('fisica', 'quimica', 'biologia', 'ciencias', 'astronomia', 'ecologia', 'genetica', 'saude')) return 'empirica';
    if (has('portugues', 'lingua', 'ingles', 'espanhol', 'redacao', 'gramatica', 'frances', 'libras', 'leitura')) return 'linguistica';
    if (has('historia', 'arqueologia', 'geografia', 'antropologia')) return 'historica';
    if (has('filosofia', 'sociologia', 'literatura', 'arte', 'religios', 'psicologia', 'direito', 'etica', 'pedagogia', 'economia')) return 'interpretativa';
    return 'geral';
  }

  /* ---------- SVG seguro ---------- */
  const DANGEROUS = /<script|<foreignObject|<iframe|<image\b|<animate|<set\b|<use\b|[\s/"']on\w+\s*=|javascript:|java\s*script|@import|<scr<|&#/i;
  /* Lista de permissão: o SVG é reconstruído tag por tag. Só entram elementos
     gráficos conhecidos e atributos sem evento; href só aponta para #id interno.
     Substitui o filtro por expressões regulares, que deixava passar
     <scr<script>ipt>, <svg/onload=...> e <rect/onclick=...>. */
  const SVG_TAGS = new Set(['svg', 'g', 'defs', 'title', 'desc', 'text', 'tspan', 'line', 'circle', 'ellipse', 'rect', 'path', 'polygon', 'polyline', 'lineargradient', 'radialgradient', 'stop', 'clippath', 'marker', 'symbol', 'style', 'mask', 'pattern', 'filter', 'fegaussianblur', 'feoffset', 'fecolormatrix', 'feblend', 'fecomposite', 'feflood', 'femerge', 'femergenode', 'fedropshadow']);
  const SVG_DESCARTA_COM_CONTEUDO = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'image', 'audio', 'video', 'canvas', 'animate', 'animatetransform', 'animatemotion', 'set', 'use', 'switch']);
  function svgAtributoSeguro(nome, valor) {
    if (!/^[A-Za-z_][\w:.-]*$/.test(nome) || /^on/i.test(nome)) return false;
    const n = nome.toLowerCase();
    if (n === 'srcdoc' || n === 'formaction' || n === 'src') return false;
    const v = String(valor == null ? '' : valor);
    if (n === 'href' || n === 'xlink:href') return /^\s*#[\w.:-]*\s*$/.test(v);
    if (/javascript:|data:\s*text|expression\s*\(|@import|behavior\s*:/i.test(v.replace(/[\s\u0000-\u001f]/g, ''))) return false;
    if (/url\s*\(\s*(?!["']?#)/i.test(v)) return false;
    return true;
  }
  function sanitizeSvg(s) {
    s = String(s || '');
    if (!/<svg[\s>/]/i.test(s)) return '';
    const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+|</g;
    let out = '', m, skip = null, skipDepth = 0, emStyle = null;
    while ((m = re.exec(s))) {
      const tok = m[0];
      if (m[2] === undefined) {
        if (tok[0] !== '<' || tok === '<') {
          if (skip) continue;
          if (emStyle !== null) { emStyle += tok === '<' ? '&lt;' : tok; continue; }
          out += tok === '<' ? '&lt;' : tok.replace(/>/g, '&gt;');
        }
        continue;
      }
      const fecha = m[1] === '/', nome = m[2], baixa = nome.toLowerCase();
      if (skip) {
        if (baixa === skip) { if (fecha) { skipDepth--; if (skipDepth <= 0) skip = null; } else if (!/\/\s*$/.test(m[3])) skipDepth++; }
        continue;
      }
      if (emStyle !== null) {
        if (baixa === 'style' && fecha) {
          const css = emStyle; emStyle = null;
          if (!/@import|url\s*\(|expression\s*\(|javascript:|behavior\s*:/i.test(css)) out += '<style>' + css.replace(/</g, '&lt;') + '</style>';
        } else emStyle += tok;
        continue;
      }
      if (SVG_DESCARTA_COM_CONTEUDO.has(baixa)) {
        if (!fecha && !/\/\s*$/.test(m[3])) { skip = baixa; skipDepth = 1; }
        continue;
      }
      if (!SVG_TAGS.has(baixa)) continue;
      if (baixa === 'style') { if (!fecha) emStyle = ''; continue; }
      if (fecha) { out += '</' + nome + '>'; continue; }
      const autoFecha = /\/\s*$/.test(m[3]);
      const attrs = []; const ar = /([^\s"'<>\/=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g; let am;
      while ((am = ar.exec(m[3]))) {
        let v = am[2] === undefined ? '' : am[2];
        if (/^["']/.test(v)) v = v.slice(1, -1);
        if (svgAtributoSeguro(am[1], v)) attrs.push(am[1] + '="' + v.replace(/"/g, '&quot;') + '"');
      }
      out += '<' + nome + (attrs.length ? ' ' + attrs.join(' ') : '') + (autoFecha ? '/' : '') + '>';
    }
    return /<svg[\s>/]/i.test(out) ? out : '';
  }
  /* A auditoria também reprova SVG que a lista de permissão precisou alterar. */
  function svgFoiAlterado(s) {
    const t = (x) => (String(x).match(/<[a-zA-Z]/g) || []).length + (String(x).match(/\s[A-Za-z_][\w:.-]*\s*=/g) || []).length;
    return t(s) !== t(sanitizeSvg(s));
  }

  /* ---------- KaTeX offline (100% local: navegador + Node) ---------- */
  let _katexMod;
  function getKatex() {
    if (typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function') {
      return window.katex;
    }
    if (_katexMod === undefined) {
      _katexMod = null;
      if (typeof require === 'function') {
        try { _katexMod = require('../assets/vendor/katex/katex.min.js'); } catch (_) { _katexMod = null; }
      }
    }
    return _katexMod;
  }

  let _katexCssCache = null;
  function getKatexInlineCss() {
    if (_katexCssCache !== null) return _katexCssCache;
    if (typeof document !== 'undefined') {
      const el = document.getElementById('katex-inline-css');
      if (el && el.textContent) { _katexCssCache = el.textContent; return _katexCssCache; }
    }
    if (typeof require === 'function') {
      try {
        const fs = require('fs'), path = require('path');
        const kdir = path.join(__dirname, '..', 'assets', 'vendor', 'katex');
        let css = fs.readFileSync(path.join(kdir, 'katex.min.css'), 'utf8');
        css = css.replace(/url\(fonts\/([^)]+\.woff2)\)\s*format\(["']woff2["']\)(?:,url\(fonts\/[^)]+\)\s*format\(["'](?:woff|truetype)["']\))*/g, (_, file) => {
          const b64 = fs.readFileSync(path.join(kdir, 'fonts', file)).toString('base64');
          return 'url(data:font/woff2;base64,' + b64 + ') format("woff2")';
        });
        _katexCssCache = css;
        return _katexCssCache;
      } catch (_) {}
    }
    _katexCssCache = '';
    return _katexCssCache;
  }

  function getKatexStyleTag() {
    const css = getKatexInlineCss();
    if (css) return '<style>' + css + '</style>';
    /* Sem CSS embutido: o link precisa ser ABSOLUTO. Um href relativo quebra em blob:, srcdoc e em arquivo
       salvo em outra pasta, e então o KaTeX mostra o texto duas vezes ("0" vira "00", "b ≠ 0" vira "b ≠ 0b ̸= 0"). */
    let href = 'assets/vendor/katex/katex.min.css';
    try { if (typeof document !== 'undefined' && document.baseURI) href = new URL(href, document.baseURI).href; } catch (_) { /* mantém relativo */ }
    return '<link rel="stylesheet" href="' + href + '">';
  }

  /* No navegador (site no GitHub Pages), baixa o CSS do KaTeX e as fontes uma vez e guarda tudo embutido (data:),
     para que slides, apostilas e documentos funcionem em blob:, srcdoc, arquivo baixado e offline. */
  async function prepararKatexCss(base) {
    if (getKatexInlineCss()) return true;
    if (typeof window !== 'undefined' && window.MATHLAB_INLINE_FONTS) return false;
    if (typeof fetch !== 'function') return false;
    try {
      const dir = (base || (typeof document !== 'undefined' && document.baseURI) || '') ;
      const url = (rel) => (dir ? new URL(rel, dir).href : rel);
      const r = await fetch(url('assets/vendor/katex/katex.min.css'));
      if (!r.ok) return false;
      let css = await r.text();
      const arquivos = Array.from(new Set((css.match(/url\(fonts\/[^)]+\.woff2\)/g) || []).map((x) => x.slice(10, -1))));
      const dados = {};
      await Promise.all(arquivos.map(async (f) => {
        try {
          const fr = await fetch(url('assets/vendor/katex/fonts/' + f));
          if (!fr.ok) return;
          const buf = new Uint8Array(await fr.arrayBuffer());
          let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
          dados[f] = 'data:font/woff2;base64,' + btoa(bin);
        } catch (_) { /* a fonte que falhar volta ao href absoluto abaixo */ }
      }));
      css = css.replace(/url\(fonts\/([^)]+\.woff2)\)\s*format\(["']woff2["']\)(?:,url\(fonts\/[^)]+\)\s*format\(["'](?:woff|truetype)["']\))*/g,
        (orig, f) => 'url(' + (dados[f] || url('assets/vendor/katex/fonts/' + f)) + ') format("woff2")');
      _katexCssCache = css;
      return true;
    } catch (_) { return false; }
  }

  function renderMathExpr(expr, display) {
    const clean = String(expr || '').trim();
    if (!clean) return '';
    const k = getKatex();
    if (k && typeof k.renderToString === 'function') {
      try {
        const rendered = k.renderToString(clean, {
          displayMode: !!display,
          throwOnError: false,
          strict: false,
          trust: false,
          output: 'htmlAndMathml',
        });
        return display
          ? '<div class="math math-display">' + rendered + '</div>'
          : '<span class="math">' + rendered + '</span>';
      } catch (_) {}
    }
    return display
      ? '<div class="math math-display">' + esc(clean) + '</div>'
      : '<span class="math">' + esc(clean) + '</span>';
  }

  /* ---------- Markdown mínimo e seguro (com KaTeX offline) ---------- */
  // fórmula = $...$ cujo $ de abertura não vem colado em letra/número (assim "R$ 40" não vira fórmula)
  const MATH_BLOCK_RE = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g;
  const MATH_PAREN_RE = /\\\(([^\n]+?)\\\)/g;
  const MATH_RE = /(^|[^\w$])\$(?=\S)([^$\n]*?\S)\$(?!\w)/g;
  const MATH_OPEN = /(^|[^\w$])\$(?=\S)/;
  function inline(s) {
    const stash = [];
    const keep = (h) => '\u0000' + (stash.push(h) - 1) + '\u0000';
    s = String(s);
    s = s.replace(/`([^`]+)`/g, (_, c) => keep('<code>' + esc(c) + '</code>'));
    s = s.replace(MATH_BLOCK_RE, (_, a, b) => keep(renderMathExpr(a || b, true)));
    s = s.replace(MATH_PAREN_RE, (_, c) => keep(renderMathExpr(c, false)));
    s = s.replace(/\$(-?)R\$\s?(\d[\d.,]*)\$/g, (_, sg, v) => keep(esc(sg + 'R$ ' + v)));
    s = s.replace(MATH_RE, (_, pre, c) => pre + keep(renderMathExpr(c, false)));
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => keep('<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + '</a>'));
    s = esc(s);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[+i]);
  }

  function renderMarkdown(md) {
    const L = String(md || '').replace(/\r/g, '').split('\n');
    const out = [];
    let i = 0;
    const special = (l) => /^(#{1,4})\s/.test(l) || /^\s*[-*]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l) || /^\s*\|/.test(l) || /^>\s?/.test(l);
    while (i < L.length) {
      const l = L[i];
      if (!l.trim()) { i++; continue; }
      let m;
      if ((m = l.match(/^(#{1,4})\s+(.*)/))) { const n = Math.min(6, m[1].length + 2); out.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>'); i++; continue; }
      if (/^\s*[-*]\s+/.test(l)) {
        const it = [];
        while (i < L.length && /^\s*[-*]\s+/.test(L[i])) { it.push('<li>' + inline(L[i].replace(/^\s*[-*]\s+/, '')) + '</li>'); i++; }
        out.push('<ul>' + it.join('') + '</ul>'); continue;
      }
      if ((m = l.match(/^\s*(\d+)[.)]\s+/))) {
        const start = +m[1]; const it = [];
        while (i < L.length && /^\s*\d+[.)]\s+/.test(L[i])) { it.push('<li>' + inline(L[i].replace(/^\s*\d+[.)]\s+/, '')) + '</li>'); i++; }
        out.push('<ol start="' + start + '">' + it.join('') + '</ol>'); continue;
      }
      if (/^\s*\|/.test(l) && L[i + 1] && /^\s*\|?\s*:?-{2,}/.test(L[i + 1])) {
        const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const head = cells(l); i += 2; const rows = [];
        while (i < L.length && /^\s*\|/.test(L[i])) { rows.push(cells(L[i])); i++; }
        out.push('<table><thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>' +
          rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
        continue;
      }
      if (/^>\s?/.test(l)) {
        const q = [];
        while (i < L.length && /^>\s?/.test(L[i])) { q.push(L[i].replace(/^>\s?/, '')); i++; }
        out.push('<blockquote>' + inline(q.join(' ')) + '</blockquote>'); continue;
      }
      const p = [];
      while (i < L.length && L[i].trim() && !special(L[i])) { p.push(L[i]); i++; }
      if (!p.length) { p.push(L[i]); i++; }
      out.push('<p>' + p.map(inline).join('<br>') + '</p>');
    }
    return out.join('\n').replace(/<p>(<div class="math math-display">[\s\S]*?<\/div>)<\/p>/g, '$1');
  }

  /* ---------- geradores de SVG (funcionam offline, qualquer disciplina) ---------- */
  const NAVY = '#14264f', GOLD = '#f2b705', BLUE = '#1e6fd9', GREEN = '#22a559', RED = '#d6453d', GREY = '#6b7690';

  function svgWrap(w, h, title, desc, inner) {
    const id = uid('s');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-labelledby="' + id + 't ' + id + 'd" font-family="Arial, Helvetica, sans-serif">' +
      '<title id="' + id + 't">' + esc(title) + '</title><desc id="' + id + 'd">' + esc(desc) + '</desc>' + inner + '</svg>';
  }
  function wrapText(text, max) {
    const words = String(text).split(/\s+/); const lines = []; let cur = '';
    words.forEach((w) => { if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur);
    return lines.slice(0, 4);
  }
  const tspans = (lines, x, y, lh) => lines.map((t, k) => '<tspan x="' + x + '" y="' + (y + k * lh) + '">' + esc(t) + '</tspan>').join('');

  function numberLine(o) {
    o = Object.assign({ min: -6, max: 6, marks: [], jump: null }, o || {});
    const W = 720, H = o.jump ? 190 : 120, pad = 40, y = o.jump ? 130 : 66;
    const x = (v) => pad + ((v - o.min) / (o.max - o.min)) * (W - 2 * pad);
    const step = o.max - o.min <= 30 ? 1 : Math.ceil((o.max - o.min) / 20);
    let g = '<line x1="' + (pad - 14) + '" y1="' + y + '" x2="' + (W - pad + 14) + '" y2="' + y + '" stroke="' + NAVY + '" stroke-width="3"/>';
    g += '<polygon points="' + (W - pad + 22) + ',' + y + ' ' + (W - pad + 8) + ',' + (y - 6) + ' ' + (W - pad + 8) + ',' + (y + 6) + '" fill="' + NAVY + '"/>';
    g += '<polygon points="' + (pad - 22) + ',' + y + ' ' + (pad - 8) + ',' + (y - 6) + ' ' + (pad - 8) + ',' + (y + 6) + '" fill="' + NAVY + '"/>';
    for (let v = o.min; v <= o.max; v += step) {
      g += '<line x1="' + x(v) + '" y1="' + (y - 8) + '" x2="' + x(v) + '" y2="' + (y + 8) + '" stroke="' + NAVY + '" stroke-width="2"/>';
      g += '<text x="' + x(v) + '" y="' + (y + 28) + '" text-anchor="middle" font-size="15" fill="' + NAVY + '" font-weight="' + (v === 0 ? 700 : 400) + '">' + minus(v) + '</text>';
    }
    if (o.jump) {
      const a = o.jump.from, b = a + o.jump.by, xa = x(a), xb = x(b), mid = (xa + xb) / 2, top = y - 86;
      g += '<path d="M ' + xa + ' ' + (y - 10) + ' Q ' + mid + ' ' + top + ' ' + (xb - (o.jump.by > 0 ? 3 : -3)) + ' ' + (y - 12) + '" fill="none" stroke="' + (o.jump.by >= 0 ? GREEN : RED) + '" stroke-width="4"/>';
      const dir = o.jump.by >= 0 ? -1 : 1;
      g += '<polygon points="' + xb + ',' + (y - 8) + ' ' + (xb + dir * 14) + ',' + (y - 24) + ' ' + (xb + dir * 4) + ',' + (y - 26) + '" fill="' + (o.jump.by >= 0 ? GREEN : RED) + '"/>';
      g += '<text x="' + mid + '" y="' + (top + 22) + '" text-anchor="middle" font-size="20" font-weight="700" fill="' + (o.jump.by >= 0 ? GREEN : RED) + '">' + (o.jump.by >= 0 ? '+' : '−') + Math.abs(o.jump.by) + '</text>';
      g += '<circle cx="' + xa + '" cy="' + y + '" r="8" fill="' + GOLD + '" stroke="' + NAVY + '" stroke-width="2"/>';
      g += '<circle cx="' + xb + '" cy="' + y + '" r="8" fill="' + BLUE + '" stroke="' + NAVY + '" stroke-width="2"/>';
    }
    (o.marks || []).forEach((m) => { g += '<circle cx="' + x(m) + '" cy="' + y + '" r="7" fill="' + GOLD + '" stroke="' + NAVY + '" stroke-width="2"/>'; });
    const desc = 'Reta numérica de ' + minus(o.min) + ' a ' + minus(o.max) + (o.jump ? ', com salto de ' + minus(o.jump.from) + ' para ' + minus(o.jump.from + o.jump.by) : '') + '.';
    return svgWrap(W, H, o.title || 'Reta numérica', desc, g);
  }

  function timeline(o) {
    const ev = (o && o.events) || []; const n = Math.max(ev.length, 1); const W = 760, H = 270, y = 135;
    let g = '<line x1="30" y1="' + y + '" x2="' + (W - 30) + '" y2="' + y + '" stroke="' + NAVY + '" stroke-width="4"/>';
    ev.forEach((e, i) => {
      const x = n === 1 ? W / 2 : 60 + (i * (W - 120)) / (n - 1); const up = i % 2 === 0;
      g += '<circle cx="' + x + '" cy="' + y + '" r="9" fill="' + GOLD + '" stroke="' + NAVY + '" stroke-width="3"/>';
      g += '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (up ? y - 34 : y + 34) + '" stroke="' + NAVY + '" stroke-width="2"/>';
      const ly = up ? y - 102 : y + 74;
      g += '<text x="' + x + '" y="' + ly + '" text-anchor="middle" font-size="14" fill="' + NAVY + '">' + tspans(wrapText(e.label, 20), x, ly, 17) + '</text>';
      g += '<text x="' + x + '" y="' + (up ? y - 42 : y + 54) + '" text-anchor="middle" font-size="15" font-weight="700" fill="' + BLUE + '">' + esc(e.when) + '</text>';
    });
    return svgWrap(W, H, (o && o.title) || 'Linha do tempo', 'Linha do tempo com ' + ev.length + ' eventos: ' + ev.map((e) => e.when + ' ' + e.label).join('; ') + '.', g);
  }

  function flow(o) {
    const st = (o && o.steps) || []; const W = 420, bh = 50, gap = 28, H = st.length * (bh + gap) + 10;
    let g = '';
    st.forEach((s, i) => {
      const y = 5 + i * (bh + gap);
      g += '<rect x="40" y="' + y + '" width="340" height="' + bh + '" rx="12" fill="' + (i % 2 ? '#eaf2ff' : '#fff7d6') + '" stroke="' + NAVY + '" stroke-width="2"/>';
      g += '<circle cx="62" cy="' + (y + bh / 2) + '" r="13" fill="' + NAVY + '"/><text x="62" y="' + (y + bh / 2 + 5) + '" text-anchor="middle" font-size="14" fill="#fff" font-weight="700">' + (i + 1) + '</text>';
      g += '<text x="86" y="' + (y + bh / 2 - (wrapText(s, 34).length > 1 ? 5 : -5)) + '" font-size="14" fill="' + NAVY + '">' + tspans(wrapText(s, 34), 86, y + bh / 2 - (wrapText(s, 34).length > 1 ? 5 : -5), 17) + '</text>';
      if (i < st.length - 1) g += '<path d="M 210 ' + (y + bh) + ' L 210 ' + (y + bh + gap - 4) + '" stroke="' + NAVY + '" stroke-width="3"/><polygon points="210,' + (y + bh + gap) + ' 203,' + (y + bh + gap - 10) + ' 217,' + (y + bh + gap - 10) + '" fill="' + NAVY + '"/>';
    });
    return svgWrap(W, H, (o && o.title) || 'Fluxograma', 'Fluxograma em ' + st.length + ' etapas: ' + st.join(' → ') + '.', g);
  }

  function conceptMap(o) {
    const nodes = (o && o.nodes) || []; const W = 720, H = 400, cx = 360, cy = 200, n = Math.max(nodes.length, 1);
    let g = '';
    nodes.forEach((t, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2; const x = cx + Math.cos(a) * 270, y = cy + Math.sin(a) * 150;
      g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '" stroke="' + GREY + '" stroke-width="2"/>';
      g += '<ellipse cx="' + x + '" cy="' + y + '" rx="78" ry="34" fill="#eaf2ff" stroke="' + BLUE + '" stroke-width="2"/>';
      const ln = wrapText(t, 16); g += '<text x="' + x + '" y="' + (y - (ln.length - 1) * 8 + 5) + '" text-anchor="middle" font-size="13" fill="' + NAVY + '">' + tspans(ln, x, y - (ln.length - 1) * 8 + 5, 16) + '</text>';
    });
    const c = wrapText((o && o.center) || 'Tema', 14);
    g += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="90" ry="42" fill="' + GOLD + '" stroke="' + NAVY + '" stroke-width="3"/>';
    g += '<text x="' + cx + '" y="' + (cy - (c.length - 1) * 9 + 6) + '" text-anchor="middle" font-size="17" font-weight="700" fill="' + NAVY + '">' + tspans(c, cx, cy - (c.length - 1) * 9 + 6, 19) + '</text>';
    return svgWrap(W, H, (o && o.title) || 'Mapa conceitual', 'Mapa conceitual com tema central "' + ((o && o.center) || '') + '" ligado a: ' + nodes.join(', ') + '.', g);
  }

  const VISUALS = { numberLine, timeline, flow, conceptMap };

  /* ---------- Apostila visual (pôster de uma página) ---------- */
  const POSTER_THEMES = {
    alegre: { nome: 'Alegre (azul, verde, laranja, rosa, roxo)', c: ['#1e6fd9', '#22a559', '#f28a1f', '#e0457b', '#7a4bd1'], bg: '#fff8e6', title: '#1b2a6b', accent: '#ffd23f' },
    marinho: { nome: 'Marinho e dourado (identidade MathLab)', c: ['#14264f', '#b8860b', '#1e6fd9', '#8a5a00', '#2c4a8f'], bg: '#fffdf4', title: '#14264f', accent: '#f2b705' },
    suave: { nome: 'Suave (tons pastel, economiza tinta)', c: ['#5b8def', '#4fb286', '#f0a35e', '#d97a9c', '#9a7ad9'], bg: '#ffffff', title: '#26335f', accent: '#ffe08a' },
  };

  /* ---------- Emblema geométrico/tipográfico editorial por área epistêmica ---------- */
  const EMBLEM_META = {
    formal: {
      tag: 'EXATAS', area: 'Área Formal (Matemática, Lógica, Estatística)',
      glyph: '<polygon points="60,24 92,80 28,80" fill="none" stroke="var(--tt,#14264f)" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<polygon points="60,34 83,75 37,75" fill="var(--c1,#1e6fd9)" opacity=".14"/>' +
        '<text x="60" y="71" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-size="34" font-weight="700" fill="var(--tt,#14264f)">Σ</text>' +
        '<circle cx="60" cy="24" r="3.5" fill="var(--ac,#f2b705)" stroke="var(--tt,#14264f)" stroke-width="1.8"/>'
    },
    empirica: {
      tag: 'EMPÍRICA', area: 'Área Empírica (Física, Química, Biologia, Ciências)',
      glyph: '<polygon points="60,25 88,41 88,73 60,89 32,73 32,41" fill="var(--c2,#22a559)" opacity=".12" stroke="var(--tt,#14264f)" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<ellipse cx="60" cy="57" rx="26" ry="10.5" fill="none" stroke="var(--tt,#14264f)" stroke-width="2.1" transform="rotate(-30 60 57)"/>' +
        '<ellipse cx="60" cy="57" rx="26" ry="10.5" fill="none" stroke="var(--c2,#22a559)" stroke-width="2.1" transform="rotate(30 60 57)"/>' +
        '<circle cx="60" cy="57" r="6" fill="var(--ac,#f2b705)" stroke="var(--tt,#14264f)" stroke-width="2.2"/>'
    },
    interpretativa: {
      tag: 'INTERPRETATIVA', area: 'Área Interpretativa (Filosofia, Sociologia, Literatura, Artes)',
      glyph: '<path d="M28 58 A32 32 0 0 1 92 58" fill="none" stroke="var(--c5,#7a4bd1)" stroke-width="2.2" stroke-dasharray="4 3"/>' +
        '<path d="M36 74 A26 26 0 0 0 84 74" fill="none" stroke="var(--tt,#14264f)" stroke-width="2"/>' +
        '<text x="45" y="70" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-size="44" font-weight="700" fill="var(--tt,#14264f)">“</text>' +
        '<text x="75" y="76" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-size="44" font-weight="700" fill="var(--c5,#7a4bd1)">”</text>' +
        '<circle cx="60" cy="30" r="4" fill="var(--ac,#f2b705)" stroke="var(--tt,#14264f)" stroke-width="1.8"/>'
    },
    historica: {
      tag: 'HISTÓRICA', area: 'Área Histórica (História, Geografia humana)',
      glyph: '<rect x="44" y="28" width="32" height="6" rx="2" fill="var(--tt,#14264f)"/>' +
        '<rect x="48" y="34" width="6" height="32" fill="var(--c3,#c97a16)" opacity=".3" stroke="var(--tt,#14264f)" stroke-width="2"/>' +
        '<rect x="57" y="34" width="6" height="32" fill="var(--c3,#c97a16)" opacity=".3" stroke="var(--tt,#14264f)" stroke-width="2"/>' +
        '<rect x="66" y="34" width="6" height="32" fill="var(--c3,#c97a16)" opacity=".3" stroke="var(--tt,#14264f)" stroke-width="2"/>' +
        '<rect x="42" y="66" width="36" height="5" rx="2" fill="var(--tt,#14264f)"/>' +
        '<line x1="26" y1="80" x2="94" y2="80" stroke="var(--tt,#14264f)" stroke-width="2.4"/>' +
        '<circle cx="38" cy="80" r="3.8" fill="var(--ac,#f2b705)" stroke="var(--tt,#14264f)" stroke-width="1.8"/>' +
        '<circle cx="60" cy="80" r="4.5" fill="var(--tt,#14264f)"/>' +
        '<circle cx="82" cy="80" r="3.8" fill="var(--ac,#f2b705)" stroke="var(--tt,#14264f)" stroke-width="1.8"/>'
    },
    linguistica: {
      tag: 'LINGUÍSTICA', area: 'Área Linguística (Português, Línguas, Redação)',
      glyph: '<line x1="28" y1="78" x2="92" y2="78" stroke="var(--c4,#e0457b)" stroke-width="2.4"/>' +
        '<line x1="34" y1="84" x2="86" y2="84" stroke="var(--tt,#14264f)" stroke-width="1.6" stroke-dasharray="3 3"/>' +
        '<text x="60" y="71" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-size="40" font-weight="700" fill="var(--tt,#14264f)">Aa</text>' +
        '<circle cx="86" cy="36" r="5" fill="var(--ac,#f2b705)" stroke="var(--tt,#14264f)" stroke-width="2"/>'
    },
    pratica: {
      tag: 'PRÁTICA', area: 'Área Prática (Ed. Física, Informática, Técnicos, Música)',
      glyph: '<circle cx="52" cy="54" r="18" fill="var(--c1,#1e6fd9)" opacity=".14" stroke="var(--tt,#14264f)" stroke-width="2.6" stroke-dasharray="7 4"/>' +
        '<circle cx="52" cy="54" r="7.5" fill="var(--ac,#f2b705)" stroke="var(--tt,#14264f)" stroke-width="2.2"/>' +
        '<path d="M72 44 H88 V66 H74" fill="none" stroke="var(--tt,#14264f)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polygon points="72,66 79,61 79,71" fill="var(--tt,#14264f)"/>' +
        '<line x1="30" y1="82" x2="90" y2="82" stroke="var(--c2,#22a559)" stroke-width="2.4" stroke-linecap="round"/>'
    },
    geral: {
      tag: 'MATHLAB', area: 'Área Geral / Mista (MathLab Editorial)',
      glyph: '<polygon points="60,24 90,41 90,73 60,90 30,73 30,41" fill="var(--c1,#1e6fd9)" opacity=".12" stroke="var(--tt,#14264f)" stroke-width="2.4"/>' +
        '<text x="60" y="71" text-anchor="middle" font-family="Fredoka,Georgia,serif" font-size="38" font-weight="700" fill="var(--tt,#14264f)">M</text>' +
        '<circle cx="60" cy="24" r="3.8" fill="var(--ac,#f2b705)" stroke="var(--tt,#14264f)" stroke-width="1.8"/>'
    },
  };

  function emblemFor(tipo, size) {
    const k = EMBLEM_META[tipo] ? tipo : 'geral';
    const meta = EMBLEM_META[k];
    const sz = size ? ' width="' + size + '" height="' + size + '"' : '';
    return '<svg viewBox="0 0 120 120"' + sz + ' role="img" aria-label="Emblema editorial: ' + esc(meta.area) + '"><title>' + esc(meta.area) + '</title>' +
      '<circle cx="60" cy="60" r="55" fill="#ffffff" stroke="var(--tt,#14264f)" stroke-width="3.4"/>' +
      '<circle cx="60" cy="60" r="47" fill="none" stroke="var(--ac,#f2b705)" stroke-width="2" stroke-dasharray="5 3"/>' +
      meta.glyph +
      '<rect x="20" y="95" width="80" height="17" rx="8.5" fill="var(--tt,#14264f)"/>' +
      '<text x="60" y="107" text-anchor="middle" font-family="Nunito,Segoe UI,Arial,sans-serif" font-size="8.2" font-weight="800" letter-spacing="1.05" fill="var(--ac,#f2b705)">' + esc(meta.tag) + '</text></svg>';
  }

  const BOOKS_ICON_SVG = '<svg viewBox="0 0 90 90" width="72" height="72" role="img" aria-label="Selo editorial MathLab"><title>Selo MathLab</title>' +
    '<circle cx="45" cy="45" r="40" fill="var(--tt,#14264f)" stroke="var(--ac,#f2b705)" stroke-width="3.5"/>' +
    '<circle cx="45" cy="45" r="32" fill="none" stroke="var(--ac,#f2b705)" stroke-width="1.2" stroke-dasharray="3 3"/>' +
    '<text x="45" y="42" text-anchor="middle" font-family="Fredoka,Segoe UI,Arial,sans-serif" font-size="16" font-weight="700" fill="#ffffff">ML</text>' +
    '<text x="45" y="58" text-anchor="middle" font-family="Nunito,Segoe UI,Arial,sans-serif" font-size="7.5" font-weight="800" letter-spacing="1" fill="var(--ac,#f2b705)">EDITORIAL</text></svg>';

  /* Fontes OFL locais embutidas em base64 no HTML exportado (zero requisição externa, 100% offline). */
  const EXPORT_FONTS = {
    nunito400: { family: 'Nunito', weight: 400, file: 'nunito-latin-400-normal.woff2' },
    nunito700: { family: 'Nunito', weight: 700, file: 'nunito-latin-700-normal.woff2' },
    fredoka700: { family: 'Fredoka', weight: 700, file: 'fredoka-latin-700-normal.woff2' },
    caveat700: { family: 'Caveat', weight: 700, file: 'caveat-latin-700-normal.woff2' },
    patrick400: { family: 'Patrick Hand', weight: 400, file: 'patrick-hand-latin-400-normal.woff2' },
  };
  const _fontB64Cache = {};
  function readLocalFontB64(file) {
    if (_fontB64Cache[file]) return _fontB64Cache[file];
    if (typeof window !== 'undefined' && window.MATHLAB_INLINE_FONTS && window.MATHLAB_INLINE_FONTS[file]) {
      _fontB64Cache[file] = window.MATHLAB_INLINE_FONTS[file];
      return _fontB64Cache[file];
    }
    if (typeof module === 'object' && module.exports) {
      try {
        const fs = require('node:fs'), path = require('node:path');
        const p = path.join(__dirname, '..', 'assets', 'fontes', file);
        if (fs.existsSync(p)) {
          _fontB64Cache[file] = fs.readFileSync(p).toString('base64');
          return _fontB64Cache[file];
        }
      } catch (_) { /* ignora */ }
    }
    return '';
  }
  function getLocalFontsStyleTag(opts) {
    const o = opts || {};
    const keys = ['nunito400', 'nunito700'];
    if (o.poster || o.apostila) keys.push('fredoka700', 'caveat700', 'patrick400');
    const faces = keys.map((k) => {
      const f = EXPORT_FONTS[k];
      const b64 = readLocalFontB64(f.file);
      const src = b64 ? 'url(data:font/woff2;base64,' + b64 + ') format("woff2")' : 'url(assets/fontes/' + f.file + ') format("woff2")';
      return '@font-face{font-family:"' + f.family + '";font-style:normal;font-weight:' + f.weight + ';font-display:swap;src:' + src + '}';
    });
    return '<style id="mathlab-local-fonts">\n' + faces.join('\n') + '\n</style>';
  }

  /* Personagens expressivos oficiais do Professor Alê (ilustração cartoon editorial — opcional no material) */
  const CHARACTER_POSES = {
    'avatars/prof-ale_confiante.png': 'Confiante (capa e apresentação)',
    'avatars/prof-ale_acolhedor.png': 'Acolhedor (boas-vindas e abertura)',
    'avatars/prof-ale_tablet-caneta.png': 'Tablet e caneta (dicas e resolução)',
    'avatars/prof-ale_descobridor.png': 'Descobridor (curiosidades e investigação)',
    'avatars/prof-ale_pensador.png': 'Pensador (atenção e desafios)',
    'avatars/prof-ale_comemorador-conquista.png': 'Conquista (síntese e conclusão)',
    'avatars/prof-ale_comemorador-trofeu.png': 'Troféu (fechamento)',
  };
  const CALLOUT_POSE = {
    dica: 'avatars/prof-ale_tablet-caneta.png',
    sabia: 'avatars/prof-ale_descobridor.png',
    atencao: 'avatars/prof-ale_pensador.png',
    prova: 'avatars/prof-ale_confiante.png',
  };

  const COVER_CSS = [
    '.mlclean{--c1:#1e6fd9;--c2:#22a559;--c3:#f28a1f;--c4:#e0457b;--c5:#7a4bd1;--bg:#fbf8f1;--tt:#0d2b5b;--ac:#f7b500;box-sizing:border-box;width:794px;max-width:100%;min-height:1100px;margin:0 auto;padding:0;background:radial-gradient(rgba(13,43,91,.045) 1px,transparent 1px) 0 0/22px 22px,var(--bg);border:1px solid #d5dce8;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;font-family:"Nunito","Segoe UI",Arial,sans-serif;color:var(--tt);box-shadow:0 12px 34px rgba(13,43,91,.12);-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.mlclean-top{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:24px 44px;background:var(--tt);color:#fff;border-bottom:6px solid var(--ac);position:relative}',
    '.mlclean-top::after{content:"";position:absolute;right:0;top:0;bottom:0;width:120px;background:linear-gradient(135deg,transparent 48%,rgba(247,181,0,.16) 48%)}',
    '.mlclean-logo{max-height:58px;max-width:185px;object-fit:contain;border-radius:8px;background:#fff;padding:4px 8px;position:relative;z-index:1}',
    '.mlclean-brand{font-family:"Fredoka","Nunito",sans-serif;font-size:14px;font-weight:700;color:#fff;letter-spacing:1.1px;text-transform:uppercase;text-align:right;position:relative;z-index:1}',
    '.mlclean-brand small{display:block;font-family:"Nunito",sans-serif;font-size:12px;font-weight:700;color:var(--ac);text-transform:none;letter-spacing:.3px;margin-top:2px}',
    '.mlclean-mid{flex:1;display:flex;flex-direction:column;justify-content:center;padding:38px 48px 28px;text-align:left}',
    '.mlclean-pills{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}',
    '.mlclean-pills span{background:#fff;border:1.5px solid var(--tt);border-radius:6px;padding:4px 12px;font-size:12px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:var(--tt)}',
    '.mlclean-pills span:first-child{background:var(--ac);border-color:var(--ac);color:var(--tt)}',
    '.mlclean-title{margin:0 0 12px;max-width:680px;font-family:"Fredoka","Nunito","Trebuchet MS",sans-serif;font-weight:700;font-size:46px;line-height:1.06;letter-spacing:-.4px;color:var(--tt)}',
    '.mlclean-sub{margin:0 0 26px;max-width:620px;font-family:"Nunito","Segoe UI",sans-serif;font-size:20px;line-height:1.38;color:#33486e;font-weight:600;border-left:4px solid var(--ac);padding-left:14px}',
    '.mlclean-visual{margin:4px 0 26px}',
    '.mlclean-art{margin:0;width:100%}.mlclean-art img{display:block;width:100%;max-height:470px;object-fit:cover;border-radius:14px;border:2px solid var(--tt);box-shadow:0 10px 24px rgba(13,43,91,.16)}',
    '.mlclean-stage{display:grid;grid-template-columns:180px 1fr;gap:24px;align-items:center;background:#fff;border:1.5px solid #cfd8e8;border-top:5px solid var(--c1);border-radius:14px;padding:24px 26px;box-shadow:0 8px 22px rgba(13,43,91,.07)}',
    '.mlclean-emblem{display:flex;align-items:center;justify-content:center;width:154px;height:154px;margin:0 auto}',
    '.mlclean-character{margin:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(160deg,#eef4ff,#fff7dc);border:2px solid var(--ac);border-radius:14px;padding:8px}',
    '.mlclean-character img{display:block;width:154px;height:154px;object-fit:contain}',
    '.mlclean-obj-kicker{font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.9px;color:#9a4600;margin:0 0 8px}',
    '.mlclean-obj-list{margin:0;padding-left:18px;font-size:14.5px;line-height:1.48;color:#1d2b44}.mlclean-obj-list li{margin:5px 0}',
    '.mlclean-trilha{margin:0 0 18px}.mlclean-trilha h2{margin:0 0 8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#9a4a00}.mlclean-trilha ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:7px 12px;counter-reset:t}.mlclean-trilha li{counter-increment:t;display:flex;align-items:center;gap:9px;padding:9px 12px;break-inside:avoid;background:#fff;border:1px solid #d9e1ef;border-radius:10px;font-size:13.5px;color:#1b2a4a;line-height:1.22}.mlclean-trilha li:before{content:counter(t);flex:none;width:22px;height:22px;border-radius:50%;background:#1b2a6b;color:#ffd23f;font-weight:800;font-size:11.5px;display:flex;align-items:center;justify-content:center}.mlclean-trilha-more{margin:8px 0 0;font-size:12px;font-weight:700;color:#4d5d7e}',
    '.mlclean-author-bar{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:auto;padding-top:18px;border-top:2px solid #d9e1ef}',
    '.mlclean-author{font-family:"Fredoka","Nunito",sans-serif;font-size:21px;font-weight:700;color:var(--tt);line-height:1.15}',
    '.mlclean-role{font-size:12.5px;font-weight:700;color:#4d5d7e;letter-spacing:.2px;margin-top:2px}',
    '.mlclean-bot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 44px;background:#eef3fb;border-top:1.5px solid #cfd8e8;font-size:12.5px;color:#33486e;font-weight:700}',
    '.mlclean-bot{padding:0;height:12px;background:linear-gradient(90deg,var(--tt) 0 62%,var(--ac) 62% 100%);border:0}',
    '.mlclean-stage{grid-template-columns:210px 1fr;padding:22px 26px}.mlclean-emblem{width:176px;height:176px}.mlclean-emblem svg{width:100%;height:100%}.mlclean-obj-list{font-size:14.5px;line-height:1.42}',
    '.mlclean-dur{font-size:14px;font-weight:700;color:#4d5d7e;white-space:nowrap}',
    '.mlclean-title{font-size:46px;line-height:1.08;padding-left:18px;border-left:8px solid var(--ac)}',
    '.mlclean-sub{padding-left:26px}',
    '.mlclean-art{position:relative}',
    '.mlclean-balao{position:relative;background:#fff;color:var(--tt);border:3px solid var(--tt);border-radius:22px;padding:12px 16px;font-family:"Fredoka","Nunito",sans-serif;font-weight:700;font-size:17px;line-height:1.25;box-shadow:3px 4px 0 rgba(13,43,91,.25);max-width:100%}',
    '.mlclean-balao::after{content:"";position:absolute;left:30px;bottom:-14px;width:22px;height:22px;background:#fff;border-right:3px solid var(--tt);border-bottom:3px solid var(--tt);transform:rotate(45deg) skew(8deg,8deg)}',
    '.mlclean-art .mlclean-balao{position:absolute;top:14px;right:14px;max-width:42%;font-size:16px}',
    '.mlclean-stage .mlclean-balao{margin:0 0 16px}',
    '.mlclean-balao--lado::after{left:-13px;bottom:auto;top:18px;transform:rotate(135deg)}',
    '.mlclean--caderno{--bg:#fffefb;border-left:14px solid #3aa0dc;background-image:linear-gradient(90deg,transparent 0 33px,#7fb2e8 33px 35px,transparent 35px),repeating-linear-gradient(180deg,transparent 0 31px,#dbe7f7 31px 32px);-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.mlclean--caderno.mlclean--caderno-eco{--bg:#ffffff;background-image:none}',
    '.mlclean--caderno .mlclean-title{font-family:"Patrick Hand","Caveat",cursive;font-weight:400;letter-spacing:.3px}',
    '.mlclean--ludico{--bg:#fff8e6;border:4px solid var(--tt);box-shadow:6px 8px 0 rgba(13,43,91,.22)}',
    '.mlclean--ludico .mlclean-top{border-bottom:8px solid var(--c4)}',
    '.mlclean--ludico .mlclean-title{font-size:52px;color:var(--ac);-webkit-text-stroke:2.5px var(--tt);paint-order:stroke fill;text-shadow:4px 4px 0 var(--tt);border-left:0;padding-left:0;letter-spacing:.4px}',
    '.mlclean--ludico .mlclean-sub{padding-left:0;font-weight:800;color:var(--tt);background:#fff;border:2.5px solid var(--tt);border-radius:999px;display:inline-block;padding:6px 18px}',
    '.mlclean--ludico .mlclean-stage,.mlclean--ludico .mlclean-trilha{border:3px solid var(--tt);border-top-width:8px;border-top-color:var(--c3);box-shadow:5px 6px 0 rgba(13,43,91,.2)}',
    '.mlclean--ludico .mlclean-art img{border:3px solid var(--tt);box-shadow:5px 6px 0 rgba(13,43,91,.25)}',
    '.mlclean--ludico .mlclean-bot{height:16px;background:linear-gradient(90deg,var(--c1) 0 20%,var(--c2) 20% 40%,var(--c3) 40% 60%,var(--c4) 60% 80%,var(--c5) 80% 100%)}',
    '@media print{.mlclean{width:210mm;min-height:296mm;border-radius:0;border:0;box-shadow:none}.mlclean-mid{padding:14mm 16mm 10mm}.mlclean-top,.mlclean-bot{padding-left:16mm;padding-right:16mm}}',
    '@media print{.mlclean.mlclean--caderno{border-left:12px solid #3aa0dc}}',
    '@media(max-width:620px){.mlclean{min-height:0}.mlclean-top,.mlclean-mid,.mlclean-bot{padding-left:18px;padding-right:18px}.mlclean-title{font-size:32px}.mlclean-sub{font-size:17px}.mlclean-stage{grid-template-columns:1fr;text-align:center}.mlclean-obj-list{text-align:left}}',
  ].join('\n');

  const POSTER_CSS = [
    '.mlp{--c1:#1e6fd9;--c2:#22a559;--c3:#f28a1f;--c4:#e0457b;--c5:#7a4bd1;--bg:#fff8e6;--tt:#1b2a6b;--ac:#ffd23f;box-sizing:border-box;max-width:794px;margin:0 auto;padding:20px;background:radial-gradient(rgba(27,42,107,.07) 1.5px,transparent 1.5px) 0 0/18px 18px,var(--bg);border:4px solid var(--tt);border-radius:18px;font-family:"Patrick Hand","Trebuchet MS","Segoe UI",Arial,sans-serif;color:#1d2433;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.mlp *{box-sizing:border-box}',
    '.mlp-head{display:flex;align-items:center;gap:14px;margin-bottom:14px;background:rgba(255,255,255,.72);border:3px solid var(--tt);border-radius:16px;padding:10px 14px;box-shadow:4px 4px 0 var(--tt)}',
    '.mlp-emblema{flex:0 0 104px;text-align:center}.mlp-emblema svg{width:96px;height:96px;display:block;margin:0 auto}',
    '.mlp-deco{flex:0 0 84px;text-align:right}.mlp-deco img{max-width:84px;max-height:74px;object-fit:contain;border-radius:8px}@media(max-width:620px){.mlp-deco{display:none}}',
    '.mlp-title{margin:0;font-family:"Fredoka",Impact,"Arial Black",sans-serif;font-weight:700;font-size:40px;line-height:1.02;color:var(--ac);-webkit-text-stroke:3px var(--tt);paint-order:stroke fill;text-shadow:3px 3px 0 var(--tt);letter-spacing:.4px;text-transform:none}',
    '.mlp-sub{display:inline-block;margin:8px 0 0;padding:4px 14px;background:#fff;border:2.5px solid var(--tt);border-radius:12px;font-family:"Caveat","Patrick Hand",cursive,sans-serif;font-size:22px;font-weight:700;color:var(--tt);line-height:1.15}',
    '.mlp-author{display:inline-block;margin:6px 0 0 6px;padding:3px 13px;background:var(--ac);border:2.5px solid var(--tt);border-radius:99px;font-family:"Caveat","Patrick Hand",cursive,sans-serif;font-size:20px;font-weight:700;color:var(--tt);box-shadow:2px 2px 0 var(--tt);line-height:1.15}',
    '.mlp-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    '.mlp-card{position:relative;background:#fff;border:3px solid var(--c);border-radius:14px;padding:34px 12px 12px;min-height:98px;box-shadow:4px 4px 0 rgba(27,42,107,.16)}',
    '.mlp-card:last-child:nth-child(odd){grid-column:1/-1}',
    '.mlp-tag{position:absolute;top:-3px;left:-3px;display:flex;align-items:center;gap:6px;background:var(--c);color:#fff;border-radius:14px 10px 10px 0;padding:3px 12px 3px 6px;font-family:"Fredoka","Trebuchet MS",sans-serif;font-weight:700;font-size:15px}',
    '.mlp-num{display:inline-flex;width:22px;height:22px;border-radius:50%;background:#fff;color:var(--c);align-items:center;justify-content:center;font-size:14px}',
    '.mlp-card b{display:block;font-size:15px;color:var(--c);margin-bottom:2px}',
    '.mlp-card p{margin:0;font-size:15px;line-height:1.32}',
    '.mlp-extras{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:12px}',
    '.mlp-box{border-radius:14px;padding:10px 12px;font-size:14.5px;line-height:1.32;border:3px solid var(--tt);box-shadow:3px 3px 0 var(--tt)}',
    '.mlp-box h4{margin:0 0 4px;font-family:"Fredoka",Impact,"Arial Black",sans-serif;font-size:17px;letter-spacing:.3px}',
    '.mlp-gold{background:#fff3b8}.mlp-know{background:#dff3ff}.mlp-warn{background:#ffe0dc;border-color:#d6453d}.mlp-warn h4{color:#d6453d}',
    '.mlp-summary{display:grid;grid-template-columns:auto repeat(4,1fr);gap:8px;align-items:stretch;margin-top:12px;background:#fff;border:3px solid var(--c2);border-radius:14px;padding:8px;box-shadow:4px 4px 0 rgba(34,165,89,.22)}',
    '.mlp-sumlabel{align-self:center;font-family:"Fredoka",Impact,"Arial Black",sans-serif;font-size:20px;color:var(--c2);padding:0 6px}',
    '.mlp-item{text-align:center;font-size:13px;line-height:1.25}.mlp-item i{display:block;font-style:normal;font-size:26px}.mlp-item strong{display:block;color:var(--tt)}',
    '@media(max-width:620px){.mlp-grid,.mlp-extras{grid-template-columns:1fr}.mlp-summary{grid-template-columns:1fr 1fr}.mlp-sumlabel{grid-column:1/-1}.mlp-title{font-size:32px}.mlp-head{flex-direction:column;align-items:flex-start}}',
    '@media print{.mlp{border-radius:0;max-width:none;padding:12px}}',
  ].join('\n');

  function themeStyle(name) {
    const t = POSTER_THEMES[name] || POSTER_THEMES.alegre;
    return '--c1:' + t.c[0] + ';--c2:' + t.c[1] + ';--c3:' + t.c[2] + ';--c4:' + t.c[3] + ';--c5:' + t.c[4] + ';--bg:' + t.bg + ';--tt:' + t.title + ';--ac:' + t.accent;
  }

  function assetSrc(file) {
    const inlineMap = typeof window !== 'undefined' && window.MATHLAB_INLINE_ASSETS;
    if (inlineMap && inlineMap[file]) return inlineMap[file];
    return 'assets/' + esc(file);
  }

  function hasAuthorPhoto(choice) {
    return !!(choice && choice !== 'none' && choice !== 'svg' && AVATAR_OPTIONS[choice]);
  }

  function avatarHtml(choice, cls, epistemicType) {
    if (choice === 'none') return '';
    if (!hasAuthorPhoto(choice)) return emblemFor(epistemicType || 'geral', 96);
    return '<img class="' + (cls || 'ml-av') + '" src="' + assetSrc(choice) + '" alt="Foto do autor">';
  }

  function logoHtml(choice, cls) {
    const c = choice || 'logo-mathlab-clean.jpg';
    if (c === 'none' || !LOGO_OPTIONS[c]) return '';
    return '<img class="' + (cls || 'ml-lg') + '" src="' + assetSrc(c) + '" alt="MathLab Educação">';
  }

  const COVER_ART_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const BRIDGE_IMG_MIMES = { 'image/png': 1, 'image/jpeg': 1, 'image/webp': 1 };
  function normalizeBridgeImage(img) {
    if (!img || typeof img !== 'object') return null;
    const mime = String(img.mime || '').trim().toLowerCase();
    const data = String(img.data || '').trim();
    if (!BRIDGE_IMG_MIMES[mime] || !data || data.length > 4200000 || !/^[A-Za-z0-9+/=\s]+$/.test(data)) return null;
    const out = { mime, data: data.replace(/\s+/g, ''), alt: String(img.alt || '').trim().slice(0, 300) };
    if (img.caption) out.caption = String(img.caption).trim().slice(0, 300);
    if (img.credit) out.credit = String(img.credit).trim().slice(0, 200);
    if (Number(img.width) > 0) out.width = Math.round(Number(img.width));
    if (Number(img.height) > 0) out.height = Math.round(Number(img.height));
    return out;
  }

  function renderBlockImageHtml(img) {
    const clean = normalizeBridgeImage(img);
    if (!clean) return '';
    const leg = [clean.caption, clean.credit ? 'Crédito: ' + clean.credit : ''].filter(Boolean).join(' · ');
    return '<figure class="fig"><img src="data:' + clean.mime + ';base64,' + clean.data + '" alt="' + esc(clean.alt || 'Figura do bloco') + '" style="max-width:100%;height:auto;border-radius:8px">' +
      (leg ? '<figcaption style="margin-top:6px;font-size:12.5px;color:#475569;font-style:italic">' + esc(leg) + '</figcaption>' : '') + '</figure>';
  }

  function coverArtOk(v) { return typeof v === 'string' && v.length < 4200000 && COVER_ART_RE.test(v); }

  function renderCleanCover(m, o) {
    o = o || {};
    m = normalize(m);
    const p = m.poster || {};
    const auth = String(p.author || m.author || DEFAULT_AUTHOR).trim();
    const title = (p && p.title) || m.title || 'Material Didático';
    const sub = (p && p.subtitle) || (m.topic && m.topic !== title ? m.topic : 'Caderno de estudo e mediação pedagógica');
    const lg = logoHtml(p.logoChoice, 'mlclean-logo');
    const objs = (m.objectives || []);
    const objHtml = objs.length
      ? '<div><p class="mlclean-obj-kicker">O que você vai aprender</p><ul class="mlclean-obj-list">' + objs.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul></div>'
      : '<div><p class="mlclean-obj-kicker">Caderno Editorial</p><p style="margin:0;font-size:14.5px;line-height:1.5;color:#33486e">' + esc(EPISTEMIC[m.epistemicType] ? EPISTEMIC[m.epistemicType].label : 'Material didático estruturado') + '</p></div>';
    // A capa nunca leva foto pessoal do autor. Com arte anexada, exibe a ilustração; com personagem editorial ativado, exibe o Professor Alê cartoon; no padrão Clean, exibe o emblema editorial + objetivos.
    let coverVisual;
    const balao = p.showCharacter === true ? '<div class="mlclean-balao" role="note">' + esc(balaoCapa(m)) + '</div>' : '';
    if (coverArtOk(p.coverArt)) {
      coverVisual = '<figure class="mlclean-art"><img src="' + esc(p.coverArt) + '" alt="' + esc(p.coverArtAlt || 'Ilustração da capa: ' + title) + '">' + balao + '</figure>';
    } else if (p.showCharacter === true) {
      const pose = CHARACTER_POSES[p.characterPose] ? p.characterPose : 'avatars/prof-ale_confiante.png';
      coverVisual = '<div class="mlclean-stage"><figure class="mlclean-character"><img src="' + assetSrc(pose) + '" alt="Personagem editorial Professor Alê"></figure><div>' + balao + objHtml + '</div></div>';
    } else {
      coverVisual = '<div class="mlclean-stage"><div class="mlclean-emblem">' + emblemFor(m.epistemicType || 'geral', 148) + '</div>' + objHtml + '</div>';
    }
    const allItens = (m.blocks || []).filter((x) => x.type !== 'gabarito' && x.type !== 'acessibilidade');
    const maxCoverItens = objs.length >= 4 ? 6 : 8;
    const itens = allItens.slice(0, maxCoverItens);
    const extraItens = allItens.length - itens.length;
    // Com arte de capa anexada, a arte já ocupa o miolo: a trilha só entra nas capas sem arte (senão a capa vaza da folha A4).
    const trilha = itens.length >= 2 && !coverArtOk(p.coverArt)
      ? '<nav class="mlclean-trilha" aria-label="Neste material"><h2>Neste material</h2><ol>' + itens.map((x) => '<li>' + esc(x.title) + '</li>').join('') + '</ol>' + (extraItens > 0 ? '<p class="mlclean-trilha-more">+ ' + extraItens + ' seções no sumário completo (“Nesta apostila”).</p>' : '') + '</nav>'
      : '';
    const profLabel = m.contentProfile === 'expositivo' ? 'Expositivo' : m.contentProfile === 'expositivo_visual' ? 'Expositivo Visual' : m.contentProfile === 'pratica' ? 'Prática' : 'Completo';
    const pills = [m.discipline, m.level, profLabel].filter(Boolean).map((x) => '<span>' + esc(x) + '</span>').join('');
    const cadEco = p.interiorStyle === 'caderno' && (p.cadernoSemPauta === true || o.semPauta === true);
    return '<article class="mlclean' + (p.interiorStyle === 'ludico' ? ' mlclean--ludico' : p.interiorStyle === 'caderno' ? (' mlclean--caderno' + (cadEco ? ' mlclean--caderno-eco' : '')) : '') + '" style="' + themeStyle(p.theme) + '">' +
      '<header class="mlclean-top">' + (lg || '<div></div>') + '<div class="mlclean-brand">' + esc(m.discipline || '') + (m.level ? '<small>' + esc(m.level) + '</small>' : '') + '</div></header>' +
      '<section class="mlclean-mid">' +
      '<h1 class="mlclean-title">' + esc(title) + '</h1>' +
      '<p class="mlclean-sub">' + esc(sub) + '</p>' +
      '<div class="mlclean-visual">' + coverVisual + '</div>' +
      trilha +
      '<div class="mlclean-author-bar"><div class="mlclean-author">' + esc(auth) + '</div></div></section>' +
      '<footer class="mlclean-bot" aria-hidden="true"></footer>' +
      '</article>';
  }

  function renderPoster(p, author, epistemicType) {
    if (!p) return '';
    const auth = String(p.author || author || DEFAULT_AUTHOR).trim();
    const emb = emblemFor(epistemicType || 'geral', 96);
    const lg = logoHtml(p.logoChoice);
    const secs = (p.sections || []).map((s, i) =>
      '<div class="mlp-card" style="--c:var(--c' + ((i % 5) + 1) + ')"><div class="mlp-tag"><span class="mlp-num">' + (i + 1) + '</span>' + esc(s.label || '') + '</div>' +
      (s.title ? '<b>' + esc(s.title) + '</b>' : '') + '<p>' + esc(s.text || '') + '</p></div>').join('');
    const extra = [];
    if (p.goldTip) extra.push('<div class="mlp-box mlp-gold"><h4>💡 DICA DE OURO</h4>' + esc(p.goldTip) + '</div>');
    if (p.didYouKnow) extra.push('<div class="mlp-box mlp-know"><h4>VOCÊ SABIA?</h4>' + esc(p.didYouKnow) + '</div>');
    if (p.attention) extra.push('<div class="mlp-box mlp-warn"><h4>⚠️ ATENÇÃO AOS DETALHES!</h4>' + esc(p.attention) + '</div>');
    const sum = (p.summary || []).map((s) => '<div class="mlp-item"><i>' + esc(s.icon || '⭐') + '</i><strong>' + esc(s.label) + '</strong>' + esc(s.text || '') + '</div>').join('');
    return '<article class="mlp" style="' + themeStyle(p.theme) + '"><header class="mlp-head"><div class="mlp-emblema">' + emb + '</div><div style="flex:1"><h1 class="mlp-title">' + esc(p.title || '') + '</h1>' +
      '<div>' + (p.subtitle ? '<span class="mlp-sub">' + esc(p.subtitle) + '</span>' : '') +
      (auth ? '<span class="mlp-author">✍️ ' + esc(auth) + '</span>' : '') + '</div></div><div class="mlp-deco">' + (lg || BOOKS_ICON_SVG) + '</div></header><section class="mlp-grid">' + secs + '</section>' +
      (extra.length ? '<section class="mlp-extras">' + extra.join('') + '</section>' : '') +
      (sum ? '<footer class="mlp-summary"><span class="mlp-sumlabel">EM RESUMO:</span>' + sum + '</footer>' : '') + '</article>';
  }

  /* Caixas do pôster e do infográfico nunca ficam vazias: se o texto está em branco, vem do material (primeira ideia do bloco, até 25 palavras). O que o professor escreveu não é tocado. */
  function resumoDoBloco(b, maxPal) {
    let t = String(b.content || '').replace(/```[\s\S]*?```/g, ' ').replace(/<svg[\s\S]*?<\/svg>/gi, ' ').replace(/\$\$[\s\S]*?\$\$/g, ' ');
    t = t.split('\n').map((x) => x.trim()).filter((x) => x && !/^#{1,6}\s/.test(x) && !/^\|/.test(x) && !/^[-*]{3,}$/.test(x))[0] || '';
    t = t.replace(/^[-*+]\s+|^\d+[.)]\s+/, '').replace(/\*\*|__|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
    const w = t.split(' ').filter(Boolean);
    if (w.length <= maxPal) return t;
    const corte = w.slice(0, maxPal).join(' ');
    const fim = corte.search(/[.!?](?!.*[.!?])/);
    return fim > 40 ? corte.slice(0, fim + 1) : corte.replace(/[,;:]$/, '') + '…';
  }
  function preencherCaixas(m) {
    const p = m.poster; if (!p || !Array.isArray(p.sections)) return;
    const vazias = p.sections.map((x, i) => (String(x.text || '').trim() ? -1 : i)).filter((i) => i >= 0);
    if (!vazias.length) return;
    const fonte = (m.blocks || []).filter((b) => !['gabarito', 'acessibilidade', 'visual'].includes(b.type) && String(b.content || '').trim());
    if (!fonte.length) return;
    const n = p.sections.length;
    p.sections.forEach((x, i) => {
      if (String(x.text || '').trim()) return;
      const b = fonte[Math.min(fonte.length - 1, Math.floor(i * fonte.length / n))];
      const t = resumoDoBloco(b, 25);
      if (!t) return;
      x.text = t;
      if (!String(x.title || '').trim()) x.title = String(b.title || '').slice(0, 60);
    });
  }

  /* Falas dos balões do personagem: o professor edita; sem edição, nascem do material. */
  function balaoCapa(m) {
    const p = m.poster || {};
    if (p.balloons && p.balloons.capa) return p.balloons.capa;
    const tema = String(m.topic || m.title || '').trim();
    return tema ? ('Vamos descobrir juntos: ' + tema + '!').slice(0, 110) : 'Vamos descobrir juntos!';
  }
  function balaoInfo(m) {
    const p = m.poster || {};
    if (p.balloons && p.balloons.infografico) return p.balloons.infografico;
    const dica = String(p.goldTip || '').trim();
    if (dica) { const w = dica.split(/\s+/); return w.length > 14 ? w.slice(0, 14).join(' ') + '…' : dica; }
    return 'Veja o essencial em um só olhar!';
  }

  const FICHA_PERSONAGEM = 'Use a FICHA OFICIAL DO PERSONAGEM (Professor Alê, versão 1.0) anexada ao pedido como referência. Tem liberdade criativa para criar NOVAS poses, expressões e situações que combinem com o tema, sempre dentro da ficha: poses (explicar, dialogar, investigar, concluir), expressões (sorriso, atenção, reflexão, surpresa, entusiasmo, confiança) e figurino conforme a disciplina (padrão, jaleco, tecnologia, educação/AEE, pesquisa, apresentação). Mantenha o mesmo rosto, os óculos, o cabelo curto, a camisa azul-marinho com a marca MathLab e a paleta oficial (azul #0D2B5B, amarelo #F7B500, bege #F8F3E6). Não altere os traços do rosto nem o logotipo. Estilo cartoon editorial, amigável e confiável, nunca foto real.';

  /* Prompt para IA de imagem (Nano Banana / Gemini): texto exato, curto, sem proporção. */
  function buildImagePrompt(m) {
    const p = m.poster; if (!p) return '';
    const auth = String(p.author || m.author || DEFAULT_AUTHOR).trim();
    const L = [];
    L.push('Crie uma apostila visual em forma de pôster infográfico educativo em página única, com acabamento editorial limpo, tipografia legível, diagramas geométricos e hierarquia profissional.');
    L.push('Assunto: ' + (m.topic || m.title || p.title) + (m.discipline ? ' (' + m.discipline + (m.level ? ', ' + m.level : '') + ')' : '') + '.');
    L.push('TÍTULO grande no topo, em tipografia forte, cor amarela com contorno azul-marinho e sombra sólida: "' + p.title + '".');
    if (p.subtitle) L.push('Subtítulo em faixa clara logo abaixo: "' + p.subtitle + '".');
    if (auth) L.push('Assinatura/Selo de autoria visível na capa: "' + auth + '".');
    const profAleKey = p.profAleDiscipline && PROFESSOR_ALE_IDENTITY.disciplines[p.profAleDiscipline] ? p.profAleDiscipline : '';
    if (profAleKey) {
      const ctx = getProfessorAleContext(m.discipline, profAleKey);
      L.push('IDENTIDADE VISUAL (PERSONAGEM OFICIAL): Professor Alê (' + ctx.label + '): ' + ctx.visual + '. Elementos permanentes: rosto consistente com óculos e cabelo curto, camisa/marca MathLab em azul marinho (#0D2B5B) e amarelo ouro (#F7B500), estilo cartoon editorial amigável e confiável.' + (p.mascot ? ' Detalhe visual complementar: ' + p.mascot + '.' : ''));
    } else {
      L.push('IDENTIDADE VISUAL: Sem personagem ou mascote. Emblema geométrico da área, selo MathLab, capa editorial limpa.' + (p.mascot ? ' Detalhe visual complementar: ' + p.mascot + '.' : ''));
    }
    if (p.showCharacter === true) {
      L.push('PERSONAGEM EM CENA: ' + FICHA_PERSONAGEM + ' Mostre o Professor Alê em 2 ou 3 situações diferentes ao longo do pôster, interagindo com as caixas e com o assunto. Inclua 2 balões de fala de quadrinhos com estas falas, escritas exatamente assim: "' + balaoInfo(m) + '" e "' + balaoCapa(m) + '". Nenhum outro balão.');
    }
    if (p.interiorStyle === 'caderno') L.push('ESTILO CADERNO ILUSTRADO: fundo de página de caderno pautado com margem azul; ilustrações em traço preto simples de caneta, personagens de palito ou formas geométricas simples, com uma mancha de cor chapada (amarelo-limão ou verde-oliva) sob a cena; números e dados do problema escritos em azul; termos-chave com marca-texto amarelo; definições em caixa azul-clara com sombra de bloco e exemplos em caixa de borda amarela grossa. Cenas do cotidiano que representem exatamente a situação do problema. Arte original, sem copiar livros, personagens ou marcas existentes.');
    L.push('CAIXAS NUMERADAS, cada uma com cor própria, borda grossa, sombra sólida, número em círculo e rótulo em destaque (escreva o texto exatamente como abaixo):');
    (p.sections || []).forEach((s, i) => L.push((i + 1) + ') ' + String(s.label || '').toUpperCase() + (s.title ? ', ' + s.title : '') + ': "' + s.text + '"'));
    const ex = [];
    if (p.goldTip) ex.push('DICA DE OURO (ícone de lâmpada): "' + p.goldTip + '"');
    if (p.didYouKnow) ex.push('VOCÊ SABIA? (ícone de lâmpada ou interrogação): "' + p.didYouKnow + '"');
    if (p.attention) ex.push('ATENÇÃO AOS DETALHES! (ícone de alerta, caixa em vermelho): "' + p.attention + '"');
    if (ex.length) L.push('CAIXAS EXTRAS: ' + ex.join(' | '));
    if ((p.summary || []).length) L.push('FAIXA FINAL "EM RESUMO:" com ' + p.summary.length + ' ícones ilustrados e legendas curtas: ' + p.summary.map((s) => s.icon + ' "' + s.label + (s.text ? ', ' + s.text : '') + '"').join('; ') + '.');
    L.push('REGRAS: todo o texto em português do Brasil, escrito exatamente como fornecido, sem erros de ortografia e sem inventar textos extras; letras grandes, manuscritas/arredondadas e legíveis; fundo claro com textura sutil; muitos ícones e pequenas ilustrações relacionadas ao assunto; hierarquia visual clara; sem marca d\'água de terceiros e sem personagens de filmes ou desenhos conhecidos.');
    return L.join('\n');
  }

  /* Prompt editorial de alta qualidade para a ARTE da capa (sem texto — o site compõe título, subtítulo e autoria em HTML). */
  function buildCoverPrompt(m) {
    const p = m.poster || {};
    const tema = String(m.topic || m.title || p.title || 'o tema da aula').trim();
    const nivel = [m.discipline, m.level].filter(Boolean).join(', ');
    const th = (POSTER_THEMES[p.theme] || POSTER_THEMES.alegre);
    const objs = (m.objectives || []).slice(0, 2).join('; ');
    const epiVisual = {
      formal: 'composição geométrica editorial contemporânea com formas precisas, camadas translúcidas, proporções arquitetônicas e metáforas matemáticas visuais (sem escrever números nem fórmulas)',
      empirica: 'ilustração científica editorial moderna mostrando o fenômeno e o modelo em corte visual limpo, com instrumentos, escalas e elementos naturais estilizados',
      interpretativa: 'ilustração conceitual editorial de capa de livro (estilo revista literária/filosófica), metáfora visual forte com contraste de luz e sombra e simbolismo cultural',
      historica: 'ilustração editorial histórica em camadas temporais, objetos de época, mapas estilizados e arquitetura simbólica sem estereótipos',
      linguistica: 'composição editorial tipográfico-visual (sem palavras legíveis), metáforas de narrativa, voz, leitura e diálogo em camadas cromáticas limpas',
      pratica: 'ilustração editorial técnica e dinâmica mostrando ferramentas, movimento, engrenagens ou fluxo prático em perspectiva isométrica limpa',
      geral: 'ilustração editorial contemporânea de capa de livro didático, metáfora visual clara e memorável do conceito central'
    }[m.epistemicType || 'geral'] || 'ilustração editorial contemporânea de capa de livro didático';
    const wantChar = p.showCharacter === true || (p.profAleDiscipline && PROFESSOR_ALE_IDENTITY.disciplines[p.profAleDiscipline]);
    const charCtx = wantChar ? getProfessorAleContext(m.discipline, p.profAleDiscipline && p.profAleDiscipline !== 'none' ? p.profAleDiscipline : '') : null;
    const lines = [
      'Crie uma ILUSTRAÇÃO DE CAPA de nível editorial (livro didático contemporâneo / revista científica de referência) sobre "' + tema + '"' + (nivel ? ' (' + nivel + ')' : '') + '.',
      objs ? 'Conceitos-chave que a metáfora visual deve evocar: ' + objs + '.' : '',
      'Direção de arte: ' + epiVisual + '. Estilo ilustração editorial moderna (acabamento vetorial-guache sutil, formas nítidas, profundidade por planos, iluminação suave e direcional, composição assimétrica equilibrada com área de respiro). Nada de clip-art infantil genérico, nada de fotografia e nada de 3D plástico.',
      'Formato: retrato, proporção 3:4, 1200 × 1600 px, enquadramento limpo e legível de longe (o título e a autoria ficam fora da arte, compostos em HTML pelo site).',
      'Paleta editorial obrigatória: azul-marinho profundo (#0D2B5B) como âncora, amarelo-ouro (#F7B500) como ponto focal, papel creme (#F8F3E6) como fundo de respiro' + (th && th.nome ? ', harmonizado com o tema "' + th.nome + '"' : '') + '. Alto contraste para tela e impressão A4.',
      wantChar
        ? 'PERSONAGEM EM CENA: ' + FICHA_PERSONAGEM + ' Crie o Professor Alê numa pose e situação nova que expresse o conceito central (' + charCtx.label + ': ' + charCtx.visual + '), integrado à cena. Deixe o canto superior direito livre (cerca de 40% da largura e 25% da altura), sem desenho e sem texto, porque o site coloca ali o balão de fala. PROIBIDO na imagem: qualquer texto, letra, número, fórmula, legenda ou balão desenhado; logotipos de terceiros; fotos de pessoas reais; molduras ou bordas desenhadas.'
        : 'PROIBIDO na imagem: qualquer texto, letra, número, fórmula ou legenda; logotipos e marcas; rostos, pessoas, personagens, mascotes e fotos de pessoas reais; molduras ou bordas desenhadas.',
      p.interiorStyle === 'caderno' ? 'Estilo de traço: ilustração de caderno, linhas pretas de caneta de espessura uniforme, formas simples, mancha de cor chapada sob a cena e detalhes em azul e amarelo; sem texto na imagem.' : '',
      'Entregue somente a imagem final, em PNG ou JPEG de alta resolução.'
    ];
    return lines.filter(Boolean).join('\n');
  }

  /* ---------- Pedido para colar no Gem/Claude/ChatGPT (modo sem custo — alinhado à APB v2.0.0) ---------- */
  const ESTILOS = {
    ludico: ['Lúdico', 'Abra cada bloco com uma situação concreta do cotidiano do estudante. Use pelo menos 2 exemplos concretos por conceito (dinheiro, esporte, jogos, cozinha, redes sociais, trânsito), analogias e perguntas curiosas. Tom caloroso e próximo, frases curtas, caixas de destaque descontraídas. Mantenha o rigor da disciplina: lúdico não significa impreciso.'],
    equilibrado: ['Equilibrado', 'Combine linguagem clara e acolhedora com definições corretas. Um exemplo concreto do cotidiano para cada conceito e, depois, a formalização.'],
    academico: ['Acadêmico e profissional', 'Linguagem técnica e precisa, definições formais, notação correta e argumentação encadeada. Sem gírias, sem exclamações e sem enfeites. Exemplos objetivos, caixas de destaque sóbrias. Tom de material de curso.'],
  };
  const DUA_TEXTO = 'Inclusão (DUA) nos exercícios: em cada lista, ofereça mais de uma forma de representar e de responder (texto, esquema, tabela, resposta oral ou desenho); enunciados curtos com uma ação por frase; dicas graduadas opcionais; um item de apoio mais simples e um desafio opcional; descreva em texto o que as figuras mostram.';
  function buildRequestText(r) {
    r = r || {};
    const t = r.type && r.type !== 'auto' ? r.type : detectType(r.discipline);
    const prof = CONTENT_PROFILES[r.contentProfile] ? r.contentProfile : 'completo';
    const reg = REGISTROS[r.registro] ? r.registro : 'escolar';
    const dest = DESTINATARIOS[r.destinatario] ? r.destinatario : 'estudante';
    const estilo = ESTILOS[r.estilo] ? r.estilo : 'equilibrado';
    const auth = String(r.author || DEFAULT_AUTHOR).trim();
    const cal = calibrateStage(r.level, r.stageOverride);
    const selSecs = Array.isArray(r.sections) && r.sections.length
      ? SECTION_CATALOG.filter((x) => r.sections.includes(x[0]))
      : SECTION_CATALOG.filter((x) => (PROFILE_SECTIONS[prof] || PROFILE_SECTIONS.completo).includes(x[0]));
    const exclSecs = SECTION_CATALOG.filter((x) => !selSecs.some((s) => s[0] === x[0]));
    const noEx = !selSecs.some((x) => x[0] === 'exercicios') && !selSecs.some((x) => x[0] === 'gabarito');
    return [
      'Use o MathLab Aulas Visuais + Arquitetura Pedagógica Brasileira (v2.0.0) para criar um material didático substantivo e rigoroso.',
      'Autor: ' + auth,
      'Fundamento pedagógico: Psicologia Histórico-Cultural (Vigotski, Luria, Leontiev, ZDP, mediação semiótica e articulação entre conceitos cotidianos e científicos; nunca atribua scaffolding a Vigotski) articulada aos três planos da APB sem fusão indevida de teorias.',
      'Princípio epistemológico: a mediação pedagógica NÃO substitui a epistemologia, os métodos nem os critérios de rigor próprios da disciplina.',
      'Disciplina: ' + (r.discipline || '[informe]'),
      'Epistemologia / Tipo de conhecimento: ' + EPISTEMIC[t].label + (r.type && r.type !== 'auto' ? ' (definido manualmente)' : ' (detectado pela disciplina)'),
      'Etapa de ensino: ' + (r.level || '[informe]'),
      'Calibração pedagógica (' + cal.label + '):',
      '  - Profundidade conceitual: ' + cal.profundidade,
      '  - Linguagem: ' + cal.linguagem,
      '  - Exemplos: ' + cal.exemplos,
      '  - Complexidade das atividades: ' + cal.atividades,
      'Público e registro: ' + DESTINATARIOS[dest] + ' · Registro ' + REGISTROS[reg],
      'Tema: ' + (r.topic || '[informe]'),
      'Duração: ' + (r.duration || '1 aula de 50 minutos'),
      'Estilo da apostila (' + ESTILOS[estilo][0] + '): ' + ESTILOS[estilo][1],
      r.inclusivo === false ? '' : DUA_TEXTO,
      r.personagem === 'sim'
        ? 'Personagem: o material terá o avatar do Prof. Alê (o próprio autor). Escreva 1 ou 2 falas curtas dele, em primeira pessoa, nas caixas de destaque. Não descreva nem desenhe personagens e deixe "mascot" vazio: o site coloca o avatar.'
        : 'Personagem: não use personagem nem fala de personagem. Deixe "mascot" vazio.',
      'Perfil de conteúdo desejado (' + prof + '): ' + CONTENT_PROFILES[prof],
      'Seções selecionadas (incluir): ' + selSecs.map((x) => x[1]).join(', ') + '.',
      exclSecs.length ? 'Seções NÃO selecionadas (não incluir): ' + exclSecs.map((x) => x[1]).join(', ') + '.' : '',
      noEx ? 'ATENÇÃO: O professor desmarcou exercícios e gabarito, NÃO inclua lista de exercícios nem gabarito.' : '',
      linhasMathLab(r, cal),
      'Padrão obrigatório de qualidade do conteúdo:',
      '  1. Zero frases genéricas de enchimento; cada bloco deve ensinar o objeto em sua estrutura conceitual, com subtítulos, listas, tabelas e exemplos contrastantes.',
      '  2. Mediação observável: inclua perguntas concretas que o professor pode fazer e analise erros típicos como indícios do pensamento do estudante.',
      '  3. Exemplos resolvidos passo a passo (justificando cada passagem, não só dando a resposta final) e gabarito comentado conferido quando houver exercícios.',
      '  4. Recursos visuais que realmente ensinam: inclua ao menos 1 figura SVG limpa com <title> e <desc> (reta numérica, esquema, diagrama, linha do tempo ou mapa conceitual) quando ajudar a compreender o conceito.',
      '  5. Extensão do miolo: SEM limite máximo de páginas, desenvolva com a profundidade real que o tema e a duração exigem.',
      r.objectives ? 'Objetivos desejados: ' + r.objectives : '',
      'Entregue o material (com 3 a 6 caixas de destaque "callout" nos blocos) e o pôster resumo (author "' + auth + '") no formato ' + SCHEMA + '.',
      'Responda SOMENTE com um bloco de código JSON válido, sem texto antes nem depois.',
      'Não invente referências; se não pesquisou, deixe "references" vazio e declare a limitação em "limitations".',
    ].filter(Boolean).join('\n');
  }

  /* ---------- prática no MathLab: indicação de módulos reais para fixação ---------- */
  function anoDoNivel(level) {
    const t = strip(level);
    let m = t.match(/\b([6-9])\s*[ºo°]?\s*ano\b/);
    if (m) return Number(m[1]);
    m = t.match(/\b([123])\s*[ªa°º]?\s*(serie|ano)\b/);
    return m ? 9 + Number(m[1]) : 0;
  }
  function linhasMathLab(r, cal) {
    if (!CATALOGO || r.fixacaoMathLab === false) return '';
    if (!/matem/.test(strip(r.discipline)) || !['ef_finais', 'em'].includes(cal.id)) return '';
    const ano = anoDoNivel(r.level);
    const mods = CATALOGO.porEtapa(cal.id).filter((m) => !ano || m.ano === ano);
    if (!mods.length) return '';
    return 'Prática no MathLab: no fim da unidade, inclua um bloco do tipo "atividade" com o título "Para fixar no MathLab", citando de 1 a 3 módulos da lista abaixo. Para cada um, escreva o nome, o link EXATO ' + CATALOGO.BASE + '#id e a meta de acertos antes de seguir adiante. Use SOMENTE ids desta lista, não invente módulos nem links:\n' +
      mods.map((m) => '  ' + m.id + ': ' + m.nome + ' (' + CATALOGO.serieRotulo(m.ano) + ')').join('\n');
  }

  /* ---------- normalização, validação, importação ---------- */
  const CALLOUTS = { dica: ['💡 DICA DE OURO', 'gold'], sabia: ['🔎 VOCÊ SABIA?', 'know'], equivalente: ['EQUIVALENTE TEXTUAL', 'know'], atencao: ['⚠️ ATENÇÃO AOS DETALHES!', 'warn'], prova: ['🎯 COBRANÇA EM PROVAS', 'prova'] };

  /* ---------- estado de revisão: só o professor valida, aqui no site ---------- */
  function hashConteudo(m) {
    const p = m.poster || {};
    const base = JSON.stringify({
      t: m.title, o: m.objectives, q: m.prerequisites, l: m.limitations, r: m.references,
      /* Bloco sem gancho mantém a tupla antiga, para a validação salva de
         material legado continuar valendo sem revalidação forçada. */
      b: (m.blocks || []).map((b) => b.gancho
        ? [b.type, b.title, b.content, b.svg, b.callout, b.gancho, identidadeImagemGancho(b)]
        : [b.type, b.title, b.content, b.svg, b.callout]),
      p: [p.title, p.subtitle, p.mascot, p.sections, p.goldTip, p.didYouKnow, p.attention, p.summary],
      c: m.claims && m.claims.length ? m.claims : undefined,
      k: m.calculations && m.calculations.length ? m.calculations : undefined,
    });
    let h = 0x811c9dc5;
    for (let i = 0; i < base.length; i++) { h ^= base.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
  function fmtData(iso) { const t = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return t ? t[3] + '/' + t[2] + '/' + t[1] : String(iso || ''); }
  function estadoRevisao(m) {
    const r = (m && m.revisao) || {};
    const completa = r.aprovado === true && String(r.revisadoPor || '').trim() && String(r.data || '').trim();
    if (!completa) return { validado: false, desatualizada: false, texto: 'Rascunho · aguarda revisão do professor', nota: 'Aguarda a revisão do docente.' };
    if (!r.hash || r.hash !== hashConteudo(m)) return { validado: false, desatualizada: true, texto: 'Validação desatualizada · material alterado depois da revisão', nota: 'A validação anterior ficou desatualizada: o material foi alterado depois da revisão.' };
    const quem = String(r.revisadoPor).trim(), quando = fmtData(r.data);
    return { validado: true, desatualizada: false, texto: 'Validado pelo professor · ' + quem + ' · ' + quando, nota: 'Validado por ' + quem + ' em ' + quando + '.' };
  }
  const REVISAO_VAZIA = () => ({ aprovado: false, revisadoPor: '', data: '', hash: '' });

  /* Referência da Biblioteca MRD (meta.mrdReferences) → references[] do material.
     Só metadados bibliográficos autorizados: obra, seção e páginas. Nenhum
     identificador interno (workId, Drive) entra na referência legível, e o
     nível de acesso é honesto: 'metadados', nunca leitura integral. Aceita o
     formato do Estúdio Motion ({title,bibliographicReference,pages:{start,end},
     declaredSkills}) e o formato resumido ({reference,pages:[início,fim],skills}). */
  function mrdReferenceToMaterial(r) {
    if (!r || typeof r !== 'object') return null;
    const biblio = String(r.bibliographicReference || r.reference || '').trim();
    const title = String(r.title || '').trim() || biblio;
    if (!title) return null;
    const pages = Array.isArray(r.pages) ? { start: r.pages[0], end: r.pages[1] } : (r.pages && typeof r.pages === 'object' ? r.pages : {});
    const pageTxt = Number.isFinite(pages.start)
      ? 'p. ' + pages.start + (Number.isFinite(pages.end) && pages.end !== pages.start ? '–' + pages.end : '')
      : '';
    const skills = (Array.isArray(r.declaredSkills) ? r.declaredSkills : Array.isArray(r.skills) ? r.skills : [])
      .map(String).filter(Boolean);
    const venue = [
      biblio && biblio !== title ? biblio : String(r.publisher || '').trim(),
      r.sectionTitle ? 'Seção: ' + String(r.sectionTitle).trim() : '',
      pageTxt,
      skills.length ? 'Habilidades declaradas pela obra: ' + skills.join(', ') : '',
      'Biblioteca MRD (somente metadados; não é validação curricular automática)',
    ].filter(Boolean).join(' · ');
    return {
      authors: String(r.authors || '').trim(),
      title,
      year: r.year != null && String(r.year).trim() ? String(r.year).trim() : '',
      venue, doi: '', url: '', accessLevel: 'metadados', verified: false,
    };
  }

  /* Vínculo com módulo MathLab: whitelist explícita (bloco e questão).
     A evidência da sugestão só sobrevive com status 'aprovado', sugestão
     ainda não aprovada pelo professor não é gravada no material, não gera
     link/QR para o aluno e não atravessa importação/exportação. */
  function normalizeMathlab(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
    const out = {
      moduloId: String(v.moduloId || ''),
      grupoIds: Array.isArray(v.grupoIds) ? [...new Set(v.grupoIds.map(String).filter(Boolean))] : [],
      evidenciaEsperada: String(v.evidenciaEsperada || ''),
    };
    const s = v.sugestao;
    if (s && typeof s === 'object' && !Array.isArray(s) && s.status === 'aprovado'
      && ['bncc', 'texto', 'bncc+texto', 'manual', 'objetivo-sugerido'].includes(s.criterio)) {
      out.sugestao = {
        status: 'aprovado',
        criterio: s.criterio,
        bnccComuns: [...new Set((Array.isArray(s.bnccComuns) ? s.bnccComuns : []).map((c) => String(c).trim().toUpperCase())
          .filter((c) => /^(EF\d{2}[A-Z]{2}\d{2}[A-Z]?|EM13[A-Z]{3}\d{3})$/.test(c)))],
        termosComuns: (Array.isArray(s.termosComuns) ? s.termosComuns : []).map((t) => String(t).trim()).filter(Boolean).slice(0, 12),
        explicacao: String(s.explicacao || '').trim().slice(0, 600),
        aprovadoPor: String(s.aprovadoPor || '').trim().slice(0, 120),
        aprovadoEm: /^\d{4}-\d{2}-\d{2}$/.test(String(s.aprovadoEm || '')) ? String(s.aprovadoEm) : '',
      };
    }
    return out;
  }

  /* Bloco ecossistema (contrato 2.4): whitelist explícita. Mediação pedagógica
     (erroComum, perguntaDisparadora, suporteDUA) mora no Aulas Visuais; o
     catálogo IsoLab exporta só o que é da cena. Campo não previsto é
     descartado, vínculo cena-objetivo só sobrevive com status aprovado e
     chave composta ano|bimestre|objetivoId coerente. Lixo não atravessa. */
  function normalizeEcossistema(e) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
    const txt = (v) => (typeof v === 'string' ? v.trim() : '');
    const out = {};
    const iso = e.isolab && typeof e.isolab === 'object' && !Array.isArray(e.isolab) ? e.isolab : null;
    if (iso) {
      const cenaId = txt(iso.cenaId || iso.cena);
      const limpo = {};
      if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cenaId)) limpo.cenaId = cenaId;
      if (Number.isInteger(iso.passo) && iso.passo >= 1) limpo.passo = iso.passo;
      const versao = txt(iso.catalogoVersao || iso.versao);
      if (versao) limpo.catalogoVersao = versao;
      ['conceitoChave', 'erroComum', 'perguntaDisparadora', 'suporteDUA'].forEach((k) => { const v = txt(iso[k]); if (v) limpo[k] = v; });
      if (iso.statusMediacao === 'rascunho' || iso.statusMediacao === 'aprovado') limpo.statusMediacao = iso.statusMediacao;
      const vinculos = (Array.isArray(iso.vinculos) ? iso.vinculos : []).filter((v) => {
        if (!v || typeof v !== 'object' || v.status !== 'aprovado') return false;
        const m = /^(\d+)\|(\d+)\|(OBJ-\d+)$/.exec(String(v.curriculumKey || ''));
        return !!m && v.objetivoId === m[3] && Number(m[2]) >= 1 && Number(m[2]) <= 4;
      }).map((v) => {
        const m = /^(\d+)\|(\d+)\|(OBJ-\d+)$/.exec(v.curriculumKey);
        return {
          curriculumKey: v.curriculumKey, ano: Number(m[1]), bimestre: Number(m[2]), objetivoId: v.objetivoId,
          bnccCodigos: [...new Set((Array.isArray(v.bnccCodigos) ? v.bnccCodigos : []).map(String).filter((c) => /^[A-Z]{2}\d{2}[A-Z]{2,3}\d{2,3}$/.test(c)))],
          status: 'aprovado',
        };
      });
      if (vinculos.length) limpo.vinculos = vinculos;
      if (Object.keys(limpo).length) out.isolab = limpo;
    }
    if (e.motionLab && typeof e.motionLab === 'object' && !Array.isArray(e.motionLab)) {
      out.motionLab = { habilitado: e.motionLab.habilitado === true };
    }
    return Object.keys(out).length ? out : null;
  }

  /* ---------- Gancho de aula (Fase 1): problematização estruturada ----------
     O gancho mora no bloco problematizacao que já existe, sem novo tipo de
     bloco. Whitelist explícita: campo não previsto é descartado na
     normalização, e a importação avisa. Revelação, erro alvo e condução são
     do professor: nunca entram na apostila do aluno nem nos dois primeiros
     slides. Exemplos nascem rascunho; aprovado só pela mão do professor. */
  const GANCHO_TIPOS = {
    'duelo-decisao': 'Duelo de decisão',
    previsao: 'Previsão antes da conta',
    'erro-comum': 'Erro que todo mundo comete',
    'dado-surpreendente': 'Dado surpreendente',
    'imagem-para-ler': 'Imagem para ler',
    'caca-ao-padrao': 'Caça ao padrão',
    'desafio-relampago': 'Desafio relâmpago',
    'mini-historia': 'Mini-história',
  };
  const GANCHO_PUBLICOS = {
    'anos-finais': 'Anos finais do fundamental',
    'ensino-medio': 'Ensino médio',
    eja: 'EJA',
    geral: 'Geral',
  };
  const GANCHO_VISUAIS = {
    nenhum: 'Sem visual gerado',
    'grafico-retas': 'Gráfico de retas (gerado dos dados)',
    'barra-100': 'Barra de 100 blocos (gerada dos dados)',
    quadriculado: 'Desenho quadriculado (gerado dos dados)',
    svg: 'SVG do bloco',
    imagem: 'Imagem anexada ao bloco',
  };
  const GANCHO_STATUS = { rascunho: 'Rascunho', sugerido: 'Sugerido', aprovado: 'Aprovado pelo professor' };
  const GANCHO_VISUAIS_GERADOS = ['grafico-retas', 'barra-100', 'quadriculado'];

  /* Valores iniciais sensatos para o professor criar um gancho e já ver o
     desenho na prévia. São editáveis no Editor e não fingem dado real. */
  function ganchoParametrosPadrao(kind) {
    if (kind === 'grafico-retas') return {
      rotuloX: 'quantidade', rotuloY: 'custo (R$)', xMax: 20,
      linhas: [{ rotulo: 'Opção A', fixo: 40, taxa: 6 }, { rotulo: 'Opção B', fixo: 0, taxa: 10 }],
    };
    if (kind === 'barra-100') return {
      etapas: [{ rotulo: 'Começo', valor: 100 }, { rotulo: 'Depois da 1ª etapa', valor: 50 }, { rotulo: 'Depois da 2ª etapa', valor: 25 }],
    };
    if (kind === 'quadriculado') return {
      retangulos: [{ rotulo: 'Figura comprida', largura: 9, altura: 3 }, { rotulo: 'Figura quadrada', largura: 6, altura: 6 }],
    };
    return {};
  }

  /* O visual escolhido para o gancho é o ativo da revelação: desenho gerado,
     SVG do bloco ou imagem anexada só aparecem no terceiro momento e nas
     saídas do professor. Nunca na apostila, livro ou Markdown do aluno. */
  function ganchoAtivoRevelacao(b, ativo) {
    const g = b && normalizeGancho(b.gancho);
    if (!g) return false;
    if (ativo === 'svg') return g.visual.kind === 'svg';
    if (ativo === 'imagem') return g.visual.kind === 'imagem';
    return GANCHO_VISUAIS_GERADOS.includes(g.visual.kind) || g.visual.kind === 'svg' || g.visual.kind === 'imagem';
  }

  /* Identidade estável da imagem de revelação ativa: trocar só a imagem
     muda o hash de revisão e aparece no diff, exigindo revalidação. */
  function identidadeImagemGancho(b) {
    if (!ganchoAtivoRevelacao(b, 'imagem')) return null;
    const img = normalizeBridgeImage(b.image);
    if (!img) return null;
    let h = 0x811c9dc5;
    for (let i = 0; i < img.data.length; i++) { h ^= img.data.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return [img.mime, img.data.length, h.toString(16).padStart(8, '0'), img.alt || '', img.caption || '', img.credit || '', img.width || 0, img.height || 0];
  }

  function normalizeGancho(g) {
    if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
    const txt = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 2000);
    const num = (v, min, max) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
    };
    const vis = g.visual && typeof g.visual === 'object' && !Array.isArray(g.visual) ? g.visual : {};
    const par = vis.parametros && typeof vis.parametros === 'object' && !Array.isArray(vis.parametros) ? vis.parametros : {};
    const parametros = {};
    if (txt(par.rotuloX, 60)) parametros.rotuloX = txt(par.rotuloX, 60);
    if (txt(par.rotuloY, 60)) parametros.rotuloY = txt(par.rotuloY, 60);
    const xMax = num(par.xMax, 1, 10000); if (xMax != null) parametros.xMax = xMax;
    const linhas = (Array.isArray(par.linhas) ? par.linhas : []).slice(0, 4).map((l) => {
      if (!l || typeof l !== 'object') return null;
      const fixo = num(l.fixo, -1000000, 1000000), taxa = num(l.taxa, -1000000, 1000000);
      if (fixo == null || taxa == null) return null;
      return { rotulo: txt(l.rotulo, 60) || 'Plano', fixo, taxa };
    }).filter(Boolean);
    if (linhas.length) parametros.linhas = linhas;
    const etapas = (Array.isArray(par.etapas) ? par.etapas : []).slice(0, 6).map((e) => {
      if (!e || typeof e !== 'object') return null;
      const valor = num(e.valor, 0, 100);
      if (valor == null) return null;
      return { rotulo: txt(e.rotulo, 80) || 'Etapa', valor };
    }).filter(Boolean);
    if (etapas.length) parametros.etapas = etapas;
    const retangulos = (Array.isArray(par.retangulos) ? par.retangulos : []).slice(0, 4).map((r) => {
      if (!r || typeof r !== 'object') return null;
      const largura = num(r.largura, 1, 60), altura = num(r.altura, 1, 60);
      if (largura == null || altura == null) return null;
      return { rotulo: txt(r.rotulo, 60) || 'Figura', largura, altura };
    }).filter(Boolean);
    if (retangulos.length) parametros.retangulos = retangulos;
    const kindVisual = GANCHO_VISUAIS[vis.kind] ? vis.kind : 'nenhum';
    if (GANCHO_VISUAIS_GERADOS.includes(kindVisual)) {
      const padrao = ganchoParametrosPadrao(kindVisual);
      Object.keys(padrao).forEach((k) => { if (parametros[k] == null) parametros[k] = padrao[k]; });
    }
    const gam = g.gamificacao && typeof g.gamificacao === 'object' && !Array.isArray(g.gamificacao) ? g.gamificacao : {};
    const tempo = num(g.tempoMinutos, 1, 60);
    const out = {
      versao: 1,
      tipo: GANCHO_TIPOS[g.tipo] ? g.tipo : 'previsao',
      publico: GANCHO_PUBLICOS[g.publico] ? g.publico : 'geral',
      pergunta: txt(g.pergunta, 600),
      cena: txt(g.cena, 1500),
      dados: txt(g.dados, 1500),
      opcoes: (Array.isArray(g.opcoes) ? g.opcoes : String(g.opcoes || '').split(/\n+/))
        .map((x) => txt(x, 240)).filter(Boolean).slice(0, 6),
      visual: {
        kind: kindVisual,
        descricao: txt(vis.descricao, 600),
        textoAlternativo: txt(vis.textoAlternativo, 600),
        parametros,
      },
      fonteDados: txt(g.fonteDados, 400),
      dadosFicticios: g.dadosFicticios === true,
      revelacao: txt(g.revelacao, 2000),
      ponteConceito: txt(g.ponteConceito, 1000),
      erroAlvo: txt(g.erroAlvo, 1000),
      conducao: txt(g.conducao, 1500),
      tempoMinutos: tempo == null ? 5 : Math.round(tempo),
      gamificacao: {
        ativa: gam.ativa === true,
        modo: txt(gam.modo, 240),
        regras: txt(gam.regras, 800),
        criterio: txt(gam.criterio, 400),
      },
      suporteDUA: txt(g.suporteDUA, 1200),
      status: GANCHO_STATUS[g.status] ? g.status : 'rascunho',
    };
    if (!out.pergunta && !out.cena && !out.dados) return null;
    return out;
  }

  function ganchoVazio() {
    return normalizeGancho({
      tipo: 'duelo-decisao', publico: 'anos-finais',
      pergunta: 'Qual opção compensa mais? Para quem?',
      cena: 'Descreva a situação em duas ou três frases, com uma decisão real para a turma.',
      dados: 'Escreva aqui os números concretos, com unidades.',
      opcoes: ['Opção A', 'Opção B', 'Depende'],
      visual: { kind: 'nenhum', descricao: '', textoAlternativo: '', parametros: {} },
      fonteDados: '', dadosFicticios: true,
      revelacao: 'O que aparece só depois da aposta da turma.',
      ponteConceito: 'A frase que liga a descoberta ao nome do conceito.',
      erroAlvo: '', conducao: 'Peça a aposta, ouça duas justificativas e só então revele.',
      tempoMinutos: 5,
      gamificacao: { ativa: false, modo: 'Aposta em dupla', regras: 'Cada dupla aposta e justifica em uma frase.', criterio: 'Ponto para a justificativa, não só para o acerto.' },
      suporteDUA: '', status: 'rascunho',
    });
  }

  const fmtNum = (n) => {
    const v = Math.round(Number(n) * 100) / 100;
    return String(v).replace('.', ',');
  };

  /* Visual gerado localmente, em SVG, a partir dos parâmetros do gancho.
     Determinístico e offline: mesmos dados, mesmo desenho. */
  function ganchoVisualSvg(gancho) {
    const g = normalizeGancho(gancho);
    if (!g) return '';
    const v = g.visual, p = v.parametros || {};
    const alt = v.textoAlternativo || v.descricao || 'Visual do gancho de aula';
    const abre = (w, h, titulo) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(alt) + '"><title>' + esc(titulo) + '</title><desc>' + esc(alt) + '</desc><rect x="0" y="0" width="' + w + '" height="' + h + '" fill="#ffffff"/>';
    if (v.kind === 'grafico-retas' && Array.isArray(p.linhas) && p.linhas.length) {
      const W = 720, H = 440, x0 = 80, y0 = 380, x1 = 680, y1 = 50;
      const xMax = p.xMax || 10;
      /* Faixa plotada inclui o zero e o mínimo, que pode ser negativo:
         fixo ou taxa negativos são permitidos no Editor e não podem
         cair fora do desenho. */
      const valoresY = p.linhas.flatMap((l) => [l.fixo, l.fixo + l.taxa * xMax]);
      const yMinRaw = Math.min(0, ...valoresY);
      const yMaxRaw = Math.max(10, ...valoresY);
      const folga = (yMaxRaw - yMinRaw) * 0.08 || 1;
      const yBot = yMinRaw - folga, yTop = yMaxRaw + folga;
      const X = (x) => x0 + (x / xMax) * (x1 - x0);
      const Y = (y) => y0 - ((y - yBot) / (yTop - yBot)) * (y0 - y1);
      const cores = ['#0D2B5B', '#C62828', '#2E7D32', '#6A1B9A'];
      let s = abre(W, H, 'Gráfico das duas opções');
      for (let i = 0; i <= 4; i++) {
        const val = yBot + (yTop - yBot) * i / 4, gy = Y(val);
        s += '<line x1="' + x0 + '" y1="' + gy.toFixed(1) + '" x2="' + x1 + '" y2="' + gy.toFixed(1) + '" stroke="#dbe4f0" stroke-width="1"/><text x="' + (x0 - 8) + '" y="' + (gy + 5).toFixed(1) + '" font-size="16" text-anchor="end" fill="#334155">' + fmtNum(val) + '</text>';
      }
      s += '<line x1="' + x0 + '" y1="' + y1 + '" x2="' + x0 + '" y2="' + y0 + '" stroke="#0D2B5B" stroke-width="3"/><line x1="' + x0 + '" y1="' + Y(0).toFixed(1) + '" x2="' + x1 + '" y2="' + Y(0).toFixed(1) + '" stroke="#0D2B5B" stroke-width="3"/>';
      s += '<text x="' + x1 + '" y="' + (y0 + 34) + '" font-size="17" text-anchor="end" fill="#0D2B5B">' + esc(p.rotuloX || 'x') + '</text>';
      s += '<text x="6" y="' + (y1 - 14) + '" font-size="17" text-anchor="start" fill="#0D2B5B">' + esc(p.rotuloY || 'y') + '</text>';
      p.linhas.forEach((l, i) => {
        const c = cores[i % cores.length];
        s += '<line x1="' + X(0).toFixed(1) + '" y1="' + Y(l.fixo).toFixed(1) + '" x2="' + X(xMax).toFixed(1) + '" y2="' + Y(l.fixo + l.taxa * xMax).toFixed(1) + '" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/>';
        s += '<circle cx="' + X(0).toFixed(1) + '" cy="' + Y(l.fixo).toFixed(1) + '" r="7" fill="' + c + '"/>';
        const ly = Math.max(28, Math.min(H - 16, Y(l.fixo + l.taxa * xMax) - 12));
        s += '<text x="' + (X(xMax) - 6) + '" y="' + ly.toFixed(1) + '" font-size="19" font-weight="bold" text-anchor="end" fill="' + c + '">' + esc(l.rotulo) + '</text>';
      });
      if (p.linhas.length === 2) {
        const [a, b] = p.linhas;
        if (a.taxa !== b.taxa) {
          const xe = (b.fixo - a.fixo) / (a.taxa - b.taxa);
          if (xe > 0 && xe < xMax) {
            const ye = a.fixo + a.taxa * xe;
            s += '<circle cx="' + X(xe).toFixed(1) + '" cy="' + Y(ye).toFixed(1) + '" r="9" fill="#F7B500" stroke="#0D2B5B" stroke-width="3"/>';
            s += '<text x="' + X(xe).toFixed(1) + '" y="' + Math.max(24, Y(ye) - 18).toFixed(1) + '" font-size="18" font-weight="bold" text-anchor="middle" fill="#0D2B5B">empate: ' + fmtNum(xe) + '</text>';
            s += '<line x1="' + X(xe).toFixed(1) + '" y1="' + Y(ye).toFixed(1) + '" x2="' + X(xe).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="#0D2B5B" stroke-width="2" stroke-dasharray="6 6"/>';
          }
        }
      }
      return s + '</svg>';
    }
    if (v.kind === 'barra-100' && Array.isArray(p.etapas) && p.etapas.length) {
      const W = 720, rowH = 92, H = 40 + p.etapas.length * rowH;
      const cores = ['#0D2B5B', '#1E88E5', '#F57C00', '#2E7D32', '#6A1B9A', '#C62828'];
      let s = abre(W, H, 'Barra de 100 blocos por etapa');
      p.etapas.forEach((e, i) => {
        const y = 30 + i * rowH, c = cores[i % cores.length];
        const cheios = Math.round(e.valor);
        s += '<text x="20" y="' + (y + 18) + '" font-size="18" font-weight="bold" fill="#0D2B5B">' + esc(e.rotulo) + ': ' + fmtNum(e.valor) + ' de 100</text>';
        for (let k = 0; k < 100; k++) {
          const cx = 20 + (k % 50) * 13.4, cy = y + 28 + Math.floor(k / 50) * 16;
          s += '<rect x="' + cx.toFixed(1) + '" y="' + cy + '" width="11" height="13" rx="2" fill="' + (k < cheios ? c : '#e2e8f0') + '"/>';
        }
      });
      return s + '</svg>';
    }
    if (v.kind === 'quadriculado' && Array.isArray(p.retangulos) && p.retangulos.length) {
      const escala = 34;
      const larguras = p.retangulos.map((r) => r.largura * escala);
      const W = Math.max(480, larguras.reduce((a, b) => a + b, 0) + 60 * p.retangulos.length);
      const H = Math.max(...p.retangulos.map((r) => r.altura)) * escala + 120;
      const cores = ['#dff3ff', '#fff3b8', '#e6f4ea', '#f3e8ff'];
      const bordas = ['#0D2B5B', '#9A4600', '#2E7D32', '#6A1B9A'];
      let s = abre(W, H, 'Quintais desenhados na malha quadriculada');
      let ox = 30;
      p.retangulos.forEach((r, i) => {
        const w = r.largura * escala, h = r.altura * escala, oy = 50;
        s += '<rect x="' + ox + '" y="' + oy + '" width="' + w + '" height="' + h + '" fill="' + cores[i % cores.length] + '" stroke="' + bordas[i % bordas.length] + '" stroke-width="4"/>';
        for (let k = 1; k < r.largura; k++) s += '<line x1="' + (ox + k * escala) + '" y1="' + oy + '" x2="' + (ox + k * escala) + '" y2="' + (oy + h) + '" stroke="#94a3b8" stroke-width="1"/>';
        for (let k = 1; k < r.altura; k++) s += '<line x1="' + ox + '" y1="' + (oy + k * escala) + '" x2="' + (ox + w) + '" y2="' + (oy + k * escala) + '" stroke="#94a3b8" stroke-width="1"/>';
        s += '<text x="' + (ox + w / 2) + '" y="34" font-size="19" font-weight="bold" text-anchor="middle" fill="#0D2B5B">' + esc(r.rotulo) + '</text>';
        s += '<text x="' + (ox + w / 2) + '" y="' + (oy + h + 32) + '" font-size="17" text-anchor="middle" fill="#334155">' + fmtNum(r.largura) + ' m por ' + fmtNum(r.altura) + ' m</text>';
        ox += w + 60;
      });
      return s + '</svg>';
    }
    return '';
  }

  /* Caixa do gancho para apostila, livro e HTML. No perfil estudante só
     entram pergunta, cena, dados, opções, aposta e fonte. Revelação, erro
     alvo, condução e ponte ficam no perfil docente. */
  function ganchoHtml(b, perfil) {
    const g = b && normalizeGancho(b.gancho);
    if (!g) return '';
    const docente = perfil !== 'estudante';
    const fonte = g.dadosFicticios
      ? '<p class="mlgancho-fonte">Dados fictícios, criados para esta aula.</p>'
      : (g.fonteDados ? '<p class="mlgancho-fonte">Fonte dos dados: ' + inline(g.fonteDados) + '</p>' : '');
    const opcoes = g.opcoes.length
      ? '<p><strong>Faça sua aposta:</strong></p><ul>' + g.opcoes.map((o) => '<li>☐ ' + inline(o) + '</li>').join('') + '</ul>'
      : '';
    const jogo = g.gamificacao.ativa
      ? '<p><strong>' + esc(g.gamificacao.modo || 'Desafio') + '.</strong> ' + inline(g.gamificacao.regras) + (g.gamificacao.criterio ? ' ' + inline(g.gamificacao.criterio) : '') + '</p>'
      : '';
    let h = '<div class="mlgancho" data-gancho-tipo="' + esc(g.tipo) + '" data-gancho-status="' + esc(g.status) + '">'
      + '<p class="mlgancho-tag">🎣 Gancho de aula · ' + esc(GANCHO_TIPOS[g.tipo]) + (docente ? ' · ' + esc(GANCHO_STATUS[g.status]) + ' · cerca de ' + g.tempoMinutos + ' min' : '') + '</p>'
      + (g.cena ? renderMarkdown(g.cena) : '')
      + (g.pergunta ? '<p class="mlgancho-pergunta"><strong>' + inline(g.pergunta) + '</strong></p>' : '')
      + (g.dados ? renderMarkdown(g.dados) : '')
      + opcoes + jogo + fonte;
    if (!docente) {
      h += '<p><strong>Minha aposta:</strong></p><div class="mlsynth-line"></div>'
        + '<p><strong>Por que eu acho isso:</strong></p><div class="mlsynth-line"></div><div class="mlsynth-line"></div>'
        + '<p><strong>Depois da discussão, o que mudou na minha ideia:</strong></p><div class="mlsynth-line"></div><div class="mlsynth-line"></div>';
      if (g.suporteDUA) h += '<p><strong>Apoio para participar:</strong> ' + inline(g.suporteDUA) + '</p>';
      return h + '</div>';
    }
    const svg = ganchoVisualSvg(g);
    if (svg) h += '<div class="fig" tabindex="0" role="region" aria-label="Visual da revelação. Em tela estreita, role para ver o desenho inteiro.">' + sanitizeSvg(svg) + '</div>';
    if (g.visual.descricao) h += '<p><strong>Visual:</strong> ' + inline(g.visual.descricao) + '</p>';
    if (g.revelacao) h += '<p><strong>Revelação, só depois da aposta:</strong></p>' + renderMarkdown(g.revelacao);
    if (g.ponteConceito) h += '<p><strong>Ponte para o conceito:</strong> ' + inline(g.ponteConceito) + '</p>';
    if (g.erroAlvo) h += '<p><strong>Erro alvo:</strong> ' + inline(g.erroAlvo) + '</p>';
    if (g.conducao) h += '<p><strong>Condução do professor:</strong> ' + inline(g.conducao) + '</p>';
    if (g.suporteDUA) h += '<p><strong>Suporte DUA:</strong> ' + inline(g.suporteDUA) + '</p>';
    return h + '</div>';
  }

  function ganchoMarkdown(b) {
    const g = b && normalizeGancho(b.gancho);
    if (!g) return '';
    const linhas = ['> **Gancho de aula (' + GANCHO_TIPOS[g.tipo] + ', ' + GANCHO_STATUS[g.status] + ', cerca de ' + g.tempoMinutos + ' min)**'];
    if (g.cena) linhas.push('', g.cena);
    if (g.pergunta) linhas.push('', '**Pergunta:** ' + g.pergunta);
    if (g.dados) linhas.push('', g.dados);
    if (g.opcoes.length) linhas.push('', 'Aposta da turma:', ...g.opcoes.map((o) => '- [ ] ' + o));
    linhas.push('', g.dadosFicticios ? '_Dados fictícios, criados para esta aula._' : (g.fonteDados ? '_Fonte dos dados: ' + g.fonteDados + '_' : ''));
    if (g.revelacao) linhas.push('', '**Revelação (só depois da aposta):** ' + g.revelacao);
    if (g.ponteConceito) linhas.push('', '**Ponte para o conceito:** ' + g.ponteConceito);
    if (g.erroAlvo) linhas.push('', '**Erro alvo:** ' + g.erroAlvo);
    if (g.conducao) linhas.push('', '**Condução do professor:** ' + g.conducao);
    if (g.gamificacao.ativa) linhas.push('', '**Gamificação:** ' + [g.gamificacao.modo, g.gamificacao.regras, g.gamificacao.criterio].filter(Boolean).join(' '));
    if (g.suporteDUA) linhas.push('', '**Suporte DUA:** ' + g.suporteDUA);
    return linhas.filter((x, i) => x !== '' || linhas[i - 1] !== '').join('\n');
  }

  /* Três exemplos originais da Fase 1. Nascem rascunho, com dados fictícios,
     prontos para o professor editar. São a prova do motor, não o teto da
     biblioteca: a Fase 2 traz muitos modelos por faixa etária e público. */
  function ganchosExemplo() {
    const base = { type: 'problematizacao', content: '', svg: '', illustration: { enabled: true, layout: 'auto', reviewed: false, reviewHash: '', reviewedBy: '', reviewedAt: '' } };
    return [
      Object.assign({}, base, {
        id: uid('b'), title: 'Gancho: qual plano de entregas compensa?',
        gancho: {
          tipo: 'duelo-decisao', publico: 'anos-finais',
          pergunta: 'Qual plano compensa mais: o A, o B, ou depende de quantas entregas a loja faz no mês?',
          cena: 'Uma papelaria do bairro vai começar a entregar compras em casa e precisa escolher um plano de entregas. A turma é a equipe que vai aconselhar a dona da loja.',
          dados: '- **Plano A:** R$ 40 de taxa de cadastro, uma única vez, mais R$ 6 por entrega.\n- **Plano B:** sem taxa de cadastro, R$ 10 por entrega.',
          opcoes: ['Plano A sempre compensa', 'Plano B sempre compensa', 'Depende da quantidade de entregas'],
          visual: {
            kind: 'grafico-retas',
            descricao: 'Duas retas: o Plano A começa em 40 e sobe 6 por entrega; o Plano B começa em 0 e sobe 10 por entrega. Elas se cruzam em 10 entregas.',
            textoAlternativo: 'Gráfico com entregas no eixo horizontal e custo total em reais no eixo vertical. A reta do Plano A começa em 40 reais e sobe devagar. A reta do Plano B começa em zero e sobe mais rápido. As duas se cruzam em 10 entregas, com custo de 100 reais.',
            parametros: { rotuloX: 'entregas no mês', rotuloY: 'custo (R$)', xMax: 20, linhas: [{ rotulo: 'Plano A', fixo: 40, taxa: 6 }, { rotulo: 'Plano B', fixo: 0, taxa: 10 }] },
          },
          fonteDados: '', dadosFicticios: true,
          revelacao: 'Testando casos: com 5 entregas, A custa R$ 70 e B custa R$ 50. Com 10 entregas, os dois custam R$ 100. Com 20 entregas, A custa R$ 160 e B custa R$ 200. O Plano B cobra R$ 4 a mais por entrega, e é essa diferença que paga a taxa de R$ 40 depois de 10 entregas.',
          ponteConceito: 'Cada plano é uma função afim: custo = valor fixo + taxa vezes a quantidade. O ponto de empate é onde as duas funções têm o mesmo valor.',
          erroAlvo: 'Comparar só a taxa por entrega ou só a taxa de cadastro, sem testar quantidades diferentes.',
          conducao: 'Aposta em dupla por 1 minuto. Ouça uma justificativa de cada opção. Teste 5, 10 e 20 entregas no quadro antes de mostrar o gráfico.',
          tempoMinutos: 6,
          gamificacao: { ativa: true, modo: 'Aposta em dupla', regras: 'Cada dupla registra a aposta e uma frase de justificativa antes da revelação.', criterio: 'Ponto para quem justificar com um caso testado, mesmo se a aposta inicial estava errada.' },
          suporteDUA: 'Tabela pronta para preencher com 0, 5, 10 e 20 entregas; calculadora liberada depois da aposta; leitura da pergunta em voz alta.',
          status: 'rascunho',
        },
      }),
      Object.assign({}, base, {
        id: uid('b'), title: 'Gancho: 50% mais 50% é de graça?',
        gancho: {
          tipo: 'erro-comum', publico: 'anos-finais',
          pergunta: 'Uma camiseta de R$ 100 tem 50% de desconto hoje e, amanhã, mais 50% sobre o preço já descontado. Quanto ela custa no fim: R$ 0, R$ 25 ou R$ 50?',
          cena: 'A vitrine da loja anunciou desconto sobre desconto. Um cliente da turma garante que a camiseta sai de graça. A turma precisa decidir se ele está certo.',
          dados: '- Preço da etiqueta: **R$ 100**.\n- Primeiro desconto: **50%**.\n- Segundo desconto: **50% sobre o preço que ficou**.',
          opcoes: ['R$ 0, sai de graça', 'R$ 25', 'R$ 50'],
          visual: {
            kind: 'barra-100',
            descricao: 'Barra de 100 blocos em três etapas: 100, depois 50, depois 25 blocos pintados.',
            textoAlternativo: 'Três barras de 100 blocos. Na primeira, os 100 blocos estão pintados. Na segunda, 50 blocos. Na terceira, 25 blocos. Cada desconto corta pela metade o que restou, nunca zera.',
            parametros: { etapas: [{ rotulo: 'Etiqueta', valor: 100 }, { rotulo: 'Depois do 1º desconto', valor: 50 }, { rotulo: 'Depois do 2º desconto', valor: 25 }] },
          },
          fonteDados: '', dadosFicticios: true,
          revelacao: 'O primeiro desconto tira R$ 50 e sobram R$ 50. O segundo desconto é 50% de R$ 50, ou seja, tira R$ 25. Preço final: R$ 25. Somar 50% com 50% erra porque cada percentual tem uma base diferente.',
          ponteConceito: 'Porcentagem sempre é de alguma coisa: a base muda a cada etapa. Descontos sucessivos se multiplicam, não se somam.',
          erroAlvo: 'Somar percentuais de bases diferentes: 50% mais 50% igual a 100%.',
          conducao: 'Aposta individual rápida, sem conta. Depois peça para uma dupla defender o R$ 0 e outra defender o R$ 25, e revele com a barra de 100 blocos.',
          tempoMinutos: 5,
          gamificacao: { ativa: true, modo: 'Aposta da turma', regras: 'A turma vota nas três opções levantando a mão ou com cartões A, B e C.', criterio: 'Vale rever a aposta depois de ouvir um colega: quem mudar justificando ganha o ponto da revisão.' },
          suporteDUA: 'Barra de 100 blocos impressa para pintar; valores redondos; opção de responder apontando para a barra em vez de escrever.',
          status: 'rascunho',
        },
      }),
      Object.assign({}, base, {
        id: uid('b'), title: 'Gancho: a mesma cerca, dois quintais',
        gancho: {
          tipo: 'previsao', publico: 'anos-finais',
          pergunta: 'Os dois quintais usam exatamente a mesma quantidade de cerca. Em qual deles cabe mais grama: no comprido, no quadrado, ou é igual?',
          cena: 'Dois vizinhos compraram o mesmo rolo de cerca para fechar o quintal dos cachorros. Um fez um quintal comprido e estreito. O outro fez um quintal quadrado. Agora querem saber onde cabe mais grama.',
          dados: '- **Quintal comprido:** 9 m por 3 m. Cerca: 24 m.\n- **Quintal quadrado:** 6 m por 6 m. Cerca: 24 m.',
          opcoes: ['Cabe mais grama no comprido', 'Cabe mais grama no quadrado', 'Cabe a mesma quantidade nos dois'],
          visual: {
            kind: 'quadriculado',
            descricao: 'Dois retângulos na malha: 9 por 3 com 27 quadradinhos e 6 por 6 com 36 quadradinhos.',
            textoAlternativo: 'Desenho em malha quadriculada. O quintal comprido tem 9 quadradinhos de largura por 3 de altura, total de 27. O quintal quadrado tem 6 por 6, total de 36. A cerca dos dois mede 24 metros.',
            parametros: { retangulos: [{ rotulo: 'Quintal comprido', largura: 9, altura: 3 }, { rotulo: 'Quintal quadrado', largura: 6, altura: 6 }] },
          },
          fonteDados: '', dadosFicticios: true,
          revelacao: 'Contando os quadradinhos: o comprido tem 9 vezes 3, ou seja, 27 metros quadrados. O quadrado tem 6 vezes 6, ou seja, 36 metros quadrados. A cerca é a mesma, 24 metros, mas a grama não é.',
          ponteConceito: 'Perímetro mede o contorno e área mede a superfície. Figuras com o mesmo perímetro podem ter áreas bem diferentes.',
          erroAlvo: 'Achar que mesmo perímetro significa mesma área, ou somar os lados para achar a área.',
          conducao: 'Aposta em dupla. Entregue a malha quadriculada e deixe a turma contar antes de revelar a multiplicação.',
          tempoMinutos: 6,
          gamificacao: { ativa: false, modo: '', regras: '', criterio: '' },
          suporteDUA: 'Malha quadriculada ampliada para contar um a um; barbante de 24 cm para montar os dois formatos na carteira; unidades m e m² sempre escritas.',
          status: 'rascunho',
        },
      }),
    ];
  }


  function normalize(o) {
    o = o && typeof o === 'object' ? o : {};
    const arr = (x) => (Array.isArray(x) ? x.map(String).filter((s) => s.trim()) : typeof x === 'string' && x.trim() ? x.split(/\n+/).map((s) => s.trim()).filter(Boolean) : []);
    const m = {
      schema: SCHEMA,
      title: String(o.title || o.titulo || '').trim(),
      author: String(o.author || o.autor || (o.poster && o.poster.author) || DEFAULT_AUTHOR).trim(),
      discipline: String(o.discipline || o.disciplina || '').trim(),
      level: String(o.level || o.etapa || '').trim(),
      topic: String(o.topic || o.tema || '').trim(),
      duration: String(o.duration || o.duracao || '').trim(),
      epistemicType: EPISTEMIC[o.epistemicType] ? o.epistemicType : detectType(o.discipline || o.disciplina),
      contentProfile: CONTENT_PROFILES[o.contentProfile] ? o.contentProfile : 'completo',
      registro: REGISTROS[o.registro] ? o.registro : (o.publico && REGISTROS[o.publico.registro] ? o.publico.registro : 'escolar'),
      destinatario: DESTINATARIOS[o.destinatario] ? o.destinatario : (o.publico && DESTINATARIOS[o.publico.destinatario] ? o.publico.destinatario : 'estudante'),
      objectives: arr(o.objectives), prerequisites: arr(o.prerequisites), limitations: arr(o.limitations),
      blocks: [], questions: [], references: [], poster: null, ecossistema: null,
      revisao: REVISAO_VAZIA(),
      meta: Object.assign({ generatedBy: 'manual', createdAt: new Date().toISOString() }, o.meta || {}),
    };
    (Array.isArray(o.blocks) ? o.blocks : []).forEach((b) => {
      if (!b || typeof b !== 'object') return;
      const type = BLOCK_TYPES[b.type] ? b.type : 'nota';
      const co = b.callout && typeof b.callout === 'object' && String(b.callout.text || '').trim() ? { kind: CALLOUTS[b.callout.kind] ? b.callout.kind : 'dica', text: String(b.callout.text).trim() } : null;
      const bImg = normalizeBridgeImage(b.image);
      const blkObj = { id: b.id || uid('b'), type, title: String(b.title || BLOCK_TYPES[type][0]), content: String(b.content || ''), svg: b.svg ? String(b.svg) : '', callout: co, illustration: { enabled: !(b.illustration && b.illustration.enabled === false), layout: b.illustration && ['auto', 'side', 'stacked', 'focus', 'folha'].includes(b.illustration.layout) ? b.illustration.layout : 'auto', reviewed: !!(b.illustration && b.illustration.reviewed === true), reviewHash: String((b.illustration && b.illustration.reviewHash) || ''), reviewedBy: String((b.illustration && b.illustration.reviewedBy) || '').trim().slice(0, 120), reviewedAt: String((b.illustration && b.illustration.reviewedAt) || '') } };
      if (b.illustration && b.illustration.recipe && typeof b.illustration.recipe === 'object' && !Array.isArray(b.illustration.recipe)) {
        try { const rawRecipe = JSON.stringify(b.illustration.recipe); blkObj.illustration.recipe = rawRecipe.length <= 30000 ? JSON.parse(rawRecipe) : { kind: 'receita-grande-demais', version: 1, family: '', familyVersion: 1, discipline: '', context: '', params: {}, texts: {}, status: 'rascunho' }; } catch (e) { blkObj.illustration.recipe = { kind: 'receita-ilegivel', version: 1, family: '', familyVersion: 1, discipline: '', context: '', params: {}, texts: {}, status: 'rascunho' }; }
        if (blkObj.illustration.layout === 'auto') blkObj.illustration.layout = 'folha';
      }
      if (Array.isArray(b.objetivoIds)) blkObj.objetivoIds = [...new Set(b.objetivoIds.map(String).filter(Boolean))];
      if (Array.isArray(b.dimensionIds)) blkObj.dimensionIds = [...new Set(b.dimensionIds.map(String).filter(Boolean))];
      if (b.destinatario === 'professor' || b.destinatario === 'ambos') blkObj.destinatario = b.destinatario;
      if ([1, 2, 3].includes(b.nivel)) blkObj.nivel = b.nivel;
      if (b.criterioNivel) blkObj.criterioNivel = String(b.criterioNivel);
      if (b.mathlab && typeof b.mathlab === 'object') blkObj.mathlab = normalizeMathlab(b.mathlab);
      if (b.dua && typeof b.dua === 'object') {
        const d = b.dua;
        blkObj.dua = {
          engajamento: String(d.engajamento || ''), representacao: String(d.representacao || ''), acaoExpressao: String(d.acaoExpressao || ''),
          barreirasPrevistas: Array.isArray(d.barreirasPrevistas) ? d.barreirasPrevistas.map(String) : [],
          apoios: Array.isArray(d.apoios) ? d.apoios.map(String) : [],
          alternativasResposta: Array.isArray(d.alternativasResposta) ? d.alternativasResposta.map(String) : [],
          justificativa: String(d.justificativa || ''),
          decisoes: Array.isArray(d.decisoes) ? d.decisoes.filter((x) => x && typeof x === 'object').map((x) => ({ ponto: String(x.ponto || ''), barreira: String(x.barreira || ''), decisao: String(x.decisao || ''), relacaoObjetivo: String(x.relacaoObjetivo || '') })) : [],
          revisaoProfessor: d.revisaoProfessor && typeof d.revisaoProfessor === 'object' ? { revisadoPor: String(d.revisaoProfessor.revisadoPor || ''), hash: String(d.revisaoProfessor.hash || ''), ajustes: String(d.revisaoProfessor.ajustes || '') } : null,
        };
      }
      if (b.clinicaErro && typeof b.clinicaErro === 'object') blkObj.clinicaErro = {
        erroObservado: String(b.clinicaErro.erroObservado || ''), hipoteseExplicativa: String(b.clinicaErro.hipoteseExplicativa || ''),
        intervencaoMediadora: String(b.clinicaErro.intervencaoMediadora || ''), retomada: String(b.clinicaErro.retomada || ''),
      };
      if (b.atividadePratica && typeof b.atividadePratica === 'object') blkObj.atividadePratica = {
        objetivoMatematico: String(b.atividadePratica.objetivoMatematico || ''), materiais: String(b.atividadePratica.materiais || ''),
        procedimento: String(b.atividadePratica.procedimento || ''), mediacaoDocente: String(b.atividadePratica.mediacaoDocente || ''),
        registroObservacoes: String(b.atividadePratica.registroObservacoes || ''), sistematizacao: String(b.atividadePratica.sistematizacao || ''),
        alternativaEscola: String(b.atividadePratica.alternativaEscola || ''), custoEstimado: String(b.atividadePratica.custoEstimado || ''),
      };
      if (bImg) blkObj.image = bImg;
      if (type === 'problematizacao' && b.gancho) { const gn = normalizeGancho(b.gancho); if (gn) blkObj.gancho = gn; }
      m.blocks.push(blkObj);
    });
    const perguntas = Array.isArray(o.questions) ? o.questions : (Array.isArray(o.questoes) ? o.questoes : []);
    m.questions = perguntas.filter((q) => q && typeof q === 'object').map((q, i) => ({
      id: String(q.id || 'q' + (i + 1)),
      questionGroupId: String(q.questionGroupId || ''),
      objetivoIds: Array.isArray(q.objetivoIds) ? [...new Set(q.objetivoIds.map(String).filter(Boolean))] : [],
      dimensionIds: Array.isArray(q.dimensionIds) ? [...new Set(q.dimensionIds.map(String).filter(Boolean))] : [],
      texto: String(q.texto || q.enunciado || ''),
      resposta: String(q.resposta || q.gabarito || ''),
      resolucao: String(q.resolucao || ''),
      verificacao: q.verificacao && typeof q.verificacao === 'object' && ['codigo', 'conceitual', 'humano'].includes(q.verificacao.modo)
        ? { modo: q.verificacao.modo, calculoId: String(q.verificacao.calculoId || ''), revisadoPor: String(q.verificacao.revisadoPor || ''), hash: String(q.verificacao.hash || '') } : undefined,
      mathlab: normalizeMathlab(q.mathlab),
    }));
    (Array.isArray(o.references) ? o.references : []).forEach((r) => {
      if (!r || typeof r !== 'object') return;
      m.references.push({ authors: String(r.authors || ''), title: String(r.title || ''), year: String(r.year || ''), venue: String(r.venue || ''), doi: String(r.doi || ''), url: String(r.url || ''),
        accessLevel: String(r.accessLevel || 'nao-verificado'), verified: !!r.verified });
    });
    /* A origem bibliográfica MRD precisa aparecer onde o professor lê
       (references[] → slide/bloco de referências em HTML e PPTX), não só em
       meta. Mescla sem duplicar: reimportar o material não repete a entrada. */
    const mrdRefs = o.meta && Array.isArray(o.meta.mrdReferences) ? o.meta.mrdReferences : [];
    mrdRefs.forEach((r) => {
      const ref = mrdReferenceToMaterial(r);
      if (!ref) return;
      const key = (x) => (x.title + '|' + x.venue).toLowerCase().replace(/\s+/g, ' ').trim();
      if (!m.references.some((x) => key(x) === key(ref))) m.references.push(ref);
    });
    if (o.poster && typeof o.poster === 'object') {
      const p = o.poster;
      const isLegacy = o.meta && o.meta.version && /^1\.[0-3]\./.test(String(o.meta.version));
      m.poster = {
        title: String(p.title || m.title), subtitle: String(p.subtitle || ''), author: String(p.author || m.author || DEFAULT_AUTHOR), mascot: String(p.mascot || ''),
        coverClean: p.coverClean !== false,
        showCharacter: p.showCharacter === true,
        characterPose: CHARACTER_POSES[p.characterPose] ? p.characterPose : 'avatars/prof-ale_confiante.png',
        openingInfographic: p.openingInfographic === true,
        profAleDiscipline: PROFESSOR_ALE_IDENTITY.disciplines[p.profAleDiscipline] ? p.profAleDiscipline : 'none',
        interiorStyle: INTERIOR_STYLES[p.interiorStyle] ? p.interiorStyle : (isLegacy ? 'ludico' : 'editorial'),
        cadernoSemPauta: p.cadernoSemPauta === true,
        illustrationsEnabled: p.illustrationsEnabled !== false,
        avatarChoice: AVATAR_OPTIONS[p.avatarChoice] ? p.avatarChoice : 'avatar-prof-ale-1.jpg',
        logoChoice: LOGO_OPTIONS[p.logoChoice] ? p.logoChoice : 'logo-mathlab-clean.jpg',
        coverArt: coverArtOk(p.coverArt) ? p.coverArt : '',
        coverArtAlt: String(p.coverArtAlt || '').trim().slice(0, 300),
        infographicArt: coverArtOk(p.infographicArt) ? p.infographicArt : '',
        infographicArtAlt: String(p.infographicArtAlt || '').trim().slice(0, 300),
        balloons: { capa: String((p.balloons && p.balloons.capa) || '').trim().slice(0, 110), infografico: String((p.balloons && p.balloons.infografico) || '').trim().slice(0, 110) },
        videoTitle: String(p.videoTitle || '').trim(),
        videoUrl: String(p.videoUrl || '').trim(),
        sections: (Array.isArray(p.sections) ? p.sections : []).slice(0, 6).map((s, i) => ({ label: String(s.label || 'Seção ' + (i + 1)), title: String(s.title || ''), text: String(s.text || '') })),
        goldTip: String(p.goldTip || ''), didYouKnow: String(p.didYouKnow || ''), attention: String(p.attention || ''),
        summary: (Array.isArray(p.summary) ? p.summary : []).slice(0, 5).map((s) => ({ icon: String(s.icon || '⭐'), label: String(s.label || ''), text: String(s.text || '') })),
        theme: POSTER_THEMES[p.theme] ? p.theme : 'alegre',
      };
    }
    if (m.poster) preencherCaixas(m);
    const cImg = normalizeBridgeImage(o.coverImage);
    if (cImg) {
      m.coverImage = cImg;
      if (m.poster && !m.poster.coverArt) {
        m.poster.coverArt = 'data:' + cImg.mime + ';base64,' + cImg.data;
        if (cImg.alt && !m.poster.coverArtAlt) m.poster.coverArtAlt = cImg.alt;
      }
    }
    if (o.revisao && typeof o.revisao === 'object') {
      m.revisao = { aprovado: o.revisao.aprovado === true, revisadoPor: String(o.revisao.revisadoPor || ''), data: String(o.revisao.data || ''), hash: String(o.revisao.hash || '') };
    }
    if (!m.title) m.title = m.topic || (m.poster && m.poster.title) || 'Material sem título';
    // A normalização atual emite o controle opcional de ilustração por bloco; por isso, a saída é declarada como contrato 2.2.
    const contractIn = String(o.contractVersion || '');
    const contractMinor = /^2\.(\d+)/.exec(contractIn);
    m.contractVersion = contractMinor && Number(contractMinor[1]) >= 4 ? contractIn : '2.4';
    if (m.blocks.some((b) => b.gancho) && !(contractMinor && Number(contractMinor[1]) >= 5)) m.contractVersion = '2.5';
    if (m.blocks.some((b) => b.illustration && b.illustration.recipe) && !(contractMinor && Number(contractMinor[1]) >= 6)) m.contractVersion = '2.6';
    if (o.curriculum && typeof o.curriculum === 'object') m.curriculum = {
      curriculoId: String(o.curriculum.curriculoId || ''),
      versaoCurricular: String(o.curriculum.versaoCurricular || ''),
      ano: Number.isInteger(o.curriculum.ano) ? o.curriculum.ano : null,
      serie: Number.isInteger(o.curriculum.serie) ? o.curriculum.serie : null,
      bimestres: Array.isArray(o.curriculum.bimestres) ? [...new Set(o.curriculum.bimestres.filter(Number.isInteger))] : [],
      bnccCodigos: Array.isArray(o.curriculum.bnccCodigos) ? [...new Set(o.curriculum.bnccCodigos.map(String).filter(Boolean))] : [],
      objetivoIds: Array.isArray(o.curriculum.objetivoIds) ? [...new Set(o.curriculum.objetivoIds.map(String).filter(Boolean))] : [],
      dimensionIds: Array.isArray(o.curriculum.dimensionIds) ? [...new Set(o.curriculum.dimensionIds.map(String).filter(Boolean))] : [],
    };
    if (o.editorial && typeof o.editorial === 'object') m.editorial = {
      collectionId: String(o.editorial.collectionId || ''), volumeId: String(o.editorial.volumeId || ''),
      unitId: String(o.editorial.unitId || ''), chapterId: String(o.editorial.chapterId || ''),
      versaoUnidade: String(o.editorial.versaoUnidade || ''),
    };
    const CLAIM_KINDS = ['definicao', 'fato', 'resultado_empirico', 'interpretacao', 'procedimento', 'demonstracao', 'calculo', 'alinhamento_curricular', 'opiniao_autoral'];
    const SUPPORT_MODES = ['referencia', 'fonte_primaria', 'calculo', 'demonstracao', 'definicao_adotada', 'autoral_declarado', 'material_do_professor', 'sem_fonte'];
    const claims = (Array.isArray(o.claims) ? o.claims : []).filter((c) => c && typeof c === 'object' && c.id && String(c.text || '').trim() && CLAIM_KINDS.includes(c.kind) && c.support && SUPPORT_MODES.includes(c.support.mode));
    if (claims.length) m.claims = claims.map((c) => ({ id: String(c.id), blockId: String(c.blockId || ''), kind: c.kind, text: String(c.text), support: { mode: c.support.mode, refId: String(c.support.refId || ''), note: String(c.support.note || '') } }));
    const calcs = (Array.isArray(o.calculations) ? o.calculations : []).filter((c) => c && typeof c === 'object' && c.id && String(c.expression || '').trim() && String(c.result || '').trim());
    if (calcs.length) m.calculations = calcs.map((c) => ({ id: String(c.id), blockId: String(c.blockId || ''), expression: String(c.expression), result: String(c.result), checkedBy: ['codigo', 'humano'].includes(c.checkedBy) ? c.checkedBy : 'nao_conferido' }));
    if (o.provenance && typeof o.provenance === 'object') {
      const pv = o.provenance;
      m.provenance = { generator: String(pv.generator || ''), generatorVersion: String(pv.generatorVersion || ''), aiParticipated: pv.aiParticipated === true, createdAt: String(pv.createdAt || ''),
        estadoEditorial: ['GERADO', 'VALIDADO_ESTRUTURALMENTE', 'AUDITADO_AUTOMATICAMENTE'].includes(pv.estadoEditorial) ? pv.estadoEditorial : '' };
    }
    m.ecossistema = normalizeEcossistema(o.ecossistema);
    /* Cartão final com QR do MathLab: ligado por padrão; só o desligamento
       explícito do professor (interruptor no Editor) é gravado no material,
       para sobreviver a salvar/reabrir/exportar/importar. Ausência = ligado,
       inclusive em material antigo sem o campo. */
    if (o.qrPlataforma === false) m.qrPlataforma = false;
    if (o._v2) m._v2 = o._v2;
    return m;
  }

  function parseModelJson(text) {
    let t = String(text || '').trim();
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) t = fence[1].trim();
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return { ok: false, error: 'Não encontrei um JSON na resposta. Cole o bloco inteiro que o Gem devolveu.' };
    try { return { ok: true, data: JSON.parse(t.slice(a, b + 1)) }; }
    catch (e) { return { ok: false, error: 'JSON inválido: ' + e.message + '. Peça ao Gem: "Reenvie apenas o JSON válido, completo".' }; }
  }

  function fromV2(raw) {
    const meta = raw.meta || {};
    const pub = raw.publico || {};
    const figs = new Map((raw.figuras || []).map((f) => [f.id, f]));
    const fnMap = { abertura: 'problematizacao', historia: 'contexto', desenvolvimento: 'conceito', intuicao: 'conceito', formalizacao: 'conceito', exemplo: 'exemplo', atividade: 'atividade', exercicio: 'exercicios', sintese: 'nota', referencia_rapida: 'nota' };
    const blocks = (raw.blocos || []).map((b) => {
      const type = fnMap[b.funcao] || 'conceito';
      const fig = b.figura_id ? figs.get(b.figura_id) : null;
      return {
        id: b.id || uid('b'),
        type,
        title: b.titulo || BLOCK_TYPES[type][0],
        content: b.corpo || '',
        svg: fig && fig.svg ? String(fig.svg) : '',
        callout: b.callout || null,
      };
    });
    if ((raw.questoes || []).length) {
      const qTxt = raw.questoes.map((q, i) => (i + 1) + '. ' + q.enunciado + (q.alternativas ? '\n' + q.alternativas.map((a) => '   - **' + a.letra + ')** ' + a.texto).join('\n') : '')).join('\n\n');
      const gTxt = raw.questoes.map((q, i) => (i + 1) + '. **Resposta:** ' + q.gabarito + (q.resolucao ? ', ' + q.resolucao : '')).join('\n\n');
      blocks.push({ id: uid('b'), type: 'exercicios', title: 'Questões', content: qTxt, svg: '', callout: null });
      blocks.push({ id: uid('b'), type: 'gabarito', title: 'Gabarito comentado', content: gTxt, svg: '', callout: null });
    }
    const refs = (raw.referencias || []).map((r) => ({
      authors: r.autores || '', title: r.titulo || '', year: String(r.ano || ''), venue: r.obra || '',
      doi: r.doi || '', url: r.url || '',
      accessLevel: (r.verificacao && r.verificacao.estado) || 'nao_verificada',
      verified: !!(r.verificacao && r.verificacao.estado === 'confirmada'),
    }));
    const lims = (raw.transparencia && raw.transparencia.nao_verificado_ou_assumido) || [];
    if (raw.transparencia && raw.transparencia.para_o_professor_conferir && raw.transparencia.para_o_professor_conferir.length) {
      lims.push('Conferir: ' + raw.transparencia.para_o_professor_conferir.join('; '));
    }
    return normalize({
      schema: SCHEMA,
      title: meta.titulo || 'Material v2',
      author: meta.autor || DEFAULT_AUTHOR,
      discipline: meta.area || meta.disciplina || '',
      level: pub.serie_ou_curso || pub.nivel || '',
      topic: meta.titulo || '',
      duration: meta.duracao_minutos ? meta.duracao_minutos + ' minutos' : '',
      epistemicType: meta.tipo_conhecimento || detectType(meta.area),
      registro: pub.registro || 'escolar',
      destinatario: pub.destinatario || 'estudante',
      objectives: raw.objetivos || [],
      prerequisites: pub.conhecimentos_previos || [],
      blocks,
      references: refs,
      limitations: lims.length ? lims : ['Material v2 importado; verificar referências e aprovação docente.'],
      poster: raw.poster || { title: meta.titulo || 'Material v2', subtitle: pub.registro ? 'Registro: ' + pub.registro : '', author: meta.autor || DEFAULT_AUTHOR, sections: blocks.slice(0, 5).map((b) => ({ label: BLOCK_TYPES[b.type][0], title: b.title, text: String(b.content).slice(0, 120) })), summary: [], theme: 'alegre' },
      meta: { generatedBy: 'v2-import', version: VERSION },
      _v2: raw,
    });
  }

  /* Lista o que o normalize corrigiria, cortaria ou descartaria em silêncio, para o professor saber. */
  function avisosDeImportacao(d) {
    const w = [];
    const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
    if (d.schema && d.schema !== SCHEMA) w.push('O JSON declara o schema "' + d.schema + '", e este site espera "' + SCHEMA + '". Importei assim mesmo; confira o resultado.');
    if (d.contractVersion !== undefined && !/^2\.\d+(\.\d+)?$/.test(String(d.contractVersion))) w.push('A versão de contrato "' + d.contractVersion + '" não é da família 2.x. Ignorei esse campo.');
    if (d.epistemicType !== undefined && !EPISTEMIC[d.epistemicType]) w.push('Tipo de conhecimento "' + d.epistemicType + '" não existe. Detectei pela disciplina.');
    if (Array.isArray(d.blocks)) {
      const naoObj = d.blocks.filter((b) => !b || typeof b !== 'object').length;
      if (naoObj) w.push('Descartei ' + plural(naoObj, 'bloco que não era um objeto', 'blocos que não eram objetos') + '.');
      const tipos = d.blocks.filter((b) => b && typeof b === 'object' && !BLOCK_TYPES[b.type]);
      if (tipos.length) w.push(plural(tipos.length, 'bloco tinha', 'blocos tinham') + ' tipo desconhecido (' + [...new Set(tipos.map((b) => '"' + b.type + '"'))].join(', ') + ') e virou "nota".');
      const cx = d.blocks.filter((b) => b && b.callout && typeof b.callout === 'object' && b.callout.kind && !CALLOUTS[b.callout.kind]).length;
      if (cx) w.push(plural(cx, 'caixa de destaque tinha', 'caixas de destaque tinham') + ' tipo desconhecido e virou "dica".');
      const gnFora = d.blocks.filter((b) => b && b.gancho && b.type !== 'problematizacao').length;
      if (gnFora) w.push(plural(gnFora, 'gancho estava fora de um bloco de problematização e foi ignorado', 'ganchos estavam fora de blocos de problematização e foram ignorados') + '.');
      const gnAprov = d.blocks.filter((b) => b && b.gancho && b.gancho.status === 'aprovado').length;
      if (gnAprov) w.push(plural(gnAprov, 'gancho veio marcado como aprovado e voltou para rascunho', 'ganchos vieram marcados como aprovados e voltaram para rascunho') + ': quem aprova gancho é o professor, aqui no site.');
      const gnSemFonte = d.blocks.filter((b) => b && b.gancho && b.gancho.dadosFicticios !== true && !String(b.gancho.fonteDados || '').trim()).length;
      if (gnSemFonte) w.push(plural(gnSemFonte, 'gancho traz dados sem fonte declarada e sem marca de dado fictício', 'ganchos trazem dados sem fonte declarada e sem marca de dado fictício') + '. Confira antes de usar em sala.');
    }
    if (Array.isArray(d.references)) {
      const ruins = d.references.filter((r) => !r || typeof r !== 'object').length;
      if (ruins) w.push('Descartei ' + plural(ruins, 'referência inválida', 'referências inválidas') + '.');
      const sem = d.references.filter((r) => r && typeof r === 'object' && !r.accessLevel).length;
      if (sem) w.push(plural(sem, 'referência veio', 'referências vieram') + ' sem nível de acesso; marquei como "nao-verificado".');
    }
    const pst = d.poster && typeof d.poster === 'object' ? d.poster : null;
    if (pst && Array.isArray(pst.sections) && pst.sections.length > 6) w.push('A capa aceita 6 seções e vieram ' + pst.sections.length + '. Cortei as ' + (pst.sections.length - 6) + ' últimas.');
    if (pst && Array.isArray(pst.summary) && pst.summary.length > 5) w.push('O resumo da capa aceita 5 itens e vieram ' + pst.summary.length + '. Cortei os ' + (pst.summary.length - 5) + ' últimos.');
    if (Array.isArray(d.claims)) {
      const ok = normalize({ claims: d.claims }).claims || [];
      if (ok.length < d.claims.length) w.push('Descartei ' + (d.claims.length - ok.length) + ' de ' + d.claims.length + ' afirmações (claims) por faltar id, texto, tipo ou forma de sustentação válida.');
    }
    if (Array.isArray(d.calculations)) {
      const ok = normalize({ calculations: d.calculations }).calculations || [];
      if (ok.length < d.calculations.length) w.push('Descartei ' + (d.calculations.length - ok.length) + ' de ' + d.calculations.length + ' cálculos por faltar id, expressão ou resultado.');
      if (d.calculations.some((c) => c && (c.checkedBy === 'codigo' || c.checkedBy === 'humano'))) w.push('Há cálculos marcados como conferidos por "codigo" ou "humano". O site não refez a conta: trate como declaração de quem gerou.');
    }
    if (d.provenance && /^(REVISADO_POR_ESPECIALISTA|VALIDADO_PELO_RESPONSAVEL_EDITORIAL)$/.test(String(d.provenance.estadoEditorial || ''))) w.push('O JSON trazia um estado de validação humana em provenance. Ignorei: estado humano só nasce da revisão do professor aqui no site.');
    return w;
  }

  function importFromText(text) {
    const r = parseModelJson(text); if (!r.ok) return r;
    const isV2 = Array.isArray(r.data.blocos);
    const m = isV2 ? fromV2(r.data) : normalize(r.data);
    const warnings = isV2 ? [] : avisosDeImportacao(r.data);
    if (!m.blocks.length && !m.poster) return { ok: false, error: 'O JSON não tem "blocks"/"blocos" nem "poster".' };
    m.blocks.forEach((b) => { if (b.gancho && b.gancho.status === 'aprovado') b.gancho.status = 'rascunho'; });
    const trouxe = (r.data.revisao && r.data.revisao.aprovado === true) || (r.data.revisao_humana && r.data.revisao_humana.aprovado === true);
    m.revisao = REVISAO_VAZIA();
    if (trouxe) warnings.push('O JSON trazia uma revisão marcada como aprovada. Ignorei: só o professor valida, aqui no site, depois de revisar.');
    if (!r.data.schema && !r.data.schema_versao) warnings.push('O JSON não declara "schema"; importei assim mesmo.');
    if (m.meta.generatedBy === 'manual') m.meta.generatedBy = 'skill';
    return { ok: true, material: m, warnings };
  }

  /* ---------- obra do zero: Markdown vira material ---------- */
  const MD_TIPOS = [
    ['gabarito', /gabarito|respostas|resolu[cç][aã]o comentada/],
    ['exercicios', /exerc[ií]cio|lista de (quest|problem)|praticar|fixa[cç][aã]o/],
    ['avaliacao', /avalia|verifica[cç][aã]o|quest[aã]o final|autoavalia/],
    ['atividade', /atividade|din[aâ]mica|experimento|projeto|m[aã]o na massa|desafio em grupo/],
    ['exemplo', /exemplo|caso resolvido|passo a passo|resolvido/],
    ['problematizacao', /problematiza|pergunta|situa[cç][aã]o[- ]problema|provoca[cç]|para pensar|aquecimento/],
    ['contexto', /contexto|hist[oó]ri|introdu[cç]|por que estudar|onde aparece|motiva/],
    ['visual', /visual|figura|esquema|diagrama|gr[aá]fico|infogr/],
    ['acessibilidade', /acessibilidade|adapta[cç]/],
    ['conceito', /conceito|defini[cç]|teoria|desenvolvimento|propriedade|regra|f[oó]rmula|explica/],
  ];
  function tipoPorTitulo(t) {
    const k = strip(t);
    for (const [tipo, re] of MD_TIPOS) if (re.test(k)) return tipo;
    return 'conceito';
  }
  function fromMarkdown(md, meta) {
    meta = meta && typeof meta === 'object' ? meta : {};
    let txt = String(md == null ? '' : md).replace(/\r\n?/g, '\n').trim();
    if (!txt) return { ok: false, error: 'O texto está vazio.' };
    const info = {};
    // cabeçalho simples "chave: valor" antes do primeiro título
    const pre = txt.split('\n');
    let i0 = 0;
    while (i0 < pre.length && /^(autor|autora|disciplina|etapa|tema|dura[cç][aã]o|titulo|título)\s*:\s*\S/i.test(pre[i0])) {
      const m = pre[i0].match(/^([^:]+):\s*(.*)$/);
      info[strip(m[1]).replace('autora', 'autor').replace('duracao', 'duration')] = m[2].trim();
      i0++;
    }
    if (i0) txt = pre.slice(i0).join('\n').trim();
    const linhas = txt.split('\n');
    let title = '';
    const secoes = [];
    let atual = null; let dentroCerca = false;
    const abre = (t) => { atual = { titulo: t, linhas: [] }; secoes.push(atual); };
    for (const ln of linhas) {
      if (/^\s*(```|~~~)/.test(ln)) dentroCerca = !dentroCerca;
      const h = !dentroCerca && ln.match(/^(#{1,2})\s+(.+?)\s*#*\s*$/);
      if (h && h[1].length === 1 && !title && !secoes.length) { title = h[2].trim(); continue; }
      if (!atual && !dentroCerca) {
        const im = ln.match(/^(autor|autora|disciplina|etapa|tema|dura[cç][aã]o)\s*:\s*(\S.*)$/i);
        if (im) { info[strip(im[1]).replace('autora', 'autor').replace('duracao', 'duration')] = im[2].trim(); continue; }
      }
      if (h && h[1].length === 2) { abre(h[2].trim()); continue; }
      if (!atual) { if (!ln.trim()) continue; abre(''); }
      atual.linhas.push(ln);
    }
    const blocks = [];
    const avisos = [];
    secoes.forEach((s) => {
      let corpo = s.linhas.join('\n').trim();
      let svg = '';
      const mm = corpo.match(/<svg[\s\S]*?<\/svg>/i);
      if (mm) { svg = mm[0]; corpo = corpo.replace(mm[0], '').trim(); }
      if (!corpo && !svg) { avisos.push('A seção "' + (s.titulo || 'sem título') + '" está vazia e foi ignorada.'); return; }
      const tipo = svg && !corpo ? 'visual' : tipoPorTitulo(s.titulo || '');
      // id estável: o pedido de vídeo cita o bloco e a conferência precisa achar o mesmo id depois
      blocks.push({ id: 'b_md' + (blocks.length + 1), type: tipo, title: s.titulo || BLOCK_TYPES[tipo][0], content: corpo, svg });
    });
    if (!blocks.length) return { ok: false, error: 'Não encontrei conteúdo. Use "# Título" e seções com "## Nome da seção".' };
    if (!title) title = String(info.titulo || info['título'] || meta.title || '').trim();
    if (!title) { title = 'Sem título'; avisos.push('Sem "# Título" na primeira linha. Usei "Sem título"; troque antes de exportar.'); }
    const m = normalize({
      title, author: info.autor || meta.author, discipline: info.disciplina || meta.discipline,
      level: info.etapa || meta.level, topic: info.tema || meta.topic || title, duration: info.duration || meta.duration,
      blocks, meta: { generatedBy: 'markdown' },
    });
    return { ok: true, material: m, warnings: avisos };
  }

  /* ---------- auditoria (10 categorias, Hard Fail / Soft Warning) ---------- */
  // "TODO" e "XXX" só valem em maiúsculas: "todo" é palavra comum do português ("todo número", "o todo").
  const PLACEHOLDER = /\[PREENCHER|\bTODO\b|\[\.\.\.\]|\bXXX\b|lorem ipsum/;
  const PLACEHOLDER_I = /\[preencher|lorem ipsum/i;
  const temMarcador = (t) => PLACEHOLDER.test(t) || PLACEHOLDER_I.test(t);
  function marcadorTrecho(t) {
    t = String(t); const m = t.match(PLACEHOLDER) || t.match(PLACEHOLDER_I); if (!m) return '';
    return '«' + t.slice(Math.max(0, m.index - 20), m.index + 50).replace(/\s+/g, ' ').trim() + '»';
  }
  const FILLER = ['e muito importante', 'nos dias de hoje', 'desde os primordios', 'sem duvida', 'vale ressaltar', 'como todos sabemos'];

  function audit(m) {
    m = normalize(m);
    const cats = [];
    const cat = (id, name) => { const c = { id, name, score: 10, findings: [] }; cats.push(c); return c; };
    const add = (c, sev, msg, pen) => { c.findings.push({ sev, msg }); c.score = Math.max(0, c.score - (pen != null ? pen : sev === 'hard' ? 10 : sev === 'warn' ? 2 : 0)); };
    const blocks = m.blocks; const has = (t) => blocks.some((b) => b.type === t);
    const allText = blocks.map((b) => b.title + ' ' + b.content).join(' ');
    const total = wc(allText);

    const c1 = cat('fundamentacao', 'Fundamentação científica');
    if (!m.references.length) {
      if (['empirica', 'historica', 'interpretativa'].includes(m.epistemicType)) add(c1, 'warn', 'Sem referências: para este tipo de conhecimento, a fundamentação em fontes é esperada.', 3);
      else add(c1, 'info', 'Sem referências. Aceitável em conteúdo consolidado, desde que declarado nas limitações.', 1);
      if (!m.limitations.length) add(c1, 'warn', 'Sem referências e sem declaração de limitação.', 2);
    }

    const c2 = cat('rastreabilidade', 'Rastreabilidade das fontes');
    m.references.forEach((r, i) => {
      const n = '#' + (i + 1) + ' ' + (r.title || '(sem título)');
      if (!r.title || !r.authors || !r.year) add(c2, 'hard', 'Referência ' + n + ' incompleta (autor, título e ano são obrigatórios): pode ser inventada.');
      if (!['integral', 'parcial', 'resumo', 'metadados', 'localizada', 'nao-verificado'].includes(r.accessLevel)) add(c2, 'warn', 'Referência ' + n + ' sem nível de acesso válido.', 2);
      if (['integral', 'parcial'].includes(r.accessLevel) && !r.doi && !r.url) add(c2, 'warn', 'Referência ' + n + ' declara acesso ' + r.accessLevel + ' sem DOI/URL para conferir.', 1);
      if (r.doi && !/^10\.\d{4,9}\/\S+$/.test(r.doi)) add(c2, 'warn', 'DOI da referência ' + n + ' fora do formato.', 2);
    });

    const c3 = cat('conceitual', 'Correção conceitual');
    const ph = blocks.filter((b) => temMarcador(b.title + ' ' + b.content));
    if (ph.length) add(c3, 'hard', 'Conteúdo ainda não preenchido (marcadores como [PREENCHER]) em ' + ph.length + ' bloco(s): ' + ph.slice(0, 5).map((b) => 'id "' + b.id + '" ' + marcadorTrecho(b.title + ' ' + b.content)).join('; ') + '.');
    blocks.forEach((b) => { if (MATH_OPEN.test(b.content.replace(MATH_RE, '$1'))) add(c3, 'warn', 'Delimitador de fórmula "$" desbalanceado em "' + b.title + '".', 2); });
    add(c3, 'info', 'A verificação automática não confirma a correção científica. A revisão conceitual é do professor.', 0);

    const isExpository = m.contentProfile === 'expositivo' || m.contentProfile === 'expositivo_visual';
    const c4 = cat('alinhamento', 'Alinhamento construtivo');
    if (!m.objectives.length) add(c4, 'warn', 'Sem objetivos de aprendizagem.', 4);
    if (!isExpository) {
      if (!(has('atividade') || has('exercicios'))) add(c4, 'warn', 'Sem atividade ou exercícios que evidenciem o aprendizado.', 3);
      if (!(has('avaliacao') || has('gabarito'))) add(c4, 'warn', 'Sem avaliação formativa ou gabarito.', 2);
      const practice = strip(blocks.filter((b) => ['atividade', 'exercicios', 'exemplo', 'avaliacao'].includes(b.type)).map((b) => b.content).join(' '));
      let unc = 0;
      m.objectives.forEach((o) => {
        const keys = strip(o).split(/[^a-z0-9]+/).filter((w) => w.length >= 6);
        if (keys.length && !keys.some((k) => practice.includes(k.slice(0, 6))) && unc < 3) { unc++; add(c4, 'warn', 'Objetivo sem evidência aparente nas atividades: "' + o.slice(0, 70) + '".', 1); }
      });
    } else {
      add(c4, 'info', 'Perfil expositivo selecionado: exercícios e gabarito são opcionais.', 0);
    }

    const c5 = cat('progressao', 'Progressão didática');
    const idx = (t) => blocks.findIndex((b) => b.type === t);
    if (idx('conceito') >= 0 && idx('exercicios') >= 0 && idx('exercicios') < idx('conceito')) add(c5, 'warn', 'Exercícios aparecem antes do desenvolvimento conceitual.', 2);
    if (idx('problematizacao') >= 0 && idx('conceito') >= 0 && idx('problematizacao') > idx('conceito')) add(c5, 'warn', 'A problematização deveria vir antes do conceito.', 1);
    const ex = blocks.find((b) => b.type === 'exercicios');
    if (ex && (ex.content.match(/^\s*\d+[.)]/gm) || []).length < 3) add(c5, 'warn', 'Exercícios com menos de 3 itens numerados: sem graduação perceptível.', 1);

    const c6 = cat('substancia', 'Substância do conteúdo');
    if (total < 60) add(c6, 'hard', 'Conteúdo praticamente vazio (' + total + ' palavras).');
    else if (total < 250) add(c6, 'warn', 'Material curto (' + total + ' palavras). Verifique se atende à duração pedida.', 3);
    const cc = blocks.find((b) => b.type === 'conceito');
    if (cc && wc(cc.content) < 50) add(c6, 'warn', 'Desenvolvimento conceitual muito curto.', 2);
    const nf = FILLER.filter((f) => strip(allText).includes(f)).length;
    if (nf >= 3) add(c6, 'warn', 'Várias frases genéricas de enchimento detectadas.', 2);
    const seen = new Set(); blocks.forEach((b) => { const k = strip(b.content).slice(0, 120); if (k.length > 40 && seen.has(k)) add(c6, 'warn', 'Conteúdo repetido em "' + b.title + '".', 2); seen.add(k); });

    const c7 = cat('visual', 'Recursos visuais');
    const svgs = blocks.filter((b) => b.svg);
    if (!svgs.length && !m.poster) add(c7, 'warn', 'Nenhum recurso visual (figura SVG ou apostila visual).', 1);
    svgs.forEach((b) => {
      if (DANGEROUS.test(b.svg) || svgFoiAlterado(b.svg)) add(c7, 'hard', 'SVG de "' + b.title + '" contém código não permitido (script/evento/imagem externa).');
      if (!/<title[\s>]/i.test(b.svg)) add(c7, 'warn', 'SVG de "' + b.title + '" sem <title>.', 2);
    });
    if (m.poster) {
      const p = m.poster;
      if (p.sections.length < 4) add(c7, 'warn', 'Apostila visual com menos de 4 seções.', 2);
      const long = p.sections.filter((s) => wc(s.text) > 45).length;
      if (long) add(c7, 'warn', long + ' seção(ões) do pôster com mais de 45 palavras: IA de imagem erra letras em textos longos.', 1);
      const campos = []; (function varre(v, caminho) {
        if (typeof v === 'string') { if (temMarcador(v)) campos.push('poster.' + caminho + ' ' + marcadorTrecho(v)); }
        else if (Array.isArray(v)) v.forEach((x, i) => varre(x, caminho + '[' + i + ']'));
        else if (v && typeof v === 'object') Object.keys(v).forEach((k) => varre(v[k], caminho ? caminho + '.' + k : k));
      })(p, '');
      if (campos.length) add(c7, 'hard', 'Apostila visual com campos ainda não preenchidos: ' + campos.slice(0, 5).join('; ') + '.');
    }

    const c8 = cat('acessibilidade', 'Acessibilidade');
    if (!has('acessibilidade')) add(c8, 'warn', 'Sem bloco de estratégias de acessibilidade.', 3);
    svgs.forEach((b) => { if (!/<desc[\s>]/i.test(b.svg)) add(c8, 'warn', 'SVG de "' + b.title + '" sem <desc> (descrição para leitor de tela).', 1); });
    if (m.poster && m.poster.theme === 'alegre') add(c8, 'info', 'Para impressão econômica e baixa fadiga visual, o tema "Suave" pode ser mais indicado.', 0);

    const c9 = cat('editorial', 'Qualidade editorial');
    if (!m.title || !m.discipline || !m.level) add(c9, 'warn', 'Faltam título, disciplina ou etapa de ensino.', 2);
    blocks.forEach((b) => {
      if (!b.content.trim() && !b.svg) add(c9, 'warn', 'Bloco "' + b.title + '" está vazio.', 2);
      if (wc(b.content) > 200 && !/\n\s*\n|^#{1,4}\s/m.test(b.content)) add(c9, 'warn', 'Bloco "' + b.title + '" é um parágrafo único muito longo.', 1);
    });

    if (CATALOGO) {
      blocks.forEach((b) => {
        const c = CATALOGO.citados(b.content);
        if (c.invalidos.length) add(c9, 'warn', 'Bloco "' + b.title + '" indica módulo do MathLab que não existe: ' + c.invalidos.join(', ') + '.', 2);
      });
    }

    const c10 = cat('honestidade', 'Completude e honestidade');
    if (!m.limitations.length) add(c10, 'warn', 'Nenhuma limitação declarada.', 3);
    if (m.meta.generatedBy === 'offline-scaffold') add(c10, 'warn', 'Estrutura gerada sem IA: é um esqueleto, não conteúdo final.', 3);
    if (['skill', 'gemini'].includes(m.meta.generatedBy)) add(c10, 'info', 'Conteúdo gerado por IA: revisão docente obrigatória antes do uso.', 0);
    if (m.references.some((r) => !r.verified && r.accessLevel !== 'nao-verificado')) add(c10, 'warn', 'Há referências com nível de acesso declarado, mas sem verificação marcada.', 2);

    const hard = []; const soft = [];
    cats.forEach((c) => c.findings.forEach((f) => { if (f.sev === 'hard') hard.push({ cat: c.name, msg: f.msg }); else if (f.sev === 'warn') soft.push({ cat: c.name, msg: f.msg }); }));
    const totalScore = Math.round((cats.reduce((a, c) => a + c.score, 0) / cats.length) * 10);
    const level = hard.length ? 'Reprovado: falha grave' : totalScore < 60 ? 'Rascunho' : totalScore < 80 ? 'Em revisão' : 'Pronto para revisão docente';
    return { score: totalScore, level, hard, soft, categories: cats, words: total,
      note: 'Auditoria automática por regras. Não substitui a revisão científica e pedagógica do professor.' };
  }

  /* ---------- reparo: pedir ao Gem só o que falta, e aplicar só isso ---------- */
  const REPAIR_SCHEMA = 'mathlab.repair/1';

  // Reúne os problemas que valem um pedido de correção: avisos de importação e achados graves ou de atenção da auditoria.
  function problemasParaReparo(m, avisos) {
    const out = [];
    (avisos || []).forEach((w) => out.push({ origem: 'importação', texto: String(w) }));
    const a = audit(m);
    a.categories.forEach((c) => c.findings.forEach((f) => { if (f.sev === 'hard' || f.sev === 'warn') out.push({ origem: c.name, gravidade: f.sev === 'hard' ? 'grave' : 'atenção', texto: f.msg }); }));
    return out;
  }

  function buildRepairPrompt(m, problemas) {
    m = normalize(m);
    const ps = Array.isArray(problemas) ? problemas : problemasParaReparo(m);
    if (!ps.length) return { ok: false, error: 'Não há problemas para corrigir.' };
    const indice = m.blocks.map((b) => '- id "' + b.id + '" | ' + b.type + ' | ' + b.title).join('\n');
    const citados = []; ps.forEach((p) => { String(p.texto).replace(/id "([^"]+)"/g, (_, id) => { if (!citados.includes(id)) citados.push(id); return ''; }); });
    const trechos = citados.map((id) => m.blocks.find((b) => b.id === id)).filter(Boolean).map((b) => JSON.stringify({ id: b.id, type: b.type, title: b.title, content: String(b.content).slice(0, 4000), callout: b.callout || null }, null, 1));
    const conteudo = trechos.length ? ['', 'CONTEÚDO ATUAL DOS BLOCOS CITADOS (é este texto que foi conferido; trabalhe sobre ele, não sobre outra versão):', trechos.join('\n'), ''] : [];
    const lista = ps.map((p, i) => (i + 1) + '. [' + p.origem + (p.gravidade ? ', ' + p.gravidade : '') + '] ' + p.texto).join('\n');
    const texto = [
      'Você gerou o material "' + m.title + '" (' + m.discipline + ', ' + m.level + '). A conferência encontrou os pontos abaixo.',
      '',
      'PROBLEMAS:', lista, '',
      'BLOCOS DO MATERIAL (use estes ids):', indice, ''].concat(conteudo, [
      'O que fazer:',
      '1. Corrija SOMENTE o que os problemas apontam. Não reescreva blocos que não precisam de mudança.',
      '2. Responda com UM bloco de código JSON no formato ' + REPAIR_SCHEMA + ': {"schema":"' + REPAIR_SCHEMA + '","blocks":[{"id":"<id existente>","type":"...","title":"...","content":"...","callout":null}],"limitations":["..."],"notes":"o que mudou e por quê"}.',
      '3. Em "blocks" envie só os blocos que mudaram, com o MESMO id e o conteúdo completo do bloco.',
      '4. Não invente referências, números de página, DOI ou fontes. Se não puder sustentar uma afirmação, diga em "limitations" ou reescreva a afirmação de forma que o material possa sustentar.',
      '5. Não inclua "revisao", validação, aprovação nem estado editorial: isso é do professor, no site.',
      '6. Sem texto antes nem depois do JSON.',
      '7. Este pedido já traz o relatório, os ids e o texto atual dos blocos citados: é tudo de que você precisa. Não peça o JSON completo nem outra exportação, e não compare com outra versão: se um trecho citado acima já estiver correto, devolva o bloco com a correção mínima possível e explique em "notes".',
    ]).join('\n');
    return { ok: true, texto, total: ps.length };
  }

  // Aplica a resposta do Gem sobre o material, bloco a bloco. Não toca em nada que não esteja no pedido de reparo.
  function applyRepair(m, text) {
    m = normalize(m);
    const r = parseModelJson(text); if (!r.ok) return r;
    const d = r.data; const warnings = [];
    if (d.schema !== REPAIR_SCHEMA) return { ok: false, error: 'A resposta não é um reparo (esperado "' + REPAIR_SCHEMA + '"). Peça ao Gem para responder no formato do pedido.' };
    if (!Array.isArray(d.blocks) || !d.blocks.length) return { ok: false, error: 'O reparo não traz nenhum bloco em "blocks".' };
    const novo = clone(m); const trocados = [];
    d.blocks.forEach((b) => {
      if (!b || typeof b !== 'object' || !b.id) { warnings.push('Ignorei um item de "blocks" sem id.'); return; }
      const i = novo.blocks.findIndex((x) => x.id === b.id);
      if (i < 0) { warnings.push('Ignorei o bloco "' + b.id + '": não existe no material. Reparo só altera blocos existentes.'); return; }
      if (!String(b.content || '').trim()) { warnings.push('Ignorei o bloco "' + b.id + '": veio sem conteúdo.'); return; }
      const ant = novo.blocks[i];
      const nb = normalize({ blocks: [Object.assign({}, ant, b)] }).blocks[0];
      nb.id = ant.id;
      if (!b.svg) nb.svg = ant.svg;
      if (!b.gancho && ant.gancho) nb.gancho = ant.gancho;
      if (nb.gancho && nb.gancho.status === 'aprovado' && !(ant.gancho && ant.gancho.status === 'aprovado')) nb.gancho.status = 'rascunho';
      novo.blocks[i] = nb; trocados.push(ant.id);
    });
    if (!trocados.length) return { ok: false, error: 'Nenhum bloco do reparo pôde ser aplicado.', warnings };
    if (Array.isArray(d.limitations)) {
      const novas = d.limitations.map(String).map((x) => x.trim()).filter((x) => x && !novo.limitations.includes(x));
      if (novas.length) novo.limitations = novo.limitations.concat(novas);
    }
    ['revisao', 'references', 'claims', 'calculations', 'provenance', 'poster', 'title'].forEach((k) => { if (k in d) warnings.push('Ignorei "' + k + '" na resposta: o reparo só altera blocos e limitações.'); });
    novo.meta = Object.assign({}, novo.meta, { lastRepairAt: new Date().toISOString() });
    return { ok: true, material: novo, changed: trocados, warnings, notes: String(d.notes || '') };
  }

  /* ---------- plano aprovado (blueprint) e produção por unidade ---------- */
  const BLUEPRINT_SCHEMA = 'mathlab.blueprint/1';
  const UNIT_SCHEMA = 'mathlab.unit/1';
  const ATOR_AUTOMATICO = /^(ia|ai|llm|auto|automatico|automático|sistema|bot|gemini|chatgpt|claude|gem)$/i;

  function buildBlueprintRequest(r) {
    r = r || {};
    const mrdRefs = Array.isArray(r.mrdReferencias) ? r.mrdReferencias : [];
    const cruz = r.mrdCruzamento || null;
    const mrdBlock = [];
    if (mrdRefs.length) {
      mrdBlock.push('');
      mrdBlock.push('REFERÊNCIAS SELECIONADAS NA BIBLIOTECA MRD (versão: ' + (r.mrdVersion || 'não informada') + '; somente metadados, sem inventar páginas ou trechos):');
      mrdRefs.forEach((ref) => {
        const pags = ref.pages && ref.pages.start != null ? ('p. ' + ref.pages.start + (ref.pages.end != null && ref.pages.end !== ref.pages.start ? ' a ' + ref.pages.end : '')) : 'páginas não informadas';
        const habs = Array.isArray(ref.declaredSkills) && ref.declaredSkills.length ? ref.declaredSkills.join(', ') : 'sem habilidade BNCC declarada';
        mrdBlock.push('- Obra: ' + (ref.title || ref.workId) + ' | Volume: ' + (ref.volume || 'não informado') + ' | Seção: ' + (ref.sectionTitle || 'obra completa') + ' | ' + pags + ' | BNCC: ' + habs);
      });
      if (cruz && Array.isArray(cruz.divergenciasSequencia) && cruz.divergenciasSequencia.length) {
        mrdBlock.push('DIVERGÊNCIAS DE SEQUÊNCIA/BIMESTRE NA MRD (registrar em limitations se não resolvidas): ' + cruz.divergenciasSequencia.join(' ; '));
      }
      if (cruz && Array.isArray(cruz.objetivosSemSecao) && cruz.objetivosSemSecao.length) {
        mrdBlock.push('LACUNAS SEM SEÇÃO CORRESPONDENTE NA MRD: ' + cruz.objetivosSemSecao.map((x) => x.codigoObjetivo).join(', '));
      }
    }
    return [
      'Monte o PLANO (não o material) de uma apostila. Ainda não escreva o conteúdo das aulas.',
      'Disciplina: ' + (r.discipline || '[informe]'), 'Etapa: ' + (r.level || '[informe]'), 'Tema: ' + (r.topic || '[informe]'), 'Duração: ' + (r.duration || '[informe]'),
      r.objectives ? 'Objetivos desejados: ' + r.objectives : null,
      ...mrdBlock,
      '',
      'Responda SOMENTE com um bloco de código JSON no formato ' + BLUEPRINT_SCHEMA + ':',
      '{"schema":"' + BLUEPRINT_SCHEMA + '","title":"","discipline":"","level":"","topic":"","duration":"","epistemicType":"formal|empirica|interpretativa|historica|linguistica|pratica|geral","objectives":["..."],',
      ' "units":[{"id":"u1","title":"","goal":"o que o estudante deve conseguir ao fim da unidade","blockTypes":["conceito","exemplo","atividade"],"mustCover":["tópicos obrigatórios"],"dependsOn":[]}],',
      ' "limitations":["o que este plano não cobre"]}',
      'Regras: de 2 a 8 unidades, ids curtos sem espaço (u1, u2...), ordem didática, cada unidade com objetivo verificável. Não inclua aprovação nem validação: quem aprova o plano é o professor, no site.',
    ].filter((x) => x !== null).join('\n');
  }

  function canonicalValBp(val) {
    if (Array.isArray(val)) return val.map(canonicalValBp);
    if (val && typeof val === 'object') {
      const out = {};
      for (const k of Object.keys(val).sort()) {
        if (val[k] !== undefined) out[k] = canonicalValBp(val[k]);
      }
      return out;
    }
    return val;
  }

  function canonicalJsonPlano(val) {
    return JSON.stringify(canonicalValBp(val));
  }

  function deepFreezeBp(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    Object.freeze(obj);
    for (const k of Object.keys(obj)) {
      if (obj[k] && typeof obj[k] === 'object' && !Object.isFrozen(obj[k])) deepFreezeBp(obj[k]);
    }
    return obj;
  }

  /* Fingerprint síncrono determinístico (FNV-1a 64 bits) - sem garantia criptográfica */
  function hashDeterministico64(obj) {
    const base = canonicalJsonPlano(obj || {});
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < base.length; i++) {
      const c = base.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= c + (i & 255);
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return 'fnv64-' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  function normalizarContextoBlueprint(ctx) {
    const c = ctx && typeof ctx === 'object' ? ctx : {};
    const refs = Array.isArray(c.mrdReferencias)
      ? c.mrdReferencias.map((r) => ({
          workId: r.workId || null,
          title: r.title || null,
          publisher: r.publisher || null,
          bibliographicReference: r.bibliographicReference || null,
          volume: r.volume || null,
          sectionTitle: r.sectionTitle || null,
          pages: r.pages ? { start: r.pages.start ?? null, end: r.pages.end ?? null } : null,
          bimestreDeclarado: r.bimestreDeclarado ?? null,
          declaredSkills: Array.isArray(r.declaredSkills) ? r.declaredSkills.slice() : []
        }))
      : [];
    const objs = Array.isArray(c.objetivos)
      ? c.objetivos.map((o) => ({ id: o.id || null, bnccCodigos: Array.isArray(o.bnccCodigos) ? o.bnccCodigos.slice() : [] }))
      : [];
    return {
      ano: c.ano != null && c.ano !== '' ? Number(c.ano) : null,
      bimestre: c.bimestre != null && c.bimestre !== '' ? Number(c.bimestre) : null,
      versaoCurricular: typeof c.versaoCurricular === 'string' ? c.versaoCurricular.trim() : null,
      objetivos: objs,
      mrdVersion: c.mrdVersion || null,
      mrdHash: c.mrdHash || null,
      mrdHashAlgorithm: c.mrdHashAlgorithm || null,
      mrdIsCryptographic: Boolean(c.mrdIsCryptographic),
      mrdReferencias: refs,
      configuracoes: c.configuracoes ? canonicalValBp(c.configuracoes) : null
    };
  }

  function hashBlueprintContexto(ctx) {
    if (!ctx || typeof ctx !== 'object') return '';
    return hashDeterministico64(normalizarContextoBlueprint(ctx));
  }

  function hashBlueprint(bp) {
    const b = bp && typeof bp === 'object' ? bp : {};
    return hashDeterministico64({
      schema: b.schema || BLUEPRINT_SCHEMA,
      id: b.id || '',
      title: b.title || '',
      discipline: b.discipline || '',
      level: b.level || '',
      topic: b.topic || '',
      duration: b.duration || '',
      epistemicType: b.epistemicType || '',
      objectives: Array.isArray(b.objectives) ? b.objectives : [],
      units: (Array.isArray(b.units) ? b.units : []).map((u) => ({
        id: u.id, title: u.title, goal: u.goal, blockTypes: u.blockTypes, mustCover: u.mustCover, dependsOn: u.dependsOn
      })),
      limitations: Array.isArray(b.limitations) ? b.limitations : []
    });
  }

  function normalizeBlueprint(o) {
    o = o && typeof o === 'object' ? o : {};
    const arr = (x) => (Array.isArray(x) ? x.map(String).map((t) => t.trim()).filter(Boolean) : []);
    const seen = new Set();
    const units = (Array.isArray(o.units) ? o.units : []).filter((u) => u && typeof u === 'object').map((u, i) => {
      let id = String(u.id || 'u' + (i + 1)).trim().replace(/\s+/g, '_'); if (seen.has(id)) id = id + '_' + (i + 1); seen.add(id);
      return { id, title: String(u.title || '').trim(), goal: String(u.goal || '').trim(), blockTypes: arr(u.blockTypes).filter((t) => BLOCK_TYPES[t]), mustCover: arr(u.mustCover), dependsOn: arr(u.dependsOn) };
    });
    return {
      schema: BLUEPRINT_SCHEMA, id: String(o.id || uid('plano')), title: String(o.title || o.topic || '').trim(), discipline: String(o.discipline || '').trim(), level: String(o.level || '').trim(),
      topic: String(o.topic || '').trim(), duration: String(o.duration || '').trim(), epistemicType: EPISTEMIC[o.epistemicType] ? o.epistemicType : detectType(o.discipline),
      objectives: arr(o.objectives), units, limitations: arr(o.limitations),
      aprovacao: { aprovado: false, aprovadoPor: '', data: '', aprovadoEm: '', hash: '', contextHash: '', snapshotHash: '', hashAlgorithm: '' }, snapshotAprovado: null, progress: {}, material: null,
    };
  }

  function importBlueprint(text) {
    const r = parseModelJson(text); if (!r.ok) return r;
    const d = r.data; const warnings = [];
    if (d.schema !== BLUEPRINT_SCHEMA) return { ok: false, error: 'A resposta não é um plano (esperado "' + BLUEPRINT_SCHEMA + '"). Peça ao Gem para responder no formato do pedido.' };
    const bp = normalizeBlueprint(d);
    if (!bp.units.length) return { ok: false, error: 'O plano não tem unidades.' };
    if (bp.units.length > 8) warnings.push('O plano tem ' + bp.units.length + ' unidades; o pedido era de no máximo 8. Confira se não está grande demais.');
    if (bp.units.some((u) => !u.title || !u.goal)) warnings.push('Há unidades sem título ou sem objetivo. Complete antes de aprovar.');
    const ids = new Set(bp.units.map((u) => u.id));
    bp.units.forEach((u) => { const ruins = u.dependsOn.filter((x) => !ids.has(x)); if (ruins.length) { warnings.push('A unidade "' + u.id + '" depende de ids que não existem (' + ruins.join(', ') + '). Ignorei.'); u.dependsOn = u.dependsOn.filter((x) => ids.has(x)); } });
    if (d.aprovacao && d.aprovacao.aprovado === true) warnings.push('O JSON trazia o plano marcado como aprovado. Ignorei: só o professor aprova, aqui no site.');
    if (Array.isArray(d.units) && d.units.some((u) => u && u.blockTypes && arr2(u.blockTypes).some((t) => !BLOCK_TYPES[t]))) warnings.push('Alguns tipos de bloco do plano não existem e foram removidos.');
    return { ok: true, blueprint: bp, warnings };
    function arr2(x) { return Array.isArray(x) ? x : []; }
  }

  function validarContextoCurricularBlueprint(ctx) {
    if (!ctx || typeof ctx !== 'object' || Array.isArray(ctx)) {
      return { ok: false, error: 'Contexto curricular ausente ou nulo. Informe ano, bimestre, versão curricular e objetivos válidos.' };
    }
    if (ctx.contextoCompleto !== true) {
      return { ok: false, error: 'Contexto curricular incompleto: ' + (ctx.contextoMotivo || 'contextoCompleto deve ser verdadeiro.') };
    }
    const ano = Number(ctx.ano);
    if (!Number.isInteger(ano) || ano < 1 || ano > 12) {
      return { ok: false, error: 'Ano escolar ausente ou inválido no contexto curricular.' };
    }
    const bim = Number(ctx.bimestre);
    if (!Number.isInteger(bim) || bim < 1 || bim > 4) {
      return { ok: false, error: 'Bimestre ausente ou inválido no contexto curricular (esperado 1 a 4).' };
    }
    if (typeof ctx.versaoCurricular !== 'string' || !ctx.versaoCurricular.trim()) {
      return { ok: false, error: 'Versão curricular ausente no contexto curricular.' };
    }
    if (!Array.isArray(ctx.objetivos) || !ctx.objetivos.length || !ctx.objetivos.every((o) => o && typeof o === 'object' && String(o.id || '').trim())) {
      return { ok: false, error: 'Objetivos curriculares vazios ou inválidos no contexto curricular.' };
    }
    return { ok: true };
  }

  function estadoBlueprint(bp, currentCtx) {
    const a = (bp && bp.aprovacao) || {};
    const completa = a.aprovado === true && String(a.aprovadoPor || '').trim() && String(a.data || '').trim();
    if (!completa) return { aprovado: false, desatualizado: false, adulterado: false, texto: 'Plano aguardando aprovação do professor' };
    if (a.hash !== hashBlueprint(bp)) return { aprovado: false, desatualizado: true, adulterado: false, texto: 'Aprovação desatualizada: o plano mudou depois de aprovado' };
    const snap = bp && bp.snapshotAprovado;
    if (!snap || typeof snap !== 'object' || Array.isArray(snap)) {
      return { aprovado: false, desatualizado: true, adulterado: false, texto: 'Aprovação inválida: snapshot de aprovação ausente. Aprove o plano novamente.' };
    }
    if (snap.schema !== 'mathlab.blueprint-snapshot/1' || !snap.plano || typeof snap.plano !== 'object' || !snap.blueprintHash || !snap.snapshotHash || !a.snapshotHash) {
      return { aprovado: false, desatualizado: true, adulterado: true, texto: 'Aprovação inválida: snapshot de aprovação incompleto. Aprove o plano novamente.' };
    }
    if (snap.blueprintHash !== a.hash || hashBlueprint(snap.plano) !== a.hash) {
      return { aprovado: false, desatualizado: true, adulterado: true, texto: 'Snapshot de aprovação adulterado: o plano congelado diverge do hash aprovado' };
    }
    if (typeof snap.planId !== 'string' || !snap.planId.trim() || snap.planId !== bp.id || snap.aprovadoPor !== a.aprovadoPor || snap.data !== a.data) {
      return { aprovado: false, desatualizado: true, adulterado: true, texto: 'Snapshot de aprovação sem identidade válida ou incompatível com a autoria do plano' };
    }
    const semHash = Object.assign({}, snap);
    delete semHash.snapshotHash;
    if (snap.snapshotHash !== a.snapshotHash || hashDeterministico64(semHash) !== a.snapshotHash) {
      return { aprovado: false, desatualizado: true, adulterado: true, texto: 'Snapshot de aprovação adulterado: integridade dos metadados violada' };
    }
    const snapAno = Number(snap.ano), snapBim = Number(snap.bimestre);
    if (!Number.isInteger(snapAno) || snapAno < 1 || snapAno > 12 || !Number.isInteger(snapBim) || snapBim < 1 || snapBim > 4 ||
        typeof snap.versaoCurricular !== 'string' || !snap.versaoCurricular.trim() ||
        !Array.isArray(snap.objetivosCurriculares) || !snap.objetivosCurriculares.length) {
      return { aprovado: false, desatualizado: true, adulterado: true, texto: 'Snapshot de aprovação sem contexto curricular válido (ano, bimestre, versão ou objetivos).' };
    }
    const ctxChk = validarContextoCurricularBlueprint(currentCtx);
    if (!ctxChk.ok) {
      return { aprovado: false, desatualizado: true, adulterado: false, texto: ctxChk.error };
    }
    if (a.contextHash !== hashBlueprintContexto(currentCtx)) {
      return { aprovado: false, desatualizado: true, adulterado: false, texto: 'Aprovação desatualizada: contexto MRD ou curricular mudou após aprovação' };
    }
    return { aprovado: true, desatualizado: false, adulterado: false, texto: 'Plano aprovado por ' + String(a.aprovadoPor).trim() + ' em ' + fmtData(a.data) };
  }

  // Aprovar é ação humana explícita: exige nome de pessoa, data e contexto curricular completo. Nome de ferramenta ou de IA é recusado.
  function approveBlueprint(bp, nome, dataISO, ctxOpts) {
    nome = String(nome || '').trim();
    if (!nome) return { ok: false, error: 'Informe quem está aprovando o plano.' };
    if (ATOR_AUTOMATICO.test(nome)) return { ok: false, error: 'A aprovação precisa ser de uma pessoa, não de "' + nome + '".' };
    if (!bp.units.length) return { ok: false, error: 'O plano não tem unidades.' };
    if (bp.units.some((u) => !u.title || !u.goal)) return { ok: false, error: 'Há unidades sem título ou sem objetivo. Complete antes de aprovar.' };
    const ctxChk = validarContextoCurricularBlueprint(ctxOpts);
    if (!ctxChk.ok) return { ok: false, error: ctxChk.error };
    const ctx = ctxOpts;
    const novo = clone(bp);
    const normCtx = normalizarContextoBlueprint(ctx);
    const ctxHash = hashDeterministico64(normCtx);
    const dataAprov = String(dataISO || new Date().toISOString().slice(0, 10));
    const aprovadoEm = new Date().toISOString();
    const bpHash = hashBlueprint(novo);
    const mrdRefs = Array.isArray(normCtx.mrdReferencias) ? clone(normCtx.mrdReferencias) : [];
    const hashAlgorithm = 'FNV-1a-64 (sincrono deterministico, sem garantia criptografica)';
    const snapshotBase = {
      schema: 'mathlab.blueprint-snapshot/1',
      planId: novo.id,
      versaoPlano: (novo.aprovacao && Number(novo.aprovacao.versaoPlano) ? Number(novo.aprovacao.versaoPlano) + 1 : 1),
      plano: clone(novo),
      aprovadoPor: nome,
      data: dataAprov,
      aprovadoEm,
      blueprintHash: bpHash,
      contextHash: ctxHash,
      hashAlgorithm,
      ano: normCtx.ano,
      bimestre: normCtx.bimestre,
      versaoCurricular: normCtx.versaoCurricular,
      objetivosCurriculares: clone(normCtx.objetivos),
      mrdVersion: normCtx.mrdVersion,
      mrdHash: normCtx.mrdHash,
      mrdHashAlgorithm: normCtx.mrdHashAlgorithm,
      mrdIsCryptographic: normCtx.mrdIsCryptographic,
      mrdReferencias: mrdRefs,
      obrasESecoesIds: mrdRefs.map((r) => ({ workId: r.workId, sectionTitle: r.sectionTitle })),
      volumesEPaginas: mrdRefs.map((r) => ({ workId: r.workId, volume: r.volume, pages: r.pages })),
      habilidadesDeclaradas: Array.from(new Set(mrdRefs.flatMap((r) => r.declaredSkills || []))),
      evidenciasELimitacoes: {
        limitations: Array.isArray(novo.limitations) ? novo.limitations.slice() : [],
        divergenciasSequencia: ctx.mrdCruzamento && Array.isArray(ctx.mrdCruzamento.divergenciasSequencia) ? ctx.mrdCruzamento.divergenciasSequencia.slice() : [],
        metadadosAusentes: ctx.mrdCruzamento && Array.isArray(ctx.mrdCruzamento.metadadosAusentes) ? clone(ctx.mrdCruzamento.metadadosAusentes) : []
      },
      cruzamentoMrd: ctx.mrdCruzamento ? clone(ctx.mrdCruzamento) : null,
      classificacoesEpistemologicas: ctx.mrdCruzamento && Array.isArray(ctx.mrdCruzamento.porObjetivo)
        ? ctx.mrdCruzamento.porObjetivo.map((po) => ({ codigoObjetivo: po.codigoObjetivo, melhorClassificacao: po.melhorClassificacao }))
        : [],
      configuracoes: Object.assign({ duration: novo.duration || '', epistemicType: novo.epistemicType || '' }, normCtx.configuracoes || {})
    };
    const snapshotHash = hashDeterministico64(snapshotBase);
    const snapshotAprovado = Object.assign({}, snapshotBase, { snapshotHash });
    deepFreezeBp(snapshotAprovado);
    novo.aprovacao = {
      aprovado: true,
      aprovadoPor: nome,
      data: dataAprov,
      aprovadoEm,
      versaoPlano: snapshotBase.versaoPlano,
      hash: bpHash,
      contextHash: ctxHash,
      snapshotHash,
      hashAlgorithm
    };
    novo.snapshotAprovado = snapshotAprovado;
    return { ok: true, blueprint: novo };
  }

  function proximaUnidade(bp) {
    return (bp.units || []).find((u) => !(bp.progress || {})[u.id]) || null;
  }

  /* Estado acumulado: tudo o que as unidades anteriores já ensinaram, sem repetição e com teto, para o pedido da próxima.
     Termos, notação e pressupostos vêm de forNextUnit de cada unidade; "usados" são os títulos de exemplos e atividades já escritos. */
  const LIM_ACUM = { terms: 24, notation: 12, assumed: 16, usados: 12 };
  function estadoAcumulado(bp, ate) {
    const nk = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    const out = { terms: [], notation: [], assumed: [], usados: [], origem: {} };
    const maps = { terms: new Map(), notation: new Map(), assumed: new Map() };
    (bp.units || []).slice(0, Math.max(0, ate)).forEach((u) => {
      const f = ((bp.progress || {})[u.id] || {}).forNext || {};
      Object.keys(maps).forEach((c) => (f[c] || []).forEach((t) => { const k = nk(t); if (!k) return; maps[c].delete(k); maps[c].set(k, t); if (c === 'terms' && !(k in out.origem)) out.origem[k] = u.id; }));
      const mat = bp.material && bp.material.blocks || [];
      mat.filter((b) => String(b.id || '').indexOf(u.id + '_b') === 0 && /^(exemplo|atividade|exercicios)$/.test(b.type)).forEach((b) => out.usados.push(b.title));
    });
    Object.keys(maps).forEach((c) => { out[c] = [...maps[c].values()].slice(-LIM_ACUM[c]); });
    out.usados = out.usados.filter((t, i, a) => t && a.indexOf(t) === i).slice(-LIM_ACUM.usados);
    return out;
  }

  function buildUnitRequest(bp, currentCtx) {
    const e = estadoBlueprint(bp, currentCtx);
    if (!e.aprovado) return { ok: false, error: e.desatualizado ? (e.texto + '. Aprove de novo.') : 'Aprove o plano antes de gerar unidades.' };
    const u = proximaUnidade(bp);
    if (!u) return { ok: false, error: 'Todas as unidades já foram geradas.' };
    const i = bp.units.indexOf(u);
    const ac = i > 0 ? estadoAcumulado(bp, i) : null;
    const snap = bp.snapshotAprovado || {};
    const mrdRefs = Array.isArray(snap.mrdReferencias) ? snap.mrdReferencias : [];
    const mrdLinhas = mrdRefs.length
      ? ['Referências MRD congeladas na aprovação (use apenas metadados autorizados; não invente páginas):',
        ...mrdRefs.map((r) => '- ' + (r.title || r.workId) + (r.sectionTitle ? ' / ' + r.sectionTitle : '') + (r.volume ? ' (' + r.volume + ')' : ''))]
      : [];
    const carry = ac && (ac.terms.length || ac.notation.length || ac.assumed.length || ac.usados.length)
      ? ['Estado acumulado das unidades 1 a ' + i + ' (use exatamente estes termos e notações; não redefina o que já foi ensinado):',
        ac.terms.length ? 'Termos já definidos: ' + ac.terms.join('; ') : null,
        ac.notation.length ? 'Notação adotada: ' + ac.notation.join('; ') : null,
        ac.assumed.length ? 'Já ensinado (pode pressupor): ' + ac.assumed.join('; ') : null,
        ac.usados.length ? 'Exemplos e atividades já usados (traga outros): ' + ac.usados.join('; ') : null].filter((x) => x !== null)
      : [];
    const texto = [
      'Escreva SOMENTE a unidade ' + (i + 1) + ' de ' + bp.units.length + ' do plano aprovado "' + bp.title + '" (' + bp.discipline + ', ' + bp.level + ').',
      'Unidade "' + u.id + '": ' + u.title, 'Objetivo: ' + u.goal,
      u.mustCover.length ? 'Cobrir obrigatoriamente: ' + u.mustCover.join('; ') : null,
      u.blockTypes.length ? 'Tipos de bloco previstos: ' + u.blockTypes.join(', ') : null,
      'Plano completo, só para você saber o lugar desta unidade (NÃO escreva as outras): ' + bp.units.map((x, k) => (k + 1) + '. ' + x.title).join(' | '),
      ...mrdLinhas,
      ...carry, '',
      'Responda SOMENTE com um bloco de código JSON no formato ' + UNIT_SCHEMA + ':',
      '{"schema":"' + UNIT_SCHEMA + '","unitId":"' + u.id + '","blocks":[{"type":"conceito","title":"","content":"","callout":null}],"forNextUnit":{"terms":["termos definidos aqui"],"notation":["notação adotada"],"assumed":["o que já foi ensinado"]},"limitations":[]}',
      'Regras: não invente referências nem fontes; não inclua revisão nem aprovação; não repita conteúdo de outras unidades.',
    ].filter((x) => x !== null).join('\n');
    return { ok: true, texto, unitId: u.id };
  }

  function applyUnit(bp, text, currentCtx) {
    const e = estadoBlueprint(bp, currentCtx);
    if (!e.aprovado) return { ok: false, error: e.desatualizado ? (e.texto + '. Aprove de novo.') : 'Aprove o plano antes de aplicar unidades.' };
    const r = parseModelJson(text); if (!r.ok) return r;
    const d = r.data; const warnings = [];
    if (d.schema !== UNIT_SCHEMA) return { ok: false, error: 'A resposta não é uma unidade (esperado "' + UNIT_SCHEMA + '").' };
    const esperada = proximaUnidade(bp);
    if (!esperada) return { ok: false, error: 'Todas as unidades já foram geradas.' };
    if (d.unitId !== esperada.id) return { ok: false, error: 'A resposta é da unidade "' + d.unitId + '", mas a próxima do plano é "' + esperada.id + '". Gere na ordem.' };
    const blocos = (Array.isArray(d.blocks) ? d.blocks : []).filter((b) => b && typeof b === 'object' && String(b.content || '').trim());
    if (!blocos.length) return { ok: false, error: 'A unidade veio sem blocos com conteúdo.' };
    const descartados = (Array.isArray(d.blocks) ? d.blocks.length : 0) - blocos.length;
    if (descartados) warnings.push('Descartei ' + descartados + ' bloco(s) vazios ou inválidos.');
    const iEsp = bp.units.indexOf(esperada), ac = estadoAcumulado(bp, iEsp);
    const nk2 = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    blocos.filter((b) => b.type === 'conceito').forEach((b) => { const o = ac.origem[nk2(b.title)]; if (o) warnings.push('O conceito "' + String(b.title).trim() + '" já foi definido na unidade ' + o + '. Confira se a unidade ' + esperada.id + ' não repete a definição.'); });
    const novo = clone(bp);
    const snap = novo.snapshotAprovado || {};
    const mrdRefs = Array.isArray(snap.mrdReferencias) ? clone(snap.mrdReferencias) : [];
    if (!novo.material) {
      novo.material = normalize({
        title: novo.title, discipline: novo.discipline, level: novo.level, topic: novo.topic,
        duration: novo.duration, epistemicType: novo.epistemicType, objectives: novo.objectives,
        blocks: [],
        meta: {
          generatedBy: 'plano-por-unidades',
          planId: novo.id,
          planSnapshotHash: (novo.aprovacao && novo.aprovacao.hash) || null,
          mrdVersion: snap.mrdVersion || null,
          mrdReferences: mrdRefs
        }
      });
    } else if (mrdRefs.length) {
      novo.material.meta = Object.assign({}, novo.material.meta || {}, { mrdVersion: snap.mrdVersion || null, mrdReferences: mrdRefs });
    }
    const nb = normalize({ blocks: blocos }).blocks.map((b, k) => Object.assign(b, { id: esperada.id + '_b' + (k + 1) }));
    novo.material.blocks = novo.material.blocks.concat(nb);
    if (Array.isArray(d.limitations)) d.limitations.map(String).map((x) => x.trim()).filter((x) => x && !novo.material.limitations.includes(x)).forEach((x) => novo.material.limitations.push(x));
    const fn = d.forNextUnit && typeof d.forNextUnit === 'object' ? d.forNextUnit : {};
    const l = (x) => (Array.isArray(x) ? x.map(String).map((t) => t.trim()).filter(Boolean) : []);
    novo.progress[esperada.id] = { at: new Date().toISOString(), blocks: nb.length, forNext: { terms: l(fn.terms), notation: l(fn.notation), assumed: l(fn.assumed), mrdRefsCount: mrdRefs.length } };
    ['revisao', 'references', 'aprovacao'].forEach((k) => { if (k in d) warnings.push('Ignorei "' + k + '" na resposta: unidades só trazem blocos, passagem adiante e limitações.'); });
    return { ok: true, blueprint: novo, unitId: esperada.id, added: nb.length, warnings, completo: !proximaUnidade(novo) };
  }

  function exportarRastreabilidadeBlueprint(bp) {
    if (!bp || typeof bp !== 'object') return null;
    const snap = bp.snapshotAprovado || {};
    return {
      schema: 'mathlab.rastreabilidade-blueprint/1',
      geradoEm: new Date().toISOString(),
      planId: bp.id,
      titulo: bp.title,
      aprovado: Boolean(bp.aprovacao && bp.aprovacao.aprovado),
      aprovadoPor: (bp.aprovacao && bp.aprovacao.aprovadoPor) || null,
      blueprintHash: (bp.aprovacao && bp.aprovacao.hash) || hashBlueprint(bp),
      contextHash: (bp.aprovacao && bp.aprovacao.contextHash) || null,
      mrdVersion: snap.mrdVersion || null,
      mrdReferences: Array.isArray(snap.mrdReferencias) ? clone(snap.mrdReferencias) : [],
      unidades: (bp.units || []).map((u) => ({
        id: u.id,
        title: u.title,
        goal: u.goal,
        gerada: Boolean(bp.progress && bp.progress[u.id]),
        blocos: (bp.progress && bp.progress[u.id] && bp.progress[u.id].blocks) || 0
      }))
    };
  }

  /* ---------- exportação ---------- */
  function toMarkdown(m) {
    m = normalize(m);
    const o = ['# ' + m.title, '', '**Disciplina:** ' + m.discipline + '  ', '**Etapa:** ' + m.level + '  ', '**Duração:** ' + m.duration, ''];
    if (m.objectives.length) o.push('## Objetivos de aprendizagem', '', ...m.objectives.map((x) => '- ' + x), '');
    if (m.prerequisites.length) o.push('## Conhecimentos prévios', '', ...m.prerequisites.map((x) => '- ' + x), '');
    m.blocks.forEach((b) => { o.push('## ' + b.title, '', b.content, ''); const gm = ganchoMarkdown(b); if (gm) o.push(gm, ''); if (b.callout) o.push('> **' + CALLOUTS[b.callout.kind][0] + '** ' + b.callout.text, ''); if (b.svg) o.push('*[Figura SVG: exporte o arquivo .svg deste recurso]*', ''); });
    if (m.poster) {
      o.push('## Apostila visual', '', '**' + m.poster.title + '**: ' + m.poster.subtitle, '');
      m.poster.sections.forEach((s, i) => o.push((i + 1) + '. **' + s.label + '**: ' + s.text));
      if (m.poster.goldTip) o.push('', '💡 **Dica de ouro:** ' + m.poster.goldTip);
      if (m.poster.didYouKnow) o.push('', '**Você sabia?** ' + m.poster.didYouKnow);
      if (m.poster.attention) o.push('', '⚠️ **Atenção:** ' + m.poster.attention);
      o.push('');
    }
    if (m.references.length) o.push('## Referências', '', ...m.references.map((r) => '- ' + r.authors + ' (' + r.year + '). ' + r.title + '. ' + r.venue + (r.doi ? ' DOI: ' + r.doi : '') + (r.url ? ' ' + r.url : '') + ' [acesso: ' + r.accessLevel + ']'), '');
    if (m.limitations.length) o.push('## Limitações', '', ...m.limitations.map((x) => '- ' + x), '');
    return o.join('\n');
  }

  const DOC_CSS = [
    'body{font-family:"Segoe UI",Arial,sans-serif;color:#1d2433;line-height:1.55;margin:0;background:#eef1f7}',
    '.doc{max-width:820px;margin:0 auto;background:#fff;padding:36px 44px}',
    '.doc h1{color:#14264f;border-bottom:4px solid #f2b705;padding-bottom:8px;margin-top:0}',
    '.meta{color:#55607a;font-size:.92em;margin-bottom:18px}',
    '.sec{border-left:6px solid #14264f;background:#f7f9fd;border-radius:0 10px 10px 0;padding:6px 18px 10px;margin:18px 0;page-break-inside:avoid}',
    '.sec>h2{margin:.5em 0 .3em;font-size:1.2em;color:#14264f}',
    '.b-exemplo{border-color:#22a559;background:#f1faf4}.b-atividade{border-color:#f28a1f;background:#fff7ee}.b-exercicios{border-color:#7a4bd1;background:#f7f3ff}',
    '.b-gabarito{border-color:#1e6fd9;background:#eef5ff}.b-nota{border-color:#d6453d;background:#fff3f2}.b-acessibilidade{border-color:#0e8f8f;background:#effafa}.b-problematizacao{border-color:#f2b705;background:#fffbea}',
    '.math{font-family:Cambria,"Times New Roman",serif;font-style:italic;background:#fff8d6;padding:0 3px;border-radius:3px}',
    '.fig{text-align:center;margin:10px 0}.fig svg{max-width:100%;height:auto}',
    'table{border-collapse:collapse;margin:8px 0}th,td{border:1px solid #b9c3d9;padding:4px 10px}th{background:#e8edf8}',
    'blockquote{border-left:4px solid #f2b705;margin:8px 0;padding:2px 12px;color:#44506b}',
    '.refs li,.lims li{margin:3px 0}',
    '.mlgancho{border:3px solid #f2b705;background:#fffbea;border-radius:12px;padding:12px 16px;margin:12px 0}.mlgancho-tag{font-weight:800;color:#7a5b00;margin:0 0 8px}.mlgancho-pergunta{font-size:1.12em}.mlgancho-fonte{font-size:.88em;color:#55607a}',
    '@page{size:A4;margin:14mm}',
    '@media print{body{background:#fff}.doc{max-width:none;padding:0}.pgbreak{page-break-after:always}}',
  ].join('\n');

  function toHTML(m, o) {
    m = normalize(m); o = o || {};
    const body = [];
    if (m.poster && o.poster !== false) body.push('<div class="pgbreak">' + renderPoster(m.poster, m.author, m.epistemicType) + '</div>');
    if (o.material !== false) {
      body.push('<div class="doc"><h1>' + esc(m.title) + '</h1><div class="meta">' + [m.discipline, m.level, m.duration, m.author].filter(Boolean).map(esc).join(' · ') + '</div>');
      if (m.objectives.length) body.push('<div class="sec b-conceito"><h2>🎯 Objetivos de aprendizagem</h2><ul>' + m.objectives.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul></div>');
      if (m.prerequisites.length) body.push('<div class="sec"><h2>🔑 Conhecimentos prévios</h2><ul>' + m.prerequisites.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul></div>');
      m.blocks.forEach((b) => {
        body.push('<section class="sec b-' + b.type + '"><h2>' + BLOCK_TYPES[b.type][1] + ' ' + esc(b.title) + '</h2>' + renderMarkdown(b.content) + ganchoHtml(b, 'docente') +
          (b.svg ? '<div class="fig">' + sanitizeSvg(b.svg) + '</div>' : '') + renderBlockImageHtml(b.image) + '</section>');
      });
      if (m.references.length) body.push('<div class="sec"><h2>📚 Referências</h2><ul class="refs">' + m.references.map((r) => '<li>' + esc(r.authors) + ' (' + esc(r.year) + '). <em>' + esc(r.title) + '</em>. ' + esc(r.venue) + (r.doi ? ' DOI: ' + esc(r.doi) : '') + ' <small>[acesso: ' + esc(r.accessLevel) + ']</small></li>').join('') + '</ul></div>');
      if (m.limitations.length) body.push('<div class="sec b-nota"><h2>⚠️ Limitações documentais</h2><ul class="lims">' + m.limitations.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul></div>');
      body.push('</div>');
    }
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(m.title) + '</title>' + getLocalFontsStyleTag({ poster: !!(m.poster && o.poster !== false) }) + getKatexStyleTag() + '<style>' + DOC_CSS + '\n' + POSTER_CSS + '</style></head><body>' + body.join('\n') + '</body></html>';
  }

  /* ---------- Apostila completa (capa + miolo em páginas A4) ---------- */
  const BOOK_CSS = [
    '.mlbook{font-family:"Nunito","Segoe UI",Arial,sans-serif;color:#1d2433;background:#e9edf5;padding:14px 0;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.mlbook *{box-sizing:border-box}',
    '.mlpage{position:relative;width:794px;max-width:100%;min-height:1100px;margin:0 auto 16px;padding:24px 32px 56px;background:var(--bg);border-radius:6px;box-shadow:0 2px 10px rgba(20,38,79,.18);overflow:hidden}',
    '.mlpage.mlcover{padding:0;background:transparent;box-shadow:none;min-height:0}',
    '.mlpage.mlcover .mlp,.mlpage.mlcover .mlclean{max-width:none;border-radius:6px;min-height:1100px}',
    '.mlph{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px solid var(--tt);padding-bottom:8px;margin-bottom:14px}',
    '.mlph-left{display:flex;align-items:center;gap:10px}.mlph-left img{height:38px;width:auto;border-radius:6px;object-fit:contain}.mlph-left svg{width:40px;height:auto;flex:0 0 40px}',
    '.mlph b{font-family:"Fredoka","Trebuchet MS",sans-serif;font-size:18px;color:var(--tt);letter-spacing:.2px;line-height:1.1;display:block}',
    '.mlph small{display:block;color:#55607a;font-size:12px;font-weight:700}',
    '.mlph-badge{font-family:"Caveat",cursive;font-size:19px;font-weight:700;color:var(--tt);background:#fff;border:2px solid var(--tt);border-radius:99px;padding:2px 12px;white-space:nowrap}',
    '.mlpf{position:absolute;left:32px;right:32px;bottom:14px;display:flex;justify-content:space-between;font-size:11.5px;color:#55607a;border-top:2px dashed var(--tt);padding-top:6px;font-weight:700}',
    '.mlpf span:last-child{font-family:"Fredoka",sans-serif;font-size:14px;color:var(--tt)}',
    '.mlh2{font-family:"Fredoka","Trebuchet MS",sans-serif;font-size:28px;line-height:1.08;margin:0 0 10px;color:var(--tt);border-left:6px solid var(--ac);padding-left:12px}',
    '.mlsub-hand{font-family:"Caveat","Patrick Hand",cursive;font-size:22px;font-weight:700;color:#2c4a8f;margin:-4px 0 12px}',
    '.mlc{position:relative;background:#fff;border:2.5px solid var(--c);border-radius:14px;padding:38px 18px 14px;margin:22px 0 14px;font-size:14.5px;line-height:1.52;box-shadow:3px 3px 0 rgba(20,38,79,.08)}',
    '.mlfolha{break-inside:avoid;page-break-inside:avoid;width:100%;max-width:100%;margin:14px 0;padding:16px;border:3px solid #14264f;border-radius:16px;background:#fffef7;color:#14264f;box-shadow:4px 4px 0 rgba(20,38,79,.12)}',
    '.mlfolha-tag{margin:0 0 6px;font-size:12px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#8a5a00}',
    '.mlfolha-pergunta{margin:0 0 10px;font-family:"Fredoka","Trebuchet MS",sans-serif;font-size:21px;line-height:1.25;color:#14264f}',
    '.mlfolha-visual{margin:0}.mlfolha-visual svg{display:block;width:100%;height:auto;max-width:100%}',
    '.mlfolha-visual figcaption{font-size:12.5px;line-height:1.4;color:#334155;margin-top:6px}',
    '.mlfolha-passos{margin-top:10px}.mlfolha-passos h5{margin:0 0 4px;font-size:15px}.mlfolha-passos ol{margin:0;padding-left:22px}',
    '.mlfolha-regra,.mlfolha-erro,.mlfolha-desafio{margin:9px 0 0;padding:9px 11px;border-radius:10px;border:2px solid #14264f;background:#fff3c4}',
    '.mlfolha-erro{background:#ffe4e6}.mlfolha-desafio{background:#dcfce7}',
    '.mlfolha-docente{margin-top:10px;padding:10px 12px;border:2px dashed #7c2d12;border-radius:10px;background:#fff7ed}',
    '.mlfolha--pb,.mlfolha--eco{background:#fff;box-shadow:none}.mlfolha--pb .mlfolha-regra,.mlfolha--pb .mlfolha-erro,.mlfolha--pb .mlfolha-desafio,.mlfolha--eco .mlfolha-regra,.mlfolha--eco .mlfolha-erro,.mlfolha--eco .mlfolha-desafio{background:#fff}',
    '.mlfolha--invalida{border-color:#b91c1c;background:#fff1f2}',
    '.mlqr{display:flex;gap:16px;flex-wrap:wrap;margin-top:12px}',
    '.mlqr-item{display:flex;gap:12px;align-items:center;border:2px solid #0D2B5B;border-radius:12px;background:#fffbea;padding:10px 14px;break-inside:avoid;page-break-inside:avoid}',
    '.mlqr-item svg{flex:0 0 auto;border:1.5px solid #0D2B5B;border-radius:6px;background:#fff}',
    '.mlqr-item b{display:block;color:#0D2B5B}.mlqr-url{word-break:break-all;font-weight:700;font-size:12.5px}',
    '.mlqr-plat{display:flex;gap:14px;align-items:center;border:2px solid #0D2B5B;border-radius:14px;background:#0D2B5B;color:#fff;padding:12px 16px;margin-top:12px;break-inside:avoid;page-break-inside:avoid}.mlqr-plat svg{flex:0 0 auto;border-radius:8px;background:#fff}.mlqr-plat b{display:block;color:#F7B500;font-size:15px}.mlqr-plat .mlqr-url{color:#F7B500}.mlqr-plat .mlqr-sub{display:block;font-size:11.5px;color:#dbe6ff;margin-top:4px}',
    '.mlc-tag{position:absolute;top:-3px;left:-3px;display:flex;align-items:center;gap:7px;background:var(--c);color:#fff;border-radius:14px 12px 12px 0;padding:4px 14px 4px 7px;font-family:"Fredoka","Trebuchet MS",sans-serif;font-weight:700;font-size:15px;max-width:94%}',
    '.mlc-num{display:inline-flex;flex:0 0 24px;width:24px;height:24px;border-radius:50%;background:#fff;color:var(--c);align-items:center;justify-content:center;font-size:14px}',
    '.mlc-ped{display:inline-block;margin:0 0 8px;padding:2px 10px;border-radius:99px;background:#f3f6fc;border:1.5px solid var(--c);color:var(--c);font-size:11.5px;font-weight:800;letter-spacing:.2px}',
    '.mlc h3,.mlc h4,.mlc h5,.mlc h6{font-family:"Fredoka","Trebuchet MS",sans-serif;font-size:15.5px;color:var(--c);margin:12px 0 4px;font-weight:700}',
    '.mlc p{margin:6px 0}.mlc ul,.mlc ol{margin:6px 0;padding-left:22px}.mlc li{margin:3px 0}',
    '.mlc table{border-collapse:collapse;margin:8px 0;font-size:13.5px}.mlc th,.mlc td{border:2px solid var(--c);padding:4px 10px}.mlc th{background:#f3f6fc}',
    '.mlc blockquote{border-left:5px solid var(--ac);margin:8px 0;padding:4px 12px;background:#fffbea;border-radius:0 8px 8px 0}',
    '.mlc .math{font-family:Cambria,"Times New Roman",serif;font-style:italic;background:#fff3b8;padding:0 4px;border-radius:3px}',
    '.mlc .fig{text-align:center;margin:10px 0;padding:10px;border:2px dashed var(--c);border-radius:12px;background:#fcfdff}.mlc .fig svg{max-width:100%;height:auto}',
    '.mlco{border-radius:12px;padding:9px 13px;margin:10px 0 2px;border:2.5px solid var(--tt);font-size:13.5px;line-height:1.42;box-shadow:2px 2px 0 var(--tt)}',
    '.mlco-char{display:flex;align-items:center;gap:12px}.mlco-char img{width:54px;height:54px;object-fit:contain;flex:0 0 54px;border-radius:10px;background:rgba(255,255,255,.7);padding:2px}',
    '.mlco h4{margin:0 0 3px;font-family:"Fredoka","Trebuchet MS",sans-serif;font-size:15.5px;letter-spacing:.2px}',
    '.mlco.gold{background:#fff3b8}.mlco.know{background:#dff3ff}.mlco.warn{background:#ffe0dc;border-color:#d6453d}.mlco.warn h4{color:#d6453d}.mlco.prova{background:#efe6ff;border-color:#7a4bd1}.mlco.prova h4{color:#7a4bd1}',
    '.mlinfo{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.mlinfo span{background:#fff;border:2.5px solid var(--tt);border-radius:10px;padding:4px 11px;font-size:12.5px;font-weight:800;color:var(--tt)}',
    '.mltoc{list-style:none;padding:0;margin:6px 0}.mltoc li{display:flex;align-items:baseline;gap:6px;padding:4px 0;border-bottom:2px dotted #b9c3d9;font-size:14px}.mltoc li i{flex:1}.mltoc b{color:var(--tt)}',
    '.mlsum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0}',
    '.mlsum div{background:#fff;border:2.5px solid var(--c2);border-radius:14px;padding:10px;text-align:center;font-size:13px;line-height:1.3}.mlsum i{display:block;font-style:normal;font-size:28px}.mlsum strong{display:block;color:var(--tt)}',
    '.mlsynth{background:#fff;border:2.5px solid var(--tt);border-radius:14px;padding:12px 16px;margin:14px 0;box-shadow:3px 3px 0 var(--ac)}',
    '.mlsynth h3{margin:0 0 6px;font-family:"Fredoka",sans-serif;font-size:17px;color:var(--tt)}',
    '.mlsynth-q{margin:8px 0 4px;font-size:13.5px;font-weight:700;color:#2c4a8f}.mlsynth-line{border-bottom:1.5px dashed #9fb0cf;height:20px;margin-bottom:6px}',
    '.mlrefs{font-size:12.5px;line-height:1.4}.mlrefs li{margin:3px 0}',
    '.mlnote{font-size:12px;color:#55607a;border:2px dashed #b9c3d9;border-radius:10px;padding:6px 10px;margin-top:10px}',
    '.mlgancho{border:3px solid #f2b705;background:#fffbea;border-radius:12px;padding:12px 16px;margin:12px 0;break-inside:avoid}.mlgancho-tag{font-weight:800;color:#7a5b00;margin:0 0 8px}.mlgancho-pergunta{font-size:1.12em}.mlgancho-fonte{font-size:.88em;color:#55607a}.mlgancho .fig svg{max-width:100%;height:auto}',
    '.mlbook.ml-ed .mlpage:not(.mlcover){background:#ffffff;padding:45px 45px 68px}',
    '.mlbook.ml-ed .mlph{border-bottom:3px solid var(--c2);padding-bottom:6px;margin-bottom:18px}',
    '.mlph-pg{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:26px;padding:0 10px;border-radius:6px;background:var(--c2);color:#fff;font-family:"Fredoka",sans-serif;font-weight:700;font-size:14px}',
    '.mlbook.ml-ed .mlpf{left:45px;right:45px;border-top:2px solid var(--c2);border-bottom:0;align-items:center}',
    '.mlnav{display:inline-flex;gap:6px;align-items:center}.mlnav a{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:6px;background:#eef2f8;color:var(--tt);text-decoration:none;font-size:13px;border:1px solid #cbd5e1}',
    '.mlbook.ml-ed .mlc{border:0;border-radius:0;box-shadow:none;padding:4px 0 6px;margin:16px 0 14px;background:transparent;font-size:15px;line-height:1.6}',
    '.mlbook.ml-ed .mlc-tag{position:static;background:transparent;color:var(--tt);padding:0;margin:0 0 4px;border-radius:0;font-size:18px;max-width:none}',
    '.mlbook.ml-ed .mlc-tag-cont{font-size:14px;color:#475569;margin-bottom:10px}.mlbook.ml-ed .mlc-tag-cont .mlc-num{background:#64748b;width:20px;height:20px;font-size:11px}',
    '.mlbook.ml-ed .mlc-num{background:var(--tt);color:#fff;width:26px;height:26px;font-size:13px}',
    '.mlbook.ml-ed .mlc-ped{border:0;background:#eef4ff;color:#2c4a8f;margin:0 0 8px}',
    '.mlbook.ml-ed .mlco{border:0;border-left:5px solid var(--c1);border-radius:10px;box-shadow:none;background:#f1f5f9;padding:11px 15px;margin:12px 0}',
    '.mlbook.ml-ed .mlco.gold{background:#fff8db;border-left-color:#eab308}.mlbook.ml-ed .mlco.know{background:#e0f2fe;border-left-color:#0284c7}.mlbook.ml-ed .mlco.warn{background:#fee2e2;border-left-color:#dc2626}.mlbook.ml-ed .mlco.prova{background:#f3e8ff;border-left-color:#7c3aed}',
    '.mlbook.ml-ed .mlc .fig{border:1px solid #dbe4f0;background:#fafcff;padding:14px;margin:14px 0}',
    /* Estilo Caderno ilustrado: página pautada, números em azul, caixas por função */
    '.mlbook.ml-cad .mlpage:not(.mlcover){background-color:#fffefb;background-image:linear-gradient(90deg,transparent 0 33px,#7fb2e8 33px 35px,transparent 35px),repeating-linear-gradient(180deg,transparent 0 31px,#dbe7f7 31px 32px);background-position:0 0,0 14px;-webkit-print-color-adjust:exact;print-color-adjust:exact;border-left:12px solid #3aa0dc}',
    '.mlbook.ml-cad.ml-cad-eco .mlpage:not(.mlcover){background-color:#ffffff;background-image:none}',
    '.mlbook.ml-cad .mlph{border-bottom:0}',
    '.mlbook.ml-cad .mlpf{border-top:0}',
    '.mlbook.ml-cad .mlpf>span:last-child{background:#ffe94d;color:#1b2a6b;font-family:"Patrick Hand","Caveat",cursive;font-size:17px;font-weight:400;padding:3px 22px 3px 14px;border-radius:14px 40px 12px 30px;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.mlbook.ml-cad .mlh2,.mlbook.ml-cad .mlc-tag{font-family:"Patrick Hand","Caveat",cursive;font-weight:400}',
    '.mlbook.ml-cad .mlc-tag{font-size:23px;letter-spacing:.2px}',
    '.mlbook.ml-cad .mlc-num{background:#ffe94d;color:#1b2a6b;border-radius:50% 45% 55% 40%;font-family:"Patrick Hand",cursive}',
    '.mlbook.ml-cad .mlc strong{background:linear-gradient(180deg,transparent 52%,#ffe94d 52%,#ffe94d 92%,transparent 92%);padding:0 2px;font-weight:800;color:#13224f}',
    '.mlbook.ml-cad .mlc .cn{color:#1d5fd1;font-weight:800}',
    '.mlbook.ml-cad .mlc[data-tp=exemplo]{border:4px solid #f2b705;border-radius:3px;padding:10px 16px 8px;margin:18px 0 16px;background:rgba(255,255,255,.72)}',
    '.mlbook.ml-cad .mlc[data-tp=exemplo]>.mlc-tag{display:inline-block;background:#f6c9d6;color:#7a1f3d;font-family:"Fredoka","Trebuchet MS",sans-serif;font-weight:700;font-size:15px;letter-spacing:1px;text-transform:uppercase;padding:4px 26px 4px 12px;clip-path:polygon(0 0,88% 0,100% 50%,88% 100%,0 100%);margin-bottom:8px}',
    '.mlbook.ml-cad .mlc[data-tp=exemplo]>.mlc-tag .mlc-num{display:none}',
    '.mlbook.ml-cad .mlc[data-tp=atividade],.mlbook.ml-cad .mlc[data-tp=exercicios]{border:3px solid #1b2a6b;border-radius:4px;padding:10px 16px 8px;background:rgba(255,255,255,.72)}',
    '.mlbook.ml-cad .mlco{border:3px solid #1b2a6b;border-left-width:3px;border-radius:2px;background:#bfe6fb;box-shadow:7px 7px 0 #1b2a6b;padding:10px 16px;margin:16px 8px 18px 0;font-size:14.5px;text-align:center}',
    '.mlbook.ml-cad .mlco.gold{background:#fff3b8;border-color:#b07d00;box-shadow:7px 7px 0 #b07d00}',
    '.mlbook.ml-cad .mlco.warn{background:#fde2e2;border-color:#9f1d1d;box-shadow:7px 7px 0 #9f1d1d}',
    '.mlbook.ml-cad .mlc .fig{border:0;background:radial-gradient(ellipse 80% 22% at 50% 92%,#d6dd3c 0 98%,transparent 100%);padding:14px 14px 22px}',
    '.mlbook.ml-cad .ml-illustration{max-width:100%;margin:16px auto 20px;border:0;background:transparent;padding:8px 12px 18px}.mlbook.ml-cad .ml-illustration svg{display:block;width:100%;height:auto;max-height:320px;margin:auto}',
    '.mlbook.ml-cad .ml-illustration--side{float:right;width:40%;max-width:285px;min-width:170px;margin:4px 0 14px 18px;clear:right}.mlbook.ml-cad .ml-illustration--side svg{max-height:190px}.mlbook.ml-cad .ml-illustration--focus{width:76%;max-width:470px;margin:16px auto 20px;clear:both}.mlbook.ml-cad .ml-illustration--stacked{width:100%;max-width:610px;margin:18px auto 22px;clear:both}.mlbook.ml-cad .mlc .mlco{clear:both}@media(max-width:560px){.mlbook.ml-cad .ml-illustration--side{float:none;width:100%;max-width:420px;min-width:0;margin:12px auto 18px;clear:both}}',
    '.mlbook.ml-cad .mlc-illustrated--side{display:flow-root}',
    '@media print{.mlbook.ml-cad .mlpage:not(.mlcover){background-position:0 0,0 14px}}',
    '.mled-guide{display:grid;grid-template-columns:130px 1fr;gap:18px;align-items:center;border:2px solid var(--c2);border-left:0;border-radius:0 18px 18px 0;padding:16px 18px 16px 0;margin:14px 0}',
    '.mled-guide-emblema{text-align:center}.mled-guide-emblema svg{width:92px;height:92px;display:block;margin:0 auto}',
    '.mlvid{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#e8f2dc;border:2px solid var(--c2);border-radius:12px;padding:10px 16px;margin:12px 0;text-decoration:none;color:var(--tt)}',
    '.mlvid strong{display:block;font-family:"Fredoka",sans-serif;font-size:15px}.mlvid span{font-size:12.5px;color:#334155}',
    '.mlauthor-box{display:flex;gap:14px;align-items:center;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:12px;padding:12px 16px;margin:12px 0}',
    '.mlauthor-box img{width:64px;height:64px;border-radius:50%;object-fit:cover;object-position:top center;border:2px solid var(--ac)}',
    '.mlcolophon{font-size:11.5px;color:#475569;border-top:1.5px solid #cbd5e1;padding-top:10px;margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px}',
    '@page{size:A4;margin:0}',
    '@media print{html,body{margin:0!important;padding:0!important;background:#fff}.mlbook{background:#fff;padding:0}.mlpage{width:210mm;min-height:296mm;margin:0;border-radius:0;box-shadow:none;page-break-after:always;break-after:page;padding:12mm 12mm 18mm;overflow:visible}.mlpage:last-of-type{page-break-after:auto;break-after:auto}.mlpage.mlcover .mlp,.mlpage.mlcover .mlclean{min-height:296mm;border-radius:0}.mlpf{left:12mm;right:12mm;bottom:6mm}.mlnav{display:none!important}.mlco,.mlsynth,.fig,table,tr,.mlauthor-box,.mlcolophon{break-inside:avoid;page-break-inside:avoid}.mlc h3,.mlc h4{break-after:avoid;page-break-after:avoid}}',
    '@media screen and (max-width:820px){.mlpage{padding:18px 14px 54px;min-height:0}.mlpf{left:14px;right:14px}.mlh2{font-size:23px}}',
  ].join('\n');

  const BLOCK_COLOR = { problematizacao: 3, contexto: 1, conceito: 1, exemplo: 2, visual: 1, atividade: 3, exercicios: 5, gabarito: 2, avaliacao: 4, acessibilidade: 5, nota: 4 };

  /* Módulos MathLab de um bloco: o estruturado (escolha do professor/IA em
     mathlab.moduloId) mais os citados por link no texto, só ids do catálogo. */
  function modulosDoBloco(b, conteudo) {
    if (!CATALOGO) return [];
    const ids = [];
    const add = (id) => { if (id && CATALOGO.link(id) && !ids.includes(id)) ids.push(id); };
    if (b.mathlab) add(String(b.mathlab.moduloId || ''));
    CATALOGO.citados(conteudo === undefined ? b.content : conteudo).validos.forEach(add);
    return ids.map((id) => CATALOGO.MODULOS.find((m) => m.id === id)).filter(Boolean);
  }
  /* QR da plataforma (MathLab dos alunos): fecha a apostila e a apresentação.
     Desligável por material (m.qrPlataforma === false) ou pela opção o.qrPlataforma === false. */
  function qrPlataformaAtivo(m, o) { return !(o && o.qrPlataforma === false) && !(m && m.qrPlataforma === false) && !!CATALOGO && !!QR_SVG; }
  function qrPlataformaHtml(tamanho, classe) {
    if (!CATALOGO || !QR_SVG) return '';
    const url = CATALOGO.BASE;
    const qr = QR_SVG.qrSvg(url, { titulo: 'QR Code do MathLab: ' + CATALOGO.DOMINIO_EXIBIDO, tamanho: tamanho || 120 });
    return '<div class="' + (classe || 'mlqr-plat mlmove') + '" role="note" aria-label="Pratique no MathLab">' + qr
      + '<div><b>Pratique no MathLab</b><span>Aponte a câmera do celular ou digite:</span><br><span class="mlqr-url">' + esc(CATALOGO.DOMINIO_EXIBIDO) + '</span>'
      + '<span class="mlqr-sub">Gratuito, do 6º ano ao Ensino Médio, funciona no celular.</span></div></div>';
  }
  /* Cartão impresso por módulo: QR offline + URL em texto (papel não clica). */
  function qrModulosHtml(b, conteudo, tamanho) {
    const mods = modulosDoBloco(b, conteudo);
    if (!mods.length) return '';
    const itens = mods.map((m) => {
      const url = CATALOGO.link(m.id);
      const qr = QR_SVG ? QR_SVG.qrSvg(url, { titulo: 'QR Code para o módulo MathLab: ' + m.nome, tamanho: tamanho || 132 }) : '';
      return '<div class="mlqr-item">' + qr + '<div><b>' + esc(m.nome) + ' (' + esc(CATALOGO.serieRotulo(m.ano)) + ')</b>'
        + '<span>Aponte a câmera do celular ou digite:</span><br><span class="mlqr-url">' + esc(CATALOGO.exibir(url)) + '</span></div></div>';
    }).join('');
    return '<div class="mlqr" role="note" aria-label="Módulos do MathLab para praticar">' + itens + '</div>';
  }

  /* Troca o módulo de um bloco existente sem apagar/refazer: moduloId e
     evidenciaEsperada (fonte única do catálogo) e o link citado no texto. */
  function trocarModuloBloco(b, novoId, opt) {
    if (!CATALOGO || !b || !CATALOGO.link(novoId)) return false;
    const o = opt || {};
    const antigo = b.mathlab && b.mathlab.moduloId;
    /* Troca manual substitui a evidência da sugestão anterior: evidência
       velha apontando para outro módulo seria registro falso. */
    b.mathlab = Object.assign({}, b.mathlab || {}, {
      moduloId: novoId, grupoIds: (b.mathlab && b.mathlab.grupoIds) || [],
      evidenciaEsperada: CATALOGO.evidenciaFixacao(),
      sugestao: {
        status: 'aprovado', criterio: 'manual', bnccComuns: [], termosComuns: [],
        explicacao: 'Módulo escolhido/trocado manualmente pelo professor no Editor.',
        aprovadoPor: String(o.aprovadoPor || ''), aprovadoEm: String(o.aprovadoEm || ''),
      },
    });
    if (antigo && antigo !== novoId && typeof b.content === 'string') {
      b.content = b.content.split(CATALOGO.link(antigo)).join(CATALOGO.link(novoId));
      const mAnt = CATALOGO.MODULOS.find((m) => m.id === antigo), mNovo = CATALOGO.MODULOS.find((m) => m.id === novoId);
      if (mAnt && mNovo) {
        /* Só o trecho do módulo muda; edições docentes no resto do bloco ficam. */
        const trechoAnt = '**' + mAnt.nome + '** (' + CATALOGO.serieRotulo(mAnt.ano) + '): ' + (mAnt.sub ? mAnt.sub + '. ' : '');
        const trechoNovo = '**' + mNovo.nome + '** (' + CATALOGO.serieRotulo(mNovo.ano) + '): ' + (mNovo.sub ? mNovo.sub + '. ' : '');
        if (b.content.includes(trechoAnt)) b.content = b.content.split(trechoAnt).join(trechoNovo);
        else b.content = b.content.split('**' + mAnt.nome + '**').join('**' + mNovo.nome + '**');
      }
    }
    return true;
  }

  /* BNCC declarada da unidade (material): curriculum.bnccCodigos, objetivos
     do Currículo Priorizado resolvidos na base local e códigos escritos pelo
     professor em tema/objetivos. Nada é inferido do conteúdo dos blocos. */
  function bnccDaUnidade(material, objetivosCurriculo) {
    const m = material || {};
    const codigos = [];
    const add = (c) => {
      const cod = String(c || '').trim().toUpperCase();
      if (/^(EF\d{2}[A-Z]{2}\d{2}[A-Z]?|EM13[A-Z]{3}\d{3})$/.test(cod) && !codigos.includes(cod)) codigos.push(cod);
    };
    ((m.curriculum && m.curriculum.bnccCodigos) || []).forEach(add);
    const objetivoIds = [...new Set([].concat(
      (m.curriculum && m.curriculum.objetivoIds) || [],
      (m.meta && m.meta.curriculoIds) || []).map(String).filter(Boolean))];
    const porObjetivo = new Map((Array.isArray(objetivosCurriculo) ? objetivosCurriculo : []).map((o) => [o.id, o]));
    objetivoIds.forEach((id) => { const o = porObjetivo.get(id); if (o) (o.bnccCodigos || []).forEach(add); });
    const textoDeclarado = [m.topic, m.title].concat(Array.isArray(m.objectives) ? m.objectives : []).join(' ');
    (textoDeclarado.match(/\b(?:EF\d{2}[A-Z]{2}\d{2}[A-Z]?|EM13[A-Z]{3}\d{3})\b/g) || []).forEach(add);
    let ano = 0;
    if (m.curriculum && Number.isInteger(m.curriculum.ano)) ano = m.curriculum.ano;
    else if (m.curriculum && Number.isInteger(m.curriculum.serie)) ano = 9 + m.curriculum.serie;
    else ano = anoDoNivel(m.level);
    return { bnccCodigos: codigos, objetivoIds, ano };
  }

  /* Sugestões para o Editor: determinísticas, explicáveis e só sugeridas.
     Módulo já presente no material não é sugerido de novo. Material que não
     é de Matemática não recebe sugestão de módulo de prática. */
  function sugerirModulosParaMaterial(material, objetivosCurriculo, opt) {
    if (!CATALOGO || !material || !/matem/.test(strip(material.discipline))) return [];
    const unidade = bnccDaUnidade(material, objetivosCurriculo);
    const jaNoMaterial = new Set();
    (material.blocks || []).forEach((b) => modulosDoBloco(b).forEach((mod) => jaNoMaterial.add(mod.id)));
    return CATALOGO.sugerirModulos({
      bnccCodigos: unidade.bnccCodigos, objetivoIds: unidade.objetivoIds, ano: unidade.ano,
      titulo: material.title, tema: material.topic, objetivos: material.objectives,
    }, opt).filter((s) => !jaNoMaterial.has(s.moduloId));
  }

  /* Aprovação docente da sugestão: ÚNICO caminho que grava moduloId a partir
     de uma sugestão. Acrescenta um bloco novo (edições existentes intactas)
     com moduloId + evidenciaEsperada + evidência da sugestão aprovada.
     Devolve o bloco criado, ou null se a sugestão não é aprovável. */
  function aprovarSugestaoModulo(material, sugestao, opt) {
    if (!CATALOGO || !material || !Array.isArray(material.blocks) || !sugestao) return null;
    const moduloId = String(sugestao.moduloId || '');
    if (sugestao.status !== 'sugerido' || !CATALOGO.link(moduloId)) return null;
    if ((material.blocks || []).some((b) => b.mathlab && b.mathlab.moduloId === moduloId)) return null;
    const o = opt || {};
    const bloco = {
      id: uid('b'), type: 'atividade', title: 'Para fixar no MathLab',
      content: CATALOGO.textoFixacao([moduloId]), svg: '',
      mathlab: {
        moduloId, grupoIds: [], evidenciaEsperada: CATALOGO.evidenciaFixacao(),
        sugestao: {
          status: 'aprovado',
          criterio: ['bncc', 'texto', 'bncc+texto', 'objetivo-sugerido'].includes(sugestao.criterio) ? sugestao.criterio : 'texto',
          bnccComuns: Array.isArray(sugestao.bnccComuns) ? sugestao.bnccComuns.slice() : [],
          termosComuns: Array.isArray(sugestao.termosComuns) ? sugestao.termosComuns.slice() : [],
          explicacao: String(sugestao.explicacao || ''),
          aprovadoPor: String(o.aprovadoPor || ''),
          aprovadoEm: String(o.aprovadoEm || new Date().toISOString().slice(0, 10)),
        },
      },
      illustration: { enabled: true, layout: 'auto', reviewed: false, reviewHash: '', reviewedBy: '', reviewedAt: '' },
    };
    material.blocks.push(bloco);
    return bloco;
  }

  function blockWeight(b, conteudo) {
    return 28 + wc(b.content) + (b.svg ? 150 : 0) + (b.callout ? 30 : 0) + (b.gancho ? 220 : 0) + (b.illustration && b.illustration.recipe && FOLHA ? FOLHA.pesoPagina(b.illustration.recipe) : 0) + modulosDoBloco(b, conteudo).length * 130;
  }

  const BOOK_SCRIPT = "<script>(function(){\nvar LIMIT=1030,done=false;\nfunction E(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}\nfunction pages(){return Array.prototype.slice.call(document.querySelectorAll('.mlpage:not(.mlcover)'));}\nfunction mk(src,kind){var d=document.createElement('div');d.className='mlpage';d.setAttribute('data-kind',kind||'content');d.setAttribute('data-moved','1');var h=src.querySelector('.mlph'),f=src.querySelector('.mlpf');if(h)d.appendChild(h.cloneNode(true));if(f)d.appendChild(f.cloneNode(true));return d;}\nfunction kids(p){return Array.prototype.filter.call(p.children,function(c){return c.classList.contains('mlmove');});}\nfunction cbot(p){var pr=p.getBoundingClientRect(),mb=0,ch=p.children;for(var j=0;j<ch.length;j++){if(ch[j].classList.contains('mlpf'))continue;var r=ch[j].getBoundingClientRect(),m=parseFloat(getComputedStyle(ch[j]).marginBottom)||0;if(r.bottom-pr.top+m>mb)mb=r.bottom-pr.top+m;}return mb;}\nfunction over(p){return cbot(p)>LIMIT;}\nfunction isHead(el){return el&&/^H[2-6]$/.test(el.tagName);}\nfunction bodyKids(sec){return Array.prototype.filter.call(sec.children,function(c){return !c.classList.contains('mlc-tag')&&!c.classList.contains('mlc-ped');});}\nfunction mkCont(sec){var s=document.createElement('section');s.className='mlc mlmove mlc-cont';s.setAttribute('style',sec.getAttribute('style')||'');var ttl=sec.getAttribute('data-t')||(sec.querySelector('.mlc-tag')?sec.querySelector('.mlc-tag').textContent.replace(/^\\d+\\s*/,''):'');var t=document.createElement('div');t.className='mlc-tag mlc-tag-cont';t.innerHTML='<span class=\"mlc-num\">↪</span>'+E(ttl)+' (continuação)';s.appendChild(t);return s;}\nfunction splitList(p,sec,cont,listEl){var items=Array.prototype.slice.call(listEl.children);if(items.length<2)return false;var cl=document.createElement(listEl.tagName.toLowerCase());if(listEl.className)cl.className=listEl.className;var moved=[];while(over(p)&&items.length>1){var it=items.pop();moved.unshift(it);cl.insertBefore(it,cl.firstChild);}if(!moved.length)return false;if(listEl.tagName==='OL'){var base=parseInt(listEl.getAttribute('start')||'1',10);cl.setAttribute('start',String(base+items.length));}var ref=cont.children[1]||null;cont.insertBefore(cl,ref);return true;}\nfunction splitSec(p,sec,list,idx){var bk=bodyKids(sec);if(bk.length<1)return false;var nx=mk(p,p.getAttribute('data-kind'));p.parentNode.insertBefore(nx,p.nextSibling);list.splice(idx+1,0,nx);var cont=mkCont(sec);nx.insertBefore(cont,nx.querySelector('.mlpf'));var guard=0;while(over(p)&&bodyKids(sec).length>1&&guard++<80){var cur=bodyKids(sec),last=cur[cur.length-1];cont.insertBefore(last,cont.children[1]||null);}if(over(p)&&bodyKids(sec).length===1){var only=bodyKids(sec)[0];if(only&&(only.tagName==='UL'||only.tagName==='OL'))splitList(p,sec,cont,only);}var rem=bodyKids(sec);while(rem.length>1&&isHead(rem[rem.length-1])){var hd=rem.pop();cont.insertBefore(hd,cont.children[1]||null);}function contH(){var t=0;bodyKids(cont).forEach(function(e){t+=e.getBoundingClientRect().height;});return t;}var g2=0;while(contH()<200&&rem.length>2&&g2++<4){rem.pop();var pv=bodyKids(sec).pop();if(!pv)break;cont.insertBefore(pv,cont.children[1]||null);rem=bodyKids(sec);while(rem.length>2&&isHead(rem[rem.length-1])){cont.insertBefore(rem.pop(),cont.children[1]||null);}}return bodyKids(cont).length>0;}\nfunction run(){\n if(done)return;done=true;\n var list=pages();\n for(var i=0;i<list.length;i++){\n  var p=list[i],guard=0;\n  while(over(p)&&kids(p).length>1&&guard++<60){\n   var k=kids(p),last=k[k.length-1],nx=p.nextElementSibling;\n   if(!nx||!nx.classList.contains('mlpage')||nx.getAttribute('data-kind')!==p.getAttribute('data-kind')||nx.getAttribute('data-moved')!=='1'){\n    nx=mk(p,p.getAttribute('data-kind'));p.parentNode.insertBefore(nx,p.nextSibling);list.splice(i+1,0,nx);\n   }\n   var first=nx.querySelector('.mlmove');\n   if(first)nx.insertBefore(last,first);else nx.insertBefore(last,nx.querySelector('.mlpf'));\n  }\n  if(over(p)&&kids(p).length===1){\n   var onlySec=kids(p)[0];\n   if(onlySec&&onlySec.classList.contains('mlc'))splitSec(p,onlySec,list,i);\n  }\n }\n var all1=pages();\n for(var j=0;j<all1.length-1;j++){\n  var curP=all1[j],nxtP=all1[j+1];\n  if(!curP.parentNode||!nxtP.parentNode)continue;\n  var ck=curP.getAttribute('data-kind'),nk=nxtP.getAttribute('data-kind');\n  if((ck==='intro'||ck==='final')&&nk===ck&&nxtP.getAttribute('data-moved')==='1'){\n   var nkids=kids(nxtP);\n   while(nkids.length){\n    var mv=nkids[0],fp=curP.querySelector('.mlpf');\n    curP.insertBefore(mv,fp);\n    if(over(curP)){nxtP.insertBefore(mv,nxtP.querySelector('.mlmove')||nxtP.querySelector('.mlpf'));break;}\n    nkids.shift();\n   }\n   if(!kids(nxtP).length){nxtP.parentNode.removeChild(nxtP);}\n  }\n }\n var all=pages(),off=document.querySelectorAll('.mlcover').length,tot=all.length+off,toc=[];\n all.forEach(function(p,i){\n  var f=p.querySelectorAll('.mlpf span');if(f.length)f[f.length-1].textContent=(i+1+off)+' / '+tot;\n  var pg=p.querySelector('.mlph-pg');if(pg)pg.textContent=(i+1+off);\n  Array.prototype.forEach.call(p.querySelectorAll('.mlc[data-n]'),function(c){if(c.getAttribute('data-n'))toc.push('<li><b>'+E(c.getAttribute('data-n'))+'.</b> '+E(c.getAttribute('data-t'))+'<i></i><b>pág. '+(i+1+off)+'</b></li>');});\n });\n var ul=document.querySelector('.mltoc');if(ul&&toc.length)ul.innerHTML=toc.join('');\n}\nfunction start(){if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){setTimeout(run,0);});}else{run();}}\nif(document.readyState==='complete')start();else window.addEventListener('load',start);\nwindow.addEventListener('beforeprint',function(){done=false;run();});\n})();<\/script>";

  /* ---------- Infográfico de Abertura (camada 3 da sequência editorial definitiva) ---------- */
  const INFOGRAPHIC_CSS = [
    '.mlopen-info{background:#F8F3E6;border:3px solid #0D2B5B;border-radius:14px;padding:20px 24px;box-sizing:border-box;height:1100px;display:flex;flex-direction:column;gap:12px;color:#0D2B5B;overflow:hidden}',
    '.mlopen-head{display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:4px solid #F7B500;padding-bottom:10px}',
    '.mlopen-kicker{font-family:"Fredoka",sans-serif;font-size:12px;text-transform:uppercase;letter-spacing:.9px;color:#9A4600;font-weight:700}',
    '.mlopen-head h2{font-family:"Fredoka",sans-serif;font-size:24px;margin:2px 0;color:#0D2B5B}',
    '.mlopen-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;flex:1}',
    '.mlopen-card{background:#fff;border:2px solid #0D2B5B;border-top:5px solid var(--c,#1E88E5);border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.45}',
    '.mlopen-card h3{margin:0 0 6px;font-family:"Fredoka",sans-serif;font-size:15px;color:#0D2B5B;display:flex;align-items:center;gap:6px}',
    '.mlopen-badge{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#0D2B5B;color:#F7B500;font-size:12px;font-weight:800}',
    '.mlopen-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;background:#0D2B5B;color:#fff;border-radius:12px;padding:12px 16px}',
    '.mlopen-strip strong{display:block;color:#F7B500;font-family:"Fredoka",sans-serif;font-size:13.5px}',
    '.mlopen-strip span{font-size:12.5px;opacity:.94}',
    '.mlopen-guia{display:flex;align-items:center;gap:14px;background:#fff;border:2px solid #0D2B5B;border-radius:12px;padding:8px 14px}',
    '.mlopen-guia img{width:96px;height:96px;object-fit:contain;flex:none}',
    '.mlopen-guia .mlclean-balao{flex:1;font-size:16px}',
    '.mlopen-art{margin:0;flex:1 1 0;min-height:0;display:flex;justify-content:center;align-items:center}.mlopen-art img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;border-radius:12px;border:2px solid #0D2B5B}',
    '.mlopen-head,.mlopen-strip,.mlopen-guia,.mlopen-foot{flex:none}.mlopen-grid{min-height:0}',
    '.mlopen-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.mlopen-foot{display:flex;justify-content:space-between;font-size:11.5px;color:#334155;border-top:2px dashed #0D2B5B;padding-top:6px;font-weight:700}',
  ].join('\n');

  function renderOpeningInfographic(m) {
    m = normalize(m);
    const p = m.poster || {};
    const lg = logoHtml(p.logoChoice, 'mlclean-logo');
    const accents = ['#0D2B5B', '#1E88E5', '#F57C00', '#2E7D32', '#6A1B9A', '#C62828'];
    const items = (p.sections && p.sections.length)
      ? p.sections.map((s, i) => ({
          num: i + 1,
          title: (s.label || 'Ponto ' + (i + 1)) + (s.title ? ': ' + s.title : ''),
          body: inline(s.text || ''),
          color: accents[i % accents.length],
        }))
      : m.blocks.slice(0, 6).map((b, i) => ({
          num: i + 1,
          title: b.title || BLOCK_TYPES[b.type][0],
          body: inline(String(b.content || '').split('\n')[0].slice(0, 180)),
          color: accents[i % accents.length],
        }));
    const pose = CHARACTER_POSES[p.characterPose] ? p.characterPose : 'avatars/prof-ale_confiante.png';
    const guia = p.showCharacter === true && !coverArtOk(p.infographicArt)
      ? '<div class="mlopen-guia"><img src="' + assetSrc(pose) + '" alt="Professor Alê, personagem editorial"><div class="mlclean-balao mlclean-balao--lado" role="note">' + esc(balaoInfo(m)) + '</div></div>' : '';
    const cardsHtml = items.map((it) =>
      '<div class="mlopen-card" style="--c:' + it.color + '"><h3><span class="mlopen-badge">' + it.num + '</span>' + esc(it.title) + '</h3><div>' + it.body + '</div></div>'
    ).join('');
    const stripItems = [];
    if (p.goldTip) stripItems.push('<div><strong>💡 Dica de Ouro</strong><span>' + inline(p.goldTip) + '</span></div>');
    if (p.attention) stripItems.push('<div><strong>⚠️ Atenção Conceitual</strong><span>' + inline(p.attention) + '</span></div>');
    (p.summary || []).slice(0, 3).forEach((s) => {
      stripItems.push('<div><strong>' + esc(s.icon || '⭐') + ' ' + esc(s.label) + '</strong><span>' + inline(s.text || '') + '</span></div>');
    });
    return '<article class="mlopen-info" aria-label="Infográfico de abertura">' +
      '<header class="mlopen-head"><div><div class="mlopen-kicker">Infográfico de Abertura · Mapa Conceitual</div><h2>' + esc(m.title) + '</h2><small>' + [m.discipline, m.level].filter(Boolean).map(esc).join(' · ') + '</small></div><div>' + (lg || emblemFor(m.epistemicType || 'geral', 60)) + '</div></header>' +
      guia +
      (coverArtOk(p.infographicArt)
        ? '<figure class="mlopen-art"><img src="' + esc(p.infographicArt) + '" alt="' + esc(p.infographicArtAlt || 'Infográfico ilustrado: ' + (m.title || '')) + '"></figure><section class="mlopen-sr" aria-label="Conteúdo do infográfico em texto">' + cardsHtml + '</section>'
        : '<section class="mlopen-grid">' + cardsHtml + '</section>') +
      (stripItems.length ? '<section class="mlopen-strip">' + stripItems.join('') + '</section>' : '') +
      '<footer class="mlopen-foot"><span>' + esc(EDITORIAL_IDENTITY.motto) + '</span><span>' + esc(m.author || DEFAULT_AUTHOR) + '</span></footer>' +
      '</article>';
  }

  /* Seções que falam com o professor, não com o estudante. No Caderno do Estudante saem do miolo;
     no Caderno do Professor ficam. A lista é fechada de propósito: só títulos que o MathLab pede
     nas instruções da skill para orientação docente. */
  const SECAO_DOCENTE_RE = /^(tempo sugerido|perguntas? para a media[cç][aã]o|o que o erro revela|conversa em sala|fechamento oral|por que come[cç]ar por aqui|orienta[cç][aã]o( docente| ao professor)?|para o professor|nota (docente|ao professor))\s*:?$/i;
  const LINHA_DOCENTE_RE = /^\s*(?:[-*+]|\d+[.)])?\s*\*{0,2}(pergunta do professor|orienta[cç][aã]o ao professor|nota ao professor)\b/i;
  function semSecoesDocentes(md) {
    const linhas = String(md || '').split('\n'), out = [];
    let pula = false, nivel = 0;
    linhas.forEach((ln) => {
      const h = /^(#{1,6})\s+(.*?)\s*$/.exec(ln);
      if (h) {
        const n = h[1].length;
        if (pula && n > nivel) return;
        pula = SECAO_DOCENTE_RE.test(h[2].replace(/\*+/g, '').trim());
        nivel = n;
        if (pula) return;
      }
      if (pula) return;
      if (LINHA_DOCENTE_RE.test(ln)) return;
      out.push(ln);
    });
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* Estilo Caderno: números do texto em azul via percurso seguro de nós de texto (DOM real no navegador;
     parser HTML por máquina de estados no Node), excluindo fórmulas KaTeX/MathML, códigos, títulos, links,
     frações textuais, datas, horários, ordinais e expressões aritméticas. */
  const NUM_DESTAQUE_TIPOS = new Set(['problematizacao', 'contexto', 'exemplo', 'atividade']);
  const NUM_SKIP_TAGS = new Set(['A', 'CODE', 'PRE', 'KBD', 'SAMP', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SVG', 'MATH', 'ANNOTATION', 'SCRIPT', 'STYLE', 'STRONG', 'TH', 'CAPTION', 'SUP', 'SUB']);
  const NUM_SKIP_CLASS_RE = /\b(katex|katex-html|katex-mathml|mlmath|math|cn|fig)\b/i;
  const NUM_VOID_TAGS = new Set(['AREA', 'BASE', 'BR', 'COL', 'EMBED', 'HR', 'IMG', 'INPUT', 'LINK', 'META', 'PARAM', 'SOURCE', 'TRACK', 'WBR', 'PATH', 'CIRCLE', 'RECT', 'LINE', 'ELLIPSE', 'POLYGON', 'POLYLINE', 'USE']);

  function destacarNumerosTexto(txt, isHtmlEncoded) {
    if (!txt || !/\d/.test(txt)) return txt;
    /* Tokens protegidos (não destacar): entidades HTML, datas (12/05/2026, 2026-12-11), frações textuais (3/4),
       horários/razões (14:30), versões/códigos (v2.1, 2.0.0, EF06MA07, OBJ-004), ordinais (6º, 1ª),
       e expressões aritméticas (20 ÷ 4 = 5, 3 × 18 = 54, 6 + 6 = 12). */
    const tokenRe = new RegExp([
      '(?:&(?:#x[0-9a-fA-F]+|#\\d+|[a-zA-Z]+);)',
      '(?:\\b\\d{1,4}[/-]\\d{1,2}(?:[/-]\\d{1,4})\\b)',
      '(?:\\b\\d+(?:[.,]\\d+)?\\s*(?:[+−×÷*=<>≤≥≠]|-(?=\\s*\\d))\\s*\\d+(?:[.,]\\d+)?(?:\\s*(?:[+−×÷*=<>≤≥≠]|-(?=\\s*\\d))\\s*\\d+(?:[.,]\\d+)?)*)',
      '(?:\\b\\d+\\s*\\/\\s*\\d+\\b)',
      '(?:\\b\\d{1,2}:\\d{2}(?::\\d{2})?\\b)',
      '(?:\\b\\d+(?:\\.\\d+){2,}\\b)',
      '(?:\\b[A-Za-zÀ-ÿ]+[A-Za-zÀ-ÿ0-9_-]*\\d[A-Za-zÀ-ÿ0-9_.-]*)',
      '(?:\\b\\d+[ºª°](?![\\w]))',
      '(\\d+(?:[.,]\\d+)?)',
    ].join('|'), 'g');
    return txt.replace(tokenRe, (match, num, offset, full) => {
      if (!num) return match;
      const prev = offset > 0 ? full.charAt(offset - 1) : '';
      const after = full.slice(offset + match.length);
      if (/[A-Za-zÀ-ÿ0-9_./:\-;&#]/.test(prev) || /^(?:[A-Za-zÀ-ÿ0-9_/\-;ºª°]|[.:](?=[A-Za-zÀ-ÿ0-9]))/.test(after)) return match;
      return '<span class="cn">' + (isHtmlEncoded ? num : esc(num)) + '</span>';
    });
  }

  function temDomReal() {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false;
    try {
      const p = document.createElement('div');
      p.innerHTML = '<span>x</span>';
      return !!(p.childNodes && p.childNodes.length === 1 && p.childNodes[0].nodeType === 1);
    } catch (_) { return false; }
  }

  function destacarNumerosDom(html) {
    const root = document.createElement('div');
    root.innerHTML = String(html);
    function walk(node) {
      const filhos = Array.prototype.slice.call(node.childNodes || []);
      for (let i = 0; i < filhos.length; i++) {
        const ch = filhos[i];
        if (ch.nodeType === 1) {
          const tag = String(ch.tagName || '').toUpperCase();
          const cls = typeof ch.className === 'string' ? ch.className : (ch.getAttribute ? (ch.getAttribute('class') || '') : '');
          if (NUM_SKIP_TAGS.has(tag) || NUM_SKIP_CLASS_RE.test(cls)) continue;
          walk(ch);
        } else if (ch.nodeType === 3) {
          const orig = ch.nodeValue || '';
          if (!/\d/.test(orig)) continue;
          const marcado = destacarNumerosTexto(orig, false);
          if (marcado === orig) continue;
          const tmp = document.createElement('span');
          tmp.innerHTML = marcado;
          const frag = document.createDocumentFragment();
          while (tmp.firstChild) frag.appendChild(tmp.firstChild);
          node.replaceChild(frag, ch);
        }
      }
    }
    walk(root);
    return root.innerHTML;
  }

  function destacarNumerosFallback(html) {
    const s = String(html);
    const out = [];
    const skipStack = [];
    let i = 0, n = s.length;
    while (i < n) {
      const lt = s.indexOf('<', i);
      if (lt < 0) {
        const txt = s.slice(i);
        out.push(skipStack.length ? txt : destacarNumerosTexto(txt, true));
        break;
      }
      if (lt > i) {
        const txt = s.slice(i, lt);
        out.push(skipStack.length ? txt : destacarNumerosTexto(txt, true));
      }
      if (s.startsWith('<!--', lt)) {
        const endC = s.indexOf('-->', lt + 4);
        const stop = endC < 0 ? n : endC + 3;
        out.push(s.slice(lt, stop));
        i = stop;
        continue;
      }
      /* Lê tag respeitando aspas simples e duplas em atributos (mesmo com '>' dentro de atributo) */
      let j = lt + 1, quote = '';
      while (j < n) {
        const ch = s.charAt(j);
        if (quote) { if (ch === quote) quote = ''; }
        else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '>') { j++; break; }
        j++;
      }
      const tagStr = s.slice(lt, j);
      out.push(tagStr);
      i = j;
      const mClose = /^<\/\s*([A-Za-z][A-Za-z0-9:-]*)\b/.exec(tagStr);
      if (mClose) {
        const tName = mClose[1].toUpperCase();
        if (skipStack.length && skipStack[skipStack.length - 1] === tName) skipStack.pop();
        else if (skipStack.length) {
          const idx = skipStack.lastIndexOf(tName);
          if (idx >= 0) skipStack.splice(idx);
        }
        continue;
      }
      const mOpen = /^<\s*([A-Za-z][A-Za-z0-9:-]*)\b/.exec(tagStr);
      if (mOpen) {
        const tName = mOpen[1].toUpperCase();
        const selfClose = /\/\s*>$/.test(tagStr) || NUM_VOID_TAGS.has(tName);
        if (!selfClose) {
          const clsM = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tagStr);
          const cls = clsM ? (clsM[1] || clsM[2] || '') : '';
          if (skipStack.length || NUM_SKIP_TAGS.has(tName) || NUM_SKIP_CLASS_RE.test(cls)) {
            skipStack.push(tName);
          }
        }
      }
    }
    return out.join('');
  }

  function destacarNumeros(html) {
    const src = String(html == null ? '' : html);
    if (!src || !/\d/.test(src)) return src;
    return temDomReal() ? destacarNumerosDom(src) : destacarNumerosFallback(src);
  }

  function hashIllustrationReview(block) {
    const b = block || {};
    const image = b.image || {};
    const payloadObj = {
      id: b.id || '', type: b.type || '', title: b.title || '', content: b.content || '',
      svg: b.svg || '', image: [image.mime || '', image.data || '', image.alt || '', image.caption || ''],
      enabled: !(b.illustration && b.illustration.enabled === false),
      layout: (b.illustration && b.illustration.layout) || 'auto',
      engine: ILLUSTRATED_ENGINE ? ILLUSTRATED_ENGINE.VERSION : 'unavailable'
    };
    if (b.illustration && b.illustration.recipe) {
      payloadObj.folha = FOLHA ? FOLHA.hashPayload(b.illustration.recipe) : b.illustration.recipe;
      payloadObj.folhaQrAprovado = !!(b.mathlab && b.mathlab.sugestao && b.mathlab.sugestao.status === 'aprovado');
    }
    const payload = JSON.stringify(payloadObj);
    let h = 0x811c9dc5;
    for (let i = 0; i < payload.length; i++) { h ^= payload.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }

  function illustrationReviewStatus(block) {
    const b = block || {};
    const v = b.illustration || {};
    if (!v.reviewed) return { reviewed: false, stale: false, status: 'pending', label: 'Aguardando revisão docente' };
    const current = hashIllustrationReview(b);
    if (!v.reviewHash || v.reviewHash !== current || !String(v.reviewedBy || '').trim() || !String(v.reviewedAt || '').trim()) {
      return { reviewed: false, stale: true, status: 'stale', label: 'Revisão desatualizada · conferir novamente' };
    }
    return { reviewed: true, stale: false, status: 'reviewed', label: 'Revisada por ' + String(v.reviewedBy).trim() + ' · ' + fmtData(v.reviewedAt) };
  }

  function buildIllustrationPrompt(block, material) {
    if (!block || !material) return '';
    const m = normalize(material);
    const b = m.blocks.find((x) => x.id === block.id) || block;
    const source = String(b.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1600);
    if (!source) return '';
    const spec = ILLUSTRATED_ENGINE ? ILLUSTRATED_ENGINE.infer({ title: b.title, content: source, discipline: m.discipline, topic: m.topic, stage: m.level }) : null;
    const visual = spec && spec.kind !== 'none' ? spec.kind : 'ilustração contextual sem dados numéricos inferidos';
    return [
      'Crie uma ilustração didática original para uma apostila escolar do MathLab.',
      'Área: ' + (m.discipline || 'não especificada') + '. Etapa: ' + (m.level || 'não especificada') + '.',
      'Bloco: ' + String(b.title || 'sem título') + '. Representação sugerida: ' + visual + '.',
      'Baseie a imagem exclusivamente no conteúdo fornecido. Não acrescente fatos, objetos, números, medidas, fórmulas, relações causais ou partes anatômicas que não estejam sustentados pelo texto.',
      'Não escreva palavras, letras, legendas ou números na imagem. Deixe espaço visual limpo para legendas que serão inseridas pelo professor no material.',
      'Use composição clara, proporções coerentes, fundo claro, azul-marinho e amarelo como cores de apoio, contornos limpos e poucos elementos.',
      'A imagem deve funcionar como apoio à explicação, não substituir o texto nem afirmar algo além dele.',
      'Se o conteúdo não permitir uma representação específica, faça uma cena contextual discreta sem inventar detalhes.',
      'Conteúdo de referência: ' + source
    ].join('\n\n');
  }

  function previewIllustration(block, material) {
    if (!block || !material) return '';
    const m = normalize(material);
    if (!m.poster || m.poster.interiorStyle !== 'caderno' || m.poster.illustrationsEnabled === false) return '';
    const b = block && typeof block === 'object' ? Object.assign({}, m.blocks.find((x) => x.id === block.id) || {}, block) : m.blocks[0];
    if (b.svg || b.image || !b.illustration || b.illustration.recipe || b.illustration.enabled === false || !ILLUSTRATED_ENGINE) return '';
    const content = String(b.content || '');
    const spec = ILLUSTRATED_ENGINE.infer({ title: b.title, content, discipline: m.discipline, topic: m.topic, stage: m.level });
    if (!spec || spec.kind === 'none') return '';
    const inferred = ILLUSTRATED_ENGINE.planComposition({ content, kind: spec.kind }).layout;
    const layout = b.illustration.layout === 'auto' ? inferred : b.illustration.layout;
    const svg = sanitizeSvg(ILLUSTRATED_ENGINE.render(spec));
    if (!svg) return '';
    return '<div class="preview ml-auto-illustration-preview"><div class="ml-auto-preview-meta">Prévia automática · ' + esc(spec.kind) + ' · composição ' + esc(layout) + '</div><div class="fig ml-illustration ml-illustration--' + esc(layout) + '" data-layout="' + esc(layout) + '">' + svg + '</div></div>';
  }

  function folhaPendencias(material) {
    const m = normalize(material);
    return m.blocks.filter((b) => b.illustration && b.illustration.recipe && b.illustration.enabled !== false).map((b) => {
      const erros = FOLHA ? FOLHA.validar(b.illustration.recipe) : [{ mensagem: 'Motor da Folha de Investigação indisponível.' }];
      const revisao = illustrationReviewStatus(b);
      return { blockId: b.id, title: b.title, erros, revisao, ok: !erros.length && revisao.reviewed };
    }).filter((x) => !x.ok);
  }
  function folhaHtml(b, perfil, opcoes) {
    if (!b.illustration || !b.illustration.recipe || b.illustration.enabled === false) return '';
    if (!FOLHA) return '<section class="mlfolha mlfolha--invalida" role="alert"><h4>Folha de Investigação inválida</h4><p>Motor da folha indisponível nesta instalação.</p></section>';
    const html = FOLHA.renderizar(b.illustration.recipe, Object.assign({}, opcoes || {}, { perfil: perfil === 'estudante' ? 'estudante' : 'docente' }));
    return html.replace(/<svg[\s\S]*?<\/svg>/, (svg) => sanitizeSvg(svg));
  }
  function qrFolhaAprovadoHtml(b, conteudo) {
    if (!(b.mathlab && b.mathlab.sugestao && b.mathlab.sugestao.status === 'aprovado')) return '';
    return qrModulosHtml(b, conteudo);
  }
  function toApostila(m, o) {
    m = normalize(m); o = o || {};
    if ((o.perfil || 'docente') === 'estudante') {
      const pendencias = folhaPendencias(m);
      if (pendencias.length) {
        const nomes = pendencias.map((x) => '“' + x.title + '”' + (x.erros.length ? ' (inválida: ' + x.erros[0].mensagem + ')' : ' (aguardando revisão docente atual)')).join('; ');
        throw new Error('Exportação do estudante bloqueada: Folha de Investigação precisa de revisão docente atual e parâmetros válidos em ' + nomes + '. A prévia do professor continua liberada.');
      }
    }
    const perfil = o.perfil || 'docente';
    const theme = (m.poster && m.poster.theme) || 'alegre';
    const isEd = !m.poster || m.poster.interiorStyle !== 'ludico';
    const isCad = !!(m.poster && m.poster.interiorStyle === 'caderno');
    const isCadEco = isCad && (o.semPauta === true || !!(m.poster && m.poster.cadernoSemPauta === true));
    const BUDGET = isEd ? 640 : 580;
    const pages = []; /* cada página: { kind, html, title } */
    const lg = m.poster ? logoHtml(m.poster.logoChoice) : '';
    const emblemSmall = emblemFor(m.epistemicType || 'geral', 40);
    const emblemGuide = emblemFor(m.epistemicType || 'geral', 84);
    const av = m.poster && hasAuthorPhoto(m.poster.avatarChoice) ? avatarHtml(m.poster.avatarChoice, 'ml-av', m.epistemicType) : '';
    const head = (pn) => isEd
      ? '<div class="mlph"><div class="mlph-left">' + (lg || emblemSmall) + '<div><b>' + esc(m.title) + '</b><small>' + [m.discipline, m.level].filter(Boolean).map(esc).join(' · ') + '</small></div></div><span class="mlph-pg">' + (pn || '') + '</span></div>'
      : '<div class="mlph"><div class="mlph-left">' + (lg || emblemSmall) + '<div><b>' + esc(m.title) + '</b><small>' + [m.discipline, m.level].filter(Boolean).map(esc).join(' · ') + '</small></div></div><span class="mlph-badge">' + esc(m.author || DEFAULT_AUTHOR) + '</span></div>';
    const card = (n, icon, label, inner, c, ttl, ped, tp, extraClass) => '<section class="mlc mlmove' + (extraClass ? ' ' + esc(extraClass) : '') + '"' + (tp ? ' data-tp="' + esc(tp) + '"' : '') + ' data-n="' + (typeof n === 'number' ? n : '') + '" data-t="' + esc(ttl || '') + '" style="--c:var(--c' + c + ')"><div class="mlc-tag"><span class="mlc-num">' + n + '</span>' + (isEd ? '' : icon + ' ') + esc(label) + '</div>' + (ped ? '<div class="mlc-ped">' + esc(ped) + '</div>' : '') + inner + '</section>';

    /* abertura do miolo: percurso histórico-cultural */
    const profLabel = m.contentProfile === 'expositivo' ? 'Expositivo' : m.contentProfile === 'expositivo_visual' ? 'Expositivo Visual' : m.contentProfile === 'pratica' ? 'Prática' : 'Completo';
    const editionPill = perfil === 'estudante' ? '📘 Caderno do Estudante' : '📗 Caderno do Professor';
    let intro = '<div id="ml-toc"></div>@@HEAD@@<h2 class="mlh2">Antes de começar</h2><p class="mlsub-hand">Percurso de mediação, dos conhecimentos cotidianos aos científicos</p><div class="mlinfo">' +
      [m.discipline, m.level, editionPill, '🤝 Mediação PHC'].filter(Boolean).map((x) => '<span>' + esc(x) + '</span>').join('') + '</div>';
    if (isEd) intro += '<div class="mled-guide mlmove"><div class="mled-guide-emblema">' + emblemGuide + '</div><div>@@TOC@@</div></div>';
    if (m.poster && m.poster.videoUrl && /^https?:\/\//i.test(m.poster.videoUrl)) {
      intro += '<a class="mlvid mlmove" href="' + esc(m.poster.videoUrl) + '" target="_blank" rel="noopener"><div><strong>▶ Videoaula complementar</strong><span>' + esc(m.poster.videoTitle || m.title) + '</span></div><span>Abrir ↗</span></a>';
    }
    if (m.prerequisites.length) intro += card('🔑', '', 'O que você já traz (Conceitos cotidianos)', '<ul>' + m.prerequisites.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul>', 2);
    if (m.objectives.length) intro += card('🎯', '', 'Para onde vamos juntos (Objetivos na ZDP)', '<ul>' + m.objectives.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul>', 1);
    if (!isEd) intro += '<div class="mlmove mltocwrap">@@TOC@@</div>';
    /* Apresentação ao professor: só no Caderno do Professor, montada com dados do próprio material */
    if (perfil !== 'estudante') {
      const L = (arr) => '<ul>' + arr.map((x) => '<li>' + x + '</li>').join('') + '</ul>';
      const cur = m.curriculum || {};
      const nBl = (t) => m.blocks.filter((b) => b.type === t).length;
      const porNome = m.blocks.filter((b) => b.title && b.type !== 'gabarito' && b.type !== 'acessibilidade' && /^(aula|encontro|sess[aã]o|etapa|unidade)\s*\d+/i.test(String(b.title).trim()));
      const vistos = {};
      const aulas = porNome.length ? porNome.filter((b) => { const k = /^([^\d]*\d+)/.exec(String(b.title).trim().toLowerCase())[1]; if (vistos[k]) return false; vistos[k] = 1; return true; }) : m.blocks.filter((b) => b.type === 'conceito' && b.title);
      const nQ = m.questions ? m.questions.length : 0;
      const resumo = [];
      if (m.duration) resumo.push('<strong>Duração prevista:</strong> ' + esc(m.duration) + '.');
      if (m.topic) resumo.push('<strong>Tema:</strong> ' + esc(m.topic) + '.');
      if (m.level) resumo.push('<strong>Etapa:</strong> ' + esc(m.level) + '.');
      if (cur.bimestres && cur.bimestres.length) resumo.push('<strong>Bimestre:</strong> ' + cur.bimestres.map((b) => esc(b) + 'º').join(', ') + '.');
      if (cur.bnccCodigos && cur.bnccCodigos.length) resumo.push('<strong>Habilidades BNCC:</strong> ' + cur.bnccCodigos.map(esc).join(', ') + '.');
      if (cur.objetivoIds && cur.objetivoIds.length) resumo.push('<strong>Objetivos do Currículo:</strong> ' + cur.objetivoIds.map(esc).join(', ') + (cur.versaoCurricular ? ' (versão ' + esc(cur.versaoCurricular) + ')' : '') + '.');
      const temDoc = m.blocks.some((b) => b.type !== 'gabarito' && b.type !== 'acessibilidade' && semSecoesDocentes(b.content) !== String(b.content || '').trim());
      const soProf = [];
      if (nBl('gabarito')) soProf.push('Gabarito comentado, com a resolução e o comentário de mediação de cada nível.');
      if (nBl('acessibilidade')) soProf.push('Página de acessibilidade e Desenho Universal para a Aprendizagem, com as barreiras previstas e os apoios.');
      if (temDoc) soProf.push('Tempo sugerido, perguntas para a mediação e o que cada erro revela, dentro de cada aula.');
      if (m.limitations && m.limitations.length) soProf.push('Declaração do que o material não cobre ou não confirmou.');
      const mlIds = [];
      m.blocks.forEach((b) => { const c = CATALOGO.citados(b.content); c.validos.concat(c.invalidos).forEach((id) => { if (mlIds.indexOf(id) < 0) mlIds.push(id); }); });
      let ap = '@@HEAD@@<h2 class="mlh2">Apresentação ao professor</h2><p class="mlsub-hand">Como este material foi pensado e como usá-lo</p><div class="mlinfo">' +
        [m.discipline, m.level, '📗 Caderno do Professor'].filter(Boolean).map((x) => '<span>' + esc(x) + '</span>').join('') + '</div>';
      if (resumo.length) ap += card('📌', '', 'Em resumo', L(resumo), 1);
      if (m.objectives.length) ap += card('🎯', '', 'O que o estudante deve conseguir fazer', '<ul>' + m.objectives.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul>', 1);
      if (aulas.length) ap += card('🗂️', '', 'Sequência das aulas', '<ol>' + aulas.map((b) => '<li>' + esc(b.title) + '</li>').join('') + '</ol>', 2);
      const mat = ['O material reúne ' + [nBl('exemplo') && nBl('exemplo') + ' conjunto' + (nBl('exemplo') > 1 ? 's' : '') + ' de exemplos resolvidos', nBl('exercicios') && nBl('exercicios') + ' conjunto' + (nBl('exercicios') > 1 ? 's' : '') + ' de exercícios graduados', nBl('atividade') && nBl('atividade') + ' atividade' + (nBl('atividade') > 1 ? 's' : '')].filter(Boolean).join(', ') + '.'];
      if (soProf.length) mat.push('O Caderno do Estudante sai do mesmo material e <strong>não traz</strong>:');
      ap += card('📖', '', 'Como o material está organizado', '<p>' + mat[0] + '</p>' + (soProf.length ? '<p>' + mat[1] + '</p>' + L(soProf.map(esc)) : ''), 3);
      if (mlIds.length) ap += card('💻', '', 'Fixação no MathLab', '<p>O estudante treina em módulos do MathLab, que mostram uma explicação quando ele erra.</p>' + L(mlIds.map((id) => '<a href="' + esc(CATALOGO.link(id) || (CATALOGO.BASE + '#' + id)) + '" target="_blank" rel="noopener">Módulo ' + esc(id) + '</a>')), 2);
      const conf = [];
      if (m.calculations && m.calculations.length) conf.push('O contrato declara ' + m.calculations.length + ' cálculos para conferência automática com frações exatas. Essa conferência acontece no site, na auditoria do material.');
      if (nQ) conf.push('Há ' + nQ + ' questões registradas com o modo de verificação de cada uma.');
      conf.push('A revisão pedagógica é sua: confira se o nível, o ritmo e os exemplos servem à sua turma antes de imprimir.');
      (m.limitations || []).forEach((x) => conf.push(esc(x)));
      ap += card('✅', '', 'Antes de usar', L(conf), 4);
      pages.push({ kind: 'intro', html: ap, title: 'Apresentação ao professor' });
    }
    pages.push({ kind: 'intro', html: intro, title: 'Antes de começar' });

    /* páginas de conteúdo: empacota por peso */
    let cur = null, w = 0, n = 0;
    const open = () => { cur = { kind: 'content', html: '@@HEAD@@', title: '', items: [] }; pages.push(cur); w = 0; };
    const useChar = !!(m.poster && m.poster.showCharacter === true);
    const calloutHtml = (kind, textHtml, extraCls) => {
      const c = CALLOUTS[kind] || CALLOUTS.dica;
      const pose = useChar ? CALLOUT_POSE[kind] || 'avatars/prof-ale_confiante.png' : '';
      return '<div class="mlco ' + c[1] + (extraCls ? ' ' + extraCls : '') + (pose ? ' mlco-char' : '') + '">' +
        (pose ? '<img src="' + assetSrc(pose) + '" alt="Professor Alê: ' + esc(c[0]) + '">' : '') +
        '<div><h4>' + c[0] + '</h4>' + textHtml + '</div></div>';
    };
    const visibleBlocks = perfil === 'estudante'
      ? m.blocks.filter((b) => b.type !== 'gabarito' && b.type !== 'acessibilidade')
      : m.blocks;
    visibleBlocks.forEach((b) => {
      const blockContent = perfil === 'estudante' ? semSecoesDocentes(b.content) : b.content;
      const svgRevelacaoAluno = perfil === 'estudante' && ganchoAtivoRevelacao(b, 'svg');
      const imagemRevelacaoAluno = perfil === 'estudante' && ganchoAtivoRevelacao(b, 'imagem');
      const temFolha = !!(b.illustration && b.illustration.recipe && b.illustration.enabled !== false);
      const canAutoIllustrate = isCad && !temFolha && m.poster.illustrationsEnabled !== false && b.illustration.enabled !== false && !b.svg && !b.image && !svgRevelacaoAluno && !imagemRevelacaoAluno && ILLUSTRATED_ENGINE;
      const illustrationSpec = canAutoIllustrate
        ? ILLUSTRATED_ENGINE.infer({ title: b.title, content: blockContent, discipline: m.discipline, topic: m.topic, stage: m.level })
        : null;
      const hasGeneratedIllustration = !!(illustrationSpec && illustrationSpec.kind !== 'none');
      const bw = blockWeight(b, blockContent) + (hasGeneratedIllustration ? 190 : 0);
      if (!cur || (w > 0 && w + bw > BUDGET)) open();
      n += 1; w += bw;
      const co = b.callout ? calloutHtml(b.callout.kind, inline(b.callout.text), '') : '';
      const corpo = renderMarkdown(blockContent);
      const generatedIllustration = hasGeneratedIllustration ? ILLUSTRATED_ENGINE.render(illustrationSpec) : '';
      const inferredLayout = hasGeneratedIllustration
        ? ILLUSTRATED_ENGINE.planComposition({ content: blockContent, kind: illustrationSpec.kind }).layout
        : 'stacked';
      const illustrationLayout = b.illustration.layout === 'auto' ? inferredLayout : b.illustration.layout;
      const illustrationHtml = b.svg && !svgRevelacaoAluno
        ? '<div class="fig">' + sanitizeSvg(b.svg) + '</div>'
        : (generatedIllustration ? '<div class="fig ml-illustration ml-illustration--' + illustrationLayout + '" data-generated-by="mathlab-illustrated-engine" data-layout="' + illustrationLayout + '" data-kind="' + esc(illustrationSpec.kind) + '">' + sanitizeSvg(generatedIllustration) + '</div>' : '');
      const contentHtml = (isCad && NUM_DESTAQUE_TIPOS.has(b.type) ? destacarNumeros(corpo) : corpo);
      const folha = temFolha ? folhaHtml(b, perfil, { pretoBranco: o.pretoBranco === true || !!(m.poster && m.poster.pretoBranco), economico: isCadEco }) : '';
      const orderedBody = temFolha ? contentHtml + folha + illustrationHtml : (illustrationLayout === 'side' ? illustrationHtml + contentHtml : contentHtml + illustrationHtml);
      cur.html += card(n, BLOCK_TYPES[b.type][1], b.title, orderedBody + ganchoHtml(b, perfil) + (imagemRevelacaoAluno ? '' : renderBlockImageHtml(b.image)) + (temFolha ? qrFolhaAprovadoHtml(b, blockContent) : qrModulosHtml(b, blockContent)) + co, BLOCK_COLOR[b.type] || 1, b.title, BLOCK_PEDAGOGY[b.type] || '', b.type, temFolha ? 'mlc-folha' : (hasGeneratedIllustration ? 'mlc-illustrated mlc-illustrated--' + illustrationLayout : ''));
      cur.items.push({ n: n, title: b.title });
    });

    /* página final: em resumo + minha síntese + sobre o autor + colofão */
    let fin = '@@HEAD@@<h2 class="mlh2">Em resumo e síntese</h2>';
    const sm = (m.poster && m.poster.summary) || [];
    if (sm.length) fin += '<div class="mlsum mlmove">' + sm.map((s) => '<div><i>' + esc(s.icon || '⭐') + '</i><strong>' + esc(s.label) + '</strong>' + esc(s.text || '') + '</div>').join('') + '</div>';
    if (m.poster && m.poster.goldTip) fin += calloutHtml('dica', esc(m.poster.goldTip), 'mlmove');
    if (m.poster && m.poster.attention) fin += calloutHtml('atencao', esc(m.poster.attention), 'mlmove');
    fin += '<div class="mlsynth mlmove"><h3>✍️ Minha Síntese (Registro do Estudante)</h3>' +
      '<div class="mlsynth-q">1. O que eu já percebia no dia a dia sobre este tema:</div><div class="mlsynth-line"></div>' +
      '<div class="mlsynth-q">2. A ideia científica principal que aprendi hoje:</div><div class="mlsynth-line"></div>' +
      '<div class="mlsynth-q">3. Uma dúvida ou exemplo próprio para discutir em aula:</div><div class="mlsynth-line"></div></div>';
    if (m.references.length) fin += card('📚', '', 'Referências', '<ul class="mlrefs">' + m.references.map((r) => '<li>' + esc(r.authors) + ' (' + esc(r.year) + '). <em>' + esc(r.title) + '</em>. ' + esc(r.venue) + (r.doi ? ' DOI: ' + esc(r.doi) : '') + ' <small>[acesso: ' + esc(r.accessLevel) + ']</small></li>').join('') + '</ul>', 3);
    if (perfil !== 'estudante' && m.limitations.length) fin += card('⚠️', '', 'Sobre este material', '<ul>' + m.limitations.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul>', 4);
    if (qrPlataformaAtivo(m, o)) fin += qrPlataformaHtml(120);
    fin += '<div class="mlauthor-box mlmove">' + (m.poster && m.poster.avatarChoice !== 'svg' ? av : '') + '<div><strong>' + esc(m.author || DEFAULT_AUTHOR) + '</strong><br></div></div>';
    if (perfil !== 'estudante') fin += '<div class="mlcolophon mlmove" id="ml-colophon"><div><b>Título:</b> ' + esc(m.title) + '</div><div><b>Autoria:</b> ' + esc(m.author || DEFAULT_AUTHOR) + '</div><div><b>Perfil:</b> ' + esc(profLabel) + '</div><div><b>Estilo do miolo:</b> ' + (isCad ? ('Caderno ilustrado' + (isCadEco ? ' (econômico sem linhas)' : ' (com pauta)')) : (isEd ? 'Editorial Clean' : 'Lúdico / HQ')) + '</div><div><b>Tipografia:</b> ' + (isCad ? 'Patrick Hand · Fredoka · Nunito' : 'Fredoka · Caveat · Nunito') + '</div><div><b>Formato:</b> A4 · Versão ' + VERSION + '</div></div>';
    pages.push({ kind: 'final', html: fin, title: 'Em resumo' });

    /* numeração das páginas: Capa Clean (1) + Folha de Rosto/Pôster (2) + [Infográfico de Abertura (3)] + Miolo */
    const hasPoster = !!(m.poster && o.cover !== false);
    const hasCleanCover = !!(hasPoster && m.poster.coverClean !== false && o.cleanCover !== false);
    const hasOpeningInfo = !!(o.openingInfographic === true || (m.poster && m.poster.openingInfographic === true && o.openingInfographic !== false));
    const coverCount = (hasCleanCover ? 1 : 0) + (hasPoster ? 1 : 0) + (hasOpeningInfo ? 1 : 0);
    const first = coverCount + 1;
    const total = pages.length + coverCount;
    const toc = [];
    pages.forEach((p, i) => { p.pn = first + i; if (p.items) p.items.forEach((it) => toc.push('<li><b>' + it.n + '.</b> ' + esc(it.title) + '<i></i><b>pág. ' + p.pn + '</b></li>')); });
    const tocHtml = toc.length ? '<h2 class="mlh2" style="margin-top:4px;font-size:22px">Nesta apostila</h2><ul class="mltoc">' + toc.join('') + '</ul>' : '';
    const out = [];
    if (hasCleanCover) out.push('<div class="mlpage mlcover mlcleanwrap" id="ml-top">' + renderCleanCover(m, { semPauta: isCadEco }) + '</div>');
    if (hasPoster) out.push('<div class="mlpage mlcover"' + (!hasCleanCover ? ' id="ml-top"' : '') + '>' + renderPoster(m.poster, m.author, m.epistemicType) + '</div>');
    if (hasOpeningInfo) out.push('<div class="mlpage mlcover mlopenwrap">' + renderOpeningInfographic(m) + '</div>');
    pages.forEach((p) => {
      const nav = isEd ? '<span class="mlnav"><a href="#ml-toc" title="Sumário">📑</a><a href="#ml-top" title="Início">🏠</a></span>' : '';
      out.push('<div class="mlpage" data-kind="' + p.kind + '">' + p.html.replace('@@HEAD@@', head(p.pn)).replace('@@TOC@@', tocHtml) + '<div class="mlpf">' + nav + '<span>MathLab Educação · ' + esc(m.title) + (m.author ? ' · ' + esc(m.author) : '') + '</span><span>' + p.pn + ' / ' + total + '</span></div></div>');
    });
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(m.title) + ' (apostila)</title>' + getLocalFontsStyleTag({ poster: true, apostila: true }) + getKatexStyleTag() + '<style>' + COVER_CSS + '\n' + POSTER_CSS + '\n' + INFOGRAPHIC_CSS + '\n' + BOOK_CSS + '</style></head><body><div class="mlbook' + (isEd ? ' ml-ed' : '') + (isCad ? ' ml-cad' : '') + (isCadEco ? ' ml-cad-eco' : '') + '" style="' + themeStyle(theme) + '">' + out.join('\n') + '</div>' + BOOK_SCRIPT + '</body></html>';
  }

  /* ---------- esqueleto offline (honesto: não finge conteúdo) ---------- */
  const TEMPLATES = {
    formal: [['problematizacao', 'Situação-problema', 'Uma situação do cotidiano que só se resolve com este conceito.'], ['conceito', 'Definição e propriedades', 'Definição precisa, propriedades, justificativa ou demonstração.'], ['exemplo', 'Exemplos resolvidos', 'Dois ou três exemplos passo a passo, do simples ao mais elaborado.'], ['exercicios', 'Exercícios graduados', 'Itens numerados em níveis (básico, médio, desafio).'], ['gabarito', 'Gabarito comentado', 'Resposta e comentário de cada item.']],
    empirica: [['problematizacao', 'Fenômeno e pergunta', 'Fenômeno observável e a pergunta que ele provoca.'], ['conceito', 'Modelo e grandezas', 'Modelo explicativo, grandezas, unidades, limites de validade.'], ['exemplo', 'Evidência ou experimento', 'Dados, experimento simples ou observação que sustenta o modelo.'], ['exercicios', 'Aplicações', 'Problemas numerados que usam o modelo.'], ['gabarito', 'Gabarito comentado', 'Resolução comentada.']],
    interpretativa: [['problematizacao', 'Questão central', 'Pergunta que abre o debate.'], ['contexto', 'Contexto histórico e conceitual', 'Quem, quando, em que cenário surgem as ideias.'], ['conceito', 'Conceitos e argumentos', 'Conceitos-chave e a estrutura dos argumentos.'], ['exemplo', 'Análise de texto ou obra', 'Trecho-fonte (cite a fonte) e leitura guiada.'], ['atividade', 'Debate e objeções', 'Perguntas e objeções para discussão em sala.']],
    historica: [['problematizacao', 'Pergunta histórica', 'Questão que orienta o estudo.'], ['contexto', 'Contexto e temporalidade', 'Recorte de tempo e espaço, antecedentes.'], ['conceito', 'Narrativa e processos', 'Fatos, agentes, causas e consequências.'], ['exemplo', 'Análise de fonte', 'Documento ou imagem com perguntas de leitura (cite a fonte).'], ['atividade', 'Linha do tempo e produção', 'Atividade de organização e interpretação.']],
    linguistica: [['problematizacao', 'Uso real da língua', 'Texto ou situação em que o tema aparece.'], ['conceito', 'Regra e variação', 'Norma, exceções e variação de uso.'], ['exemplo', 'Análise de exemplos', 'Frases ou textos analisados.'], ['exercicios', 'Prática', 'Exercícios numerados graduados.'], ['atividade', 'Produção', 'Proposta de escrita ou fala.']],
    pratica: [['problematizacao', 'Para que serve', 'Situação real de uso da habilidade.'], ['conceito', 'Passo a passo', 'Procedimento em etapas.'], ['exemplo', 'Demonstração', 'Exemplo feito com todos os cuidados.'], ['atividade', 'Prática guiada', 'Tarefa com critérios de sucesso.'], ['avaliacao', 'Critérios de avaliação', 'Rubrica simples.']],
    geral: [['problematizacao', 'Problematização', 'Pergunta inicial.'], ['conceito', 'Desenvolvimento', 'Explicação organizada do tema.'], ['exemplo', 'Exemplos', 'Exemplos concretos.'], ['exercicios', 'Atividades', 'Itens numerados.'], ['gabarito', 'Respostas comentadas', 'Respostas.']],
  };

  function scaffold(r) {
    r = r || {};
    const t = r.type && r.type !== 'auto' && EPISTEMIC[r.type] ? r.type : detectType(r.discipline);
    const labels = EPISTEMIC[t].labels;
    const baseBlocks = TEMPLATES[t].map((x) => ({ type: x[0], title: x[1], content: '[PREENCHER: ' + x[2] + ']' })).concat([{ type: 'acessibilidade', title: 'Acessibilidade', content: '[PREENCHER: formas alternativas de representar e de participar]' }]);
    const blocks = Array.isArray(r.sections) && r.sections.length
      ? SECTION_CATALOG.filter((s) => s[0] !== 'referencias' && r.sections.includes(s[0])).map((s) => {
          const found = baseBlocks.find((b) => b.type === s[0]);
          return found || { type: s[0], title: BLOCK_TYPES[s[0]] ? BLOCK_TYPES[s[0]][0] : s[1], content: '[PREENCHER: ' + s[1] + ']' };
        })
      : baseBlocks;
    const m = normalize({
      title: r.topic || 'Novo material', discipline: r.discipline, level: r.level, topic: r.topic, duration: r.duration, epistemicType: t,
      contentProfile: CONTENT_PROFILES[r.contentProfile] ? r.contentProfile : 'completo',
      objectives: ['[PREENCHER: objetivo de aprendizagem 1]', '[PREENCHER: objetivo de aprendizagem 2]'],
      prerequisites: ['[PREENCHER: o que o estudante já precisa saber]'],
      blocks: blocks.length ? blocks : baseBlocks,
      limitations: ['Esqueleto gerado offline, sem IA: nenhum conteúdo foi produzido nem pesquisado.'],
      poster: { title: r.topic || 'Título', subtitle: '[PREENCHER: subtítulo curto]', mascot: '', sections: labels.map((l) => ({ label: l, title: '', text: '[PREENCHER: até 25 palavras]' })), goldTip: '[PREENCHER]', didYouKnow: '[PREENCHER]', attention: '[PREENCHER]', summary: [{ icon: '⭐', label: '[PREENCHER]', text: '' }], theme: 'alegre' },
      meta: { generatedBy: 'offline-scaffold' },
    });
    return m;
  }

  /* ---------- exemplo completo (Matemática, 7º ano) ---------- */
  function demo() {
    return normalize({
      schema: SCHEMA, title: 'Soma de números inteiros', discipline: 'Matemática', level: '7º ano do Ensino Fundamental', topic: 'Adição de números inteiros', duration: '2 aulas de 50 minutos', epistemicType: 'formal',
      objectives: ['Calcular a soma de números inteiros de mesmo sinal e de sinais diferentes', 'Representar somas de inteiros na reta numérica', 'Interpretar situações do cotidiano (temperatura, saldo, elevador) como somas de inteiros'],
      prerequisites: ['Reconhecer números positivos, negativos e o zero', 'Localizar inteiros na reta numérica', 'Noção de módulo (distância até o zero)'],
      blocks: [
        { type: 'problematizacao', title: 'Temperatura, saldo e elevador', callout: { kind: 'sabia', text: 'Termômetros, extratos bancários e painéis de elevador usam números negativos todos os dias.' }, content: 'De manhã o termômetro marca **−3 °C**. Até o meio-dia a temperatura sobe 8 graus. Quanto marca agora?\n\nOutra situação: o saldo de uma conta é **−R$ 40** e a pessoa deposita R$ 25. Ela ficou com dinheiro sobrando ou ainda está devendo?\n\nPara responder, precisamos somar números positivos e negativos. É isso que vamos aprender.' },
        { type: 'conceito', title: 'Somando números inteiros', callout: { kind: 'dica', text: 'Números opostos se anulam: (+6) + (−6) = 0. Procure esse par antes de calcular.' }, content: '### Mesmo sinal\nSome os **módulos** e mantenha o sinal.\n\n- (+3) + (+5) = +8\n- (−3) + (−5) = −8\n\n### Sinais diferentes\nSubtraia o menor módulo do maior e use o sinal do número de **maior módulo**.\n\n- (−7) + (+4): módulos 7 e 4; 7 − 4 = 3; o maior módulo é o de −7; resultado **−3**\n- (+9) + (−2) = **+7**\n\n### Números opostos\nA soma de um número com o seu oposto é zero: $a + (−a) = 0$. Exemplo: (+6) + (−6) = 0.' },
        { type: 'visual', title: 'Somar é andar na reta', content: 'Começando em −2 e somando +5, andamos cinco passos para a direita e chegamos em **+3**. Somar um número positivo é andar para a direita; somar um negativo é andar para a esquerda.', svg: numberLine({ min: -6, max: 6, jump: { from: -2, by: 5 }, title: 'Soma (−2) + (+5) = +3 na reta numérica' }) },
        { type: 'exemplo', title: 'Exemplos resolvidos', callout: { kind: 'prova', text: 'Provas costumam misturar situações de temperatura e saldo. Traduza o texto para uma soma de inteiros.' }, content: '1. **(−8) + (+3)**: sinais diferentes; 8 − 3 = 5; o maior módulo é 8 (negativo); resultado **−5**.\n2. **Temperatura**: (−3) + (+8) = **+5**, ou seja, 5 °C.\n3. **Saldo**: (−40) + (+25): 40 − 25 = 15; o maior módulo é o de −40; resultado **−15**. A pessoa ainda deve R$ 15.' },
        { type: 'atividade', title: 'Atividade orientada: andando na reta', content: 'Desenhe uma reta numérica de −10 a 10. Para cada soma, marque o ponto de partida e desenhe os saltos:\n\n- a) (+4) + (−7)\n- b) (−5) + (−3)\n- c) (−6) + (+6)\n\nDepois, escreva com suas palavras: o que acontece com o resultado quando somamos números de sinais diferentes?' },
        { type: 'exercicios', title: 'Exercícios graduados', content: '**Nível 1: mesmo sinal**\n\n1. (+6) + (+9)\n2. (−4) + (−11)\n\n**Nível 2: sinais diferentes**\n\n3. (−8) + (+3)\n4. (+10) + (−10)\n5. (−12) + (+20)\n6. (+7) + (−15)\n\n**Nível 3: problemas**\n\n7. Um elevador está no 2º subsolo (−2) e sobe 5 andares. Em que andar chega?\n8. Mariana tinha saldo de −R$ 60, recebeu R$ 45 e depois gastou R$ 20. Qual o saldo final?' },
        { type: 'gabarito', title: 'Gabarito comentado', content: '1. +15\n2. −15\n3. −5 (8 − 3 = 5, sinal do −8)\n4. 0 (números opostos)\n5. +8 (20 − 12 = 8, sinal do +20)\n6. −8 (15 − 7 = 8, sinal do −15)\n7. +3: chega ao 3º andar, pois (−2) + (+5) = +3\n8. −35: (−60) + (+45) = −15 e depois (−15) + (−20) = −35' },
        { type: 'nota', title: 'Erros comuns', callout: { kind: 'atencao', text: 'O sinal do resultado é o do número de MAIOR módulo, não o do primeiro número.' }, content: '- Somar os módulos quando os sinais são diferentes: (−3) + (+5) **não** é −8.\n- Esquecer de usar o sinal do número de maior módulo.\n- Confundir o sinal de um número com o sinal da operação.' },
        { type: 'avaliacao', title: 'Verificação rápida', content: '1. Calcule (−9) + (+4).\n2. Calcule (−5) + (−6).\n3. Explique por que (+8) + (−8) = 0.\n\n**Critérios:** acerta o valor; indica o sinal corretamente; justifica usando módulo ou reta numérica.' },
        { type: 'acessibilidade', title: 'Estratégias de acessibilidade', content: '- Ler em voz alta a descrição da reta numérica (a figura tem título e descrição para leitor de tela).\n- Usar fichas de duas cores (positivas e negativas) como material concreto.\n- Oferecer a reta numérica impressa em tamanho ampliado e tempo extra nos exercícios.\n- Permitir resposta oral ou desenhada na atividade orientada.' },
      ],
      references: [],
      limitations: ['Material de demonstração: nenhuma fonte externa foi consultada na geração.', 'Conteúdo elementar de conhecimento consolidado; o professor deve conferir com o livro didático adotado.'],
      poster: {
        title: 'Soma de Números Inteiros', subtitle: 'Aprenda a somar positivos e negativos sem medo!', mascot: '',
        sections: [
          { label: 'Conceito', title: '', text: 'Os inteiros são positivos, negativos e o zero. Somar é andar na reta numérica.' },
          { label: 'Desenvolvimento', title: '', text: 'Mesmo sinal: soma os módulos e mantém o sinal. Sinais diferentes: subtrai os módulos e fica o sinal do maior.' },
          { label: 'Na prática', title: '', text: 'Aparece em temperatura, saldo bancário e elevador. Travou? Desenhe a reta.' },
          { label: 'Pegadinhas', title: '', text: '(−3) + (+5) não é −8! O sinal do resultado é o do maior módulo.' },
          { label: 'Resumo estratégico', title: '', text: 'Passo 1: veja os sinais. Passo 2: some ou subtraia os módulos. Passo 3: escolha o sinal.' },
        ],
        goldTip: 'Números opostos se anulam: (+6) + (−6) = 0.', didYouKnow: 'Termômetros e extratos bancários usam números negativos todos os dias.', attention: 'Cuidado com o sinal do número de maior módulo!',
        summary: [{ icon: '➕', label: 'Mesmo sinal', text: 'soma e mantém' }, { icon: '↔️', label: 'Sinais diferentes', text: 'subtrai; sinal do maior' }, { icon: '0️⃣', label: 'Opostos', text: 'somam zero' }, { icon: '📏', label: 'Reta', text: 'direita ou esquerda' }], theme: 'alegre',
      },
      meta: { generatedBy: 'manual', demo: true },
    });
  }

  /* ---------- Slides HTML interativos (apresentação em sala) ---------- */
  /* slidePlan: dados puros (testáveis). toSlides: um HTML único, autocontido, com navegação por teclado. */
  function slidePlan(m, o) {
    m = normalize(m); o = o || {};
    const motionProject = m.meta && m.meta.motionLabProject;
    const maxW = o.maxPalavras > 20 ? o.maxPalavras : (motionProject ? 160 : 90);
    const maxWFig = motionProject ? maxW : Math.min(maxW, 35);
    const rev = estadoRevisao(m);
    const motionSceneList = motionProject && Array.isArray(motionProject.scenes) ? motionProject.scenes.slice().sort((a,b)=>a.start-b.start) : [];
    let motionSceneIndex = 0;
    const slides = [];
    const rep = { slides: 0, blocosDivididos: 0, gabaritoOmitido: 0, densos: 0 };
    slides.push({ kind: 'capa', title: m.title, meta: [m.discipline, m.level, m.duration, m.author].filter(Boolean), status: '', validado: rev.validado });
    if (m.objectives.length) slides.push({ kind: 'lista', icon: '🎯', title: 'Objetivos de aprendizagem', items: m.objectives.slice() });
    if (m.prerequisites.length && o.prerequisitos !== false) slides.push({ kind: 'lista', icon: '🔑', title: 'Conhecimentos prévios', items: m.prerequisites.slice() });
    const listItemRe = /^\s*(?:\d+[.)]|[-*+])\s+/;
    const splitChunk = (chunk) => {
      const lines = chunk.split('\n');
      if (lines.length > 1 && lines.every((l) => listItemRe.test(l) || /^\s+\S/.test(l))) {
        const items = []; lines.forEach((l) => { if (listItemRe.test(l) || !items.length) items.push(l); else items[items.length - 1] += '\n' + l; });
        return items;
      }
      return [chunk];
    };
    m.blocks.forEach((b) => {
      if (b.type === 'gabarito' && !o.gabarito) { rep.gabaritoOmitido++; return; }
      if (b.gancho) {
        const g = b.gancho;
        const conteudo = (o.docente ? String(b.content || '') : semSecoesDocentes(b.content)).trim();
        const visualRevelacao = (g.visual.kind === 'svg' && b.svg) ? b.svg : '';
        const imagemRevelacao = g.visual.kind === 'imagem' ? normalizeBridgeImage(b.image) : null;
        slides.push({
          kind: 'bloco', tipo: b.type, icon: '🎣', label: 'Gancho de aula · ' + GANCHO_TIPOS[g.tipo], blockId: b.id,
          title: b.title,
          content: [conteudo, g.cena, g.pergunta ? '**' + g.pergunta + '**' : ''].filter(Boolean).join('\n\n'),
          start: 0, callout: null, svg: '', words: wc(g.cena + ' ' + g.pergunta), modulos: [], ganchoMomento: 1,
        });
        const aposta = [g.dados, g.opcoes.length ? g.opcoes.map((x) => '- ☐ ' + x).join('\n') : '',
          g.gamificacao.ativa ? '**' + (g.gamificacao.modo || 'Desafio') + '.** ' + g.gamificacao.regras + (g.gamificacao.criterio ? ' ' + g.gamificacao.criterio : '') : '',
          g.dadosFicticios ? '_Dados fictícios, criados para esta aula._' : (g.fonteDados ? '_Fonte dos dados: ' + g.fonteDados + '_' : '')].filter(Boolean).join('\n\n');
        if (aposta) slides.push({
          kind: 'bloco', tipo: b.type, icon: '🗳️', label: 'Gancho de aula · aposta da turma', blockId: b.id,
          title: 'Faça sua aposta', content: aposta, start: 0, callout: null, svg: '', words: wc(aposta), modulos: [], ganchoMomento: 2,
        });
        const revelacao = [g.revelacao, g.ponteConceito ? '**Ponte para o conceito:** ' + g.ponteConceito : ''].filter(Boolean).join('\n\n');
        slides.push({
          kind: 'bloco', tipo: b.type, icon: '🔎', label: 'Gancho de aula · revelação', blockId: b.id,
          title: 'Revelação', content: revelacao, start: 0, callout: b.callout || null,
          svg: ganchoVisualSvg(g) || visualRevelacao, image: imagemRevelacao, words: wc(revelacao), modulos: [], ganchoMomento: 3,
        });
        return;
      }
      const motionScene = b.type === 'visual' && motionSceneList.length ? motionSceneList[motionSceneIndex++] : null;
      const [label, icon] = motionScene ? ['Cena Motion Lab', '🎞️'] : (BLOCK_TYPES[b.type] || BLOCK_TYPES.nota);
      const base = String(b.content || '').replace(/\r\n?/g, '\n');
      const raw = (o.docente ? base : semSecoesDocentes(base)).trim();
      const modsBloco = modulosDoBloco(b, raw);
      if (!raw && !b.svg && !b.callout && !modsBloco.length) return;
      const limite = b.svg ? maxWFig : maxW;
      const headRe = /^\s*#{1,6}\s+[^\n]*$/;
      const pieces = [];
      raw.split(/\n{2,}/).forEach((c) => { if (c.trim()) splitChunk(c).forEach((x) => pieces.push(x)); });
      /* título nunca fica sozinho: cola no trecho seguinte */
      for (let k = pieces.length - 2; k >= 0; k--) {
        if (headRe.test(pieces[k])) { pieces[k + 1] = pieces[k] + '\n\n' + pieces[k + 1]; pieces.splice(k, 1); }
      }
      const groups = []; let cur = [], w = 0;
      pieces.forEach((p) => {
        const pw = wc(p);
        if (cur.length && w + pw > limite) { groups.push(cur); cur = []; w = 0; }
        cur.push(p); w += pw;
      });
      if (cur.length) groups.push(cur);
      /* sobra curta no fim volta para o slide anterior */
      if (groups.length > 1) {
        const gw = (g) => g.reduce((t, x) => t + wc(x), 0);
        const last = groups[groups.length - 1], prev = groups[groups.length - 2];
        if (gw(last) < 25 && gw(last) + gw(prev) <= limite * 1.35) { prev.push.apply(prev, last); groups.pop(); }
      }
      const posFig = slides.length;
      if (!groups.length) groups.push([]);
      if (groups.length > 1) rep.blocosDivididos++;
      groups.forEach((g, i) => {
        const text = g.join('\n\n');
        const mm = /^\s*(\d+)[.)]\s/.exec(text);
        slides.push({
          kind: 'bloco', tipo: b.type, icon, label, blockId: b.id,
          title: b.title + (groups.length > 1 ? ' (' + (i + 1) + '/' + groups.length + ')' : ''),
          content: text, start: mm ? Number(mm[1]) : 0,
          callout: i === groups.length - 1 && !(b.svg && wc(raw) > maxWFig) ? b.callout : null,
          svg: i === groups.length - 1 && b.svg && wc(raw) <= maxWFig ? b.svg : '',
          words: wc(text),
          modulos: i === groups.length - 1 ? modsBloco.map((m) => ({ id: m.id, nome: m.nome, ano: m.ano, url: CATALOGO.link(m.id) })) : [],
          motionTiming: motionScene ? { id: motionScene.id, start: motionScene.start + (motionScene.end - motionScene.start) * i / groups.length, end: motionScene.start + (motionScene.end - motionScene.start) * (i + 1) / groups.length } : null,
        });
      });
      if (b.svg && wc(raw) > maxWFig) slides.splice(posFig, 0, { kind: 'figura', tipo: b.type, icon, label, blockId: b.id, title: b.title + ' · figura', svg: b.svg, callout: b.callout, words: 0 });
    });
    if (m.references.length) slides.push({ kind: 'refs', icon: '📚', title: 'Referências', items: m.references.map((r) => [r.authors, r.year ? '(' + r.year + ')' : '', r.title, r.venue].filter(Boolean).join(' ') + (r.doi ? ' DOI: ' + r.doi : '')) });
    if (m.limitations.length) slides.push({ kind: 'lista', icon: '⚠️', title: 'Limitações documentais', items: m.limitations.slice() });
    slides.push({ kind: 'fim', title: 'Fim', meta: [m.title], status: '', validado: rev.validado, qrPlataforma: qrPlataformaAtivo(m, o) });
    slides.forEach((s) => { if (s.words > maxW * 1.4) rep.densos++; });
    rep.slides = slides.length;
    return { slides, relatorio: rep, titulo: m.title, idioma: 'pt-BR', motionDuration: motionProject && motionProject.film ? motionProject.film.duration : null };
  }

  const SLIDES_CSS = [
    ':root{--navy:#0D2B5B;--gold:#F7B500;--bg:#F8F3E6;--ink:#1d2433}',
    '*{box-sizing:border-box}html,body{margin:0;height:100%;background:#0b1730;color:var(--ink);font-family:"Segoe UI",Arial,sans-serif}',
    '.sr{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}',
    '.skip{position:absolute;left:8px;top:-60px;background:#fff;color:var(--navy);padding:8px 12px;border-radius:6px;z-index:50}.skip:focus{top:8px}',
    '.slide{background:var(--bg);color:var(--ink);width:1280px;height:720px;padding:44px 64px 56px;position:relative;overflow:hidden;display:flex;flex-direction:column;border-radius:14px;margin:0 auto 24px}',
    '.slide>h2{font-size:46px;line-height:1.1;margin:0 0 18px;color:var(--navy);border-left:10px solid var(--gold);padding-left:18px}',
    '.slide .tag{font-size:22px;font-weight:700;color:#5a4300;background:#fff3c4;border-radius:99px;padding:2px 16px;align-self:flex-start;margin-bottom:10px}',
    '.slide .body{font-size:32px;line-height:1.42;flex:1;overflow:auto;padding-right:6px}',
    '.slide .body p{margin:.35em 0}.slide .body ul,.slide .body ol{margin:.3em 0;padding-left:1.3em}.slide .body li{margin:.25em 0}',
    '.slide .body table{border-collapse:collapse;font-size:.9em}.slide .body th,.slide .body td{border:2px solid var(--navy);padding:4px 14px}.slide .body th{background:#e8edf8}',
    '.slide .body blockquote{border-left:6px solid var(--gold);margin:.4em 0;padding:2px 16px;background:#fffbea}',
    '.slide .body .math{font-family:Cambria,"Times New Roman",serif;font-style:italic}',
    '.slide .fig{text-align:center;margin:8px 0;flex:1;min-height:0}.slide .fig svg{max-width:100%;max-height:100%;height:auto;width:auto}',
    '.slide[data-motion-id]{display:grid;grid-template-columns:minmax(300px,.82fr) minmax(0,1.18fr);grid-template-rows:auto auto minmax(0,1fr) auto;column-gap:24px;row-gap:8px;align-content:stretch}',
    '.slide[data-motion-id]>.tag{grid-column:1/-1;grid-row:1}',
    '.slide[data-motion-id]>h2{grid-column:1/-1;grid-row:2;margin-bottom:8px}',
    '.slide[data-motion-id] .body{grid-column:1;grid-row:3;font-size:24px;line-height:1.3;min-height:0;overflow:auto;padding-right:8px}',
    '.slide[data-motion-id] .fig{grid-column:2;grid-row:3;display:flex;justify-content:center;align-items:center;width:100%;height:100%;min-height:0;margin:0}',
    '.slide[data-motion-id] .fig svg{width:100%;max-width:100%;max-height:100%;height:auto}',
    '.slide[data-motion-id] .co{grid-column:1/-1;grid-row:4;font-size:20px;line-height:1.25;max-height:100px;overflow:auto;margin:0}',
    '.slide .mlqr{display:flex;gap:28px;flex-wrap:wrap;margin-top:14px}.slide .mlqr-item{display:flex;gap:16px;align-items:center;background:#fff;border:3px solid var(--navy);border-radius:14px;padding:12px 18px;font-size:22px}.slide .mlqr-item svg{flex:none}.slide .mlqr-item b{display:block;margin-bottom:4px}.slide .mlqr-url{font-weight:700;color:var(--navy);word-break:break-all}',
    '.slide .co{border-left:10px solid var(--navy);background:#fff;border-radius:10px;padding:10px 18px;margin-top:12px;font-size:.78em;line-height:1.35}',
    '.slide .co.gold{border-color:#b07d00;background:#fff3b8}.slide .co.know{border-color:#0369a1;background:#e0f2fe}.slide .co.warn{border-color:#b91c1c;background:#fee2e2}.slide .co.prova{border-color:#6d28d9;background:#efe6ff}',
    '.slide .co b{display:block;font-size:.8em;letter-spacing:.3px}',
    '.slide.capa,.slide.fim{justify-content:center;background:var(--navy);color:#fff}',
    '.slide .mlqr-plat{display:flex;gap:22px;align-items:center;margin-top:26px;background:rgba(255,255,255,.08);border:2px solid var(--gold);border-radius:16px;padding:14px 22px;width:max-content;max-width:100%;font-size:24px}.slide .mlqr-plat svg{border-radius:10px;background:#fff;flex:none}.slide .mlqr-plat b{display:block;color:var(--gold);font-size:30px}.slide .mlqr-plat .mlqr-url{color:var(--gold);font-weight:700;font-size:30px}.slide .mlqr-plat .mlqr-sub{display:block;font-size:20px;color:#dbe6ff;margin-top:4px}',
    '.slide.capa h1,.slide.fim h1{font-size:68px;line-height:1.08;margin:0 0 20px;color:#fff;border-bottom:8px solid var(--gold);padding-bottom:14px}',
    '.slide.capa .meta,.slide.fim .meta{font-size:30px;color:#dbe6ff}',
    '.slide .status{margin-top:28px;font-size:24px;background:#fff;color:var(--navy);border-radius:10px;padding:8px 16px;align-self:flex-start;font-weight:700}',
    '.slide .num{position:absolute;right:28px;bottom:14px;font-size:20px;color:#475569}.slide.capa .num,.slide.fim .num{color:#c6d4f5}',
    '.slide .foot{position:absolute;left:64px;bottom:14px;font-size:18px;color:#475569}',
    /* sem JS ou impressão: slides empilhados */
    'body.no-js .slide{height:auto;min-height:720px}body.no-js .hud,body.no-js #ov{display:none}',
    /* com JS: um slide por vez, escalado */
    'body.js{overflow:hidden}body.js #deck{position:fixed;left:0;right:0;top:0;bottom:52px;display:flex;align-items:center;justify-content:center}',
    'body.js .slide{position:absolute;left:50%;top:50%;margin:0;transform-origin:center center;transform:translate(-50%,-50%) scale(var(--k,1));visibility:hidden}',
    'body.js .slide.on{visibility:visible}',
    '@media(prefers-reduced-motion:no-preference){body.js .slide.on{animation:fade .18s ease-out}@keyframes fade{from{opacity:.4}to{opacity:1}}}',
    '.hud{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:8px 14px;background:rgba(11,23,48,.92);color:#fff;z-index:20;font-size:15px}',
    '.hud button{font:inherit;background:#fff;color:var(--navy);border:2px solid var(--gold);border-radius:8px;padding:5px 12px;cursor:pointer;min-height:34px}',
    '.hud button:focus-visible,.skip:focus-visible,#ov a:focus-visible{outline:3px solid var(--gold);outline-offset:2px}',
    '.hud .bar{flex:1;height:8px;background:#35476f;border-radius:99px;overflow:hidden}.hud .bar i{display:block;height:100%;background:var(--gold);width:0}',
    '#ov{position:fixed;inset:0;background:rgba(11,23,48,.97);color:#fff;z-index:30;overflow:auto;padding:28px 36px}',
    '#ov[hidden]{display:none}#ov h2{margin:0 0 12px}#ov ol{columns:2;column-gap:36px;padding-left:1.4em;font-size:19px;line-height:1.7}#ov a{color:#ffe08a}',
    '#help{position:fixed;right:14px;bottom:56px;background:#fff;color:var(--ink);border:3px solid var(--navy);border-radius:12px;padding:12px 16px;z-index:40;max-width:360px;font-size:15px;line-height:1.5}#help[hidden]{display:none}',
    '@page{size:A4 landscape;margin:0}',
    '@media print{html,body{background:#fff!important;height:auto!important;overflow:visible!important}body.js #deck{position:static;display:block}',
    'body.js .slide,.slide{position:relative!important;left:0!important;top:0!important;transform:none!important;visibility:visible!important;width:297mm;height:209mm;margin:0;border-radius:0;page-break-after:always;break-after:page;overflow:hidden;animation:none}',
    'body .slide:last-of-type,body.js .slide:last-of-type{page-break-after:auto!important;break-after:auto!important}.hud,#ov,#help,.skip{display:none!important}.slide,.slide *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}',
  ].join('\n');

  const SLIDES_JS = '(function(){var d=document,b=d.body;var S=[].slice.call(d.querySelectorAll(".slide"));if(!S.length)return;var motion=window.MATHLAB_MOTION_TIMELINE||null,motionTimer=null,motionStart=0,lastMotionIndex=-1;b.className="js";var i=0,live=d.getElementById("live"),bar=d.getElementById("bar"),cnt=d.getElementById("cnt"),ov=d.getElementById("ov"),help=d.getElementById("help");' +
    'function fit(){var k=Math.min(innerWidth/1280,(innerHeight-52)/720);S.forEach(function(s){s.style.setProperty("--k",String(k))});}' +
    'function shrink(s){var bd=s.querySelector(".body");if(!bd)return;bd.style.fontSize="";var f=1;while(bd.scrollHeight>bd.clientHeight+2&&f>0.62){f-=0.06;bd.style.fontSize=(32*f)+"px";}}' +
    'function show(n,say){i=Math.max(0,Math.min(S.length-1,n));S.forEach(function(s,j){s.classList.toggle("on",j===i);s.setAttribute("aria-hidden",j===i?"false":"true")});shrink(S[i]);cnt.textContent=(i+1)+" / "+S.length;bar.style.width=((i+1)/S.length*100)+"%";' +
    'if(say!==false)live.textContent="Slide "+(i+1)+" de "+S.length+": "+(S[i].getAttribute("data-title")||"");try{history.replaceState(null,"","#s"+(i+1))}catch(e){}}' +
    'function stopMotion(){if(motionTimer!==null){clearTimeout(motionTimer);motionTimer=null}}' +
    'function playMotion(){if(!motion||!motion.scenes.length)return;stopMotion();motionStart=performance.now();lastMotionIndex=-1;function tick(){var t=(performance.now()-motionStart)/1000;var current=motion.scenes.find(function(x){return t>=x.start&&t<x.end});if(current&&current.index!==lastMotionIndex){show(current.index,false);lastMotionIndex=current.index}if(t<motion.duration){motionTimer=setTimeout(tick,50)}else{stopMotion()}}tick()}' +
    'function go(n){stopMotion();show(n)}function next(){go(i+1)}function prev(){go(i-1)}' +
    'function toggle(el,on){el.hidden=on===undefined?!el.hidden:!on}' +
    'function openOv(){var l=d.getElementById("ovl");l.innerHTML=S.map(function(s,j){return \'<li><a href="#s\'+(j+1)+\'" data-n="\'+j+\'">\'+(s.getAttribute("data-title")||"Slide "+(j+1)).replace(/</g,"&lt;")+"</a></li>"}).join("");toggle(ov,true);var a=l.querySelector("a");if(a)a.focus()}' +
    'function fs(){if(d.fullscreenElement){d.exitFullscreen()}else if(d.documentElement.requestFullscreen){d.documentElement.requestFullscreen()}}' +
    'd.addEventListener("keydown",function(e){if(e.ctrlKey||e.metaKey||e.altKey)return;var k=e.key;if(!ov.hidden){if(k==="Escape"||k==="o"||k==="O"){toggle(ov,false);e.preventDefault()}return}' +
    'if(k==="ArrowRight"||k==="PageDown"||k===" "||k==="Enter"){if(e.target.tagName==="BUTTON"&&(k===" "||k==="Enter"))return;next();e.preventDefault()}' +
    'else if(k==="ArrowLeft"||k==="PageUp"||k==="Backspace"){prev();e.preventDefault()}else if(k==="Home"){go(0);e.preventDefault()}else if(k==="End"){go(S.length-1);e.preventDefault()}' +
    'else if(k==="f"||k==="F"){fs()}else if(k==="o"||k==="O"){openOv()}else if(k==="?"||k==="h"||k==="H"){toggle(help)}else if(k==="Escape"){toggle(help,false)}});' +
    'd.getElementById("ovl").addEventListener("click",function(e){var a=e.target.closest("a");if(!a)return;e.preventDefault();toggle(ov,false);go(+a.getAttribute("data-n"))});' +
    'd.getElementById("bPrev").onclick=prev;d.getElementById("bNext").onclick=next;var mp=d.getElementById("bMotionPlay"),mq=d.getElementById("bMotionPause");if(mp)mp.onclick=playMotion;if(mq)mq.onclick=stopMotion;d.getElementById("bOv").onclick=openOv;d.getElementById("bFs").onclick=fs;d.getElementById("bHelp").onclick=function(){toggle(help)};' +
    'var x0=null;d.addEventListener("touchstart",function(e){x0=e.touches[0].clientX},{passive:true});d.addEventListener("touchend",function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50){dx<0?next():prev()}x0=null},{passive:true});' +
    'addEventListener("resize",function(){fit();shrink(S[i])});addEventListener("hashchange",function(){var m=/^#s(\\d+)$/.exec(location.hash);if(m)show(+m[1]-1)});' +
    'fit();var m0=/^#s(\\d+)$/.exec(location.hash);show(m0?+m0[1]-1:0,false);})();';

  function toSlides(m, o) {
    o = o || {};
    const plan = slidePlan(m, o);
    const n = plan.slides.length;
    const parts = plan.slides.map((s, idx) => {
      const id = 's' + (idx + 1), num = '<span class="num" aria-hidden="true">' + (idx + 1) + '/' + n + '</span>';
      const label = (idx + 1) + ' de ' + n + ': ' + s.title;
      const motionAttr = s.motionTiming ? ' data-motion-start="' + esc(s.motionTiming.start) + '" data-motion-end="' + esc(s.motionTiming.end) + '" data-motion-id="' + esc(s.motionTiming.id) + '"' : '';
      const head = '<section class="slide ' + s.kind + '" id="' + id + '" data-title="' + esc(s.title) + '"' + motionAttr + ' role="group" aria-roledescription="slide" aria-label="' + esc(label) + '">';
      if (s.kind === 'capa' || s.kind === 'fim') {
        const qrPlat = s.kind === 'fim' && s.qrPlataforma ? qrPlataformaHtml(170, 'mlqr-plat mlqr-plat-slide') : '';
        return head + '<h1>' + esc(s.title) + '</h1><div class="meta">' + s.meta.map(esc).join(' · ') + '</div>' + (s.status ? '<div class="status">' + esc(s.status) + '</div>' : '') + qrPlat + num + '</section>';
      }
      if (s.kind === 'lista' || s.kind === 'refs') {
        const tag = s.kind === 'refs' ? 'ul' : 'ul';
        return head + '<h2><span aria-hidden="true">' + s.icon + '</span> ' + esc(s.title) + '</h2><div class="body"><' + tag + '>' + s.items.map((x) => '<li>' + inline(x) + '</li>').join('') + '</' + tag + '></div>' + num + '</section>';
      }
      let body = '';
      if (s.kind === 'bloco') {
        body = renderMarkdown(s.content);
        if (s.start > 1) body = body.replace('<ol>', '<ol start="' + s.start + '">');
      }
      const fig = (s.svg ? '<div class="fig">' + sanitizeSvg(s.svg) + '</div>' : '') + (s.image ? renderBlockImageHtml(s.image) : '');
      const qr = s.modulos && s.modulos.length ? qrModulosHtml({ mathlab: { moduloId: s.modulos[0].id }, content: s.modulos.map((m) => m.url).join(' ') }, undefined, 168) : '';
      const co = s.callout ? '<div class="co ' + CALLOUTS[s.callout.kind][1] + '"><b>' + esc(CALLOUTS[s.callout.kind][0]) + '</b>' + inline(s.callout.text) + '</div>' : '';
      return head + '<span class="tag"><span aria-hidden="true">' + s.icon + '</span> ' + esc(s.label) + '</span><h2>' + esc(s.title) + '</h2>' + (body ? '<div class="body">' + body + '</div>' : '') + fig + qr + co + num + '</section>';
    });
    const titulo = esc(plan.titulo);
    const motionScenes = plan.slides.map((s,index)=>s.motionTiming?{index,start:s.motionTiming.start,end:s.motionTiming.end,id:s.motionTiming.id}:null).filter(Boolean);
    const motionEnabled = motionScenes.length > 0 && Number.isFinite(plan.motionDuration) && plan.motionDuration > 0;
    const motionConfig = motionEnabled ? '<script>window.MATHLAB_MOTION_TIMELINE=' + JSON.stringify({duration:plan.motionDuration,scenes:motionScenes}) + ';</script>' : '';
    const motionControls = motionEnabled ? '<button id="bMotionPlay" type="button" aria-label="Reproduzir sequência temporal">▶ Reproduzir animação</button><button id="bMotionPause" type="button" aria-label="Pausar sequência temporal">Pausar</button>' : '';
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + titulo + ' · apresentação</title>' + getKatexStyleTag() + '<style>' + SLIDES_CSS + '</style></head>' +
      '<body class="no-js"><a class="skip" href="#deck">Ir para a apresentação</a><main id="deck" aria-label="Apresentação: ' + titulo + '">' + parts.join('\n') + '</main>' +
      '<div id="live" class="sr" aria-live="polite" role="status"></div>' +
      '<nav class="hud" aria-label="Controles da apresentação"><button id="bPrev" type="button" aria-label="Slide anterior">◀</button><button id="bNext" type="button" aria-label="Próximo slide">▶</button>' + motionControls + '<span id="cnt" aria-hidden="true">1 / ' + n + '</span><div class="bar" aria-hidden="true"><i id="bar"></i></div>' +
      '<button id="bOv" type="button">Índice (O)</button><button id="bFs" type="button">Tela cheia (F)</button><button id="bHelp" type="button">Ajuda (?)</button></nav>' +
      '<div id="ov" hidden role="dialog" aria-modal="true" aria-label="Índice dos slides"><h2>Índice</h2><ol id="ovl"></ol><p>Esc fecha.</p></div>' +
      '<div id="help" hidden role="dialog" aria-label="Atalhos"><b>Atalhos</b><br>→ ↓ Espaço: próximo · ← ↑: anterior<br>Home/End: primeiro/último · O: índice · F: tela cheia<br>Imprimir (Ctrl+P): um slide por página.</div>' +
      motionConfig + '<script>' + SLIDES_JS + '</script></body></html>';
  }

  /* ---------- Banco de questões por habilidade (mathlab.bank/1) ---------- */
  const BANK_SCHEMA = 'mathlab.bank/1';
  const HABILIDADE_RE = /\b(?:EF|EM|EI)\d{2}[A-Z]{2,3}\d{2,3}[A-Z]?\b|\b(?:EF|EM|EI)\d{2}[A-Z]{2,3}\d{2,3}\b/g;
  const codigosEm = (s) => Array.from(new Set((String(s || '').toUpperCase().match(HABILIDADE_RE) || [])));
  const QUESTOES_TIPOS = ['exercicios', 'avaliacao', 'atividade'];

  /* Extrai as questões numeradas dos blocos de exercícios/avaliação/atividade. Nunca inventa habilidade:
     o código só entra se está escrito na questão, no bloco ou nos objetivos do material (e a origem fica registrada). */
  function extrairQuestoes(m) {
    m = normalize(m);
    const itens = [];
    const objCodes = codigosEm(m.objectives.join(' ') + ' ' + m.topic);
    const gabaritos = {};
    m.blocks.filter((b) => b.type === 'gabarito').forEach((b) => {
      String(b.content || '').split(/\n(?=\s*\d+[.)]\s)/).forEach((t) => { const k = /^\s*(\d+)[.)]\s+([\s\S]*)$/.exec(t); if (k && !gabaritos[k[1]]) gabaritos[k[1]] = k[2].trim(); });
    });
    m.blocks.filter((b) => QUESTOES_TIPOS.includes(b.type)).forEach((b) => {
      const content = String(b.content || '').replace(/\r\n?/g, '\n');
      const blockCodes = codigosEm(b.title + ' ' + (b.callout ? b.callout.text : ''));
      const partes = content.split(/\n(?=\s*\d+[.)]\s)/);
      let nivel = '';
      partes.forEach((p) => {
        const mm = /^\s*(\d+)[.)]\s+([\s\S]*)$/.exec(p);
        const head = /\*\*([^*]+)\*\*/.exec(p);
        if (!mm) { if (head) nivel = head[1].replace(/[:\s]+$/, ''); return; }
        let enun = mm[2].trim();
        const h2 = /\n\s*\*\*([^*]+)\*\*\s*$/.exec(enun);
        if (h2) { nivel = h2[1].replace(/[:\s]+$/, ''); enun = enun.slice(0, h2.index).trim(); }
        const qCodes = codigosEm(enun);
        const hab = qCodes.length ? qCodes : (blockCodes.length ? blockCodes : objCodes);
        itens.push({
          id: (m.title || 'material').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '#' + b.id + '-' + mm[1],
          material: m.title, disciplina: m.discipline, etapa: m.level, blocoId: b.id, blocoTipo: b.type, blocoTitulo: b.title,
          numero: Number(mm[1]), nivel, enunciado: enun,
          habilidades: hab, habilidadesOrigem: !hab.length ? 'nenhuma' : qCodes.length ? 'questao' : blockCodes.length ? 'bloco' : 'objetivos do material',
          gabarito: b.type === 'exercicios' && gabaritos[mm[1]] ? gabaritos[mm[1]] : '',
          gabaritoNota: b.type === 'exercicios' && gabaritos[mm[1]] ? 'pareado pelo número da questão; confira' : '',
        });
      });
    });
    return itens;
  }

  function bancoDeQuestoes(materiais, o) {
    o = o || {};
    const lista = Array.isArray(materiais) ? materiais : [materiais];
    const itens = [];
    lista.forEach((m) => extrairQuestoes(m).forEach((q) => itens.push(q)));
    const porHab = {};
    itens.forEach((q) => (q.habilidades.length ? q.habilidades : ['(sem habilidade declarada)']).forEach((h) => { porHab[h] = (porHab[h] || 0) + 1; }));
    return {
      schema: BANK_SCHEMA, geradoEm: o.agora || new Date().toISOString(), validado: false,
      aviso: 'Banco gerado automaticamente a partir de materiais em rascunho ou validados individualmente. Nenhuma questão foi revisada como item de banco; quem decide o uso é o professor.',
      total: itens.length, porHabilidade: porHab, itens,
    };
  }

  function listaDeExercicios(banco, o) {
    o = o || {};
    let it = (banco && banco.itens) || [];
    if (o.habilidade) it = it.filter((q) => q.habilidades.includes(String(o.habilidade).toUpperCase()));
    if (o.limite > 0) it = it.slice(0, o.limite);
    const titulo = o.titulo || ('Lista de exercícios' + (o.habilidade ? ' · ' + String(o.habilidade).toUpperCase() : ''));
    const q = it.map((x, k) => '<li value="' + (k + 1) + '"><div>' + renderMarkdown(x.enunciado) + '</div><small>' + esc(x.material) + (x.habilidades.length ? ' · ' + x.habilidades.map(esc).join(', ') : '') + '</small></li>').join('');
    const g = o.comGabarito ? '<section class="gab"><h2>Gabarito (confira antes de usar)</h2><ol>' + it.map((x, k) => '<li value="' + (k + 1) + '">' + (x.gabarito ? inline(x.gabarito) : '<em>sem gabarito pareado</em>') + '</li>').join('') + '</ol></section>' : '';
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(titulo) + '</title>' + getKatexStyleTag() + '<style>' + DOC_CSS + 'ol li{margin:12px 0}small{color:#55607a;display:block}.gab{page-break-before:always}</style></head><body><div class="doc"><h1>' + esc(titulo) + '</h1><div class="meta">' + it.length + ' questão(ões) · Rascunho: aguarda revisão do professor</div><ol>' + q + '</ol>' + g + '</div></body></html>';
  }

  /* ---------- exemplo multidisciplinar (História, 8º ano — desfaz a expectativa "só Matemática") ---------- */
  function demoHistoria() {
    return normalize({
      schema: SCHEMA,
      title: 'Revolução Industrial e o mundo do trabalho',
      discipline: 'História',
      level: '8º ano do Ensino Fundamental',
      topic: 'Revolução Industrial',
      duration: '2 aulas de 50 minutos',
      epistemicType: 'historica',
      objectives: [
        'Identificar as transformações técnicas e sociais da Primeira Revolução Industrial na Inglaterra',
        'Comparar a oficina artesanal com a fábrica mecanizada a partir de fontes históricas',
        'Analisar impactos no cotidiano de trabalhadores, mulheres e crianças no século XVIII e XIX'
      ],
      prerequisites: ['Noção de manufatura e comércio marítimo europeu', 'Leitura básica de linhas do tempo e fontes primárias'],
      blocks: [
        { type: 'problematizacao', title: 'Do tempo da natureza ao tempo do relógio', callout: { kind: 'sabia', text: 'Antes das fábricas, muitos artesãos organizavam o ritmo de trabalho pela luz do dia e pelas estações.' }, content: 'Como a invenção da máquina a vapor mudou não apenas o jeito de fabricar tecidos, mas o ritmo da vida nas cidades e nas famílias?' },
        { type: 'contexto', title: 'Inglaterra, século XVIII', content: 'A acumulação de capitais comerciais, os cercamentos de terras (*enclosures*) e a disponibilidade de carvão mineral e ferro criaram condições históricas para a mecanização da produção têxtil.' },
        { type: 'visual', title: 'Marcos da Primeira Revolução Industrial', content: 'A linha do tempo reúne invenções que aceleraram a produção e os transportes entre 1769 e 1830.', svg: timeline({ events: [{ when: '1769', label: 'Máquina a vapor (Watt)' }, { when: '1785', label: 'Tear mecânico' }, { when: '1825', label: 'Primeira ferrovia' }], title: 'Marcos da Primeira Revolução Industrial' }) },
        { type: 'conceito', title: 'Oficina artesanal × fábrica mecanizada', content: 'Na **oficina artesanal**, o trabalhador dominava todas as etapas do produto. Na **fábrica**, a divisão de tarefas, a disciplina do relógio e o salário passaram a organizar o trabalho coletivo.' },
        { type: 'exemplo', title: 'Leitura de fonte histórica', content: 'Relatos parlamentares britânicos da década de 1830 descrevem jornadas de mais de 12 horas em tecelagens, levando às primeiras leis de limitação do trabalho infantil (*Factory Act*, 1833).' },
        { type: 'atividade', title: 'Debate orientado com fontes', content: 'Em duplas, comparem duas rotinas: a de um tecelão em 1750 e a de um operário em 1830. Quais mudanças foram técnicas e quais foram sociais?' },
        { type: 'acessibilidade', title: 'Estratégias de acessibilidade (DUA)', content: '- Oferecer a linha do tempo em versão ampliada e leitura em voz alta das fontes.\n- Permitir síntese por esquema visual, áudio ou texto curto.' }
      ],
      references: [],
      limitations: ['Material de demonstração em História: nenhuma fonte externa foi consultada na geração; conferir com o livro didático adotado.'],
      poster: {
        title: 'Revolução Industrial',
        subtitle: 'Máquinas, fábricas e a transformação do tempo de trabalho',
        sections: [
          { label: 'Contexto', title: '', text: 'Inglaterra do século XVIII: carvão, cercamentos e capital comercial.' },
          { label: 'Fatos', title: '', text: 'Máquina a vapor, tear mecânico e ferrovias aceleraram a produção.' },
          { label: 'Fontes', title: '', text: 'Relatos operários e inquéritos parlamentares mostram jornadas extensas.' },
          { label: 'Consequências', title: '', text: 'Urbanização acelerada, sindicatos e primeiras leis trabalhistas.' },
          { label: 'Resumo estratégico', title: '', text: 'Mudou a técnica, mas mudou sobretudo a organização social do trabalho.' }
        ],
        goldTip: 'Compare sempre tecnologia (máquinas) com relações sociais (quem controla o tempo e o trabalho).',
        didYouKnow: 'O relógio de ponto surgiu junto com a disciplina fabril.',
        attention: 'Não confunda causa única com processo histórico: técnica, economia e sociedade atuaram juntas.',
        summary: [{ icon: '⚙️', label: 'Mecanização', text: 'vapor e teares' }, { icon: '⏰', label: 'Tempo fabril', text: 'jornadas rígidas' }, { icon: '🏙️', label: 'Cidades', text: 'êxodo rural' }],
        theme: 'alegre'
      },
      meta: { generatedBy: 'manual', demo: true }
    });
  }

  /* ---------- Diff de blocos desde a última versão validada (F-09) ---------- */
  function ganchoDiffText(b) {
    const g = b && normalizeGancho(b.gancho);
    if (!g) return '';
    const p = g.visual.parametros || {};
    const params = [];
    if (p.rotuloX || p.rotuloY || p.xMax != null) params.push('eixos: ' + [p.rotuloX, p.rotuloY].filter(Boolean).join(' / ') + (p.xMax != null ? ', x até ' + p.xMax : ''));
    (p.linhas || []).forEach((l) => params.push('linha ' + l.rotulo + ': fixo ' + l.fixo + ', taxa ' + l.taxa));
    (p.etapas || []).forEach((e) => params.push('etapa ' + e.rotulo + ': ' + e.valor + ' de 100'));
    (p.retangulos || []).forEach((r) => params.push('retângulo ' + r.rotulo + ': ' + r.largura + ' por ' + r.altura));
    const linhas = [
      'Gancho de aula: ' + GANCHO_TIPOS[g.tipo] + ' · ' + GANCHO_PUBLICOS[g.publico] + ' · ' + GANCHO_STATUS[g.status] + ' · ' + g.tempoMinutos + ' min',
      g.cena ? 'Cena: ' + g.cena : '',
      g.pergunta ? 'Pergunta: ' + g.pergunta : '',
      g.dados ? 'Dados: ' + g.dados : '',
      g.opcoes.length ? 'Opções de aposta: ' + g.opcoes.join(' | ') : '',
      'Visual da revelação: ' + GANCHO_VISUAIS[g.visual.kind] + (g.visual.descricao ? ' · ' + g.visual.descricao : '') + (params.length ? ' · ' + params.join('; ') : ''),
      g.visual.textoAlternativo ? 'Texto alternativo: ' + g.visual.textoAlternativo : '',
      g.dadosFicticios ? 'Fonte: dados fictícios' : (g.fonteDados ? 'Fonte: ' + g.fonteDados : ''),
      g.revelacao ? 'Revelação: ' + g.revelacao : '',
      g.ponteConceito ? 'Ponte para o conceito: ' + g.ponteConceito : '',
      g.erroAlvo ? 'Erro alvo: ' + g.erroAlvo : '',
      g.conducao ? 'Condução: ' + g.conducao : '',
      g.gamificacao.ativa ? 'Gamificação: ' + [g.gamificacao.modo, g.gamificacao.regras, g.gamificacao.criterio].filter(Boolean).join(' · ') : 'Gamificação: desligada',
      g.suporteDUA ? 'Suporte DUA: ' + g.suporteDUA : '',
    ].filter(Boolean);
    return linhas.join('\n');
  }
  function blocoDiffText(b) {
    if (!b) return '';
    const img = identidadeImagemGancho(b);
    return [(b.title || ''), (b.content || ''), ganchoDiffText(b), b.svg ? '[Figura SVG do bloco]' : '',
      img ? '[Imagem de revelação do gancho: ' + (img[3] || 'sem texto alternativo') + ', ' + img[0] + ', código ' + img[2] + ']' : ''].filter(Boolean).join('\n');
  }
  function diffMaterialBlocks(prevMat, curMat) {
    const oldList = (prevMat && Array.isArray(prevMat.blocks)) ? prevMat.blocks : [];
    const newList = (curMat && Array.isArray(curMat.blocks)) ? curMat.blocks : [];
    const oldById = new Map(oldList.map((b, i) => [b.id || ('idx_' + i), b]));
    const newById = new Map(newList.map((b, i) => [b.id || ('idx_' + i), b]));
    const changes = [];
    if (prevMat && curMat && (prevMat.title !== curMat.title || JSON.stringify(prevMat.objectives || []) !== JSON.stringify(curMat.objectives || []))) {
      changes.push({
        kind: 'altered',
        label: 'Identificação / Objetivos',
        before: (prevMat.title || '') + '\n' + (prevMat.objectives || []).join('\n'),
        after: (curMat.title || '') + '\n' + (curMat.objectives || []).join('\n')
      });
    }
    newList.forEach((b, i) => {
      const k = b.id || ('idx_' + i);
      const prev = oldById.get(k);
      if (!prev) {
        changes.push({ kind: 'added', label: b.title || ('Bloco ' + (i + 1)), before: '', after: blocoDiffText(b) });
      } else if (prev.title !== b.title || prev.content !== b.content || prev.type !== b.type || (prev.svg || '') !== (b.svg || '') || JSON.stringify(prev.gancho || null) !== JSON.stringify(b.gancho || null) || JSON.stringify(identidadeImagemGancho(prev)) !== JSON.stringify(identidadeImagemGancho(b))) {
        changes.push({ kind: 'altered', label: b.title || prev.title || ('Bloco ' + (i + 1)), before: blocoDiffText(prev), after: blocoDiffText(b) });
      }
    });
    oldList.forEach((b, i) => {
      const k = b.id || ('idx_' + i);
      if (!newById.has(k)) {
        changes.push({ kind: 'removed', label: b.title || ('Bloco ' + (i + 1)), before: blocoDiffText(b), after: '' });
      }
    });
    return changes;
  }

  return { ESTILOS, BLUEPRINT_SCHEMA, UNIT_SCHEMA, estadoAcumulado, buildBlueprintRequest, hashBlueprintContexto, normalizeBlueprint, importBlueprint, hashBlueprint, estadoBlueprint, approveBlueprint, proximaUnidade, buildUnitRequest, applyUnit, exportarRastreabilidadeBlueprint, problemasParaReparo, buildRepairPrompt, applyRepair, REPAIR_SCHEMA, avisosDeImportacao, VERSION, SCHEMA, hashConteudo, estadoRevisao, DEFAULT_AUTHOR, REGISTROS, DESTINATARIOS, INTERIOR_STYLES, AVATAR_OPTIONS, CHARACTER_POSES, CALLOUT_POSE, LOGO_OPTIONS, EDITORIAL_IDENTITY, PROFESSOR_ALE_IDENTITY, PROFESSOR_ALE_DISCIPLINE_LABELS, getProfessorAleContext, BLOCK_PEDAGOGY, CONTENT_PROFILES, SECTION_CATALOG, PROFILE_SECTIONS, STAGE_PROFILES, calibrateStage, emblemFor, epistemicEmblemSvg: emblemFor, EPISTEMIC, BLOCK_TYPES, POSTER_THEMES, COVER_CSS, POSTER_CSS, INFOGRAPHIC_CSS, DOC_CSS, VISUALS, esc, uid, wc, clone, detectType, sanitizeSvg, renderMathExpr, getKatexStyleTag, prepararKatexCss, destacarNumeros, renderMarkdown, renderCleanCover, renderPoster, renderOpeningInfographic, buildImagePrompt, buildCoverPrompt, preencherCaixas, balaoCapa, balaoInfo, FICHA_PERSONAGEM, coverArtOk, normalizeBridgeImage, renderBlockImageHtml, previewIllustration, folhaPendencias, hashIllustrationReview, illustrationReviewStatus, buildIllustrationPrompt, buildRequestText, normalize, mrdReferenceToMaterial, normalizeEcossistema, fromV2, parseModelJson, importFromText, fromMarkdown, audit, toMarkdown, toHTML, toApostila, semSecoesDocentes, CALLOUTS, scaffold, demo, demoHistoria, diffMaterialBlocks, slidePlan, toSlides, BANK_SCHEMA, extrairQuestoes, bancoDeQuestoes, listaDeExercicios, CATALOGO_MATHLAB: CATALOGO, anoDoNivel, modulosDoBloco, trocarModuloBloco, normalizeMathlab, bnccDaUnidade, sugerirModulosParaMaterial, aprovarSugestaoModulo, GANCHO_TIPOS, GANCHO_PUBLICOS, GANCHO_VISUAIS, GANCHO_STATUS, normalizeGancho, ganchoVazio, ganchoParametrosPadrao, ganchoAtivoRevelacao, ganchoVisualSvg, ganchoHtml, ganchoMarkdown, ganchosExemplo };
});
