'use strict';

/* Escopo dos volumes do 6º ano, bimestre pelo volume oficial e "onde o livro traz o conteúdo".
   Dados 100% fictícios (nada da MRD real entra no repositório público). */

const test = require('node:test');
const assert = require('node:assert/strict');
const MRD = require('../js/mrd.js');
const P = require('../js/planejamento.js');

const sec = (titulo, ini, fim, hab, bim) => ({ titulo, paginaInicio: ini, paginaFim: fim, habilidadesBncc: hab, bimestre: bim == null ? null : bim, eixo: null, topicos: [], grupo: null });
const obra = (o) => Object.assign({ referencia: 'Fictícia', anoPublicacao: 2099, etapa: 'EF_AF', colecao: 'X', nivelAnalise: 'nivel_2_estrutural', limites: [] }, o);

const EXPORT = {
  schema: 'mathlab.biblioteca-export/1', geradoEm: '2099-01-01', versaoCatalogo: '2099-01-01', aviso: 'fictício',
  obras: [
    obra({ id: 'MRD-MAT-2099-0001', titulo: 'Matemática: 6º ano — Volume 1', subtitulo: 'Livro do Estudante — 1º Bimestre', editora: 'Secretaria da Educação', anoEscolar: '6º ano', tipoMaterial: 'livro_didatico_estudante',
      secoes: [sec('Sistema de numeração decimal', 10, 20, ['EF06MA01'])] }),
    obra({ id: 'MRD-MAT-2099-0003', titulo: 'Matemática: 6º ano — Volume 3', subtitulo: 'Livro do Estudante — 3º Bimestre', editora: 'Secretaria da Educação', anoEscolar: '6º ano', tipoMaterial: 'livro_didatico_estudante',
      secoes: [sec('Porcentagem e frações decimais', 30, 40, ['EF06MA13'])] }),
    obra({ id: 'MRD-MAT-2099-0101', titulo: 'Outro livro — 7º ano — Volume 1', subtitulo: 'Manual', editora: 'Editora Y', anoEscolar: '7º ano', tipoMaterial: 'manual_do_professor',
      secoes: [sec('Números inteiros', 1, 9, ['EF07MA03'])] }),
    obra({ id: 'MRD-MAT-2099-0102', titulo: 'Coleção — 6º ano', subtitulo: 'Manual do Professor', editora: 'Editora Z', anoEscolar: '6º ano', tipoMaterial: 'manual_do_professor',
      secoes: [sec('Sistemas de numeração e números naturais', 13, 30, ['EF06MA01'], '1º bimestre'), sec('Múltiplos e divisores', 31, 40, ['EF06MA05'], '2º bimestre')] })
  ]
};

function mem() { let v = null; return { get: async () => v, set: async (x) => { v = x; return true; }, clear: async () => { v = null; return true; } }; }
async function novo(exp) {
  const s = MRD.createMrdService({ indexedDbBackend: mem(), handleBackend: mem(), storage: null });
  const r = await s.importFromText(JSON.stringify(exp || EXPORT));
  assert.ok(r.ok, 'importação do export fictício');
  return s;
}

test('selectVolume usa só o volume oficial do 6º ano, sem 7º ano nem outras editoras', async () => {
  const s = await novo();
  const r = await s.selectVolume('Volume 1');
  assert.ok(r.ok);
  assert.equal(r.modo, 'oficial');
  assert.deepEqual(r.obras, ['MRD-MAT-2099-0001']);
});

test('listWorks com filtro de volume nunca traz obra de outro ano', async () => {
  const s = await novo();
  const ids = s.listWorks({ volume: 'Volume 1' }).map((o) => o.id);
  assert.ok(!ids.includes('MRD-MAT-2099-0101'), '7º ano fora');
  assert.ok(ids.includes('MRD-MAT-2099-0001'));
});

test('sem volume oficial, selectVolume cai para inferido e avisa', async () => {
  const exp = JSON.parse(JSON.stringify(EXPORT));
  exp.obras = exp.obras.filter((o) => o.id === 'MRD-MAT-2099-0102');
  exp.obras[0].secoes.push(sec('Frações e operações com números fracionários', 50, 60, ['EF06MA07']));
  const s = await novo(exp);
  const r = await s.selectVolume('Volume 2');
  assert.ok(r.ok);
  assert.equal(r.modo, 'inferido');
});

test('bimestre da referência: texto vira número, e o volume oficial da SEDUC define o bimestre', async () => {
  const s = await novo();
  await s.selectVolume('Volume 3');
  const ref = s.getSelectedReferences()[0];
  assert.equal(ref.bimestreDeclarado, 3);
  assert.equal(ref.bimestreOrigem, 'volume_declarado');
  const todas = s.getVolumeReferences();
  assert.ok(todas.length >= 2);
  const moderna = MRD.createMrdService; // garante API
  assert.ok(moderna);
  const s2 = await novo();
  await s2.selectReference('MRD-MAT-2099-0102', 'Múltiplos e divisores');
  const r2 = s2.getSelectedReferences()[0];
  assert.equal(r2.bimestreDeclarado, 2, '"2º bimestre" vira 2, nunca NaN');
  assert.equal(r2.bimestreOrigem, 'secao');
});

test('bimestre "2º bimestre" em texto não gera divergência falsa no 2º bimestre', async () => {
  const s = await novo();
  await s.selectReference('MRD-MAT-2099-0102', 'Múltiplos e divisores');
  const obj = [{ id: 'OBJ-X', descricao: 'Reconhecer múltiplos e divisores', bnccCodigos: ['EF06MA05'] }];
  const c = P.cruzarObjetivosComMrd(obj, s.getSelectedReferences(), { bimestre: 2, ano: 6 });
  assert.equal(c.divergenciasSequencia.length, 0);
});

test('localizarEmOutroVolume mostra onde o livro traz o conteúdo que o Guia põe em outro bimestre', async () => {
  const s = await novo();
  const obj = [{ id: 'OBJ-011', descricao: 'Resolver problemas de porcentagem', bnccCodigos: ['EF06MA13'] }];
  const out = P.localizarEmOutroVolume(obj, s.getVolumeReferences(), 4, []);
  assert.equal(out.length, 1);
  assert.equal(out[0].achados[0].volume, 'Volume 3');
  assert.equal(out[0].achados[0].bimestre, 3);
  /* código de objetivo solto não suprime: supressão é por referência exata validada */
  assert.equal(P.localizarEmOutroVolume(obj, s.getVolumeReferences(), 4, ['OBJ-011']).length, 1);
  const achado = out[0].achados[0];
  const idExata = { codigoObjetivo: 'OBJ-011', obra: achado.obra, volume: achado.volume, secao: achado.secao };
  assert.equal(P.localizarEmOutroVolume(obj, s.getVolumeReferences(), 4, [idExata]).length, 0);
  assert.equal(P.localizarEmOutroVolume(obj, s.getVolumeReferences(), 4, [Object.assign({}, idExata, { volume: 'Volume 1' })]).length, 1,
    'mesma obra/seção em outro volume não é suprimida');
});
