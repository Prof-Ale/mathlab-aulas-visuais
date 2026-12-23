#!/usr/bin/env node
// Gera o portfólio (HTML em A4) a partir do diário, com checagens de privacidade e honestidade.
// Uso: node tools/portfolio.mjs diario.json [portfolio.json] [--perfil escolar|processo_seletivo|pos_graduacao]
//        [--saida portfolio.html] [--flipbook flipbook.html] [--mural mural.html] [--pdf portfolio.pdf] [--pacote pasta] [--vigiar nomes.txt]
//   --perfil: escolhe o perfil (seções, tom e limites). Vale sobre o campo "perfil" do portfolio.json.
//   --flipbook: HTML único offline para folhear (StPageFlip embutida), com índice, miniaturas e versão corrida.
//   --mural: HTML único offline com o mural por turma, colunas por bimestre e cartões do diário.
//   --pdf: PDF acessível (marcado, com estrutura, idioma e marcadores). Precisa do pacote "playwright".
//   --pacote: gera HTML, flipbook, mural e PDF numa pasta, com nomes fixos.
//   --vigiar: arquivo local com um nome de aluno por linha. Se algum aparecer em qualquer texto, NADA é gerado.
// Não valida o esquema JSON (use jsonschema/ajv). Não gera arquivo se houver achado bloqueante.
import { readFileSync, writeFileSync } from "node:fs";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (a, n) => (n ? Math.round((100 * a) / n) : 0);
const dataBR = (iso) => String(iso).split("-").reverse().join("/");
const semAcento = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ETAPA = { ef1: "Ensino Fundamental I", ef2: "Ensino Fundamental II", em: "Ensino Médio", tecnico: "Ensino Técnico", graduacao: "Graduação", pos: "Pós-graduação", outro: "" };
const TIPO = { aula: "Aula", avaliacao: "Avaliação", retomada: "Retomada", projeto: "Projeto", atividade_extra: "Atividade extra", outro: "Outro" };

const SECOES_ESCOLAR = ["matriz_cobertura", "linha_do_periodo", "destaques", "avaliacoes", "evolucao", "reflexao"];
/** Perfis: mudam as seções padrão, o tom dos títulos e quantas práticas em destaque aparecem por turma. */
export const PERFIS = {
  escolar: { rotulo: "Portfólio escolar", destinatario: "direcao", secoes: SECOES_ESCOLAR, maxDestaques: Infinity, tituloDestaques: "Em destaque" },
  processo_seletivo: { rotulo: "Processo seletivo", destinatario: "banca", secoes: ["trajetoria", "competencias", "destaques", "evolucao", "reflexao"], maxDestaques: 3, tituloDestaques: "Práticas selecionadas" },
  pos_graduacao: { rotulo: "Pós-graduação", destinatario: "programa_pos", secoes: ["fundamentacao", "trajetoria", "destaques", "avaliacoes", "evolucao", "reflexao"], maxDestaques: Infinity, tituloDestaques: "Registros de prática analisados" },
};
const perfilDe = (cfg) => (PERFIS[cfg.perfil] ? cfg.perfil : "escolar");
/** Perfis para fora da escola sempre exigem rostos borrados, mesmo que a configuração diga o contrário. */
const exigirRostos = (cfg) => perfilDe(cfg) !== "escolar" || cfg.privacidade?.exigir_rostos_borrados !== false;
/**
 * Regra única de privacidade da foto (P01), compartilhada entre verificar()
 * e as saídas que embutem imagem. Foto com rosto só passa com rostos
 * borrados ou, quando o perfil não exige borrão, com autorização registrada.
 * Sem rosto, passa. O mural mostra todas as entradas, não só destaques,
 * então ele filtra por esta regra mesmo quando o P01 é só aviso.
 */
/**
 * Texto da biblioteca StPageFlip embutido no pacote do site pelo build
 * (tools/build-v2-umd.js injeta o conteúdo de assets/vendor/page-flip).
 * Na fonte fica vazio: o CLI lê o arquivo vendor direto. Com a biblioteca
 * embutida, o botão de baixar o flipbook funciona também abrindo o
 * aplicativo do disco, sem buscar nada pela rede.
 */
export const libPageFlip = "";

const fotoPassaPrivacidade = (ev, exigir) =>
  !(ev.tipo === "foto" && ev.contem_rosto) ||
  ev.rostos_borrados === true ||
  (!exigir && ev.autorizacao_imagem === "registrada");

const CFG_PADRAO = (d, perfil = "escolar") => {
  const pf = PERFIS[perfil] ? perfil : "escolar";
  return {
    schema_versao: "portfolio.1", perfil: pf, titulo: `${pf === "escolar" ? "Portfólio docente" : "Portfólio docente: " + PERFIS[pf].rotulo.toLowerCase()} ${d.ano_letivo}`, destinatario: PERFIS[pf].destinatario,
    periodos_ids: d.periodos.map((p) => p.id), privacidade: { exigir_rostos_borrados: true },
    secoes: [...PERFIS[pf].secoes],
  };
};

function contexto(d, cfg) {
  const periodos = d.periodos.filter((p) => cfg.periodos_ids.includes(p.id));
  const periodoDe = (data) => d.periodos.find((p) => data >= p.inicio && data <= p.fim)?.id;
  const pid = (e) => e.periodo_id ?? periodoDe(e.data);
  const turmas = d.turmas.filter((t) => !cfg.turmas_ids?.length || cfg.turmas_ids.includes(t.id));
  const idsPer = new Set(periodos.map((p) => p.id));
  const entradas = d.entradas.filter((e) => idsPer.has(pid(e)) && turmas.some((t) => t.id === e.turma_id)).sort((a, b) => a.data.localeCompare(b.data));
  const avals = (d.avaliacoes ?? []).filter((a) => idsPer.has(periodoDe(a.data)) && turmas.some((t) => t.id === a.turma_id)).sort((a, b) => a.data.localeCompare(b.data));
  return { periodos, periodoDe, pid, turmas, entradas, avals, idsPer, catalogo: new Map(d.habilidades.map((h) => [h.codigo, h])) };
}

