/**
 * Testes: editorial-prompt.js
 * MathLab Aulas Visuais — Gerador de Seção Editorial Obrigatória
 *
 * Executar: node --experimental-vm-modules node_modules/.bin/jest tests/editorial-prompt.test.js
 * (ou simplesmente: npx jest tests/editorial-prompt.test.js)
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

// ── Carregamento do módulo UMD ────────────────────────────────────────────────
const path = require('path');
const ep = require(path.join(__dirname, '..', 'js', 'editorial-prompt.js'));

// Atalhos
const {
  gerarSecaoEditorial,
  validarConfiguracao,
  detectarPalavrasProibidas,
  blocoIdentidade,
  blocoDiagramacao,
  blocoMatematica,
  blocoCurriculo,
  blocoPedagogia,
  blocoSeparacaoDocumental,
  PALAVRAS_PROIBIDAS_GRAFICA,
  PALETA_OFICIAL,
  VERSION,
} = ep;

// ── Fixtures ──────────────────────────────────────────────────────────────────

/** Config mínima válida */
const configMinima = {
  autor: 'Prof. Alê Barbosa',
  versaoCurricular: 'SP-2027',
  disciplina: 'Matemática',
  etapa: '6º Ano – EF II',
};

/** Config completa */
const configCompleta = {
  autor: 'Prof. Alê Barbosa',
  objetivoIds: ['OBJ-004', 'OBJ-005', 'OBJ-006', 'OBJ-007'],
  versaoCurricular: 'SP-2027',
  disciplina: 'Matemática',
  etapa: '6º Ano – EF II',
  phc: true,
  dua: true,
  documentos: ['caderno_aluno', 'guia_professor'],
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Garante que a saída é string não-vazia */
function assertStringNaoVazia(valor, label) {
  expect(typeof valor).toBe('string');
  expect(valor.trim().length).toBeGreaterThan(0);
  if (label) expect(valor).toContain(label);
}

// ══════════════════════════════════════════════════════════════════════════════
// 1. Metadados do módulo
// ══════════════════════════════════════════════════════════════════════════════

describe('Módulo – metadados', () => {
  test('VERSION é uma string semântica', () => {
    expect(typeof VERSION).toBe('string');
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  test('PALAVRAS_PROIBIDAS_GRAFICA é array não-vazio', () => {
    expect(Array.isArray(PALAVRAS_PROIBIDAS_GRAFICA)).toBe(true);
    expect(PALAVRAS_PROIBIDAS_GRAFICA.length).toBeGreaterThan(0);
  });

  test('PALAVRAS_PROIBIDAS_GRAFICA inclui "FORMAL"', () => {
    expect(PALAVRAS_PROIBIDAS_GRAFICA).toContain('FORMAL');
  });

  test('PALAVRAS_PROIBIDAS_GRAFICA inclui "EQUILIBRADO"', () => {
    expect(PALAVRAS_PROIBIDAS_GRAFICA).toContain('EQUILIBRADO');
  });

  test('PALAVRAS_PROIBIDAS_GRAFICA inclui "ACADÊMICO"', () => {
    expect(PALAVRAS_PROIBIDAS_GRAFICA).toContain('ACADÊMICO');
  });

  test('PALETA_OFICIAL possui azulMarinho #0D2B5B', () => {
    expect(PALETA_OFICIAL).toBeDefined();
    expect(PALETA_OFICIAL.azulMarinho).toBe('#0D2B5B');
  });

  test('PALETA_OFICIAL possui amareloOuro #F7B500', () => {
    expect(PALETA_OFICIAL.amareloOuro).toBe('#F7B500');
  });

  test('PALETA_OFICIAL possui begeClaro #F8F3E6', () => {
    expect(PALETA_OFICIAL.begeClaro).toBe('#F8F3E6');
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 2. validarConfiguracao()
// ══════════════════════════════════════════════════════════════════════════════

describe('validarConfiguracao()', () => {
  test('config completa é válida', () => {
    const r = validarConfiguracao(configCompleta);
    expect(r.valido).toBe(true);
    expect(r.erros).toHaveLength(0);
  });

  test('config mínima (sem objetivoIds) é válida', () => {
    const r = validarConfiguracao(configMinima);
    expect(r.valido).toBe(true);
  });

  test('config sem autor retorna erro', () => {
    const r = validarConfiguracao({ ...configMinima, autor: '' });
    expect(r.valido).toBe(false);
    expect(r.erros.some(e => /autor/i.test(e))).toBe(true);
  });

  test('config sem versaoCurricular retorna erro', () => {
    const c = { ...configMinima };
    delete c.versaoCurricular;
    const r = validarConfiguracao(c);
    expect(r.valido).toBe(false);
    expect(r.erros.some(e => /versao|curricul/i.test(e))).toBe(true);
  });

  test('config sem disciplina retorna erro', () => {
    const c = { ...configMinima };
    delete c.disciplina;
    const r = validarConfiguracao(c);
    expect(r.valido).toBe(false);
    expect(r.erros.some(e => /disciplina/i.test(e))).toBe(true);
  });

  test('config sem etapa retorna erro', () => {
    const c = { ...configMinima };
    delete c.etapa;
    const r = validarConfiguracao(c);
    expect(r.valido).toBe(false);
    expect(r.erros.some(e => /etapa/i.test(e))).toBe(true);
  });

  test('config null retorna inválido com erros', () => {
    const r = validarConfiguracao(null);
    expect(r.valido).toBe(false);
    expect(r.erros.length).toBeGreaterThan(0);
  });

  test('config undefined retorna inválido', () => {
    const r = validarConfiguracao(undefined);
    expect(r.valido).toBe(false);
  });

  test('objetivoIds não-array retorna erro', () => {
    const r = validarConfiguracao({ ...configMinima, objetivoIds: 'OBJ-004' });
    expect(r.valido).toBe(false);
    expect(r.erros.some(e => /objetivoIds|array/i.test(e))).toBe(true);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 3. detectarPalavrasProibidas()
// ══════════════════════════════════════════════════════════════════════════════

describe('detectarPalavrasProibidas()', () => {
  test('texto sem palavras proibidas → textoLimpo=true, encontradas=[]', () => {
    const r = detectarPalavrasProibidas('Frações e números mistos – 6º Ano');
    expect(r.textoLimpo).toBe(true);
    expect(r.encontradas).toHaveLength(0);
  });

  test('texto com "FORMAL" → textoLimpo=false', () => {
    const r = detectarPalavrasProibidas('Estilo FORMAL aplicado à capa');
    expect(r.textoLimpo).toBe(false);
    expect(r.encontradas).toContain('FORMAL');
  });

  test('texto com "EQUILIBRADO" → detectado', () => {
    const r = detectarPalavrasProibidas('Layout EQUILIBRADO e ACADÊMICO');
    expect(r.textoLimpo).toBe(false);
    expect(r.encontradas).toContain('EQUILIBRADO');
    expect(r.encontradas).toContain('ACADÊMICO');
  });

  test('detecção case-insensitive ("formal" minúsculo)', () => {
    const r = detectarPalavrasProibidas('estilo formal');
    expect(r.textoLimpo).toBe(false);
    expect(r.encontradas.map(p => p.toUpperCase())).toContain('FORMAL');
  });

  test('texto vazio → limpo', () => {
    const r = detectarPalavrasProibidas('');
    expect(r.textoLimpo).toBe(true);
    expect(r.encontradas).toHaveLength(0);
  });

  test('todas as palavras da lista constante são detectadas', () => {
    const texto = PALAVRAS_PROIBIDAS_GRAFICA.join(' ');
    const r = detectarPalavrasProibidas(texto);
    expect(r.textoLimpo).toBe(false);
    expect(r.encontradas.length).toBeGreaterThanOrEqual(PALAVRAS_PROIBIDAS_GRAFICA.length);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 4. Funções de bloco individuais
// ══════════════════════════════════════════════════════════════════════════════

describe('blocoIdentidade()', () => {
  const saida = blocoIdentidade(configCompleta);

  test('retorna string não-vazia', () => {
    assertStringNaoVazia(saida);
  });

  test('contém o código hex do Azul Marinho', () => {
    expect(saida).toContain('#0D2B5B');
  });

  test('contém o código hex do Amarelo Ouro', () => {
    expect(saida).toContain('#F7B500');
  });

  test('contém o nome do autor', () => {
    expect(saida).toContain('Prof. Alê Barbosa');
  });

  test('menciona "FORMAL" como palavra proibida', () => {
    expect(saida.toUpperCase()).toContain('FORMAL');
  });

  test('menciona logomarca ou logo', () => {
    expect(saida.toLowerCase()).toMatch(/logo|logomarca|marca/);
  });
});

describe('blocoDiagramacao()', () => {
  const saida = blocoDiagramacao();

  test('retorna string não-vazia', () => {
    assertStringNaoVazia(saida);
  });

  test('menciona porcentagem de ocupação de página', () => {
    expect(saida).toMatch(/40|ocupa[cç]/i);
  });

  test('menciona sumário', () => {
    expect(saida.toLowerCase()).toMatch(/sum[aá]rio/);
  });

  test('menciona espaços em branco ou vazio', () => {
    expect(saida.toLowerCase()).toMatch(/espa[cç]o|vazio|branco/);
  });
});

describe('blocoMatematica()', () => {
  const saida = blocoMatematica();

  test('retorna string não-vazia', () => {
    assertStringNaoVazia(saida);
  });

  test('menciona fração ou frações', () => {
    expect(saida.toLowerCase()).toMatch(/fra[cç][aã]o|fra[cç][oõ]es/);
  });

  test('menciona passo a passo ou resolução', () => {
    expect(saida.toLowerCase()).toMatch(/passo|resolu[cç][aã]o|etapa/);
  });

  test('menciona gabarito', () => {
    expect(saida.toLowerCase()).toContain('gabarito');
  });
});

describe('blocoCurriculo()', () => {
  test('retorna string não-vazia com config completa', () => {
    const saida = blocoCurriculo(configCompleta);
    assertStringNaoVazia(saida);
  });

  test('inclui os IDs dos objetivos quando fornecidos', () => {
    const saida = blocoCurriculo(configCompleta);
    expect(saida).toContain('OBJ-004');
    expect(saida).toContain('OBJ-007');
  });

  test('inclui versão curricular SP-2027', () => {
    const saida = blocoCurriculo(configCompleta);
    expect(saida).toContain('SP-2027');
  });

  test('inclui disciplina', () => {
    const saida = blocoCurriculo(configCompleta);
    expect(saida.toLowerCase()).toContain('matemática');
  });

  test('inclui etapa', () => {
    const saida = blocoCurriculo(configCompleta);
    expect(saida).toContain('6º Ano');
  });

  test('funciona sem objetivoIds (campo opcional)', () => {
    const saida = blocoCurriculo(configMinima);
    expect(typeof saida).toBe('string');
    expect(saida.length).toBeGreaterThan(0);
  });

  test('menciona proteção do currículo', () => {
    const saida = blocoCurriculo(configCompleta);
    expect(saida.toLowerCase()).toMatch(/prote[cç][aã]o|proteg|n[aã]o modif/);
  });
});

describe('blocoPedagogia()', () => {
  test('retorna string não-vazia', () => {
    const saida = blocoPedagogia(configCompleta);
    assertStringNaoVazia(saida);
  });

  test('menciona PHC ou Psicologia Histórico-Cultural', () => {
    const saida = blocoPedagogia(configCompleta);
    expect(saida.toLowerCase()).toMatch(/phc|hist[oó]rico.cultural/);
  });

  test('menciona DUA ou Design Universal', () => {
    const saida = blocoPedagogia(configCompleta);
    expect(saida.toLowerCase()).toMatch(/dua|design universal|universal.*aprendizagem/i);
  });

  test('menciona os 3 princípios do DUA ou equivalentes', () => {
    const saida = blocoPedagogia(configCompleta);
    // Engajamento, Representação, Ação/Expressão
    const menciona3 = (
      saida.toLowerCase().match(/engajamento|representa[cç][aã]o|a[cç][aã]o.*express[aã]o/g) || []
    ).length >= 2;
    expect(menciona3).toBe(true);
  });
});

describe('blocoSeparacaoDocumental()', () => {
  test('retorna string não-vazia', () => {
    const saida = blocoSeparacaoDocumental(configCompleta);
    assertStringNaoVazia(saida);
  });

  test('menciona relatório de auditoria ou técnico', () => {
    const saida = blocoSeparacaoDocumental(configCompleta);
    expect(saida.toLowerCase()).toMatch(/relat[oó]rio|t[eé]cnico|auditoria/);
  });

  test('menciona guia do professor ou gabarito exclusivo', () => {
    const saida = blocoSeparacaoDocumental(configCompleta);
    expect(saida.toLowerCase()).toMatch(/guia|professor|gabarito/);
  });

  test('menciona caderno do aluno', () => {
    const saida = blocoSeparacaoDocumental(configCompleta);
    expect(saida.toLowerCase()).toMatch(/aluno|caderno/);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 5. gerarSecaoEditorial() — função principal
// ══════════════════════════════════════════════════════════════════════════════

describe('gerarSecaoEditorial() – config completa', () => {
  let saida;
  beforeAll(() => { saida = gerarSecaoEditorial(configCompleta); });

  test('retorna string', () => {
    expect(typeof saida).toBe('string');
  });

  test('não está vazia', () => {
    expect(saida.trim().length).toBeGreaterThan(100);
  });

  test('inclui cabeçalho "SEÇÃO EDITORIAL OBRIGATÓRIA"', () => {
    expect(saida.toUpperCase()).toContain('SEÇÃO EDITORIAL OBRIGATÓRIA');
  });

  test('inclui bloco A – Identidade Visual', () => {
    expect(saida).toMatch(/A\.?\s*(Identidade|Visual|Identity)/i);
  });

  test('inclui bloco B – Diagramação ou Layout', () => {
    expect(saida).toMatch(/B\.?\s*(Diagrama[cç][aã]o|Layout)/i);
  });

  test('inclui bloco C – Matemática', () => {
    expect(saida).toMatch(/C\.?\s*Matem[aá]tica/i);
  });

  test('inclui bloco D – Currículo', () => {
    expect(saida).toMatch(/D\.?\s*Curr[ií]culo/i);
  });

  test('inclui bloco E – Pedagogia ou Arquitetura Pedagógica', () => {
    expect(saida).toMatch(/E\.?\s*(Pedagogia|Arquitetura Pedag[oó]gica)/i);
  });

  test('inclui bloco F – Separação Documental', () => {
    expect(saida).toMatch(/F\.?\s*Separa[cç][aã]o/i);
  });

  test('inclui paleta oficial (#0D2B5B)', () => {
    expect(saida).toContain('#0D2B5B');
  });

  test('inclui autor da config', () => {
    expect(saida).toContain('Prof. Alê Barbosa');
  });

  test('inclui objetivos da config', () => {
    expect(saida).toContain('OBJ-004');
  });

  test('não contém palavras proibidas como instruções positivas', () => {
    // Podem aparecer citadas como proibidas, mas não como "use estilo FORMAL"
    expect(saida).not.toMatch(/use.*FORMAL|aplique.*FORMAL|estilo FORMAL é/i);
  });
});

describe('gerarSecaoEditorial() – config mínima', () => {
  let saida;
  beforeAll(() => { saida = gerarSecaoEditorial(configMinima); });

  test('retorna string não-vazia', () => {
    expect(typeof saida).toBe('string');
    expect(saida.trim().length).toBeGreaterThan(50);
  });

  test('inclui os 6 blocos mesmo sem objetivoIds', () => {
    expect(saida).toMatch(/A\.?\s*(Identidade|Visual)/i);
    expect(saida).toMatch(/B\.?\s*(Diagrama[cç][aã]o|Layout)/i);
    expect(saida).toMatch(/C\.?\s*Matem[aá]tica/i);
    expect(saida).toMatch(/D\.?\s*Curr[ií]culo/i);
    expect(saida).toMatch(/E\.?\s*(Pedagogia|Arquitetura)/i);
    expect(saida).toMatch(/F\.?\s*Separa[cç][aã]o/i);
  });
});

describe('gerarSecaoEditorial() – config inválida', () => {
  test('config null lança erro ou retorna aviso', () => {
    // O módulo deve proteger contra config inválida
    expect(() => gerarSecaoEditorial(null)).toThrow();
  });

  test('config sem autor lança erro ou retorna aviso', () => {
    expect(() => gerarSecaoEditorial({ ...configMinima, autor: '' })).toThrow();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// 6. Idempotência — mesma config → mesma saída
// ══════════════════════════════════════════════════════════════════════════════

describe('gerarSecaoEditorial() – idempotência', () => {
  test('chamadas repetidas com a mesma config produzem saída idêntica', () => {
    const s1 = gerarSecaoEditorial(configCompleta);
    const s2 = gerarSecaoEditorial(configCompleta);
    expect(s1).toBe(s2);
  });
});
