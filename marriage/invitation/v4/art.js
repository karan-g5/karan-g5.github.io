/* Karan & Pooja · v4 — all artwork is drawn here in code as SVG.
   The big pieces (the carved doors and the fabric collage behind the card) are rasterised once
   to canvases; the small illustrations are placed inline. Nothing is loaded from elsewhere. */
(() => {
"use strict";
const TAU = Math.PI * 2;
const f = n => Math.round(n * 100) / 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pt = (x, y) => `${f(x)} ${f(y)}`;
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- geometry ---------------- */
const bez = (c, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]); };
function evenPts(c, n) { // n + 1 points evenly spaced (by length) along a cubic
  const N = 120, L = [0];
  let prev = bez(c, 0);
  for (let i = 1; i <= N; i++) { const p = bez(c, i / N); L.push(L[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1])); prev = p; }
  const out = [];
  for (let k = 0; k <= n; k++) {
    const target = (L[N] * k) / n;
    let i = 1;
    while (i < N && L[i] < target) i++;
    out.push(bez(c, (i - 1 + (target - L[i - 1]) / ((L[i] - L[i - 1]) || 1)) / N));
  }
  return out;
}
// a Mughal cusped arch: box (x, y, w, h), springline at y = sp, n lobes a side, pointed at the top
function archD(x, y, w, h, sp, n = 3, k = 0.56) {
  const cx = x + w / 2, hh = sp - y, hw = w / 2;
  const pts = evenPts([[x, sp], [x, sp - hh * 0.6], [cx - hw * 0.5, y + hh * 0.1], [cx, y]], n + 1);
  const mx = p => [2 * cx - p[0], p[1]];
  let d = `M${pt(x, y + h)}L${pt(x, sp)}`;
  for (let i = 1; i < pts.length; i++) { const r = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) * k; d += `A${f(r)} ${f(r)} 0 0 1 ${pt(...pts[i])}`; }
  for (let i = pts.length - 2; i >= 0; i--) { const a = mx(pts[i + 1]), b = mx(pts[i]); const r = Math.hypot(b[0] - a[0], b[1] - a[1]) * k; d += `A${f(r)} ${f(r)} 0 0 1 ${pt(...b)}`; }
  return d + `L${pt(x + w, y + h)}Z`;
}
// a smooth ogee arch (no cusps) in the same box
function ogeeD(x, y, w, h, sp) {
  const cx = x + w / 2, hh = sp - y, hw = w / 2;
  return `M${pt(x, y + h)}L${pt(x, sp)}C${pt(x, sp - hh * 0.62)} ${pt(cx - hw * 0.55, y + hh * 0.16)} ${pt(cx, y)}C${pt(cx + hw * 0.55, y + hh * 0.16)} ${pt(x + w, sp - hh * 0.62)} ${pt(x + w, sp)}L${pt(x + w, y + h)}Z`;
}
const circ = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
// a petal from (cx, cy) pointing at angle a, from radius r0 to r1, half-width w
function petal(cx, cy, a, r0, r1, w, round = 0.95) {
  const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux, L = r1 - r0;
  const p = (r, s) => pt(cx + ux * r + vx * s, cy + uy * r + vy * s);
  return `M${p(r0, 0)}C${p(r0 + L * 0.2, w)} ${p(r0 + L * 0.72, w * round)} ${p(r1, 0)}C${p(r0 + L * 0.72, -w * round)} ${p(r0 + L * 0.2, -w)} ${p(r0, 0)}Z`;
}
// a leaf from (x, y) along angle a with length L
function leaf(x, y, a, L, wd = 0.34) {
  const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
  const p = (r, s) => pt(x + ux * r * L + vx * s * L, y + uy * r * L + vy * s * L);
  return `M${p(0, 0)}C${p(0.25, wd)} ${p(0.7, wd * 0.8)} ${p(1, 0)}C${p(0.7, -wd * 0.8)} ${p(0.25, -wd)} ${p(0, 0)}Z`;
}
function flower5(x, y, r, n = 5, rot = -Math.PI / 2, wd = 0.42) {
  let d = "";
  for (let i = 0; i < n; i++) d += petal(x, y, rot + (i * TAU) / n, r * 0.18, r, r * wd);
  return d;
}
function rosetteD(x, y, r, n = 8) {
  let d = "";
  for (let i = 0; i < n; i++) d += petal(x, y, (i * TAU) / n - Math.PI / 2, r * 0.22, r, r * 0.3);
  for (let i = 0; i < n; i++) d += petal(x, y, ((i + 0.5) * TAU) / n - Math.PI / 2, r * 0.2, r * 0.62, r * 0.2);
  return d;
}
// a sampled curve as a polyline path
const poly = pts => pts.map((p, i) => (i ? "L" : "M") + pt(p[0], p[1])).join("");
// a spiral curl from (x, y): radius r0 shrinking, turning `turns` times, direction dir (+1 clockwise)
function curl(x, y, a0, r0, turns, dir = 1, shrink = 0.8) {
  const out = [];
  const N = Math.max(12, Math.round(turns * 26));
  // centre so the curl starts at (x, y)
  const cx = x - Math.cos(a0) * r0, cy = y - Math.sin(a0) * r0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = a0 + dir * t * turns * TAU, r = r0 * (1 - shrink * t);
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

/* ---------------- SVG document helpers ---------------- */
function doc(w, h) {
  let n = 0;
  const defs = [];
  return {
    w, h,
    id: p => `${p}${++n}`,
    def: s => { defs.push(s); },
    svg: (body, k = 1) => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * k)}" height="${Math.round(h * k)}" viewBox="0 0 ${f(w)} ${f(h)}"><defs>${defs.join("")}</defs>${body}</svg>`
  };
}
const GOLD = [["0", "#ecd593"], [".3", "#c9a14f"], [".56", "#8f6727"], [".8", "#d8b86c"], ["1", "#7a5420"]];
const stops = s => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("");
function linG(D, s, x1 = 0, y1 = 0, x2 = 1, y2 = 1, extra = "") {
  const id = D.id("lg");
  D.def(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${extra}>${stops(s)}</linearGradient>`);
  return id;
}
function radG(D, s, cx = 0.5, cy = 0.5, r = 0.5, extra = "") {
  const id = D.id("rg");
  D.def(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${extra}>${stops(s)}</radialGradient>`);
  return id;
}
// raised relief: bevel light from the top-left, a soft highlight and a cast shadow
function reliefF(D, o = {}) {
  const id = D.id("rl"), el = o.el ?? 40, az = o.az ?? 225, sc = o.scale ?? 2.4;
  const k1 = f(0.99 / Math.sin((el * Math.PI) / 180));
  D.def(`<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">` +
    `<feGaussianBlur in="SourceAlpha" stdDeviation="${o.blur ?? 1.1}" result="b"/>` +
    `<feDiffuseLighting in="b" surfaceScale="${sc}" diffuseConstant="1" result="d"><feDistantLight azimuth="${az}" elevation="${el}"/></feDiffuseLighting>` +
    `<feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="${k1}" result="m"/>` +
    `<feSpecularLighting in="b" surfaceScale="${sc}" specularConstant="${o.spec ?? 0.9}" specularExponent="${o.exp ?? 22}" lighting-color="${o.lc ?? "#fff1d2"}" result="s"><feDistantLight azimuth="${az}" elevation="${el}"/></feSpecularLighting>` +
    `<feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>` +
    `<feComposite in="m" in2="s2" operator="arithmetic" k2="1" k3="${o.k3 ?? 1}" result="l"/>` +
    `<feComposite in="l" in2="SourceAlpha" operator="in" result="l2"/>` +
    (o.so === 0 ? `` :
      `<feOffset in="SourceAlpha" dx="${o.dx ?? 0.8}" dy="${o.dy ?? 1.4}"/><feGaussianBlur stdDeviation="${o.sb ?? 1.1}" result="o"/>` +
      `<feFlood flood-color="${o.sc ?? "#1a0402"}" flood-opacity="${o.so ?? 0.55}"/><feComposite in2="o" operator="in" result="sh"/>` +
      `<feMerge><feMergeNode in="sh"/><feMergeNode in="l2"/></feMerge>`) +
    `</filter>`);
  return id;
}
// fibre / paint texture: darkens the source with two layers of noise
function grainF(D, o = {}) {
  const id = D.id("gr"), a = o.amp ?? 0.5, a2 = o.amp2 ?? 0.4, seed = o.seed ?? 3;
  const m = (amp) => { const s = f(amp * 2), b = f(1 - amp); return `${s} 0 0 0 ${b} ${s} 0 0 0 ${b} ${s} 0 0 0 ${b} 0 0 0 0 1`; };
  D.def(`<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${o.freq ?? "0.16 0.014"}" numOctaves="${o.oct ?? 3}" seed="${seed}" result="t"/>` +
    `<feColorMatrix in="t" type="matrix" values="${m(a)}" result="g"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="${o.freq2 ?? 0.01}" numOctaves="2" seed="${seed + 7}" result="t2"/>` +
    `<feColorMatrix in="t2" type="matrix" values="${m(a2)}" result="g2"/>` +
    `<feBlend in="g" in2="g2" mode="multiply" result="gg"/>` +
    `<feBlend in="SourceGraphic" in2="gg" mode="multiply" result="mm"/>` +
    `<feComposite in="mm" in2="SourceAlpha" operator="in"/></filter>`);
  return id;
}
// a plain soft drop shadow
function shadowF(D, o = {}) {
  const id = D.id("sh");
  D.def(`<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">` +
    `<feOffset in="SourceAlpha" dx="${o.dx ?? 2}" dy="${o.dy ?? 2.5}"/><feGaussianBlur stdDeviation="${o.blur ?? 3}" result="o"/>` +
    `<feFlood flood-color="${o.c ?? "#1c0703"}" flood-opacity="${o.op ?? 0.5}"/><feComposite in2="o" operator="in" result="s"/>` +
    `<feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`);
  return id;
}

/* ---------------- rasterising ---------------- */
function raster(svg) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c);
      } catch (e) { URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("svg failed")); };
    img.src = url;
  });
}
// pick a render scale: crisp on the device, but never more than `cap` pixels
const scaleFor = (w, h, cap = 3.2e6) => Math.max(0.75, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(cap / (w * h))));

/* =====================================================================
   THE DOORS — one carved, painted door (the left one; the right is its mirror image)
   ===================================================================== */
