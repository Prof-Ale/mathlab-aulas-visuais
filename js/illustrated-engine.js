/* MathLab Illustrated Engine v1.0.0
 * Ilustrações vetoriais determinísticas, offline e semanticamente conservadoras.
 * Só desenha quando identifica um conceito e uma representação com correspondência explícita.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MathLabIllustratedEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VERSION = '1.0.0';
  const NS = 'http://www.w3.org/2000/svg';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const numberTokens = (s) => (String(s || '').match(/(?<![\w])[-−]?\d+(?:[.,]\d+)?(?![\w])/g) || [])
    .map((x) => Number(x.replace(',', '.').replace('−', '-'))).filter(Number.isFinite);

  function svgFrame(title, desc, body, viewBox) {
    const id = 'mlie-' + plain(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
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
    let vals = Array.from(new Set(values)).filter((v) => Number.isInteger(v) && v >= -10 && v <= 10).sort((a,b)=>a-b);
    if (vals.length < 2 || vals.length > 9) vals = [-3,-2,-1,0,1,2,3];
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

  function infer(input) {
    const title = String(input && input.title || '');
    const content = String(input && input.content || '');
    const topic = String(input && input.topic || '');
    const text = plain([title, content, topic].join(' '));
    const nums = numberTokens([title, content].join(' '));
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
    if (spec.kind === 'fraction') return spec.values && spec.values.every((v) => Number.isInteger(v)) ? fractionSvg(spec.values[0], spec.values[1]) : '';
    if (spec.kind === 'number-line') return numberLineSvg(spec.values || []);
    if (spec.kind === 'proportion') return proportionSvg(spec.values || []);
    if (spec.kind === 'geometry') return geometrySvg(spec.values && spec.values[0]);
    return '';
  }

  function illustrateBlock(input) {
    return render(infer(input));
  }

  return Object.freeze({ VERSION, infer, render, illustrateBlock });
});
