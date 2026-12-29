'use strict';
// Testes da Fase I1 do Fiscal embarcado: trava de hash da cópia
// vendorizada, golden set fictício, painel somente leitura e recusa
// quando a cópia diverge ou o retrato reprova.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const Fiscal = require('../js/fiscal.js');
const Painel = require('../js/fiscal-painel.js');

// Trava de hash: o hash da fonte canônica mora aqui e no painel. Editar
// js/fiscal.js à mão, ou atualizar a cópia sem atualizar esta trava,
// reprova o teste em vez de embarcar duas verdades.
const HASH_FONTE_ESPERADO = '241c96fb4da017f75ff3fde82949e577bd9c50d18e5539ab3590bb22ad8e41d1';

test('trava de hash: cópia vendorizada confere com a fonte canônica', () => {
  assert.equal(Fiscal.FISCAL_SOURCE_HASH, HASH_FONTE_ESPERADO);
  assert.equal(Painel.HASH_ESPERADO, HASH_FONTE_ESPERADO);
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'js', 'fiscal.js'), 'utf8');
  assert.ok(codigo.includes(HASH_FONTE_ESPERADO), 'hash gravado na cópia');
});

test('sha256 puro do navegador confere com o do Node', () => {
  for (const texto of ['', 'Fiscal', 'ação çãõ 123', 'x'.repeat(500)]) {
    assert.equal(
      Fiscal.sha256Hex(texto),
      crypto.createHash('sha256').update(texto).digest('hex')
    );
  }
});

test('golden set fictício: grader acerta todos os vereditos', () => {
  const caminho = path.join(__dirname, 'fixtures', 'fiscal-golden-set.json');
  const golden = JSON.parse(fs.readFileSync(caminho, 'utf8'));
  const resultados = Fiscal.gradeGoldenSet(golden);
  assert.equal(resultados.length, 12);
  for (const r of resultados) assert.ok(r.ok, r.id + ': ' + r.failures.join('; '));
});

test('painel recusa recomendar se a cópia divergir do hash', () => {
  const divergente = { ...Fiscal, FISCAL_SOURCE_HASH: '0'.repeat(64) };
  const r = Painel.revisar({}, { fiscal: divergente });
  assert.equal(r.ok, false);
  assert.equal(r.recusado, true);
  assert.equal(r.fichas.length, 0);
  assert.match(Painel.html(r), /Sem recomendação/);
});

test('painel somente leitura: html sem botão e sem escrita', () => {
  const r = {
    ok: true, recusado: false, motivos: [], divergencias: [],
    fichas: [{
      tarefa: 't1', objetivo: 'OBJ-1', referencia: 'Obra <b>X</b> / Seção',
      classificacao: 'inconclusiva', buscaOutrosVolumes: 'mantida',
      evidenciasCitadas: ['ev-1 (declaracao)'], ressalvas: ['Declaração não é validação.'],
      trajetoria: ['triagem', 'parada_homologacao'],
      grader: { veredito: 'aprovado', nota: 100, falhas: [] },
      aguardandoHomologacao: true
    }]
  };
  const h = Painel.html(r);
  assert.ok(!/<button/i.test(h), 'nenhum botão novo de escrita');
  assert.ok(!/<b>X<\/b>/.test(h), 'título escapado, sem injeção');
  assert.match(h, /aguardando homologação/);
});

test('fiação I1: index e manifest carregam o Fiscal depois do planejamento e antes do app', () => {
  const raiz = path.join(__dirname, '..');
  const index = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(raiz, 'manifest.json'), 'utf8'));
  const ordem = ['js/planejamento.js', 'js/fiscal.js', 'js/fiscal-painel.js', 'js/app.js'];
  const posIndex = ordem.map((s) => index.indexOf('<script src="' + s + '"></script>'));
  assert.ok(posIndex.every((p) => p >= 0), 'scripts do Fiscal no index.html');
  assert.deepEqual([...posIndex].sort((a, b) => a - b), posIndex, 'ordem no index.html');
  const posManifest = ordem.map((s) => manifest.modulos.indexOf(s));
  assert.ok(posManifest.every((p) => p >= 0), 'módulos do Fiscal no manifest.json');
  assert.deepEqual([...posManifest].sort((a, b) => a - b), posManifest, 'ordem no manifest.json');
});

test('fiação I1: vBimestre chama o painel somente leitura, sem gravar decisão', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(app.includes('window.MathLabFiscalPainel.revisar(x)'), 'painel recebe o contexto de bimContexto');
  assert.ok(app.includes('window.MathLabFiscalPainel.html('), 'painel entra no html da tela');
  const painel = fs.readFileSync(path.join(__dirname, '..', 'js', 'fiscal-painel.js'), 'utf8');
  assert.ok(!/<button/.test(painel), 'painel sem botão');
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(painel), 'painel sem escrita nem rede');
});
