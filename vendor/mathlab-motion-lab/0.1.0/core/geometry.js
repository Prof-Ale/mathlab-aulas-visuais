/** Pure coordinate and sampling helpers shared by renderers and tests. */

/** Aceita um número (margem uniforme) ou {left,right,top,bottom}. */
function normalizePadding(padding) {
  if (typeof padding === "number") return { left: padding, right: padding, top: padding, bottom: padding };
  if (padding && typeof padding === "object") {
    const { left, right, top, bottom } = padding;
    return { left, right, top, bottom };
  }
  throw new TypeError("padding deve ser número ou objeto {left,right,top,bottom}.");
}

export function createViewport({ width, height, xMin, xMax, yMin, yMax, padding = 72 }) {
  const pad = normalizePadding(padding);
  for (const [key, value] of Object.entries({ width, height, xMin, xMax, yMin, yMax, ...pad })) {
    if (!Number.isFinite(value)) throw new TypeError(`${key} deve ser finito.`);
  }
  if (width <= 0 || height <= 0 || xMax <= xMin || yMax <= yMin
    || Math.min(pad.left, pad.right, pad.top, pad.bottom) < 0
    || pad.left + pad.right >= width || pad.top + pad.bottom >= height) {
    throw new RangeError("Dimensões, limites ou margem inválidos.");
  }
  const plotWidth = width - pad.left - pad.right, plotHeight = height - pad.top - pad.bottom;
  const plot = Object.freeze({ left: pad.left, top: pad.top, right: width - pad.right, bottom: height - pad.bottom, width: plotWidth, height: plotHeight });
  return Object.freeze({ width, height, xMin, xMax, yMin, yMax,
    // `padding` mantém o valor original quando uniforme; com margens distintas, a menor delas.
    padding: typeof padding === "number" ? padding : Math.min(pad.left, pad.right, pad.top, pad.bottom),
    pad: Object.freeze(pad), plot, plotWidth, plotHeight,
    toScreen(x, y) { return Object.freeze({ x: plot.left + ((x-xMin)/(xMax-xMin))*plotWidth, y: plot.bottom-((y-yMin)/(yMax-yMin))*plotHeight }); },
    toWorld(px, py) { return Object.freeze({ x: xMin+((px-plot.left)/plotWidth)*(xMax-xMin), y: yMin+((plot.bottom-py)/plotHeight)*(yMax-yMin) }); }
  });
}
export function sampleFunction(fn, xMin, xMax, count = 240) {
  if (typeof fn !== "function") throw new TypeError("fn deve ser uma função.");
  if (![xMin,xMax].every(Number.isFinite) || xMax <= xMin) throw new RangeError("Intervalo x inválido.");
  if (!Number.isInteger(count) || count < 2) throw new RangeError("count deve ser inteiro maior ou igual a 2.");
  return Object.freeze(Array.from({length:count},(_,i)=>{ const x=xMin+(xMax-xMin)*i/(count-1), y=fn(x); if(!Number.isFinite(y)) throw new RangeError(`A função retornou valor não finito em x=${x}.`); return Object.freeze({x,y}); }));
}