const LOTUS = [
  "M0 -1.05C.21 -.8 .25 -.32 0 0C-.25 -.32 -.21 -.8 0 -1.05Z",
  "M.05 -.02C.13 -.42 .3 -.74 .52 -.86C.55 -.5 .4 -.15 .07 .02Z",
  "M-.05 -.02C-.13 -.42 -.3 -.74 -.52 -.86C-.55 -.5 -.4 -.15 -.07 .02Z",
  "M.09 .03C.32 -.24 .6 -.44 .98 -.45C.84 -.13 .52 .07 .09 .05Z",
  "M-.09 .03C-.32 -.24 -.6 -.44 -.98 -.45C-.84 -.13 -.52 .07 -.09 .05Z",
  "M-.46 .02Q0 .2 .46 .02L.4 .12Q0 .3 -.4 .12Z"
].join("");
// a lotus with leaves, side buds and tendrils reaching `span` (in lotus units) to each side
const BUD = "M0 -.5C.13 -.38 .15 -.14 0 0C-.15 -.14 -.13 -.38 0 -.5ZM.03 0C.1 -.2 .2 -.34 .3 -.38C.3 -.2 .2 -.06 .04 .03ZM-.03 0C-.1 -.2 -.2 -.34 -.3 -.38C-.3 -.2 -.2 -.06 -.04 .03Z";
function lotusMotif(cx, cy, s, span, fill) {
  const wave = x => 0.14 - 0.15 * Math.sin((x - 0.42) * 2.4);
  let vines = "", fl = "";
  for (const side of [1, -1]) {
    const pts = [];
    for (let x = 0.42; x <= span; x += 0.04) pts.push([side * x, wave(x)]);
    vines += poly(pts);
    // a broad leaf curling up beside the flower, then leaves and buds along the tendril
    fl += leaf(side * 0.5, 0.1, side > 0 ? -0.35 : Math.PI + 0.35, 0.62, 0.32);
    fl += leaf(side * 0.46, 0.16, side > 0 ? 0.32 : Math.PI - 0.32, 0.5, 0.3);
    for (let x = 1.05; x < span - 0.2; x += 0.46) {
      const y = wave(x), up = Math.cos((x - 0.42) * 2.4) > 0;
      fl += leaf(side * x, y, side > 0 ? (up ? -1 : 1) : (up ? Math.PI + 1 : Math.PI - 1), 0.36, 0.36);
    }
    if (span > 1.3) {
      const bx = side * Math.min(span * 0.62, 1.5), by = wave(Math.abs(bx));
      vines += `M${pt(bx, by)}Q${pt(bx + side * 0.05, by - 0.22)} ${pt(bx + side * 0.02, by - 0.34)}`;
      fl += budAt(bx + side * 0.02, by - 0.32, 0.62);
    }
    const ex = side * span, ey = wave(span);
    fl += flower5(ex, ey, 0.2, 5) + circ(ex, ey, 0.07);
  }
  return `<g transform="translate(${f(cx)} ${f(cy)}) scale(${f(s)})"><path d="${LOTUS}${fl}" fill="${fill}"/><path d="${vines}" fill="none" stroke="${fill}" stroke-width="0.075" stroke-linecap="round"/></g>`;
}
function budAt(x, y, k) { // the bud path moved to (x, y) and scaled by k
  return BUD.replace(/(-?\.?\d+(?:\.\d+)?) (-?\.?\d+(?:\.\d+)?)/g, (_, a, b) => `${f(x + +a * k)} ${f(y + +b * k)}`);
}
// a spray of small flowers (for the narrow panels)
function floralMotif(cx, cy, s, span, fill) {
  let fl = flower5(0, 0, 0.5, 6) + flower5(0, 0, 0.3, 6, -Math.PI / 2 + 0.5) + circ(0, 0, 0.12), vines = "";
  for (const side of [1, -1]) {
    const pts = [];
    for (let x = 0.35; x <= span; x += 0.04) pts.push([side * x, 0.08 * Math.sin(x * 3.4) + 0.05]);
    vines += poly(pts);
    fl += leaf(side * 0.42, 0.12, side > 0 ? 0.5 : Math.PI - 0.5, 0.42) + leaf(side * 0.42, -0.06, side > 0 ? -0.55 : Math.PI + 0.55, 0.38);
    const ex = side * span;
    fl += flower5(ex, 0.08 * Math.sin(span * 3.4) + 0.05, 0.26, 5);
    if (span > 1.4) fl += flower5(side * span * 0.6, 0.08 * Math.sin(span * 0.6 * 3.4) - 0.1, 0.22, 5) + leaf(side * span * 0.6, 0.1, side > 0 ? 0.9 : Math.PI - 0.9, 0.36);
  }
  return `<g transform="translate(${f(cx)} ${f(cy)}) scale(${f(s)})"><path d="${fl}" fill="${fill}"/><path d="${vines}" fill="none" stroke="${fill}" stroke-width="0.07" stroke-linecap="round"/></g>`;
}
function jaliHoles(s) { // one tile of the jali: a rosette of almond holes, diamonds where rosettes meet
  const c = s / 2, q = s * 0.095;
  let d = "";
  for (let i = 0; i < 8; i++) d += petal(c, c, (i * Math.PI) / 4, s * 0.11, s * 0.405, s * 0.07, 0.9);
  d += circ(c, c, s * 0.05);
  for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) d += `M${pt(x, y - q)}L${pt(x + q, y)}L${pt(x, y + q)}L${pt(x - q, y)}Z`;
  for (const [x, y, a] of [[c, 0, 0], [c, s, 0], [0, c, Math.PI / 2], [s, c, Math.PI / 2]]) d += petal(x - Math.cos(a) * s * 0.13, y - Math.sin(a) * s * 0.13, a, 0, s * 0.26, s * 0.038, 0.9);
  return `<path d="${d}" fill="#000"/>`;
}

function door(W, H) {
  const D = doc(W, H);
  const n = clamp(Math.round(W / H / 0.27), 1, 3);
  const m = clamp(W * 0.045, 7, 15), sw = clamp(W * 0.062, 9, 15), m2 = clamp(W * 0.04, 6, 11);
  const px0 = m + sw + m2, px1 = W - (m + sw + m2);
  const gc = n > 1 ? clamp(W * 0.03, 12, 22) : 0;
  const cw = (px1 - px0 - gc * (n - 1)) / n;
  const mt = clamp(H * 0.014, 8, 16), g = clamp(H * 0.01, 5, 11);
  const ROWS = [["lotus", 0.07], ["studs", 0.028], ["jali", 0.3], ["studs", 0.028], ["lotus", 0.085], ["knock", 0.08], ["jali", 0.27], ["studs", 0.028], ["lotus", 0.075]];
  const tw = ROWS.reduce((a, r) => a + r[1], 0), avail = H - 2 * mt - g * (ROWS.length - 1);
  let yy = mt;
  const rows = ROWS.map(([k, w]) => { const h = (avail * w) / tw, r = { k, y: yy, h }; yy += h + g; return r; });

  const au = linG(D, GOLD), auS = linG(D, [["0", "#ecd08a"], [".5", "#b0843a"], ["1", "#e0c070"]], 0, 0, f(W * 0.35), f(H * 0.1), ` gradientUnits="userSpaceOnUse" spreadMethod="reflect"`);
  const ol = radG(D, [["0", "#4b5532"], [".7", "#3c4427"], ["1", "#2b3119"]], 0.5, 0.45, 0.75);
  const st = radG(D, [["0", "#fbe9b4"], [".25", "#d9b25e"], [".62", "#93692a"], ["1", "#4a2e0b"]], 0.38, 0.32, 0.72);
  const grain = grainF(D, { amp: 0.55, amp2: 0.5, seed: 11 });
  const grainO = grainF(D, { amp: 0.38, amp2: 0.34, seed: 5, freq: "0.05 0.02" });
  const rRed = reliefF(D, { scale: 2.6, blur: 1.1, spec: 0.45, exp: 28, lc: "#ffd2bc", so: 0.65 });
  const rGold = reliefF(D, { scale: 2.4, blur: 0.85, spec: 0.8, exp: 26, so: 0.7, dy: 1.2, dx: 0.7, sb: 0.9, lc: "#fff0cc" });
  const rLat = reliefF(D, { scale: 1.7, blur: 0.6, spec: 0.35, exp: 30, lc: "#ffd2bc", so: 0.75, dx: 0.6, dy: 1, sb: 0.6 });
  const grainG = grainF(D, { amp: 0.34, amp2: 0.3, seed: 21, freq: "0.5 0.5", oct: 2 });
  const fw = clamp(cw * 0.03, 2.6, 4.2); // raised moulding width
  const red = [], gold = [], olive = [], studs = [], holes = [], lat = [];
  const mask = D.id("holes");

  const frameRect = (x, y, w, h) => {
    red.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="none" stroke="#8f1f26" stroke-width="${f(fw)}"/>`);
    gold.push(`<rect x="${f(x + fw * 0.5 + 1.4)}" y="${f(y + fw * 0.5 + 1.4)}" width="${f(w - fw - 2.8)}" height="${f(h - fw - 2.8)}" fill="none" stroke="url(#${auS})" stroke-width="1.2"/>`);
  };
  const panel = (x, y, w, h, motif) => {
    olive.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="url(#${ol})"/>`);
    frameRect(x, y, w, h);
    if (motif === "lotus") { const s = Math.min(h * 0.52, w * 0.21); gold.push(lotusMotif(x + w / 2, y + h * 0.66, s, (w / 2 - 9) / s, `url(#${au})`)); }
    else { const s = Math.min(h * 0.34, w * 0.22); gold.push(floralMotif(x + w / 2, y + h * 0.52, s, (w / 2 - 8) / s, `url(#${au})`)); }
  };
  const jali = (x, y, w, h) => {
    olive.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="url(#${ol})"/>`);
    frameRect(x, y, w, h);
    const ins = clamp(w * 0.07, 6, 12), ax = x + ins, aw = w - 2 * ins, ay = y + ins * 1.1, ah = h - ins * 2.1;
    const sp = ay + Math.min(ah * 0.4, aw * 0.9);
    const s = clamp(aw / 4.6, 16, 34);
    const ry = sp + (ay + ah - sp) * 0.42; // the gold rosette sits on a rosette of the screen
    const pid = D.id("jp"), lm = D.id("jm");
    D.def(`<pattern id="${pid}" patternUnits="userSpaceOnUse" x="${f(x + w / 2 - s / 2)}" y="${f(ry - s / 2)}" width="${f(s)}" height="${f(s)}">${jaliHoles(s)}</pattern>`);
    const rw = clamp(w * 0.036, 3, 5.5);
    const inner = archD(ax + rw * 0.5, ay + rw * 0.55, aw - rw, ah - rw, sp + rw * 0.3, 3);
    D.def(`<mask id="${lm}" maskUnits="userSpaceOnUse" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"><path d="${inner}" fill="#fff"/><path d="${inner}" fill="url(#${pid})"/></mask>`);
    holes.push(`<path d="${inner}" fill="url(#${pid})"/>`);
    lat.push(`<path d="${inner}" fill="#7c161c" mask="url(#${lm})"/>`);
    red.push(`<path d="${archD(ax, ay, aw, ah, sp, 3)}" fill="none" stroke="#8f1f26" stroke-width="${f(rw)}" stroke-linejoin="round"/>`);
    gold.push(`<path d="${archD(ax, ay, aw, ah, sp, 3)}" fill="none" stroke="url(#${auS})" stroke-width="1.3" stroke-linejoin="round"/>`);
    gold.push(`<path d="${archD(ax - rw * 0.5 - 1.6, ay - rw * 0.5 - 1.8, aw + rw + 3.2, ah + rw * 0.5 + 1.8, sp, 3)}" fill="none" stroke="url(#${auS})" stroke-width="0.9" stroke-linejoin="round"/>`);
    // spandrel flowers and the rosette
    const fr = clamp(w * 0.065, 4, 9);
    for (const side of [-1, 1]) {
      const ex = side < 0 ? x + ins * 0.5 : x + w - ins * 0.5, dir = -side; // from the outer edge inwards
      const f1x = ex + dir * fr * 1.5, f1y = ay + fr * 1.4, f2x = ex + dir * fr * 1.0, f2y = ay + (sp - ay) * 0.78;
      gold.push(`<path d="${flower5(f1x, f1y, fr) + circ(f1x, f1y, fr * 0.28) + flower5(f2x, f2y, fr * 0.75) + circ(f2x, f2y, fr * 0.22)}" fill="url(#${au})"/>`);
      gold.push(`<path d="${leaf(f1x + dir * fr * 0.7, f1y + fr * 0.8, Math.PI / 2 - dir * 0.6, fr * 1.5) + leaf(f2x, f2y - fr * 0.9, -Math.PI / 2 + dir * 0.4, fr * 1.3) + leaf(f1x + dir * fr * 1.1, f1y - fr * 0.4, -dir * 0.3 + (dir < 0 ? Math.PI : 0), fr * 1.3)}" fill="url(#${au})"/>`);
      gold.push(`<path d="M${pt(f1x, f1y + fr * 0.6)}Q${pt(f1x - dir * fr * 0.4, (f1y + f2y) / 2)} ${pt(f2x, f2y - fr * 0.5)}" fill="none" stroke="url(#${auS})" stroke-width="${f(fr * 0.2)}"/>`);
    }
    const rr = clamp(s * 0.5, 5, 10);
    gold.push(`<path d="${rosetteD(x + w / 2, ry, rr) + circ(x + w / 2, ry, rr * 0.25)}" fill="url(#${au})"/>`);
    gold.push(`<path d="${rosetteD(x + w / 2, ay + (sp - ay) * 0.62, rr * 0.7, 6)}" fill="url(#${au})"/>`);
  };
  const stud = (x, y, r) => {
    let wash = "";
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; wash += circ(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, r * 0.42); }
    studs.push(`<circle cx="${f(x + r * 0.25)}" cy="${f(y + r * 0.4)}" r="${f(r * 1.5)}" fill="#1a0403" opacity=".38"/><path d="${wash}" fill="#7f5a22"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${st})"/>`);
  };
  const studRow = (x0, x1, y, r) => { const k = Math.max(2, Math.round((x1 - x0) / (r * 7))); for (let i = 0; i < k; i++) stud(x0 + ((x1 - x0) * (i + 0.5)) / k, y, r); };
  const vineStrip = (x, y0, y1, w) => {
    olive.push(`<rect x="${f(x)}" y="${f(y0)}" width="${f(w)}" height="${f(y1 - y0)}" fill="url(#${ol})"/>`);
    red.push(`<rect x="${f(x)}" y="${f(y0)}" width="${f(w)}" height="${f(y1 - y0)}" fill="none" stroke="#8f1f26" stroke-width="2"/>`);
    gold.push(`<path d="M${pt(x + 2.6, y0 + 2.6)}V${f(y1 - 2.6)}M${pt(x + w - 2.6, y0 + 2.6)}V${f(y1 - 2.6)}" fill="none" stroke="url(#${auS})" stroke-width="0.9"/>`);
    const cx = x + w / 2, A = w * 0.2, P = w * 2.6, pts = [];
    for (let y = y0 + 5; y <= y1 - 5; y += 2) pts.push([cx + A * Math.sin(((y - y0) / P) * TAU), y]);
    gold.push(`<path d="${poly(pts)}" fill="none" stroke="url(#${auS})" stroke-width="${f(w * 0.075)}"/>`);
    let d = "";
    for (let k = 0; ; k++) {
      const y = y0 + P * (0.25 + 0.5 * k);
      if (y > y1 - 8) break;
      const side = k % 2 ? -1 : 1;
      d += flower5(cx - side * w * 0.12, y, w * 0.22) + leaf(cx + side * A * 0.9, y + P * 0.14, side > 0 ? 1.9 : 1.25, w * 0.34);
    }
    gold.push(`<path d="${d}" fill="url(#${au})"/>`);
  };

  // outer and inner vine strips
  vineStrip(m, mt, H - mt, sw);
  vineStrip(W - m - sw, mt, H - mt, sw);
  const sr = clamp(Math.min(cw, 200) * 0.03, 3, 5.2);
  let knock = null;
  for (const r of rows) {
    for (let c = 0; c < n; c++) {
      const x = px0 + c * (cw + gc);
      if (r.k === "lotus") panel(x, r.y, cw, r.h, "lotus");
      else if (r.k === "jali") jali(x, r.y, cw, r.h);
      else if (r.k === "knock") {
        if (c === n - 1) { // innermost column: a small panel and the knocker
          panel(x, r.y, cw * 0.56, r.h, "floral");
          const kr = clamp(cw * 0.1, 7, 15), kx = x + cw * 0.8, ky = r.y + r.h * 0.12;
          const pr2 = kr * 0.5;
          const plate = `M${pt(kx, ky - pr2 * 1.25)}C${pt(kx + pr2 * 0.9, ky - pr2 * 0.9)} ${pt(kx + pr2 * 1.05, ky + pr2 * 0.2)} ${pt(kx + pr2 * 0.45, ky + pr2 * 0.85)}L${pt(kx, ky + pr2 * 1.15)}L${pt(kx - pr2 * 0.45, ky + pr2 * 0.85)}C${pt(kx - pr2 * 1.05, ky + pr2 * 0.2)} ${pt(kx - pr2 * 0.9, ky - pr2 * 0.9)} ${pt(kx, ky - pr2 * 1.25)}Z`;
          gold.push(`<path d="${plate}" fill="url(#${au})"/><path d="${flower5(kx, ky - pr2 * 0.1, pr2 * 0.62, 6) + circ(kx, ky + pr2 * 1.2, pr2 * 0.32)}" fill="url(#${au})"/>`);
          knock = { x: kx, y: ky + pr2 * 1.2, r: kr };
        } else panel(x, r.y, cw, r.h, "floral");
      }
    }
    if (r.k === "studs") studRow(px0 - sw * 0.2, px1 + sw * 0.2, r.y + r.h / 2, sr);
  }
  // studs where the stiles meet the top and bottom rails
  for (const y of [mt * 0.55 + 1, H - mt * 0.55 - 1]) studRow(m, W - m, y, sr * 0.7);

  const shade = linG(D, [["0", "#fff0dc", 0.04], [".55", "#000", 0], ["1", "#000", 0.18]], 0, 0, 1, 0);
  const shadeV = linG(D, [["0", "#000", 0.08], [".35", "#000", 0], ["1", "#000", 0.22]], 0, 0, 0, 1);
  D.def(`<mask id="${mask}" maskUnits="userSpaceOnUse" x="0" y="0" width="${f(W)}" height="${f(H)}"><rect width="${f(W)}" height="${f(H)}" fill="#fff"/>${holes.join("")}</mask>`);
  const body = `<g mask="url(#${mask})">` +
    `<rect width="${f(W)}" height="${f(H)}" fill="#6e141a" filter="url(#${grain})"/>` +
    `<g filter="url(#${grainO})">${olive.join("")}</g>` +
    `<g filter="url(#${rLat})">${lat.join("")}</g>` +
    `<g filter="url(#${rRed})">${red.join("")}</g>` +
    `<g filter="url(#${rGold})"><g filter="url(#${grainG})">${gold.join("")}</g></g>` +
    studs.join("") +
    `<rect width="${f(W)}" height="${f(H)}" fill="url(#${shade})"/><rect width="${f(W)}" height="${f(H)}" fill="url(#${shadeV})"/>` +
    `<rect x=".6" y=".6" width="${f(W - 1.2)}" height="${f(H - 1.2)}" fill="none" stroke="#2a0507" stroke-width="1.2" opacity=".75"/>` +
    `</g>`;
  return { svg: k => D.svg(body, k), knock };
}
// the knocker ring on its own, so it can swing
function knockerSVG(r) {
  const s = r * 2.6, D = doc(s, s);
  const g = linG(D, [["0", "#f8e3a4"], [".35", "#c99a45"], [".7", "#7d5418"], ["1", "#e8c675"]]);
  const sw = r * 0.24, cx = s / 2, cy = r * 0.15 + r + sw;
  return D.svg(`<circle cx="${f(cx + 0.8)}" cy="${f(cy + 1.4)}" r="${f(r)}" fill="none" stroke="#1a0402" stroke-opacity=".4" stroke-width="${f(sw * 1.1)}"/>` +
    `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="url(#${g})" stroke-width="${f(sw)}"/>` +
    `<path d="${circ(cx, cy - r, sw * 0.9)}" fill="url(#${g})"/>`);
}

