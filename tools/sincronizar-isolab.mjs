#!/usr/bin/env node
/**
 * Sincroniza o catálogo público do MathLab IsoLab com os materiais Aulas Visuais.
 *
 * Uso:
 *   node tools/sincronizar-isolab.mjs --check
 *   node tools/sincronizar-isolab.mjs --input caminho/catalogo.json --output caminho/ecossistema-isolab.json
 *
 * O modo padrão é dry-run. A ferramenta não escreve em materiais automaticamente.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const approvedRegistry = require('../data/integracao/isolab-aprovacoes.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_URL = 'https://prof-ale.github.io/mathlab-isolab/catalogo.json';
const INPUT_FLAG = '--input';
const OUTPUT_FLAG = '--output';

function argumento(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : null;
}
function lerJson(arquivo) {
  try { return JSON.parse(fs.readFileSync(arquivo, 'utf8')); }
  catch (e) { throw new Error('Não foi possível ler JSON em ' + arquivo + ': ' + e.message); }
}
function texto(v) { return typeof v === 'string' ? v.trim() : ''; }
function cenaValida(c) {
  return c && typeof c === 'object' && /^[a-z0-9-]+$/.test(texto(c.id)) && texto(c.titulo);
}
function validarCatalogo(catalogo) {
  const erros = [];
  if (!catalogo || typeof catalogo !== 'object') return ['Catálogo deve ser um objeto JSON.'];
  if (!Array.isArray(catalogo.cenas)) erros.push('Campo cenas deve ser um array.');
  else {
    const ids = new Set();
    catalogo.cenas.forEach((c, i) => {
      if (!cenaValida(c)) erros.push('Cena inválida no índice ' + i + '.');
      else if (ids.has(c.id)) erros.push('ID de cena duplicado: ' + c.id);
      else ids.add(c.id);
      if (c && c.curriculum && c.curriculum.status === 'aprovado') {
        erros.push('O catálogo IsoLab não pode ser fonte de aprovação curricular: ' + c.id);
      }
    });
  }
  return erros;
}
function criarIndice(catalogo) {
  return Object.fromEntries(catalogo.cenas.map(c => [c.id, {
    id: c.id,
    titulo: texto(c.titulo),
    area: texto(c.area),
    grupo: texto(c.grupo),
    assunto: texto(c.assunto),
    url: texto(c.urlCanonica || c.url),
    conceitoChave: texto(c.conceitoChave),
    formulaPrincipal: texto(c.formulaPrincipal),
    totalPassos: Number.isInteger(c.totalPassos) ? c.totalPassos : null,
    fallbackVisual: c.fallbackVisual && typeof c.fallbackVisual === 'object'
      ? { tipo: texto(c.fallbackVisual.tipo), largura: c.fallbackVisual.largura || null, altura: c.fallbackVisual.altura || null }
      : null
  }]));
}
async function carregarCatalogo() {
  const input = argumento(INPUT_FLAG);
  if (input) return { catalogo: lerJson(path.resolve(input)), origem: path.resolve(input) };
  const response = await fetch(DEFAULT_URL, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error('IsoLab respondeu HTTP ' + response.status + ' em ' + DEFAULT_URL);
  return { catalogo: await response.json(), origem: DEFAULT_URL };
}
async function main() {
  const output = argumento(OUTPUT_FLAG);
  const check = process.argv.includes('--check');
  const { catalogo, origem } = await carregarCatalogo();
  const erros = validarCatalogo(catalogo);
  if (erros.length) {
    console.error('Catálogo inválido:\n' + erros.map(x => '- ' + x).join('\n'));
    process.exitCode = 1;
    return;
  }
  const sceneIds = new Set(catalogo.cenas.map(c => c.id));
  const validAssociations = approvedRegistry.associacoes.filter(a => sceneIds.has(a.sceneId));
  const payload = {
    contrato: 'mathlab.isolab-index/1',
    origem,
    versaoIsoLab: texto(catalogo.versaoIsoLab),
    manifestoSha256: texto(catalogo.manifestoSha256 || catalogo.hashManifesto),
    totalCenas: catalogo.cenas.length,
    geradoEm: new Date().toISOString(),
    politica: 'Dados intrínsecos da cena. Mediação pedagógica e vínculo curricular pertencem ao Aulas Visuais.',
    cenas: criarIndice(catalogo),
    associacoesCurriculares: validAssociations
  };
  const json = JSON.stringify(payload, null, 2) + '\n';
  if (output) {
    const destino = path.resolve(output);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, json);
    console.log('Índice escrito em ' + destino);
  } else {
    console.log(JSON.stringify({
      valido: true,
      modo: check ? 'check' : 'dry-run',
      origem,
      versaoIsoLab: payload.versaoIsoLab,
      totalCenas: payload.totalCenas,
      ids: Object.keys(payload.cenas),
      associacoesCurriculares: payload.associacoesCurriculares.length
    }, null, 2));
  }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
