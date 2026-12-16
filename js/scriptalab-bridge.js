/* Ponte ScriptaLab: exporta blocos e importa revisão aprovada, atômica e com trava. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.MathLabScriptaLabBridge=factory();})(typeof self!=='undefined'?self:this,function(){
'use strict';
const AI_TAGS=/【[^】]*†[^】]*】|\[oai_citation:[^\]]*\]/g;
const UTM=/([?&])utm_[^=&#\s]+=[^&#\s]*/g;
const SHA_K = [];
const SHA_H0 = [];
(function initShaConstants() {
  let n = 2;
  const primes = [];
  while (primes.length < 64) {
    let p = true;
    for (const q of primes) {
      if (q * q > n) break;
      if (n % q === 0) { p = false; break; }
    }
    if (p) primes.push(n);
    n++;
  }
  const frac = (x) => Math.floor((x - Math.floor(x)) * 4294967296) >>> 0;
  primes.forEach((p, i) => {
    SHA_K.push(frac(Math.cbrt(p)));
    if (i < 8) SHA_H0.push(frac(Math.sqrt(p)));
  });
})();

function utf8Bytes(str) {
  const s = String(str).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "\uFFFD");
  const out = [];
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}

function sha256Hex(str) {
  const b = utf8Bytes(str);
  const bitLen = b.length * 8;
  b.push(0x80);
  while (b.length % 64 !== 56) b.push(0);
  const hi = Math.floor(bitLen / 4294967296);
  const lo = bitLen >>> 0;
  for (const v of [hi, lo]) b.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
  const H = SHA_H0.slice();
  const w = new Array(64);
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = ((b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA_K[i] + w[i]) >>> 0;
      const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
      const mj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + mj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
    }
    [a, bb, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
  }
  return H.map((v) => v.toString(16).padStart(8, "0")).join("");
}

// Mesmo cálculo do MathLab App: SHA-256 do corpo em UTF-8, quebras de linha em LF, prefixo "sha256:".
const blockHash = (body) => "sha256:" + sha256Hex(String(body ?? "").replace(/\r\n?/g, "\n"));


const FORMULA_RE = /\$\$[^$]+\$\$|\$[^$\n]+\$|\\\([^)]*\\\)|\\\[[^\]]*\\\]/g;
const CIT_PAREN = /\(([A-ZÁÉÍÓÚÂÊÔÃÕÇ][^()\d]{1,60}),?\s*(\d{4}[a-z]?)(?:,\s*p\.\s*[\d-]+)?\)/g;
const nkey = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g, " ").trim();
const countMap = (l) => { const m = new Map(); for (const x of l) m.set(x, (m.get(x) || 0) + 1); return m; };
const missingFrom = (a, d) => {
  const A = countMap(a);
  const D = countMap(d);
  const out = [];
  for (const [k, n] of A) if ((D.get(k) || 0) < n) out.push(k);
  return out;
};
const numsOf = (t) =>
  String(t)
    .replace(AI_TAGS, " ")
    .replace(UTM, " ")
    .replace(FORMULA_RE, " ")
    .replace(CIT_PAREN, " ")
    .replace(/\([^()]*\b\d{4}[a-z]?\)/g, " ")
    .match(/\d+(?:[.,]\d+)?/g) || [];
const yearsCited = (t) => [...String(t).matchAll(/\(([^()]*)\)/g)].flatMap((m) => m[1].match(/\b(?:1[5-9]\d{2}|20\d{2})[a-z]?\b/g) || []);
const formulasOf = (t) => [...String(t).matchAll(FORMULA_RE)].map((m) => m[0].replace(/\s+/g, ""));
const markersOf = (t) => String(t).match(/\[F\d{1,2}\]/g) || [];
const citsOf = (t) => [...String(t).matchAll(CIT_PAREN)].map((m) => nkey(m[1]) + "|" + m[2]);

