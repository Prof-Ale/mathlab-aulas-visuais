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

test('instruções: orientam tema interdisciplinar, rigor científico e acesso honesto', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.match(txt, /interdisciplinares/i, nome);
    assert.match(txt, /accessLevel/, nome);
    assert.match(txt, /nao-verificado/, nome);
    assert.match(txt, /scaffolding/i, nome);
    assert.match(txt, /Wood, Bruner e Ross \(1976\)/, nome);
  }
});

test('instruções: DUA, Educação Especial e recursos visuais SVG seguros nos três', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.match(txt, /DUA/, nome);
    assert.match(txt, /estudantes da Educação Especial/, nome);
    assert.match(txt, /público-alvo da Educação Especial/, nome);
    assert.match(txt, /foreignObject/, nome);
  }
});

test('instruções: os três arquivos trazem validação obrigatória, auditoria, reparo/1 com trava contra blocks vazio e política de honestidade (v2.2.0)', () => {
  for (const [nome, txt] of Object.entries(files)) {
    assert.ok(txt.includes('## 8. Validação obrigatória antes de entregar'), nome + ' sem seção 8');
    assert.ok(txt.includes('## 9. Auditoria'), nome + ' sem seção 9');
    assert.ok(txt.includes('## 10. Reparo e rastreabilidade'), nome + ' sem seção 10');
    assert.ok(txt.includes(C.REPAIR_SCHEMA), nome + ' sem ' + C.REPAIR_SCHEMA);
    assert.ok(txt.includes('TRAVA CRÍTICA: PROIBIDO ENTREGAR REPARO COM BLOCKS VAZIO'), nome + ' sem trava contra blocks vazio');
    assert.ok(txt.includes('## 11. Separação de responsabilidades'), nome + ' sem seção 11');
    assert.ok(txt.includes('## 12. Política de honestidade'), nome + ' sem seção 12');
    assert.ok(txt.includes('## 13. Base da APB'), nome + ' sem seção 13');
  }
});

test('instruções: exemplo JSON de mathlab.repair/1 é válido e aceito pelo contrato', () => {
  for (const [nome, txt] of Object.entries(files)) {
    const m = txt.match(/### mathlab\.repair\/1[\s\S]*?(\{[\s\S]*?"notes":\s*""\s*\})/);
    assert.ok(m, nome + ' sem exemplo JSON de mathlab.repair/1');
    const parsed = JSON.parse(m[1]);
    assert.equal(parsed.schema, C.REPAIR_SCHEMA);
    assert.ok(Array.isArray(parsed.blocks));
  }
});