/* =====================================================================
   THE COLLAGE — strips of velvet, brocade and zari, painted panels, white flowers,
   and the ivory scroll frame around the card. Each piece is a complete group,
   so the pieces stack in the order they are drawn.
   ===================================================================== */
// a curve that starts straight and tightens into a spiral (an Euler spiral)
function volute(x, y, ang, len, T = 7, dir = 1, p = 2.6) {
  const N = 56, ds = len / N, pts = [[x, y]];
  let px = x, py = y;
  for (let i = 1; i <= N; i++) { const th = ang + dir * T * Math.pow(i / N, p); px += Math.cos(th) * ds; py += Math.sin(th) * ds; pts.push([px, py]); }
  return pts;
}
const end = pts => pts[pts.length - 1];
const dirOf = (pts, i) => { const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
const rectEl = (x, y, w, h, extra) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" ${extra}/>`;

function velvet(D, P, x, y, w, h) {
  const vg = linG(D, [["0", "#4c050f"], [".3", "#760c17"], [".55", "#8f131e"], [".82", "#6b0a14"], ["1", "#48050d"]], 0, 0, 1, 0);
  const cl = P.clip(x, y, w, h), cols = Math.max(1, Math.round(w / 46));
  let st = "", lv = "";
  for (let c = 0; c < cols; c++) {
    const cw = w / cols, cx = x + cw * (c + 0.5), A = Math.min(cw, 84) * 0.17, Pd = Math.min(cw, 84) * 2.1, ph = c % 2 ? 0.5 : 0;
    const pts = [];
    for (let yy = y - 20; yy <= y + h + 20; yy += 3) pts.push([cx + A * Math.sin(((yy - y) / Pd + ph) * TAU), yy]);
    st += poly(pts);
    for (let k = -1; ; k++) {
      const yy = y + Pd * (0.25 + 0.5 * k - ph);
      if (yy > y + h + 30) break;
      const side = k % 2 ? -1 : 1, bx = cx + side * A, R0 = Math.min(cw, 84) * 0.24;
      const big = volute(bx, yy + Pd * 0.05, -Math.PI / 2 + side * 0.55, R0 * 2.7, 7.4, side, 2.4);
      const small = volute(cx - side * A * 0.2, yy + Pd * 0.26, Math.PI / 2 - side * 0.9, R0 * 1.5, 6.6, -side, 2.3);
      st += poly(big) + poly(small);
      lv += circ(...end(big), 1.2) + circ(...end(small), 1);
      lv += leaf(bx, yy + Pd * 0.1, side > 0 ? 1 : Math.PI - 1, R0 * 1.0, 0.3) + leaf(big[16][0], big[16][1], side > 0 ? -0.1 : Math.PI + 0.1, R0 * 0.75, 0.32);
      lv += leaf(big[30][0], big[30][1], side > 0 ? -1.2 : Math.PI + 1.2, R0 * 0.6, 0.32);
      for (let b = 0; b < 3; b++) lv += circ(bx + side * R0 * (0.9 + b * 0.32), yy - Pd * 0.1 - b * 2.2, 0.9);
    }
  }
  return `<g clip-path="url(#${cl})">${rectEl(x, y, w, h, `fill="url(#${vg})" filter="url(#${P.velG})"`)}` +
    `<g filter="url(#${P.rEmb})"><path d="${st}" fill="none" stroke="#dcc18a" stroke-width="1.35" stroke-linecap="round"/><path d="${lv}" fill="#dcc18a"/></g></g>` +
    `<path d="M${pt(x + w - 1.2, y)}V${f(y + h)}" stroke="#d1ae6a" stroke-width="2.2"/>`;
}

function brocade(D, P, x, y, w, h, tone = 0) {
  const g = tone ? linG(D, [["0", "#6b6a40"], ["1", "#5b5a35"]], 0, 0, 1, 0) : linG(D, [["0", "#726c41"], [".5", "#67623b"], ["1", "#5a5634"]], 0, 0, 1, 0);
  const tw = 22, th = 32, id = D.id("bp"), cl = P.clip(x, y, w, h);
  const og = `M0 0C0 ${th * 0.28} ${tw * 0.5} ${th * 0.22} ${tw * 0.5} ${th * 0.5}C${tw * 0.5} ${th * 0.78} ${tw} ${th * 0.72} ${tw} ${th}` +
    `M${tw} 0C${tw} ${th * 0.28} ${tw * 0.5} ${th * 0.22} ${tw * 0.5} ${th * 0.5}C${tw * 0.5} ${th * 0.78} 0 ${th * 0.72} 0 ${th}`;
  const mot = (cx, cy) => `M${pt(cx, cy - 5.5)}L${pt(cx + 3.2, cy)}L${pt(cx, cy + 5.5)}L${pt(cx - 3.2, cy)}Z` + circ(cx, cy - 9, 1.2) + circ(cx, cy + 9, 1.2);
  D.def(`<pattern id="${id}" patternUnits="userSpaceOnUse" x="${f(x + w / 2 - tw / 2)}" y="${f(y)}" width="${tw}" height="${th}"><path d="${og}" fill="none" stroke="#a49659" stroke-width="1.15"/><path d="${mot(0, th / 2) + mot(tw, th / 2) + mot(tw / 2, 0) + mot(tw / 2, th)}" fill="#ab9b5a"/></pattern>`);
  return `<g filter="url(#${P.shadow})">${rectEl(x, y, w, h, `fill="url(#${g})" filter="url(#${P.weave})"`)}</g>` +
    `<g clip-path="url(#${cl})"><g filter="url(#${P.rSoft})">${rectEl(x, y, w, h, `fill="url(#${id})"`)}</g></g>`;
}

function zari(D, P, x, y, w, h, seed = 3) {
  const R = rng(seed), cl = P.clip(x, y, w, h);
  const g = linG(D, [["0", "#6c7047"], [".5", "#61653f"], ["1", "#545836"]], 0, 0, 0.6, 1);
  const n = Math.max(3, Math.round(w / 36));
  let vines = "", gold = "", pearls = "";
  const fl = (fx, fy, r) => { gold += flower5(fx, fy, r, 5, R() * TAU, 0.6); pearls += circ(fx, fy, r * 0.34); };
  for (let i = 0; i < n; i++) {
    let px = x + (w * (i + 0.25 + R() * 0.5)) / n, py = y - 6, a = Math.PI / 2 + (R() - 0.5) * 0.6;
    const L = h * (0.5 + R() * 0.5), pts = [[px, py]];
    for (let s2 = 0; s2 < L; s2 += 3) { a += (R() - 0.5) * 0.2; a = clamp(a, 0.95, 2.2); px += Math.cos(a) * 3; py += Math.sin(a) * 3; pts.push([px, py]); }
    vines += poly(pts);
    for (let j = 5; j < pts.length - 2; j += 4 + Math.floor(R() * 3)) {
      const [qx, qy] = pts[j], side = (j >> 2) % 2 ? 1 : -1, d0 = dirOf(pts, j), r0 = R();
      if (r0 < 0.4) { const r = 6.5 + R() * 4; fl(qx + side * r * 0.95, qy + 1, r); if (R() < 0.5) fl(qx - side * r * 0.7, qy + r * 0.9, r * 0.55); }
      else if (r0 < 0.72) gold += leaf(qx, qy, d0 + side * (0.8 + R() * 0.4), 8 + R() * 5, 0.36);
      else { const bd = d0 + side * 1.1; for (let b = 1; b <= 4; b++) gold += circ(qx + Math.cos(bd) * b * 2.9, qy + Math.sin(bd) * b * 2.9, 1.35 - b * 0.12); }
    }
    const [ex, ey] = end(pts);
    fl(ex, ey, 7.5 + R() * 3);
  }
  return `<g filter="url(#${P.shadow})">${rectEl(x, y, w, h, `fill="url(#${g})" filter="url(#${P.silk})"`)}</g>` +
    `<g clip-path="url(#${cl})"><g filter="url(#${P.rGold})"><path d="${vines}" fill="none" stroke="#c9a253" stroke-width="2" stroke-linecap="round"/><path d="${gold}" fill="url(#${P.au})"/></g>` +
    `<g filter="url(#${P.rPearl})"><path d="${pearls}" fill="url(#${P.pearlG})"/></g></g>`;
}

function blockPrint(D, P, x, y, w, h) {
  const id = D.id("bk"), tw = Math.max(10, (w - 6) / 2), th = tw * 1.3;
  const dia = (cx, cy, rx, ry) => `M${pt(cx, cy - ry)}L${pt(cx + rx, cy)}L${pt(cx, cy + ry)}L${pt(cx - rx, cy)}Z`;
  D.def(`<pattern id="${id}" patternUnits="userSpaceOnUse" x="${f(x + 3)}" y="${f(y + 3)}" width="${f(tw)}" height="${f(th)}">` +
    `<rect width="${f(tw)}" height="${f(th)}" fill="#c4562b"/>` +
    `<path d="${dia(tw / 2, th / 2, tw * 0.48, th * 0.48)}" fill="#8e2418"/><path d="${dia(tw / 2, th / 2, tw * 0.34, th * 0.34)}" fill="#d98a3e"/>` +
    `<path d="${dia(tw / 2, th / 2, tw * 0.2, th * 0.2)}" fill="#8e2418"/><path d="${dia(tw / 2, th / 2, tw * 0.09, th * 0.09)}" fill="#e7c48c"/>` +
    `<path d="${dia(0, 0, tw * 0.15, th * 0.15) + dia(tw, 0, tw * 0.15, th * 0.15) + dia(0, th, tw * 0.15, th * 0.15) + dia(tw, th, tw * 0.15, th * 0.15)}" fill="#5a6232"/></pattern>`);
  return `<g filter="url(#${P.shadow})"><g filter="url(#${P.weave})">${rectEl(x, y, w, h, `fill="#8f2a1c"`)}${rectEl(x + 3, y + 3, w - 6, h - 6, `fill="url(#${id})"`)}` +
    `<path d="M${pt(x + 1.5, y + 1.5)}H${f(x + w - 1.5)}V${f(y + h - 1.5)}H${f(x + 1.5)}Z" fill="none" stroke="#e2b77a" stroke-width=".7" stroke-dasharray="2 1.5"/></g></g>`;
}

function paleStrip(D, P, x, y, w, h) {
  const id = D.id("pl");
  D.def(`<pattern id="${id}" patternUnits="userSpaceOnUse" x="${f(x)}" y="${f(y)}" width="18" height="22"><path d="${flower5(9, 6, 2.8, 4, 0.3, 0.5) + flower5(0, 17, 2.3, 4, 0.3, 0.5) + flower5(18, 17, 2.3, 4, 0.3, 0.5)}" fill="#c4a466"/></pattern>`);
  return `<g filter="url(#${P.shadow})"><g filter="url(#${P.weaveL})">${rectEl(x, y, w, h, `fill="#e4d4b3"`)}</g></g><g filter="url(#${P.rSoft})">${rectEl(x, y, w, h, `fill="url(#${id})" opacity=".8"`)}</g>`;
}

/* ---- painted flowers (Mughal style) ---- */
function poppy(D, x, y, r, rot) {
  const g = D.id("pp");
  D.def(`<radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.05)}">${stops([["0", "#5a0e07"], [".28", "#a2221a"], [".68", "#d9432a"], ["1", "#ec6b43"]])}</radialGradient>`);
  const pet = (a, rr, spread = 0.66) => {
    const p = (q, t) => pt(x + Math.cos(a + t) * q, y + Math.sin(a + t) * q);
    return `M${pt(x, y)}C${p(rr * 0.5, -spread * 1.1)} ${p(rr * 0.95, -spread * 0.95)} ${p(rr, -spread * 0.6)}` +
      `Q${p(rr * 1.08, -spread * 0.3)} ${p(rr * 0.96, -spread * 0.05)}Q${p(rr * 1.07, spread * 0.25)} ${p(rr, spread * 0.6)}` +
      `C${p(rr * 0.95, spread * 0.95)} ${p(rr * 0.5, spread * 1.1)} ${pt(x, y)}Z`;
  };
  let back = "", front = "", lines = "", dots = "";
  for (let i = 0; i < 5; i++) back += pet(rot + (i * TAU) / 5, r * (0.93 + (i % 2) * 0.07));
  for (let i = 0; i < 3; i++) front += pet(rot + 0.6 + (i * TAU) / 3, r * 0.68, 0.78);
  for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16 + rot; lines += `M${pt(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3)}L${pt(x + Math.cos(a) * r * (0.6 + (i % 2) * 0.15), y + Math.sin(a) * r * (0.6 + (i % 2) * 0.15))}`; }
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; dots += circ(x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25, r * 0.045); }
  return `<path d="${back}" fill="url(#${g})" stroke="#93200f" stroke-width=".55"/><path d="${front}" fill="url(#${g})" stroke="#a52a1b" stroke-width=".5"/>` +
    `<path d="${lines}" stroke="#7d160c" stroke-width=".55" opacity=".5"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.21)}" fill="#2c1107"/><path d="${dots}" fill="#1c0a04"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.085)}" fill="#6b7a3c"/>`;
}
function carnation(x, y, s, a) { // side view, pointing along angle a
  const deg = f((a * 180) / Math.PI + 90);
  const fr = (R0, N, a0, a1, wob) => {
    let d = `M${pt(Math.cos(a0) * R0 * 0.4, Math.sin(a0) * R0 * 0.4)}`;
    for (let i = 0; i <= N; i++) { const t = a0 + ((a1 - a0) * i) / N, rr = R0 * (i % 2 ? 1 - wob : 1); d += `L${pt(Math.cos(t) * rr, Math.sin(t) * rr)}`; }
    return d + `L${pt(Math.cos(a1) * R0 * 0.4, Math.sin(a1) * R0 * 0.4)}Z`;
  };
  const cy = -s * 0.5;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${deg})">` +
    `<path d="M${pt(-s * 0.1, 0)}L${pt(-s * 0.15, cy + s * 0.08)}L${pt(-s * 0.27, cy - s * 0.05)}L${pt(-s * 0.07, cy + s * 0.01)}L0 ${f(cy - s * 0.07)}L${pt(s * 0.07, cy + s * 0.01)}L${pt(s * 0.27, cy - s * 0.05)}L${pt(s * 0.15, cy + s * 0.08)}L${pt(s * 0.1, 0)}Z" fill="#53633a"/>` +
    `<g transform="translate(0 ${f(cy)})"><path d="${fr(s * 0.66, 20, Math.PI * 1.06, Math.PI * 1.94, 0.2)}" fill="#a12117"/>` +
    `<path d="${fr(s * 0.54, 16, Math.PI * 1.13, Math.PI * 1.87, 0.22)}" fill="#c9341f"/><path d="${fr(s * 0.4, 12, Math.PI * 1.2, Math.PI * 1.8, 0.24)}" fill="#e2503a"/>` +
    `<path d="${fr(s * 0.26, 8, Math.PI * 1.27, Math.PI * 1.73, 0.26)}" fill="#ef6c4c"/></g></g>`;
}
function blossom(x, y, r, rot) {
  return `<path d="${flower5(x, y, r, 5, rot, 0.6)}" fill="#c3301e" stroke="#951d10" stroke-width=".35"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.28)}" fill="#f0c25a"/>`;
}
// one plant: a wavy stem that branches every few centimetres; every branch ends in a flower
function plant(R, x0, y0, L, a0, sc, out, top) {
  const pts = [[x0, y0]], ph = R() * TAU, A = 0.32 + R() * 0.2, lam = 26 + R() * 14;
  let px = x0, py = y0, a = a0;
  for (let s2 = 0; s2 < L; s2 += 3) { a = a0 + A * Math.sin(s2 / lam + ph) * Math.min(1, s2 / 40); px += Math.cos(a) * 3; py += Math.sin(a) * 3; pts.push([px, py]); }
  out.stems += `<path d="${poly(pts)}" fill="none" stroke="#3b4628" stroke-width="${f(2.2 * sc)}" stroke-linecap="round"/>`;
  for (let i = 3; i < pts.length - 2; i += 4) {
    const side = (i >> 2) % 2 ? 1 : -1;
    out.leaves += leaf(pts[i][0], pts[i][1], dirOf(pts, i) + side * (0.8 + R() * 0.45), (10 + R() * 7) * sc, 0.27);
  }
  out.flowers.push([top, px, py, a, sc * (0.95 + R() * 0.2)]);
  let side = R() < 0.5 ? 1 : -1;
  for (let i = 10 + Math.floor(R() * 4); i < pts.length - 8; i += 7 + Math.floor(R() * 4)) {
    side = -side;
    const [bx, by] = pts[i], d = dirOf(pts, i) + side * (0.65 + R() * 0.4), bl = (16 + R() * 22) * sc;
    const ex = bx + Math.cos(d) * bl, ey = by + Math.sin(d) * bl;
    const qx = (bx + ex) / 2 + Math.cos(d - side * 1.57) * bl * 0.22, qy = (by + ey) / 2 + Math.sin(d - side * 1.57) * bl * 0.22;
    out.stems += `<path d="M${pt(bx, by)}Q${pt(qx, qy)} ${pt(ex, ey)}" fill="none" stroke="#3b4628" stroke-width="${f(1.3 * sc)}" stroke-linecap="round"/>`;
    out.leaves += leaf(qx, qy, d + side * 0.95, 9 * sc, 0.28);
    const r0 = R(), ed = Math.atan2(ey - qy, ex - qx);
    if (r0 < 0.42) out.flowers.push(["carnation", ex, ey, ed, sc * (0.62 + R() * 0.22)]);
    else if (r0 < 0.56 && bl > 26 * sc) out.flowers.push(["poppy", ex, ey, ed, sc * (0.55 + R() * 0.15)]);
    else { out.flowers.push(["blossom", ex, ey, R(), sc * (0.9 + R() * 0.3)]); if (R() < 0.5) out.flowers.push(["blossom", ex + Math.cos(d + 1.2) * 8 * sc, ey + Math.sin(d + 1.2) * 8 * sc, R(), sc * 0.75]); }
  }
}
function drawFlowers(D, out, lg) {
  let s = out.stems + `<path d="${out.leaves}" fill="url(#${lg})" stroke="#2f3b1d" stroke-width=".4"/>`;
  const order = { blossom: 0, carnation: 1, poppy: 2 };
  out.flowers.sort((a, b) => order[a[0]] - order[b[0]]);
  for (const [k, x, y, a, sc] of out.flowers) {
    if (k === "poppy") s += poppy(D, x, y, 25 * sc, a);
    else if (k === "carnation") s += carnation(x, y, 26 * sc, a);
    else s += blossom(x, y, 5.6 * sc, a);
  }
  return s;
}
function painting(D, P, x, y, w, h, seed, plants) {
  const R = rng(seed), cl = P.clip(x, y, w, h);
  const pg = linG(D, [["0", "#f2e5cb"], ["1", "#e9d8b7"]], 0, 0, 0.3, 1);
  const out = { stems: "", leaves: "", flowers: [] };
  for (const [px, py, L, a, sc, top] of plants) plant(R, x + w * px, y + h * py, L, a, sc, out, top);
  return `<g filter="url(#${P.shadow})">${rectEl(x, y, w, h, `fill="url(#${pg})" filter="url(#${P.paperF})"`)}</g>` +
    `<g clip-path="url(#${cl})">${drawFlowers(D, out, P.leafG)}</g>`;
}
function archPanels(D, P, arches) {
  let paper = "", paint = "";
  for (const [x, y, w, h, seed] of arches) {
    const sp = y + Math.min(w * 0.72, h * 0.42);
    const d = archD(x, y, w, h, sp, 2, 0.62);
    paper += `<path d="${d}" fill="#f2e6cf"/>`;
    const R = rng(seed), cx = x + w / 2, s = Math.min(w * 0.44, 30), out = { stems: "", leaves: "", flowers: [] };
    out.stems += `<path d="M${pt(cx, y + h)}C${pt(cx - 3, y + h * 0.7)} ${pt(cx + 3, sp + s * 0.3)} ${pt(cx, sp - s * 0.1)}" fill="none" stroke="#3b4628" stroke-width="1.6"/>`;
    out.flowers.push(["carnation", cx, sp - s * 0.1, -Math.PI / 2, s / 26]);
    for (const side of [-1, 1]) {
      const by = sp + s * 1.3, ex = cx + side * w * 0.3, ey = by - s * 0.55;
      out.stems += `<path d="M${pt(cx, by + s * 0.5)}Q${pt(cx + side * w * 0.12, by)} ${pt(ex, ey)}" fill="none" stroke="#3b4628" stroke-width="1.2"/>`;
      out.flowers.push(["carnation", ex, ey, -Math.PI / 2 + side * 0.75, (s / 26) * 0.78]);
      out.leaves += leaf(cx, by + s * 1.2, -Math.PI / 2 + side * 1.05, s * 0.85, 0.25) + leaf(cx, by + s * 2, -Math.PI / 2 + side * 1.25, s * 0.75, 0.25) + leaf(cx, by + s * 2.8, -Math.PI / 2 + side * 1.3, s * 0.7, 0.25);
      out.flowers.push(["blossom", cx + side * w * 0.26, by + s * 1.75, R(), s / 26]);
    }
    paint += `<g clip-path="url(#${P.clipD(d)})">${drawFlowers(D, out, P.leafG)}</g>`;
  }
  return `<g filter="url(#${P.rPaper})"><g filter="url(#${P.paperF})">${paper}</g></g>${paint}`;
}
function goldArcade(D, P, x, y, w, h) {
  const cols = w > 46 ? 2 : 1, cw = (w - 6) / cols, uh = cw * 2.1, cl = P.clip(x, y, w, h);
  let lines = "", fills = "";
  for (let c = 0; c < cols; c++) {
    const x0 = x + 3 + c * cw;
    for (let yy = y + 4; yy < y + h; yy += uh) {
      const sp = yy + cw * 0.62;
      lines += archD(x0 + 3, yy + 3, cw - 6, uh - 10, sp, 2, 0.6) + archD(x0 + 6.5, yy + 8, cw - 13, uh - 18, sp + 3, 2, 0.6);
      fills += flower5(x0 + cw / 2, sp + (uh - 10) * 0.3, cw * 0.17, 6) + `M${pt(x0, yy + uh - 5)}h${f(cw)}v3h${f(-cw)}Z`;
      for (let k = 0; k < 4; k++) fills += circ(x0 + cw * (0.2 + 0.2 * k), yy + uh - 1, 1.1);
      fills += leaf(x0 + cw / 2, sp + (uh - 10) * 0.3 + cw * 0.2, Math.PI / 2, cw * 0.32, 0.3);
    }
    fills += `M${pt(x0 - 1, y)}h2.4V${f(y + h)}h-2.4Z`;
  }
  return `<g filter="url(#${P.shadow})">${rectEl(x, y, w, h, `fill="#54502c" filter="url(#${P.weave})"`)}</g>` +
    `<g clip-path="url(#${cl})"><g filter="url(#${P.rGold})"><path d="${lines}" fill="none" stroke="url(#${P.auS})" stroke-width="2.2"/><path d="${fills}" fill="url(#${P.au})"/></g></g>`;
}
function goldBand(D, P, x, y, w, h) {
  const g = linG(D, [["0", "#e5c77e"], [".5", "#b48a3c"], ["1", "#7d5a20"]], 0, 0, 0, 1);
  let d = "";
  for (let xx = x + 6; xx < x + w; xx += 12) d += circ(xx, y + h / 2, h * 0.2) + (h > 8 ? flower5(xx + 6, y + h / 2, h * 0.26, 4, 0.78, 0.5) : "");
  return `<g filter="url(#${P.rGold})">${rectEl(x, y, w, h, `fill="url(#${g})"`)}<path d="${d}" fill="#f1dc9c"/><path d="M${pt(x, y + 1.2)}H${f(x + w)}M${pt(x, y + h - 1.2)}H${f(x + w)}" stroke="#6e4d18" stroke-width="1"/></g>`;
}

