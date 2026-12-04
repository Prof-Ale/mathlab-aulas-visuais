/**
 * editorial-prompt.js — MathLab Aulas Visuais v2.2+
 *
 * Gerador da Seção Editorial Obrigatória incluída em todos os pedidos
 * enviados para IA externa (Gemini, ChatGPT, etc.).
 *
 * Esta seção é INDEPENDENTE da configuração pedagógica escolhida pelo
 * professor e deve ser sempre a primeira seção do pedido, antes de
 * qualquer configuração de estilo, nível ou conteúdo.
 *
 * Cobertura obrigatória — 6 áreas:
 *   A. Identidade Visual
 *   B. Diagramação
 *   C. Matemática
 *   D. Currículo
 *   E. Arquitetura Pedagógica
 *   F. Separação Documental
 *
 * Sem dependências externas. Funciona em Node.js e no navegador (UMD).
 *
 * @module MathLabEditorialPrompt
 * @version 1.0.0
 */
(function (root, factory) {
  /* UMD wrapper — Node.js e navegador */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else {
    root.MathLabEditorialPrompt = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ── Constantes de identidade ──────────────────────────────────── */

  /**
   * Palavras de configuração interna que NÃO podem aparecer como
   * elementos gráficos, rótulos de estilo ou parte de logotipos.
   */
  const PALAVRAS_PROIBIDAS_GRAFICA = [
    'FORMAL', 'EQUILIBRADO', 'ACADÊMICO', 'ACADEMICO',
    'PREMIUM', 'AVANÇADO', 'AVANCADO', 'BÁSICO', 'BASICO',
    'INTERMEDIÁRIO', 'INTERMEDIARIO', 'CLÁSSICO', 'CLASSICO',
    'MODERNO', 'DINÂMICO', 'DINAMICO'
  ];

  const PALETA_OFICIAL = {
    azulMarinho: '#0D2B5B',
    amareloOuro: '#F7B500',
    begeClaro: '#F8F3E6',
    beigeclaro: '#F8F3E6',
    azulMedio: '#1E88E5',
    laranja: '#F57C00',
    verde: '#2E7D32',
    roxo: '#6A1B9A',
    vermelho: '#C62828'
  };

  /* ── Blocos individuais ─────────────────────────────────────────── */

  /**
   * A. Identidade Visual
   * @param {Object} cfg
   * @param {string} [cfg.autor='Prof. Alê Barbosa']
   * @returns {string}
   */
  function blocoIdentidade(cfg) {
    const autor = cfg.autor || 'Prof. Alê Barbosa';
    const proibidas = PALAVRAS_PROIBIDAS_GRAFICA.map(p => `"${p}"`).join(', ');
    const usarPersonagem = cfg.personagem === 'sim' || cfg.personagem === true;
    const regraPersonagem = usarPersonagem
      ? 'Personagem Prof. Alê **solicitado expressamente**: seguir a ficha oficial (`assets/identidade/ficha-oficial-personagem-prof-ale-v1.0.jpg`), mantendo óculos, cabelo curto e camisa azul-marinho MathLab, sem repetir excessivamente nas páginas internas.'
      : 'Personagem Prof. Alê **não solicitado** neste pedido: não criar personagens, mascotes ou avatares no material.';

    return `### A. Identidade Visual

**Regras absolutas — identidade MathLab Educação:**

1. **Paleta oficial e apenas ela:**
   - Azul marinho ${PALETA_OFICIAL.azulMarinho} — cor principal
   - Amarelo ouro ${PALETA_OFICIAL.amareloOuro} — destaque
   - Azul de apoio #2F6FA8 e bege claro ${PALETA_OFICIAL.begeClaro} — superfícies e fundo de apoio
   - Apoio semântico: azul médio ${PALETA_OFICIAL.azulMedio}, laranja ${PALETA_OFICIAL.laranja}, verde ${PALETA_OFICIAL.verde}, roxo ${PALETA_OFICIAL.roxo}, vermelho ${PALETA_OFICIAL.vermelho}

2. **Tipografia institucional implementada:**
   - **Fredoka** para títulos, cabeçalhos e destaques editoriais
   - **Nunito** para corpo de texto, enunciados, tabelas e legendas (fontes locais OFL embutidas em \`assets/fontes/\`)

3. **Logomarca oficial preservada (não criar nova logomarca):** utilizar exclusivamente os ativos oficiais existentes (\`assets/logo-mathlab-clean.jpg\` e \`assets/logo-mathlab-selo.jpg\`) sem modificar forma, cor, proporção ou tipografia.

4. **Sem símbolos inventados:** não criar selos, emblemas ou símbolos de certificação genéricos. O único selo válido é o selo circular oficial MathLab.

5. **Metadados proibidos como identidade gráfica:** ${proibidas} são metadados internos de configuração — nunca devem ser usados como logomarcas, selos, assinaturas ou elementos gráficos decorativos não solicitados na capa ou no cabeçalho. **Atenção:** a palavra \`FORMAL\` continua válida como classificação epistemológica (\`Área Formal\` / \`epistemicType: "formal"\`), sendo vedado apenas seu uso como rótulo gráfico ou parte da logomarca.

6. **Autoria obrigatória:** preservar a identificação **${autor}** exatamente como escrita. Não omitir, não abreviar, não substituir.

7. **${regraPersonagem}**`;
  }

  /**
   * B. Diagramação
   * @returns {string}
   */
  function blocoDiagramacao() {
    return `### B. Diagramação

**Regras de layout para o miolo A4:**

1. **Fundo branco** com texto escuro — economia de tinta e acessibilidade.

2. **Hierarquia tipográfica obrigatória:**
   Título de unidade › Título de seção › Subtítulo › Corpo de texto › Legenda

3. **Ocupação mínima de página: 40%** do espaço útil. Páginas com menos de 40% de ocupação devem ter o conteúdo redistribuído ou expandido.

4. **Títulos órfãos proibidos:** um título no final de página sem ao menos duas linhas de conteúdo na mesma página deve ser movido para a página seguinte.

5. **Sumário = miolo:** os títulos e a ordem do sumário devem corresponder exatamente aos títulos e à ordem do miolo. Nenhuma seção pode estar em um sem estar no outro.

6. **Espaço para respostas:** exercícios que exijam resposta escrita devem ter linhas pontilhadas ou áreas em branco explicitamente demarcadas — nunca assumir que o estudante tem papel separado.

7. **Distribuição equilibrada:** exercícios, exemplos e diagramas distribuídos ao longo das aulas; não concentrar exercícios todos no final.

8. **Continuidade sinalizada:** quando uma explicação cruza páginas, incluir "continua →" ou "→ continuação" como marcador de continuidade.`;
  }

  /**
   * C. Matemática
   * @returns {string}
   */
  function blocoMatematica() {
    return `### C. Matemática

**Regras de notação e verificação:**

1. **Notação exata do currículo:** preservar os símbolos matemáticos exatamente como declarados nos objetivos. Não simplificar notação de forma que altere o significado.

2. **Frações com representação visual:** sempre que possível, exibir frações com numerador sobre denominador (representação vertical), e não apenas como a/b em linha contínua.

3. **Equações passo a passo:** quando o objetivo for processual (compreender como resolver), mostrar cada passo em linha separada, com o operador aplicado explicitado.

4. **Verificação obrigatória dos resultados:** todos os exemplos resolvidos devem ter resultado verificado antes de serem incluídos. Erros de cálculo em exemplos são achados bloqueantes.

5. **Correspondência biunívoca exercício ↔ gabarito:** cada questão numerada tem exatamente uma entrada no gabarito, na mesma numeração e ordem. Questão sem resposta no gabarito e resposta sem questão correspondente são ambas bloqueantes.

6. **Representações matemáticas precisas:** reta numérica, diagrama de frações, plano cartesiano e tabelas devem ser construídos com precisão matemática — não como ilustrações decorativas aproximadas.

7. **Sem divisão por zero** e sem operadores duplicados (ex.: "3 + + 5"). Validar todas as expressões antes de incluir.`;
  }

  /**
   * D. Currículo
   * @param {Object} cfg
   * @param {string[]} [cfg.objetivoIds=[]]
   * @param {string} [cfg.versaoCurricular='SP-2027']
   * @param {string} [cfg.disciplina='']
   * @param {string} [cfg.etapa='']
   * @returns {string}
   */
  function blocoCurriculo(cfg) {
    const versao = cfg.versaoCurricular || 'SP-2027';
    const disciplina = cfg.disciplina || '(não declarada)';
    const etapa = cfg.etapa || '(não declarada)';
    const ids = Array.isArray(cfg.objetivoIds) && cfg.objetivoIds.length > 0
      ? cfg.objetivoIds.join(', ')
      : '⚠ NENHUM OBJETIVO DECLARADO — erro de configuração';

    return `### D. Currículo

**Versão curricular:** ${versao}
**Disciplina:** ${disciplina}
**Etapa:** ${etapa}
**Objetivos desta unidade:** ${ids}

**Regras de cobertura curricular:**

1. **Todos os objetivos listados acima devem ser cobertos.** Não omitir nenhum, mesmo que o conteúdo pareça semelhante a outro objetivo já coberto.

2. **Identificação no material:** os IDs dos objetivos devem aparecer referenciados no cabeçalho da aula ou na seção de objetivos do material produzido.

3. **Sem cobertura fictícia:** não declarar cobertura integral de uma habilidade quando há lacuna. Registrar lacunas no campo \`limitations\` do JSON.

4. **Versão curricular protegida:** não alterar a versão curricular nem omitir sua identificação. A versão ${versao} é a referência oficial e não pode ser substituída por suposição ou memória de outra versão.

5. **Distinção MathLab × novo conteúdo:** indicar claramente quando o conteúdo aprofunda algo já existente no banco MathLab versus quando é produção nova.`;
  }

  /**
   * E. Arquitetura Pedagógica
   * @param {Object} cfg
   * @param {boolean} [cfg.phc=true]
   * @param {boolean} [cfg.dua=true]
   * @param {string} [cfg.estilo='equilibrado']
   * @returns {string}
   */
  function blocoPedagogia(cfg) {
    const phc = cfg.phc !== false;
    const dua = cfg.dua !== false;

    const linhasPhc = phc
      ? `**Psicologia Histórico-Cultural (PHC) — aplicação estrutural, não decorativa:**
   - A aprendizagem parte do social para o individual: iniciar com situações-problema contextualizadas antes de formalizar conceitos.
   - Incluir mediação explícita: o que o estudante faz *com apoio* antes do que fará *sozinho*.
   - PHC não é uma etiqueta. Se um bloco declara PHC, a mediação deve ser visível na estrutura didática da atividade.
`
      : '';

    const linhasDua = dua
      ? `**DUA 3.0 — integração transversal, não seção separada:**
   - Múltiplos meios de **representação**: texto, diagrama, exemplo numérico, representação visual e concreta.
   - Múltiplos meios de **engajamento**: contextualização, conexão com o cotidiano, desafio gradual, escolha de caminho.
   - Múltiplos meios de **ação e expressão**: questões abertas, questões estruturadas, construção de representações pelo estudante.
   - DUA não é uma lista de adaptações no final — deve estar na arquitetura de cada atividade.
`
      : '';

    return `### E. Arquitetura Pedagógica

${linhasPhc}${linhasDua}**Progressão e avaliação:**

1. **Progressão conceitual:** cada aula retoma brevemente o anterior e anuncia o próximo.

2. **Avaliação formativa integrada:** incluir ao menos uma questão por aula que revele a compreensão do estudante, não apenas reprodução de procedimento.

3. **Sem atividades de cópia simples:** toda atividade exige elaboração conceitual pelo estudante — completar, interpretar, aplicar, criar — não apenas copiar ou repetir.

4. **Níveis de complexidade declarados:** cada exercício deve ter seu nível explicitado (Apropriação → Consolidação → Aprofundamento) conforme o schema da unidade.`;
  }

  /**
   * F. Separação Documental
   * @param {Object} cfg
   * @param {string[]} [cfg.documentos]
   * @returns {string}
   */
  function blocoSeparacaoDocumental(cfg) {
    const todosOsCinco = [
      'Apostila do Estudante',
      'Guia do Professor',
      'Instrumentos de Avaliação',
      'Relatório Técnico de Auditoria',
      'Registro de Fontes e Referências'
    ];
    const docs = Array.isArray(cfg.documentos) && cfg.documentos.length > 0 ? cfg.documentos : todosOsCinco;
    const lista = docs.map((d, i) => `   ${i + 1}. ${d}`).join('\n');
    const escopoNota = Array.isArray(cfg.documentos) && cfg.documentos.length > 0 && cfg.documentos.length < 5
      ? '\n> **Escopo solicitado:** produza apenas o(s) documento(s) listado(s) acima, sem obrigar a geração dos cinco tipos documentais quando apenas parte deles foi solicitada.\n'
      : '';

    return `### F. Separação Documental

**Tipos documentais do ecossistema MathLab (5 documentos distintos):**
1. Apostila do Estudante (Caderno do Aluno) · 2. Guia do Professor · 3. Instrumentos de Avaliação · 4. Relatório Técnico de Auditoria · 5. Registro de Fontes e Referências.

**Escopo solicitado neste pedido:**

${lista}
${escopoNota}
**Regras absolutas de separação:**

1. **Nada de auditoria na apostila do estudante (Caderno do Aluno).**
   Logs de processamento, avisos técnicos, códigos de regra (QM01, R18, EDA02…), hashes de rastreabilidade, campos JSON, notas de reparo de sintaxe — nada disso pode aparecer no material do estudante. Esses elementos vão exclusivamente no Relatório Técnico de Auditoria.

2. **Gabarito pertence ao Guia do Professor.**
   A apostila do estudante pode ter espaço para respostas (linhas, áreas em branco), mas não as respostas comentadas. O gabarito exclusivo fica no Guia do Professor.

3. **Guia do Professor inclui:**
   Intencionalidade pedagógica, mediação sugerida, intervenções para erros previsíveis, resoluções comentadas, critérios de avaliação formativa.

4. **Relatório Técnico de Auditoria inclui:**
   Versão curricular, objetivos cobertos e lacunas, decisões de DUA (com referência ao ponto das Diretrizes DUA 3.0), rastreabilidade de blocos, limitações declaradas.

5. **Instrumentos de Avaliação e Registro de Fontes e Referências:**
   Instrumentos de Avaliação são documentos independentes com instrução docente e gabarito próprio; o Registro de Fontes e Referências reúne referências verificadas sem poluir a apostila do estudante.`;
  }

  /* ── Função principal ───────────────────────────────────────────── */

  /**
   * Gera a Seção Editorial Obrigatória completa para inclusão no pedido.
   *
   * @param {Object} [config={}]
   * @param {string}   [config.autor='Prof. Alê Barbosa']
   * @param {string[]} [config.objetivoIds=[]]
   * @param {string}   [config.versaoCurricular='SP-2027']
   * @param {string}   [config.disciplina]
   * @param {string}   [config.etapa]
   * @param {boolean}  [config.phc=true]
   * @param {boolean}  [config.dua=true]
   * @param {string[]} [config.documentos]
   * @returns {string} Bloco editorial em markdown, pronto para inclusão no pedido
   */
  function gerarSecaoEditorial(config) {
    const val = validarConfiguracao(config);
    if (!val.valido) {
      throw new Error('Configuração editorial inválida: ' + val.erros.join('; '));
    }
    const cfg = config || {};

    const secoes = [
      blocoIdentidade(cfg),
      blocoDiagramacao(),
      blocoMatematica(),
      blocoCurriculo(cfg),
      blocoPedagogia(cfg),
      blocoSeparacaoDocumental(cfg)
    ].join('\n\n');

    return [
      '## ⚠️ SEÇÃO EDITORIAL OBRIGATÓRIA — MathLab Aulas Visuais',
      '',
      '> Esta seção é parte integrante e obrigatória de **todo** pedido MathLab.',
      '> Define os critérios de qualidade editorial que devem ser aplicados ao produzir',
      '> o material, **independente** da configuração pedagógica ou de estilo escolhida.',
      '> Em caso de conflito, esta seção tem precedência sobre instruções de estilo.',
      '',
      secoes,
      '',
      '---',
      `*Seção gerada por MathLabEditorialPrompt v1.0.0 em ${new Date().toISOString().slice(0, 10)} — não editar manualmente.*`
    ].join('\n');
  }

  /* ── Utilitários de validação ───────────────────────────────────── */

  /**
   * Valida se a configuração do pedido está completa para geração editorial.
   * @param {Object} config
   * @returns {{ valido: boolean, erros: string[] }}
   */
  function validarConfiguracao(config) {
    const erros = [];
    if (!config || typeof config !== 'object') {
      return { valido: false, erros: ['config é obrigatório'] };
    }
    if (!config.autor || !String(config.autor).trim()) {
      erros.push('autor: a identificação do autor é obrigatória');
    }
    if (!config.disciplina) {
      erros.push('disciplina: a disciplina deve ser declarada');
    }
    if (!config.etapa) {
      erros.push('etapa: a etapa escolar deve ser declarada');
    }
    if (!config.versaoCurricular) {
      erros.push('versaoCurricular: a versão curricular é obrigatória');
    }
    if (config.objetivoIds !== undefined && !Array.isArray(config.objetivoIds)) {
      erros.push('objetivoIds: deve ser um array de identificadores de objetivos');
    }
    return { valido: erros.length === 0, erros };
  }

  /**
   * Detecta palavras proibidas em um texto (para validação pré-envio).
   * @param {string} texto
   * @returns {{ encontradas: string[], textoLimpo: boolean }}
   */
  function detectarPalavrasProibidas(texto) {
    const upper = String(texto || '').toUpperCase();
    const encontradas = PALAVRAS_PROIBIDAS_GRAFICA.filter(p => upper.includes(p));
    return { encontradas, textoLimpo: encontradas.length === 0 };
  }

  /* ── API pública ────────────────────────────────────────────────── */

  return {
    /** Gera a seção editorial completa */
    gerarSecaoEditorial,
    /** Blocos individuais (para testes e integração granular) */
    blocoIdentidade,
    blocoDiagramacao,
    blocoMatematica,
    blocoCurriculo,
    blocoPedagogia,
    blocoSeparacaoDocumental,
    /** Utilitários */
    validarConfiguracao,
    detectarPalavrasProibidas,
    /** Constantes exportadas */
    PALAVRAS_PROIBIDAS_GRAFICA,
    PALETA_OFICIAL,
    /** Versão do módulo */
    VERSION: '1.0.0'
  };
}));
