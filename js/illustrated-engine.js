/* MathLab Illustrated Engine v1.8.1
 * Ilustrações vetoriais determinísticas, offline e semanticamente conservadoras.
 * Só desenha quando identifica um conceito e uma representação com correspondência explícita.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MathLabIllustratedEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VERSION = '1.9.0';
  let svgSequence = 0;
  const NS = 'http://www.w3.org/2000/svg';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const numberTokens = (s) => (String(s || '').match(/(?<![\w])[-−]?\d+(?:[.,]\d+)?(?![\w])/g) || [])
    .map((x) => Number(x.replace(',', '.').replace('−', '-'))).filter(Number.isFinite);

  function svgFrame(title, desc, body, viewBox) {
    const id = 'mlie-' + plain(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 18) + '-' + (++svgSequence);
    return '<svg xmlns="' + NS + '" viewBox="' + (viewBox || '0 0 640 260') + '" role="img" aria-labelledby="' + id + '-title ' + id + '-desc">' +
      '<title id="' + id + '-title">' + esc(title) + '</title><desc id="' + id + '-desc">' + esc(desc) + '</desc>' +
      '<rect x="8" y="8" width="624" height="244" rx="18" fill="#fffefb" stroke="#0D2B5B" stroke-width="3"/>' + body + '</svg>';
  }

  function fractionSvg(n, d) {
    const valid = Number.isInteger(n) && Number.isInteger(d) && d > 0 && n >= 0 && n <= d && d <= 12;
    if (!valid) return '';
    const x = 210, y = 66, w = 220, h = 130, gap = 4, cell = (w - gap * (d - 1)) / d;
    let cells = '';
    for (let i = 0; i < d; i++) {
      const xx = x + i * (cell + gap);
      cells += '<rect x="' + xx.toFixed(2) + '" y="' + y + '" width="' + cell.toFixed(2) + '" height="' + h + '" rx="5" fill="' + (i < n ? '#F7B500' : '#E8F1FA') + '" stroke="#0D2B5B" stroke-width="2"/>';
    }
    const body = '<text x="320" y="45" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Partes iguais do inteiro</text>' +
      cells + '<text x="320" y="224" text-anchor="middle" font-size="24" font-weight="700" fill="#1E5FC8">' + n + '/' + d + '</text>' +
      '<text x="320" y="245" text-anchor="middle" font-size="13" fill="#334155">' + n + ' parte(s) destacada(s) de ' + d + '</text>';
    return svgFrame('Representação de ' + n + '/' + d, 'O inteiro foi dividido em ' + d + ' partes iguais; ' + n + ' estão destacadas.', body);
  }

  function numberLineSvg(values) {
    const raw = Array.from(new Set(values)).filter(Number.isFinite);
    if (raw.length && (raw.length > 9 || raw.some((v) => !Number.isInteger(v) || v < -10 || v > 10))) return '';
    let vals = raw.sort((a,b)=>a-b);
    if (!vals.length) vals = [-3,-2,-1,0,1,2,3];
    if (vals.length < 2) return '';
    const min = Math.min(vals[0], 0), max = Math.max(vals[vals.length - 1], 0);
    const span = Math.max(1, max - min), x0 = 72, width = 496, y = 132;
    const x = (v) => x0 + ((v - min) / span) * width;
    let marks = '';
    for (let v = Math.ceil(min); v <= Math.floor(max); v++) {
      const xx = x(v);
      marks += '<line x1="' + xx + '" y1="' + (y-10) + '" x2="' + xx + '" y2="' + (y+10) + '" stroke="#0D2B5B" stroke-width="2"/>' +
        '<text x="' + xx + '" y="' + (y+38) + '" text-anchor="middle" font-size="17" fill="' + (v < 0 ? '#C62828' : v > 0 ? '#1E5FC8' : '#0D2B5B') + '">' + v + '</text>';
    }
    const body = '<text x="320" y="48" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Números na reta</text>' +
      '<line x1="' + x0 + '" y1="' + y + '" x2="' + (x0+width) + '" y2="' + y + '" stroke="#0D2B5B" stroke-width="4"/>' +
      '<path d="M ' + (x0+width-10) + ' ' + (y-8) + ' L ' + (x0+width) + ' ' + y + ' L ' + (x0+width-10) + ' ' + (y+8) + '" fill="none" stroke="#0D2B5B" stroke-width="3"/>' +
      marks + '<text x="320" y="222" text-anchor="middle" font-size="15" fill="#334155">À esquerda do zero: negativos. À direita: positivos.</text>';
    return svgFrame('Reta numérica', 'Representação de números inteiros em uma reta orientada, com negativos à esquerda e positivos à direita.', body);
  }

  function proportionSvg(values) {
    const a = values[0] || 2, b = values[1] || 3;
    if (!(a > 0 && b > 0 && a <= 12 && b <= 12)) return '';
    const total = a + b, unit = 460 / total, left = 90, y = 105, h = 62;
    const body = '<text x="320" y="48" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Comparando razões</text>' +
      '<rect x="' + left + '" y="' + y + '" width="' + (a*unit) + '" height="' + h + '" rx="6" fill="#F7B500" stroke="#0D2B5B" stroke-width="2"/>' +
      '<rect x="' + (left+a*unit) + '" y="' + y + '" width="' + (b*unit) + '" height="' + h + '" rx="6" fill="#9DD7F3" stroke="#0D2B5B" stroke-width="2"/>' +
      '<text x="' + (left+a*unit/2) + '" y="143" text-anchor="middle" font-size="23" font-weight="700" fill="#0D2B5B">' + a + '</text>' +
      '<text x="' + (left+a*unit+b*unit/2) + '" y="143" text-anchor="middle" font-size="23" font-weight="700" fill="#0D2B5B">' + b + '</text>' +
      '<text x="320" y="208" text-anchor="middle" font-size="22" font-weight="700" fill="#1E5FC8">Razão ' + a + ':' + b + '</text>' +
      '<text x="320" y="232" text-anchor="middle" font-size="14" fill="#334155">A comparação mantém a ordem das grandezas.</text>';
    return svgFrame('Representação da razão ' + a + ':' + b, 'Duas partes são comparadas na razão ' + a + ' para ' + b + '.', body);
  }

  function geometrySvg(kind) {
    let shape = '';
    if (kind === 'triangulo') shape = '<polygon points="320,55 190,205 450,205" fill="#F7B500" fill-opacity=".72" stroke="#0D2B5B" stroke-width="5"/>';
    else if (kind === 'quadrado') shape = '<rect x="220" y="55" width="200" height="150" fill="#9DD7F3" stroke="#0D2B5B" stroke-width="5"/>';
    else if (kind === 'retangulo') shape = '<rect x="165" y="75" width="310" height="130" fill="#9DD7F3" stroke="#0D2B5B" stroke-width="5"/>';
    else if (kind === 'circulo') shape = '<circle cx="320" cy="130" r="82" fill="#F7B500" fill-opacity=".72" stroke="#0D2B5B" stroke-width="5"/>';
    if (!shape) return '';
    return svgFrame('Figura geométrica: ' + kind, 'Representação esquemática de ' + kind + '.', shape);
  }

  function timelineSvg(years) {
    const vals = Array.from(new Set(years)).filter((v) => Number.isInteger(v) && v >= 1000 && v <= 2100).sort((a,b)=>a-b);
    if (vals.length < 2 || vals.length > 5) return '';
    const left = 90, width = 460, y = 132;
    const min = vals[0], max = vals[vals.length-1] || min+1;
    const positions = vals.map((v) => left + ((v-min)/(max-min || 1))*width);
    const marks = vals.map((v,i) => '<circle cx="' + positions[i] + '" cy="' + y + '" r="9" fill="#F7B500" stroke="#0D2B5B" stroke-width="3"/>' +
      '<line x1="' + positions[i] + '" y1="' + (y+10) + '" x2="' + positions[i] + '" y2="' + (y+32) + '" stroke="#0D2B5B" stroke-width="2"/>' +
      '<text x="' + positions[i] + '" y="' + (y+57) + '" text-anchor="middle" font-size="17" fill="#1E5FC8">' + v + '</text>').join('');
    const body = '<text x="320" y="48" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Linha do tempo</text>' +
      '<line x1="' + left + '" y1="' + y + '" x2="' + (left+width) + '" y2="' + y + '" stroke="#0D2B5B" stroke-width="4"/>' + marks +
      '<text x="320" y="222" text-anchor="middle" font-size="14" fill="#334155">Marcos cronológicos mencionados no material.</text>';
    return svgFrame('Linha do tempo', 'Eixo cronológico com os anos ' + vals.join(', ') + '.', body);
  }

  function waterMoleculeSvg() {
    const body = '<text x="320" y="42" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Molécula de água · H₂O</text>' +
      '<line x1="275" y1="130" x2="215" y2="90" stroke="#0D2B5B" stroke-width="9" stroke-linecap="round"/>' +
      '<line x1="365" y1="130" x2="425" y2="90" stroke="#0D2B5B" stroke-width="9" stroke-linecap="round"/>' +
      '<circle cx="320" cy="150" r="48" fill="#F7B500" stroke="#0D2B5B" stroke-width="4"/>' +
      '<circle cx="205" cy="82" r="31" fill="#9DD7F3" stroke="#0D2B5B" stroke-width="4"/>' +
      '<circle cx="435" cy="82" r="31" fill="#9DD7F3" stroke="#0D2B5B" stroke-width="4"/>' +
      '<text x="320" y="159" text-anchor="middle" font-size="27" font-weight="700" fill="#0D2B5B">O</text>' +
      '<text x="205" y="91" text-anchor="middle" font-size="23" font-weight="700" fill="#0D2B5B">H</text>' +
      '<text x="435" y="91" text-anchor="middle" font-size="23" font-weight="700" fill="#0D2B5B">H</text>' +
      '<text x="320" y="225" text-anchor="middle" font-size="14" fill="#334155">1 átomo de oxigênio e 2 de hidrogênio.</text>';
    return svgFrame('Molécula de água H2O', 'Modelo esquemático da molécula H2O: um átomo de oxigênio ligado a dois átomos de hidrogênio.', body);
  }

  function cellSvg(kind) {
    const plant = kind === 'vegetal';
    const outer = plant
      ? '<rect x="115" y="62" width="410" height="145" rx="24" fill="#E8F4D7" stroke="#2E7D32" stroke-width="8"/><rect x="128" y="74" width="384" height="121" rx="18" fill="#F8F3E6" stroke="#0D2B5B" stroke-width="3"/>'
      : '<ellipse cx="320" cy="135" rx="215" ry="82" fill="#F8E7D7" stroke="#0D2B5B" stroke-width="5"/>';
    const chloroplasts = plant
      ? '<ellipse cx="205" cy="105" rx="24" ry="10" fill="#7CB342" stroke="#2E7D32" stroke-width="3"/><ellipse cx="435" cy="166" rx="24" ry="10" fill="#7CB342" stroke="#2E7D32" stroke-width="3"/>'
      : '';
    const body = '<text x="320" y="40" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Célula ' + (plant ? 'vegetal' : 'animal') + '</text>' +
      outer + '<circle cx="320" cy="132" r="34" fill="#B9A2D8" stroke="#6A1B9A" stroke-width="3"/>' +
      '<circle cx="320" cy="132" r="11" fill="#6A1B9A"/>' + chloroplasts +
      '<text x="320" y="235" text-anchor="middle" font-size="14" fill="#334155">' + (plant ? 'Parede celular, membrana, núcleo e cloroplastos (esquema).' : 'Membrana, citoplasma e núcleo (esquema).') + '</text>';
    return svgFrame('Célula ' + kind, 'Representação esquemática de uma célula ' + kind + '.', body);
  }

  function vectorSvg(xv, yv) {
    if (![xv,yv].every(Number.isFinite) || Math.abs(xv)>10 || Math.abs(yv)>10) return '';
    const ox=320, oy=150, scale=10, ex=ox+xv*scale, ey=oy-yv*scale;
    const body = '<text x="320" y="42" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Vetor no plano cartesiano</text>' +
      '<line x1="95" y1="' + oy + '" x2="545" y2="' + oy + '" stroke="#0D2B5B" stroke-width="2"/>' +
      '<line x1="' + ox + '" y1="220" x2="' + ox + '" y2="60" stroke="#0D2B5B" stroke-width="2"/>' +
      '<line x1="' + ox + '" y1="' + oy + '" x2="' + ex + '" y2="' + ey + '" stroke="#C62828" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M ' + (ex-12) + ' ' + (ey+2) + ' L ' + ex + ' ' + ey + ' L ' + (ex-3) + ' ' + (ey+14) + '" fill="none" stroke="#C62828" stroke-width="4"/>' +
      '<circle cx="' + ex + '" cy="' + ey + '" r="6" fill="#C62828"/>' +
      '<text x="400" y="230" text-anchor="middle" font-size="18" font-weight="700" fill="#1E5FC8">v = (' + xv + ', ' + yv + ')</text>';
    return svgFrame('Vetor (' + xv + ', ' + yv + ')', 'Vetor com componentes x igual a ' + xv + ' e y igual a ' + yv + '.', body);
  }

  function pendulumSvg() {
    const body = '<text x="320" y="42" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Pêndulo simples</text>' +
      '<path d="M 185 82 Q 320 25 455 82" fill="none" stroke="#94A3B8" stroke-width="2" stroke-dasharray="6 6"/>' +
      '<circle cx="320" cy="75" r="8" fill="#0D2B5B"/>' +
      '<line x1="320" y1="75" x2="410" y2="190" stroke="#0D2B5B" stroke-width="4"/>' +
      '<circle cx="410" cy="190" r="25" fill="#F7B500" stroke="#0D2B5B" stroke-width="4"/>' +
      '<path d="M 260 190 A 100 100 0 0 0 410 190" fill="none" stroke="#1E5FC8" stroke-width="3" stroke-dasharray="7 5"/>' +
      '<text x="320" y="232" text-anchor="middle" font-size="14" fill="#334155">Modelo esquemático de oscilação.</text>';
    return svgFrame('Pêndulo simples', 'Pêndulo idealizado com ponto de suspensão, fio e massa oscilante.', body);
  }


  function barChartSvg(rows) {
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 8) return '';
    const labels = rows.map((r) => String(r.label || '').trim());
    const values = rows.map((r) => Number(r.value));
    const keys = labels.map((s) => plain(s));
    if (labels.some((s) => !s || s.length > 24) || new Set(keys).size !== keys.length) return '';
    if (!values.every((v) => Number.isFinite(v) && v >= 0 && v <= 100000) || !values.some((v) => v > 0)) return '';
    const max = Math.max(...values);
    const top = 70, bottom = 198, left = 105, width = 430, height = bottom - top;
    const step = width / rows.length, barWidth = Math.min(42, step * 0.68);
    const niceMax = max <= 4 ? Math.ceil(max) : Math.ceil(max / 4) * 4;
    const grid = [];
    for (let i = 0; i <= 4; i++) {
      const value = niceMax * i / 4;
      const y = bottom - (value / niceMax) * height;
      grid.push('<line x1="' + left + '" y1="' + y.toFixed(2) + '" x2="' + (left + width) + '" y2="' + y.toFixed(2) + '" stroke="#D9E2EF" stroke-width="1"/>' +
        '<text x="' + (left - 12) + '" y="' + (y + 4).toFixed(2) + '" text-anchor="end" font-size="11" fill="#475569">' + (Number.isInteger(value) ? value : Number(value.toFixed(2))) + '</text>');
    }
    const bars = rows.map((r, i) => {
      const value = values[i], x = left + i * step + (step - barWidth) / 2;
      const h = value / niceMax * height, y = bottom - h;
      const cx = x + barWidth / 2;
      const label = labels[i];
      return '<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + barWidth.toFixed(2) + '" height="' + Math.max(0, h).toFixed(2) + '" rx="4" fill="#F7B500" stroke="#0D2B5B" stroke-width="1.5"/>' +
        '<text x="' + cx.toFixed(2) + '" y="' + Math.max(60, y - 7).toFixed(2) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#0D2B5B">' + esc(String(value).replace('.', ',')) + '</text>' +
        '<text x="' + cx.toFixed(2) + '" y="218" text-anchor="end" transform="rotate(-28 ' + cx.toFixed(2) + ' 218)" font-size="11" fill="#334155">' + esc(label) + '</text>';
    }).join('');
    const body = '<text x="320" y="40" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Gráfico de barras</text>' +
      grid.join('') + '<line x1="' + left + '" y1="' + bottom + '" x2="' + (left + width) + '" y2="' + bottom + '" stroke="#0D2B5B" stroke-width="2"/>' + bars;
    return svgFrame('Gráfico de barras', 'Gráfico de barras com ' + rows.length + ' categorias e valores informados no material: ' + rows.map((r) => r.label + ', ' + r.value).join('; ') + '.', body);
  }



  function scatterRowsFromContent(content) {
    const lines = String(content || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > 12) return null;
    const rows = [];
    for (const line of lines) {
      const match = line.match(/^\(?\s*([-+]?\d+(?:[.,]\d+)?)\s*;\s*([-+]?\d+(?:[.,]\d+)?)\s*\)?$/);
      if (!match) return null;
      rows.push({ x: Number(match[1].replace(',', '.')), y: Number(match[2].replace(',', '.')) });
    }
    if (!rows.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) <= 100000 && Math.abs(p.y) <= 100000)) return null;
    if (new Set(rows.map((p) => p.x + '|' + p.y)).size !== rows.length) return null;
    return rows;
  }

  function scatterPlotSvg(rows) {
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 12 ||
        !rows.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) <= 100000 && Math.abs(p.y) <= 100000)) return '';
    if (new Set(rows.map((p) => p.x + '|' + p.y)).size !== rows.length) return '';
    const minX = Math.min(...rows.map((p) => p.x)), maxX = Math.max(...rows.map((p) => p.x));
    const minY = Math.min(...rows.map((p) => p.y)), maxY = Math.max(...rows.map((p) => p.y));
    const spanX = maxX - minX, spanY = maxY - minY;
    const padX = spanX > 0 ? spanX * 0.12 : Math.max(Math.abs(minX) * 0.12, 1);
    const padY = spanY > 0 ? spanY * 0.12 : Math.max(Math.abs(minY) * 0.12, 1);
    const x0 = minX - padX, x1 = maxX + padX, y0 = minY - padY, y1 = maxY + padY;
    const left = 100, top = 70, width = 440, height = 140, bottom = top + height;
    const px = (v) => left + (v - x0) / (x1 - x0) * width;
    const py = (v) => bottom - (v - y0) / (y1 - y0) * height;
    const fmt = (v) => Number(v.toFixed(2)).toString().replace('.', ',');
    const grid = [];
    for (let i = 0; i <= 4; i++) {
      const xv = x0 + (x1 - x0) * i / 4, yv = y0 + (y1 - y0) * i / 4;
      const xx = left + width * i / 4, yy = bottom - height * i / 4;
      grid.push('<line x1="' + xx.toFixed(2) + '" y1="' + top + '" x2="' + xx.toFixed(2) + '" y2="' + bottom + '" stroke="#D9E2EF" stroke-width="1"/>' +
        '<text x="' + xx.toFixed(2) + '" y="230" text-anchor="middle" font-size="11" fill="#475569">' + fmt(xv) + '</text>' +
        '<line x1="' + left + '" y1="' + yy.toFixed(2) + '" x2="' + (left + width) + '" y2="' + yy.toFixed(2) + '" stroke="#D9E2EF" stroke-width="1"/>' +
        '<text x="88" y="' + (yy + 4).toFixed(2) + '" text-anchor="end" font-size="11" fill="#475569">' + fmt(yv) + '</text>');
    }
    const points = rows.map((p) => '<circle cx="' + px(p.x).toFixed(2) + '" cy="' + py(p.y).toFixed(2) + '" r="5.5" fill="#F7B500" stroke="#0D2B5B" stroke-width="2"><title>(' + fmt(p.x) + ', ' + fmt(p.y) + ')</title></circle>').join('');
    const axes = '<text x="320" y="252" text-anchor="middle" font-size="13" font-weight="700" fill="#0D2B5B">Variável x</text>' +
      '<text x="28" y="140" text-anchor="middle" transform="rotate(-90 28 140)" font-size="13" font-weight="700" fill="#0D2B5B">Variável y</text>';
    const body = '<text x="320" y="38" text-anchor="middle" font-size="21" font-weight="700" fill="#0D2B5B">Diagrama de dispersão</text>' + grid.join('') + points + axes;
    return svgFrame('Diagrama de dispersão', 'Diagrama de dispersão com os pares ordenados: ' + rows.map((p) => '(' + fmt(p.x) + ', ' + fmt(p.y) + ')').join('; ') + '. Os pontos são mostrados sem linha de tendência nem cálculo de correlação.', body);
  }

  function chartRowsFromContent(content, maxRows) {
    const lines = String(content || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > maxRows) return null;
    const rows = [];
    for (const line of lines) {
      const match = line.match(/^(?:[-*+]\s*)?([^:=\n]{1,24}?)\s*:\s*([-+]?\d+(?:[.,]\d+)?)\s*$/);
      if (!match) return null;
      rows.push({ label: match[1].trim(), value: Number(match[2].replace(',', '.')) });
    }
    if (rows.some((r) => !r.label || !Number.isFinite(r.value)) ||
        new Set(rows.map((r) => plain(r.label))).size !== rows.length) return null;
    return rows;
  }

  function lineChartSvg(rows) {
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 8) return '';
    const values = rows.map((r) => Number(r.value));
    if (!values.every((v) => Number.isFinite(v) && Math.abs(v) <= 100000) || values.every((v) => v === values[0])) return '';
    const min = Math.min(0, ...values), max = Math.max(0, ...values);
    const range = max - min || 1, left = 100, top = 68, width = 440, height = 130, bottom = top + height;
    const x = (i) => left + i * width / (rows.length - 1);
    const y = (v) => bottom - (v - min) / range * height;
    const grid = [];
    for (let i = 0; i <= 4; i++) {
      const value = min + range * i / 4, yy = y(value);
      grid.push('<line x1="' + left + '" y1="' + yy.toFixed(2) + '" x2="' + (left + width) + '" y2="' + yy.toFixed(2) + '" stroke="#D9E2EF"/>' +
        '<text x="' + (left - 10) + '" y="' + (yy + 4).toFixed(2) + '" text-anchor="end" font-size="11" fill="#475569">' + Number(value.toFixed(2)).toString().replace('.', ',') + '</text>');
    }
    const points = rows.map((r, i) => x(i).toFixed(2) + ',' + y(values[i]).toFixed(2)).join(' ');
    const marks = rows.map((r, i) => '<circle cx="' + x(i).toFixed(2) + '" cy="' + y(values[i]).toFixed(2) + '" r="5" fill="#F7B500" stroke="#0D2B5B" stroke-width="2"/>' +
      '<text x="' + x(i).toFixed(2) + '" y="220" text-anchor="middle" font-size="11" fill="#334155">' + esc(r.label) + '</text>' +
      '<text x="' + x(i).toFixed(2) + '" y="' + Math.max(60, y(values[i]) - 9).toFixed(2) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#0D2B5B">' + esc(String(values[i]).replace('.', ',')) + '</text>').join('');
    const body = '<text x="320" y="40" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Gráfico de linhas</text>' +
      grid.join('') + '<polyline points="' + points + '" fill="none" stroke="#1E5FC8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' + marks;
    return svgFrame('Gráfico de linhas', 'Sequência ordenada de ' + rows.length + ' observações. Valores apresentados na ordem informada: ' + rows.map((r) => r.label + ', ' + r.value).join('; ') + '.', body);
  }

  function pieChartSvg(rows) {
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 6) return '';
    const values = rows.map((r) => Number(r.value));
    if (!values.every((v) => Number.isFinite(v) && v >= 0 && v <= 100000) || values.every((v) => v === 0)) return '';
    const total = values.reduce((sum, v) => sum + v, 0);
    if (!Number.isFinite(total) || total <= 0) return '';
    const cx = 245, cy = 137, radius = 82;
    const palette = ['#F7B500', '#1E88E5', '#2E7D32', '#F57C00', '#6A1B9A', '#C62828'];
    let angle = -Math.PI / 2;
    const slices = rows.map((r, i) => {
      const fraction = values[i] / total;
      if (fraction === 0) return '';
      const next = angle + fraction * Math.PI * 2;
      const x1 = cx + radius * Math.cos(angle), y1 = cy + radius * Math.sin(angle);
      const x2 = cx + radius * Math.cos(next), y2 = cy + radius * Math.sin(next);
      const large = next - angle > Math.PI ? 1 : 0;
      const path = 'M ' + cx + ' ' + cy + ' L ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A ' + radius + ' ' + radius + ' 0 ' + large + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + ' Z';
      const result = '<path d="' + path + '" fill="' + palette[i] + '" stroke="#fffefb" stroke-width="2"/>';
      angle = next;
      return result;
    }).join('');
    const legend = rows.map((r, i) => {
      const yy = 72 + i * 34, pct = values[i] / total * 100;
      return '<rect x="390" y="' + (yy - 12) + '" width="13" height="13" rx="2" fill="' + palette[i] + '"/>' +
        '<text x="412" y="' + yy + '" font-size="13" fill="#0D2B5B">' + esc(r.label) + '</text>' +
        '<text x="590" y="' + yy + '" text-anchor="end" font-size="12" font-weight="700" fill="#334155">' + pct.toFixed(1).replace('.', ',') + '%</text>';
    }).join('');
    const body = '<text x="320" y="40" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Gráfico de setores</text>' +
      slices + legend + '<text x="245" y="244" text-anchor="middle" font-size="12" fill="#334155">Total: ' + total + '</text>';
    return svgFrame('Gráfico de setores', 'Distribuição de ' + rows.length + ' categorias. Total dos valores informados: ' + total + '. Percentuais calculados a partir desses valores.', body);
  }


  function parseFrequencyClasses(content) {
    const lines = String(content || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > 8) return null;
    const rows = [];
    for (const line of lines) {
      const match = line.match(/^(-?\d+(?:[.,]\d+)?)\s*(?:-|–|—|\ba\b)\s*(-?\d+(?:[.,]\d+)?)\s*:\s*(\d+)\s*$/i);
      if (!match) return null;
      rows.push({ start: Number(match[1].replace(',', '.')), end: Number(match[2].replace(',', '.')), frequency: Number(match[3]) });
    }
    if (!rows.every((r) => Number.isFinite(r.start) && Number.isFinite(r.end) && Number.isSafeInteger(r.frequency) && r.frequency >= 0 && r.frequency <= 100000)) return null;
    const width = rows[0].end - rows[0].start;
    if (!(width > 0) || rows.some((r, i) => !(r.end > r.start) || Math.abs((r.end - r.start) - width) > 1e-9 || (i > 0 && Math.abs(rows[i - 1].end - r.start) > 1e-9))) return null;
    if (!rows.some((r) => r.frequency > 0) || rows.reduce((sum, r) => sum + r.frequency, 0) > 100000) return null;
    return rows;
  }

  function frequencyTableSvg(rows) {
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 8) return '';
    const total = rows.reduce((sum, r) => sum + r.frequency, 0);
    if (!Number.isSafeInteger(total) || total <= 0) return '';
    const left = 72, top = 76, rowH = 25;
    const header = '<rect x="72" y="76" width="496" height="30" rx="5" fill="#0D2B5B"/>' +
      '<text x="161" y="96" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">Classe</text>' +
      '<text x="302" y="96" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">fi</text>' +
      '<text x="412" y="96" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">fr (%)</text>' +
      '<text x="520" y="96" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">Fac</text>';
    let cumulative = 0;
    const body = rows.map((r, i) => {
      cumulative += r.frequency;
      const y = top + 30 + i * rowH;
      const fill = i % 2 ? '#E8F1FA' : '#FFF8E1';
      return '<rect x="' + left + '" y="' + y + '" width="496" height="' + rowH + '" fill="' + fill + '" stroke="#D9E2EF"/>' +
        '<text x="161" y="' + (y + 17) + '" text-anchor="middle" font-size="12" fill="#0D2B5B">' + esc(String(r.start).replace('.', ',')) + ' a ' + esc(String(r.end).replace('.', ',')) + '</text>' +
        '<text x="302" y="' + (y + 17) + '" text-anchor="middle" font-size="12" fill="#0D2B5B">' + r.frequency + '</text>' +
        '<text x="412" y="' + (y + 17) + '" text-anchor="middle" font-size="12" fill="#0D2B5B">' + (r.frequency / total * 100).toFixed(1).replace('.', ',') + '</text>' +
        '<text x="520" y="' + (y + 17) + '" text-anchor="middle" font-size="12" fill="#0D2B5B">' + cumulative + '</text>';
    }).join('');
    const yTotal = top + 30 + rows.length * rowH;
    const footer = '<rect x="72" y="' + yTotal + '" width="496" height="27" fill="#DCE7F5" stroke="#0D2B5B"/>' +
      '<text x="161" y="' + (yTotal + 18) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#0D2B5B">Total</text>' +
      '<text x="302" y="' + (yTotal + 18) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#0D2B5B">' + total + '</text>' +
      '<text x="412" y="' + (yTotal + 18) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#0D2B5B">100,0</text>' +
      '<text x="520" y="' + (yTotal + 18) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#0D2B5B">' + total + '</text>';
    const bodySvg = '<text x="320" y="42" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Tabela de frequência</text>' + header + body + footer;
    return svgFrame('Tabela de frequência', 'Tabela com classes de mesma amplitude, frequências absolutas, frequências relativas percentuais e frequências acumuladas. Total de observações: ' + total + '.', bodySvg, '0 0 640 350');
  }

  function histogramSvg(rows) {
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 8) return '';
    const max = Math.max(...rows.map((r) => r.frequency));
    if (!(max > 0)) return '';
    const left = 92, top = 72, width = 456, bottom = 208, height = bottom - top;
    const niceMax = max <= 4 ? max : Math.ceil(max / 4) * 4;
    const step = width / rows.length;
    const grid = [];
    for (let i = 0; i <= 4; i++) {
      const value = niceMax * i / 4, y = bottom - value / niceMax * height;
      grid.push('<line x1="' + left + '" y1="' + y.toFixed(2) + '" x2="' + (left + width) + '" y2="' + y.toFixed(2) + '" stroke="#D9E2EF"/>' +
        '<text x="' + (left - 10) + '" y="' + (y + 4).toFixed(2) + '" text-anchor="end" font-size="11" fill="#475569">' + Number(value.toFixed(2)).toString().replace('.', ',') + '</text>');
    }
    const bars = rows.map((r, i) => {
      const h = r.frequency / niceMax * height, x = left + i * step, y = bottom - h;
      return '<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + step.toFixed(2) + '" height="' + h.toFixed(2) + '" fill="#F7B500" fill-opacity=".82" stroke="#0D2B5B" stroke-width="2"/>' +
        '<text x="' + (x + step / 2).toFixed(2) + '" y="' + Math.max(60, y - 7).toFixed(2) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#0D2B5B">' + r.frequency + '</text>' +
        '<text x="' + (x + step / 2).toFixed(2) + '" y="228" text-anchor="middle" font-size="11" fill="#334155">' + esc(String(r.start).replace('.', ',')) + ' a ' + esc(String(r.end).replace('.', ',')) + '</text>';
    }).join('');
    const total = rows.reduce((sum, r) => sum + r.frequency, 0);
    const body = '<text x="320" y="40" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Histograma</text>' +
      grid.join('') + bars + '<text x="320" y="250" text-anchor="middle" font-size="12" fill="#334155">Total de observações: ' + total + '</text>';
    return svgFrame('Histograma', 'Histograma de ' + rows.length + ' classes contíguas de mesma amplitude. As alturas representam as frequências absolutas informadas. Total: ' + total + '.', body);
  }


  function parseBoxplotValues(content) {
    const lines = String(content || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length < 5 || lines.length > 30) return null;
    const values = [];
    for (const line of lines) {
      const match = line.match(/^[-+]?\d+(?:[.,]\d+)?$/);
      if (!match) return null;
      const value = Number(line.replace(',', '.'));
      if (!Number.isFinite(value) || Math.abs(value) > 100000) return null;
      values.push(value);
    }
    return values;
  }

  function medianOf(sorted) {
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function boxplotSummary(values) {
    if (!Array.isArray(values) || values.length < 5 || values.length > 30 ||
        !values.every((v) => Number.isFinite(v) && Math.abs(v) <= 100000)) return null;
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const lower = sorted.slice(0, mid);
    const upper = sorted.slice(Math.ceil(sorted.length / 2));
    return {
      min: sorted[0],
      q1: medianOf(lower),
      median: medianOf(sorted),
      q3: medianOf(upper),
      max: sorted[sorted.length - 1],
      count: sorted.length
    };
  }

  function boxplotSvg(values) {
    const s = boxplotSummary(values);
    if (!s || !(s.max > s.min)) return '';
    const span = s.max - s.min;
    const pad = span * 0.12 || Math.max(Math.abs(s.min) * 0.12, 1);
    const lo = s.min - pad, hi = s.max + pad;
    const left = 86, width = 468, y = 142;
    const px = (v) => left + (v - lo) / (hi - lo) * width;
    const fmt = (v) => Number(v.toFixed(3)).toString().replace('.', ',');
    const xMin = px(s.min), xQ1 = px(s.q1), xMed = px(s.median), xQ3 = px(s.q3), xMax = px(s.max);
    const ticks = Array.from({length:5}, (_,i) => {
      const v = lo + (hi-lo)*i/4, x = left + width*i/4;
      return '<line x1="' + x.toFixed(2) + '" y1="82" x2="' + x.toFixed(2) + '" y2="198" stroke="#D9E2EF"/>' +
        '<text x="' + x.toFixed(2) + '" y="222" text-anchor="middle" font-size="11" fill="#475569">' + fmt(v) + '</text>';
    }).join('');
    const body = '<text x="320" y="42" text-anchor="middle" font-size="22" font-weight="700" fill="#0D2B5B">Diagrama de caixa</text>' +
      ticks +
      '<line x1="' + xMin.toFixed(2) + '" y1="' + y + '" x2="' + xMax.toFixed(2) + '" y2="' + y + '" stroke="#0D2B5B" stroke-width="3"/>' +
      '<line x1="' + xMin.toFixed(2) + '" y1="124" x2="' + xMin.toFixed(2) + '" y2="160" stroke="#0D2B5B" stroke-width="3"/>' +
      '<line x1="' + xMax.toFixed(2) + '" y1="124" x2="' + xMax.toFixed(2) + '" y2="160" stroke="#0D2B5B" stroke-width="3"/>' +
      '<rect x="' + xQ1.toFixed(2) + '" y="108" width="' + Math.max(1,xQ3-xQ1).toFixed(2) + '" height="68" rx="5" fill="#F7B500" fill-opacity=".72" stroke="#0D2B5B" stroke-width="3"/>' +
      '<line x1="' + xMed.toFixed(2) + '" y1="108" x2="' + xMed.toFixed(2) + '" y2="176" stroke="#C62828" stroke-width="4"/>' +
      '<text x="320" y="250" text-anchor="middle" font-size="13" fill="#334155">n = ' + s.count + ' observações · mínimo ' + fmt(s.min) + ' · Q1 ' + fmt(s.q1) + ' · mediana ' + fmt(s.median) + ' · Q3 ' + fmt(s.q3) + ' · máximo ' + fmt(s.max) + '</text>';
    const desc = 'Diagrama de caixa com ' + s.count + ' observações. Mínimo: ' + fmt(s.min) + '; primeiro quartil: ' + fmt(s.q1) + '; mediana: ' + fmt(s.median) + '; terceiro quartil: ' + fmt(s.q3) + '; máximo: ' + fmt(s.max) + '. Quartis calculados pela mediana das metades, excluindo a mediana central quando a quantidade é ímpar. Os extremos são mínimo e máximo observados, sem classificação de valores atípicos.';
    return svgFrame('Diagrama de caixa', desc, body, '0 0 640 280');
  }

  function planComposition(input) {
    const content = String(input && input.content || '');
    const plainText = content
      .replace(/\x60{3}[\s\S]*?\x60{3}/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\$\$?[\s\S]*?\$\$?/g, ' ')
      .replace(/[\x60*_>#|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const words = plainText ? plainText.split(' ').filter(Boolean).length : 0;
    const complex = /(^|\n)\s*(?:[-*+]\s+|\d+[.)]\s+|#{1,6}\s+|\|.*\|)/m.test(content);
    if (complex || words > 110) return { layout: 'stacked', reason: complex ? 'estrutura textual complexa' : 'texto extenso', words };
    if (words < 28) return { layout: 'focus', reason: 'texto breve, priorizar a representação', words };
    return { layout: 'side', reason: 'texto e representação podem compartilhar a página', words };
  }

  function coefficient(token, defaultValue) {
    if (token == null || token === '') return defaultValue;
    const t = String(token).replace(/\s+/g, '').replace(',', '.');
    if (t === '+') return 1;
    if (t === '-') return -1;
    return Number(t);
  }

  function functionGraphSvg(kind, values, equation) {
    if (!Array.isArray(values) || values.length !== (kind === 'quadratic-function' ? 3 : 2) || !values.every(Number.isFinite)) return '';
    if (values.some((v) => Math.abs(v) > 5)) return '';
    const xmin = -5, xmax = 5, ymin = -10, ymax = 10;
    const left = 100, top = 70, width = 440, height = 145;
    const px = (x) => left + ((x - xmin) / (xmax - xmin)) * width;
    const py = (y) => top + ((ymax - y) / (ymax - ymin)) * height;
    const grid = [];
    for (let x = xmin; x <= xmax; x++) {
      grid.push('<line x1="' + px(x) + '" y1="' + top + '" x2="' + px(x) + '" y2="' + (top + height) + '" stroke="#D9E2EF" stroke-width="1"/>' +
        '<text x="' + px(x) + '" y="' + (top + height + 18) + '" text-anchor="middle" font-size="11" fill="#475569">' + x + '</text>');
    }
    for (let y = ymin; y <= ymax; y += 2) {
      grid.push('<line x1="' + left + '" y1="' + py(y) + '" x2="' + (left + width) + '" y2="' + py(y) + '" stroke="#D9E2EF" stroke-width="1"/>' +
        (y !== 0 ? '<text x="' + (left - 12) + '" y="' + (py(y) + 4) + '" text-anchor="end" font-size="11" fill="#475569">' + y + '</text>' : ''));
    }
    let path = '', active = false;
    for (let i = 0; i <= 120; i++) {
      const x = xmin + (xmax - xmin) * i / 120;
      const y = kind === 'linear-function' ? values[0] * x + values[1] : values[0] * x * x + values[1] * x + values[2];
      if (y < ymin || y > ymax || !Number.isFinite(y)) { active = false; continue; }
      path += (active ? ' L ' : ' M ') + px(x).toFixed(2) + ' ' + py(y).toFixed(2);
      active = true;
    }
    if (!path) return '';
    const axes = '<line x1="' + left + '" y1="' + py(0) + '" x2="' + (left + width) + '" y2="' + py(0) + '" stroke="#0D2B5B" stroke-width="2.5"/>' +
      '<line x1="' + px(0) + '" y1="' + top + '" x2="' + px(0) + '" y2="' + (top + height) + '" stroke="#0D2B5B" stroke-width="2.5"/>' +
      '<text x="555" y="' + (py(0) - 7) + '" font-size="14" font-weight="700" fill="#0D2B5B">x</text><text x="' + (px(0) + 8) + '" y="64" font-size="14" font-weight="700" fill="#0D2B5B">y</text>';
    const curve = '<path d="' + path + '" fill="none" stroke="#C62828" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
    const label = kind === 'linear-function' ? 'Função afim' : 'Função quadrática';
    const body = '<text x="320" y="35" text-anchor="middle" font-size="21" font-weight="700" fill="#0D2B5B">' + label + '</text>' +
      grid.join('') + axes + curve +
      '<text x="320" y="252" text-anchor="middle" font-size="14" font-weight="700" fill="#1E5FC8">' + esc(equation || '') + '</text>';
    return svgFrame('Gráfico de ' + label.toLowerCase(), 'Gráfico esquemático da expressão ' + (equation || '') + ', na janela x de menos 5 a 5 e y de menos 10 a 10.', body);
  }

  function infer(input) {
    const title = String(input && input.title || '');
    const content = String(input && input.content || '');
    const topic = String(input && input.topic || '');
    const text = plain([title, content, topic].join(' '));
    const nums = numberTokens([title, content].join(' '));
    const equationCount = (content.match(/(?:\by\b|f\s*\(\s*x\s*\))\s*=/gi) || []).length;
    if (equationCount === 1) {
      const quad = content.match(/(?:\by\b|f\s*\(\s*x\s*\))\s*=\s*([+-]?(?:\d+(?:[.,]\d+)?)?)\s*x(?:\^2|²)\s*([+-]\s*(?:\d+(?:[.,]\d+)?)?\s*x)?\s*([+-]\s*\d+(?:[.,]\d+)?)?/i);
      if (quad && (/funcao quadratica|parabola|grafico/.test(text) || /f\s*\(/i.test(content))) {
        const values = [coefficient(quad[1], 1), coefficient(quad[2] ? quad[2].replace(/x/i, '') : '', 0), coefficient(quad[3], 0)];
        if (values.every(Number.isFinite) && values.every((v) => Math.abs(v) <= 5)) {
          return { kind: 'quadratic-function', confidence: 'high', evidence: 'equação quadrática explícita com coeficientes identificados', values, equation: quad[0].replace(/\s+/g, ' ').trim() };
        }
        return { kind: 'none', confidence: 'none', evidence: 'coeficientes fora do intervalo gráfico suportado', values: [] };
      }
      const linear = content.match(/(?:\by\b|f\s*\(\s*x\s*\))\s*=\s*([+-]?(?:\d+(?:[.,]\d+)?)?)\s*x(?!\s*(?:\^|²))\s*([+-]\s*\d+(?:[.,]\d+)?)?/i);
      if (linear && (/funcao afim|funcao linear|grafico/.test(text) || /f\s*\(/i.test(content))) {
        const values = [coefficient(linear[1], 1), coefficient(linear[2], 0)];
        if (values.every(Number.isFinite) && values.every((v) => Math.abs(v) <= 5)) {
          return { kind: 'linear-function', confidence: 'high', evidence: 'equação afim explícita com coeficientes identificados', values, equation: linear[0].replace(/\s+/g, ' ').trim() };
        }
        return { kind: 'none', confidence: 'none', evidence: 'coeficientes fora do intervalo gráfico suportado', values: [] };
      }
    }

    if (/diagrama de dispersao|grafico de dispersao/.test(text)) {
      const points = scatterRowsFromContent(input && input.content);
      if (points) return { kind: 'scatter-plot', confidence: 'high', evidence: 'pares ordenados explícitos em linhas separadas', values: points };
      return { kind: 'none', confidence: 'none', evidence: 'diagrama de dispersão sem pares ordenados válidos e explícitos', values: [] };
    }

    const chartKind = /grafico de barras|grafico de colunas/.test(text) ? 'bar-chart'
      : /grafico de linhas/.test(text) ? 'line-chart'
      : /grafico de setores|grafico de pizza/.test(text) ? 'pie-chart' : '';
    if (chartKind) {
      const rows = chartRowsFromContent(input && input.content, chartKind === 'pie-chart' ? 6 : 8);
      const valid = rows && (chartKind === 'line-chart'
        ? rows.every((r) => Math.abs(r.value) <= 100000) && !rows.every((r) => r.value === rows[0].value)
        : rows.every((r) => r.value >= 0 && r.value <= 100000) && rows.some((r) => r.value > 0));
      if (valid) return { kind: chartKind, confidence: 'high', evidence: 'rótulos e valores numéricos explícitos em linhas estruturadas', values: rows };
      return { kind: 'none', confidence: 'none', evidence: 'gráfico sem quantidade válida de categorias distintas e valores explícitos', values: [] };
    }

    const frequencyKind = /tabela de frequencia/.test(text) ? 'frequency-table'
      : /histograma/.test(text) ? 'histogram' : '';
    if (frequencyKind) {
      const rows = parseFrequencyClasses(input && input.content);
      if (rows) return { kind: frequencyKind, confidence: 'high', evidence: 'intervalos contíguos de mesma amplitude e frequências absolutas inteiras explícitas', values: rows };
      return { kind: 'none', confidence: 'none', evidence: 'classes ou frequências inválidas, incompletas ou não contíguas', values: [] };
    }

    if (/diagrama de caixa|boxplot/.test(text)) {
      const values = parseBoxplotValues(input && input.content);
      const summary = values && boxplotSummary(values);
      if (summary && summary.max > summary.min) return { kind: 'boxplot', confidence: 'high', evidence: 'cinco a trinta observações numéricas explícitas, uma por linha', values };
      return { kind: 'none', confidence: 'none', evidence: 'diagrama de caixa exige cinco a trinta observações numéricas válidas, com variação', values: [] };
    }

    const vectorMatch = String(input && input.content || '').match(/vetor\s*\(\s*([-+]?\d+(?:[.,]\d+)?)\s*[,;]\s*([-+]?\d+(?:[.,]\d+)?)\s*\)/i);
    if (vectorMatch) return { kind: 'vector', confidence: 'high', evidence: 'componentes explícitas em notação vetorial', values: [Number(vectorMatch[1].replace(',', '.')), Number(vectorMatch[2].replace(',', '.'))] };
    if (/\bh2o\b/.test(text)) return { kind: 'water-molecule', confidence: 'high', evidence: 'fórmula molecular H2O explícita', values: [] };
    if (/celula vegetal/.test(text) && /celula animal/.test(text)) return { kind: 'none', confidence: 'none', evidence: 'comparação entre tipos celulares exige duas representações coordenadas', values: [] };
    if (/celula vegetal/.test(text)) return { kind: 'cell', confidence: 'high', evidence: 'tipo celular explicitamente identificado como vegetal', values: ['vegetal'] };
    if (/celula animal/.test(text)) return { kind: 'cell', confidence: 'high', evidence: 'tipo celular explicitamente identificado como animal', values: ['animal'] };
    if (/pendulo simples/.test(text)) return { kind: 'pendulum', confidence: 'high', evidence: 'modelo de pêndulo simples explicitamente nomeado', values: [] };
    if (/linha do tempo|cronologia/.test(text)) {
      const years = (String(input && input.content || '').match(/\b(?:1[0-9]{3}|20[0-9]{2})\b/g) || []).map(Number);
      return years.length >= 2 ? { kind: 'timeline', confidence: 'high', evidence: 'dois ou mais anos explícitos em contexto cronológico', values: years } : { kind: 'none', confidence: 'none', evidence: 'linha do tempo sem dois anos explícitos', values: [] };
    }
    if (/fracoes?|numerador|denominador|parte(s)? do inteiro|numero racional/.test(text)) {
      let n = null, d = null;
      for (const token of [String(input && input.title || ''), content]) {
        const m = token.match(/(^|[^\w])([0-9]{1,2})\s*\/\s*([0-9]{1,2})(?!\w)/);
        if (m) { n = Number(m[2]); d = Number(m[3]); break; }
      }
      return { kind: 'fraction', confidence: 'high', evidence: 'vocabulário explícito de frações', values: [n,d] };
    }
    if (/reta numerica|numeros inteiros|inteiros positivos|inteiros negativos/.test(text)) {
      return { kind: 'number-line', confidence: 'high', evidence: 'referência explícita a números inteiros ou reta numérica', values: nums.slice(0,9) };
    }
    if (/proporcao|razao entre|grandezas proporcionais/.test(text)) {
      return nums.length >= 2
        ? { kind: 'proportion', confidence: 'high', evidence: 'vocabulário explícito de razão ou proporção com dois valores identificados', values: nums.slice(0,2) }
        : { kind: 'none', confidence: 'none', evidence: 'razão/proporção sem valores explícitos para representar', values: [] };
    }
    if (/triangulo/.test(text)) return { kind: 'geometry', confidence: 'high', evidence: 'figura geométrica nomeada', values: ['triangulo'] };
    if (/quadrado/.test(text)) return { kind: 'geometry', confidence: 'high', evidence: 'figura geométrica nomeada', values: ['quadrado'] };
    if (/retangulo/.test(text)) return { kind: 'geometry', confidence: 'high', evidence: 'figura geométrica nomeada', values: ['retangulo'] };
    if (/circulo|circunferencia/.test(text)) return { kind: 'geometry', confidence: 'high', evidence: 'figura geométrica nomeada', values: ['circulo'] };
    return { kind: 'none', confidence: 'none', evidence: 'nenhuma representação segura identificada', values: [] };
  }

  function render(spec) {
    if (!spec || !spec.kind) return '';
    if (spec.kind === 'linear-function') return functionGraphSvg(spec.kind, spec.values, spec.equation);
    if (spec.kind === 'quadratic-function') return functionGraphSvg(spec.kind, spec.values, spec.equation);
    if (spec.kind === 'fraction') return spec.values && spec.values.every((v) => Number.isInteger(v)) ? fractionSvg(spec.values[0], spec.values[1]) : '';
    if (spec.kind === 'number-line') return numberLineSvg(spec.values || []);
    if (spec.kind === 'proportion') return proportionSvg(spec.values || []);
    if (spec.kind === 'timeline') return timelineSvg(spec.values || []);
    if (spec.kind === 'water-molecule') return waterMoleculeSvg();
    if (spec.kind === 'cell') return cellSvg(spec.values && spec.values[0]);
    if (spec.kind === 'bar-chart') return barChartSvg(spec.values || []);
    if (spec.kind === 'scatter-plot') return scatterPlotSvg(spec.values || []);
    if (spec.kind === 'line-chart') return lineChartSvg(spec.values || []);
    if (spec.kind === 'pie-chart') return pieChartSvg(spec.values || []);
    if (spec.kind === 'frequency-table') return frequencyTableSvg(spec.values || []);
    if (spec.kind === 'histogram') return histogramSvg(spec.values || []);
    if (spec.kind === 'boxplot') return boxplotSvg(spec.values || []);
    if (spec.kind === 'vector') return vectorSvg(Number(spec.values[0]), Number(spec.values[1]));
    if (spec.kind === 'pendulum') return pendulumSvg();
    if (spec.kind === 'geometry') return geometrySvg(spec.values && spec.values[0]);
    return '';
  }

  function illustrateBlock(input) {
    return render(infer(input));
  }

  return Object.freeze({ VERSION, infer, render, illustrateBlock, planComposition });
});
