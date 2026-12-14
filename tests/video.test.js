'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core.js');
const V = require('../js/video.js');

const root = path.join(__dirname, '..');
const ex = () => JSON.parse(fs.readFileSync(path.join(root, 'schema', 'exemplos', 'exemplo-video.json'), 'utf8'));
const MD = '# Frações no dia a dia\n## Pergunta inicial\nUma pizza tem 8 fatias e você comeu 3. Muita gente acha que quatro é maior, então a fatia deve ser maior.\n## Conceito de fração\nO número de baixo diz em quantas partes iguais o todo foi dividido. Quanto maior o denominador, menor fica cada pedaço.\n## Exemplo\nImagine duas pizzas do mesmo tamanho. Na primeira, divide igualmente entre três amigos. Na segunda, chegam quatro pessoas para dividir a mesma pizza.\n';
const mat = () => C.fromMarkdown(MD).material;
function exComBlocos(m) {
  const v = ex();
  const bPerg = m.blocks.find((b) => /Pergunta/.test(b.title)).id;
  const bConc = m.blocks.find((b) => /Conceito/.test(b.title)).id;
  const bEx = m.blocks.find((b) => /Exemplo/.test(b.title)).id;
  const mapa = { ID_DO_BLOCO_PERGUNTA: bPerg, ID_DO_BLOCO_CONCEITO: bConc, ID_DO_BLOCO_EXEMPLO: bEx };
  v.afirmacoes = v.afirmacoes.map((a) => Object.assign({}, a, { bloco: mapa[a.bloco] || bConc }));
  return v;
}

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
  assert.match(p, /mathlab\.video\/2/);
  assert.match(p, /RÓTULOS CALCULADOS/);
  assert.match(p, /PLANO DE CENAS/);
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

test('modo rigoroso (padrão) barra trecho inventado, ausência de afirmações e cobertura abaixo de 70%', () => {
  const m = mat();
  const bConc = m.blocks.find((b) => /Conceito/.test(b.title)).id;

  // 1. Sem afirmacoes -> erro
  const semAf = exComBlocos(m);
  semAf.afirmacoes = [];
  const rSem = V.validateVideo(semAf, m);
  assert.equal(rSem.ok, false);
  assert.match(rSem.erros.join('\n'), /Falta o rastreio em "afirmacoes"/);

  // 2. Trecho inventado -> erro no modo rigoroso
  const inv = exComBlocos(m);
  inv.afirmacoes[0].trecho = 'frase que o material nunca disse';
  const rInv = V.validateVideo(inv, m);
  assert.equal(rInv.ok, false);
  assert.match(rInv.erros.join('\n'), /não foi achado literalmente/);

  // 3. Trecho vazio -> erro no modo rigoroso
  const semTrecho = exComBlocos(m);
  semTrecho.afirmacoes[0].trecho = '';
  const rSemT = V.validateVideo(semTrecho, m);
  assert.equal(rSemT.ok, false);
  assert.match(rSemT.erros.join('\n'), /falta o "trecho"/);

  // 4. Cobertura < 70% e frase factual sem rastreio -> erro
  const pouca = exComBlocos(m);
  pouca.afirmacoes = [{ frase: 8, bloco: bConc, trecho: 'O número de baixo diz em quantas partes iguais o todo foi dividido' }];
  const rPouca = V.validateVideo(pouca, m);
  assert.equal(rPouca.ok, false);
  assert.match(rPouca.erros.join('\n'), /Cobertura de rastreio baixa/);
  assert.match(rPouca.erros.join('\n'), /afirma um número, regra ou conceito sem rastreio/);

  // 5. Trechos reais + cobertura >= 70% (gancho e fechamento fora) -> passa!
  const ok = exComBlocos(m);
  const rOk = V.validateVideo(ok, m);
  assert.equal(rOk.ok, true, rOk.erros.join('; '));
  assert.ok(rOk.stats.cobertura >= 70);
});