export function verificar(d, cfg, vigiar = []) {
  const out = [];
  const add = (nivel, regra, onde, msg) => out.push({ nivel, regra, onde, msg });
  const c = contexto(d, cfg);
  const incluidas = new Set(c.entradas.map((e) => e.id));
  const exigir = exigirRostos(cfg);
  const perfil = perfilDe(cfg);
  const secoesSel = new Set(cfg.secoes ?? PERFIS[perfil].secoes);

  // P05 ids e referências
  for (const [nome, arr] of Object.entries({ turmas: d.turmas, periodos: d.periodos, entradas: d.entradas, avaliacoes: d.avaliacoes ?? [] })) {
    const vistos = new Set();
    for (const x of arr) { if (vistos.has(x.id)) add("bloqueante", "P05", `${nome}.${x.id}`, "id duplicado."); vistos.add(x.id); }
  }
  const turmaIds = new Set(d.turmas.map((t) => t.id)), perIds = new Set(d.periodos.map((p) => p.id)), avIds = new Set((d.avaliacoes ?? []).map((a) => a.id));
  for (const e of d.entradas) {
    if (!turmaIds.has(e.turma_id)) add("bloqueante", "P05", `entradas.${e.id}`, `turma "${e.turma_id}" não existe.`);
    if (e.periodo_id && !perIds.has(e.periodo_id)) add("bloqueante", "P05", `entradas.${e.id}`, `período "${e.periodo_id}" não existe.`);
    if (e.avaliacao_id && !avIds.has(e.avaliacao_id)) add("bloqueante", "P05", `entradas.${e.id}`, `avaliação "${e.avaliacao_id}" não existe.`);
    const per = d.periodos.find((p) => p.id === e.periodo_id);
    if (per && (e.data < per.inicio || e.data > per.fim)) add("aviso", "P08", `entradas.${e.id}`, `data ${dataBR(e.data)} fora do ${per.nome}.`);
  }

  // P03 / P02 habilidades
  const usados = new Map();
  const usa = (cod, onde) => { if (!usados.has(cod)) usados.set(cod, onde); };
  for (const e of d.entradas) for (const h of e.habilidades ?? []) usa(h, `entradas.${e.id}`);
  for (const a of d.avaliacoes ?? []) for (const i of a.itens) usa(i.habilidade, `avaliacoes.${a.id}`);
  for (const t of d.turmas) for (const p of t.habilidades_previstas ?? []) for (const h of p.codigos) usa(h, `turmas.${t.id}`);
  for (const [cod, onde] of usados) {
    const h = c.catalogo.get(cod);
    if (!h) add("bloqueante", "P03", onde, `código "${cod}" não está no catálogo de habilidades.`);
    else if (!h.verificado) add("aviso", "P02", `habilidades.${cod}`, "código ainda não conferido no documento oficial (aparece como \"a conferir\").");
  }

  // P01 rostos, P04, P06, P10 por entrada
  for (const e of d.entradas) {
    const dentro = incluidas.has(e.id);
    for (const ev of e.evidencias ?? []) {
      if (ev.tipo === "foto" && ev.contem_rosto && !fotoPassaPrivacidade(ev, exigir)) {
        add(dentro && e.destaque ? "bloqueante" : "aviso", "P01", `entradas.${e.id}.${ev.id}`, `foto com rosto sem tratamento (${exigir ? "exige rostos borrados" : "exige borrar ou autorização registrada"}).`);
      }
    }
    if (dentro && e.tipo === "aula" && !(e.habilidades?.length)) add("aviso", "P04", `entradas.${e.id}`, "aula sem habilidade: não entra na matriz de cobertura.");
    if (dentro && e.redacao_ia?.usada && !e.redacao_ia.revisada_pelo_professor) add("bloqueante", "P06", `entradas.${e.id}`, "texto redigido com IA ainda não revisado pelo professor.");
    if (dentro && e.destaque && !(e.evidencias?.length)) add("aviso", "P10", `entradas.${e.id}`, "entrada em destaque sem evidência.");
  }

  // P07 contagens
  for (const a of d.avaliacoes ?? []) {
    for (const [i, it] of a.itens.entries()) {
      const onde = `avaliacoes.${a.id}.itens[${i}]`;
      if (it.n > a.n_participantes) add("bloqueante", "P07", onde, `n (${it.n}) maior que n_participantes (${a.n_participantes}).`);
      if (it.acertos > it.n) add("bloqueante", "P07", onde, `acertos (${it.acertos}) maior que n (${it.n}).`);
      const soma = (it.erros_tipicos ?? []).reduce((t, x) => t + x.contagem, 0);
      if (soma > it.n - it.acertos) add("bloqueante", "P07", onde, `erros típicos somam ${soma}, mas só há ${it.n - it.acertos} resposta(s) incorreta(s).`);
    }
  }

  // P11 a P14 perfis (competências, reflexão, conteúdo do perfil, privacidade)
  const ids = new Map(d.entradas.map((e) => [e.id, e]));
  for (const [i, comp] of (cfg.competencias ?? []).entries()) {
    const onde = `portfolio.competencias[${i}]`;
    if (!(comp.entradas_ids ?? []).length) add("aviso", "P11", onde, `competência "${comp.nome}" sem nenhum registro do diário como evidência.`);
    for (const id of comp.entradas_ids ?? []) {
      if (!ids.has(id)) add("bloqueante", "P11", onde, `registro "${id}" não existe no diário.`);
      else if (!incluidas.has(id)) add("aviso", "P11", onde, `registro "${id}" está fora dos períodos ou das turmas escolhidos e não aparecerá no portfólio.`);
    }
  }
  if (perfil === "pos_graduacao") for (const e of c.entradas) if (e.destaque && !e.reflexao) add("aviso", "P12", `entradas.${e.id}`, "o perfil de pós-graduação pede reflexão em cada prática em destaque.");
  if (perfil !== "escolar") {
    if (!cfg.apresentacao) add("aviso", "P13", "portfolio.apresentacao", "perfil externo sem apresentação: quem avalia não conhece você pelo diário.");
    const pp = cfg.perfil_profissional ?? {};
    if (secoesSel.has("trajetoria") && !["formacao", "atuacao", "cursos", "producao"].some((k) => pp[k]?.length)) add("aviso", "P13", "portfolio.perfil_profissional", "seção de trajetória selecionada, mas sem formação, atuação, cursos ou produção.");
    if (secoesSel.has("competencias") && !(cfg.competencias ?? []).length) add("aviso", "P13", "portfolio.competencias", "seção de competências selecionada, mas nenhuma competência foi descrita.");
    if (secoesSel.has("fundamentacao") && !(cfg.fundamentacao?.questao || cfg.fundamentacao?.texto)) add("aviso", "P13", "portfolio.fundamentacao", "seção de fundamentação selecionada, mas sem questão ou texto.");
    if (cfg.privacidade?.exigir_rostos_borrados === false) add("aviso", "P14", "portfolio.privacidade", "perfil para fora da escola sempre exige rostos borrados; o valor false foi ignorado.");
  }

  // P09 nomes vigiados (varre todos os textos; não imprime o contexto)
  const termos = vigiar.map(semAcento).filter(Boolean);
  if (termos.length) {
    const andar = (o, caminho) => {
      if (typeof o === "string") { const s = semAcento(o); for (const t of termos) if (s.includes(t)) add("bloqueante", "P09", caminho, "contém um nome da lista de vigilância."); }
      else if (Array.isArray(o)) o.forEach((x, i) => andar(x, `${caminho}[${i}]`));
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) andar(v, caminho ? `${caminho}.${k}` : k);
    };
    andar(d, ""); andar(cfg, "portfolio");
  }
  return out;
}

export function matriz(d, cfg) {
  const c = contexto(d, cfg);
  return c.turmas.map((t) => {
    const prev = new Map(c.periodos.map((p) => [p.id, new Set((t.habilidades_previstas ?? []).find((x) => x.periodo_id === p.id)?.codigos ?? [])]));
    const temPrev = [...prev.values()].some((s) => s.size);
    const eT = c.entradas.filter((e) => e.turma_id === t.id), aT = c.avals.filter((a) => a.turma_id === t.id);
    const codigos = [];
    const mais = (x) => { if (!codigos.includes(x)) codigos.push(x); };
    for (const p of c.periodos) prev.get(p.id).forEach(mais);
    for (const e of eT) (e.habilidades ?? []).forEach(mais);
    for (const a of aT) a.itens.forEach((i) => mais(i.habilidade));
    const linhas = codigos.map((cod) => ({
      codigo: cod, hab: c.catalogo.get(cod),
      celulas: c.periodos.map((p) => {
        const n = eT.filter((e) => c.pid(e) === p.id && (e.habilidades ?? []).includes(cod)).length;
        const av = aT.some((a) => c.periodoDe(a.data) === p.id && a.itens.some((i) => i.habilidade === cod));
        const prevista = prev.get(p.id).has(cod);
        const estado = n > 0 || av ? (temPrev && !prevista ? "extra" : "ok") : prevista ? "lacuna" : "vazio";
        return { n, av, estado };
      }),
    }));
    return { turma: t, periodos: c.periodos, linhas, temPrev };
  });
}

function evolucao(d, cfg, turmaId) {
  const c = contexto(d, cfg);
  const mapa = new Map();
  for (const a of c.avals.filter((x) => x.turma_id === turmaId)) {
    const porHab = new Map();
    for (const it of a.itens) { const r = porHab.get(it.habilidade) ?? { acertos: 0, n: 0 }; r.acertos += it.acertos; r.n += it.n; porHab.set(it.habilidade, r); }
    for (const [h, r] of porHab) { if (!mapa.has(h)) mapa.set(h, []); mapa.get(h).push({ data: a.data, ...r }); }
  }
  return mapa;
}

const CSS = `
@page{size:A4;margin:15mm}
*{box-sizing:border-box}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1b2430;font-size:11pt;line-height:1.45;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{page-break-after:always;padding:0}
.pg:last-child{page-break-after:auto}
h1{font-size:26pt;color:#1d3557;margin:0 0 4px}
h2{font-size:15pt;color:#1d3557;border-bottom:2px solid #2a9d8f;padding-bottom:4px;margin:0 0 10px}
h3{font-size:12pt;color:#1d3557;margin:14px 0 6px;break-after:avoid;page-break-after:avoid}
.bloco{break-inside:avoid;page-break-inside:avoid}
tr{break-inside:avoid;page-break-inside:avoid}
section.pg.capa{display:flex;flex-direction:column;justify-content:center;min-height:255mm;background:linear-gradient(150deg,#14264f,#1d3a73);color:#fff;border-left:12px solid #f7b500;padding:24px;border-radius:6px}
.capa h1{color:#fff}
.capa .sub{color:#f7b500}
.capa .meta{color:#cfdaee;overflow-wrap:anywhere;line-height:1.7}
section.pg.contracapa{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;min-height:255mm;background:linear-gradient(150deg,#1d3a73,#14264f);color:#fff;border-right:12px solid #f7b500;padding:24px;border-radius:6px}
.contracapa .selo-capa{background:#f7b500;color:#14264f;font-weight:700;font-size:9pt;letter-spacing:.08em;text-transform:uppercase;border-radius:999px;padding:5px 14px;margin-bottom:20px}
.contracapa h2{color:#fff;border:0;font-size:20pt;margin:0 0 10px}
.contracapa .meta{color:#cfdaee;overflow-wrap:anywhere;line-height:1.7}
.contracapa .fecho{color:#f7b500;font-size:12pt;margin:22px 0 6px}
.sub{font-size:13pt;color:#4a5a6a;margin-bottom:22px}
.meta{color:#4a5a6a;font-size:10.5pt}
table{border-collapse:collapse;width:100%;font-size:9.5pt;margin:6px 0}
th,td{border:1px solid #c9d3dc;padding:4px 6px;text-align:left;vertical-align:top}
th{background:#eef3f7}
td.c{text-align:center}
.ok{background:#e3f4ea}.lacuna{background:#fde8e8;color:#8a2b2b}.extra{background:#eef0ff}.vazio{color:#9aa5b0;text-align:center}
.aconf{font-size:8pt;background:#fff3cd;border:1px solid #e6c65c;border-radius:3px;padding:0 3px;margin-left:4px;white-space:nowrap}
.card{border:1px solid #c9d3dc;border-radius:6px;padding:8px 10px;margin:8px 0;break-inside:avoid;page-break-inside:avoid}
.card .t{font-weight:700;color:#1d3557}
.ev{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.ph{flex:1 1 150px;min-height:70px;border:1.5px dashed #9aa5b0;border-radius:4px;padding:6px;font-size:9pt;color:#4a5a6a;background:#f8fafc}
.ev img{max-width:100%;max-height:60mm;border-radius:4px}
.nota{font-size:9pt;color:#4a5a6a;margin-top:4px}
.refl{background:#f4f8fb;border-left:4px solid #2a9d8f;padding:6px 10px;margin:6px 0}
ul{margin:4px 0 4px 18px;padding:0}
.sobre{font-size:9.5pt;border:1px solid #c9d3dc;border-radius:6px;padding:8px 12px;background:#fafbfc}
`;