/* ---- white embroidered flowers ---- */
function whiteFlower(D, x, y, r, rot) {
  const g = D.id("wf"), c = D.id("wc");
  D.def(`<radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${f(x)}" cy="${f(y)}" r="${f(r)}">${stops([["0", "#c9bb9f"], [".3", "#e9dfcb"], [".7", "#fffaf0"], ["1", "#efe5d3"]])}</radialGradient>` +
    `<radialGradient id="${c}" cx=".4" cy=".35" r=".7">${stops([["0", "#fbe08a"], [".5", "#d9a136"], ["1", "#99631a"]])}</radialGradient>`);
  let outer = "", inner = "", dots = "", veins = "";
  for (let i = 0; i < 9; i++) { const a = rot + (i * TAU) / 9; outer += petal(x, y, a, r * 0.12, r, r * 0.25, 0.8); veins += `M${pt(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3)}L${pt(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8)}`; }
  for (let i = 0; i < 9; i++) inner += petal(x, y, rot + ((i + 0.5) * TAU) / 9, r * 0.1, r * 0.7, r * 0.21, 0.8);
  for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; dots += circ(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2, r * 0.045); }
  return `<path d="${outer}" fill="url(#${g})" stroke="#c8b998" stroke-width=".55"/><path d="${veins}" stroke="#d8cbb0" stroke-width=".6"/><path d="${inner}" fill="url(#${g})" stroke="#cfc2a3" stroke-width=".5"/>` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.27)}" fill="url(#${c})"/><path d="${dots}" fill="#8a5a17"/>`;
}
function bud(x, y, r, a) {
  return `<path d="${petal(x, y, a, 0, r * 1.5, r * 0.55, 0.7)}" fill="#f6efe2" stroke="#cdbf9f" stroke-width=".5"/>` +
    `<path d="${petal(x, y, a + 0.5, 0, r * 0.7, r * 0.3) + petal(x, y, a - 0.5, 0, r * 0.7, r * 0.3)}" fill="#5e6e3a"/>`;
}

