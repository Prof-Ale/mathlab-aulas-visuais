#!/usr/bin/env node
/**
 * Sincroniza o catálogo público do MathLab IsoLab para um módulo congelado
 * do MathLab Aulas Visuais (Fase 1 da integração IsoLab).
 *
 * Uso:
 *   node tools/sincronizar-isolab.mjs                 # dry-run (só confere)
 *   node tools/sincronizar-isolab.mjs --check         # confere e compara com o módulo commitado
 *   node tools/sincronizar-isolab.mjs --write         # gera data/integracao/isolab-catalogo.js
 *   node tools/sincronizar-isolab.mjs --input catalogo.json --output saida.js
 *
 * Regras da fronteira (decisões do Prof. Alê, 13/12/2026):
 * - Sincronização é em tempo de build, controlada e determinística: sem
 *   timestamp, sem fetch em runtime. O site e o standalone consomem o
 *   módulo congelado gerado aqui.
 * - O catálogo IsoLab exporta só o que é da cena (id, título, área, grupo,
 *   assunto, totalPassos, conceitoChave, formulaPrincipal, urlCanonica,
 *   fallbackVisual). Mediação (erroComum, perguntaDisparadora, suporteDUA)
 *   só entra como sugestão não-oficial das 5 cenas do piloto, marcada
 *   rascunho; a mediação oficial mora no bloco ecossistema do material.
 * - Aprovação curricular vive na nave-mãe
 *   (data/integracao/isolab-aprovacoes.js). Catálogo que se declare fonte
 *   de aprovação é rejeitado. Só vínculos aprovados são expostos.
 * - Física fica fora_de_escopo na base de objetivos de Matemática, mas
 *   navegável e sem rebaixamento: as 60 cenas entram inteiras.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const aprovacoes = require('../data/integracao/isolab-aprovacoes.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_URL = 'https://prof-ale.github.io/mathlab-isolab/catalogo.json';
const DEFAULT_OUTPUT = path.join(ROOT, 'data/integracao/isolab-catalogo.js');

function argumento(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : null;
}
function lerJson(arquivo) {
  try { return JSON.parse(fs.readFileSync(arquivo, 'utf8')); }
  catch (e) { throw new Error('Não foi possível ler JSON em ' + arquivo + ': ' + e.message); }
}
const texto = (v) => (typeof v === 'string' ? v.trim() : '');

function validarCatalogo(catalogo) {
  const erros = [];
  if (!catalogo || typeof catalogo !== 'object') return ['Catálogo deve ser um objeto JSON.'];
  if (catalogo.contrato !== 'mathlab.isolab-catalogo/1') erros.push('Contrato inesperado: ' + texto(catalogo.contrato));
  if (!texto(catalogo.versaoIsoLab)) erros.push('versaoIsoLab ausente.');
  if (!Array.isArray(catalogo.cenas) || !catalogo.cenas.length) {
    erros.push('Campo cenas deve ser um array não vazio.');
    return erros;
  }
  const ids = new Set();
  catalogo.cenas.forEach((c, i) => {
    if (!c || typeof c !== 'object' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(texto(c.id)) || !texto(c.titulo)) {
      erros.push('Cena inválida no índice ' + i + '.');
      return;
    }
    if (ids.has(c.id)) erros.push('ID de cena duplicado: ' + c.id);
    ids.add(c.id);
    if (!texto(c.conceitoChave) || !texto(c.formulaPrincipal)) {
      erros.push('Cena sem conceitoChave/formulaPrincipal: ' + c.id);
    }
    if (!Number.isInteger(c.totalPassos) || c.totalPassos < 1) {
      erros.push('Cena sem totalPassos válido: ' + c.id);
    }
    if (c.curriculum && c.curriculum.status === 'aprovado') {
      erros.push('O catálogo IsoLab não pode ser fonte de aprovação curricular: ' + c.id);
    }
  });
  for (const a of aprovacoes.associacoes) {
    if (!ids.has(a.sceneId)) erros.push('Cena aprovada ausente do catálogo: ' + a.sceneId);
  }
  return erros;
}

function gerarModulo(catalogo) {
  const aprovadas = new Set(aprovacoes.associacoes.map((a) => a.sceneId));
  const cenas = catalogo.cenas.map((c) => {
    const cena = {
      id: c.id,
      titulo: texto(c.titulo),
      subtitulo: texto(c.subtitulo),
      area: texto(c.area),
      grupo: texto(c.grupo),
      assunto: texto(c.assunto),
      totalPassos: c.totalPassos,
      conceitoChave: texto(c.conceitoChave),
      formulaPrincipal: texto(c.formulaPrincipal),
      urlCanonica: texto(c.urlCanonica || c.url),
      escopoCurricular: aprovadas.has(c.id)
        ? 'piloto-aprovado'
        : (texto(c.area) === 'Física' ? 'fora_de_escopo' : 'sem-vinculo-aprovado'),
      fallbackVisual: c.fallbackVisual && typeof c.fallbackVisual === 'object'
        ? {
            caminho: texto(c.fallbackVisual.caminho),
            tipo: texto(c.fallbackVisual.tipo),
            largura: c.fallbackVisual.largura || null,
            altura: c.fallbackVisual.altura || null,
            passo: c.fallbackVisual.passo || null,
          }
        : null,
    };
    const d = c.didatica && typeof c.didatica === 'object' ? c.didatica : null;
    if (aprovadas.has(c.id) && d && d.mediacao && d.mediacao.status === 'sugestao-nao-oficial') {
      cena.mediacaoSugerida = {
        status: 'rascunho',
        origem: 'sugestao-nao-oficial do piloto IsoLab; mediação oficial mora no bloco ecossistema e aguarda revisão do Prof. Alê',
        erroComum: texto(d.erroComum),
        perguntaDisparadora: texto(d.perguntaDisparadora),
        suporteDUA: texto(d.suporteDUA),
      };
    }
    return cena;
  });
  const dados = {
    contrato: 'mathlab.isolab-catalogo-congelado/1',
    versaoIsoLab: texto(catalogo.versaoIsoLab),
    catalogoUrl: DEFAULT_URL,
    manifestoSha256: texto(catalogo.manifestoSha256 || catalogo.hashManifesto),
    totalCenas: cenas.length,
    politica: 'Módulo congelado gerado em build por tools/sincronizar-isolab.mjs; sem fetch em runtime. '
      + 'Dados intrínsecos da cena; mediação e vínculo curricular pertencem ao Aulas Visuais. '
      + 'Física fora_de_escopo na base de Matemática, navegável sem rebaixamento; as 60 cenas entram inteiras.',
    cenas,
  };
  const json = JSON.stringify(dados, null, 2);
  return '/* GERADO por tools/sincronizar-isolab.mjs a partir do catálogo público do IsoLab '
    + dados.versaoIsoLab + ' — não editar à mão.\n'
    + '   Módulo congelado determinístico (sem timestamp): sincronização em build, zero fetch em runtime,\n'
    + '   para o site e o standalone funcionarem 100% offline. Regenerar: npm run isolab:sync */\n'
    + '(function (root, factory) {\n'
    + '  const api = factory();\n'
    + "  if (typeof module === 'object' && module.exports) module.exports = api;\n"
    + '  else root.MathLabIsoLabCatalogo = api;\n'
    + "})(typeof self !== 'undefined' ? self : this, function () {\n"
    + "  'use strict';\n"
    + '  const dados = ' + json.replace(/\n/g, '\n  ') + ';\n'
    + '  const porId = {};\n'
    + '  dados.cenas.forEach(function (c) { porId[c.id] = Object.freeze(c); });\n'
    + '  return Object.freeze(Object.assign({}, dados, { cenas: Object.freeze(dados.cenas), porId: Object.freeze(porId) }));\n'
    + '});\n';
}

