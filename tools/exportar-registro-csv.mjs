#!/usr/bin/env node
/* Exporta o registro curricular (69 AEs) em CSV a partir do JSON, que e a fonte unica.
   Uso: node tools/exportar-registro-csv.mjs [--check]
   --check falha se o CSV versionado divergir do JSON. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jsonPath = path.join(root, 'data/curriculo/curriculo-sp-2027-estrutura.json');
const csvPath = path.join(root, 'data/curriculo/REGISTRO_CURRICULAR_SP_MATEMATICA_2027_v1.0.csv');

export function gerarCsv(curr) {
  const celula = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  /* No cadastro, ano 10, 11 e 12 representam a 1ª, 2ª e 3ª série do Ensino Médio. */
  const segmento = (o) => { const n = o.ano != null ? o.ano : o.serie; return n >= 10 ? (n - 9) + 'ª EM' : n + 'º EF'; };
  const ordinal = (o) => { const m = /AE(\d+)/.exec(o.localizador || ''); if (!m) throw new Error('localizador sem ordinal em ' + o.id); return m[1]; };
  const status = (o) => String((o.evidenciasBaselineMathLab && o.evidenciasBaselineMathLab.status) || '').replace(/_/g, ' ').toUpperCase();
  const linhas = [['ae_id', 'segmento', 'ordinal_ae', 'status_cobertura_snapshot_2026_12_02', 'texto_ae']];
  curr.objetivos.forEach((o) => linhas.push([o.id, segmento(o), ordinal(o), status(o), o.descricao]));
  return '﻿' + linhas.map((l) => l.map(celula).join(',')).join('\n') + '\n';
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const csv = gerarCsv(JSON.parse(fs.readFileSync(jsonPath, 'utf8')));
  if (process.argv.includes('--check')) {
    const atual = fs.existsSync(csvPath) ? fs.readFileSync(csvPath, 'utf8') : '';
    if (atual !== csv) { console.error('CSV fora de sincronia com o JSON. Rode: node tools/exportar-registro-csv.mjs'); process.exit(1); }
    console.log('Registro CSV em dia (' + (csv.split('\n').length - 2) + ' AEs).');
  } else { fs.writeFileSync(csvPath, csv, 'utf8'); console.log('Registro CSV gerado em ' + path.relative(root, csvPath)); }
}