/* ---- the ivory scroll frame ---- */
function cartouche(x, y, w, h, rn) {
  return `M${pt(x + rn, y)}H${f(x + w - rn)}A${f(rn)} ${f(rn)} 0 0 0 ${pt(x + w, y + rn)}V${f(y + h - rn)}A${f(rn)} ${f(rn)} 0 0 0 ${pt(x + w - rn, y + h)}H${f(x + rn)}A${f(rn)} ${f(rn)} 0 0 0 ${pt(x, y + h - rn)}V${f(y + rn)}A${f(rn)} ${f(rn)} 0 0 0 ${pt(x + rn, y)}Z`;
}
function frame(D, P, C) {
  const { x, y, w, h } = C, cx = x + w / 2, cy = y + h / 2, rn = w * 0.08, u = w / 270, sw = 4.4 * u;
  const card = radG(D, [["0", "#fcf7ee"], [".6", "#f6eddd"], ["1", "#ecdcbf"]], 0.5, 0.48, 0.72);
  let st = "", fl = "", beads = "";
  const add = pts => { st += poly(pts); const e = end(pts); fl += circ(e[0], e[1], sw * 0.95); };
  const MX = p => [2 * cx - p[0], p[1]], MY = p => [p[0], 2 * cy - p[1]];
  const both = (pts, vert = false) => { add(pts); add(pts.map(MX)); if (vert) { add(pts.map(MY)); add(pts.map(p => MY(MX(p)))); } };
  const leafB = (lx, ly, a, L, wd = 0.32, vert = false) => {
    fl += leaf(lx, ly, a, L, wd) + leaf(2 * cx - lx, ly, Math.PI - a, L, wd);
    if (vert) fl += leaf(lx, 2 * cy - ly, -a, L, wd) + leaf(2 * cx - lx, 2 * cy - ly, Math.PI + a, L, wd);
  };
  // every scroll starts on the rim (3.5u outside the card), so the frame reads as one carving
  const ry0 = y - 3.5 * u, rx0 = x - 3.5 * u;
  // crests: a lyre of two volutes with a finial, and long scrolls running along the rim
  for (const [k, vs] of [[1.2, -1], [0.9, 1]]) {
    const ay = vs < 0 ? ry0 : y + h + 3.5 * u, A = a => (vs < 0 ? a : -a), D2 = vs < 0 ? 1 : -1;
    both(volute(cx - 5 * u, ay, A(-Math.PI / 2 - 0.32), 46 * u * k, 7.2, -D2, 2.5));
    both(volute(cx - 15 * u, ay, A(-Math.PI + 0.1), 74 * u * k, 7.6, D2, 2.7));
    both(volute(cx - 66 * u * k, ay + vs * 0.5 * u, A(-Math.PI / 2 - 1.2), 22 * u * k, 6.8, -D2, 2.4));
    fl += leaf(cx, ay, A(-Math.PI / 2), 30 * u * k, 0.34) + circ(cx, ay + vs * 33 * u * k, 2.6 * u * k);
    fl += leaf(cx, ay + vs * 4 * u, A(-Math.PI / 2) - 0.75, 16 * u * k, 0.34) + leaf(cx, ay + vs * 4 * u, A(-Math.PI / 2) + 0.75, 16 * u * k, 0.34);
    for (const [dx, dy, a, len] of [[-30, 7, -Math.PI / 2 - 1.05, 15], [-46, 5, -Math.PI / 2 - 1.3, 13], [-80, 3, -Math.PI + 0.4, 12]]) {
      const lx = cx + dx * u * k, ly = ay + vs * dy * u * k;
      fl += leaf(lx, ly, A(a), len * u * k, 0.32) + leaf(2 * cx - lx, ly, Math.PI - A(a), len * u * k, 0.32);
    }
  }
  // corners: a scroll off each edge curling over the notch, and a leaf pointing out
  both(volute(x + rn + 3 * u, ry0, -Math.PI + 0.22, 28 * u, 6.9, 1, 2.5), true);
  both(volute(rx0, y + rn + 3 * u, -Math.PI / 2 - 0.22, 28 * u, 6.9, -1, 2.5), true);
  leafB(x + rn * 0.15, y + rn * 0.15, -Math.PI * 0.75, 20 * u, 0.32, true);
  // sides: a pair of scrolls at mid-height, and small ones at the quarters
  both(volute(rx0, cy - 3 * u, -Math.PI / 2 - 0.55, 28 * u, 6.9, -1, 2.4), true);
  leafB(rx0 - 1 * u, cy, Math.PI, 15 * u, 0.36);
  for (const q of [0.22, 0.34]) both(volute(rx0, y + h * q, -Math.PI + 0.35, 16 * u, 6.4, q < 0.3 ? 1 : -1, 2.4), true);
  for (let xx = x + rn + 8 * u; xx < x + w - rn - 6 * u; xx += 6 * u) beads += circ(xx, y - 11 * u, 1.6 * u) + circ(xx, y + h + 11 * u, 1.6 * u);
  for (let yy = y + rn + 8 * u; yy < y + h - rn - 6 * u; yy += 6 * u) beads += circ(x - 11 * u, yy, 1.6 * u) + circ(x + w + 11 * u, yy, 1.6 * u);
  const rim = cartouche(x - 3.5 * u, y - 3.5 * u, w + 7 * u, h + 7 * u, rn + 3.5 * u);
  const inner = cartouche(x + 5 * u, y + 5 * u, w - 10 * u, h - 10 * u, Math.max(2, rn - 5 * u));
  const ivory = `<path d="${rim}" fill="none" stroke="#f1e5ca" stroke-width="${f(7 * u)}"/><path d="${beads}" fill="#f3e8cf"/>` +
    `<path d="${st}" fill="none" stroke="#f2e6cc" stroke-width="${f(sw)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${fl}" fill="#f2e6cc"/>`;
  const orn = (oy, s2) => `<path d="${petal(cx, oy, s2 * -Math.PI / 2, 0, 9 * u, 3.2 * u) + petal(cx, oy, s2 * (-Math.PI / 2) - 1.1, 0, 7 * u, 2.4 * u) + petal(cx, oy, s2 * (-Math.PI / 2) + 1.1, 0, 7 * u, 2.4 * u)}" fill="#b8913f"/>` +
    `<path d="M${pt(cx - 48 * u, oy + s2 * 3 * u)}Q${pt(cx - 24 * u, oy + s2 * 7 * u)} ${pt(cx - 7 * u, oy + s2 * 1.5 * u)}M${pt(cx + 48 * u, oy + s2 * 3 * u)}Q${pt(cx + 24 * u, oy + s2 * 7 * u)} ${pt(cx + 7 * u, oy + s2 * 1.5 * u)}" fill="none" stroke="#b8913f" stroke-width="${f(1.1 * u)}" stroke-linecap="round"/>`;
  return `<g filter="url(#${P.rCard})"><path d="${cartouche(x, y, w, h, rn)}" fill="url(#${card})" filter="url(#${P.cardF})"/></g>` +
    `<path d="${inner}" fill="none" stroke="#d8c39a" stroke-width="${f(0.7 * u)}" opacity=".7"/>` + orn(y + 17 * u, 1) + orn(y + h - 17 * u, -1) +
    `<g filter="url(#${P.rIvory})">${ivory}</g>`;
}

function makeP(D) {
  const P = {};
  P.au = linG(D, GOLD);
  P.auS = linG(D, [["0", "#ecd08a"], [".5", "#b0843a"], ["1", "#e0c070"]], 0, 0, 90, 30, ` gradientUnits="userSpaceOnUse" spreadMethod="reflect"`);
  P.pearlG = radG(D, [["0", "#fffdf6"], [".6", "#efe5d2"], ["1", "#bfae8c"]], 0.38, 0.35, 0.7);
  P.leafG = linG(D, [["0", "#62733d"], ["1", "#3a4825"]]);
  P.velG = grainF(D, { amp: 0.5, amp2: 0.4, seed: 2, freq: "0.9 0.9", oct: 2, freq2: 0.02 });
  P.weave = grainF(D, { amp: 0.34, amp2: 0.22, seed: 4, freq: "0.7 0.12", oct: 2, freq2: 0.03 });
  P.silk = grainF(D, { amp: 0.18, amp2: 0.28, seed: 6, freq: "0.9 0.3", oct: 2, freq2: 0.012 });
  P.weaveL = grainF(D, { amp: 0.12, amp2: 0.1, seed: 5, freq: "0.9 0.35", oct: 2, freq2: 0.03 });
  P.paperF = grainF(D, { amp: 0.13, amp2: 0.05, seed: 8, freq: "0.85 0.85", oct: 3, freq2: 0.02 });
  P.cardF = grainF(D, { amp: 0.08, amp2: 0.03, seed: 9, freq: "0.9 0.9", oct: 2, freq2: 0.02 });
  P.shadow = shadowF(D, { dx: 2, dy: 1, blur: 2.6, op: 0.5 });
  P.rCard = shadowF(D, { dx: 0, dy: 3, blur: 6, op: 0.32 });
  P.rEmb = reliefF(D, { scale: 1.5, blur: 0.6, spec: 0.7, exp: 20, so: 0.6, dx: 0.5, dy: 0.9, sb: 0.6 });
  P.rSoft = reliefF(D, { scale: 1.2, blur: 0.6, spec: 0.5, exp: 22, so: 0.45, dx: 0.4, dy: 0.7, sb: 0.5 });
  P.rGold = reliefF(D, { scale: 2.6, blur: 0.9, spec: 0.85, exp: 24, so: 0.6, dx: 0.8, dy: 1.3, sb: 1 });
  P.rPearl = reliefF(D, { scale: 2, blur: 0.8, spec: 0.9, exp: 14, so: 0.4, dx: 0.5, dy: 0.8, sb: 0.6, lc: "#ffffff" });
  P.rPaper = reliefF(D, { scale: 1.6, blur: 1.4, spec: 0.22, exp: 18, so: 0.45, dx: 1.5, dy: 2.5, sb: 2.4, sc: "#2a1406" });
  P.rIvory = reliefF(D, { scale: 2.6, blur: 1.1, spec: 0.5, exp: 18, so: 0.55, dx: 1.4, dy: 2.2, sb: 1.8, sc: "#3a220c", lc: "#fffaf0" });
  P.rWhite = reliefF(D, { scale: 2.2, blur: 1, spec: 0.4, exp: 16, so: 0.55, dx: 1.5, dy: 2.4, sb: 1.8, sc: "#1e0804", lc: "#fffaf2" });
  P.clip = (x, y, w, h) => { const id = D.id("cl"); D.def(`<clipPath id="${id}">${rectEl(x, y, w, h, "")}</clipPath>`); return id; };
  P.clipD = d => { const id = D.id("cl"); D.def(`<clipPath id="${id}"><path d="${d}"/></clipPath>`); return id; };
  return P;
}