async function carregarCatalogo() {
  const input = argumento('--input');
  if (input) return { catalogo: lerJson(path.resolve(input)), origem: path.resolve(input) };
  const response = await fetch(DEFAULT_URL, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error('IsoLab respondeu HTTP ' + response.status + ' em ' + DEFAULT_URL);
  return { catalogo: await response.json(), origem: DEFAULT_URL };
}

async function main() {
  const check = process.argv.includes('--check');
  const write = process.argv.includes('--write');
  const output = argumento('--output');
  const { catalogo, origem } = await carregarCatalogo();
  const erros = validarCatalogo(catalogo);
  if (erros.length) {
    console.error('Catálogo inválido:\n' + erros.map((x) => '- ' + x).join('\n'));
    process.exitCode = 1;
    return;
  }
  const modulo = gerarModulo(catalogo);
  const destino = output ? path.resolve(output) : DEFAULT_OUTPUT;
  if (write || output) {
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, modulo);
    console.log('Módulo congelado escrito em ' + destino + ' (IsoLab ' + texto(catalogo.versaoIsoLab) + ', ' + catalogo.cenas.length + ' cenas).');
    return;
  }
  let comparado = null;
  if (check) {
    comparado = fs.existsSync(DEFAULT_OUTPUT) && fs.readFileSync(DEFAULT_OUTPUT, 'utf8') === modulo;
    if (!comparado) {
      console.error('Módulo congelado defasado em relação ao catálogo ' + texto(catalogo.versaoIsoLab) + '. Rode: npm run isolab:sync');
      process.exitCode = 1;
    }
  }
  console.log(JSON.stringify({
    valido: true,
    modo: check ? 'check' : 'dry-run',
    origem,
    versaoIsoLab: texto(catalogo.versaoIsoLab),
    totalCenas: catalogo.cenas.length,
    associacoesAprovadas: aprovacoes.associacoes.length,
    moduloCongeladoAtual: comparado,
  }, null, 2));
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
