'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const F = require('../js/folha-investigacao.js');
const C = require('../js/core.js');
const root = path.join(__dirname, '..');

function materialComFolha(recipe, reviewed) {
  const m = C.demo();
  m.poster.interiorStyle = 'caderno';
  m.blocks = [{ id: 'b-folha', type: 'exemplo', title: 'Investigar', content: 'Texto do bloco.', svg: '',
    illustration: { enabled: true, layout: 'folha', reviewed: !!reviewed, reviewHash: '', reviewedBy: reviewed ? 'Prof. Alê' : '', reviewedAt: reviewed ? '2027-01-02T00:00:00.000Z' : '', recipe } }];
  if (reviewed) m.blocks[0].illustration.reviewHash = C.hashIllustrationReview(m.blocks[0]);
  return m;
}

test('catálogo da Fase 1 tem exatamente três receitas governadas', () => {
  const cat = F.catalogo();
  assert.deepEqual(cat.map((r) => r.kind), ['geometria-medidas', 'fracoes-porcentagem', 'inteiros-deslocamento']);
  cat.forEach((r) => {
    assert.equal(r.discipline, 'matematica');
    assert.ok(r.family && r.familyVersion === 1 && r.contexts.length >= 2 && r.params.length >= 3);
  });
  assert.equal(F.sugerir({ title: 'Frações e porcentagem' }).kind, 'fracoes-porcentagem');
  assert.equal(F.sugerir({ title: 'História medieval' }), null);
});

test('cálculos conhecidos do protótipo são exatos e com unidade', () => {
  const g = F.calcular(F.criar('geometria-medidas'));
  assert.deepEqual(g.resultados.map((r) => r.texto), ['40 m', '96 m²', '192 m³']);
  const f = F.calcular(F.criar('fracoes-porcentagem'));
  assert.deepEqual(f.resultados.map((r) => r.texto), ['150 L', '75%']);
  const i = F.calcular(F.criar('inteiros-deslocamento'));
  assert.equal(i.resultados[0].valor, -8);
  assert.match(i.passos[0].texto, /-3 \+ \(-5\) = -8/);
});

test('validação recusa limites e campos fora do contrato em português claro', () => {
  const casos = [];
  let r = F.criar('geometria-medidas'); r.params.comprimento = 0; casos.push(r);
  r = F.criar('geometria-medidas'); r.params.comprimento = 100; r.params.largura = 1; casos.push(r);
  r = F.criar('fracoes-porcentagem'); r.params.denominador = 0; casos.push(r);
  r = F.criar('fracoes-porcentagem'); r.params.numerador = 5; casos.push(r);
  r = F.criar('inteiros-deslocamento'); r.params.variacao = 0; casos.push(r);
  r = F.criar('inteiros-deslocamento'); r.params.inicio = 49; r.params.variacao = 5; casos.push(r);
  r = F.criar('geometria-medidas'); r.extra = true; casos.push(r);
  r = F.criar('geometria-medidas'); r.family = 'barra-partes'; casos.push(r);
  r = F.criar('geometria-medidas'); r.params.unidade = '<script>'; casos.push(r);
  casos.forEach((x) => assert.ok(F.validar(x).length, JSON.stringify(x)));
  assert.match(F.validar(casos[2]).map((e) => e.mensagem).join(' '), /denominador/i);
  assert.equal(F.parseNumero('2,5'), 2.5);
  assert.ok(Number.isNaN(F.parseNumero('2,5,1')));
});