export function montarCorpo(d, cfg) {
  const c = contexto(d, cfg);
  const exigir = exigirRostos(cfg);
  const perfil = perfilDe(cfg);
  const PF = PERFIS[perfil];
  const secoes = new Set(cfg.secoes ?? PF.secoes);
  const badge = (h) => (h && !h.verificado ? `<span class="aconf">a conferir</span>` : "");
  const codHtml = (cod) => `${esc(cod)}${badge(c.catalogo.get(cod))}`;
  const periodoTxt = c.periodos.map((p) => p.nome).join(" e ");
  const partes = [];

  partes.push(`<section class="pg capa"><h1>${esc(cfg.titulo)}</h1>${cfg.subtitulo ? `<div class="sub">${esc(cfg.subtitulo)}</div>` : ""}
    <div class="meta">${perfil === "escolar" ? "" : `<b>${esc(PF.rotulo)}</b><br>`}${esc(d.professor?.nome ?? "")}${d.professor?.escola ? ` · ${esc(d.professor.escola)}` : ""}<br>Ano letivo ${esc(d.ano_letivo)} · ${esc(periodoTxt)}<br>${c.turmas.map((t) => esc(t.nome)).join(" · ")}</div></section>`);

  const resumo = [];
  if (cfg.apresentacao) resumo.push(`<h2>Apresentação</h2><p>${esc(cfg.apresentacao)}</p><p class="nota">Os dados abaixo vêm do diário de aula. As contagens de avaliações são agregadas por item, sem identificar estudantes.</p>`);

  const lista = (rot, arr) => (arr?.length ? `<h3>${rot}</h3><ul>${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
  if (secoes.has("fundamentacao") && (cfg.fundamentacao?.questao || cfg.fundamentacao?.texto || cfg.fundamentacao?.referencias?.length)) {
    const f = cfg.fundamentacao;
    resumo.push(`<h2>Fundamentação</h2>${f.questao ? `<div class="refl"><b>Questão que orienta a prática:</b> ${esc(f.questao)}</div>` : ""}${f.texto ? `<p>${esc(f.texto)}</p>` : ""}${lista("Referências informadas pelo autor", f.referencias)}
      <p class="nota">As referências foram escritas por você. O MathLab não cria nem confere citações: revise segundo a ABNT antes de enviar.</p>`);
  }
  if (secoes.has("trajetoria")) {
    const pp = cfg.perfil_profissional ?? {};
    const tem = ["formacao", "atuacao", "cursos", "producao"].some((k) => pp[k]?.length);
    if (tem) resumo.push(`<h2>Trajetória profissional</h2>${lista("Formação", pp.formacao)}${lista("Atuação", pp.atuacao)}${lista("Cursos e formação continuada", pp.cursos)}${lista("Produção e participações", pp.producao)}`);
  }
  if (secoes.has("competencias") && (cfg.competencias ?? []).length) {
    const porId = new Map(c.entradas.map((e) => [e.id, e]));
    const turmaNome = (id) => d.turmas.find((t) => t.id === id)?.nome ?? "";
    resumo.push(`<h2>Competências e evidências</h2>${cfg.competencias.map((comp) => {
      const es = (comp.entradas_ids ?? []).map((id) => porId.get(id)).filter(Boolean);
      return `<div class="card"><div class="t">${esc(comp.nome)}</div>${comp.descricao ? `<div>${esc(comp.descricao)}</div>` : ""}
        ${es.length ? `<ul>${es.map((e) => `<li>${dataBR(e.data)} · ${esc(turmaNome(e.turma_id))} · ${esc(e.tema)}${e.resumo ? `: ${esc(e.resumo)}` : ""}${(e.evidencias ?? []).length ? ` <span class="nota">(${e.evidencias.length} evidência(s))</span>` : ""}</li>`).join("")}</ul>` : `<div class="nota">Sem registro do diário ligado a esta competência.</div>`}</div>`;
    }).join("")}`);
  }
  if (secoes.has("matriz_cobertura")) {
    const blocos = matriz(d, cfg).map((m) => `<h3>${esc(m.turma.nome)}, ${esc(m.turma.componente)}${ETAPA[m.turma.etapa] ? ` (${esc(ETAPA[m.turma.etapa])})` : ""}</h3>
      <table><tr><th>Habilidade</th>${m.periodos.map((p) => `<th>${esc(p.nome)}</th>`).join("")}</tr>
      ${m.linhas.map((l) => `<tr><td>${codHtml(l.codigo)}${l.hab?.descricao ? `<br><span class="nota">${esc(l.hab.descricao)}</span>` : ""}</td>${l.celulas.map((x) => `<td class="c ${x.estado}">${x.estado === "lacuna" ? "lacuna" : x.estado === "vazio" ? "—" : `${x.n} reg.${x.av ? " · aval." : ""}${x.estado === "extra" ? " (não prevista)" : ""}`}</td>`).join("")}</tr>`).join("")}</table>`).join("");
    resumo.push(`<h2>Cobertura curricular</h2>${blocos}
      <p class="nota"><b>Como ler:</b> "reg." = registros no diário que trabalharam a habilidade; "aval." = houve avaliação dela no período; "lacuna" = prevista no planejamento e sem registro. Baseado nos registros: uma lacuna pode ser aula dada e não registrada.</p>`);
  }

  if (secoes.has("evolucao")) {
    const linhas = c.turmas.map((t) => [t, [...evolucao(d, cfg, t.id)].filter(([, v]) => v.length >= 2)]).filter(([, ev]) => ev.length);
    if (linhas.length) resumo.push(`<h2>Evolução por habilidade</h2>${linhas.map(([t, ev]) => `<div class="bloco"><h3>${esc(t.nome)}</h3><table><tr><th>Habilidade</th><th>Percentual de acerto nos itens, por avaliação</th></tr>${ev.map(([cod, v]) => `<tr><td>${codHtml(cod)}</td><td>${v.map((x) => `${pct(x.acertos, x.n)}% (${x.acertos}/${x.n}) em ${dataBR(x.data)}`).join(" → ")}</td></tr>`).join("")}</table></div>`).join("")}
      <p class="nota">Compara itens de provas diferentes: indica tendência, não é medida rigorosa de aprendizagem. Contagens de respostas, sem identificar estudantes.</p>`);
  }
  if (resumo.length) partes.push(`<section class="pg">${resumo.join("\n")}</section>`);

  for (const t of c.turmas) {
    const eT = c.entradas.filter((e) => e.turma_id === t.id);
    const aT = c.avals.filter((a) => a.turma_id === t.id);
    let h = `<section class="pg"><h2>${esc(t.nome)}, ${esc(t.componente)}</h2>`;
    if (secoes.has("linha_do_periodo")) {
      h += `<h3>Linha do período</h3><table><tr><th>Data</th><th>Tipo</th><th>Tema</th><th>Habilidades</th></tr>${eT.map((e) => `<tr><td>${dataBR(e.data)}</td><td>${esc(TIPO[e.tipo])}</td><td>${esc(e.tema)}</td><td>${(e.habilidades ?? []).map(codHtml).join("<br>")}</td></tr>`).join("")}</table>`;
    }
    if (secoes.has("destaques")) {
      const todos = eT.filter((e) => e.destaque), ds = todos.slice(0, PF.maxDestaques);
      if (ds.length) h += `<h3>${PF.tituloDestaques}</h3>${todos.length > ds.length ? `<p class="nota">Mostrando ${ds.length} de ${todos.length} práticas em destaque desta turma.</p>` : ""}${ds.map((e) => `<div class="card"><div class="t">${dataBR(e.data)} · ${esc(e.tema)}</div>${e.resumo ? `<div>${esc(e.resumo)}</div>` : ""}
        <div class="nota">${(e.habilidades ?? []).map(codHtml).join(" · ")}</div>
        ${(e.evidencias ?? []).length ? `<div class="ev">${e.evidencias.map((ev) => (typeof ev.dataurl === "string" && /^data:image\//i.test(ev.dataurl) && fotoPassaPrivacidade(ev, exigir)) ? `<figure style="margin:0"><img src="${esc(ev.dataurl)}" alt="${esc(ev.descricao)}"><figcaption class="nota">${esc(ev.descricao)}</figcaption></figure>` : `<div class="ph"><b>${esc(ev.tipo === "foto" ? `Foto (${ev.conteudo})` : ev.tipo)}</b><br>${esc(ev.descricao)}${ev.contem_rosto ? `<br><i>${ev.rostos_borrados ? "rostos borrados" : exigir ? "" : "autorização registrada"}</i>` : ""}</div>`).join("")}</div>` : ""}
        ${e.reflexao ? `<div class="refl"><b>Reflexão:</b> ${esc(e.reflexao)}</div>` : ""}</div>`).join("")}`;
    }
    if (secoes.has("avaliacoes") && aT.length) {
      h += `<h3>Avaliações e o que mostraram</h3>${aT.map((a) => `<div class="card"><div class="t">${dataBR(a.data)} · ${esc(a.instrumento)} · ${a.n_participantes} participantes</div>
        <table><tr><th>Item</th><th>Habilidade</th><th>Acerto</th><th>Erro mais frequente</th></tr>${a.itens.map((i) => { const top = [...(i.erros_tipicos ?? [])].sort((x, y) => y.contagem - x.contagem)[0]; return `<tr><td>${esc(i.item)}</td><td>${codHtml(i.habilidade)}</td><td class="c">${pct(i.acertos, i.n)}% (${i.acertos}/${i.n})</td><td>${top ? `${esc(top.descricao)} (${top.contagem})` : "—"}</td></tr>`; }).join("")}</table>
        ${a.intervencao ? `<div class="refl"><b>O que foi feito depois:</b> ${esc(a.intervencao)}</div>` : ""}</div>`).join("")}`;
    }
    partes.push(h + "</section>");
  }

  let refl = "";
  if (secoes.has("reflexao") && (cfg.reflexao_geral || cfg.proximos_passos?.length)) {
    refl = `<h2>Reflexão e próximos passos</h2>${cfg.reflexao_geral ? `<div class="refl">${esc(cfg.reflexao_geral)}</div>` : ""}${cfg.proximos_passos?.length ? `<h3>Próximos passos</h3><ul>${cfg.proximos_passos.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}`;
  }

  const aConf = [...new Set([...c.entradas.flatMap((e) => e.habilidades ?? []), ...c.avals.flatMap((a) => a.itens.map((i) => i.habilidade))])].filter((x) => c.catalogo.get(x) && !c.catalogo.get(x).verificado);
  partes.push(`<section class="pg">${refl}<h2>Sobre este portfólio</h2><div class="sobre"><ul>
    <li>Gerado a partir do diário de aula do próprio professor; nada foi acrescentado por terceiros.</li>
    <li>Não contém nomes de estudantes. As avaliações aparecem como contagens por item.</li>
    <li>Fotos: ${exigir ? "só entram fotos sem rosto ou com rostos borrados." : "fotos com rosto só entram se borradas ou com autorização registrada."}</li>
    <li>Habilidades ainda não conferidas no documento oficial: ${aConf.length ? aConf.map(esc).join("; ") : "nenhuma"}.</li>
    <li>A matriz de cobertura reflete o que foi registrado, não necessariamente tudo o que foi trabalhado.</li>${perfil === "processo_seletivo" ? `<li>Seleção de até ${PF.maxDestaques} práticas por turma; o diário completo permanece com o autor.</li>` : ""}${perfil === "pos_graduacao" ? `<li>A fundamentação e as referências são do autor; o MathLab não cria citações.</li>` : ""}</ul></div></section>`);

  partes.push(`<section class="pg contracapa"><span class="selo-capa">MathLab Aulas Visuais</span><h2>${esc(cfg.titulo)}</h2>
    <div class="meta">${esc(d.professor?.nome ?? "")}${d.professor?.escola ? ` · ${esc(d.professor.escola)}` : ""}<br>Ano letivo ${esc(d.ano_letivo)} · ${esc(periodoTxt)}<br>${c.turmas.map((t) => esc(t.nome)).join(" · ")}</div>
    <p class="fecho">Registro, evidência e reflexão, turma a turma.</p>
    <div class="meta">Portfólio gerado a partir do diário de aula do próprio professor.</div></section>`);

  return partes.join("\n");
}

const comEscopo = (h) => h.replace(/<th>/g, '<th scope="col">');

export function montarHtml(d, cfg) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cfg.titulo)}</title><style>${CSS}</style></head><body><main>${comEscopo(montarCorpo(d, cfg))}</main></body></html>`;
}

// ---- Flipbook (StPageFlip) ----
// Roda no navegador: lê a versão corrida (#linear), divide em páginas do tamanho da janela e liga o StPageFlip.
// Sem JavaScript, ou se a biblioteca falhar, a pessoa continua vendo a versão corrida, que é o documento completo.
function paginadorNoNavegador() {
  var raiz = document.documentElement;
  var linear = document.getElementById("linear");
  var app = document.getElementById("app");
  var livro = document.getElementById("livro");
  var ind = document.getElementById("indicador");
  var btnPrev = document.getElementById("prev"), btnNext = document.getElementById("next"), btnModo = document.getElementById("modo");
  var btnPrimeira = document.getElementById("primeira"), btnUltima = document.getElementById("ultima");
  var btnIndice = document.getElementById("btn-indice"), btnMinis = document.getElementById("btn-miniaturas"), btnIr = document.getElementById("btn-ir");
  var painelIndice = document.getElementById("indice"), painelMinis = document.getElementById("miniaturas");
  var formIr = document.getElementById("form-ir"), campoPagina = document.getElementById("campo-pagina");
  var deslize = document.getElementById("deslize"), progresso = document.getElementById("progresso-barra");
  var btnZoomMenos = document.getElementById("zoom-menos"), btnZoomMais = document.getElementById("zoom-mais"), rotuloZoom = document.getElementById("zoom-rotulo");
  var btnTela = document.getElementById("btn-tela-cheia");
  if (!window.St || !linear || !livro) return;
  var reduzir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var flip = null, total = 0, ativo = false;
  var paginasAtuais = [], nomesSecao = [], inicioSecao = [], secaoDaPagina = [];
  var paginaAtual = 0, minisMontadas = false;
  // Zoom de leitura: níveis de fonte com repaginação. Pinça fica fora de
  // propósito: ela conflita com o gesto de folhear do StPageFlip.
  var NIVEIS_ZOOM = [0.85, 1, 1.15, 1.3, 1.5], zoomIdx = 1;

  function medidas() {
    var w = Math.max(280, Math.min(window.innerWidth - 24, 1500));
    var h = Math.max(380, window.innerHeight - (window.innerWidth <= 640 ? 235 : 190));
    var doisLados = w >= 900;
    var pw = doisLados ? Math.floor(w / 2) : w;
    var ph = Math.floor(pw * 1.414);
    if (ph > h) { ph = h; pw = Math.floor(ph / 1.414); }
    return { pw: pw, ph: ph, doisLados: doisLados };
  }
  function vars(el, m) { el.style.setProperty("--fs", (Math.max(8.5, Math.min(13, m.pw / 52)) * NIVEIS_ZOOM[zoomIdx]) + "px"); el.style.setProperty("--pad", Math.round(m.pw * 0.07) + "px"); }
  function novaPagina(m, secao) {
    var p = document.createElement("div");
    p.className = "fp";
    var i = document.createElement("div"); i.className = "fpi"; vars(i, m); p.appendChild(i);
    if (secao !== undefined) p.setAttribute("data-secao", secao);
    return p;
  }
  function cabe(p) { return p.scrollHeight <= p.clientHeight + 1; }
  function nomeDaSecao(sec, si) {
    if (sec.classList.contains("capa")) return "Capa";
    if (sec.classList.contains("contracapa")) return "Contracapa";
    var t = sec.querySelector("h2, h1");
    var nome = t ? t.textContent.replace(/\s+/g, " ").trim() : "";
    return nome || ("Seção " + (si + 1));
  }
  function paginar(m) {
    var medidor = document.createElement("div");
    medidor.className = "fpi medidor"; vars(medidor, m);
    medidor.style.width = m.pw + "px"; medidor.style.height = m.ph + "px";
    document.body.appendChild(medidor);
    var paginas = [];
    nomesSecao = []; inicioSecao = []; secaoDaPagina = [];
    var atual = null, conteudo = [], secaoCorrente = 0;
    function fecha() {
      if (conteudo.length) {
        conteudo.forEach(function (n) { atual.firstChild.appendChild(n); });
        secaoDaPagina[paginas.length] = secaoCorrente;
        paginas.push(atual);
      }
      atual = novaPagina(m, secaoCorrente); conteudo = []; medidor.innerHTML = "";
    }
    var secoes = linear.querySelectorAll(":scope > section.pg");
    secoes.forEach(function (sec, si) {
      nomesSecao[si] = nomeDaSecao(sec, si);
      // Cada seção (resumo, turma, reflexão) começa em página nova: capítulo
      // de livro, índice limpo e endereço estável por seção ao redimensionar.
      if (conteudo.length) fecha();
      secaoCorrente = si;
      atual = novaPagina(m, si); medidor.innerHTML = ""; conteudo = [];
      inicioSecao[si] = paginas.length;
      if (sec.classList.contains("capa") || sec.classList.contains("contracapa")) {
        atual.classList.add(sec.classList.contains("capa") ? "capa-fp" : "contracapa-fp");
        conteudo.push(sec.cloneNode(true));
        fecha();
        return;
      }
      function tenta(n) { medidor.appendChild(n); var ok = cabe(medidor); if (!ok) medidor.removeChild(n); return ok; }
      Array.prototype.slice.call(sec.children).forEach(function (filho) {
        var n = filho.cloneNode(true);
        if (tenta(n)) { conteudo.push(n); return; }
        // não coube: leva junto o título que ficou sozinho no fim da página
        var sozinhos = [];
        while (conteudo.length > 1 && /^H[23]$/.test(conteudo[conteudo.length - 1].tagName)) sozinhos.unshift(conteudo.pop());
        fecha();
        sozinhos.forEach(function (h) { medidor.appendChild(h); conteudo.push(h); });
        if (tenta(n)) { conteudo.push(n); return; }
        if (n.tagName === "TABLE") {
          var cab = n.rows[0], linhas = Array.prototype.slice.call(n.rows, 1);
          var t = null;
          linhas.forEach(function (l) {
            if (!t) { t = n.cloneNode(false); t.appendChild(cab.cloneNode(true)); medidor.appendChild(t); conteudo.push(t); }
            t.appendChild(l.cloneNode(true));
            if (!cabe(medidor) && t.rows.length > 2) { t.removeChild(t.lastChild); fecha(); t = null; t = n.cloneNode(false); t.appendChild(cab.cloneNode(true)); medidor.appendChild(t); conteudo.push(t); t.appendChild(l.cloneNode(true)); }
          });
        } else { n.classList.add("longo"); medidor.appendChild(n); conteudo.push(n); }
      });
      fecha();
    });
    document.body.removeChild(medidor);
    paginas.forEach(function (p, i) {
      p.classList.add(i % 2 ? "fp-impar" : "fp-par");
      if (p.querySelector(".longo")) {
        p.classList.add("tem-rola");
        var aviso = document.createElement("div");
        aviso.className = "rola-aviso"; aviso.setAttribute("aria-hidden", "true");
        aviso.textContent = "Há mais conteúdo: role dentro do bloco";
        p.appendChild(aviso);
      }
      p.setAttribute("role", "group"); p.setAttribute("aria-roledescription", "página");
      p.setAttribute("aria-label", "Página " + (i + 1) + " de " + paginas.length + ": " + (nomesSecao[secaoDaPagina[i]] || ""));
      var rod = document.createElement("div"); rod.className = "pn"; rod.setAttribute("aria-hidden", "true"); rod.textContent = (i + 1) + " / " + paginas.length; p.appendChild(rod);
    });
    return paginas;
  }
  function clampPagina(n) {
    n = parseInt(n, 10);
    if (isNaN(n)) return null;
    return Math.max(1, Math.min(total || 1, n));
  }
  function paginaDoHash() {
    // Sem clamp aqui: o total só existe depois de paginar, e o clamp
    // acontece em monta(), já com o total conhecido.
    var m = /#pagina=(\d+)/.exec(window.location.hash || "");
    return m ? parseInt(m[1], 10) : null;
  }
  function texto(i) {
    var nome = nomesSecao[secaoDaPagina[i]] || "";
    var duas = flip && flip.getOrientation && flip.getOrientation() === "landscape" && i > 0 && i + 1 < total;
    var pag = duas ? "Páginas " + (i + 1) + " e " + (i + 2) + " de " + total : "Página " + (i + 1) + " de " + total;
    return nome ? nome + " · " + pag : pag;
  }
  function atualizar(i) {
    paginaAtual = i;
    ind.textContent = texto(i);
    if (deslize) { deslize.max = total; deslize.value = i + 1; deslize.setAttribute("aria-valuetext", texto(i)); }
    if (progresso) progresso.style.width = (total ? ((i + 1) / total) * 100 : 0) + "%";
    if (btnPrimeira) btnPrimeira.disabled = i <= 0;
    if (btnPrev) btnPrev.disabled = i <= 0;
    if (btnNext) btnNext.disabled = i >= total - 1;
    if (btnUltima) btnUltima.disabled = i >= total - 1;
    if (rotuloZoom) rotuloZoom.textContent = Math.round(NIVEIS_ZOOM[zoomIdx] * 100) + "%";
    if (btnZoomMenos) btnZoomMenos.disabled = zoomIdx <= 0;
    if (btnZoomMais) btnZoomMais.disabled = zoomIdx >= NIVEIS_ZOOM.length - 1;
    // replaceState: o endereço acompanha a página sem empilhar uma entrada
    // de histórico por virada. Voltar no navegador sai do livro, como antes.
    try { window.history.replaceState(null, "", "#pagina=" + (i + 1)); } catch (e) { /* arquivo local sem histórico */ }
    Array.prototype.forEach.call(painelMinis ? painelMinis.querySelectorAll(".mini") : [], function (b, bi) {
      b.classList.toggle("atual", bi === i);
      if (bi === i) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  function irPara(n) {
    var alvo = clampPagina(n);
    if (alvo === null || !flip) return false;
    flip.flip(alvo - 1);
    return true;
  }
  function montarIndice() {
    if (!painelIndice) return;
    painelIndice.innerHTML = "";
    var titulo = document.createElement("h2"); titulo.textContent = "Índice"; painelIndice.appendChild(titulo);
    var lista = document.createElement("ol"); lista.className = "indice-lista";
    nomesSecao.forEach(function (nome, si) {
      var pagina = (inicioSecao[si] ?? 0) + 1;
      var li = document.createElement("li");
      var b = document.createElement("button"); b.type = "button"; b.className = "indice-item";
      var rot = document.createElement("span"); rot.textContent = nome;
      var num = document.createElement("span"); num.className = "indice-pagina"; num.textContent = pagina;
      b.appendChild(rot); b.appendChild(num);
      b.setAttribute("aria-label", nome + ", página " + pagina);
      b.addEventListener("click", function () { fecharPaineis(); irPara(pagina); });
      li.appendChild(b); lista.appendChild(li);
    });
    painelIndice.appendChild(lista);
  }
  function montarMiniaturas(m) {
    if (!painelMinis) return;
    painelMinis.innerHTML = "";
    var titulo = document.createElement("h2"); titulo.textContent = "Miniaturas"; painelMinis.appendChild(titulo);
    var faixa = document.createElement("div"); faixa.className = "mini-faixa";
    var largura = 84, escala = largura / m.pw;
    paginasAtuais.forEach(function (p, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "mini";
      b.setAttribute("aria-label", "Ir para a página " + (i + 1) + ": " + (nomesSecao[secaoDaPagina[i]] || ""));
      var moldura = document.createElement("span"); moldura.className = "mini-moldura";
      moldura.style.width = largura + "px"; moldura.style.height = Math.round(m.ph * escala) + "px";
      var copia = p.firstChild.cloneNode(true);
      copia.removeAttribute("id");
      copia.classList.add("mini-conteudo");
      copia.style.width = m.pw + "px"; copia.style.height = m.ph + "px";
      copia.style.transform = "scale(" + escala + ")";
      copia.setAttribute("aria-hidden", "true");
      moldura.appendChild(copia);
      var num = document.createElement("span"); num.className = "mini-num"; num.textContent = i + 1;
      b.appendChild(moldura); b.appendChild(num);
      b.addEventListener("click", function () { fecharPaineis(); irPara(i + 1); });
      faixa.appendChild(b);
    });
    painelMinis.appendChild(faixa);
    minisMontadas = true;
  }
  function fecharPaineis() {
    [painelIndice, painelMinis, formIr].forEach(function (p) { if (p) p.hidden = true; });
    [btnIndice, btnMinis, btnIr].forEach(function (b) { if (b) b.setAttribute("aria-expanded", "false"); });
  }
  function alternarPainel(painel, botao, aoAbrir) {
    var abrir = painel.hidden;
    fecharPaineis();
    if (abrir) {
      if (aoAbrir) aoAbrir();
      painel.hidden = false;
      if (botao) botao.setAttribute("aria-expanded", "true");
      var foco = painel.querySelector("button, input");
      if (foco) foco.focus();
    }
  }
  function ancoraAtual() {
    var si = secaoDaPagina[paginaAtual] ?? 0;
    return { secao: si, deslocamento: paginaAtual - (inicioSecao[si] ?? 0) };
  }
  function monta(paginaInicial) {
    if (flip) { try { flip.destroy(); } catch (e) { /* ignora */ } flip = null; }
    // O destroy do StPageFlip remove o #livro do documento. Sem recriar o
    // elemento, a repaginação (zoom, girar a tela) montaria o livro num nó
    // solto e a tela ficaria vazia, com o indicador ainda funcionando.
    if (!livro || !livro.isConnected) {
      var novo = document.createElement("div");
      novo.id = "livro";
      var ajuda = app.querySelector("p.barra");
      if (ajuda) app.insertBefore(novo, ajuda); else app.appendChild(novo);
      livro = novo;
    }
    var m = medidas();
    livro.innerHTML = "";
    paginasAtuais = paginar(m); total = paginasAtuais.length;
    paginasAtuais.forEach(function (p) { livro.appendChild(p); });
    var inicio = 1;
    if (paginaInicial && typeof paginaInicial === "object") {
      // Âncora por seção: mesma seção e mesmo deslocamento nela, mesmo que
      // a repaginação tenha mudado o número absoluto da página.
      var iniSecao = inicioSecao[paginaInicial.secao] ?? 0;
      var fimSecao = (inicioSecao[paginaInicial.secao + 1] ?? total) - 1;
      inicio = Math.max(iniSecao, Math.min(fimSecao, iniSecao + paginaInicial.deslocamento)) + 1;
    } else {
      inicio = clampPagina(paginaInicial) || 1;
    }
    flip = new window.St.PageFlip(livro, {
      width: m.pw, height: m.ph, size: "fixed", showCover: true, usePortrait: !m.doisLados, drawShadow: !reduzir, maxShadowOpacity: 0.35,
      flippingTime: reduzir ? 1 : 700, mobileScrollSupport: false, startPage: inicio - 1
    });
    flip.loadFromHTML(livro.querySelectorAll(".fp"));
    flip.on("flip", function (e) { atualizar(e.data); });
    montarIndice();
    minisMontadas = false;
    if (painelMinis && !painelMinis.hidden) montarMiniaturas(m);
    atualizar(flip.getCurrentPageIndex());
  }
  function mudarZoom(delta) {
    var novo = Math.max(0, Math.min(NIVEIS_ZOOM.length - 1, zoomIdx + delta));
    if (novo === zoomIdx || !ativo) return false;
    zoomIdx = novo;
    monta(ancoraAtual());
    var r = livro.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.5) livro.scrollIntoView({ block: "start" });
    return true;
  }
  function alternarTelaCheia() {
    try {
      if (document.fullscreenElement) { var s = document.exitFullscreen(); if (s && s.catch) s.catch(function () {}); }
      else if (app.requestFullscreen) { var r = app.requestFullscreen(); if (r && r.catch) r.catch(function () {}); }
    } catch (e) { /* navegador sem tela cheia: o livro continua utilizável */ }
  }
  function refletirTelaCheia() {
    if (!btnTela) return;
    var cheia = !!document.fullscreenElement;
    btnTela.setAttribute("aria-pressed", cheia ? "true" : "false");
    btnTela.textContent = cheia ? "Sair da tela cheia" : "Tela cheia";
  }
  function liga() {
    raiz.classList.add("flip-on"); app.hidden = false; ativo = true; btnModo.textContent = "Ler em página corrida";
    monta(paginaDoHash() || paginaAtual + 1);
  }
  function desliga() {
    fecharPaineis();
    raiz.classList.remove("flip-on"); app.hidden = true; ativo = false; btnModo.textContent = "Folhear como livro";
    if (flip) { try { flip.destroy(); } catch (e) { /* ignora */ } flip = null; }
    linear.setAttribute("tabindex", "-1"); linear.focus();
  }
  btnModo.addEventListener("click", function () { ativo ? desliga() : liga(); });
  if (btnPrev) btnPrev.addEventListener("click", function () { if (flip) flip.flipPrev(); });
  if (btnNext) btnNext.addEventListener("click", function () { if (flip) flip.flipNext(); });
  if (btnPrimeira) btnPrimeira.addEventListener("click", function () { irPara(1); });
  if (btnUltima) btnUltima.addEventListener("click", function () { irPara(total); });
  if (btnIndice) btnIndice.addEventListener("click", function () { alternarPainel(painelIndice, btnIndice); });
  if (btnMinis) btnMinis.addEventListener("click", function () {
    alternarPainel(painelMinis, btnMinis, function () { if (!minisMontadas) montarMiniaturas(medidas()); atualizar(paginaAtual); });
  });
  if (btnZoomMenos) btnZoomMenos.addEventListener("click", function () { mudarZoom(-1); });
  if (btnZoomMais) btnZoomMais.addEventListener("click", function () { mudarZoom(1); });
  if (btnTela) btnTela.addEventListener("click", alternarTelaCheia);
  document.addEventListener("fullscreenchange", refletirTelaCheia);
  if (btnIr) btnIr.addEventListener("click", function () {
    alternarPainel(formIr, btnIr, function () { if (campoPagina) campoPagina.value = paginaAtual + 1; });
  });
  if (formIr) formIr.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (irPara(campoPagina.value)) fecharPaineis();
    else campoPagina.focus();
  });
  if (deslize) {
    deslize.addEventListener("input", function () { ind.textContent = texto(clampPagina(deslize.value) - 1); });
    deslize.addEventListener("change", function () { irPara(deslize.value); });
  }
  document.addEventListener("keydown", function (ev) {
    if (!ativo || !flip) return;
    if (ev.key === "Escape") { fecharPaineis(); return; }
    var t = ev.target && ev.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
    if (ev.key === "ArrowRight" || ev.key === "PageDown") { flip.flipNext(); ev.preventDefault(); }
    else if (ev.key === "ArrowLeft" || ev.key === "PageUp") { flip.flipPrev(); ev.preventDefault(); }
    else if (ev.key === "Home") { irPara(1); ev.preventDefault(); }
    else if (ev.key === "End") { irPara(total); ev.preventDefault(); }
    else if (ev.key === "+" || ev.key === "=") { mudarZoom(1); ev.preventDefault(); }
    else if (ev.key === "-") { mudarZoom(-1); ev.preventDefault(); }
  });
  var tempo = null;
  window.addEventListener("resize", function () {
    if (!ativo) return;
    var ancora = ancoraAtual();
    clearTimeout(tempo);
    tempo = setTimeout(function () { monta(ancora); }, 250);
  });
  app.hidden = true;
  btnModo.hidden = false;
  btnModo.textContent = "Folhear como livro";
  window.__flipbook = {
    liga: liga, desliga: desliga,
    total: function () { return total; },
    flip: function () { return flip; },
    irPara: irPara,
    pagina: function () { return paginaAtual + 1; },
    secoes: function () { return nomesSecao.map(function (nome, si) { return { nome: nome, pagina: (inicioSecao[si] ?? 0) + 1 }; }); },
    zoom: function () { return NIVEIS_ZOOM[zoomIdx]; },
    mudarZoom: mudarZoom,
  };
  liga();
}

const CSS_FLIP = `
html.flip-on #linear{display:none}
#app{background:#14264f;min-height:100vh;padding:8px 12px 16px;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:hidden;position:relative}
#app[hidden]{display:none}
.barra{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin:6px 0 10px}
.barra button,#modo{font:inherit;font-size:14px;background:#f7b500;color:#14264f;border:0;border-radius:8px;padding:9px 12px;cursor:pointer;min-height:40px}
.barra button:disabled{opacity:.45;cursor:default}
.barra button:focus-visible,#modo:focus-visible,.indice-item:focus-visible,.mini:focus-visible{outline:3px solid #fff;outline-offset:2px}
.barra button:hover:not(:disabled),#modo:hover{background:#ffd34d}
#indicador{min-width:12em;max-width:100%;text-align:center;font-size:14px;flex:1 1 12em}
#progresso{height:5px;background:#ffffff33;border-radius:99px;overflow:hidden;max-width:900px;margin:0 auto 10px}
#progresso-barra{height:100%;width:0;background:#f7b500;transition:width .3s}
#deslize{flex:1 1 220px;max-width:520px;accent-color:#f7b500;min-height:32px}
#form-ir{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin:0 auto 10px}
#form-ir[hidden]{display:none}
#form-ir label{font-size:14px}
#campo-pagina{font:inherit;font-size:15px;width:6em;padding:8px;border-radius:8px;border:2px solid #f7b500}
#form-ir button{font:inherit;font-size:14px;background:#f7b500;color:#14264f;border:0;border-radius:8px;padding:9px 14px;cursor:pointer;min-height:40px}
.painel{position:absolute;left:12px;right:12px;top:118px;z-index:30;max-width:430px;margin:0 auto;background:#fff;color:#1b2430;border-radius:14px;box-shadow:0 14px 44px #0009;padding:14px;max-height:72vh;overflow:auto}
.painel[hidden]{display:none}
.painel h2{margin:0 0 10px;font-size:17px;color:#14264f;border:0}
.indice-lista{list-style:none;margin:0;padding:0}
.indice-item{display:flex;justify-content:space-between;gap:14px;width:100%;text-align:left;font:inherit;font-size:15px;line-height:1.35;background:#eef3fb;color:#14264f;border:1px solid #d9e0ea;border-radius:10px;padding:11px 12px;margin:0 0 8px;cursor:pointer;min-height:44px}
.indice-item:hover{background:#dfe9f8}
.indice-pagina{font-weight:700;background:#f7b500;border-radius:99px;padding:1px 9px;height:fit-content}
#miniaturas{max-width:760px}
.mini-faixa{display:flex;gap:10px;overflow-x:auto;padding:4px 2px 10px}
.mini{flex:0 0 auto;background:#eef3fb;border:2px solid #d9e0ea;border-radius:10px;padding:6px;cursor:pointer;font:inherit}
.mini.atual{border-color:#f7b500;background:#fff6dd}
.mini-moldura{display:block;position:relative;overflow:hidden;background:#fff;border:1px solid #c9d3dc}
.mini-conteudo{position:absolute;left:0;top:0;transform-origin:top left;pointer-events:none}
.mini-num{display:block;text-align:center;font-size:12px;font-weight:700;color:#14264f;margin-top:4px}
#zoom-rotulo{min-width:3.4em;text-align:center;font-size:14px;font-weight:700}
#livro{margin:0 auto;max-width:100%;filter:drop-shadow(0 18px 34px #00000073)}
.fp-par{box-shadow:inset -22px 0 26px -22px #14264f59}
.fp-impar{box-shadow:inset 22px 0 26px -22px #14264f59}
.fp.tem-rola::after{content:"";position:absolute;left:0;right:0;bottom:0;height:52px;background:linear-gradient(transparent,#14264f2e);pointer-events:none}
.rola-aviso{position:absolute;left:50%;transform:translateX(-50%);bottom:24px;z-index:5;background:#14264f;color:#fff;font-size:11px;font-weight:700;border-radius:999px;padding:4px 12px;white-space:nowrap;pointer-events:none}
@media (max-width:640px){
  #app{padding:8px 8px 168px}
  #app .barra[role="toolbar"]{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#14264fe8;backdrop-filter:blur(6px);margin:0;padding:10px 8px calc(10px + env(safe-area-inset-bottom));flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;box-shadow:0 -8px 24px #0006}
  #app .barra[role="toolbar"] button{min-height:48px;min-width:48px;flex:0 0 auto}
  #indicador{flex:0 0 auto;min-width:10em}
  .painel{top:64px;max-height:calc(100vh - 190px)}
}
.fp{background:#fff;color:#1b2430;overflow:hidden;position:relative}
.fpi,.medidor{box-sizing:border-box;width:100%;height:100%;overflow:hidden;line-height:1.4;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:var(--fs,11px);padding:var(--pad,24px);padding-bottom:calc(var(--pad,24px) + 1.8em)}
.medidor{position:absolute;left:-99999px;top:0;visibility:hidden}
.fp .pg,.medidor .pg{padding:0;page-break-after:auto}
.fpi *,.medidor *{max-width:100%}
.fpi h1,.medidor h1{font-size:1.9em;overflow-wrap:break-word}
.fpi h2,.medidor h2{font-size:1.35em;overflow-wrap:break-word}
.fpi h3,.medidor h3{font-size:1.1em}
.fpi table,.medidor table{font-size:.85em}
.fpi p,.medidor p{font-size:1em;margin:.4em 0}.fpi .nota,.medidor .nota,.fpi .meta,.medidor .meta,.fpi .sobre,.medidor .sobre{font-size:.82em}.fpi .sub,.medidor .sub{font-size:1.2em}.fpi .aconf,.medidor .aconf{font-size:.72em}.fpi .ph,.medidor .ph{font-size:.82em}
.fpi section.pg.capa,.medidor section.pg.capa,.fpi section.pg.contracapa,.medidor section.pg.contracapa{min-height:0;height:100%;box-sizing:border-box}
.fpi .capa,.medidor .capa{border-left-width:8px}
.fpi .contracapa,.medidor .contracapa{border-right-width:8px}
.fpi .longo,.medidor .longo{overflow:auto;max-height:100%;box-shadow:inset 0 -18px 14px -14px #14264f66}
.fp .pn{position:absolute;left:0;right:0;bottom:6px;text-align:center;font-size:11px;color:#6b7785}
.pulo{position:absolute;left:-9999px}.pulo:focus{left:8px;top:8px;background:#fff;color:#14264f;padding:8px;z-index:10}
@media print{#app,.pulo{display:none!important}html.flip-on #linear{display:block!important}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}#progresso-barra{transition:none}}
`;

/**
 * Flipbook em HTML único. `opts.lib` é o texto da biblioteca StPageFlip (assets/vendor/page-flip/page-flip.browser.js).
 * O corpo é o mesmo do portfólio corrido, que fica na página como alternativa completa.
 */
export function montarFlipbook(d, cfg, opts = {}) {
  if (!opts.lib) throw new Error("montarFlipbook precisa do texto da biblioteca StPageFlip em opts.lib.");
  const lib = String(opts.lib).replace(/<\/script/gi, "<\\/script");
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cfg.titulo)} (para folhear)</title><style>${CSS}${CSS_FLIP}</style></head><body>
<a class="pulo" href="#linear">Ir para a versão em página corrida</a>
<div id="app" hidden>
<div class="barra" role="toolbar" aria-label="Controles do livro">
<button id="btn-indice" type="button" aria-expanded="false" aria-controls="indice">Índice</button>
<button id="btn-miniaturas" type="button" aria-expanded="false" aria-controls="miniaturas">Miniaturas</button>
<button id="primeira" type="button" aria-label="Primeira página">|◀</button>
<button id="prev" type="button" aria-label="Página anterior">◀ Anterior</button>
<span id="indicador" role="status" aria-live="polite"></span>
<button id="next" type="button" aria-label="Próxima página">Próxima ▶</button>
<button id="ultima" type="button" aria-label="Última página">▶|</button>
<button id="btn-ir" type="button" aria-expanded="false" aria-controls="form-ir">Ir para página</button>
<button id="zoom-menos" type="button" aria-label="Diminuir a fonte do livro">A-</button>
<span id="zoom-rotulo" role="status" aria-label="Nível de zoom da fonte">100%</span>
<button id="zoom-mais" type="button" aria-label="Aumentar a fonte do livro">A+</button>
<button id="btn-tela-cheia" type="button" aria-pressed="false">Tela cheia</button>
</div>
<form id="form-ir" hidden novalidate><label for="campo-pagina">Página</label><input id="campo-pagina" type="number" min="1" step="1" inputmode="numeric"><button type="submit">Ir</button></form>
<div class="barra"><input id="deslize" type="range" min="1" max="1" step="1" value="1" aria-label="Deslizar para a página"></div>
<div id="progresso" aria-hidden="true"><div id="progresso-barra"></div></div>
<nav id="indice" class="painel" aria-label="Índice do portfólio" hidden></nav>
<div id="miniaturas" class="painel" aria-label="Miniaturas das páginas" hidden></div>
<div id="livro" aria-label="${esc(cfg.titulo)}"></div>
<p class="barra" style="font-size:13px">Setas do teclado, Home e End viram as páginas. Teclas + e - ajustam a fonte. Esc fecha o índice e as miniaturas e sai da tela cheia.</p>
</div>
<div class="barra" style="margin:8px"><button id="modo" type="button" hidden>Folhear como livro</button></div>
<main id="linear">${comEscopo(montarCorpo(d, cfg))}</main>
<script>${lib}</script>
<script>(${paginadorNoNavegador.toString()})();</script></body></html>`;
}

// ---- Mural por turma ----
// A mesma fonte do livro, outra vista: cartões em colunas por bimestre,
// para olhar o ano da turma de relance. HTML único, offline, sem rede,
// sem comentários e sem reações. A ordem é editorial: turma, bimestre, data.
const CSS_MURAL = `
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#eef1f6;color:#1b2430}
header{background:linear-gradient(135deg,#14264f,#1d3a73);color:#fff;padding:28px 20px 22px}
.wrap{max-width:1180px;margin:0 auto;padding:0 16px}
header .wrap{padding:0}
.selo{display:inline-block;background:#f7b500;color:#14264f;font-weight:700;font-size:12px;letter-spacing:.08em;text-transform:uppercase;border-radius:999px;padding:5px 12px}
h1{margin:14px 0 6px;font-size:clamp(25px,4.5vw,38px);line-height:1.12;overflow-wrap:break-word}
.sub{margin:0;color:#cfdaee;max-width:680px;line-height:1.5}
nav.turmas{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
nav.turmas a{border:1px solid #ffffff66;color:#fff;text-decoration:none;border-radius:999px;padding:8px 14px;font-size:14px;min-height:40px;display:inline-flex;align-items:center}
nav.turmas a:focus-visible{outline:3px solid #f7b500;outline-offset:2px}
main{padding:22px 0 36px}
section.turma{margin:0 0 34px}
.turma-cab{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
.turma-cab h2{margin:0;font-size:26px;color:#14264f}
.turma-cab p{margin:0;color:#5b6a7a}
.colunas{display:grid;grid-template-columns:repeat(auto-fit,minmax(248px,1fr));gap:16px;margin-top:16px;align-items:start}
.coluna{background:#e3e9f2;border:1px solid #d9e0ea;border-radius:16px;padding:12px}
.coluna h3{margin:2px 4px 12px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#14264f}
.coluna .vazia{margin:4px;color:#5b6a7a;font-size:14px;line-height:1.5}
.cartao{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px #14264f14;margin-bottom:12px}
.cartao .foto{display:flex;align-items:flex-end;min-height:118px;padding:10px;color:#fff;font-weight:700;font-size:13px;line-height:1.4;text-shadow:0 1px 4px #0009}
.cartao .foto img{display:block;width:100%;height:170px;object-fit:cover}
.cartao figure{margin:0}
.cartao figcaption{font-size:12px;color:#5b6a7a;padding:7px 12px 0;line-height:1.45}
.f-caderno{background:linear-gradient(135deg,#2e7d6b,#57b894)}
.f-mural{background:linear-gradient(135deg,#b3541e,#e08a3c)}
.f-quadro{background:linear-gradient(135deg,#1d6fa5,#4aa3d8)}
.f-pessoas{background:linear-gradient(135deg,#5b4a9e,#8f7fd6)}
.f-outro{background:linear-gradient(135deg,#3f6b2e,#77a84f)}
.cartao .corpo{padding:12px 14px 14px}
.cartao h4{margin:0 0 6px;font-size:16px;line-height:1.3;overflow-wrap:break-word}
.cartao p{margin:0;font-size:14px;line-height:1.55;color:#33414f}
.meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.chip{font-size:11px;font-weight:700;border-radius:999px;padding:3px 9px;background:#eef3fb;color:#1d3a73;border:1px solid #d9e0ea}
.chip.destaque{background:#f7b500;color:#14264f;border-color:#f7b500}
.chip .aconf{font-size:10px;background:#fff3cd;border:1px solid #e6c65c;border-radius:3px;padding:0 3px;margin-left:4px}
.linha-tempo{margin-top:22px;background:#fff;border:1px solid #d9e0ea;border-radius:16px;padding:16px 18px}
.linha-tempo h3{margin:0 0 4px;font-size:17px;color:#14264f}
.linha-tempo .nota-lt{margin:0 0 12px;color:#5b6a7a;font-size:13px}
.linha-tempo ol{list-style:none;margin:0;padding:0 0 0 18px;border-left:3px solid #d9e0ea}
.linha-tempo li{position:relative;padding:0 0 14px 14px}
.linha-tempo li::before{content:"";position:absolute;left:-26px;top:4px;width:11px;height:11px;border-radius:50%;background:#f7b500;border:2px solid #14264f}
.linha-tempo .quando{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#1d3a73}
.linha-tempo .o-que{font-size:15px;font-weight:700;color:#1b2430;line-height:1.35}
.linha-tempo .detalhe{font-size:13.5px;color:#33414f;line-height:1.5}
footer{color:#5b6a7a;font-size:13px;text-align:center;padding:0 16px 30px;line-height:1.6}
@media print{header{background:#14264f}nav.turmas{display:none}.cartao,.linha-tempo li{break-inside:avoid;box-shadow:none}.cartao{border:1px solid #d9e0ea}}
`;

/**
 * Mural por turma em HTML único. Cartões vêm das entradas do diário nos
 * períodos e turmas escolhidos na configuração. Foto só entra embutida se
 * for dataurl de imagem E passar na regra de privacidade do P01: o mural
 * mostra também entradas sem destaque, em que o P01 é só aviso, então foto
 * com rosto sem tratamento vira marcador com a descrição, sem o dataurl
 * em lugar nenhum do arquivo. Nenhum recurso externo é carregado.
 */
export function montarMural(d, cfg) {
  const c = contexto(d, cfg);
  const exigir = exigirRostos(cfg);
  const badge = (h) => (h && !h.verificado ? `<span class="aconf">a conferir</span>` : "");
  const chipHab = (cod) => `<span class="chip">${esc(cod)}${badge(c.catalogo.get(cod))}</span>`;
  const fotoHtml = (e) => {
    const ev = (e.evidencias ?? [])[0];
    if (!ev) return "";
    if (typeof ev.dataurl === "string" && /^data:image\//i.test(ev.dataurl) && fotoPassaPrivacidade(ev, exigir)) {
      return `<figure><img src="${esc(ev.dataurl)}" alt="${esc(ev.descricao)}"><figcaption>${esc(ev.descricao)}</figcaption></figure>`;
    }
    const classe = ["caderno", "mural", "quadro", "pessoas"].includes(ev.conteudo) ? ev.conteudo : "outro";
    const rotulo = ev.tipo === "foto" ? `Foto: ${ev.descricao}` : `${ev.tipo}: ${ev.descricao}`;
    return `<div class="foto f-${classe}" role="img" aria-label="${esc(rotulo)}">${esc(rotulo)}</div>`;
  };
  const cartao = (e) => `<article class="cartao">${fotoHtml(e)}<div class="corpo">
    <h4>${esc(e.tema)}</h4>${e.resumo ? `<p>${esc(e.resumo)}</p>` : ""}
    <div class="meta">${e.destaque ? `<span class="chip destaque">Destaque</span>` : ""}${(e.habilidades ?? []).map(chipHab).join("")}<span class="chip">${dataBR(e.data)}</span><span class="chip">${esc(TIPO[e.tipo] ?? e.tipo)}</span></div>
    </div></article>`;
  const secoesTurma = c.turmas.map((t) => {
    const eT = c.entradas.filter((e) => e.turma_id === t.id);
    const colunas = c.periodos.map((p) => {
      const es = eT.filter((e) => c.pid(e) === p.id);
      return `<section class="coluna" aria-label="${esc(t.nome)}, ${esc(p.nome)}"><h3>${esc(p.nome)} · ${es.length} registro(s)</h3>${es.length ? es.map(cartao).join("\n") : `<p class="vazia">Sem registros neste período.</p>`}</section>`;
    }).join("\n");
    const nomePeriodo = (e) => c.periodos.find((p) => p.id === c.pid(e))?.nome ?? "";
    const linhaTempo = `<section class="linha-tempo" id="linha-${esc(t.id)}" aria-label="Linha do tempo de ${esc(t.nome)}">
      <h3>Linha do tempo: ${esc(t.nome)}</h3>
      <p class="nota-lt">Todos os registros da turma em ordem cronológica, do mesmo diário dos cartões acima.</p>
      ${eT.length ? `<ol>${eT.map((e) => `<li><div class="quando">${dataBR(e.data)}${nomePeriodo(e) ? ` · ${esc(nomePeriodo(e))}` : ""} · ${esc(TIPO[e.tipo] ?? e.tipo)}${e.destaque ? " · Destaque" : ""}</div>
        <div class="o-que">${esc(e.tema)}</div>
        ${e.resumo ? `<div class="detalhe">${esc(e.resumo)}</div>` : ""}
        ${(e.habilidades ?? []).length ? `<div class="meta">${(e.habilidades ?? []).map(chipHab).join("")}</div>` : ""}</li>`).join("\n")}</ol>` : `<p class="nota-lt">Sem registros desta turma no período escolhido.</p>`}
    </section>`;
    return `<section class="turma" id="turma-${esc(t.id)}"><div class="turma-cab"><h2>${esc(t.nome)}</h2><p>${esc(t.componente)}${ETAPA[t.etapa] ? ` · ${esc(ETAPA[t.etapa])}` : ""} · ${eT.length} registro(s) no ano · <a href="#linha-${esc(t.id)}">linha do tempo</a></p></div><div class="colunas">${colunas}</div>${linhaTempo}</section>`;
  }).join("\n");
  const periodoTxt = c.periodos.map((p) => p.nome).join(" e ");
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cfg.titulo)} (mural por turma)</title><style>${CSS_MURAL}</style></head><body>
<header><div class="wrap"><span class="selo">MathLab Aulas Visuais</span>
<h1>${esc(cfg.titulo)}</h1>
<p class="sub">Mural por turma: cartões em colunas por bimestre, do mesmo diário que gera o livro e o documento. ${esc(d.professor?.nome ?? "")}${d.professor?.escola ? ` · ${esc(d.professor.escola)}` : ""} · Ano letivo ${esc(d.ano_letivo)} · ${esc(periodoTxt)}.</p>
<nav class="turmas" aria-label="Ir para a turma">${c.turmas.map((t) => `<a href="#turma-${esc(t.id)}">${esc(t.nome)}</a>`).join("")}</nav>
</div></header>
<main class="wrap">${secoesTurma}</main>
<footer>Gerado a partir do diário de aula do próprio professor. Não contém nomes de estudantes; avaliações aparecem no livro e no documento como contagens por item. Arquivo único, funciona offline.</footer>
</body></html>`;
}

// ---- CLI ----
if (process.argv[1]?.endsWith("portfolio.mjs")) {
  const { mkdirSync, mkdtempSync, rmSync } = await import("node:fs");
  const path = await import("node:path");
  const { fileURLToPath, pathToFileURL } = await import("node:url");
  const { createRequire } = await import("node:module");
  const { tmpdir } = await import("node:os");
  const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const args = process.argv.slice(2);
  const val = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
  const flagsComValor = new Set(["--saida", "--vigiar", "--perfil", "--flipbook", "--mural", "--pdf", "--pacote"]);
  const pos = args.filter((a, i) => !a.startsWith("--") && !flagsComValor.has(args[i - 1]));
  if (!pos.length) { console.error("Uso: node tools/portfolio.mjs diario.json [portfolio.json] [--perfil escolar|processo_seletivo|pos_graduacao] [--saida out.html] [--flipbook out.html] [--mural out.html] [--pdf out.pdf] [--pacote pasta] [--vigiar nomes.txt]"); process.exit(2); }
  const d = JSON.parse(readFileSync(pos[0], "utf8"));
  const perfilArg = val("--perfil");
  if (perfilArg && !PERFIS[perfilArg]) { console.error(`Perfil desconhecido: ${perfilArg}. Use ${Object.keys(PERFIS).join(", ")}.`); process.exit(2); }
  const cfg = pos[1] ? JSON.parse(readFileSync(pos[1], "utf8")) : CFG_PADRAO(d, perfilArg);
  if (perfilArg) cfg.perfil = perfilArg;
  const vigiar = val("--vigiar") ? readFileSync(val("--vigiar"), "utf8").split(/\r?\n/) : [];
  const achados = verificar(d, cfg, vigiar);
  for (const a of achados) console.log(`[${a.nivel.toUpperCase().padEnd(10)}] ${a.regra.padEnd(3)} ${a.onde}: ${a.msg}`);
  const nb = achados.filter((a) => a.nivel === "bloqueante").length;
  console.log(`-> ${nb} bloqueante(s), ${achados.length - nb} aviso(s)`);
  if (nb) { console.log("Portfólio NÃO gerado (resolva os bloqueantes)."); process.exit(1); }

  const pacote = val("--pacote");
  if (pacote) mkdirSync(pacote, { recursive: true });
  const saida = val("--saida") ?? (pacote ? path.join(pacote, "portfolio.html") : (val("--flipbook") || val("--mural") || val("--pdf") ? null : "portfolio.html"));
  const saidaFlip = val("--flipbook") ?? (pacote ? path.join(pacote, "portfolio-flipbook.html") : null);
  const saidaMural = val("--mural") ?? (pacote ? path.join(pacote, "portfolio-mural.html") : null);
  const saidaPdf = val("--pdf") ?? (pacote ? path.join(pacote, "portfolio.pdf") : null);

  if (saida) { writeFileSync(saida, montarHtml(d, cfg)); console.log(`Gerado: ${saida}`); }
  if (saidaFlip) {
    const lib = readFileSync(path.join(RAIZ, "assets", "vendor", "page-flip", "page-flip.browser.js"), "utf8");
    writeFileSync(saidaFlip, montarFlipbook(d, cfg, { lib })); console.log(`Gerado: ${saidaFlip}`);
  }
  if (saidaMural) { writeFileSync(saidaMural, montarMural(d, cfg)); console.log(`Gerado: ${saidaMural}`); }
  if (saidaPdf) {
    let chromium;
    try { ({ chromium } = createRequire(import.meta.url)("playwright")); }
    catch { console.error("PDF não gerado: o pacote \"playwright\" não está instalado (npm i -D playwright && npx playwright install chromium)."); process.exit(1); }
    const { normalizarPdf, acessibilidadePdf } = await import("./gerar-pdf.mjs");
    const tmp = mkdtempSync(path.join(tmpdir(), "mathlab-portfolio-"));
    const arq = path.join(tmp, "portfolio.html");
    writeFileSync(arq, montarHtml(d, cfg));
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const bloqueados = [];
      await page.route("**/*", (r) => { const u = r.request().url(); if (u.startsWith("file:") || u.startsWith("data:")) return r.continue(); bloqueados.push(u); return r.abort(); });
      await page.goto(pathToFileURL(arq).href, { waitUntil: "load" });
      await page.emulateMedia({ media: "print" });
      const pdf = normalizarPdf(await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true }));
      writeFileSync(saidaPdf, pdf);
      const a = acessibilidadePdf(pdf);
      console.log(`Gerado: ${saidaPdf} (marcado: ${a.marcado ? "sim" : "não"}, estrutura: ${a.estrutura ? "sim" : "não"}, idioma: ${a.idioma ?? "ausente"}, marcadores: ${a.marcadores ? "sim" : "não"}, títulos: ${a.titulos})`);
      if (!a.marcado || !a.estrutura || !a.idioma) { console.error("Atenção: o PDF não passou na conferência de acessibilidade."); process.exitCode = 1; }
      if (bloqueados.length) console.error(`Pedidos de rede bloqueados: ${bloqueados.length}`);
    } finally { await browser.close(); rmSync(tmp, { recursive: true, force: true }); }
  }
}
