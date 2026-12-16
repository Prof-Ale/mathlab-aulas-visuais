#!/usr/bin/env node
/* Verifica consistencia do catalogo MathLab gerado (js/catalogo-mathlab.js),
   incluindo o contrato oficial consumido (BNCC, natureza, revisado).
   Uso: node tools/verificar-catalogo.mjs [--json]
   Nao edita o catalogo: ele e gerado por tools/gerar-catalogo-mathlab.mjs a
   partir do catalogo-modulos.json do repositorio-pai. */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Cat = require('../js/catalogo-mathlab.js');
const problemas = [];
if (!Cat.CONTRATO || Cat.CONTRATO.schema !== 'mathlab.catalogo-modulos/1') {
  problemas.push('contrato oficial ausente ou schema inesperado: ' + JSON.stringify(Cat.CONTRATO || null));
}
const RE_BNCC = /^(EF\d{2}[A-Z]{2}\d{2}[A-Z]?|EM13[A-Z]{3}\d{3})$/;
const vistos = new Set();
(Cat.MODULOS || []).forEach((m) => {
  if (vistos.has(m.id)) problemas.push('id duplicado: ' + m.id);
  vistos.add(m.id);
  if (!m.nome) problemas.push('modulo sem nome: ' + m.id);
  if (!(m.ano >= 6 && m.ano <= 12)) problemas.push('ano fora de 6-12: ' + m.id + ' (' + m.ano + ')');
  if (!Cat.link(m.id)) problemas.push('sem link: ' + m.id);
  if (!Array.isArray(m.bncc) || m.bncc.some((c) => !RE_BNCC.test(c))) problemas.push('bncc invalida: ' + m.id);
  if (m.status === 'confirmado' && (!m.revisadoPor || !/^\d{4}-\d{2}-\d{2}$/.test(m.revisadoEm || ''))) {
    problemas.push('confirmado sem revisadoPor/revisadoEm: ' + m.id);
  }
});
const out = {
  modulos: (Cat.MODULOS || []).length,
  contrato: Cat.CONTRATO || null,
  comBncc: (Cat.MODULOS || []).filter((m) => (m.bncc || []).length).length,
  comNatureza: (Cat.MODULOS || []).filter((m) => m.naturezaVinculo).length,
  problemas, ok: problemas.length === 0,
};
console.log(process.argv.includes('--json') ? JSON.stringify(out, null, 2) : (out.ok ? 'Catalogo OK: ' + out.modulos + ' modulos (' + out.comBncc + ' com BNCC, ' + out.comNatureza + ' com natureza declarada).' : 'Problemas:\n' + problemas.join('\n')));
process.exit(out.ok ? 0 : 1);