function heroArt(W, H) {
  const D = doc(W, H), P = makeP(D);

  // ---- layout ----
  const land = W / H > 0.85;
  const cw = land ? Math.min(H * 0.48, 440) : Math.min(W * 0.7, 380), ch = cw * 1.1;
  const C = { w: cw, h: ch, x: W * (land ? 0.5 : 0.515) - cw / 2, y: H * 0.5 - ch / 2 + (land ? 0 : 6) };
  const fy = C.y, fb = C.y + C.h, bg = [];
  let fx0;
  if (!land) {
    const vw = W * 0.2, bw = W * 0.18;
    fx0 = vw;
    bg.push(velvet(D, P, 0, 0, vw, H));
    bg.push(brocade(D, P, vw, 0, bw, H));
    bg.push(zari(D, P, vw + bw * 0.85, 0, W * 0.8 - vw - bw * 0.85, fy + 34, 3));
    bg.push(paleStrip(D, P, W * 0.8, 0, W * 0.2, fy + 46));
    bg.push(blockPrint(D, P, W * 0.665, fy * 0.33, W * 0.135, fy * 0.72));
    const ph = H - fy + 14, low = (H - fb) / ph; // the share of the panel below the card
    bg.push(painting(D, P, W * 0.52, fy - 14, W * 0.48, ph, 7, [
      [0.2, 1.02, ph * low * 0.82, -1.45, 1.05, "poppy"], [0.5, 1.02, ph * low * 0.55, -1.75, 1, "carnation"], [0.72, 1.02, ph * low * 0.95, -1.55, 1.1, "poppy"],
      [0.9, 1.02, ph * 0.9, -1.62, 0.95, "carnation"], [1.0, 0.75, ph * 0.5, -1.9, 0.9, "poppy"], [0.05, 1.02, ph * low * 0.4, -1.2, 0.9, "carnation"]]));
    bg.push(brocade(D, P, vw + bw, fb - C.h * 0.25, W * 0.52 - vw - bw, H - fb + C.h * 0.25, 1));
    bg.push(goldArcade(D, P, vw + 4, fb - 18, bw - 8, H - fb + 18));
    bg.push(archPanels(D, P, [[W * 0.415, fy - H * 0.11, W * 0.17, H * 0.21, 1], [W * 0.6, fy - H * 0.08, W * 0.09, H * 0.18, 2]]));
  } else {
    const vw = W * 0.12, bw = W * 0.1;
    fx0 = vw;
    bg.push(velvet(D, P, 0, 0, vw, H));
    bg.push(brocade(D, P, vw, 0, bw, H));
    bg.push(zari(D, P, vw + bw * 0.9, 0, W * 0.86 - vw - bw * 0.9, H * 0.42, 3));
    bg.push(paleStrip(D, P, W * 0.86, 0, W * 0.14, H * 0.4));
    bg.push(blockPrint(D, P, W * 0.79, H * 0.06, W * 0.055, H * 0.32));
    // the painting runs under the card: short plants below it, tall ones beside it
    const ph = H * 0.7, px0 = C.x + C.w * 0.1, pw = W - px0, below = (H - fb) / ph, side = (C.x + C.w - px0) / pw;
    bg.push(painting(D, P, px0, H * 0.3, pw, ph, 7, [
      [side * 0.12, 1.02, ph * below * 0.8, -1.35, 1.15, "carnation"], [side * 0.55, 1.02, ph * below * 0.9, -1.75, 1.2, "poppy"],
      [side + 0.02, 1.02, ph * 0.62, -1.45, 1.3, "poppy"], [side + (0.93 - side) * 0.3, 1.02, ph * 0.85, -1.6, 1.35, "carnation"],
      [side + (0.93 - side) * 0.55, 1.02, ph * 0.62, -1.5, 1.3, "poppy"], [side + (0.93 - side) * 0.8, 1.02, ph * 0.9, -1.65, 1.3, "carnation"],
      [0.97, 0.7, ph * 0.4, -2.1, 1.1, "poppy"]]));
    bg.push(brocade(D, P, vw + bw, H * 0.43, C.x - vw - bw + 40, H * 0.57, 1));
    bg.push(goldArcade(D, P, vw + 4, H * 0.55, bw - 8, H * 0.45));
    bg.push(archPanels(D, P, [[C.x - W * 0.135, H * 0.15, W * 0.08, H * 0.3, 1], [C.x - W * 0.05, H * 0.19, W * 0.045, H * 0.26, 2]]));
    bg.push(velvet(D, P, W * 0.935, 0, W * 0.065, H));
  }
  bg.push(goldBand(D, P, 0, H - 12, W, 12), goldBand(D, P, 0, 0, W, 5));
  // white flowers down the edge of the velvet
  const fr = clamp(Math.min(W, H * 0.6) * 0.056, 15, 30);
  const col = [];
  for (let yy = H * 0.07 + fr; yy < fy + 4; yy += fr * 2.3) col.push([fx0 + (col.length % 2 ? -fr * 0.25 : fr * 0.2), yy]);
  let stem = "", lv = "";
  if (col.length) stem = `M${pt(fx0, H * 0.02)}` + col.map(([a, b]) => `L${pt(a, b)}`).join("") + `L${pt(fx0, Math.min(fy + 30, H))}`;
  col.forEach(([a, b], i) => { lv += leaf(a, b + fr * 0.8, Math.PI / 2 + (i % 2 ? 0.8 : -0.8), fr * 1.3, 0.3) + leaf(a, b - fr * 0.9, -Math.PI / 2 + (i % 2 ? -0.7 : 0.7), fr * 1.1, 0.3); });
  const lg = linG(D, [["0", "#75844b"], ["1", "#45532c"]]);
  let flowers = `<path d="${stem}" fill="none" stroke="#56663a" stroke-width="1.7"/><path d="${lv}" fill="url(#${lg})"/>` + bud(fx0, H * 0.035, fr * 0.42, -Math.PI / 2);
  col.forEach(([a, b], i) => { flowers += whiteFlower(D, a, b, fr * (i === 1 ? 1.12 : 1), i * 0.4); });
  bg.push(`<g filter="url(#${P.rWhite})">${flowers}</g>`);
  // the card, its frame, and one flower resting on the frame's left edge
  const ex = C.x - 3, ey = C.y + C.h * 0.4;
  const fg = frame(D, P, C) + `<g filter="url(#${P.rWhite})"><path d="${leaf(ex, ey + fr * 0.6, 2.2, fr * 1.3) + leaf(ex, ey - fr * 0.6, -2.3, fr * 1.15)}" fill="url(#${lg})"/>${whiteFlower(D, ex, ey, fr * 0.95, 0.2)}</g>`;
  return { bg: k => D.svg(bg.join(""), k), fg: k => D.svg(fg, k), card: C };
}


// a strip of embroidered velvet with a garland of white flowers (stands in for the couple's photo)
function bandArt(W, H) {
  const D = doc(W, H), P = makeP(D);
  let out = velvet(D, P, 0, 0, W, H) + goldBand(D, P, 0, 0, W, 8) + goldBand(D, P, 0, H - 8, W, 8);
  const fr = clamp(Math.min(W, 900) * 0.05, 15, 30), pts = [];
  for (let x = -fr; x <= W + fr; x += fr * 2.25) pts.push([x, H * 0.5 + Math.sin((x / W) * Math.PI) * H * 0.14 - H * 0.04]);
  const lg = linG(D, [["0", "#75844b"], ["1", "#45532c"]]);
  let lv = "", fl = "";
  pts.forEach(([x, y], i) => { lv += leaf(x, y, (i % 2 ? 1 : -1) * 1.9 + 0.2, fr * 1.25, 0.3) + leaf(x, y, (i % 2 ? -1 : 1) * 1.1, fr * 1.05, 0.3); });
  pts.forEach(([x, y], i) => { fl += i % 3 === 2 ? bud(x, y - fr * 0.2, fr * 0.45, -Math.PI / 2 + 0.4) : whiteFlower(D, x, y, fr * (i % 3 ? 0.9 : 1.05), i * 0.5); });
  out += `<g filter="url(#${P.rWhite})"><path d="${poly(pts)}" fill="none" stroke="#56663a" stroke-width="1.7"/><path d="${lv}" fill="url(#${lg})"/>${fl}</g>`;
  return { svg: k => D.svg(out, k) };
}

/* =====================================================================
   SMALL ILLUSTRATIONS — inline SVG for the page sections
   ===================================================================== */
