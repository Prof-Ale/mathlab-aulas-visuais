#!/usr/bin/env node
/* Gera as listas pareadas (estudante/professor) de uma unidade e confere a sincronia.
   Uso: node tools/gerar-livros-pareados.mjs unidade.json materiais.json [saida.json]
   A exportacao PDF/EPUB3/DOCX continua no compilador atual (js/livro.js). */
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Ed = require('../js/editorial-engine.js');
const [unidadePath, materiaisPath, saidaPath] = process.argv.slice(2);
if (!unidadePath || !materiaisPath) { console.error('Uso: node tools/gerar-livros-pareados.mjs unidade.json materiais.json [saida.json]'); process.exit(2); }
const unidade = JSON.parse(fs.readFileSync(unidadePath, 'utf8'));
const lista = JSON.parse(fs.readFileSync(materiaisPath, 'utf8'));
const porId = {};
(Array.isArray(lista) ? lista : [lista]).forEach((m) => { porId[m.id || m.title] = m; });
const par = Ed.buildPairedBooks(unidade, porId);
const sync = Ed.checkSync(par.estudante, par.professor);
const out = { ...par, sincronia: sync };
if (saidaPath) fs.writeFileSync(saidaPath, JSON.stringify(out, null, 2));
else console.log(JSON.stringify(out, null, 2));
process.exit(sync.some((x) => x.nivel === 'bloqueante') ? 1 : 0);
