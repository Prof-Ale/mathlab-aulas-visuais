const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');

const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '../schema/mathlab.material.2.schema.json'), 'utf8'));
const exemplo = () => JSON.parse(fs.readFileSync(path.join(__dirname, '../schema/exemplos/exemplo-material2-1.json'), 'utf8'));

// Validador mínimo (sem dependências): type, const, enum, required, properties, items, minItems, minLength, pattern, additionalProperties:false, $ref local.
function validar(dado, sch, raiz = schema, caminho = '$') {
  const erros = [];
  if (sch.$ref) { const alvo = sch.$ref.replace('#/', '').split('/').reduce((o, k) => o[k], raiz); return validar(dado, alvo, raiz, caminho); }
  if (sch.const !== undefined && dado !== sch.const) erros.push(caminho + ': esperado ' + JSON.stringify(sch.const));
  if (sch.enum && !sch.enum.includes(dado)) erros.push(caminho + ': fora de enum');
  if (sch.type) {
    const tipos = [].concat(sch.type);
    const t = dado === null ? 'null' : Array.isArray(dado) ? 'array' : typeof dado;
    if (!tipos.includes(t)) { erros.push(caminho + ': tipo ' + t); return erros; }
  }
  if (typeof dado === 'string') {
    if (sch.minLength && dado.length < sch.minLength) erros.push(caminho + ': curto demais');
    if (sch.pattern && !new RegExp(sch.pattern).test(dado)) erros.push(caminho + ': fora do padrão');
  }
  if (Array.isArray(dado)) {
    if (sch.minItems && dado.length < sch.minItems) erros.push(caminho + ': poucos itens');
    if (sch.items) dado.forEach((x, i) => erros.push(...validar(x, sch.items, raiz, caminho + '[' + i + ']')));
  }
  if (dado && typeof dado === 'object' && !Array.isArray(dado)) {
    (sch.required || []).forEach((k) => { if (!(k in dado)) erros.push(caminho + ': falta ' + k); });
    const props = sch.properties || {};
    Object.keys(dado).forEach((k) => {
      if (props[k]) erros.push(...validar(dado[k], props[k], raiz, caminho + '.' + k));
      else if (sch.additionalProperties === false) erros.push(caminho + ': campo não previsto ' + k);
    });
  }
  return erros;
}
const ok = (d) => assert.deepStrictEqual(validar(d, schema), []);
const falha = (d, rx) => { const e = validar(d, schema); assert.ok(e.length, 'deveria falhar'); if (rx) assert.match(e.join(' | '), rx); };

test('a constante do schema é a mesma que o core.js emite', () => {
  assert.strictEqual(schema.properties.schema.const, C.SCHEMA);
});

test('o exemplo 2.1 é válido', () => ok(exemplo()));

test('o demo e o esqueleto offline do site cumprem o contrato sem campos novos', () => {
  ok(C.demo());
  ok(C.scaffold({ discipline: 'Matemática', topic: 'Frações', level: '6º ano' }));
});

test('material 2.0 antigo, sem contractVersion nem blocos novos, continua válido', () => {
  const m = exemplo();
  delete m.contractVersion; delete m.claims; delete m.calculations; delete m.provenance;
  ok(m);
});

test('references vazio é válido: o contrato não obriga a inventar fonte', () => {
  const m = exemplo(); m.references = [];
  ok(m);
});

test('afirmação pode declarar sem_fonte', () => {
  const m = exemplo(); m.claims[0].support = { mode: 'sem_fonte' };
  ok(m);
});

test('modo de sustentação inventado é recusado', () => {
  const m = exemplo(); m.claims[0].support.mode = 'confie_em_mim';
  falha(m, /claims\[0\]\.support\.mode/);
});

test('estado de validação humana não pode vir de fora no provenance', () => {
  for (const e of ['REVISADO_POR_ESPECIALISTA', 'VALIDADO_PELO_RESPONSAVEL_EDITORIAL']) {
    const m = exemplo(); m.provenance.estadoEditorial = e;
    falha(m, /estadoEditorial/);
  }
});

test('versão maior diferente de 2 é recusada (exige material/3)', () => {
  const m = exemplo(); m.contractVersion = '3.0';
  falha(m, /contractVersion/);
});

test('cálculo sem a declaração de quem conferiu é recusado', () => {
  const m = exemplo(); delete m.calculations[0].checkedBy;
  falha(m, /checkedBy/);
});

test('blocos novos são estritos: campo desconhecido em claim é recusado', () => {
  const m = exemplo(); m.claims[0].extra = 1;
  falha(m, /não previsto/);
});

test('o topo é tolerante: campo desconhecido passa', () => {
  const m = exemplo(); m.campoDoFuturo = { a: 1 };
  ok(m);
});

test('sem blocos ou sem schema o material é recusado', () => {
  const a = exemplo(); a.blocks = []; falha(a, /poucos itens/);
  const b = exemplo(); delete b.schema; falha(b, /falta schema/);
});

test('todo tipo epistêmico que o site emite é aceito pelo schema', () => {
  for (const t of Object.keys(C.EPISTEMIC)) { const m = exemplo(); m.epistemicType = t; ok(m); }
});

