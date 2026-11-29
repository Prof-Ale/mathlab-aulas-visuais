'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');
const V = require('../js/video.js');

const root = path.join(__dirname, '..');
const ex = () => JSON.parse(fs.readFileSync(path.join(root, 'schema', 'exemplos', 'exemplo-video.json'), 'utf8'));
const MD = '# Frações no dia a dia\n## Pergunta inicial\nUma pizza tem 8 fatias e você comeu 3.\n## Conceito de fração\nO número de baixo diz em quantas partes iguais o todo foi dividido.\n## Exemplo\nDe 8 fatias, comi 3.\n';
const mat = () => C.fromMarkdown(MD).material;

test('exemplo do contrato passa na conferência (sem material)', () => {
  const r = V.validateVideo(ex());
  assert.equal(r.ok, true, r.erros.join('; '));
  assert.ok(r.stats.palavras >= 90 && r.stats.palavras <= 140, 'palavras ' + r.stats.palavras);
  assert.ok(r.stats.duracaoSeg >= 30 && r.stats.duracaoSeg <= 50);
});

test('schema JSON e exemplo existem e o exemplo respeita o schema declarado', () => {
  const sch = JSON.parse(fs.readFileSync(path.join(root, 'schema', 'video.v1.schema.json'), 'utf8'));
  assert.equal(sch.properties.schema.const, V.SCHEMA);
  assert.deepEqual(sch.properties.poses.items.properties.pose.enum, V.POSES);
  const e = ex(); const re = new RegExp(sch.properties.frases.items.pattern);
  assert.ok(e.frases.every((f) => re.test(f)), 'frases do exemplo seguem o padrão do schema');
});

test('pedido para a IA traz ids reais, regras de narração e o formato', () => {
  const m = mat();
  const p = V.buildVideoRequest(m, { palavras: 115, avatar: 'sim' });
  for (const b of m.blocks) assert.ok(p.includes('id "' + b.id + '"'), b.title);
  assert.match(p, /Cerca de 115 palavras/);
  assert.match(p, /Nada de dígitos/);
  assert.match(p, /mathlab\.video\/1/);
  assert.match(p, /explicar, dialogar, investigar, concluir, surpresa, reflexao/);
  assert.match(V.buildVideoRequest(m, { avatar: 'nao' }), /não use personagem/);
  assert.ok(!/[—–]/.test(p), 'o próprio pedido não usa travessão longo');
});

test('conferência barra dígitos, símbolos, travessão longo, pose e bloco inexistentes', () => {
  const m = mat();
  const v = ex();
  v.frases[1] = 'Um terço é 1/3 da pizza — ou não?';
  v.poses = [{ frase: 0, pose: 'voar' }, { frase: 99, pose: 'explicar' }];
  v.afirmacoes = [{ frase: 2, bloco: 'b_nao_existe', trecho: 'x' }];
  const r = V.validateVideo(v, m);
  assert.equal(r.ok, false);
  const t = r.erros.join('\n');
  assert.match(t, /Frase 2: tem travessão longo/);
  assert.match(t, /Frase 2: tem dígito ou símbolo/);
  assert.match(t, /Pose 1: "voar" não existe/);
  assert.match(t, /Pose 2: a frase indicada não existe/);
  assert.match(t, /bloco "b_nao_existe" não existe/);
});

test('conferência avisa trecho inventado e aceita trecho que existe no bloco', () => {
  const m = mat();
  const bloco = m.blocks.find((b) => /Conceito/.test(b.title));
  const v = ex();
  v.afirmacoes = [{ frase: 8, bloco: bloco.id, trecho: 'diz em quantas partes iguais o todo foi dividido' }, { frase: 9, bloco: bloco.id, trecho: 'frase que o material nunca disse' }];
  const r = V.validateVideo(v, m);
  assert.equal(r.ok, true, r.erros.join('; '));
  assert.equal(r.avisos.filter((a) => /não foi achado literalmente/.test(a)).length, 1);
});

