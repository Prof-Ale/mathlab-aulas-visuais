#!/usr/bin/env node
/* Gera js/catalogo-mathlab.js a partir do index.html do MathLab (módulos de prática comum).
   Uso: node tools/gerar-catalogo-mathlab.mjs caminho/para/MathLab/index.html [--check]
   Com --check, só confere se o arquivo gerado está em dia. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const saida = path.join(aqui, '..', 'js', 'catalogo-mathlab.js');
const args = process.argv.slice(2);
const check = args.includes('--check');
const origem = args.find((a) => !a.startsWith('--'));
if (!origem) { console.error('Informe o caminho do index.html do MathLab.'); process.exit(2); }

const html = fs.readFileSync(origem, 'utf8');
const re = /id:\s*'([a-z0-9_]+)',\s*ano:\s*(\d+),\s*ic:\s*'([^']*)',\s*nome:\s*'((?:[^'\\]|\\.)*)'(?:,\s*sub:\s*'((?:[^'\\]|\\.)*)')?/g;
const un = (s) => String(s || '').replace(/\\(.)/g, '$1');
const vistos = new Set();
const mods = [];
for (const m of html.matchAll(re)) {
  if (vistos.has(m[1])) continue;
  vistos.add(m[1]);
  mods.push({ id: m[1], ano: Number(m[2]), nome: un(m[4]), sub: un(m[5]) });
}
const esperado = (html.match(/MODS\.push\(|^\{id:'/gm) || []).length;
if (mods.length < 60) { console.error('Poucos módulos lidos (' + mods.length + '). O formato do MathLab mudou?'); process.exit(1); }
mods.sort((a, b) => a.ano - b.ano || a.nome.localeCompare(b.nome, 'pt-BR'));

const corpo = `/* MathLab Aulas Visuais: catálogo dos módulos de prática do MathLab.
   Arquivo GERADO por tools/gerar-catalogo-mathlab.mjs a partir do index.html do MathLab. Não edite à mão.
   Serve para o material indicar só módulos que existem e montar o link direto (MathLab/#id).
   Funciona no navegador e no Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabCatalogo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const BASE = 'https://prof-ale.github.io/MathLab/';
  /* Fonte única da meta de acertos: texto do bloco e evidenciaEsperada leem daqui. */
  const META_ACERTOS = 10;
  function evidenciaFixacao() { return 'Acertar ' + META_ACERTOS + ' questões no módulo antes de seguir para a próxima unidade.'; }
  const MODULOS = ${JSON.stringify(mods)};
  const POR_ID = Object.create(null);
  MODULOS.forEach((m) => { POR_ID[m.id] = m; });
  const strip = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* ano 6 a 9 = Fundamental II; 10 a 12 = 1ª a 3ª série do Ensino Médio */
  function serieRotulo(ano) { return ano >= 10 ? (ano - 9) + 'ª série do Ensino Médio' : ano + 'º ano'; }
  function etapaDe(ano) { return ano >= 10 ? 'em' : 'ef_finais'; }
  function link(id) { return POR_ID[id] ? BASE + '#' + id : ''; }
  function porEtapa(etapa) { return MODULOS.filter((m) => etapaDe(m.ano) === etapa); }
  function buscar(texto, filtro) {
    const q = strip(texto).split(/\\s+/).filter(Boolean);
    const f = filtro || {};
    return MODULOS.filter((m) => (!f.etapa || etapaDe(m.ano) === f.etapa) && (!f.ano || m.ano === f.ano))
      .map((m) => { const alvo = strip(m.nome + ' ' + m.sub); return { m, pts: q.reduce((n, t) => n + (alvo.includes(t) ? 1 : 0), 0) }; })
      .filter((x) => !q.length || x.pts > 0).sort((a, b) => b.pts - a.pts).map((x) => x.m);
  }
  /* Texto de um bloco "Para fixar no MathLab" (Markdown simples, serve para tela, livro e PDF). */
  function textoFixacao(ids, opt) {
    const o = opt || {};
    const meta = META_ACERTOS;
    const mods = (Array.isArray(ids) ? ids : [ids]).map((i) => POR_ID[i]).filter(Boolean);
    if (!mods.length) return '';
    const linhas = mods.map((m) => '**' + m.nome + '** (' + serieRotulo(m.ano) + '): ' + (m.sub ? m.sub + '. ' : '') + '[Abrir no MathLab](' + link(m.id) + ')');
    return linhas.join('\\n\\n') + '\\n\\nMeta: acertar ' + meta + ' questões antes de seguir para a próxima unidade. Se errar, leia a explicação que aparece e tente de novo.';
  }
  /* Ids de módulos citados em um texto, pelo link (MathLab/#id). Devolve {validos, invalidos}. */
  function citados(texto) {
    const ids = []; const re = /prof-ale\\.github\\.io\\/MathLab\\/?#([a-z0-9_]+)/gi; let m;
    while ((m = re.exec(String(texto || '')))) ids.push(m[1].toLowerCase());
    const unicos = Array.from(new Set(ids));
    return { validos: unicos.filter((i) => POR_ID[i]), invalidos: unicos.filter((i) => !POR_ID[i]) };
  }
  /* Lista curta para colocar no pedido à IA: só módulos da etapa, com id e nome. */
  function listaParaPedido(etapa) {
    return porEtapa(etapa).map((m) => '- ' + m.id + ': ' + m.nome + ' (' + serieRotulo(m.ano) + ')').join('\\n');
  }
  return { BASE, META_ACERTOS, evidenciaFixacao, MODULOS, serieRotulo, etapaDe, link, porEtapa, buscar, textoFixacao, citados, listaParaPedido };
});
`;
if (check) {
  const atual = fs.existsSync(saida) ? fs.readFileSync(saida, 'utf8') : '';
  if (atual !== corpo) { console.error('catalogo-mathlab.js está desatualizado. Rode a geração sem --check.'); process.exit(1); }
  console.log('Catálogo em dia (' + mods.length + ' módulos).'); process.exit(0);
}
fs.writeFileSync(saida, corpo);
console.log('Catálogo gerado: ' + mods.length + ' módulos em js/catalogo-mathlab.js');
