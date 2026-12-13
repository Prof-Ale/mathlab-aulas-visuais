/**
 * Texto e posicionamento de rótulos, sem dependência de DOM.
 * Tudo é determinístico: o mesmo layout produz as mesmas posições.
 */

export const FONT_FAMILY = "system-ui, sans-serif";

/** Monta um medidor de texto a partir de um contexto 2D. Sem measureText, estima pela contagem de caracteres. */
export function createMeasure(ctx) {
  return (text, size, weight = 600, style = "normal") => {
    if (ctx && typeof ctx.measureText === "function") {
      if (typeof ctx.save === "function") ctx.save();
      ctx.font = `${style} ${weight} ${size}px ${FONT_FAMILY}`;
      const width = ctx.measureText(text)?.width;
      if (typeof ctx.restore === "function") ctx.restore();
      if (Number.isFinite(width)) return width;
    }
    return estimateWidth(text, size);
  };
}
export function estimateWidth(text, size) { return String(text).length * size * 0.58; }

/** Quebra o texto em linhas que cabem em maxWidth (palavras inteiras; palavra maior que a linha fica sozinha). */
export function wrapText(text, maxWidth, measure) {
  const words = String(text).split(/\s+/).filter(Boolean), lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > maxWidth) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

/** Retângulo ocupado por um texto ancorado em (x, y). */
export function textRect(x, y, width, height, align = "left", baseline = "middle") {
  const x0 = align === "center" ? x - width / 2 : align === "right" ? x - width : x;
  const y0 = baseline === "top" ? y : baseline === "bottom" ? y - height : y - height / 2;
  return { x0, y0, x1: x0 + width, y1: y0 + height };
}
export function inflate(r, amount) { return { x0: r.x0 - amount, y0: r.y0 - amount, x1: r.x1 + amount, y1: r.y1 + amount }; }
export function rectsOverlap(a, b) { return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0; }

/** Segmento [a, b] toca o retângulo r (inclui segmento totalmente dentro). */
export function segmentIntersectsRect(a, b, r) {
  const inside = p => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;
  if (inside(a) || inside(b)) return true;
  // Liang-Barsky
  let t0 = 0, t1 = 1;
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const [p, q] of [[-dx, a.x - r.x0], [dx, r.x1 - a.x], [-dy, a.y - r.y0], [dy, r.y1 - a.y]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}

/** Quantas colisões um retângulo candidato tem com retângulos, segmentos e com a área permitida. */
export function countCollisions(rect, { rects = [], segments = [], bounds = null, padding = 3 } = {}) {
  const box = inflate(rect, padding);
  let n = 0;
  for (const r of rects) if (rectsOverlap(box, r)) n++;
  for (const [a, b] of segments) if (segmentIntersectsRect(a, b, box)) n++;
  if (bounds && (rect.x0 < bounds.x0 || rect.y0 < bounds.y0 || rect.x1 > bounds.x1 || rect.y1 > bounds.y1)) n += 100;
  return n;
}

/**
 * Escolhe, na ordem de preferência, o primeiro candidato sem colisão.
 * Se todos colidirem, devolve o de menor número de colisões (empate: o preferido).
 */
export function chooseCandidate(candidates, obstacles) {
  let best = null;
  for (let index = 0; index < candidates.length; index++) {
    const collisions = countCollisions(candidates[index].rect, obstacles);
    if (collisions === 0) return { ...candidates[index], index, collisions };
    if (!best || collisions < best.collisions) best = { ...candidates[index], index, collisions };
  }
  return best;
}
