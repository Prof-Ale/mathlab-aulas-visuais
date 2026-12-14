'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const MRD = require('../js/mrd.js');

function makeExport(overrides) {
  return Object.assign({
    schema: 'mathlab.biblioteca-export/1',
    geradoEm: '2026-12-14T12:00:00.000Z',
    versaoCatalogo: '0.4.3',
    obras: [
      {
        id: 'MRD-MAT-2022-0001',
        titulo: 'Superacao Matematica 6o ano',
        editora: 'Moderna',
        anoEscolar: '6o ano',
        tipoMaterial: 'Livro didatico',
        referencia: 'Moderna, 2022',
        limites: ['Somente metadados'],
        secoes: [
          { titulo: 'Unidade 1 - Sistema de Numeracao', paginaInicio: 10, paginaFim: 30, bimestre: 1, habilidadesBncc: ['EF06MA01'] },
          { titulo: 'Unidade 4 - Fracoes', paginaInicio: 90, paginaFim: 120, bimestre: 2, habilidadesBncc: ['EF06MA07'] }
        ]
      }
    ]
  }, overrides || {});
}

function makeMemoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k)
  };
}

function makeMemoryIdb(failOnSet) {
  let stored = null;
  return {
    mode: 'indexeddb',
    async get() { return stored ? JSON.parse(JSON.stringify(stored)) : null; },
    async set(val) {
      if (failOnSet && failOnSet()) throw new Error('QuotaExceededError: armazenamento cheio');
      stored = JSON.parse(JSON.stringify(val));
      return true;
    },
    async clear() { stored = null; return true; }
  };
}

function makeHandleBackend() {
  let saved = null;
  return {
    async get() { return saved; },
    async set(val) { saved = val; return true; },
    async clear() { saved = null; return true; }
  };
}

