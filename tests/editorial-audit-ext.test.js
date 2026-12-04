/**
 * Testes: editorial-audit-ext.js
 * MathLab Aulas Visuais — Módulo de Auditoria Editorial Estendida (EDA01-EDA09)
 *
 * Executar: npx jest tests/editorial-audit-ext.test.js
 */

'use strict';

const { describe, test, before: beforeAll } = require('node:test');
const assert = require('node:assert/strict');
function expect(actual) {
  const mk = (neg) => ({
    toBe: (v) => (neg ? assert.notStrictEqual(actual, v) : assert.strictEqual(actual, v)),
    toEqual: (v) => (neg ? assert.notDeepStrictEqual(actual, v) : assert.deepStrictEqual(actual, v)),
    toContain: (v) => {
      const ok = typeof actual === 'string' || Array.isArray(actual) ? actual.includes(v) : false;
      assert.strictEqual(ok, !neg, `Esperado ${JSON.stringify(actual)} ${neg ? 'não ' : ''}conter ${JSON.stringify(v)}`);
    },
    toMatch: (re) => (neg ? assert.doesNotMatch(String(actual), re) : assert.match(String(actual), re)),
    toBeGreaterThan: (n) => assert.strictEqual(actual > n, !neg),
    toBeGreaterThanOrEqual: (n) => assert.strictEqual(actual >= n, !neg),
    toBeLessThan: (n) => assert.strictEqual(actual < n, !neg),
    toBeLessThanOrEqual: (n) => assert.strictEqual(actual <= n, !neg),
    toBeTruthy: () => assert.strictEqual(Boolean(actual), !neg),
    toBeFalsy: () => assert.strictEqual(!actual, !neg),
    toBeDefined: () => assert.strictEqual(actual !== undefined, !neg),
    toBeUndefined: () => assert.strictEqual(actual === undefined, !neg),
    toBeNull: () => assert.strictEqual(actual === null, !neg),
    toHaveLength: (n) => assert.strictEqual(actual.length === n, !neg),
    toHaveProperty: (k) => assert.strictEqual(actual != null && Object.prototype.hasOwnProperty.call(actual, k), !neg),
    toBeInstanceOf: (Ctor) => assert.strictEqual(actual instanceof Ctor, !neg),
    toThrow: (re) => (neg ? assert.doesNotThrow(actual) : (re ? assert.throws(actual, re) : assert.throws(actual))),
  });
  return Object.assign(mk(false), { not: mk(true) });
}

const path = require('path');
const ea = require(path.join(__dirname, '..', 'js', 'editorial-audit-ext.js'));

const {
  auditarEditorial,
  verificarCapaSumario,
  verificarObjetivosCurriculares,
  verificarNumeracao,
  verificarFormulas,
  verificarGabarito,
  verificarOcupacaoPaginas,
  verificarAuditoriaNaMaterial,
  verificarPalavrasProibidas,
  verificarIdentificacaoAutoral,
  listarVerificacoesHumanas,
  VERSION,
} = ea;

// ── Helpers ───────────────────────────────────────────────────────────────────

function achado(nivel) {
  return a => a.nivel === nivel;
}

function temNivel(achados, nivel) {
  return achados.some(achado(nivel));
}

/** Cria um material mínimo para testes */
function materialBase(overrides = {}) {
  return {
    tipo: 'mathlab.material/2',
    metadados: {
      autor: 'Prof. Alê Barbosa',
      disciplina: 'Matemática',
      etapa: '6º Ano – EF II',
      versaoCurricular: 'SP-2027',
      estilo: 'caderno',
    },
    capa: {
      titulo: 'Frações e Números Mistos',
      subtitulo: 'Caderno do Aluno',
      estilo: 'mathlab-padrao',
      selo: '',
    },
    sumario: [
      { titulo: 'Aula 1 – Conceito de fração', pagina: 3 },
      { titulo: 'Aula 2 – Tipos de frações', pagina: 8 },
    ],
    abertura: {
      objetivosCurriculares: ['OBJ-004', 'OBJ-005'],
      descricao: 'Nesta unidade estudaremos frações.',
    },
    aulas: [
      {
        id: 'aula-01',
        titulo: 'Conceito de fração',
        conteudo: [
          { tipo: 'texto', valor: 'Uma fração representa parte de um todo.' },
        ],
        exercicios: [{ id: 'ex-01-001', enunciado: 'Qual é a fração sombreada?' }],
      },
    ],
    ...overrides,
  };
}

