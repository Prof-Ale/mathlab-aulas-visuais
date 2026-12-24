/* Exportador PPTX (OOXML 16:9) 100% offline no navegador e em Node.js — zero dependências externas. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./qr-svg.js'));
  else root.MathLabPptx = factory(root.MathLabCore, root.MathLabQrSvg);
})(typeof self !== 'undefined' ? self : this, function (C, QR) {
  'use strict';

  /* ---------- Utilitários UTF-8, XML e ZIP (STORE + CRC-32) ---------- */
  const encUtf8 = (str) => {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str));
    return Uint8Array.from(Buffer.from(String(str), 'utf8'));
  };

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    for (const e of entries) {
      const nameBytes = encUtf8(e.name);
      const data = e.data instanceof Uint8Array ? e.data : encUtf8(e.data);
      const crc = crc32(data);
      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8
      lv.setUint16(8, 0, true);      // STORE
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x5621, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      localParts.push(lh, data);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5621, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + data.length;
    }
    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const total = offset + centralSize + eocd.length;
    const out = new Uint8Array(total);
    let pos = 0;
    for (const p of localParts) { out.set(p, pos); pos += p.length; }
    for (const p of centralParts) { out.set(p, pos); pos += p.length; }
    out.set(eocd, pos);
    return out;
  }

  /* XML 1.0 não aceita U+0000 a U+0008, U+000B, U+000C e U+000E a U+001F (nem
     U+FFFE e U+FFFF). Texto copiado de PDF traz esses caracteres, e o
     PowerPoint então pede para "reparar" o arquivo. */
  const xesc = (s) => String(s == null ? '' : s)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

  /* ---------- Conversão de Markdown simples para parágrafos OOXML ---------- */
  function latexToText(t) {
    const map = { times: ' × ', div: ' ÷ ', cdot: ' · ', neq: ' ≠ ', ne: ' ≠ ', leq: ' ≤ ', le: ' ≤ ', geq: ' ≥ ', ge: ' ≥ ', approx: ' ≈ ', pm: ' ± ', infty: '∞', pi: 'π', rightarrow: '→', to: '→', Rightarrow: '⇒', sqrt: '√', alpha: 'α', beta: 'β', theta: 'θ', degree: '°', circ: '°', ldots: '…', dots: '…', quad: ' ', qquad: ' ' };
    let r = String(t);
    for (let i = 0; i < 4; i++) {
      r = r.replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, (m, a, b) => (/^[\w.]+$/.test(a) && /^[\w.]+$/.test(b) ? a + '/' + b : '(' + a + ')/(' + b + ')'))
        .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
        .replace(/\\text\{([^{}]*)\}/g, '$1')
        .replace(/\^\{([^{}]*)\}/g, '^$1');
    }
    r = r.replace(/\\([A-Za-z]+)/g, (m, n) => (map[n] !== undefined ? map[n] : n)).replace(/\\[,;! ]/g, ' ').replace(/[{}]/g, '');
    return r.replace(/\s{2,}/g, ' ').trim();
  }

  function stripMdInline(s) {
    return String(s || '')
      .replace(/\$\$([^$]+)\$\$/g, (m, x) => latexToText(x))
      .replace(/\$([^$\n]+)\$/g, (m, x) => latexToText(x))
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\$\$([^$]+)\$\$/g, '$1')
      .replace(/\$([^$]+)\$/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .trim();
  }

  function mdToLines(md) {
    const raw = String(md || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    for (const line of raw) {
      const t = line.trim();
      if (!t) continue;
      if (/^#{1,4}\s+/.test(t)) {
        out.push({ kind: 'head', text: stripMdInline(t.replace(/^#{1,4}\s+/, '')) });
      } else if (/^[-*•]\s+/.test(t)) {
        out.push({ kind: 'bullet', text: stripMdInline(t.replace(/^[-*•]\s+/, '')) });
      } else if (/^\d+[.)]\s+/.test(t)) {
        out.push({ kind: 'num', text: stripMdInline(t) });
      } else if (/^\|/.test(t)) {
        if (/^\|[\s-:|]+\|$/.test(t)) continue;
        const cells = t.split('|').map((c) => stripMdInline(c)).filter(Boolean);
        if (cells.length) out.push({ kind: 'bullet', text: cells.join(' · ') });
      } else {
        out.push({ kind: 'para', text: stripMdInline(t) });
      }
    }
    return out;
  }

  /* Maior fonte (em centésimos de ponto) em que o texto cabe na caixa. Estimativa
     conservadora para Calibri: largura média do caractere ≈ 0,52 em, entrelinha 1,2. */
  function autoFontSize(lines, widthEmu, heightEmu) {
    const wPt = (widthEmu - 228600) / 12700 - 27;
    const hPt = (heightEmu - 182880) / 12700;
    for (let sz = 2800; sz >= 1400; sz -= 100) {
      const pt = sz / 100; let total = 0;
      lines.forEach((ln) => {
        const f = ln.kind === 'head' ? pt * 1.12 : pt;
        const perLine = Math.max(8, Math.floor(wPt / (f * 0.52)));
        total += Math.max(1, Math.ceil(String(ln.text).length / perLine)) * f * 1.2 + pt * 0.4;
      });
      if (total <= hPt) return sz;
    }
    return 1400;
  }

  function makeParagraphsXml(lines, opts) {
    const o = opts || {};
    const sz = o.fontSize || 1800; // 18pt em centésimos de ponto
    const color = o.color || '1D2433';
    if (!lines.length) return '<a:p><a:endParaRPr lang="pt-BR"/></a:p>';
    return lines.map((ln) => {
      const isHead = ln.kind === 'head';
      const isBullet = ln.kind === 'bullet';
      const gap = '<a:spcAft><a:spcPts val="' + Math.round(sz * 0.4) + '"/></a:spcAft>';
      const pPr = isBullet
        ? '<a:pPr marL="342900" indent="-228600">' + gap + '<a:buFont typeface="Arial"/><a:buChar char="•"/></a:pPr>'
        : ln.kind === 'num'
          ? '<a:pPr marL="342900" indent="-342900">' + gap + '<a:buNone/></a:pPr>'
          : '<a:pPr>' + gap + '<a:buNone/></a:pPr>';
      const rSz = isHead ? Math.round(sz * 1.12) : sz;
      const rColor = isHead ? '0D2B5B' : color;
      const bAttr = isHead ? ' b="1"' : '';
      return '<a:p>' + pPr + '<a:r><a:rPr lang="pt-BR" sz="' + rSz + '"' + bAttr + ' dirty="0"><a:solidFill><a:srgbClr val="' + rColor + '"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>' + xesc(ln.text) + '</a:t></a:r></a:p>';
    }).join('');
  }

  function rectShape(id, name, x, y, cx, cy, fillHex, lineHex) {
    const ln = lineHex ? '<a:ln w="12700"><a:solidFill><a:srgbClr val="' + lineHex + '"/></a:solidFill></a:ln>' : '<a:ln><a:noFill/></a:ln>';
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + xesc(name) + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>' +
      '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="' + fillHex + '"/></a:solidFill>' + ln + '</p:spPr>' +
      '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="pt-BR"/></a:p></p:txBody></p:sp>';
  }

  function textShape(id, name, x, y, cx, cy, bodyXml, opts) {
    const o = opts || {};
    const fill = o.fillHex ? '<a:solidFill><a:srgbClr val="' + o.fillHex + '"/></a:solidFill>' : '<a:noFill/>';
    const ln = o.lineHex ? '<a:ln w="19050"><a:solidFill><a:srgbClr val="' + o.lineHex + '"/></a:solidFill></a:ln>' : '<a:ln><a:noFill/></a:ln>';
    const anchor = o.anchor || 't';
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + xesc(name) + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>' +
      '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' + fill + ln + '</p:spPr>' +
      '<p:txBody><a:bodyPr wrap="square" lIns="114300" tIns="91440" rIns="114300" bIns="91440" anchor="' + anchor + '"><a:normAutofit/></a:bodyPr><a:lstStyle/>' + bodyXml + '</p:txBody></p:sp>';
  }

  function singleRunP(text, sz, color, bold, align) {
    const al = align ? ' algn="' + align + '"' : '';
    const b = bold ? ' b="1"' : '';
    return '<a:p><a:pPr' + al + '/><a:r><a:rPr lang="pt-BR" sz="' + sz + '"' + b + ' dirty="0"><a:solidFill><a:srgbClr val="' + color + '"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>' + xesc(text) + '</a:t></a:r></a:p>';
  }

  function picShape(id, name, rId, x, y, cx, cy, descr) {
    return '<p:pic><p:nvPicPr><p:cNvPr id="' + id + '" name="' + xesc(name) + '" descr="' + xesc(descr || name) + '"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>' +
      '<p:blipFill><a:blip r:embed="' + rId + '"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>' +
      '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>';
  }

  /* QR vetorial no slide: módulos escuros como retângulos OOXML (sem imagem,
     escaneável na projeção), quiet zone de 4 módulos sobre fundo branco. */
  /* O aluno digita o endereço: o slide mostra o domínio com acento; o QR codifica a forma técnica. */
  function urlExibida(u) { return String(u || '').replace('https://xn--mathlabeducao-7eb3d.com.br/', 'mathlabeducação.com.br/').replace(/^https?:\/\//, ''); }
  function qrShapes(nextId, mod, x, y, lado) {
    const out = [];
    if (!QR) return { shapes: out, nextId };
    const qr = QR.qrMatrix(mod.url);
    const total = qr.size + 8;
    const cel = lado / total;
    out.push(rectShape(nextId++, 'QRfundo-' + mod.id, Math.round(x), Math.round(y), Math.round(lado), Math.round(lado), 'FFFFFF', '0D2B5B'));
    for (let yy = 0; yy < qr.size; yy++) {
      let xx = 0;
      while (xx < qr.size) {
        if (!qr.modules[yy][xx]) { xx++; continue; }
        const ini = xx;
        while (xx < qr.size && qr.modules[yy][xx]) xx++;
        out.push(rectShape(nextId++, 'QR-' + mod.id, Math.round(x + (ini + 4) * cel), Math.round(y + (yy + 4) * cel), Math.ceil((xx - ini) * cel), Math.ceil(cel), '000000'));
      }
    }
    return { shapes: out, nextId };
  }

  /* ---------- Montagem de cada slide XML (16:9 = 12192000 x 6858000 EMU) ---------- */
  const W = 12192000, H = 6858000;

  /* Dimensões reais de um PNG (IHDR), para encaixar a figura no slide sem
     distorcer o aspecto — pré-requisito da escala 7:3 do gráfico Motion. */
  function pngSize(bytes) {
    if (!bytes || bytes.length < 24) return null;
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    for (let i = 0; i < 8; i++) if (bytes[i] !== sig[i]) return null;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const w = dv.getUint32(16), h = dv.getUint32(20);
    return w > 0 && h > 0 ? { w, h } : null;
  }

  /* Dimensões de JPEG (marcador SOF) e WebP (VP8X, VP8L ou VP8), para a
     imagem anexada ao bloco entrar no PPTX sem distorção. */
  function jpegSize(bytes) {
    if (!bytes || bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) { i++; continue; }
      const marker = bytes[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        const h = (bytes[i + 5] << 8) | bytes[i + 6];
        const w = (bytes[i + 7] << 8) | bytes[i + 8];
        return w > 0 && h > 0 ? { w, h } : null;
      }
      const len = (bytes[i + 2] << 8) | bytes[i + 3];
      if (len < 2) return null;
      i += 2 + len;
    }
    return null;
  }

  function webpSize(bytes) {
    if (!bytes || bytes.length < 30) return null;
    const tag = (o, n) => String.fromCharCode.apply(null, Array.from(bytes.slice(o, o + n)));
    if (tag(0, 4) !== 'RIFF' || tag(8, 4) !== 'WEBP') return null;
    const kind = tag(12, 4);
    if (kind === 'VP8X') {
      const w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      const h = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      return { w, h };
    }
    if (kind === 'VP8L' && bytes[20] === 0x2f) {
      const bits = bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24);
      return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >> 14) & 0x3fff) };
    }
    if (kind === 'VP8 ' && bytes.length >= 30) {
      const w = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
      const h = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
      return w > 0 && h > 0 ? { w, h } : null;
    }
    return null;
  }

  function imageSize(bytes, mime) {
    if (mime === 'image/png') return pngSize(bytes);
    if (mime === 'image/jpeg') return jpegSize(bytes);
    if (mime === 'image/webp') return webpSize(bytes);
    return pngSize(bytes) || jpegSize(bytes) || webpSize(bytes);
  }

  function base64Bytes(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    if (!clean) return null;
    try {
      if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(clean, 'base64'));
      const bin = atob(clean);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    } catch (e) { return null; }
  }

  const IMG_EXT = { 'image/png': ['png', 'image/png'], 'image/jpeg': ['jpg', 'image/jpeg'], 'image/webp': ['webp', 'image/webp'] };

  function buildSlideXml(s, idx, total, imgSize) {
    const hasImg = !!imgSize;
    const shapes = [];
    let nextId = 2;
    const footerNum = (idx + 1) + ' / ' + total;
    const transition = s.motionTiming && Number.isFinite(s.motionTiming.end - s.motionTiming.start) && s.motionTiming.end > s.motionTiming.start ? '<p:transition spd="med" advTm="' + Math.max(1, Math.round((s.motionTiming.end - s.motionTiming.start) * 1000)) + '" advClick="0"><p:fade/></p:transition>' : '';

    if (s.kind === 'capa' || s.kind === 'fim') {
      shapes.push(rectShape(nextId++, 'BG', 0, 0, W, H, '0D2B5B'));
      shapes.push(rectShape(nextId++, 'GoldBarTop', 0, 0, W, 160000, 'F7B500'));
      shapes.push(rectShape(nextId++, 'GoldAccent', 762000, 1550000, 1143000, 70000, 'F7B500'));
      const kicker = s.kind === 'capa' ? 'MATHLAB AULAS VISUAIS · APRESENTAÇÃO' : 'FECHAMENTO DA AULA';
      shapes.push(textShape(nextId++, 'Kicker', 762000, 1050000, 10668000, 420000, singleRunP(kicker, 1400, 'F7B500', true)));
      shapes.push(textShape(nextId++, 'Title', 762000, 1780000, 10668000, 2100000, singleRunP(s.title, 4000, 'FFFFFF', true)));
      const metaTxt = (s.meta || []).join('  ·  ');
      if (metaTxt) shapes.push(textShape(nextId++, 'Meta', 762000, 3950000, 10668000, 620000, singleRunP(metaTxt, 2000, 'C3D0EE', false)));
      if (s.status) shapes.push(textShape(nextId++, 'Status', 762000, 5600000, 9200000, 520000, singleRunP(s.status || '', 1300, '0D2B5B', true), { fillHex: 'F7B500', anchor: 'ctr' }));
      if (s.kind === 'fim' && s.qrPlataforma && C.CATALOGO_MATHLAB && C.CATALOGO_MATHLAB.BASE) {
        const cat = C.CATALOGO_MATHLAB, lado = 1700000, qx = 9500000, qy = 4050000;
        const r = qrShapes(nextId, { id: 'plataforma', url: cat.BASE }, qx, qy, lado);
        r.shapes.forEach((sh) => shapes.push(sh)); nextId = r.nextId;
        shapes.push(textShape(nextId++, 'QRrotulo-plataforma', qx - 600000, qy + lado + 40000, lado + 1200000, 560000,
          singleRunP('Pratique no MathLab', 1400, 'F7B500', true, 'ctr') + singleRunP(cat.DOMINIO_EXIBIDO, 1200, 'FFFFFF', true, 'ctr')));
      }
      shapes.push(textShape(nextId++, 'Num', 10400000, 6280000, 1200000, 380000, singleRunP(footerNum, 1200, 'C3D0EE', true, 'r')));
    } else {
      shapes.push(rectShape(nextId++, 'BG', 0, 0, W, H, 'FBF8F1'));
      shapes.push(rectShape(nextId++, 'HeaderBar', 0, 0, W, 980000, '0D2B5B'));
      shapes.push(rectShape(nextId++, 'GoldStripe', 0, 980000, W, 55000, 'F7B500'));
      const tagTxt = ((s.label || (s.kind === 'lista' ? 'Objetivos' : s.kind === 'refs' ? 'Referências' : 'Conteúdo'))).toUpperCase();
      shapes.push(textShape(nextId++, 'Tag', 550000, 110000, 3600000, 290000, singleRunP(tagTxt, 1100, 'F7B500', true)));
      shapes.push(textShape(nextId++, 'Title', 550000, 360000, 11092000, 540000, singleRunP(s.title, 2600, 'FFFFFF', true)));

      const hasCallout = !!(s.callout && s.callout.text);
      const bodyTop = 1220000;
      const bodyHeight = hasCallout ? 4020000 : 5050000;
      const mods = Array.isArray(s.modulos) ? s.modulos : [];
      const bodyWidth = mods.length ? 7200000 : (hasImg ? 6100000 : 11092000);

      let lines = [];
      if (s.kind === 'lista' || s.kind === 'refs') {
        lines = (s.items || []).map((x) => ({ kind: 'bullet', text: stripMdInline(x) }));
      } else {
        lines = mdToLines(s.content || '');
      }
      const fontSize = autoFontSize(lines, bodyWidth, bodyHeight);
      if (lines.length) {
        shapes.push(textShape(nextId++, 'Body', 550000, bodyTop, bodyWidth, bodyHeight, makeParagraphsXml(lines, { fontSize }), { fillHex: 'FFFFFF', lineHex: 'D5DCE8' }));
      }
      if (hasImg) {
        /* Encaixe "contain" centrado: a caixa final tem o aspecto exato da
           imagem; esticar para a caixa disponível distorcia a escala. */
        const boxX = mods.length ? 550000 : (lines.length ? 6880000 : 1800000);
        const boxW = mods.length ? 7200000 : (lines.length ? 4760000 : 8592000);
        const boxH = Math.min(bodyHeight, 4400000);
        const scale = Math.min(boxW / imgSize.w, boxH / imgSize.h);
        const picW = Math.round(imgSize.w * scale);
        const picH = Math.round(imgSize.h * scale);
        const picX = Math.round(boxX + (boxW - picW) / 2);
        const picY = Math.round(bodyTop + (boxH - picH) / 2);
        shapes.push(picShape(nextId++, 'Figura', 'rId2', picX, picY, picW, picH, s.title));
      }
      /* Cartões cabem entre o corpo e o rodapé (6360000): com 3 módulos o
         QR encolhe e o rótulo aperta, nunca sob o rodapé nem fora do slide. */
      const nMods = Math.min(mods.length, 3);
      const lado = nMods >= 3 ? 1080000 : nMods === 2 ? 1450000 : 2100000;
      const rotH = nMods >= 3 ? 480000 : 560000;
      const passo = lado + rotH + (nMods >= 3 ? 90000 : 90000);
      mods.slice(0, 3).forEach((mod, mi) => {
        const qx = 8050000, qy = bodyTop + mi * passo;
        const r = qrShapes(nextId, mod, qx, qy, lado);
        r.shapes.forEach((sh) => shapes.push(sh)); nextId = r.nextId;
        shapes.push(textShape(nextId++, 'QRrotulo-' + mod.id, qx - 250000, qy + lado + 30000, lado + 700000, rotH,
          singleRunP('Aponte a câmera: ' + mod.nome, nMods >= 3 ? 1100 : 1200, '0D2B5B', true, 'ctr') + singleRunP(urlExibida(mod.url), nMods >= 3 ? 900 : 1000, '1D2433', false, 'ctr')));
      });
      if (hasCallout) {
        const cMeta = (C.CALLOUTS && C.CALLOUTS[s.callout.kind]) || ['DESTAQUE', 'gold'];
        const coFill = s.callout.kind === 'atencao' ? 'FDE8E8' : s.callout.kind === 'sabia' ? 'E0F2FE' : 'FFF3C4';
        const coLine = s.callout.kind === 'atencao' ? 'C62828' : s.callout.kind === 'sabia' ? '1E88E5' : 'D97706';
        const coXml = singleRunP(cMeta[0] + ': ' + stripMdInline(s.callout.text), 1400, '0D2B5B', true);
        shapes.push(textShape(nextId++, 'Callout', 550000, 5380000, 11092000, 820000, coXml, { fillHex: coFill, lineHex: coLine, anchor: 'ctr' }));
      }
      shapes.push(textShape(nextId++, 'FootL', 550000, 6360000, 8500000, 340000, singleRunP('MathLab Aulas Visuais · Autoria Docente', 1050, '4D5D7E', false)));
      shapes.push(textShape(nextId++, 'FootR', 10400000, 6360000, 1242000, 340000, singleRunP(footerNum, 1100, '0D2B5B', true, 'r')));
    }

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
      '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>' +
      shapes.join('') +
      '</p:spTree></p:cSld>' + transition + '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
  }

  /* ---------- Rasterização opcional de SVG → PNG no navegador ---------- */
  function svgToPngBytes(svgText) {
    return new Promise((resolve) => {
      if (typeof document === 'undefined' || typeof Image === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
        resolve(null);
        return;
      }
      try {
        const clean = C.sanitizeSvg(svgText);
        const blob = new Blob([clean], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          try {
            /* Escala uniforme: limitar largura e altura separadamente
               distorcia o aspecto (1920x1080 virava 1280x900). */
            const natW = img.naturalWidth || 800, natH = img.naturalHeight || 520;
            const k = Math.min(1280 / natW, 900 / natH, 1);
            const w = Math.max(1, Math.round(natW * k));
            const h = Math.max(1, Math.round(natH * k));
            const cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            const ctx = cv.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(url);
            const dataUrl = cv.toDataURL('image/png');
            const b64 = dataUrl.split(',')[1] || '';
            const bin = atob(b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            resolve(bytes);
          } catch (e) { URL.revokeObjectURL(url); resolve(null); }
        };
        img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
        img.src = url;
      } catch (e) { resolve(null); }
    });
  }

  /* ---------- Montador síncrono e assíncrono do arquivo .pptx ---------- */
  function buildPptxBytes(material, opts) {
    opts = opts || {};
    const plan = C.slidePlan(material, { gabarito: !!opts.gabarito, qrPlataforma: opts.qrPlataforma });
    const slides = plan.slides || [];
    const preImages = opts.images || {};
    const entries = [];
    const slideOverrides = [];
    const presRels = [
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>'
    ];
    const sldIdLst = [];
    const imgExts = new Set();

    slides.forEach((s, i) => {
      const n = i + 1;
      /* Imagem pré-rasterizada do SVG ou imagem anexada ao bloco, como a
         de revelação do gancho, que só chega aqui no terceiro momento. */
      let imgBytes = preImages[i] instanceof Uint8Array ? preImages[i] : null;
      let imgMime = 'image/png';
      if (!imgBytes && s.image) {
        const clean = C.normalizeBridgeImage ? C.normalizeBridgeImage(s.image) : null;
        if (clean) { imgBytes = base64Bytes(clean.data); imgMime = clean.mime; }
      }
      const hasImg = !!imgBytes;
      const [ext, contentType] = IMG_EXT[imgMime] || IMG_EXT['image/png'];
      if (hasImg) imgExts.add(ext + '|' + contentType);
      const tamanho = hasImg ? (imageSize(imgBytes, imgMime) || (s.image && s.image.width && s.image.height ? { w: s.image.width, h: s.image.height } : { w: 16, h: 9 })) : null;

      entries.push({ name: 'ppt/slides/slide' + n + '.xml', data: buildSlideXml(s, i, slides.length, tamanho) });
      const sRels = [
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
      ];
      if (hasImg) {
        entries.push({ name: 'ppt/media/image' + n + '.' + ext, data: imgBytes });
        sRels.push('<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image' + n + '.' + ext + '"/>');
      }
      entries.push({
        name: 'ppt/slides/_rels/slide' + n + '.xml.rels',
        data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sRels.join('') + '</Relationships>'
      });
      slideOverrides.push('<Override PartName="/ppt/slides/slide' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>');
      const rId = 'rId' + (n + 1);
      presRels.push('<Relationship Id="' + rId + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + n + '.xml"/>');
      sldIdLst.push('<p:sldId id="' + (256 + n) + '" r:id="' + rId + '"/>');
    });

    entries.push({
      name: '[Content_Types].xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        Array.from(imgExts).map((e) => { const [ext, ct] = e.split('|'); return '<Default Extension="' + ext + '" ContentType="' + ct + '"/>'; }).join('') +
        '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' +
        '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
        '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>' +
        '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
        slideOverrides.join('') + '</Types>'
    });
    entries.push({
      name: '_rels/.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>'
    });
    entries.push({
      name: 'ppt/presentation.xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
        '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>' +
        '<p:sldIdLst>' + sldIdLst.join('') + '</p:sldIdLst>' +
        '<p:sldSz cx="' + W + '" cy="' + H + '" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'
    });
    entries.push({
      name: 'ppt/_rels/presentation.xml.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + presRels.join('') + '</Relationships>'
    });
    entries.push({
      name: 'ppt/slideMasters/slideMaster1.xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
        '<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FBF8F1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>' +
        '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
        '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>'
    });
    entries.push({
      name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>'
    });
    entries.push({
      name: 'ppt/slideLayouts/slideLayout1.xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">' +
        '<p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>'
    });
    entries.push({
      name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>'
    });
    entries.push({
      name: 'ppt/theme/theme1.xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="MathLab">' +
        '<a:themeElements><a:clrScheme name="MathLab">' +
        '<a:dk1><a:srgbClr val="0D2B5B"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>' +
        '<a:dk2><a:srgbClr val="1D2433"/></a:dk2><a:lt2><a:srgbClr val="FBF8F1"/></a:lt2>' +
        '<a:accent1><a:srgbClr val="0D2B5B"/></a:accent1><a:accent2><a:srgbClr val="F7B500"/></a:accent2>' +
        '<a:accent3><a:srgbClr val="1E88E5"/></a:accent3><a:accent4><a:srgbClr val="2E7D32"/></a:accent4>' +
        '<a:accent5><a:srgbClr val="9A4600"/></a:accent5><a:accent6><a:srgbClr val="6A1B9A"/></a:accent6>' +
        '<a:hlink><a:srgbClr val="1E88E5"/></a:hlink><a:folHlink><a:srgbClr val="6A1B9A"/></a:folHlink></a:clrScheme>' +
        '<a:fontScheme name="MathLab"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>' +
        '<a:fmtScheme name="MathLab"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>' +
        '<a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>' +
        '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
        '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>'
    });

    return buildZip(entries);
  }

  async function toPptxBlob(material, opts) {
    opts = opts || {};
    const plan = C.slidePlan(material, { gabarito: !!opts.gabarito });
    const images = {};
    for (let i = 0; i < plan.slides.length; i++) {
      if (plan.slides[i].svg) {
        const png = await svgToPngBytes(plan.slides[i].svg);
        if (png) images[i] = png;
      }
    }
    const bytes = buildPptxBytes(material, Object.assign({}, opts, { images }));
    return new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  }

  return { latexToText, autoFontSize, mdToLines, buildPptxBytes, toPptxBlob, buildZip, pngSize, jpegSize, webpSize, imageSize };
});
