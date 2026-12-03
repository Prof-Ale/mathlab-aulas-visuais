'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/dua-diretrizes.js');
const Ped = require('../js/pedagogical-engine.js');

const base = { engajamento: 'e', representacao: 'r', acaoExpressao: 'a', barreirasPrevistas: ['b'], apoios: ['x'], alternativasResposta: ['oral'], justificativa: 'j' };
const dec = (o) => Object.assign({ ponto: '2.2', barreira: 'notação algébrica nova', decisao: 'O estudante escolhe entre a balança desenhada e a equação escrita para representar a situação.', relacaoObjetivo: 'Continua determinando o valor desconhecido.' }, o || {});
const achados = (dua) => Ped.validateDUA({ dua: Object.assign({}, base, dua) });
const regras = (l) => l.map((x) => x.regra);

test('referência: 3 princípios, 9 diretrizes e 36 pontos, todos nomeados', () => {
  assert.deepEqual(Object.keys(D.PRINCIPIOS), ['representacao', 'acaoExpressao', 'engajamento']);
  assert.equal(Object.keys(D.DIRETRIZES).length, 9);
  assert.equal(Object.keys(D.PONTOS).length, 36);
  Object.values(D.PONTOS).forEach((p) => { assert.ok(p.nome.length > 5); assert.match(p.codigo, /^[1-9]\.[1-9]$/); });
  assert.equal(D.ponto('2.2').principio, 'representacao');
  assert.equal(D.principioDe('5.3'), 'acaoExpressao');
  assert.equal(D.principioDe('8.2'), 'engajamento');
  assert.equal(D.ponto('9.9'), null);
});

test('os nomes dos pontos seguem a terminologia brasileira e não têm travessão longo', () => {
  assert.match(D.ponto('2.2').nome, /notações matemáticas/);
  assert.match(D.ponto('8.2').nome, /desafios e o apoio/);
  Object.values(D.PONTOS).forEach((p) => assert.ok(!/[—–]/.test(p.nome)));
});

test('sem decisões ligadas aos pontos, o DUA antigo continua válido mas gera pendência', () => {
  const r = regras(achados({}));
  assert.ok(r.includes('DUA14'));
  assert.ok(!achados({}).some((x) => x.nivel === 'bloqueante'));
});

test('decisão com ponto inexistente, sem barreira ou sem texto bloqueia', () => {
  assert.ok(regras(achados({ decisoes: [dec({ ponto: '9.9' })] })).includes('DUA10'));
  assert.ok(regras(achados({ decisoes: [dec({ barreira: '' })] })).includes('DUA11'));
  assert.ok(regras(achados({ decisoes: [dec({ decisao: '' })] })).includes('DUA11'));
});

test('decisão genérica, copiada ou sem relação com o objetivo recebe aviso', () => {
  assert.ok(regras(achados({ decisoes: [dec({ decisao: 'Vídeo e texto.' })] })).includes('DUA16'));
  const copia = regras(achados({ decisoes: [dec(), dec({ ponto: '5.3' })] }));
  assert.ok(copia.includes('DUA15'));
  assert.ok(regras(achados({ decisoes: [dec({ relacaoObjetivo: '' })] })).includes('DUA12'));
});

test('cobertura de princípios é aviso, nunca bloqueio, e some quando os três são tocados', () => {
  const so = achados({ decisoes: [dec()] });
  assert.equal(so.filter((x) => x.regra === 'DUA13').length, 2);
  assert.ok(!so.some((x) => x.regra === 'DUA13' && x.nivel === 'bloqueante'));
  const tres = achados({ decisoes: [dec(), dec({ ponto: '5.3', decisao: 'Apoio gradual: modelo resolvido, depois equação parcial, depois equação livre.' }), dec({ ponto: '8.2', decisao: 'O estudante escolhe o nível de desafio e pode pedir uma dica por vez.' })] });
  assert.ok(!regras(tres).includes('DUA13'));
  assert.ok(!tres.some((x) => x.nivel === 'bloqueante'));
});

test('a revisão do professor é sempre pendência até ter revisor e hash', () => {
  assert.ok(regras(achados({ decisoes: [dec()] })).includes('DUA20'));
  const ok = achados({ decisoes: [dec()], revisaoProfessor: { revisadoPor: 'Prof. Alê', hash: 'abc123', ajustes: '' } });
  assert.ok(!regras(ok).includes('DUA20'));
});
