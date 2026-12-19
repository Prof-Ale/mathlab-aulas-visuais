#!/usr/bin/env node
/* Gera js/catalogo-mathlab.js consumindo o contrato oficial do repositório-pai
   (Prof-Ale/MathLab, catalogo-modulos.json, schema mathlab.catalogo-modulos/1).
   Uso:
     node tools/gerar-catalogo-mathlab.mjs caminho/catalogo-modulos.json caminho/MathLab/index.html [--commit <sha-do-pai>] [--check]

   Fonte de cada campo (sem inventar dado):
   - id, ano, nome, bncc, status, revisadoPor, revisadoEm, naturezaVinculo,
     posicaoSalaProfAle e observacaoDecisao vêm do contrato oficial.
   - sub (descrição curta exibida ao aluno) vem do index.html do MathLab,
     porque o contrato oficial não carrega esse texto.
   Guard de link inexistente: todo id do contrato precisa existir como módulo
   no index.html (senão o link MathLab/#id apontaria para o nada) e todo módulo
   do index.html precisa estar no contrato (senão ele sumiria do catálogo sem
   decisão registrada). Divergência de nome/ano entre as duas fontes também
   aborta: quem decide é o professor no repositório-pai, não este gerador.
   Com --check, só confere se o arquivo gerado está em dia. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const saida = path.join(aqui, '..', 'js', 'catalogo-mathlab.js');
const args = process.argv.slice(2);
const check = args.includes('--check');
const commitIdx = args.indexOf('--commit');
const fonteCommit = commitIdx >= 0 ? String(args[commitIdx + 1] || '') : '';
const posicionais = args.filter((a, i) => !a.startsWith('--') && !(commitIdx >= 0 && i === commitIdx + 1));
const [caminhoContrato, caminhoIndex] = posicionais;
if (!caminhoContrato || !caminhoContrato.endsWith('.json') || !caminhoIndex) {
  console.error('Uso: node tools/gerar-catalogo-mathlab.mjs caminho/catalogo-modulos.json caminho/MathLab/index.html [--commit <sha>] [--check]');
  console.error('O contrato oficial (catalogo-modulos.json) é a fonte de BNCC/natureza/revisado; o index.html prova que o link de cada módulo existe e fornece o sub.');
  process.exit(2);
}
if (fonteCommit && !/^[0-9a-f]{7,40}$/i.test(fonteCommit)) {
  console.error('--commit deve ser o SHA do commit do repositório-pai de onde o contrato foi lido.');
  process.exit(2);
}

const contrato = JSON.parse(fs.readFileSync(caminhoContrato, 'utf8'));
const problemas = [];
if (contrato.schema !== 'mathlab.catalogo-modulos/1') problemas.push('schema inesperado: ' + JSON.stringify(contrato.schema) + ' (esperado mathlab.catalogo-modulos/1)');
if (!contrato.versao) problemas.push('contrato sem versao');
const brutos = Array.isArray(contrato.modulos) ? contrato.modulos : [];
if (brutos.length < 60) problemas.push('poucos módulos no contrato (' + brutos.length + ')');
const RE_ID = /^[a-z0-9_]+$/;
const RE_BNCC = /^(EF\d{2}[A-Z]{2}\d{2}[A-Z]?|EM13[A-Z]{3}\d{3})$/;
const vistos = new Set();
for (const m of brutos) {
  if (!m || !RE_ID.test(String(m.id || ''))) { problemas.push('id inválido: ' + JSON.stringify(m && m.id)); continue; }
  if (vistos.has(m.id)) problemas.push('id duplicado no contrato: ' + m.id);
  vistos.add(m.id);
  if (!(Number.isInteger(m.ano) && m.ano >= 6 && m.ano <= 12)) problemas.push('ano fora de 6-12: ' + m.id);
  if (!String(m.nome || '').trim()) problemas.push('módulo sem nome: ' + m.id);
  if (!Array.isArray(m.bncc) || m.bncc.some((c) => !RE_BNCC.test(String(c)))) problemas.push('bncc inválida: ' + m.id + ' ' + JSON.stringify(m.bncc));
  if (m.status === 'confirmado' && (!String(m.revisadoPor || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(String(m.revisadoEm || '')))) {
    problemas.push('confirmado sem revisadoPor/revisadoEm: ' + m.id);
  }
}

for (const m of brutos) {
  for (const v of (Array.isArray(m.vinculosObjetivos) ? m.vinculosObjetivos : [])) {
    if (!/^OBJ-\d{3}$/.test(String(v.objetivoId || ''))) problemas.push('vinculo objetivoId invalido: ' + m.id);
    if (v.status !== 'sugerido') problemas.push('vinculo objetivo nao-sugerido (aprovacao e do professor): ' + m.id + ' ' + v.objetivoId);
  }
}
/* Módulos que realmente existem no app (destino do link MathLab/#id). */
const html = fs.readFileSync(caminhoIndex, 'utf8');
const re = /id:\s*'([a-z0-9_]+)',\s*ano:\s*(\d+),\s*ic:\s*'([^']*)',\s*nome:\s*'((?:[^'\\]|\\.)*)'(?:,\s*sub:\s*'((?:[^'\\]|\\.)*)')?/g;
const un = (s) => String(s || '').replace(/\\(.)/g, '$1');
const noApp = new Map();
for (const m of html.matchAll(re)) {
  if (!noApp.has(m[1])) noApp.set(m[1], { ano: Number(m[2]), nome: un(m[4]), sub: un(m[5]) });
}
if (noApp.size < 60) problemas.push('poucos módulos lidos no index.html (' + noApp.size + '). O formato do MathLab mudou?');
for (const m of brutos) {
  const app = noApp.get(m.id);
  if (!app) { problemas.push('link inexistente: ' + m.id + ' está no contrato, mas não existe no index.html do MathLab'); continue; }
  if (app.ano !== m.ano) problemas.push('ano divergente contrato x app: ' + m.id + ' (' + m.ano + ' x ' + app.ano + ')');
  if (app.nome !== m.nome) problemas.push('nome divergente contrato x app: ' + m.id + ' (' + JSON.stringify(m.nome) + ' x ' + JSON.stringify(app.nome) + ')');
}
for (const id of noApp.keys()) {
  if (!vistos.has(id)) problemas.push('módulo do app fora do contrato oficial: ' + id + ' (decida o vínculo BNCC no repositório-pai antes de gerar)');
}
if (problemas.length) {
  console.error('Catálogo NÃO gerado:\n- ' + problemas.join('\n- '));
  process.exit(1);
}

const mods = brutos.map((m) => {
  const out = {
    id: m.id, ano: m.ano, nome: m.nome, sub: noApp.get(m.id).sub,
    bncc: [...new Set(m.bncc)], status: m.status,
    revisadoPor: m.revisadoPor || '', revisadoEm: m.revisadoEm || '',
  };
  if (m.naturezaVinculo) out.naturezaVinculo = m.naturezaVinculo;
  if (m.posicaoSalaProfAle) out.posicaoSalaProfAle = m.posicaoSalaProfAle;
  if (m.observacaoDecisao) out.observacaoDecisao = m.observacaoDecisao;
  if (Array.isArray(m.vinculosObjetivos) && m.vinculosObjetivos.length) out.vinculosObjetivos = m.vinculosObjetivos;
  return out;
}).sort((a, b) => a.ano - b.ano || a.nome.localeCompare(b.nome, 'pt-BR'));

const corpo = `/* MathLab Aulas Visuais: catálogo dos módulos de prática do MathLab.
   Arquivo GERADO por tools/gerar-catalogo-mathlab.mjs a partir do contrato oficial
   do repositório-pai (Prof-Ale/MathLab catalogo-modulos.json, schema ${contrato.schema},
   versão ${contrato.versao}${fonteCommit ? ', commit ' + fonteCommit : ''}) e do index.html do MathLab (existência do link + sub). Não edite à mão.
   BNCC, natureza do vínculo e revisão são os decididos pelo professor no pai:
   código BNCC em comum é correspondência documental, não validação pedagógica.
   Funciona no navegador e no Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabCatalogo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* Endereço oficial do MathLab dos alunos (domínio próprio do repositório-pai, CNAME).
     BASE_LEGADA só é reconhecida em links colados de textos antigos ou da IA; nunca é gerada. */
  const BASE = 'https://xn--mathlabeducao-7eb3d.com.br/';
  const BASE_LEGADA = 'https://prof-ale.github.io/MathLab/';
  const DOMINIO_EXIBIDO = 'mathlabeducação.com.br';
  const CONTRATO = ${JSON.stringify({ schema: contrato.schema, versao: contrato.versao, fonte: 'Prof-Ale/MathLab catalogo-modulos.json', fonteCommit })};
  /* Fonte única da meta de acertos: texto do bloco e evidenciaEsperada leem daqui. */
  const META_ACERTOS = 10;
  function evidenciaFixacao() { return 'Acertar ' + META_ACERTOS + ' questões no módulo antes de seguir para a próxima unidade.'; }
  const MODULOS = ${JSON.stringify(mods)};
  const POR_ID = Object.create(null);
  MODULOS.forEach((m) => { POR_ID[m.id] = m; });
  const strip = (s) => String(s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();

  /* ano 6 a 9 = Fundamental II; 10 a 12 = 1ª a 3ª série do Ensino Médio */
  function serieRotulo(ano) { return ano >= 10 ? (ano - 9) + 'ª série do Ensino Médio' : ano + 'º ano'; }
  function etapaDe(ano) { return ano >= 10 ? 'em' : 'ef_finais'; }
  function porId(id) { return POR_ID[id] || null; }
  /* Na tela e no papel o aluno digita o endereço: mostra o domínio com acento; o QR e o href usam a forma técnica. */
  function exibir(url) { return String(url || '').replace(BASE, DOMINIO_EXIBIDO + '/').replace(/^https?:\\/\\//, ''); }
  function link(id) { return POR_ID[id] ? BASE + '#' + id : ''; }
  function porEtapa(etapa) { return MODULOS.filter((m) => etapaDe(m.ano) === etapa); }
  function buscar(texto, filtro) {
    const q = strip(texto).split(/\\s+/).filter(Boolean);
    const f = filtro || {};
    return MODULOS.filter((m) => (!f.etapa || etapaDe(m.ano) === f.etapa) && (!f.ano || m.ano === f.ano))
      .map((m) => { const alvo = strip(m.nome + ' ' + m.sub); return { m, pts: q.reduce((n, t) => n + (alvo.includes(t) ? 1 : 0), 0) }; })
      .filter((x) => !q.length || x.pts > 0).sort((a, b) => b.pts - a.pts).map((x) => x.m);
  }

  /* Sugestão determinística e explicável de módulo para uma unidade.
     Critério, nesta ordem: (1) interseção entre os códigos BNCC declarados da
     unidade e os do módulo no contrato oficial; (2) termos em comum entre
     tema/texto da unidade e nome/sub do módulo; desempates por proximidade de
     ano, nome e id. Só módulos com vínculo confirmado (revisado pelo professor
     no pai) são sugeridos. A sugestão NASCE 'sugerido': esta função é pura,
     não grava nada e nunca aprova; quem aprova é o professor, no Editor.
     unidade: { bnccCodigos: [], ano: 6, titulo, tema, texto, objetivos: [] } */
  const RE_BNCC = /^(EF\\d{2}[A-Z]{2}\\d{2}[A-Z]?|EM13[A-Z]{3}\\d{3})$/;
  const PARADAS = new Set(('a ao aos as com como da das de do dos e em entre essa esse esta este isso mais nao nas no nos o os ou para pela pelo pelas pelos por que se sem ser seu sua suas um uma uns umas sobre tambem quando onde cada parte todo').split(' '));
  function radical(t) {
    if (t.length > 5 && t.endsWith('oes')) return t.slice(0, -3) + 'ao';
    if (t.length > 5 && t.endsWith('aes')) return t.slice(0, -3) + 'ao';
    if (t.length > 4 && t.endsWith('ais')) return t.slice(0, -3) + 'al';
    if (t.length > 4 && t.endsWith('eis')) return t.slice(0, -3) + 'el';
    if (t.length > 3 && t.endsWith('s')) return t.slice(0, -1);
    return t;
  }
  function termos(texto) {
    const mapa = new Map();
    String(texto || '').toLowerCase().split(/[^\\p{L}\\p{N}]+/u).forEach((superficie) => {
      const t = strip(superficie);
      if (t.length < 4 || PARADAS.has(t) || /^\\d+$/.test(t)) return;
      const r = radical(t);
      if (!mapa.has(r)) mapa.set(r, superficie);
    });
    return mapa;
  }
  function sugerirModulos(unidade, opt) {
    const u = unidade || {};
    const o = opt || {};
    const limite = Number.isInteger(o.limite) && o.limite > 0 ? o.limite : 3;
    const codigos = [...new Set([].concat(u.bnccCodigos || [], u.bncc || [])
      .map((c) => String(c || '').trim().toUpperCase()).filter((c) => RE_BNCC.test(c)))];
    const textoUnidade = [u.titulo, u.tema, u.topic, u.texto,
      Array.isArray(u.objetivos) ? u.objetivos.join(' ') : u.objetivos].filter(Boolean).join(' ');
    const termosUnidade = termos(textoUnidade);
    const anoUnidade = Number.isInteger(u.ano) ? u.ano : 0;
    const objetivosUnidade = new Set([].concat(u.objetivoIds || [], u.objetivosIds || []).map((x) => String(x || '').trim().toUpperCase()).filter((x) => /^OBJ-\\d{3}$/.test(x)));
    const candidatos = [];
    MODULOS.forEach((m) => {
      if (m.status !== 'confirmado') return;
      const bnccComuns = codigos.filter((c) => (m.bncc || []).includes(c));
      const noNome = termos(m.nome);
      const noSub = termos(m.sub);
      const termosComuns = [];
      let pontosTexto = 0;
      noNome.forEach((superficie, r) => { if (termosUnidade.has(r)) { pontosTexto += 2; termosComuns.push(superficie); } });
      noSub.forEach((superficie, r) => { if (termosUnidade.has(r) && !noNome.has(r)) { pontosTexto += 1; termosComuns.push(superficie); } });
      const vinculos = (m.vinculosObjetivos || []).filter((v) => objetivosUnidade.has(String(v.objetivoId).toUpperCase()));
      if (!bnccComuns.length && !vinculos.length && pontosTexto < 2) return;
      const criterio = vinculos.length ? 'objetivo-sugerido' : bnccComuns.length && pontosTexto >= 2 ? 'bncc+texto' : bnccComuns.length ? 'bncc' : 'texto';
      const partes = [];
      if (bnccComuns.length) partes.push('BNCC em comum com a unidade: ' + bnccComuns.join(', ') + '.');
      else if (!(m.bncc || []).length) partes.push('Sem habilidade BNCC direta declarada no catálogo; sugestão só por texto.');
      else if (codigos.length) partes.push('Sem BNCC em comum com a unidade; sugestão só por texto.');
      vinculos.forEach((v) => partes.push('Vínculo sugerido (não aprovado) com ' + v.objetivoId + ' (' + (v.natureza || 'natureza não declarada') + '): ' + (v.evidencia || 'sem evidência registrada') + ' Fonte: ' + (v.fonte || 'não declarada') + '.'));
      if (termosComuns.length) partes.push('Termos em comum com o tema/texto da unidade: ' + termosComuns.join(', ') + '.');
      if (m.naturezaVinculo) partes.push('Natureza do vínculo declarada no catálogo: ' + m.naturezaVinculo + '.');
      if (m.revisadoPor) partes.push('Vínculo BNCC confirmado por ' + m.revisadoPor + (m.revisadoEm ? ' em ' + m.revisadoEm : '') + '.');
      candidatos.push({
        moduloId: m.id, nome: m.nome, ano: m.ano, status: 'sugerido', criterio,
        bnccComuns, termosComuns, pontosTexto, vinculosObjetivos: vinculos,
        naturezaVinculo: m.naturezaVinculo || '', revisadoPor: m.revisadoPor || '', revisadoEm: m.revisadoEm || '',
        explicacao: partes.join(' '),
        _distAno: anoUnidade ? Math.abs(m.ano - anoUnidade) : 0,
      });
    });
    candidatos.sort((a, b) => b.bnccComuns.length - a.bnccComuns.length || b.vinculosObjetivos.length - a.vinculosObjetivos.length
      || b.pontosTexto - a.pontosTexto
      || a._distAno - b._distAno
      || a.nome.localeCompare(b.nome, 'pt-BR')
      || (a.moduloId < b.moduloId ? -1 : 1));
    return candidatos.slice(0, limite).map((c) => { const copia = Object.assign({}, c); delete copia._distAno; return copia; });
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
    const ids = []; const re = /(?:prof-ale\\.github\\.io\\/MathLab|xn--mathlabeducao-7eb3d\\.com\\.br|mathlabeducação\\.com\\.br)\\/?#([a-z0-9_]+)/gi; let m;
    const txt = String(texto || '').normalize('NFC');
    while ((m = re.exec(txt))) ids.push(m[1].toLowerCase());
    const unicos = Array.from(new Set(ids));
    return { validos: unicos.filter((i) => POR_ID[i]), invalidos: unicos.filter((i) => !POR_ID[i]) };
  }
  /* Lista curta para colocar no pedido à IA: só módulos da etapa, com id e nome. */
  function listaParaPedido(etapa) {
    return porEtapa(etapa).map((m) => '- ' + m.id + ': ' + m.nome + ' (' + serieRotulo(m.ano) + ')').join('\\n');
  }
  return { BASE, BASE_LEGADA, DOMINIO_EXIBIDO, exibir, CONTRATO, META_ACERTOS, evidenciaFixacao, MODULOS, serieRotulo, etapaDe, porId, link, porEtapa, buscar, sugerirModulos, textoFixacao, citados, listaParaPedido };
});
`;
if (check) {
  const atual = fs.existsSync(saida) ? fs.readFileSync(saida, 'utf8') : '';
  if (atual !== corpo) { console.error('catalogo-mathlab.js está desatualizado em relação ao contrato. Rode a geração sem --check.'); process.exit(1); }
  console.log('Catálogo em dia (' + mods.length + ' módulos, contrato ' + contrato.versao + ').'); process.exit(0);
}
fs.writeFileSync(saida, corpo);
console.log('Catálogo gerado: ' + mods.length + ' módulos em js/catalogo-mathlab.js (contrato ' + contrato.schema + ' ' + contrato.versao + (fonteCommit ? ', pai ' + fonteCommit.slice(0, 7) : '') + ')');
