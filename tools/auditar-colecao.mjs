#!/usr/bin/env node
/* Auditoria da colecao (evolucao 2.2). Uso:
   node tools/auditar-colecao.mjs --curr data/curriculo/curriculo.json --blueprint data/blueprint/blueprint.json --materiais pasta/ [--final] [--json]
   Le JSONs de materiais (mathlab.material/2) de uma pasta. Nao aprova nada: so o professor aprova. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Quality = require('../js/quality-engine.js');
const Cur = require('../js/curriculum-engine.js');

const args = process.argv.slice(2);
const get = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const final = args.includes('--final'); const asJson = args.includes('--json');
const currPath = get('--curr'); const bpPath = get('--blueprint'); const matDir = get('--materiais');
if (!currPath || !bpPath) { console.error('Uso: node tools/auditar-colecao.mjs --curr <json> --blueprint <json> [--materiais <pasta>] [--crosswalk <json> [--fontes <json>]] [--final] [--json]'); process.exit(2); }
const curr = JSON.parse(fs.readFileSync(currPath, 'utf8'));
const blueprint = JSON.parse(fs.readFileSync(bpPath, 'utf8'));
let materiais = [];
if (matDir) materiais = fs.readdirSync(matDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(matDir, f), 'utf8')));
// conferencia de calculos: usa tools/racional.mjs do repositorio, se existir
let confereFn = null;
try { const r = await import('./racional.mjs'); confereFn = r.confere || r.default?.confere || null; } catch { confereFn = null; }
const res = Quality.auditCollection({ curr, blueprint, materiais, confereFn, final });
const cwPath = get('--crosswalk');
if (cwPath) {
  const cw = JSON.parse(fs.readFileSync(cwPath, 'utf8'));
  const fontesPath = get('--fontes');
  const fontes = fontesPath ? JSON.parse(fs.readFileSync(fontesPath, 'utf8')) : null;
  const extra = Cur.validateCrosswalk(curr, cw, fontes);
  if (fontes) extra.push(...Cur.validateFontes(fontes, cw, curr));
  const usados = new Set(); materiais.forEach((m) => { (m.curriculum?.objetivoIds || []).forEach((i) => usados.add(i)); (m.blocks || []).forEach((b) => (b.objetivoIds || []).forEach((i) => usados.add(i))); });
  extra.push(...Cur.usoDeCorrespondencias(cw, [...usados]));
  res.achados.push(...extra);
  extra.forEach((x) => { const k = x.nivel === 'bloqueante' ? 'bloqueantes' : x.nivel === 'aviso' ? 'avisos' : 'pendencias'; res.resumo[k] = (res.resumo[k] || 0) + 1; });
  if (res.resumo.bloqueantes) res.resumo.podeExportar = false;
}
if (asJson) console.log(JSON.stringify(res, null, 2));
else {
  res.achados.forEach((x) => console.log('[' + x.nivel + '] ' + x.regra + ' ' + x.onde + ' — ' + x.msg));
  console.log('\nResumo:', res.resumo);
  if (res.coverage) console.log('Objetivos sem destino:', res.coverage.semDestino.join(', ') || '(nenhum)');
}
process.exit(res.resumo.bloqueantes ? 1 : 0);