let uid = 0;
const gid = p => `${p}${++uid}`;
const lin = (id, s, x2 = 0, y2 = 1, x1 = 0, y1 = 0) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
const rad = (id, s, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
const svgEl = (vb, defs, body, cls = "") => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true" focusable="false"><defs>${defs}</defs>${body}</svg>`;
const BRASS = [["0", "#f6dd97"], [".35", "#d2a14b"], [".7", "#8f601f"], ["1", "#d9b062"]];

function marigold(x, y, r, c1, c2) {
  let a = "", b = "";
  for (let i = 0; i < 12; i++) { const t = (i * TAU) / 12; a += circ(x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62, r * 0.4); }
  for (let i = 0; i < 8; i++) { const t = (i * TAU) / 8 + 0.3; b += circ(x + Math.cos(t) * r * 0.34, y + Math.sin(t) * r * 0.34, r * 0.3); }
  return `<path d="${a}" fill="${c1}"/><path d="${b}" fill="${c2}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.22)}" fill="#b85a0c"/>`;
}
function jasmineFlower(x, y, r, rot = 0) {
  let d = "";
  for (let i = 0; i < 5; i++) d += petal(x, y, rot + (i * TAU) / 5 - Math.PI / 2, r * 0.12, r, r * 0.34, 0.75);
  return `<path d="${d}" fill="url(#jw)" stroke="#d9cfbd" stroke-width=".5"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.16)}" fill="#e9d48a"/>`;
}

function jasmine() {
  const defs = rad("jw", [["0", "#e6dccb"], [".45", "#fbf8f1"], ["1", "#ffffff"]], 0.5, 0.5, 0.6) + lin("jl", [["0", "#7d9550"], ["1", "#3f5a2a"]], 1, 1);
  let leaves = "";
  for (const [x, y, a, L] of [[22, 46, -2.6, 24], [40, 40, 2.4, 22], [58, 36, -1.9, 20], [86, 38, 2.0, 22], [104, 30, -2.3, 18], [70, 44, 1.2, 18], [30, 52, 1.4, 16]]) leaves += leaf(x, y, a, L, 0.36);
  const body = `<path d="M10 54C34 44 62 40 120 26" fill="none" stroke="#4f6a33" stroke-width="1.6" stroke-linecap="round"/><path d="M58 40Q66 28 74 20M84 34Q92 40 98 48" fill="none" stroke="#4f6a33" stroke-width="1.1"/>` +
    `<path d="${leaves}" fill="url(#jl)" stroke="#36502a" stroke-width=".4"/>` +
    jasmineFlower(48, 30, 10, 0.2) + jasmineFlower(66, 46, 9, 0.6) + jasmineFlower(92, 30, 9.5, 0.1) + jasmineFlower(76, 18, 7.5, 0.9) +
    `<path d="${petal(100, 48, 0.7, 0, 12, 3.2) + petal(112, 24, -0.4, 0, 11, 3) + petal(36, 38, -2.3, 0, 10, 2.8)}" fill="#fbf6ee" stroke="#e2c9c4" stroke-width=".5"/>` +
    `<circle cx="${f(100 + Math.cos(0.7) * 11)}" cy="${f(48 + Math.sin(0.7) * 11)}" r="1.4" fill="#e8b4b0"/>`;
  return svgEl("0 0 130 66", defs, body, "art-jasmine");
}

function diya() {
  const defs = rad("dg", [["0", "#ffd98a", 0.75], [".5", "#ffb84d", 0.25], ["1", "#ff9a2e", 0]]) +
    lin("df", [["0", "#ff7a1a", 0.9], [".45", "#ffc94a"], [".8", "#fff3c4"], ["1", "#ffffff"]]) +
    lin("db", BRASS, 0, 1) + lin("db2", [["0", "#e8c172"], ["1", "#7c5218"]], 0, 1) + rad("dw", [["0", "#e9dfcb"], [".6", "#fffaf2"], ["1", "#ffffff"]]);
  let wf = "";
  for (let i = 0; i < 5; i++) wf += petal(25, 80, (i * TAU) / 5 - 1.2, 1, 8, 3.2, 0.8);
  const body = `<ellipse cx="46" cy="90" rx="30" ry="4" fill="#000" opacity=".25"/>` +
    `<circle cx="46" cy="27" r="25" fill="url(#dg)" class="diya-glow"/>` +
    `<g class="diya-flame"><path d="M46 7C51 16 54 24 52 31C50 37 42 37 40 31C38 24 41 16 46 7Z" fill="url(#df)"/><ellipse cx="46" cy="31" rx="2.6" ry="4.2" fill="#fffef6"/></g>` +
    `<path d="M45.4 35h1.2v5h-1.2z" fill="#3a2410"/>` +
    `<path d="M18 42Q46 36 72 40L82 38Q78 46 70 48Q60 60 46 60Q30 60 22 50Q16 46 18 42Z" fill="url(#db)"/>` +
    `<path d="M20 42Q46 37 72 41L80 39" fill="none" stroke="#fbe8b0" stroke-width="1.6"/><ellipse cx="45" cy="42.5" rx="22" ry="3.4" fill="#6b4410"/>` +
    `<path d="M41 60h10l-2 6h-6z" fill="url(#db2)"/><ellipse cx="46" cy="67" rx="6.5" ry="2.6" fill="url(#db)"/><path d="M43 69h6l1 7h-8z" fill="url(#db2)"/>` +
    `<path d="M30 82Q46 74 62 82L60 85Q46 88 32 85Z" fill="url(#db)"/><ellipse cx="46" cy="81" rx="13" ry="3" fill="#f3d58c" opacity=".6"/>` +
    `<path d="${leaf(26, 82, 3.6, 13, 0.36)}" fill="#55703a"/><path d="${wf}" fill="url(#dw)" stroke="#d6ccb8" stroke-width=".5"/><circle cx="25" cy="80" r="1.6" fill="#e5c66a"/>`;
  return svgEl("0 0 92 96", defs, body, "art-diya");
}

function haldi() {
  const defs = lin("hb", BRASS, 0, 1) + rad("hp", [["0", "#ffe07a"], [".55", "#f4ad22"], ["1", "#d9851a"]], 0.45, 0.4, 0.6);
  let mg = "";
  const row = [[20, 80, 7.5, 0], [33, 85, 8.5, 1], [47, 88, 8, 0], [61, 89, 8.5, 1], [75, 88, 8, 0], [89, 85, 8.5, 1], [101, 80, 7.5, 0]];
  const body0 = row.slice(0, 7).map(([x, y, r, k]) => marigold(x, y - 8, r * 0.9, k ? "#f7c22c" : "#f08619", k ? "#fde16a" : "#f9a83a")).join("");
  for (const [x, y, r, k] of row) mg += marigold(x, y, r, k ? "#f08619" : "#f7c22c", k ? "#f9a83a" : "#fde16a");
  const body = `<ellipse cx="60" cy="94" rx="48" ry="5" fill="#5a3a1a" opacity=".18"/>` + body0 +
    `<circle cx="17" cy="50" r="6.5" fill="none" stroke="url(#hb)" stroke-width="2.8"/><circle cx="103" cy="50" r="6.5" fill="none" stroke="url(#hb)" stroke-width="2.8"/>` +
    `<path d="M20 50Q22 82 60 84Q98 82 100 50Z" fill="url(#hb)"/><ellipse cx="60" cy="50" rx="40" ry="10.5" fill="url(#hb)"/>` +
    `<ellipse cx="60" cy="50" rx="40" ry="10.5" fill="none" stroke="#fbe7ad" stroke-width="1.6"/><ellipse cx="60" cy="50.6" rx="35" ry="8" fill="url(#hp)"/>` +
    `<path d="M40 51Q52 44 64 49Q74 54 82 48" fill="none" stroke="#ffe9a0" stroke-width="2.2" stroke-linecap="round"/><path d="M48 54Q60 50 72 54" fill="none" stroke="#e8951c" stroke-width="1.4"/>` +
    `<path d="M30 70Q60 80 90 70" fill="none" stroke="#f9e3a2" stroke-width="1.2" opacity=".7"/>` + mg +
    `<path d="${petal(12, 92, 0.3, 0, 7, 2.6) + petal(108, 91, 2.6, 0, 7, 2.6) + petal(24, 96, 2.9, 0, 6, 2.2)}" fill="#c5281d"/>`;
  return svgEl("0 0 120 100", defs, body, "art-event");
}

function mehendi() {
  const defs = lin("mc1", [["0", "#4b5a2a"], [".5", "#334019"], ["1", "#24300f"]], 1, 0) + lin("mc2", [["0", "#7a2c1a"], [".5", "#561c10"], ["1", "#3c1209"]], 1, 0) +
    lin("mb", [["0", "#ffffff"], ["1", "#e1d6c3"]], 0, 1) + lin("mg", [["0", "#f2d68e"], ["1", "#b98a35"]], 1, 1);
  const cone = (tx, ty, ex, ey, wd, fill) => {
    const a = Math.atan2(ey - ty, ex - tx), L = Math.hypot(ex - tx, ey - ty), nx = -Math.sin(a), ny = Math.cos(a);
    const P2 = (t, s2) => pt(tx + Math.cos(a) * L * t + nx * s2, ty + Math.sin(a) * L * t + ny * s2);
    let bands = "";
    for (let t = 0.18; t < 0.9; t += 0.14) bands += `M${P2(t, -wd * t * 1.02)}L${P2(t + 0.06, wd * (t + 0.06) * 1.02)}`;
    return `<path d="M${pt(tx, ty)}L${P2(1, wd)}Q${P2(1.08, 0)} ${P2(1, -wd)}Z" fill="url(#${fill})"/>` +
      `<path d="${bands}" fill="none" stroke="url(#mg)" stroke-width="1.4"/>` +
      `<path d="M${P2(1, wd)}L${P2(1.16, wd * 0.4)}L${P2(1.13, -wd * 0.5)}L${P2(1, -wd)}Q${P2(1.06, 0)} ${P2(1, wd)}Z" fill="url(#mg)"/>`;
  };
  const leaves = leaf(84, 66, -2.4, 13, 0.4) + leaf(92, 64, -0.9, 12, 0.4) + leaf(98, 68, -0.2, 11, 0.4);
  const body = `<ellipse cx="60" cy="94" rx="44" ry="5" fill="#5a3a1a" opacity=".18"/>` +
    cone(36, 92, 44, 16, 8.5, "mc1") + cone(46, 92, 72, 20, 8.5, "mc2") +
    `<path d="M70 76Q72 92 88 92Q104 92 106 76Z" fill="url(#mb)"/><ellipse cx="88" cy="76" rx="18" ry="5" fill="#fbf7ef" stroke="#d8ccb6" stroke-width=".8"/>` +
    `<ellipse cx="88" cy="76.6" rx="15" ry="3.4" fill="#6f7f2e"/><path d="M80 77Q88 74 96 77" stroke="#8a9a3e" stroke-width="1" fill="none"/>` +
    `<path d="${leaves}" fill="#5d7a32" stroke="#3d5520" stroke-width=".4"/>`;
  return svgEl("0 0 120 100", defs, body, "art-event");
}

function sangeet() {
  const defs = lin("sb", [["0", "#cf4634"], [".3", "#a8271c"], [".75", "#7a160e"], ["1", "#540d07"]], 0, 1) + rad("sh", [["0", "#fbf1d8"], [".7", "#ead9b2"], ["1", "#c9ae7c"]], 0.45, 0.45, 0.6) +
    lin("sg", [["0", "#f4d98e"], ["1", "#a77a2c"]], 0, 1);
  let zig = "M36 27", rings = "";
  for (let i = 0, x = 36; x <= 84; i++, x += 8) { const yy = i % 2 ? 77 : 27; zig += `L${x} ${yy}`; rings += circ(x, yy, 1.9); }
  let tas = "";
  for (const x of [48, 60, 72]) tas += `<path d="M${x} 80v4" stroke="#c9a24e" stroke-width="2"/><path d="M${x - 2.6} 84h5.2l1.2 9h-7.6z" fill="#b3241a"/><path d="M${x - 2.6} 84h5.2v2h-5.2z" fill="#d8b05a"/>`;
  const body = `<ellipse cx="60" cy="95" rx="46" ry="4.5" fill="#5a3a1a" opacity=".18"/>` +
    `<path d="M22 30Q60 4 98 30" fill="none" stroke="#b8913f" stroke-width="3" stroke-linecap="round"/>` +
    `<ellipse cx="26" cy="52" rx="9" ry="24.5" fill="#4a2714"/>` +
    `<path d="M26 27.5Q60 20 94 27.5L94 76.5Q60 84 26 76.5Z" fill="url(#sb)"/>` +
    `<path d="M34 26.5Q31 52 34 77.5M86 26.5Q89 52 86 77.5" fill="none" stroke="url(#sg)" stroke-width="3.2"/>` +
    `<path d="${zig}" fill="none" stroke="#5a1a0e" stroke-width="2.6" stroke-linejoin="round" opacity=".5"/><path d="${zig}" fill="none" stroke="#f4e6c4" stroke-width="1.5" stroke-linejoin="round"/>` +
    `<path d="${rings}" fill="#e3bf6a"/>` + tas +
    `<ellipse cx="94" cy="52" rx="10" ry="24.5" fill="url(#sh)" stroke="#5a3218" stroke-width="2.6"/><ellipse cx="94" cy="52" rx="4" ry="9" fill="#cdb88c" opacity=".7"/>`;
  return svgEl("0 0 120 100", defs, body, "art-event");
}

function mandap() {
  const defs = lin("wp", [["0", "#f6dd98"], [".5", "#c99a45"], ["1", "#8e6322"]], 1, 0) + lin("wr", [["0", "#c23a2c"], ["1", "#7a150f"]], 0, 1) +
    lin("wc", [["0", "#f4e8d0"], ["1", "#dcc6a0"]], 1, 0) + lin("wb", [["0", "#efe1bd"], ["1", "#cfb07a"]], 0, 1) + rad("wf", [["0", "#fff3c0"], [".5", "#ffb43a"], ["1", "#ff7a1a", 0]]);
  let ribs = "", scal = "", gar = "";
  for (let i = 1; i < 6; i++) { const x = 18 + i * 14; ribs += `M60 6L${x} 26`; }
  for (let x = 18; x < 102; x += 6) scal += `M${x} 31a3 3 0 0 0 6 0`;
  for (const x of [38, 48, 72, 82]) for (let yy = 33; yy < 33 + (x === 48 || x === 72 ? 14 : 10); yy += 3) gar += marigold(x, yy, 1.8, "#f08619", "#f9b03a");
  const body = `<ellipse cx="60" cy="95" rx="50" ry="4.5" fill="#5a3a1a" opacity=".18"/>` +
    `<path d="M18 76H102L110 84H10Z" fill="url(#wb)"/><path d="M10 84H110V91H10Z" fill="#bf9c5e"/><path d="M50 84H70V91H50Z" fill="#a3242a"/>` +
    `<rect x="31" y="30" width="4" height="46" fill="#a8792c"/><rect x="85" y="30" width="4" height="46" fill="#a8792c"/>` +
    `<circle cx="60" cy="66" r="12" fill="url(#wf)"/><path d="M53 70h14l-2 6h-10z" fill="url(#wp)"/><path d="M60 54C64 60 65 64 63 67C61 70 59 70 57 67C55 64 56 60 60 54Z" fill="#ffb53a"/><path d="M60 59C62 63 62 65 61 67C60 68 59.6 68 59 67C58 65 58.4 63 60 59Z" fill="#fff1b8"/>` +
    `<path d="M16 26Q60 -2 104 26Z" fill="url(#wr)"/><path d="${ribs}" stroke="#e2bd66" stroke-width="1" fill="none"/>` +
    `<path d="M60 0.5l2.6 4.5h-5.2z" fill="#e2bd66"/><circle cx="60" cy="6" r="2.4" fill="#e2bd66"/>` +
    `<rect x="14" y="25" width="92" height="6" fill="#a3242a"/><path d="M14 25H106M14 31H106" stroke="#e2bd66" stroke-width="1.2"/><path d="${scal}" fill="none" stroke="#e2bd66" stroke-width="1.1"/>` +
    `<path d="M22 32Q60 52 98 32L98 36Q60 58 22 36Z" fill="#c0392b"/><path d="M22 33Q60 50 98 33" fill="none" stroke="#e86a50" stroke-width="1" opacity=".6"/>` + gar +
    `<path d="M20 31Q14 46 22 58Q16 70 22 80H26Q24 66 28 58Q22 46 28 31Z" fill="url(#wc)"/><path d="M100 31Q106 46 98 58Q104 70 98 80H94Q96 66 92 58Q98 46 92 31Z" fill="url(#wc)"/>` +
    `<rect x="21" y="30" width="6" height="52" fill="url(#wp)"/><rect x="93" y="30" width="6" height="52" fill="url(#wp)"/>` +
    `<path d="M19.5 56h9v3h-9zM91.5 56h9v3h-9zM19 79h10v3h-10zM91 79h10v3h-10z" fill="#e8c878"/>`;
  return svgEl("0 0 120 100", defs, body, "art-event");
}
const EVENT_ART = { haldi, mehendi, sangeet, wedding: mandap };
function eventArt(kind) { return (EVENT_ART[kind] || mandap)(); }

// the Mughal floral border of a day card, drawn to the card's size
function cardBorder(w, h) {
  const R = rng(Math.round(w * 7 + h)), o = 4, b = 13, m = (o + b) / 2;
  let vine = "", fl = "", lv = "";
  const run = (x0, y0, x1, y1) => {
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
    const n = Math.max(2, Math.round(L / 15));
    let d = `M${pt(x0, y0)}`;
    for (let i = 1; i <= n * 4; i++) { const t = (i / (n * 4)) * L, wv = Math.sin((i / 4) * Math.PI) * 2.4; d += `L${pt(x0 + ux * t + nx * wv, y0 + uy * t + ny * wv)}`; }
    vine += d;
    for (let i = 1; i < n; i++) {
      const t = (i / n) * L, sd = i % 2 ? 1 : -1, px = x0 + ux * t, py = y0 + uy * t;
      fl += flower5(px + nx * sd * 2.6, py + ny * sd * 2.6, 2.3, 5, R() * TAU, 0.6);
      lv += leaf(px - ux * 4, py - uy * 4, Math.atan2(uy, ux) + Math.PI - sd * 0.6, 4.2, 0.36);
    }
  };
  const c = 22;
  run(c, m, w - c, m); run(c, h - m, w - c, h - m); run(m, c, m, h - c); run(w - m, c, w - m, h - c);
  let corners = "";
  for (const [x, y] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]) {
    corners += `<path d="${flower5(x, y, 6.5, 6, 0.3, 0.55)}" fill="#c33a2a" stroke="#8e2216" stroke-width=".4"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="#e4bb57"/>`;
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) lv += leaf(x + Math.cos(a + 0.78) * 6, y + Math.sin(a + 0.78) * 6, a + 0.78, 5, 0.38);
  }
  const frameD = `M0 0H${f(w)}V${f(h)}H0Z M${o} ${o}V${f(h - o)}H${f(w - o)}V${o}Z`;
  return `<svg viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" aria-hidden="true">` +
    `<path d="M${o} ${o}H${f(w - o)}V${f(h - o)}H${o}Z M${b} ${b}V${f(h - b)}H${f(w - b)}V${b}Z" fill="#efe3c9" fill-rule="evenodd"/>` +
    `<rect x="${o}" y="${o}" width="${f(w - 2 * o)}" height="${f(h - 2 * o)}" fill="none" stroke="#8e2f24" stroke-width="1.1"/>` +
    `<rect x="${b}" y="${b}" width="${f(w - 2 * b)}" height="${f(h - 2 * b)}" fill="none" stroke="#b8913f" stroke-width=".9"/>` +
    `<rect x="${b + 2.4}" y="${b + 2.4}" width="${f(w - 2 * b - 4.8)}" height="${f(h - 2 * b - 4.8)}" fill="none" stroke="#8e2f24" stroke-width=".5" opacity=".7"/>` +
    `<path d="${vine}" fill="none" stroke="#6f7c45" stroke-width=".8"/><path d="${lv}" fill="#6f8045"/><path d="${fl}" fill="#c33a2a"/>` + corners + `</svg>`;
}

