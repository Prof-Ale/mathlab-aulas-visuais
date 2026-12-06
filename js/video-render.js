/* MathLab Aulas Visuais: gerador de vídeo vertical (9:16) 100% no navegador.
   Pega o roteiro já conferido (mathlab.video/1 ou /2) ou os próprios slides e desenha quadro a quadro num <canvas>,
   gravando com MediaRecorder (WebM ou MP4, conforme o navegador). Sem servidor, sem conta, sem custo.
   Narração: o navegador não consegue gravar a voz do sintetizador; por isso o professor anexa o áudio da narração
   (mp3/wav/m4a) e o vídeo ajusta os tempos ao tamanho do áudio. Sem áudio, o vídeo sai mudo, com legendas.
   As funções de plano e de desenho são puras (testáveis); só gravarVideo() usa APIs do navegador. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./video.js'), (function () { try { return require('./pptx.js'); } catch (_) { return null; } })());
  else root.MathLabVideoRender = factory(root.MathLabVideo, root.MathLabPptx);
})(typeof self !== 'undefined' ? self : this, function (V, P) {
  'use strict';
  const W = 720, H = 1280, FPS = 30;
  const COR = { navy: '#0D2B5B', gold: '#F7B500', bg: '#F8F3E6', ink: '#1d2433', card: '#FFFFFF', soft: '#fff3c4', azul: '#2563EB', verde: '#15803D', verm: '#B91C1C', mudo: '#475569' };
  const PPS = 3.0; // palavras por segundo (mesma meta do contrato de vídeo)
  const POSE_ARQUIVO = {
    explicar: 'prof-ale_confiante', dialogar: 'prof-ale_acolhedor', investigar: 'prof-ale_descobridor',
    concluir: 'prof-ale_comemorador-conquista', surpresa: 'prof-ale_descobridor', reflexao: 'prof-ale_pensador',
  };
  const caminhoPose = (pose) => 'assets/avatars/' + (POSE_ARQUIVO[pose] || POSE_ARQUIVO.explicar) + '.png';
  const LOGO = 'assets/logo-mathlab-selo.jpg';

  const clamp = (x, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, x));
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const back = (x) => { x = clamp(x); const c = 1.7; const t = x - 1; return 1 + (c + 1) * t * t * t + c * t * t; };
  const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const nPal = (s) => (String(s).trim().match(/\S+/g) || []).length;

  /* ---------- plano de tempo (puro) ---------- */
  function aplicarLegendas(texto, legendas) {
    let t = String(texto);
    Object.keys(legendas || {}).sort((a, b) => b.length - a.length).forEach((k) => {
      if (!k) return;
      t = t.replace(new RegExp('(^|[^\\p{L}])' + escRe(k) + '(?![\\p{L}])', 'giu'), (m, pre) => pre + legendas[k]);
    });
    return t;
  }

  function temposDasPalavras(texto, ini, fim) {
    const ws = String(texto).trim().match(/\S+/g) || [];
    const pesos = ws.map((w) => w.length + 2);
    const tot = pesos.reduce((a, b) => a + b, 0) || 1;
    let t = ini; const out = [];
    ws.forEach((w, i) => { const d = (fim - ini) * (pesos[i] / tot); out.push({ t: w, ini: t, fim: t + d }); t += d; });
    return out;
  }

  /* Distribui o tempo das frases. Com áudio, escala tudo para caber na duração dele (menos o cartão final). */
  function distribuir(frases, o) {
    const base = frases.map((f) => Math.max(1.6, nPal(f) / PPS + 0.35));
    const soma = base.reduce((a, b) => a + b, 0);
    const cta = o.comCta ? 3 : 0;
    const alvo = o.duracaoAudio > 1 ? Math.max(1, o.duracaoAudio - (o.audioTemCta ? 0 : 0)) : 0;
    const k = alvo ? (alvo / soma) : 1;
    let t = 0;
    return { duracoes: base.map((d) => { const x = d * k; const r = { ini: t, fim: t + x }; t += x; return r; }), fimNarracao: t, cta };
  }

  function planoDoRoteiro(v, o) {
    o = o || {};
    const frases = Array.isArray(v && v.frases) ? v.frases.map((f) => (typeof f === 'string' ? f : (f && f.texto) || '')) : [];
    if (!frases.length) return { ok: false, erro: 'O roteiro não tem frases.' };
    const material = o.material || null;
    const poses = V.posesFinais(v, material);
    const rot = (V.validarRotulos(v).calculados || []);
    const ctaTxt = v.cta && (v.cta.escrito || v.cta.falado) ? String(v.cta.escrito || v.cta.falado) : '';
    const d = distribuir(frases, { duracaoAudio: o.duracaoAudio, comCta: !!ctaTxt });
    const cenas = frases.map((f, i) => {
      const tela = aplicarLegendas(f, v.legendas);
      const r = rot.find((x) => x.frase === i) || null;
      return { tipo: 'fala', ini: d.duracoes[i].ini, fim: d.duracoes[i].fim, texto: tela, palavras: temposDasPalavras(tela, d.duracoes[i].ini, d.duracoes[i].fim - 0.15), pose: poses[i], rotulo: r };
    });
    const titulo = (v.origem && v.origem.titulo) || (material && material.title) || 'Aula MathLab';
    const duracao = d.fimNarracao + d.cta;
    return { ok: true, origem: 'roteiro', w: W, h: H, fps: FPS, titulo, cenas, cta: ctaTxt ? { texto: ctaTxt, ini: d.fimNarracao, fim: duracao } : null, duracao, comAudio: !!o.duracaoAudio };
  }

  /* Texto de tela: tira Markdown e converte LaTeX em texto legível (ex.: \frac{5}{0} -> 5/0). */
  function textoDeTela(md) {
    const tex = (x) => (P && P.latexToText ? P.latexToText(x) : String(x));
    return String(md || '')
      .replace(/```[\s\S]*?```/g, ' ').replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/\$\$([^$]+)\$\$/g, (m, x) => tex(x)).replace(/\$([^$\n]+)\$/g, (m, x) => tex(x))
      .replace(/^\s*#{1,6}\s+/gm, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1$2')
      .replace(/^\s*[-*+]\s+/gm, '• ').replace(/\|/g, ' ').replace(/[ \t]+/g, ' ').trim();
  }

  function planoDosSlides(material, o) {
    o = o || {};
    const C = o.core || (typeof require === 'function' ? require('./core.js') : null);
    const pl = C.slidePlan(material, { gabarito: false });
    const cenas = []; let t = 0;
    pl.slides.forEach((s, i) => {
      if (s.kind === 'fim') return;
      const corpo = s.kind === 'capa' ? (s.meta || []).join(' · ') : s.items ? s.items.map((x) => '• ' + textoDeTela(x)).join('\n') : textoDeTela(s.content);
      const linhas = corpo.split('\n').map((x) => x.trim()).filter(Boolean);
      const pal = nPal(corpo);
      const dur = clamp(2.4 + pal / 2.6, 3, 9);
      cenas.push({ tipo: 'slide', ini: t, fim: t + dur, titulo: s.title || '', rotuloTag: s.label || '', texto: linhas.join('\n'), linhas, pose: ['explicar', 'investigar', 'dialogar', 'reflexao'][i % 4], rotulo: null, palavras: [], capa: s.kind === 'capa' });
      t += dur;
    });
    return { ok: !!cenas.length, erro: cenas.length ? '' : 'O material não tem conteúdo para os slides.', origem: 'slides', w: W, h: H, fps: FPS, titulo: material.title, cenas, cta: null, duracao: t, comAudio: false };
  }

  /* ---------- desenho (recebe um contexto 2D qualquer) ---------- */
  function quebraLinhas(ctx, texto, larg) {
    const out = [];
    String(texto).split('\n').forEach((par) => {
      let atual = '';
      par.split(/\s+/).forEach((w) => {
        const tent = atual ? atual + ' ' + w : w;
        if (ctx.measureText(tent).width > larg && atual) { out.push(atual); atual = w; } else atual = tent;
      });
      if (atual) out.push(atual);
    });
    return out;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  }

  function desenhaTorta(ctx, cx, cy, r, num, den, prog) {
    den = Math.max(1, Math.round(den));
    ctx.save();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = COR.navy; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    const ang = (num / den) * Math.PI * 2 * prog;
    if (ang > 0.001) { ctx.fillStyle = COR.gold; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + ang); ctx.closePath(); ctx.fill(); }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    if (den > 1 && den <= 24) {
      ctx.lineWidth = 4;
      for (let i = 0; i < den; i++) { const a = -Math.PI / 2 + (i / den) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); ctx.stroke(); }
    }
    ctx.restore();
  }
  function desenhaAngulo(ctx, cx, cy, r, grau, total, prog) {
    const rad = (g) => (g * Math.PI) / 180;
    ctx.save(); ctx.lineWidth = 8; ctx.lineCap = 'round';
    const tot = total || grau;
    ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * Math.cos(-rad(tot)), cy + r * Math.sin(-rad(tot))); ctx.stroke();
    ctx.fillStyle = 'rgba(247,181,0,.55)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r * 0.8, -rad(grau * prog), 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = COR.navy; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * Math.cos(-rad(grau * prog)), cy + r * Math.sin(-rad(grau * prog))); ctx.stroke();
    ctx.restore();
  }

  function desenhaRotulo(ctx, rot, tLocal, y0) {
    const p = easeOut(tLocal / 0.9), pop = back(tLocal / 0.5);
    const cx = W / 2, cy = y0 + 150, v = rot.valores || {};
    if (rot.tipo === 'fracao') {
      const den = Number(v.denominador != null ? v.denominador : v.total);
      const num = v.usado != null && v.numerador == null ? den - Number(v.usado) : Number(v.numerador);
      desenhaTorta(ctx, cx, cy, 130 * clamp(pop, 0, 1.1), num, den, p);
    } else if (rot.tipo === 'angulo') {
      const total = v.total != null ? Number(v.total) : null;
      const g = total != null ? total - Number(v.usado) : Number(v.valor);
      desenhaAngulo(ctx, cx - 120, cy + 70, 230, g, total, p);
    } else if (rot.tipo === 'razao') {
      const a = Number(v.a), b = Number(v.b), m = Math.max(a, b, 1);
      ctx.fillStyle = COR.gold; rr(ctx, 110, cy - 70, 500 * (a / m) * p, 56, 12); ctx.fill();
      ctx.fillStyle = COR.azul; rr(ctx, 110, cy + 10, 500 * (b / m) * p, 56, 12); ctx.fill();
    }
    ctx.save(); ctx.globalAlpha = clamp(tLocal / 0.4); ctx.translate(cx, y0 + 330 - (1 - clamp(pop, 0, 1)) * 14);
    ctx.font = '800 54px "Segoe UI", Arial, sans-serif'; const w = ctx.measureText(rot.texto).width + 56;
    ctx.fillStyle = COR.navy; rr(ctx, -w / 2, -42, w, 84, 42); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(rot.texto, 0, 2);
    ctx.restore();
  }

  /* desenha UM quadro do plano no tempo t (segundos). assets = { logo, poses: { nome: img } } (imagens opcionais). */
  function desenharQuadro(ctx, plano, t, assets) {
    assets = assets || {};
    t = clamp(t, 0, plano.duracao);
    const fonte = '"Segoe UI", Arial, sans-serif';
    ctx.save();
    ctx.fillStyle = COR.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#efe6cc'; for (let y = 160; y < H; y += 56) ctx.fillRect(0, y, W, 2);
    /* cabeçalho */
    ctx.fillStyle = COR.navy; ctx.fillRect(0, 0, W, 104);
    if (assets.logo) { ctx.save(); ctx.beginPath(); ctx.arc(62, 52, 38, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(assets.logo, 24, 14, 76, 76); ctx.restore(); }
    else { ctx.fillStyle = COR.gold; ctx.beginPath(); ctx.arc(62, 52, 38, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = COR.navy; ctx.font = '800 30px ' + fonte; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('M', 62, 54); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff'; ctx.font = '800 32px ' + fonte; ctx.fillText('MathLab Educação', 118, 54);
    ctx.fillStyle = COR.gold; ctx.font = '600 22px ' + fonte; ctx.fillText('Prof. Alê Barbosa', 118, 84);
    ctx.fillStyle = COR.gold; ctx.fillRect(0, 100, W * (t / (plano.duracao || 1)), 6);

    const cta = plano.cta && t >= plano.cta.ini ? plano.cta : null;
    const cena = plano.cenas.find((c) => t >= c.ini && t < c.fim) || plano.cenas[plano.cenas.length - 1];

    if (cta) {
      const p = back((t - cta.ini) / 0.6);
      ctx.fillStyle = COR.navy; ctx.fillRect(0, 106, W, H - 106);
      if (assets.logo) { ctx.save(); const s = 220 * clamp(p, 0, 1.05); ctx.beginPath(); ctx.arc(W / 2, 360, s / 2, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(assets.logo, W / 2 - s / 2, 360 - s / 2, s, s); ctx.restore(); ctx.strokeStyle = COR.gold; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(W / 2, 360, 110 * clamp(p, 0, 1.05), 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '800 50px ' + fonte;
      const ls = quebraLinhas(ctx, cta.texto, 600); ls.slice(0, 4).forEach((l, i) => ctx.fillText(l, W / 2, 600 + i * 66));
      ctx.fillStyle = COR.gold; ctx.font = '700 30px ' + fonte; ctx.fillText('MathLab Educação · Prof. Alê Barbosa', W / 2, 1010);
      ctx.restore(); return;
    }

    /* palco (visual) */
    const tl = t - cena.ini;
    const y0 = 140;
    if (cena.tipo === 'slide') {
      ctx.fillStyle = COR.card; rr(ctx, 30, 130, W - 60, 800, 28); ctx.fill();
      ctx.fillStyle = COR.gold; ctx.fillRect(30, 130, 12, 800);
      if (cena.rotuloTag) { ctx.fillStyle = COR.soft; ctx.font = '700 24px ' + fonte; const w = ctx.measureText(cena.rotuloTag).width + 32; rr(ctx, 70, 160, w, 42, 21); ctx.fill(); ctx.fillStyle = '#5a4300'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(cena.rotuloTag, 86, 182); ctx.textBaseline = 'alphabetic'; }
      ctx.fillStyle = COR.navy; ctx.textAlign = 'left'; ctx.font = '800 ' + (cena.capa ? 54 : 44) + 'px ' + fonte;
      const tl2 = quebraLinhas(ctx, cena.titulo, W - 150); tl2.slice(0, 3).forEach((l, i) => ctx.fillText(l, 70, 260 + i * 56));
      let y = 260 + Math.min(3, tl2.length) * 56 + 30;
      const pal = nPal(cena.texto), fs = pal < 30 ? 44 : pal < 60 ? 38 : 32, lh2 = Math.round(fs * 1.3);
      ctx.font = '600 ' + fs + 'px ' + fonte;
      cena.linhas.forEach((ln, i) => {
        const a = easeOut((tl - 0.4 - i * 0.35) / 0.5); if (a <= 0) return;
        ctx.globalAlpha = a; ctx.fillStyle = COR.ink;
        quebraLinhas(ctx, ln, W - 150).forEach((l) => { if (y < 900) ctx.fillText(l, 70, y + (1 - a) * 14); y += lh2; });
        y += 10; ctx.globalAlpha = 1;
      });
    } else {
      /* fala: o último rótulo continua na tela até surgir outro */
      let rot = null, rIni = 0;
      plano.cenas.forEach((c) => { if (c.ini <= cena.ini && c.rotulo) { rot = c.rotulo; rIni = c.ini; } });
      ctx.fillStyle = COR.card; rr(ctx, 30, y0, W - 60, 460, 28); ctx.fill();
      if (rot) desenhaRotulo(ctx, rot, t - rIni, y0 + 10);
      else {
        ctx.fillStyle = COR.navy; ctx.textAlign = 'center'; ctx.font = '800 48px ' + fonte;
        const ls = quebraLinhas(ctx, plano.titulo, W - 140); ls.slice(0, 4).forEach((l, i) => ctx.fillText(l, W / 2, y0 + 190 + (i - (Math.min(4, ls.length) - 1) / 2) * 62));
      }
      /* legenda palavra a palavra */
      ctx.fillStyle = COR.navy; rr(ctx, 30, 630, W - 60, 300, 28); ctx.fill();
      ctx.font = '800 46px ' + fonte; ctx.textBaseline = 'alphabetic';
      const ws = cena.palavras; const larg = W - 130; const linhas = []; let atual = [], w = 0; const esp = 14;
      ws.forEach((p) => { const pw = ctx.measureText(p.t).width; if (atual.length && w + esp + pw > larg) { linhas.push(atual); atual = []; w = 0; } atual.push({ p, pw }); w += pw + (atual.length > 1 ? esp : 0); });
      if (atual.length) linhas.push(atual);
      const lh = 62, topo = 630 + 150 - ((linhas.length - 1) * lh) / 2 + 14;
      linhas.slice(0, 4).forEach((ln, li) => {
        const tot = ln.reduce((a, x) => a + x.pw, 0) + esp * (ln.length - 1); let x = W / 2 - tot / 2;
        ln.forEach((it) => {
          const ativa = t >= it.p.ini && t < it.p.fim; const dita = t >= it.p.fim;
          ctx.fillStyle = ativa ? COR.gold : dita ? '#ffffff' : 'rgba(255,255,255,.55)';
          ctx.textAlign = 'left'; ctx.fillText(it.p.t, x, topo + li * lh); x += it.pw + esp;
        });
      });
    }

    /* professor */
    const arq = (assets.poses && assets.poses[cena.pose]) || null; const bob = Math.sin(t * 2.2) * 6;
    if (arq) { const h = cena.tipo === 'slide' ? 320 : 330; if (h) { const w2 = (arq.width / arq.height) * h; ctx.drawImage(arq, W - w2 - 20, H - h - 14 + bob, w2, h); } }
    else if (cena.tipo !== 'slide') { ctx.fillStyle = COR.gold; ctx.beginPath(); ctx.arc(W - 120, H - 150 + bob, 70, 0, Math.PI * 2); ctx.fill(); }
    { ctx.fillStyle = COR.mudo; ctx.font = '600 24px ' + fonte; ctx.textAlign = 'left'; ctx.fillText('Prof. Alê · MathLab', 40, H - 40); }
    ctx.restore();
  }

  /* ---------- gravação (somente navegador) ---------- */
  function formatoSuportado() {
    const cand = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    if (typeof MediaRecorder === 'undefined') return null;
    const m = cand.find((c) => { try { return MediaRecorder.isTypeSupported(c); } catch (_) { return false; } });
    return m ? { mime: m, ext: /mp4/.test(m) ? 'mp4' : 'webm' } : null;
  }
  function carregaImagem(src) {
    return new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  }
  async function carregarAssets(plano) {
    const poses = {}; const usadas = Array.from(new Set(plano.cenas.map((c) => c.pose).filter(Boolean)));
    const [logo] = await Promise.all([carregaImagem(LOGO), Promise.all(usadas.map(async (p) => { poses[p] = await carregaImagem(caminhoPose(p)); }))]);
    return { logo, poses };
  }
  async function decodificarAudio(arrayBuffer) {
    const AC = (typeof AudioContext !== 'undefined' && AudioContext) || (typeof webkitAudioContext !== 'undefined' && webkitAudioContext);
    if (!AC) throw new Error('Este navegador não consegue ler áudio.');
    const ac = new AC();
    const buf = await ac.decodeAudioData(arrayBuffer.slice(0));
    return { ac, buf };
  }

  /* grava o plano num canvas. o = { canvas, audio: { ac, buf } | null, onProgresso(frac), cancelado() }. Devolve { blob, ext, mime }. */
  async function gravarVideo(plano, o) {
    const fmt = formatoSuportado();
    if (!fmt) throw new Error('Este navegador não grava vídeo. Use o Chrome, o Edge ou o Firefox atualizados.');
    const canvas = o.canvas; canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const assets = await carregarAssets(plano);
    const stream = canvas.captureStream(FPS);
    let src = null;
    if (o.audio && o.audio.buf) {
      const dest = o.audio.ac.createMediaStreamDestination();
      src = o.audio.ac.createBufferSource(); src.buffer = o.audio.buf; src.connect(dest);
      dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      if (o.audio.ac.state === 'suspended') await o.audio.ac.resume();
    }
    const rec = new MediaRecorder(stream, { mimeType: fmt.mime, videoBitsPerSecond: 4000000 });
    const partes = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) partes.push(e.data); };
    const fim = new Promise((ok) => { rec.onstop = ok; });
    desenharQuadro(ctx, plano, 0, assets);
    rec.start(250); if (src) src.start();
    const t0 = performance.now();
    await new Promise((ok) => {
      const passo = () => {
        const t = (performance.now() - t0) / 1000;
        desenharQuadro(ctx, plano, t, assets);
        if (o.onProgresso) o.onProgresso(clamp(t / plano.duracao));
        if (t >= plano.duracao || (o.cancelado && o.cancelado())) ok(); else requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    });
    try { if (src) src.stop(); } catch (_) { /* já parou */ }
    rec.stop(); await fim;
    stream.getTracks().forEach((tr) => tr.stop());
    return { blob: new Blob(partes, { type: fmt.mime.split(';')[0] }), ext: fmt.ext, mime: fmt.mime };
  }

  return { W, H, FPS, COR, POSE_ARQUIVO, caminhoPose, aplicarLegendas, temposDasPalavras, textoDeTela, planoDoRoteiro, planoDosSlides, desenharQuadro, formatoSuportado, carregarAssets, decodificarAudio, gravarVideo };
});
