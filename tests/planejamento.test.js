const test = require('node:test');
const assert = require('node:assert');
const P = require('../js/planejamento.js');
const curr = require('../data/curriculo/curriculo-sp-2027-estrutura.json');

const objs = () => P.objetivosDoBimestre(curr, 6, 1);

test('objetivos do bimestre vêm do currículo versionado', () => {
  const o = objs();
  assert.ok(o.length >= 2);
  o.forEach((x) => { assert.equal(x.ano, 6); assert.ok(x.bimestres.includes(1)); });
});

test('agregação junta objetivos com a mesma habilidade BNCC', () => {
  const g = P.agregar([
    { id: 'A', bnccCodigos: ['EF06MA01'], descricao: 'a' },
    { id: 'B', bnccCodigos: ['EF06MA01', 'EF06MA02'], descricao: 'b' },
    { id: 'C', bnccCodigos: ['EF06MA09'], descricao: 'c' },
  ]);
  assert.equal(g.length, 2);
  assert.deepEqual(g.find((x) => x.agregado).objetivos.sort(), ['A', 'B']);
});

test('mapa das fontes liga linhas de sumário a objetivos e separa o que está fora do guia', () => {
  const o = [{ id: 'X1', descricao: 'Comparar e ordenar frações por equivalência na reta numérica', bnccCodigos: [] }, { id: 'X2', descricao: 'Classificar polígonos por lados e ângulos', bnccCodigos: [] }];
  const r = P.mapaFontes(o, [{ nome: 'Livro A', sumario: 'Cap 3 Frações equivalentes e reta numérica\nCap 9 Poesia e rima\nCap 5 Polígonos e seus ângulos' }]);
  assert.equal(r.porObjetivo.find((x) => x.objetivoId === 'X1').ocorrencias.length, 1);
  assert.equal(r.porObjetivo.find((x) => x.objetivoId === 'X2').ocorrencias.length, 1);
  assert.equal(r.foraDoGuia.length, 1);
  assert.deepEqual(r.semFonte, []);
});

test('pedido ao LLM traz objetivos, contrato, DUA, metodologias e proíbe invenção', () => {
  const t = P.buildPlanoRequest({ ano: 6, bimestre: 1, objetivos: objs(), fontes: [{ nome: 'Livro do bimestre', tipo: 'livro_bimestre' }], maxAulas: 5, minutosPorAula: 50, versaoCurricular: 'curriculo.sp.matematica.2027.v1.0' });
  assert.ok(t.includes(P.SCHEMA) && t.includes('OBJ-0') && /Singapura/.test(t) && /Japão/.test(t) && /DUA|Desenho Universal/.test(t) && /Livro do bimestre/.test(t));
  assert.ok(/Não invente/.test(t) && /verificado/.test(t));
  assert.ok(!/ — /.test(t), 'sem travessão longo no pedido');
});

function planoOk(o) {
  return {
    schema: P.SCHEMA, ano: 6, bimestre: 1, minutosPorAula: 50, lacunas: [],
    metodologias: [{ id: 'M1', pais: 'Singapura', nome: 'CPA', descricao: 'x', referencias: [{ autores: 'Autor', titulo: 'T', ano: '2020' }], verificado: true }],
    aulas: [{ numero: 1, titulo: 'Aula 1', objetivos: o.map((x) => x.id), metodologias: ['M1'], dua: { engajamento: 'a', representacao: 'b', acaoExpressao: 'c' }, avaliacaoFormativa: 'f', fusao: { justificativa: 'mesma habilidade' } }],
  };
}

test('validação: plano completo passa; objetivo fora, sem referência e limite de aulas bloqueiam', () => {
  const o = objs();
  const bom = P.validarPlano(planoOk(o), { objetivos: o, maxAulas: 3 });
  assert.equal(bom.ok, true, bom.bloqueantes.join('|'));
  assert.equal(bom.resumo.objetivosCobertos, o.length);

  const p2 = planoOk(o); p2.aulas[0].objetivos = o.slice(1).map((x) => x.id);
  assert.ok(P.validarPlano(p2, { objetivos: o }).bloqueantes.some((x) => /não aparece em nenhuma aula/.test(x)));

  const p3 = planoOk(o); p3.aulas[0].objetivos.push('OBJ-999');
  assert.ok(P.validarPlano(p3, { objetivos: o }).bloqueantes.some((x) => /OBJ-999/.test(x)));

  const p4 = planoOk(o); p4.metodologias[0].referencias = [];
  assert.ok(P.validarPlano(p4, { objetivos: o }).bloqueantes.some((x) => /não tem referência/.test(x)));

  const p5 = planoOk(o); p5.metodologias[0].verificado = false;
  const v5 = P.validarPlano(p5, { objetivos: o });
  assert.equal(v5.ok, true); assert.ok(v5.avisos.some((x) => /não foi marcada como verificada/.test(x)));

  const p6 = planoOk(o); p6.aulas.push(Object.assign({}, p6.aulas[0], { numero: 2 }));
  assert.ok(P.validarPlano(p6, { objetivos: o, maxAulas: 1 }).bloqueantes.some((x) => /limite/.test(x)));
});

test('parsePlano aceita cerca de código e rejeita texto sem JSON', () => {
  assert.equal(P.parsePlano('```json\n{"schema":"x"}\n```').ok, true);
  assert.equal(P.parsePlano('sem json').ok, false);
});