test('contractVersion aceita 2.x e 2.x.y, e rejeita outras famílias', () => {
  const base = { schema: 'mathlab.material/2', title: 'T', author: 'A', blocks: [{ id: 'b', type: 'conceito', title: 'x', content: 'y' }] };
  for (const v of ['2.1', '2.1.0', '2.2', '2.2.1']) assert.strictEqual(C.normalize(Object.assign({}, base, { contractVersion: v })).contractVersion, '2.4', v + ' deve ser atualizado ao contrato aditivo atual');
  for (const v of ['2.4', '2.4.3']) assert.strictEqual(C.normalize(Object.assign({}, base, { contractVersion: v })).contractVersion, v, v);
  for (const v of ['3.0', '1.9', '2', '2.x', '2.1.0.1']) assert.notStrictEqual(C.normalize(Object.assign({}, base, { contractVersion: v })).contractVersion, v, v);
  const w = C.avisosDeImportacao(Object.assign({}, base, { contractVersion: '2.1.0' }));
  assert.ok(!w.some((x) => /contrato/i.test(typeof x === 'string' ? x : x.msg || '')), 'semver 2.1.0 não deve gerar aviso');
});

test('contrato 2.4 admite controle e revisão opcional de ilustração por bloco', () => {
  const m = exemplo();
  m.contractVersion = '2.4';
  m.blocks[0].illustration = { enabled: false, layout: 'side', reviewed: true, reviewHash: 'a1b2c3', reviewedBy: 'Prof. Alê', reviewedAt: '2026-12-13T10:00:00.000Z' };
  m.poster = { illustrationsEnabled: false };
  ok(m);
  const legado = exemplo();
  delete legado.contractVersion;
  ok(legado);
});

test('controle de ilustração rejeita layout desconhecido e campos internos extras', () => {
  const m = exemplo();
  m.blocks[0].illustration = { enabled: true, layout: 'floating' };
  falha(m, /illustration\.layout/);
  const n = exemplo();
  n.blocks[0].illustration = { enabled: true, layout: 'auto', unsafe: true };
  falha(n, /illustration.*não previsto/);
});


test('contrato 2.4 preserva ecossistema e vínculo MathLab em questões no round-trip', () => {
  const base = exemplo();
  const integrado = Object.assign({}, base, {
    contractVersion: '2.4',
    ecossistema: {
      isolab: {
        cenaId: 'matematica-fracoes', passo: 4, catalogoVersao: '0.12.1',
        erroComum: 'Somar numeradores e denominadores.',
        perguntaDisparadora: 'Quem comeu mais pizza?',
        suporteDUA: 'Comparar área, contagem e fórmula.',
        statusMediacao: 'rascunho',
        vinculos: [{ curriculumKey: '6|2|OBJ-004', ano: 6, bimestre: 2, objetivoId: 'OBJ-004', bnccCodigos: ['EF06MA07'], status: 'aprovado' }]
      },
      motionLab: { habilitado: true }
    },
    questions: [{
      id: 'q1', texto: 'Compare duas frações.', resposta: 'São equivalentes.',
      mathlab: { moduloId: 'fra', grupoIds: ['G1', 'G2'], evidenciaEsperada: 'Identifica equivalência.' }
    }]
  });
  const imported = C.normalize(integrado);
  const exported = JSON.parse(JSON.stringify(imported));
  assert.deepStrictEqual(exported.ecossistema, integrado.ecossistema);
  assert.deepStrictEqual(exported.questions[0].mathlab, integrado.questions[0].mathlab);
  assert.equal(exported.contractVersion, '2.4');
});


test('contrato 2.4 normaliza ecossistema de modo aditivo sem alterar materiais legados', () => {
  const legado = exemplo();
  const normalizadoLegado = C.normalize(legado);
  assert.equal(normalizadoLegado.ecossistema, null);

  const integrado = Object.assign({}, legado, {
    contractVersion: '2.4',
    ecossistema: { isolab: { versao: '0.12.1', cena: 'matematica-fracoes' } },
    questions: [{
      id: 'q1',
      texto: 'Compare 1/2 e 2/4.',
      resposta: 'São equivalentes.',
      mathlab: { moduloId: 'fra', grupoIds: ['G1'], evidenciaEsperada: 'Reconhece equivalência.' }
    }]
  });
  const roundTrip = JSON.parse(JSON.stringify(C.normalize(integrado)));
  // aliases legados (cena/versao) são normalizados para cenaId/catalogoVersao
  assert.deepStrictEqual(roundTrip.ecossistema, { isolab: { cenaId: 'matematica-fracoes', catalogoVersao: '0.12.1' } });
  assert.deepStrictEqual(roundTrip.questions[0].mathlab, integrado.questions[0].mathlab);
  assert.equal(roundTrip.contractVersion, '2.4');
});

test('associações curriculares usam a chave composta e não duplicam ciclos', () => {
  const registry = require('../data/integracao/isolab-aprovacoes.js');
  const keys = registry.associacoes.map(a => a.curriculumKey);
  assert.equal(keys.length, 8);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(registry.associacoes.every(a => a.status === 'aprovado' && a.decididoPor === 'Prof. Alê' && a.decididoEm === '2026-12-13'));
  assert.ok(registry.associacoes.some(a => a.objetivoId === 'OBJ-022' && a.ano === 7 && a.bimestres.includes(4) && a.bnccCodigos.includes('EF07MA17')));
});


test('registro de aprovações é compatível com CommonJS e contém o piloto fechado', () => {
  const registry = require('../data/integracao/isolab-aprovacoes.js');
  assert.equal(registry.contract, 'mathlab.isolab.aprovacoes/1');
  assert.equal(registry.associacoes.length, 8);
  assert.equal(new Set(registry.associacoes.map(x => x.curriculumKey)).size, 8);
  assert.ok(registry.associacoes.every(x => x.status === 'aprovado'));
});
