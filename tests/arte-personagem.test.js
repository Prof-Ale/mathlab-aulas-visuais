'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/core.js');

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
function base(extra) {
  const m = C.demo();
  m.poster = Object.assign({ title: 'Soma de inteiros', sections: [{ label: 'A', text: '' }, { label: 'B', text: 'texto do professor' }, { label: 'C', text: '' }], showCharacter: true }, extra || {});
  return C.normalize(m);
}

test('caixas vazias do pôster são preenchidas pelo material, sem tocar no que o professor escreveu', () => {
  const m = base();
  assert.ok(m.poster.sections.every((s) => s.text.trim()));
  assert.equal(m.poster.sections[1].text, 'texto do professor');
  assert.ok(m.poster.sections.every((s) => s.text.split(/\s+/).length <= 26));
  assert.ok(!/<p><\/p>|<div><\/div>/.test(C.renderOpeningInfographic(m)));
});

test('caixas preenchidas por normalize são estáveis (mesma saída duas vezes)', () => {
  const a = base().poster.sections.map((s) => s.text), b = C.normalize(base()).poster.sections.map((s) => s.text);
  assert.deepEqual(a, b);
});

test('capa com personagem tem balão de fala com texto editável e padrão vindo do tema', () => {
  const m = base();
  assert.match(C.renderCleanCover(m), /mlclean-balao[^>]*>Vamos descobrir juntos:/);
  const m2 = base({ balloons: { capa: 'Bora somar com o saldo!', infografico: '' } });
  assert.match(C.renderCleanCover(m2), /Bora somar com o saldo!/);
  const sem = base({ showCharacter: false });
  assert.doesNotMatch(C.renderCleanCover(sem), /mlclean-balao/);
});

test('com arte na capa o balão vira sobreposição no canto da arte', () => {
  const cv = C.renderCleanCover(base({ coverArt: PNG }));
  assert.match(cv, /<figure class="mlclean-art"><img[^>]*><div class="mlclean-balao"/);
});

test('arte do infográfico anexada entra na página e as caixas ficam só para leitor de tela', () => {
  const m = base({ infographicArt: PNG, infographicArtAlt: 'Infográfico com o professor na reta numérica', openingInfographic: true });
  const h = C.renderOpeningInfographic(m);
  assert.match(h, /<figure class="mlopen-art"><img src="data:image\/png/);
  assert.match(h, /alt="Infográfico com o professor na reta numérica"/);
  assert.match(h, /class="mlopen-sr"/);
  assert.doesNotMatch(h, /class="mlopen-grid"/);
  assert.match(C.toApostila(m), /mlopen-art/);
  assert.match(C.renderOpeningInfographic(base()), /class="mlopen-grid"/);
});

test('prompt da capa com personagem segue a ficha, deixa o canto livre e proíbe texto', () => {
  const t = C.buildCoverPrompt(base());
  assert.match(t, /FICHA OFICIAL DO PERSONAGEM/);
  assert.match(t, /canto superior direito livre/);
  assert.match(t, /NOVAS poses/);
  assert.match(t, /PROIBIDO[^.]*texto/);
  assert.doesNotMatch(C.buildCoverPrompt(base({ showCharacter: false })), /FICHA OFICIAL/);
});

test('prompt do infográfico traz o personagem em situações novas e os balões com texto exato', () => {
  const m = base({ balloons: { capa: 'Vamos nessa!', infografico: 'Some o saldo com calma.' } });
  const t = C.buildImagePrompt(m);
  assert.match(t, /PERSONAGEM EM CENA/);
  assert.match(t, /"Some o saldo com calma\."/);
  assert.match(t, /"Vamos nessa!"/);
  assert.doesNotMatch(C.buildImagePrompt(base({ showCharacter: false })), /PERSONAGEM EM CENA/);
});

test('estilos Lúdico e Clean mudam também a capa', () => {
  const lud = C.renderCleanCover(base({ interiorStyle: 'ludico' }));
  const ed = C.renderCleanCover(base({ interiorStyle: 'editorial' }));
  assert.match(lud, /mlclean--ludico/);
  assert.doesNotMatch(ed, /mlclean--ludico/);
  assert.match(C.COVER_CSS, /\.mlclean--ludico/);
});

test('o app expõe anexar arte do infográfico, falas dos balões e a ficha oficial', () => {
  const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'app.js'), 'utf8');
  for (const k of ['setinfoart', 'rminfoart', 'poster.balloons.capa', 'poster.balloons.infografico', 'ficha-oficial-personagem-prof-ale-v1.0.jpg']) assert.ok(app.includes(k), k);
});
