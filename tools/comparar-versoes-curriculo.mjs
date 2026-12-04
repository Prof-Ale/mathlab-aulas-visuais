#!/usr/bin/env node
/* Compara duas versoes do cadastro curricular e, se pedido, gera o crosswalk da nova versao sem herdar aprovacoes.
   Uso: node tools/comparar-versoes-curriculo.mjs <cadastro-antigo.json> <cadastro-novo.json> [--crosswalk <json> --saida <json> --por "Nome"] */
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Cur = require('../js/curriculum-engine.js');
const args = process.argv.slice(2);
const get = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const [a, b] = args.filter((x) => !x.startsWith('--') && ![get('--crosswalk'), get('--saida'), get('--por')].includes(x));
if (!a || !b) { console.error('Uso: node tools/comparar-versoes-curriculo.mjs <antigo.json> <novo.json> [--crosswalk <json> --saida <json> --por "Nome"]'); process.exit(2); }
const antigo = JSON.parse(fs.readFileSync(a, 'utf8')); const novo = JSON.parse(fs.readFileSync(b, 'utf8'));
const diff = Cur.compararCurriculos(antigo, novo);
console.log('Versao:', diff.de, '->', diff.para);
console.log('AEs adicionadas:', diff.adicionados.join(', ') || '(nenhuma)');
console.log('AEs removidas:', diff.removidos.join(', ') || '(nenhuma)');
console.log('AEs alteradas:', diff.alterados.map((x) => x.id + ' [' + x.campos.join(', ') + ']').join('; ') || '(nenhuma)');
const cwPath = get('--crosswalk');
if (cwPath) {
  const cw = JSON.parse(fs.readFileSync(cwPath, 'utf8'));
  if (!novo.versaoCurricular || novo.versaoCurricular === cw.versaoCurricular) { console.error('A nova versao precisa de um versaoCurricular diferente da do crosswalk.'); process.exit(1); }
  const novoCw = Cur.migrarCrosswalk(cw, diff, novo.versaoCurricular, { por: get('--por') || undefined });
  const afetadas = novoCw.correspondencias.filter((c) => c.afetadaPorMudanca || c.mappingStatus === 'REJECTED');
  console.log('Correspondencias que voltam para revisao:', novoCw.correspondencias.filter((c) => c.mappingStatus === 'PENDING_REVIEW').length, '| afetadas por mudanca ou removidas:', afetadas.map((c) => c.id).join(', ') || '(nenhuma)');
  const saida = get('--saida');
  if (saida) { fs.writeFileSync(saida, JSON.stringify(novoCw, null, 2) + '\n', 'utf8'); console.log('Crosswalk da nova versao gravado em', saida); }
}