test('B1 unitario: 9 estados, File System Access API, permissao revogada, tipos invalidos, desatualizada, falha IDB e rollback', async () => {
  const storage = makeMemoryStorage();
  let shouldFailIdb = false;
  const idb = makeMemoryIdb(() => shouldFailIdb);
  const handleStore = makeHandleBackend();

  let currentFileText = JSON.stringify(makeExport());
  let currentLastModified = 1000;
  let currentPerm = 'granted';
  let requestPermResult = 'granted';

  const fakeHandle = {
    name: 'mathlab-biblioteca-export.json',
    async queryPermission() { return currentPerm; },
    async requestPermission() { currentPerm = requestPermResult; return requestPermResult; },
    async getFile() {
      return {
        name: 'mathlab-biblioteca-export.json',
        size: currentFileText.length,
        lastModified: currentLastModified,
        async text() { return currentFileText; }
      };
    }
  };

  let fakeNow = Date.parse('2026-12-14T15:00:00.000Z');

  const svc = MRD.createMrdService({
    storage,
    indexedDbBackend: idb,
    handleBackend: handleStore,
    pickerFn: async () => [fakeHandle],
    staleDays: 14,
    nowFn: () => fakeNow
  });

  // 1. Estado inicial: nao_configurada
  assert.equal(svc.supportsFileSystemAccess(), true);
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.nao_configurada);

  // 2. Primeira conexao via picker -> importacao_concluida -> disponivel
  const rConn = await svc.connectWithPicker();
  assert.equal(rConn.ok, true);
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.importacao_concluida);
  svc.acknowledgeImported();
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.disponivel);
  assert.equal(rConn.status.worksCount, 1);
  assert.equal(rConn.status.sectionsCount, 2);

  // Seleciona referencia para testar rollback depois
  await svc.selectReference('MRD-MAT-2022-0001', 'Unidade 4 - Fracoes');
  assert.equal(svc.getSelections().length, 1);

  // 3. Reabertura com permissao valida e atualizacao disponivel
  currentLastModified = 2000;
  currentFileText = JSON.stringify(makeExport({
    versaoCatalogo: '0.4.4',
    obras: [
      makeExport().obras[0],
      {
        id: 'MRD-MAT-2022-0002',
        titulo: 'Obra Nova 7o ano',
        limites: ['Metadados'],
        secoes: [{ titulo: 'Unidade 1', paginaInicio: 5, paginaFim: 20, bimestre: 1, habilidadesBncc: ['EF07MA01'] }]
      }
    ]
  }));
  const rCheck = await svc.reopenFromSavedHandle({ checkOnly: true });
  assert.equal(rCheck.ok, true);
  assert.equal(rCheck.updateAvailable, true);
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.atualizacao_disponivel);

  const rUpdate = await svc.reopenFromSavedHandle({ requestPermission: true });
  assert.equal(rUpdate.ok, true);
  assert.equal(rUpdate.status.worksCount, 2);
  assert.equal(rUpdate.status.sectionsCount, 3);
  assert.equal(rUpdate.status.version, '0.4.4');

  // 4. Reabertura com permissao revogada (mantem catalogo offline)
  currentPerm = 'prompt';
  requestPermResult = 'denied';
  const rRevoked = await svc.reopenFromSavedHandle({ requestPermission: true });
  assert.equal(rRevoked.ok, false);
  assert.equal(rRevoked.errorCode, 'permissao_revogada');
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.falha_conexao);
  assert.equal(svc.getStatus().disponivel, true);
  assert.equal(svc.getStatus().worksCount, 2);

  // 5. Arquivo Motion Lab enviado por engano + rollback preservado
  const rMotion = await svc.importFromText(JSON.stringify({ schema: 'mathlab.motion/1', contractVersion: '0.1.0', timeline: [] }));
  assert.equal(rMotion.ok, false);
  assert.equal(rMotion.detectedType, 'motion_lab');
  assert.match(rMotion.error, /Motion Lab/);
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.arquivo_invalido);
  assert.equal(svc.getStatus().worksCount, 2);
  assert.equal(svc.getSelections().length, 1);

  // 6. Arquivo Material enviado por engano + rollback preservado
  const rMat = await svc.importFromText(JSON.stringify({ schema: 'mathlab.material/2', title: 'Aula', blocks: [] }));
  assert.equal(rMat.ok, false);
  assert.equal(rMat.detectedType, 'material');
  assert.match(rMat.error, /material/i);
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.arquivo_invalido);

  // 7. Versao incompativel da MRD
  const rVer = await svc.importFromText(JSON.stringify({ schema: 'mathlab.biblioteca-export/99', obras: [] }));
  assert.equal(rVer.ok, false);
  assert.equal(rVer.errorCode, 'versao_incompativel');
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.versao_incompativel);

  // 8. Arquivo corrompido + rollback preservado
  const rCorrupt = await svc.importFromText('{invalido');
  assert.equal(rCorrupt.ok, false);
  assert.equal(rCorrupt.detectedType, 'corrupted_json');
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.arquivo_invalido);
  assert.equal(svc.getStatus().worksCount, 2);

  // 9. Falha de IndexedDB -> falha_conexao + rollback preservado
  shouldFailIdb = true;
  const rIdbFail = await svc.importFromText(JSON.stringify(makeExport({ versaoCatalogo: '0.4.5' })));
  assert.equal(rIdbFail.ok, false);
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.falha_conexao);
  assert.equal(svc.getStatus().version, '0.4.4');
  shouldFailIdb = false;

  // 10. Biblioteca desatualizada (idade > 14 dias)
  await svc.importFromText(JSON.stringify(makeExport({ geradoEm: '2026-11-01T12:00:00.000Z' })));
  svc.acknowledgeImported();
  assert.equal(svc.getUiState().state, MRD.MRD_UI_STATES.desatualizada);

  // 11. Sem File System Access API (fallback)
  const svcNoPicker = MRD.createMrdService({ storage: makeMemoryStorage(), indexedDbBackend: makeMemoryIdb() });
  assert.equal(svcNoPicker.supportsFileSystemAccess(), false);
});