test('modo livre (rigoroso: false) transforma falhas de rastreio em avisos e registra alerta no brief.md', () => {
  const m = mat();
  const bloco = m.blocks.find((b) => /Conceito/.test(b.title));
  const v = ex();
  v.afirmacoes = [
    { frase: 8, bloco: bloco.id, trecho: 'diz em quantas partes iguais o todo foi dividido' },
    { frase: 9, bloco: bloco.id, trecho: 'frase que o material nunca disse' },
  ];
  const r = V.validateVideo(v, m, { rigoroso: false });
  assert.equal(r.ok, true, r.erros.join('; '));
  assert.equal(r.avisos.filter((a) => /não foi achado literalmente/.test(a)).length, 1);
  const pk = V.videoPacote(v, m, { rigoroso: false });
  assert.equal(pk.ok, true, (pk.erros || []).join('; '));
  const brief = pk.files.find((f) => f.name.endsWith('brief.md')).data;
  assert.match(brief, /Este roteiro foi gerado sem rastreio completo\. Revise os fatos\./);
  const leiaMe = pk.files.find((f) => f.name.endsWith('LEIA-ME.txt')).data;
  assert.match(leiaMe, /Este roteiro foi gerado sem rastreio completo/);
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
  const base = exComBlocos(m);
  const pk = V.videoPacote(base, m, { avatar: true });
  assert.equal(pk.ok, true, (pk.erros || []).join('; '));
  assert.equal(pk.slug, 'fracoes-no-dia-a-dia');
  const nomes = pk.files.map((f) => f.name);
  assert.deepEqual(nomes, [
    'projetos/fracoes-no-dia-a-dia/script.json',
    'projetos/fracoes-no-dia-a-dia/captions.json',
    'projetos/fracoes-no-dia-a-dia/rotulos.json',
    'projetos/fracoes-no-dia-a-dia/cta.json',
    'projetos/fracoes-no-dia-a-dia/cenas.json',
    'projetos/fracoes-no-dia-a-dia/brief.md',
    'projetos/fracoes-no-dia-a-dia/mathlab-video.json',
    'projetos/fracoes-no-dia-a-dia/LEIA-ME.txt',
  ]);
  const leiaMe = pk.files.find((f) => f.name.endsWith('LEIA-ME.txt')).data;
  assert.match(leiaMe, /https:\/\/github\.com\/Prof-Ale\/studio-animacao-2d/);
  assert.match(leiaMe, /COMO USAR EM 3 PASSOS:/);
  assert.match(leiaMe, /NAO e gerado pelo MathLab/);
  const script = JSON.parse(pk.files[0].data);
  assert.ok(Array.isArray(script) && script.every((s) => typeof s === 'string') && script.length === ex().frases.length, 'formato que o estúdio lê');
  assert.deepEqual(JSON.parse(pk.files[1].data), ex().legendas);
  const contrato = JSON.parse(pk.files.find((f) => f.name.endsWith('mathlab-video.json')).data);
  assert.equal(contrato.poses.length, script.length);
  assert.ok(contrato.poses.every((p) => V.POSES.includes(p.pose)));
  assert.equal(contrato.origem.hash, C.hashConteudo(m));
  assert.match(pk.files.find((f) => f.name.endsWith('brief.md')).data, /make_pt\.sh projetos\/fracoes-no-dia-a-dia edge:antonio 1\.05/);
  assert.ok(!/[—–]/.test(pk.files.map((f) => f.data).join('')));
  assert.equal(V.videoPacote(base, m, { avatar: false }).files.find((f) => f.name.endsWith('mathlab-video.json')).data.includes('"pose"'), false, 'sem avatar não vai pose');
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
  for (const k of ['videoCardHtml', 'vidpedido', 'vidconferir', 'vidbaixar', 'vidlivre']) assert.ok(app.includes(k), k);
  assert.match(app, /Gerar pacote de roteiro para o estúdio de vídeo/);
  assert.match(app, /Link de videoaula já publicada/);
  assert.match(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), /O MathLab gera o roteiro e o pacote\. O vídeo é renderizado no Estúdio Animação 2D\./);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.indexOf('js/livro.js') < html.indexOf('js/video.js') && html.indexOf('js/video.js') < html.indexOf('js/app.js'));
  assert.ok(JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')).modulos.includes('js/video.js'), 'manifest lista js/video.js (build deriva do manifest)');
});

