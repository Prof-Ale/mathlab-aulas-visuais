'use strict';
// Formatador e auditor pt-BR (js/ptbr-fmt.js). O mesmo arquivo vive no repositório MathLab, onde é embutido no
// index.html e vigiado por testes-ptbr.mjs. Aqui ele protege o texto que o aluno lê nos materiais.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const PT = require('../js/ptbr-fmt.js');
const root = path.join(__dirname, '..');

test('números: vírgula decimal, sem ruído de ponto flutuante e sem "−0"', () => {
  assert.equal(PT.num(1.5), '1,5');
  assert.equal(PT.num(1.6900000000000002), '1,69');
  assert.equal(PT.num(0.1 + 0.2), '0,3');
  assert.equal(PT.num(88.88888888888889, { max: 2 }), '88,89');
  assert.equal(PT.num(9.333333333333334), '9,33');
  assert.equal(PT.num(-3.5), '−3,5');
  assert.equal(PT.num(-0.0001, { max: 2 }), '0');
  assert.equal(PT.num(8.5e-7), '0,00000085');
  assert.equal(PT.num('abc'), 'abc');
  assert.equal(PT.fixo(3.9, 2), '3,90');
  assert.equal(PT.fixo(1.005, 2), '1,01');
  assert.equal(PT.br(1234567.5), '1.234.567,5');
});

test('moeda, porcentagem, graus, unidade e notação científica', () => {
  assert.equal(PT.moeda(24.5), 'R$ 24,50');
  assert.equal(PT.moeda(1440), 'R$ 1.440,00');
  assert.equal(PT.moeda(-5), '−R$ 5,00');
  assert.equal(PT.pct(12.5), '12,5%');
  assert.equal(PT.graus(112.5), '112,5°');
  assert.equal(PT.un(2.5, 'm'), '2,5 m');
  assert.equal(PT.sci(1.455191522836685e25), '1,46 × 10²⁵');
  assert.equal(PT.sci(0.000058), '5,8 × 10⁻⁵');
  assert.equal(PT.big(1.455191522836685e25), '1,46 × 10²⁵');
  assert.equal(PT.big(123456), '123456');
});

test('leitura de números escritos em pt-BR', () => {
  assert.equal(PT.parse('R$ 1.234,50'), 1234.5);
  assert.equal(PT.parse('1.000'), 1000);
  assert.equal(PT.parse('2.5'), 2.5);
  assert.equal(PT.parse('−3,5%'), -3.5);
  assert.ok(Number.isNaN(PT.parse('x')));
});

test('concordância: singular até 1 ("1 hora", "0,5 litro"), plural acima ("2 horas", "1,5 litros")', () => {
  assert.equal(PT.q(1, 'hora'), '1 hora');
  assert.equal(PT.q(2, 'hora'), '2 horas');
  assert.equal(PT.q('0,5', 'litro'), '0,5 litro');
  assert.equal(PT.q(1.5, 'litro'), '1,5 litros');
  assert.equal(PT.q(0, 'real'), '0 reais');
  assert.equal(PT.q(1, 'real'), '1 real');
  assert.equal(PT.q(3, 'mês'), '3 meses');
  assert.equal(PT.q(1, 'vez'), '1 vez');
  assert.equal(PT.qn(2.5, 'litro'), '2,5 litros');
  assert.equal(PT.ajusta(1, 'ovos'), 'ovo');
  assert.equal(PT.ajusta(3, 'ovos'), 'ovos');
  assert.equal(PT.ajusta(1, 'lápis'), 'lápis');
  assert.equal(PT.pluralizar('animal'), 'animais');
  assert.equal(PT.pluralizar('limão'), 'limões');
});