test('tamanho: muito longo é erro, fora do ideal é aviso', () => {
  const longo = ex(); longo.frases = Array.from({ length: 16 }, () => 'Esta frase tem exatamente dez palavras para encher o roteiro bastante.');
  const r1 = V.validateVideo(longo);
  assert.equal(r1.ok, false); assert.match(r1.erros.join(' '), /limite é 170/);
  const medio = ex(); medio.frases = medio.frases.slice(0, 7);
  const r2 = V.validateVideo(medio);
  assert.ok(r2.avisos.some((a) => /ideal fica entre/.test(a)));
  assert.equal(V.validateVideo({ schema: 'outro', frases: ['a'] }).ok, false);
});

test('parseVideo lê JSON dentro de cerca de código e recusa texto sem JSON', () => {
  assert.equal(V.parseVideo('```json\n' + JSON.stringify(ex()) + '\n```').ok, true);
  assert.equal(V.parseVideo('desculpe, não consegui').ok, false);
  assert.equal(V.parseVideo('[1,2]').ok, false);
});

test('pacote do estúdio: script.json, captions.json, brief.md e contrato, com poses completas', () => {
  const m = mat();
  const base = ex(); base.afirmacoes[0].bloco = m.blocks.find((b) => /Conceito/.test(b.title)).id;
  const pk = V.videoPacote(base, m, { avatar: true });
  assert.equal(pk.ok, true, (pk.erros || []).join('; '));
  assert.equal(pk.slug, 'fracoes-no-dia-a-dia');
  const nomes = pk.files.map((f) => f.name);
  assert.deepEqual(nomes, ['projetos/fracoes-no-dia-a-dia/script.json', 'projetos/fracoes-no-dia-a-dia/captions.json', 'projetos/fracoes-no-dia-a-dia/brief.md', 'projetos/fracoes-no-dia-a-dia/mathlab-video.json']);
  const script = JSON.parse(pk.files[0].data);
  assert.ok(Array.isArray(script) && script.every((s) => typeof s === 'string') && script.length === ex().frases.length, 'formato que o estúdio lê');
  assert.deepEqual(JSON.parse(pk.files[1].data), ex().legendas);
  const contrato = JSON.parse(pk.files[3].data);
  assert.equal(contrato.poses.length, script.length);
  assert.ok(contrato.poses.every((p) => V.POSES.includes(p.pose)));
  assert.equal(contrato.origem.hash, C.hashConteudo(m));
  assert.match(pk.files[2].data, /make_pt\.sh projetos\/fracoes-no-dia-a-dia edge:antonio 1\.05/);
  assert.ok(!/[—–]/.test(pk.files.map((f) => f.data).join('')));
  assert.equal(V.videoPacote(base, m, { avatar: false }).files[3].data.includes('"pose"'), false, 'sem avatar não vai pose');
});

test('pacote recusa roteiro com erro e avisa quando o material mudou', () => {
  const m = mat();
  const ruim = ex(); ruim.frases[0] = 'Quanto é 2+2?';
  assert.equal(V.videoPacote(ruim, m).ok, false);
  const v = ex(); v.origem.hash = 'antigo';
  assert.ok(V.validateVideo(v, m).avisos.some((a) => /material mudou/.test(a)));
});

test('app: aba Apresentação traz o cartão de vídeo e o módulo entra no index e no standalone', () => {
  const app = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  for (const k of ['videoCardHtml', 'vidpedido', 'vidconferir', 'vidbaixar']) assert.ok(app.includes(k), k);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.indexOf('js/livro.js') < html.indexOf('js/video.js') && html.indexOf('js/video.js') < html.indexOf('js/app.js'));
  assert.ok(fs.readFileSync(path.join(root, 'tools', 'build-standalone.js'), 'utf8').includes("'js/video.js'"));
});
