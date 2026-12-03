#!/usr/bin/env node
/* Verifica consistencia do catalogo MathLab gerado (js/catalogo-mathlab.js).
   Uso: node tools/verificar-catalogo.mjs [--json]
   Nao edita o catalogo: ele e gerado por tools/gerar-catalogo-mathlab.mjs. */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Cat = require('../js/catalogo-mathlab.js');
const problemas = [];
const vistos = new Set();
(Cat.MODULOS || []).forEach((m) => {
  if (vistos.has(m.id)) problemas.push('id duplicado: ' + m.id);
  vistos.add(m.id);
  if (!m.nome) problemas.push('modulo sem nome: ' + m.id);
  if (!(m.ano >= 6 && m.ano <= 12)) problemas.push('ano fora de 6-12: ' + m.id + ' (' + m.ano + ')');
  if (!Cat.link(m.id)) problemas.push('sem link: ' + m.id);
});
const out = { modulos: (Cat.MODULOS || []).length, problemas, ok: problemas.length === 0 };
console.log(process.argv.includes('--json') ? JSON.stringify(out, null, 2) : (out.ok ? 'Catalogo OK: ' + out.modulos + ' modulos.' : 'Problemas:\n' + problemas.join('\n')));
process.exit(out.ok ? 0 : 1);
