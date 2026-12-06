'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const C = require('../js/core.js');
const files = {
  skill: fs.readFileSync(path.join(root, 'skill', 'SKILL.md'), 'utf8'),
  gem: fs.readFileSync(path.join(root, 'gemini', 'GEM_INSTRUCOES.md'), 'utf8'),
  gpt: fs.readFileSync(path.join(root, 'chatgpt', 'CHATGPT_GPT_INSTRUCOES.md'), 'utf8'),
};
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const instrVer = manifest.instrucoes.versao;
const campos = ['epistemicType', 'contentProfile', 'registro', 'destinatario', 'objectives', 'prerequisites', 'blocks', 'references', 'limitations', 'poster', 'meta'];

test('instruções: os três arquivos trazem os mesmos campos do esquema mathlab.material/2', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.ok(txt.includes(C.SCHEMA), nome + ' sem ' + C.SCHEMA);
    for (const c of campos) assert.ok(txt.includes(c), nome + ' sem o campo ' + c);
  }
});

test('instruções: versão igual nos três arquivos e no manifest.json', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.ok(txt.includes('v' + instrVer), nome + ' não declara v' + instrVer);
  }
});

test('instruções: fundamentos PHC, DUA, Educação Especial e SVG seguro nos três', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.match(txt, /Psicologia Histórico-Cultural/, nome);
    assert.match(txt, /scaffolding/i, nome);
    assert.match(txt, /DUA/, nome);
    assert.match(txt, /estudantes da Educação Especial/, nome);
    assert.match(txt, /público-alvo da Educação Especial/, nome);
    assert.match(txt, /foreignObject/, nome);
  }
});

test('instruções: procedimento de reparo não obstrutivo, reconciliação sem ID e trava de integridade (v2.3.0)', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.ok(txt.includes('## Auditoria'), nome + ' sem Auditoria');
    assert.ok(txt.includes('## Reparo: procedimento obrigatório e não obstrutivo'), nome + ' sem Reparo');
    assert.ok(txt.includes('### Reconciliação quando o relatório não informa ID'), nome + ' sem reconciliação sem ID');
    assert.ok(txt.includes('### Trava de integridade antes de entregar'), nome + ' sem trava de integridade');
    assert.ok(txt.includes('### Entrega orientada à resolução'), nome + ' sem entrega orientada à resolução');
    assert.ok(txt.includes('## Separação de responsabilidades'), nome + ' sem separação de responsabilidades');
    assert.ok(txt.includes('## Base da APB'), nome + ' sem Base da APB');
  }
});

test('instruções: exemplo JSON de mathlab.repair/1 é válido e aceito pelo contrato', () => {
  for (const [nome, txt] of Object.entries(files)) {
    const m = txt.match(/(\{"schema":"mathlab\.repair\/1"[^\n]+\})/);
    assert.ok(m, nome + ' sem exemplo JSON de mathlab.repair/1');
    const parsed = JSON.parse(m[1]);
    assert.equal(parsed.schema, C.REPAIR_SCHEMA);
    assert.ok(Array.isArray(parsed.blocks) && parsed.blocks.length >= 1);
  }
});

test('plugin do ChatGPT: SKILL.md idêntico à skill, versão e pacote coerentes com manifest.json (v2.6.0)', () => {
  const plug = path.join(root, 'chatgpt', 'plugin');
  const sk = fs.readFileSync(path.join(plug, 'skills', 'mathlab-aulas-visuais', 'SKILL.md'), 'utf8');
  assert.equal(sk, files.skill, 'SKILL.md do plugin difere de skill/SKILL.md');
  const pm = JSON.parse(fs.readFileSync(path.join(plug, 'manifest.json'), 'utf8'));
  const pj = JSON.parse(fs.readFileSync(path.join(plug, '.codex-plugin', 'plugin.json'), 'utf8'));
  assert.equal(pm.version, instrVer); assert.equal(pj.version, instrVer);
  assert.equal(pm.name, 'mathlab-aulas-visuais'); assert.equal(pj.name, pm.name);
  assert.ok(pm.skills.every((s) => fs.existsSync(path.join(plug, s.path))), 'caminho de skill do manifesto do plugin existe');
});

test('instruções 2.6.0: identidade visual oficial, capa com título e pôster com conferência', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.ok(txt.includes('## Identidade visual oficial MathLab e personagem Professor Alê'), nome);
    assert.ok(txt.includes('## Capas editoriais de apostilas'), nome);
    assert.ok(txt.includes('### Conferência de correspondência com a apostila'), nome);
    assert.ok(txt.includes('### Diagnóstico sem busca literal'), nome);
  }
});

test('instruções 2.6.0: currículo 2027, decisões DUA e fixação no MathLab em todas as cópias', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.ok(txt.includes('## Currículo 2027, DUA 3.0 e fixação no MathLab (v2.6.0)'), nome);
    assert.ok(txt.includes('versaoCurricular') && txt.includes('objetivoIds') && txt.includes('dua') && txt.includes('decisoes'), nome);
    assert.ok(txt.includes('Nunca preencha `revisaoProfessor`') && txt.includes('Nunca invente id de módulo'), nome);
  }
});

test('instruções 2.6.0: seções docentes têm títulos fixos que o Caderno do Estudante remove', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.ok(txt.includes('Caderno do Estudante e Caderno do Professor.'), nome);
    assert.ok(txt.includes('"Perguntas para a mediação"') && txt.includes('"Tempo sugerido"'), nome);
  }
});

test('instruções 2.6.0: limitações curtas e em linguagem de professor', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.ok(txt.includes('Limitações. O campo `limitations` aparece para o professor'), nome);
    assert.ok(txt.includes('de 2 a 4 itens') && txt.includes('"revisaoProfessor"'), nome);
  }
});
