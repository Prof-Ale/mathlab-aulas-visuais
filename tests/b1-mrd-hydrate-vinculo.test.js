'use strict';

/* Regressão P2 da PR 102: hydrate() retornava antes de recuperar o vínculo com o arquivo
   quando o catálogo já estava no IndexedDB. Aqui o cenário é o de reabrir o MathLab:
   catálogo salvo + vínculo salvo, serviço novo, e o vínculo precisa voltar. */

const test = require('node:test');
const assert = require('node:assert/strict');
const MRD = require('../js/mrd.js');

const EXPORT = {
  schema: 'mathlab.biblioteca-export/1',
  geradoEm: '2026-12-14T12:00:00.000Z',
  versaoCatalogo: '0.4.3',
  obras: [{
    id: 'MRD-MAT-2099-0001', titulo: 'Obra de teste', editora: 'X', anoEscolar: '6o ano',
    tipoMaterial: 'Livro didatico', referencia: 'X, 2099', limites: ['Metadados'],
    secoes: [{ titulo: 'Unidade 1', paginaInicio: 1, paginaFim: 10, bimestre: 1, habilidadesBncc: ['EF06MA01'] }]
  }]
};

function memBackend(initial) {
  let v = initial || null;
  return { get: async () => v, set: async (x) => { v = x; return true; }, clear: async () => { v = null; return true; } };
}

function fakeHandle(perm, lastModified) {
  return {
    name: 'mathlab-biblioteca-export.json',
    queryPermission: async () => perm,
    getFile: async () => ({ name: 'mathlab-biblioteca-export.json', lastModified, text: async () => JSON.stringify(EXPORT) })
  };
}

async function reabrir(permissao, modificadoAgora) {
  const idb = memBackend();
  const handles = memBackend();
  const primeira = MRD.createMrdService({ indexedDbBackend: idb, handleBackend: handles, storage: null });
  const imp = await primeira.importExport(EXPORT);
  assert.ok(imp.ok, 'importação inicial deve funcionar');
  await handles.set({ handle: fakeHandle(permissao, modificadoAgora), fileName: 'mathlab-biblioteca-export.json', lastModified: 1000, linkedAt: '2026-12-14T12:00:00.000Z' });
  /* serviço novo = MathLab reaberto, com o catálogo já no IndexedDB */
  const segunda = MRD.createMrdService({ indexedDbBackend: idb, handleBackend: handles, storage: null });
  await segunda.hydrate();
  return segunda;
}

test('hydrate com catálogo no IndexedDB recupera o vínculo com o arquivo', async () => {
  const svc = await reabrir('granted', 1000);
  const ui = svc.getUiState();
  assert.equal(svc.getStatus().worksCount, 1, 'catálogo continua disponível pelo cache');
  assert.ok(ui.linkedFile, 'vínculo deve voltar após reabrir');
  assert.equal(ui.linkedFile.hasHandle, true);
  assert.equal(ui.linkedFile.fileName, 'mathlab-biblioteca-export.json');
});

test('hydrate detecta atualização do arquivo conectado quando o catálogo vem do IndexedDB', async () => {
  const svc = await reabrir('granted', 2000);
  assert.equal(svc.getUiState().state, 'atualizacao_disponivel');
});

test('hydrate com permissão revogada mantém o vínculo e o catálogo offline', async () => {
  const svc = await reabrir('denied', 1000);
  const ui = svc.getUiState();
  assert.equal(svc.getStatus().worksCount, 1);
  assert.equal(ui.linkedFile && ui.linkedFile.permissionState, 'denied');
});