// Trava de preservação (igual à do App): lista o que o texto revisado perdeu. Vazia = respeitada.
function preservationLoss(antes, depois, categoria) {
  const out = [];
  const n = missingFrom(numsOf(antes), numsOf(depois));
  if (n.length) out.push("números (" + n.slice(0, 4).join(", ") + ")");
  const f = missingFrom(formulasOf(antes), formulasOf(depois));
  if (f.length) out.push("fórmulas (" + f.slice(0, 2).join(", ") + ")");
  const m = missingFrom(markersOf(antes), markersOf(depois));
  if (m.length) out.push("marcadores de fonte (" + m.join(", ") + ")");
  if (categoria !== "abnt_10520") {
    const c = missingFrom(citsOf(antes), citsOf(depois));
    if (c.length) out.push("citações (" + c.slice(0, 2).join("; ") + ")");
  } else {
    const y = missingFrom(yearsCited(antes), yearsCited(depois));
    if (y.length) out.push("anos de citação (" + y.join(", ") + ")");
  }
  return out;
}


const SOURCE_SCHEMA='mathlab.scriptalab-source/1', REVIEW_SCHEMA='scriptalab.review/1';
function exportSource(material,materialId){
 if(!materialId)throw new Error('Salve o material antes de enviar ao ScriptaLab.');
 const blocks=(material&&material.blocks)||[]; if(!blocks.length)throw new Error('Material sem blocos.');
 const seen=new Set();
 return {schema:SOURCE_SCHEMA,materialId,title:material.title||'',blocks:blocks.map(b=>{if(!b.id)throw new Error('Bloco sem id.');if(seen.has(b.id))throw new Error('Ids de bloco duplicados.');seen.add(b.id);const body=String(b.content||'');return {blockId:b.id,title:b.title||b.id,body,beforeHash:blockHash(body)};})};
}
function applyReview(material,text,opts){
 let d;try{d=JSON.parse(text);}catch(e){return {ok:false,error:'Arquivo de revisão não é JSON válido.'};}
 const fail=error=>({ok:false,error});
 if(!d||d.schema!==REVIEW_SCHEMA||d.sourceContract!==SOURCE_SCHEMA)return fail('Contrato de revisão ScriptaLab inválido.');
 if(d.materialId!==opts.materialId)return fail('A revisão é de outro material.');
 if(d.humanValidationCarried!==false)return fail('Revisão tenta carregar validação humana; recusada.');
 if(!Array.isArray(d.authorizedPatches)||!d.authorizedPatches.length)return fail('Nenhum patch autorizado.');
 const allowed=new Set(['schema','sourceContract','materialId','profileId','generatedAt','stylometrySummary','abntSummary','authorizedPatches','humanValidationCarried']);
 if(Object.keys(d).some(k=>!allowed.has(k)))return fail('Campo fora do contrato de revisão.');
 const clone=JSON.parse(JSON.stringify(material));const byId=new Map((clone.blocks||[]).map(b=>[b.id,b]));const seen=new Set();
 for(const p of d.authorizedPatches){
  if(seen.has(p.blockId)||!byId.has(p.blockId))return fail('Patch duplicado ou bloco desconhecido: '+p.blockId);seen.add(p.blockId);
  if(!['scrubber','abnt_10520','style_human_approved'].includes(p.category))return fail('Categoria desconhecida: '+p.category);
  const b=byId.get(p.blockId),cur=String(b.content||'');
  if(blockHash(cur)!==p.beforeHash)return fail('Material foi editado depois da exportação; exporte de novo.');
  if(typeof p.body!=='string'||p.body===cur)return fail('Patch sem alteração válida.');
  const loss=preservationLoss(cur,p.body,p.category);if(loss.length)return fail('Trava de preservação: perderia '+loss.join(', ')+'.');
 }
 for(const p of d.authorizedPatches)byId.get(p.blockId).content=p.body;
 clone.meta=clone.meta||{};clone.meta.scriptalab={profileId:d.profileId||'',generatedAt:d.generatedAt||'',stylometrySummary:d.stylometrySummary||null,abntSummary:d.abntSummary||null,patches:d.authorizedPatches.length};
 return {ok:true,material:clone,changed:d.authorizedPatches.map(p=>({id:p.blockId})),warnings:[]};
}
return {SOURCE_SCHEMA,REVIEW_SCHEMA,blockHash,preservationLoss,exportSource,applyReview};
});