test('renderização é acessível, escapada, sem recurso externo e separa docente', () => {
  const r = F.criar('fracoes-porcentagem');
  r.texts.pergunta = '<script>alert(1)</script> Quanto cabe?';
  const aluno = F.renderizar(r, { perfil: 'estudante', pretoBranco: true, economico: true });
  const prof = F.renderizar(r, { perfil: 'docente' });
  assert.match(aluno, /mlfolha--pb/); assert.match(aluno, /mlfolha--eco/);
  assert.match(aluno, /role="img"/); assert.match(aluno, /<title/); assert.match(aluno, /hachura|pattern/i);
  assert.ok(!aluno.includes('<script>alert')); assert.ok(aluno.includes('&lt;script&gt;'));
  assert.ok(!/https?:|onclick=|onerror=/.test(aluno));
  assert.ok(!aluno.includes(r.texts.respostaDesafio)); assert.ok(!aluno.includes(r.texts.notaProfessor));
  assert.ok(prof.includes(r.texts.respostaDesafio)); assert.ok(prof.includes(r.texts.notaProfessor));
  assert.ok(F.textoAlternativo(r).includes('3 de 4 partes'));
  assert.ok(F.pesoPagina(r) >= 320);
});

test('contrato 2.6 preserva receita no round-trip e legado continua válido', () => {
  const recipe = F.criar('geometria-medidas');
  const m = C.normalize(materialComFolha(recipe, true));
  assert.equal(m.contractVersion, '2.6');
  const round = C.normalize(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(round.blocks[0].illustration.recipe, recipe);
  assert.equal(C.illustrationReviewStatus(round.blocks[0]).reviewed, true);
  const legado = C.normalize({ title: 'Legado', blocks: [{ type: 'conceito', title: 'A', content: 'B' }] });
  assert.equal(legado.contractVersion, '2.4');
  assert.equal(legado.blocks[0].illustration.recipe, undefined);
});

test('hash muda com parâmetro, texto, contexto e versão do motor', () => {
  const base = materialComFolha(F.criar('geometria-medidas'), true);
  const h = C.hashIllustrationReview(base.blocks[0]);
  const mudaParam = JSON.parse(JSON.stringify(base)); mudaParam.blocks[0].illustration.recipe.params.largura = 10;
  const mudaTexto = JSON.parse(JSON.stringify(base)); mudaTexto.blocks[0].illustration.recipe.texts.erroComum = 'Outro erro.';
  const mudaContexto = JSON.parse(JSON.stringify(base)); mudaContexto.blocks[0].illustration.recipe.context = 'quadra-piscina';
  [mudaParam, mudaTexto, mudaContexto].forEach((m) => assert.notEqual(C.hashIllustrationReview(m.blocks[0]), h));
  assert.equal(F.hashPayload(base.blocks[0].illustration.recipe).motor, F.VERSION);
});

test('apostila estudante bloqueia folha não revisada e docente mostra resposta', () => {
  const recipe = F.criar('inteiros-deslocamento');
  assert.throws(() => C.toApostila(materialComFolha(recipe, false), { perfil: 'estudante' }), /Folha de Investigação.*revis/i);
  const aluno = C.toApostila(materialComFolha(recipe, true), { perfil: 'estudante' });
  const prof = C.toApostila(materialComFolha(recipe, true), { perfil: 'docente' });
  assert.match(aluno, /mlfolha/); assert.match(aluno, /break-inside:avoid/);
  assert.ok(!aluno.includes(recipe.texts.respostaDesafio));
  assert.ok(prof.includes(recipe.texts.respostaDesafio));
});

test('receita inválida não derruba material e fica fora do estudante', () => {
  const recipe = F.criar('geometria-medidas'); recipe.params.altura = -1;
  const m = C.normalize(materialComFolha(recipe, true));
  assert.equal(m.blocks.length, 1);
  assert.throws(() => C.toApostila(m, { perfil: 'estudante' }), /inválida|revis/i);
  assert.match(C.toApostila(m, { perfil: 'docente' }), /Folha de Investigação inválida/);
});

test('schema fechado declara receita 2.6 e manifesto lista o módulo antes do core', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(root, 'schema/mathlab.material.2.schema.json'), 'utf8'));
  const ill = schema.$defs.block.properties.illustration;
  assert.ok(ill.properties.layout.enum.includes('folha'));
  assert.ok(ill.properties.recipe);
  assert.equal(ill.additionalProperties, false);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.contrato.versao, '2.6');
  assert.ok(manifest.modulos.indexOf('js/folha-investigacao.js') < manifest.modulos.indexOf('js/core.js'));
  assert.ok(manifest.capacidades.folhaInvestigacao);
});