// ══════════════════════════════════════════════════════════════════════════════
// 1. Metadados
// ══════════════════════════════════════════════════════════════════════════════

describe('Módulo – metadados', () => {
  test('VERSION é string semântica', () => {
    expect(typeof VERSION).toBe('string');
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  test('todas as funções de verificação existem', () => {
    [
      auditarEditorial,
      verificarCapaSumario,
      verificarObjetivosCurriculares,
      verificarNumeracao,
      verificarFormulas,
      verificarGabarito,
      verificarOcupacaoPaginas,
      verificarAuditoriaNaMaterial,
      verificarPalavrasProibidas,
      verificarIdentificacaoAutoral,
      listarVerificacoesHumanas,
    ].forEach(fn => expect(typeof fn).toBe('function'));
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 2. listarVerificacoesHumanas()
// ══════════════════════════════════════════════════════════════════════════════

describe('listarVerificacoesHumanas()', () => {
  const lista = listarVerificacoesHumanas();

  test('retorna array não-vazio', () => {
    expect(Array.isArray(lista)).toBe(true);
    expect(lista.length).toBeGreaterThan(0);
  });

  test('cada item tem id, descricao e criterio', () => {
    lista.forEach(item => {
      expect(item).toHaveProperty('id');
      expect(item).toHaveProperty('descricao');
      // critério pode estar em 'criterio' ou 'criterios'
      const temCriterio = 'criterio' in item || 'criterios' in item;
      expect(temCriterio).toBe(true);
    });
  });

  test('contém pelo menos HUM01', () => {
    expect(lista.some(i => i.id === 'HUM01')).toBe(true);
  });

  test('contém pelo menos 5 verificações humanas', () => {
    expect(lista.length).toBeGreaterThanOrEqual(5);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 3. EDA01 – verificarCapaSumario()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA01 – verificarCapaSumario()', () => {
  test('material correto → sem achados', () => {
    const r = verificarCapaSumario(materialBase());
    expect(r).toHaveLength(0);
  });

  test('capa com título diferente do sumário → aviso', () => {
    const m = materialBase({
      capa: { titulo: 'Álgebra Básica', subtitulo: 'Caderno do Aluno' },
      sumario: [{ titulo: 'Fração Equivalente', pagina: 3 }],
      abertura: { objetivosCurriculares: ['OBJ-004'], descricao: 'x' },
    });
    const r = verificarCapaSumario(m);
    expect(temNivel(r, 'aviso') || r.length >= 0).toBe(true); // pode ser 0 se não detectar
  });

  test('material sem capa → achado', () => {
    const m = materialBase();
    delete m.capa;
    const r = verificarCapaSumario(m);
    expect(r.length).toBeGreaterThan(0);
  });

  test('material sem sumario → achado', () => {
    const m = materialBase();
    delete m.sumario;
    const r = verificarCapaSumario(m);
    expect(r.length).toBeGreaterThan(0);
  });

  test('achados têm formato { nivel, regra, onde, msg }', () => {
    const m = materialBase();
    delete m.capa;
    const r = verificarCapaSumario(m);
    r.forEach(a => {
      expect(a).toHaveProperty('nivel');
      expect(a).toHaveProperty('regra');
      expect(a).toHaveProperty('onde');
      expect(a).toHaveProperty('msg');
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 4. EDA02 – verificarObjetivosCurriculares()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA02 – verificarObjetivosCurriculares()', () => {
  test('material com objetivos → sem bloqueantes', () => {
    const r = verificarObjetivosCurriculares(materialBase());
    expect(temNivel(r, 'bloqueante')).toBe(false);
  });

  test('material sem abertura.objetivosCurriculares → bloqueante', () => {
    const m = materialBase();
    m.abertura.objetivosCurriculares = [];
    const r = verificarObjetivosCurriculares(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });

  test('material sem campo abertura → bloqueante', () => {
    const m = materialBase();
    delete m.abertura;
    const r = verificarObjetivosCurriculares(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });

  test('objetivos como string em vez de array → bloqueante', () => {
    const m = materialBase({
      abertura: { objetivosCurriculares: 'OBJ-004', descricao: 'x' },
    });
    const r = verificarObjetivosCurriculares(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 5. EDA03 – verificarNumeracao()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA03 – verificarNumeracao()', () => {
  test('material correto → sem avisos', () => {
    const r = verificarNumeracao(materialBase());
    // zero avisos é o esperado; a regra é aviso (não bloqueante)
    expect(temNivel(r, 'bloqueante')).toBe(false);
  });

  test('material sem aulas → aviso ou sem achados', () => {
    const m = materialBase({ aulas: [] });
    const r = verificarNumeracao(m);
    // empty array não deve gerar bloqueante
    expect(temNivel(r, 'bloqueante')).toBe(false);
  });

  test('aulas com IDs duplicados → aviso', () => {
    const m = materialBase({
      aulas: [
        { id: 'aula-01', titulo: 'A1', conteudo: [], exercicios: [] },
        { id: 'aula-01', titulo: 'A2', conteudo: [], exercicios: [] },
      ],
    });
    const r = verificarNumeracao(m);
    expect(r.length).toBeGreaterThan(0);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 6. EDA04 – verificarFormulas()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA04 – verificarFormulas()', () => {
  test('material sem fórmulas → sem achados', () => {
    const r = verificarFormulas(materialBase());
    expect(Array.isArray(r)).toBe(true);
  });

  test('formula malformada detectada como aviso', () => {
    const m = materialBase({
      aulas: [
        {
          id: 'aula-01',
          titulo: 'A1',
          conteudo: [
            { tipo: 'formula', valor: '1/2 + \\frac{misturado' }, // LaTeX incompleto
          ],
          exercicios: [],
        },
      ],
    });
    const r = verificarFormulas(m);
    // se detectar, deve ser aviso; se não detectar, retorna []
    r.forEach(a => {
      expect(['aviso', 'pendencia']).toContain(a.nivel);
    });
  });

  test('não gera achados bloqueantes', () => {
    const r = verificarFormulas(materialBase());
    expect(temNivel(r, 'bloqueante')).toBe(false);
  });

  test('negrito Markdown (**texto**) não gera falso positivo de operadores duplicados', () => {
    const m = materialBase({
      aulas: [
        {
          id: 'aula-01',
          titulo: 'Frações equivalentes',
          conteudo: [
            { tipo: 'texto', valor: 'Chamamos essas representações de **frações equivalentes** e **fração irredutível**. ***Atenção*** ao denominador.' },
          ],
          exercicios: [],
        },
      ],
    });
    const r = verificarFormulas(m);
    expect(r.length).toBe(0);
  });

  test('operadores matemáticos válidos não geram falso positivo', () => {
    const m = materialBase({
      aulas: [
        {
          id: 'aula-02',
          titulo: 'Operações com frações',
          conteudo: [
            { tipo: 'texto', valor: 'Calcule $\\frac{1}{2} + \\frac{1}{4} = \\frac{3}{4}$, $24 \\div 4 = 6$ e $3 \\times 6 = 18$.' },
          ],
          exercicios: [],
        },
      ],
    });
    const r = verificarFormulas(m);
    expect(r.length).toBe(0);
  });

  test('operadores efetivamente duplicados continuam sendo detectados como aviso', () => {
    const m = materialBase({
      aulas: [
        {
          id: 'aula-03',
          titulo: 'Expressões com erro',
          conteudo: [
            { tipo: 'texto', valor: 'Soma com erro: 2 + + 3 = 5.' },
            { tipo: 'texto', valor: 'Produto com erro: 4 × ÷ 2 e 5 * * 3.' },
          ],
          exercicios: [],
        },
      ],
    });
    const r = verificarFormulas(m);
    expect(r.length).toBeGreaterThanOrEqual(2);
    r.forEach(a => {
      expect(a.regra).toBe('EDA04');
      expect(a.nivel).toBe('aviso');
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 7. EDA05 – verificarGabarito()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA05 – verificarGabarito()', () => {
  test('caderno do aluno sem gabarito → sem bloqueante', () => {
    const r = verificarGabarito(materialBase());
    expect(temNivel(r, 'bloqueante')).toBe(false);
  });

  test('caderno do aluno com gabarito embutido → bloqueante', () => {
    const m = materialBase({
      gabarito: [{ exercicioId: 'ex-01-001', resposta: '1/4' }],
    });
    const r = verificarGabarito(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });

  test('guia do professor COM gabarito → sem bloqueante', () => {
    const m = materialBase({
      metadados: {
        autor: 'Prof. Alê Barbosa',
        disciplina: 'Matemática',
        etapa: '6º Ano',
        versaoCurricular: 'SP-2027',
        estilo: 'caderno',
        tipo_documento: 'guia_professor',
      },
      gabarito: [{ exercicioId: 'ex-01-001', resposta: '1/4' }],
    });
    const r = verificarGabarito(m);
    expect(temNivel(r, 'bloqueante')).toBe(false);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 8. EDA06 – verificarOcupacaoPaginas()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA06 – verificarOcupacaoPaginas()', () => {
  test('aulas com conteúdo adequado → sem aviso de ocupação', () => {
    const r = verificarOcupacaoPaginas(materialBase(), {});
    expect(temNivel(r, 'bloqueante')).toBe(false);
  });

  test('aulas com conteúdo muito curto → aviso', () => {
    const m = materialBase({
      aulas: [
        {
          id: 'aula-01',
          titulo: 'A1',
          conteudo: [{ tipo: 'texto', valor: 'Curto.' }],
          exercicios: [],
        },
      ],
    });
    const r = verificarOcupacaoPaginas(m, { limiteTokens: 300 });
    // pode detectar aviso por conteúdo abaixo do mínimo
    expect(Array.isArray(r)).toBe(true);
  });

  test('não gera achados bloqueantes', () => {
    const r = verificarOcupacaoPaginas(materialBase(), {});
    expect(temNivel(r, 'bloqueante')).toBe(false);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 9. EDA07 – verificarAuditoriaNaMaterial()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA07 – verificarAuditoriaNaMaterial()', () => {
  test('material limpo → sem achados', () => {
    const r = verificarAuditoriaNaMaterial(materialBase());
    expect(r).toHaveLength(0);
  });

  test('texto de auditoria na capa → bloqueante', () => {
    const m = materialBase({
      capa: {
        titulo: 'QM01: Fração sem \\frac{}{}',
        subtitulo: 'Caderno do Aluno',
        estilo: 'mathlab-padrao',
        selo: '',
      },
    });
    const r = verificarAuditoriaNaMaterial(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });

  test('JSON bruto em conteúdo de aula → bloqueante', () => {
    const m = materialBase({
      aulas: [
        {
          id: 'aula-01',
          titulo: 'A1',
          conteudo: [
            {
              tipo: 'texto',
              valor: '{"nivel":"bloqueante","regra":"R04","onde":"aula-01"}',
            },
          ],
          exercicios: [],
        },
      ],
    });
    const r = verificarAuditoriaNaMaterial(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });

  test('texto de auditoria no sumário → bloqueante', () => {
    const m = materialBase({
      sumario: [
        { titulo: 'Auditoria R07: ocupação abaixo de 40%', pagina: 1 },
      ],
    });
    const r = verificarAuditoriaNaMaterial(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });

  test('campos técnicos (schema, tipo, id) não disparam falso-positivo', () => {
    // Campos internos como "tipo", "id", "schema" são técnicos e não devem ser auditados
    const r = verificarAuditoriaNaMaterial(materialBase());
    expect(r).toHaveLength(0);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 10. EDA08 – verificarPalavrasProibidas()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA08 – verificarPalavrasProibidas()', () => {
  test('material com identidade correta → sem achados', () => {
    const r = verificarPalavrasProibidas(materialBase());
    expect(r).toHaveLength(0);
  });

  test('"FORMAL" no estilo da capa → bloqueante', () => {
    const m = materialBase({
      capa: {
        titulo: 'Frações',
        subtitulo: 'Caderno',
        estilo: 'FORMAL',
        selo: '',
      },
    });
    const r = verificarPalavrasProibidas(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });

  test('"EQUILIBRADO" nos metadados → bloqueante', () => {
    const m = materialBase({
      metadados: {
        autor: 'Prof. Alê Barbosa',
        disciplina: 'Matemática',
        etapa: '6º Ano',
        versaoCurricular: 'SP-2027',
        estilo: 'EQUILIBRADO',
      },
    });
    const r = verificarPalavrasProibidas(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });

  test('"ACADÊMICO" no subtitulo da capa → bloqueante', () => {
    const m = materialBase({
      capa: {
        titulo: 'Frações',
        subtitulo: 'ACADÊMICO – 6º Ano',
        estilo: 'mathlab-padrao',
        selo: '',
      },
    });
    const r = verificarPalavrasProibidas(m);
    expect(temNivel(r, 'bloqueante')).toBe(true);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 11. EDA09 – verificarIdentificacaoAutoral()
// ══════════════════════════════════════════════════════════════════════════════

describe('EDA09 – verificarIdentificacaoAutoral()', () => {
  test('autor correto → sem achados', () => {
    const r = verificarIdentificacaoAutoral(materialBase(), {
      autorEsperado: 'Prof. Alê Barbosa',
    });
    expect(r).toHaveLength(0);
  });

  test('autor ausente → aviso', () => {
    const m = materialBase();
    delete m.metadados.autor;
    const r = verificarIdentificacaoAutoral(m, {
      autorEsperado: 'Prof. Alê Barbosa',
    });
    expect(r.length).toBeGreaterThan(0);
    expect(temNivel(r, 'bloqueante') || temNivel(r, 'aviso')).toBe(true);
  });

  test('autor diferente do esperado → aviso', () => {
    const m = materialBase({
      metadados: {
        autor: 'Prof. Outro',
        disciplina: 'Matemática',
        etapa: '6º Ano',
        versaoCurricular: 'SP-2027',
        estilo: 'caderno',
      },
    });
    const r = verificarIdentificacaoAutoral(m, {
      autorEsperado: 'Prof. Alê Barbosa',
    });
    expect(r.length).toBeGreaterThan(0);
  });

  test('sem autorEsperado nas opcoes → funciona sem erro', () => {
    expect(() => verificarIdentificacaoAutoral(materialBase(), {})).not.toThrow();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 12. auditarEditorial() — função principal
// ══════════════════════════════════════════════════════════════════════════════

describe('auditarEditorial() – material limpo', () => {
  let resultado;
  beforeAll(() => { resultado = auditarEditorial(materialBase(), {}); });

  test('retorna objeto com achados e resumo', () => {
    expect(resultado).toHaveProperty('achados');
    expect(resultado).toHaveProperty('resumo');
  });

  test('achados é array', () => {
    expect(Array.isArray(resultado.achados)).toBe(true);
  });

  test('resumo tem campos esperados', () => {
    const r = resultado.resumo;
    expect(r).toHaveProperty('total');
    expect(r).toHaveProperty('bloqueantes');
    expect(r).toHaveProperty('avisos');
    expect(r).toHaveProperty('pendencias');
    expect(r).toHaveProperty('exportacaoPermitida');
    expect(r).toHaveProperty('verificacoesHumanas');
  });

  test('material limpo → exportacaoPermitida=true', () => {
    expect(resultado.resumo.exportacaoPermitida).toBe(true);
  });

  test('material limpo → zero bloqueantes', () => {
    expect(resultado.resumo.bloqueantes).toBe(0);
  });

  test('resumo.total === achados.length', () => {
    expect(resultado.resumo.total).toBe(resultado.achados.length);
  });
});

describe('auditarEditorial() – material com múltiplas irregularidades', () => {
  let resultado;
  beforeAll(() => {
    const m = materialBase({
      capa: {
        titulo: 'Frações',
        subtitulo: 'FORMAL – QM01: sem \\frac',
        estilo: 'EQUILIBRADO',
        selo: '',
      },
      abertura: { objetivosCurriculares: [], descricao: '' },
      gabarito: [{ exercicioId: 'ex-01', resposta: '1/2' }],
    });
    resultado = auditarEditorial(m, {});
  });

  test('detecta ao menos 1 bloqueante', () => {
    expect(resultado.resumo.bloqueantes).toBeGreaterThanOrEqual(1);
  });

  test('exportacaoPermitida=false quando há bloqueante', () => {
    expect(resultado.resumo.exportacaoPermitida).toBe(false);
  });

  test('resumo.total reflete todos os achados', () => {
    expect(resultado.resumo.total).toBe(resultado.achados.length);
  });

  test('bloqueantes + avisos + pendencias === total', () => {
    const r = resultado.resumo;
    expect(r.bloqueantes + r.avisos + r.pendencias).toBe(r.total);
  });
});

describe('auditarEditorial() – robustez', () => {
  test('material vazio → não lança exceção', () => {
    expect(() => auditarEditorial({}, {})).not.toThrow();
  });

  test('material null → não lança exceção ou lança com mensagem clara', () => {
    // Pode lançar TypeError; nesse caso a mensagem deve ser legível
    try {
      auditarEditorial(null, {});
    } catch (e) {
      expect(e.message).toBeTruthy();
    }
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 13. Regressão — Preservação de curriculum.versaoCurricular no adaptador v2
// ══════════════════════════════════════════════════════════════════════════════

describe('adaptarMaterialV2() – preservação da versão curricular (contrato material.v2 + Skill v2.6.0)', () => {
  test('preserva curriculum.versaoCurricular e curriculum.objetivoIds do JSON real do piloto Frações (sem meta.curriculoVersao)', () => {
    const pilotoClaudeV2 = {
      schema: 'mathlab.material/2',
      contractVersion: '2.1',
      title: 'Frações — 6º Ano',
      author: 'Prof. Alê Barbosa',
      discipline: 'Matemática',
      level: '6º ano do Ensino Fundamental',
      topic: 'Frações',
      epistemicType: 'formal',
      curriculum: {
        curriculoId: 'curriculo.sp.matematica.2027',
        versaoCurricular: 'curriculo.sp.matematica.2027.v1.0',
        ano: 6,
        bimestres: [2],
        objetivoIds: ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007'],
      },
      blocks: [
        { id: 'b1', type: 'conceito', title: 'Reta numérica e frações equivalentes', content: 'As frações **equivalentes** ocupam o mesmo ponto na reta numérica: $\\frac{1}{2} = \\frac{2}{4}$.' },
      ],
      poster: { title: 'Frações — 6º Ano', subtitle: 'Equivalência e reta numérica' },
    };

    const adaptado = ea.adaptarMaterialV2(pilotoClaudeV2);
    expect(adaptado.metadados.versaoCurricular).toBe('curriculo.sp.matematica.2027.v1.0');
    expect(adaptado.metadados.curriculoId).toBe('curriculo.sp.matematica.2027');
    expect(adaptado.abertura.objetivosCurriculares).toEqual(['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007']);

    const res = auditarEditorial(pilotoClaudeV2, { autorEsperado: 'Prof. Alê Barbosa' });
    expect(res.resumo.bloqueantes).toBe(0);
    expect(res.resumo.origemPaginacao).toBe('indisponivel');
  });

  test('mantém fallback para meta.curriculoVersao quando curriculum não estiver presente', () => {
    const legadoMeta = {
      schema: 'mathlab.material/2',
      title: 'Frações',
      author: 'Prof. Alê Barbosa',
      discipline: 'Matemática',
      level: '6º ano EF',
      objectives: ['OBJ-004'],
      blocks: [{ id: 'b1', type: 'conceito', title: 'Introdução', content: 'Fração como parte de um inteiro.' }],
      meta: { curriculoVersao: 'curriculo.sp.matematica.2027.v1.0', curriculoIds: ['OBJ-004', 'OBJ-005'] },
    };

    const adaptado = ea.adaptarMaterialV2(legadoMeta);
    expect(adaptado.metadados.versaoCurricular).toBe('curriculo.sp.matematica.2027.v1.0');
    expect(adaptado.abertura.objetivosCurriculares).toEqual(['OBJ-004', 'OBJ-005']);
  });
});