// a tone-on-tone damask tile for the celebrations background
function damask() {
  const w = 150, h = 190;
  let lv = "";
  const ogee = `M75 0C28 30 28 65 75 95C122 125 122 160 75 190M75 0C122 30 122 65 75 95C28 125 28 160 75 190`;
  for (const [x, y, a] of [[52, 30, -2.2], [98, 30, -0.9], [44, 60, 2.6], [106, 60, 0.5], [52, 125, -2.2], [98, 125, -0.9], [44, 155, 2.6], [106, 155, 0.5]]) lv += leaf(x, y, a, 16, 0.4);
  const palm = (cx, cy) => {
    let d = "";
    for (const [a, L] of [[-Math.PI / 2, 26], [-Math.PI / 2 - 0.5, 21], [-Math.PI / 2 + 0.5, 21], [-Math.PI / 2 - 1, 16], [-Math.PI / 2 + 1, 16]]) d += leaf(cx, cy + 10, a, L, 0.34);
    return d + flower5(cx, cy + 14, 6, 6, 0, 0.55) + leaf(cx, cy + 18, Math.PI / 2, 14, 0.3);
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<g fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="1.6"><path d="${ogee}"/></g>` +
    `<g fill="#fff" fill-opacity=".06"><path d="${lv + palm(75, 30) + palm(0, 125) + palm(150, 125)}"/></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// a drawn palace courtyard for the venue (until a photo is added)
function venueArt() {
  const defs = lin("vw", [["0", "#ecbfa6"], ["1", "#d59c82"]]) + lin("vi", [["0", "#8f5443"], ["1", "#4f2a22"]]) + rad("vl", [["0", "#fff1c9"], [".45", "#f5cf8e"], ["1", "#c98a5c", 0]], 0.5, 0.6, 0.55) +
    lin("vf", [["0", "#d9a58c"], ["1", "#b57e68"]]) + lin("vd", [["0", "#fbf3e6"], [".6", "#efe1c9"], ["1", "#d8c19c"]], 1, 0) + lin("vb", BRASS) + rad("vg", [["0", "#ffd27a", 0.8], ["1", "#ffb050", 0]]) +
    lin("vp", [["0", "#7b9255"], ["1", "#3e5229"]]);
  const big = archD(128, 92, 144, 168, 140, 3, 0.58), inner = archD(170, 150, 60, 110, 182, 2, 0.6);
  let jali = "", win = "";
  for (let i = 0; i < 5; i++) { const x = 122 + i * 32; win += archD(x, 28, 24, 34, 40, 2, 0.6); }
  for (let x = 0; x < 400; x += 7) jali += `M${x} 0v300`;
  let gar = "";
  for (const gx of [104, 296, 30, 370]) for (let yy = 70; yy < 262; yy += 5.2) gar += marigold(gx, yy, 2.6, (yy / 5.2) % 3 < 1 ? "#f7f2e6" : "#f08a1c", (yy / 5.2) % 3 < 1 ? "#ffffff" : "#f9b43c");
  const plant = (x, y, s2) => {
    let d = "";
    for (let i = 0; i < 9; i++) d += leaf(x, y, -Math.PI / 2 + (i - 4) * 0.32, (22 + (i % 3) * 6) * s2, 0.32);
    return `<path d="${d}" fill="url(#vp)"/><path d="M${x - 12 * s2} ${y}h${24 * s2}l-4 ${20 * s2}h${-16 * s2}z" fill="url(#vb)"/>` +
      [[-8, -26], [6, -32], [12, -20], [-14, -16]].map(([dx, dy]) => `<circle cx="${f(x + dx * s2)}" cy="${f(y + dy * s2)}" r="${f(3 * s2)}" fill="#c3301e"/>`).join("");
  };
  // tied-back curtains: wide at the top, gathered by a gold sash, flaring to the floor (dir -1 mirrors for the right side)
  const curtain = dir => {
    const X = x => f(dir > 0 ? x : 400 - x);
    const P = (x, y) => `${X(x)} ${f(y)}`;
    let folds = "", lights = "";
    for (const t of [0.2, 0.42, 0.64, 0.84]) {
      const x0 = 128 + t * 58;
      folds += `M${P(x0, 96)}Q${P(x0 - (x0 - 146) * 0.35, 160)} ${P(146 + t * 4, 194)}`;
      lights += `M${P(x0 + 4, 96)}Q${P(x0 + 4 - (x0 - 146) * 0.4, 158)} ${P(147 + t * 4, 193)}`;
    }
    for (const [a, b] of [[147, 134], [149, 145], [151, 156], [152, 164]]) folds += `M${P(a, 200)}Q${P((a + b) / 2 - 1, 232)} ${P(b, 262)}`;
    const sash = `M${P(141, 190)}Q${P(150, 186)} ${P(158, 191)}L${P(157, 199)}Q${P(149, 195)} ${P(141, 200)}Z`;
    return `<path d="M${P(124, 92)}L${P(188, 92)}C${P(180, 136)} ${P(160, 176)} ${P(152, 195)}C${P(158, 216)} ${P(164, 240)} ${P(170, 264)}L${P(124, 264)}Z" fill="url(#vd)"/>` +
      `<path d="${folds}" fill="none" stroke="#b99a6c" stroke-width="1.1" opacity=".55"/><path d="${lights}" fill="none" stroke="#fffaf0" stroke-width="1.4" opacity=".7"/>` +
      `<path d="M${P(188, 92)}C${P(180, 136)} ${P(160, 176)} ${P(152, 195)}C${P(158, 216)} ${P(164, 240)} ${P(170, 264)}" fill="none" stroke="#c7aa7c" stroke-width="1"/>` +
      `<path d="${sash}" fill="url(#vb)" stroke="#8a6526" stroke-width=".5"/><path d="M${P(156, 197)}L${P(158, 212)}" stroke="#a37a2c" stroke-width="1"/>` +
      `<path d="M${P(158, 210)}c1.8 0 3 2.5 3 6.5h-6c0-4 1.2-6.5 3-6.5z" fill="url(#vb)"/>`;
  };
  const body = `<defs><clipPath id="vclip"><path d="${big}"/></clipPath></defs><rect width="400" height="300" fill="url(#vw)"/>` +
    `<path d="M0 252H400V300H0Z" fill="url(#vf)"/><path d="M0 266H400M0 282H400M60 252L20 300M140 252L120 300M260 252L280 300M340 252L380 300M200 252V300" stroke="#a9705c" stroke-width=".8" opacity=".5"/>` +
    `<path d="M110 14H290V70H110Z" fill="#e2ac93"/><path d="${win}" fill="#7a4434"/><path d="M110 70H290L282 80H118Z" fill="#c98f76"/>` +
    `<path d="M110 14H290M110 22H290" stroke="#f3cdb6" stroke-width="1.5"/>` +
    `<path d="${archD(22, 120, 64, 132, 148, 2, 0.6)}" fill="url(#vi)"/><path d="${archD(314, 120, 64, 132, 148, 2, 0.6)}" fill="url(#vi)"/>` +
    `<path d="${big}" fill="url(#vi)"/><path d="${inner}" fill="#fbe7bf"/><path d="${inner}" fill="url(#vl)"/>` +
    `<path d="M178 260C186 220 214 220 222 260Z" fill="#7d9356" opacity=".8"/>` +
    `<path d="${big}" fill="none" stroke="#f3cfb8" stroke-width="5"/><path d="${big}" fill="none" stroke="#b97c66" stroke-width="1.2"/>` +
    `<g clip-path="url(#vclip)">${curtain(1)}${curtain(-1)}</g><path d="${big}" fill="none" stroke="#f3cfb8" stroke-width="5"/><path d="${big}" fill="none" stroke="#b97c66" stroke-width="1.2"/>` +
    `<path d="M200 92V118" stroke="#6b4a1c" stroke-width="1"/><circle cx="200" cy="130" r="20" fill="url(#vg)"/><path d="M193 118h14l3 8-3 14h-14l-3-14z" fill="url(#vb)"/><path d="M195 124h10v12h-10z" fill="#ffe4a0"/>` +
    `<rect x="96" y="60" width="16" height="200" fill="#efc6ad"/><rect x="288" y="60" width="16" height="200" fill="#efc6ad"/><path d="M96 60h16M288 60h16" stroke="#c88d74" stroke-width="3"/>` +
    `<path d="${gar}"/>` + plant(70, 252, 1.1) + plant(334, 252, 1.1) +
    [150, 175, 225, 250].map(x => `<ellipse cx="${x}" cy="258" rx="5" ry="2" fill="url(#vb)"/><path d="M${x} 249c2 3 2.5 5 0 7c-2.5-2-2-4 0-7z" fill="#ffc34d"/>`).join("") +
    `<rect width="400" height="300" fill="url(#vw)" opacity=".05"/>`;
  return `<svg class="art-venue" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
}

window.Art = { raster, scaleFor, door, knockerSVG, heroArt, bandArt, jasmine, diya, eventArt, cardBorder, damask, venueArt, _h: { f, clamp, pt, rng, TAU, archD, ogeeD, circ, petal, leaf, flower5, rosetteD, poly, curl, doc, linG, radG, reliefF, grainF, shadowF, GOLD, stops } };
})();