test('mathlab.video/2: calcularRotulo calcula fração, ângulo, razão, número e barra valores inválidos', () => {
  assert.deepEqual(V.calcularRotulo('fracao', { numerador: 1, denominador: 3 }), { ok: true, texto: '1/3' });
  assert.deepEqual(V.calcularRotulo('fracao', { total: 4, usado: 3 }), { ok: true, texto: 'sobra 1/4' });
  assert.deepEqual(V.calcularRotulo('angulo', { total: 90, usado: 60 }), { ok: true, texto: 'sobra 30°' });
  assert.deepEqual(V.calcularRotulo('angulo', { valor: 45 }), { ok: true, texto: '45°' });
  assert.deepEqual(V.calcularRotulo('razao', { a: 2, b: 3 }), { ok: true, texto: '2:3' });
  assert.deepEqual(V.calcularRotulo('numero', { valor: 12.5, unidade: '%' }), { ok: true, texto: '12,5%' });
  assert.deepEqual(V.calcularRotulo('texto', { texto: 'Atenção!' }), { ok: true, texto: 'Atenção!' });
  // inválidos
  assert.equal(V.calcularRotulo('fracao', { numerador: 1, denominador: 0 }).ok, false);
  assert.equal(V.calcularRotulo('angulo', { total: 90, usado: 120 }).ok, false);
  assert.equal(V.calcularRotulo('razao', { a: -1, b: 2 }).ok, false);
  assert.equal(V.calcularRotulo('inventado', { valor: 1 }).ok, false);
});

test('mathlab.video/2: exemplo v2 passa, rótulo errado gera erro com a conta, CTA incompleto gera erro e frase longa sem evento gera aviso', () => {
  const sch2 = JSON.parse(fs.readFileSync(path.join(root, 'schema', 'video.v2.schema.json'), 'utf8'));
  assert.equal(sch2.properties.schema.const, V.SCHEMA_V2);
  const ex2 = () => JSON.parse(fs.readFileSync(path.join(root, 'schema', 'exemplos', 'exemplo-video-v2.json'), 'utf8'));
  const rOk = V.validateVideo(ex2());
  assert.equal(rOk.ok, true, rOk.erros.join('; '));
  assert.equal(rOk.avisos.filter((a) => /sem "evento"/.test(a)).length, 0);

  // Rótulo errado ("sobra 1/3" quando a conta dá "sobra 30°") -> erro com a conta
  const vRotErr = ex2();
  vRotErr.rotulos[2].texto = 'sobra 1/3';
  const rRot = V.validateVideo(vRotErr);
  assert.equal(rRot.ok, false);
  assert.match(rRot.erros.join('\n'), /O rótulo diz "sobra 1\/3", mas a conta dá "sobra 30°"/);

  // CTA incompleto (só falado, sem escrito) e CTA longo (> 8 palavras) -> erro
  const vCta = ex2();
  vCta.cta = { falado: 'Salve para estudar depois' };
  const rCta = V.validateVideo(vCta);
  assert.equal(rCta.ok, false);
  assert.match(rCta.erros.join('\n'), /CTA incompleto/);

  const vCtaLongo = ex2();
  vCtaLongo.cta = { falado: 'uma duas tres quatro cinco seis sete oito nove', escrito: 'ok' };
  assert.equal(V.validateVideo(vCtaLongo).ok, false);

  // Frase longa (> 2 s) sem evento em cenas -> aviso (não erro)
  const vCena = ex2();
  vCena.cenas = vCena.cenas.map((c, idx) => (idx === 0 ? { frase: c.frase, visual: c.visual } : c));
  const rCena = V.validateVideo(vCena);
  assert.equal(rCena.ok, true, rCena.erros.join('; '));
  assert.ok(rCena.avisos.some((a) => /Frase 1 dura cerca de/.test(a) && /sem "evento"/.test(a)));

  // Pacote v2 grava rotulos.json com texto já calculado, cta.json e cenas.json
  const pk = V.videoPacote(ex2(), null, { avatar: true });
  assert.equal(pk.ok, true, (pk.erros || []).join('; '));
  const rotJson = JSON.parse(pk.files.find((f) => f.name.endsWith('rotulos.json')).data);
  assert.equal(rotJson[0].texto, '1/3');
  assert.equal(rotJson[1].texto, '1/4');
  assert.equal(rotJson[2].texto, 'sobra 30°');
  const ctaJson = JSON.parse(pk.files.find((f) => f.name.endsWith('cta.json')).data);
  assert.equal(ctaJson.escrito, 'Salve este resumo (1/3 > 1/4)');
  const cenasJson = JSON.parse(pk.files.find((f) => f.name.endsWith('cenas.json')).data);
  assert.equal(cenasJson.length, ex2().frases.length);
});