test('auditar acusa o que está errado e deixa passar o que está certo', () => {
  const tipos = (t) => PT.auditar(t).map((p) => p.tipo).join(',');
  assert.equal(tipos('4.5%'), 'ponto-decimal');
  assert.equal(tipos('112.5°'), 'ponto-decimal');
  assert.equal(tipos('R$ 24.5,00'), 'ponto-decimal,separadores-misturados');
  assert.equal(tipos('Os fatores são 1,2 e 1,2.5.'), 'separadores-misturados');
  assert.equal(tipos('9.333333333333334 m'), 'ponto-decimal,numero-longo');
  assert.equal(tipos('1.455191522836685e+25'), 'ponto-decimal,numero-longo,notacao-e');
  assert.equal(tipos('1 horas'), 'um-plural');
  assert.equal(tipos('x = −0'), 'menos-zero');
  for (const ok of ['R$ 1.440 ÷ R$ 1.000 = 1,44', '2.500.000 habitantes', '0,000033 = 3,3 × 10⁻⁵', '0,0000085', '1 hora e 2 horas',
    'n − 1 vezes', '11 horas', '0,5 litro', '1,5 hora', '−0,5', '1 cm e 1 m', '1:2.000']) assert.equal(tipos(ok), '', ok);
});

test('normalizar corrige texto pronto: vírgula, dízima e "1 partes"', () => {
  assert.equal(PT.normalizar('4.5%'), '4,5%');
  assert.equal(PT.normalizar('R$ 24.5,00 e R$ 10.25,00 e R$ 12,00'), 'R$ 24,50 e R$ 10,25 e R$ 12,00');
  assert.equal(PT.normalizar('= 1.44. A raiz é 1.2, ou seja'), '= 1,44. A raiz é 1,2, ou seja');
  assert.equal(PT.normalizar('9.333333333333334 m'), '9,33 m');
  assert.equal(PT.normalizar('1.455191522836685e+25'), '1,46 × 10²⁵');
  assert.equal(PT.normalizar('1.000 e 2.500.000'), '1.000 e 2.500.000');
  assert.equal(PT.normalizar('1 partes, 1 reais, 1 meses, 1 questões, 1 vezes'), '1 parte, 1 real, 1 mês, 1 questão, 1 vez');
  assert.equal(PT.normalizar('n − 1 vezes'), 'n − 1 vezes');
});

// Texto que o aluno lê nas unidades-piloto. Campos técnicos (ids, versões, SVG, expressões para o auditor de
// cálculo, pontos das diretrizes DUA) ficam de fora; frase com espaço é prosa e precisa estar em pt-BR.
const TECNICO = /(^|\.)(svg|id|ids|url|src|href|ponto|expressao|expressoes|resultado\w*|schema|\w*version\w*|versao\w*|contractVersion|bncc\w*|codigo\w*|code\w*)(\[\d+\])*$/i;
function prosas(v, caminho, saida) {
  if (typeof v === 'string') {
    if (/\s/.test(v) && !TECNICO.test(caminho)) saida.push([caminho, v]);
  } else if (Array.isArray(v)) v.forEach((x, i) => prosas(x, `${caminho}[${i}]`, saida));
  else if (v && typeof v === 'object') for (const k of Object.keys(v)) prosas(v[k], `${caminho}.${k}`, saida);
}
test('unidades-piloto: nenhum texto de aluno ou professor com decimal em ponto, dízima ou "1 horas"', () => {
  const dir = path.join(root, 'data', 'pilotos');
  const arqs = fs.readdirSync(dir).filter((f) => /\.mathlab\.json$/.test(f));
  assert.ok(arqs.length >= 2, 'esperava as duas unidades-piloto');
  for (const f of arqs) {
    const saida = [];
    prosas(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), '', saida);
    assert.ok(saida.length > 5, `${f}: poucos textos lidos (${saida.length})`);
    for (const [caminho, texto] of saida) {
      const p = PT.auditar(texto);
      assert.deepEqual(p, [], `${f} ${caminho}: ${JSON.stringify(p)} em "${texto.slice(0, 80)}"`);
    }
  }
});
