const test = require('node:test');
const assert = require('node:assert');
const Ped = require('../js/pedagogical-engine.js');

test('DUA completo passa; DUA vazio bloqueia', () => {
  const ok = { dua: { engajamento: 'e', representacao: 'r', acaoExpressao: 'a', barreirasPrevistas: ['b'], apoios: ['apoio'], alternativasResposta: ['oral'], justificativa: 'j' } };
  assert.equal(Ped.validateDUA(ok).filter((x) => x.nivel === 'bloqueante').length, 0);
  const ruim = { dua: { engajamento: '', representacao: '', acaoExpressao: '', barreirasPrevistas: [], apoios: [], justificativa: '' } };
  assert.ok(Ped.validateDUA(ruim).some((x) => x.nivel === 'bloqueante'));
  assert.ok(Ped.validateDUA({}).some((x) => x.regra === 'DUA01'));
});

test('Clinica do Erro exige os 4 componentes', () => {
  const ok = { clinicaErro: { erroObservado: 'e', hipoteseExplicativa: 'h', intervencaoMediadora: 'i', retomada: 'r' } };
  assert.equal(Ped.validateClinicaErro(ok).length, 0);
  const ruim = { clinicaErro: { erroObservado: 'e' } };
  assert.ok(Ped.validateClinicaErro(ruim).filter((x) => x.nivel === 'bloqueante').length >= 3);
});

test('niveis: conjunto incompleto gera aviso', () => {
  const a = Ped.validateNiveis([
    { id: 'a1', nivel: 1, criterioNivel: 'c', enunciado: 'identifique a fracao' },
    { id: 'a2', nivel: 1, criterioNivel: 'c', enunciado: 'calcule a soma' },
    { id: 'a3', nivel: 1, criterioNivel: 'c', enunciado: 'represente na reta' },
  ]);
  assert.ok(a.some((x) => x.regra === 'NV04'));
});

test('atividade pratica exige sistematizacao', () => {
  const a = Ped.validateAtividadePratica({ atividadePratica: { objetivoMatematico: 'o', materiais: 'papel', procedimento: 'p', mediacaoDocente: 'm', registroObservacoes: 'r' } });
  assert.ok(a.some((x) => x.nivel === 'bloqueante'));
});
