/* Karan & Pooja · v3 — the opening: layered paper-cut arches in ivory, blush and gold,
   receding towards the K&P monogram in a pool of light. Each sheet is drawn as SVG and
   rasterised once; CSS transforms move the sheets in depth, and a canvas adds light,
   petals and glints. A tap flies the camera through the arches into the light. */
(() => {
"use strict";
const root = document.getElementById("opening");
if (!root) return;
const params = new URLSearchParams(location.search);
if (params.has("open")) return; // app.js skips the opening
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const opened = () => { if (window.inviteOpened) window.inviteOpened(); };
const q = sel => root.querySelector(sel);
const f = n => Math.round(n * 100) / 100;
const TAU = Math.PI * 2;
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- geometry: design units on a 400 × 800 portrait, extended to fill the screen ---------------- */
const DW = 400, DH = 800, VX = 200, VY = 432; // the arches converge on the monogram at (VX, VY)
const bez = (c, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]); };
function lut(c, N = 160) {
  const L = [0];
  let prev = bez(c, 0);
  for (let i = 1; i <= N; i++) { const p = bez(c, i / N); L.push(L[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1])); prev = p; }
  return L;
}
function even(c, n) { // n + 1 points evenly spaced along a cubic
  const N = 160, L = lut(c, N), out = [];
  for (let k = 0; k <= n; k++) {
    const target = (L[N] * k) / n;
    let i = 1;
    while (i < N && L[i] < target) i++;
    out.push(bez(c, (i - 1 + (target - L[i - 1]) / ((L[i] - L[i - 1]) || 1)) / N));
  }
  return out;
}
const mir = ([x, y]) => [DW - x, y];
const P = p => `${f(p[0])} ${f(p[1])}`;
// left half of a pointed Mughal arch: from the springline (xl, sp) up to the apex (VX, ap)
function archC(xl, sp, ap) { const h = sp - ap, hw = VX - xl; return [[xl, sp], [xl, sp - h * 0.62], [VX - hw * 0.62, ap + h * 0.07], [VX, ap]]; }
const smooth = c => `${P(c[0])}C${P(c[1])} ${P(c[2])} ${P(c[3])}C${P(mir(c[2]))} ${P(mir(c[1]))} ${P(mir(c[0]))}`;

/* ---------------- drawing helpers (paths) ---------------- */
const circ = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
const G = d => `<path d="${d}"/>`;
const S = (d, w) => `<path d="${d}" fill="none" stroke="url(#au)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function petal(cx, cy, a, r0, r1, w) {
  const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux, L = r1 - r0;
  const p = (r, s) => `${f(cx + ux * r + vx * s)} ${f(cy + uy * r + vy * s)}`;
  return `M${p(r0, 0)}C${p(r0 + L * 0.22, w)} ${p(r0 + L * 0.7, w * 0.95)} ${p(r1, 0)}C${p(r0 + L * 0.7, -w * 0.95)} ${p(r0 + L * 0.22, -w)} ${p(r0, 0)}Z`;
}
const petalV = (cx, yb, yt, hw) => { const h = yt - yb; return `M${f(cx - hw)} ${f(yb)}C${f(cx - hw)} ${f(yb + h * 0.55)} ${f(cx - hw * 0.25)} ${f(yb + h * 0.85)} ${f(cx)} ${f(yt)}C${f(cx + hw * 0.25)} ${f(yb + h * 0.85)} ${f(cx + hw)} ${f(yb + h * 0.55)} ${f(cx + hw)} ${f(yb)}Z`; };
function onCurve(c, step) { // points along a cubic with the local direction
  const n = Math.max(2, Math.round(lut(c)[160] / step)), pts = even(c, n);
  return pts.map((p, i) => { const a = pts[Math.min(n, i + 1)], b = pts[Math.max(0, i - 1)]; return [p[0], p[1], Math.atan2(a[1] - b[1], a[0] - b[0])]; });
}
function beadsOn(c, step, r) { // both halves of the arch
  const pts = onCurve(c, step);
  return pts.map(([x, y]) => circ(x, y, r)).join("") + pts.slice(0, -1).map(([x, y]) => circ(DW - x, y, r)).join("");
}
function leavesOn(c, step, size) {
  return onCurve(c, step).slice(1, -1).map(([x, y, a]) =>
    petal(x, y, a, -size * 0.45, size * 0.85, size * 0.3) + petal(DW - x, y, Math.PI - a, -size * 0.45, size * 0.85, size * 0.3)).join("");
}
function rosette(cx, cy, r) {
  let d = circ(cx, cy, r * 0.17), b = "";
  for (let i = 0; i < 8; i++) d += petal(cx, cy, (i / 8) * TAU - Math.PI / 2, r * 0.22, r * 0.6, r * 0.17);
  for (let i = 0; i < 16; i++) d += petal(cx, cy, ((i + 0.5) / 16) * TAU - Math.PI / 2, r * 0.7, r * 0.93, r * 0.075);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; b += circ(cx + Math.cos(a) * r * 1.04, cy + Math.sin(a) * r * 1.04, r * 0.042); }
  return G(d + b) + S(circ(cx, cy, r * 0.66), r * 0.035);
}
function quatrefoil(x, y, r) { let d = ""; for (let i = 0; i < 4; i++) d += petal(x, y, (i * Math.PI) / 2 + Math.PI / 4, r * 0.16, r, r * 0.4); return d; }
function smallArch(x, yb, w, h) { // a little pointed arch, bottom centre at (x, yb)
  const hw = w / 2, sp = yb - h * 0.55;
  return `M${f(x - hw)} ${f(yb)}V${f(sp)}C${f(x - hw)} ${f(sp - h * 0.25)} ${f(x - hw * 0.4)} ${f(yb - h * 0.86)} ${f(x)} ${f(yb - h)}C${f(x + hw * 0.4)} ${f(yb - h * 0.86)} ${f(x + hw)} ${f(sp - h * 0.25)} ${f(x + hw)} ${f(sp)}V${f(yb)}Z`;
}
function niche(cx, yb, hw, hh, n, frame = 0) { // a cusped Mughal niche (or, with frame > 0, the smooth outline around one)
  const ap = yb - hh - frame, sp = yb - hh + hw * 1.35, w = hw + frame, h = sp - ap;
  const c = [[cx - w, sp], [cx - w, sp - h * 0.62], [cx - w * 0.38, ap + h * 0.07], [cx, ap]];
  if (frame) return `M${f(cx - w)} ${f(yb + frame)}L${P(c[0])}C${P(c[1])} ${P(c[2])} ${P(c[3])}C${f(2 * cx - c[2][0])} ${f(c[2][1])} ${f(2 * cx - c[1][0])} ${f(c[1][1])} ${f(cx + w)} ${f(sp)}L${f(cx + w)} ${f(yb + frame)}Z`;
  const L = even(c, n), R = L.map(([x, y]) => [2 * cx - x, y]).reverse();
  const arcs = pts => pts.slice(1).map((p, i) => { const r = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) * 0.53; return `A${f(r)} ${f(r)} 0 0 1 ${P(p)}`; }).join("");
  return `M${f(cx - w)} ${f(yb)}L${P(L[0])}${arcs(L)}${arcs(R)}L${f(cx + w)} ${f(yb)}Z`;
}

/* ---------------- SVG documents ---------------- */
const GOLD = ["#f2d99c", "#d0a352", "#9b6b26", "#e8c477", "#b27f35", "#74491a"];
function defs(span = 110, extra = "") {
  const st = GOLD.map((c, i) => `<stop offset="${[0, 0.22, 0.43, 0.6, 0.8, 1][i]}" stop-color="${c}"/>`).join("");
  return `<defs>
<linearGradient id="au" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${f(span)}" y2="${f(span * 1.9)}" spreadMethod="reflect">${st}</linearGradient>
<filter id="emb" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation=".9" result="b"/>
<feDiffuseLighting in="b" surfaceScale="2.2" diffuseConstant="1" result="d"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting>
<feSpecularLighting in="b" surfaceScale="2.2" specularConstant="1" specularExponent="20" lighting-color="#fff6de" result="s"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting>
<feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
<feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.26" result="m"/>
<feComposite in="s2" in2="m" operator="arithmetic" k2=".75" k3="1" result="l"/>
<feOffset in="SourceAlpha" dx=".6" dy="1.2"/><feGaussianBlur stdDeviation="1" result="ob"/>
<feFlood flood-color="#6a3d16" flood-opacity=".32"/><feComposite in2="ob" operator="in" result="sh"/>
<feMerge><feMergeNode in="sh"/><feMergeNode in="l"/></feMerge>
</filter>
${extra}</defs>`;
}
const svgDoc = (vb, w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${Math.max(1, Math.round(w))}" height="${Math.max(1, Math.round(h))}">${body}</svg>`;

/* The sheets, front to back. z: depth from the camera; xl/sp/ap: the arch window
   (jamb x, springline y, apex y); sill: the bottom of the window (none: open to the floor). */
const LAYERS = [
  { z: 1, xl: 34, sp: 296, ap: 58, sill: null, lobes: 5, paper: ["#fffbf5", "#fcf6ec", "#f7ecdf"], spill: 560 },
  { z: 1.24, xl: 66, sp: 334, ap: 124, sill: 716, lace: 13, paper: ["#fbf1e5", "#f7e9da", "#f0ddca"], spill: 440 },
  { z: 1.55, xl: 95, sp: 366, ap: 182, sill: 648, lobes: 3, paper: ["#f8e8db", "#f4decf", "#ecd1bf"], spill: 350 },
  { z: 1.92, xl: 118, sp: 394, ap: 234, sill: 594, lace: 11, paper: ["#f5ddcf", "#f0d2c3", "#e8c5b3"], spill: 280 }
];
const Z_MEDAL = 2.45, Z_BACK = 4;

function windowOf(Ly, bottom) {
  const c = archC(Ly.xl, Ly.sp, Ly.ap);
  const n = Ly.lobes || Math.max(6, Math.round(lut(c)[160] / Ly.lace));
  const k = Ly.lobes ? 0.53 : 0.52;
  const L = even(c, n), R = L.map(mir).reverse();
  const arcs = pts => pts.slice(1).map((p, i) => { const r = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) * k; return `A${f(r)} ${f(r)} 0 0 1 ${P(p)}`; }).join("");
  const y = Ly.sill == null ? bottom : Ly.sill;
  return { d: `M${f(Ly.xl)} ${f(y)}L${P(L[0])}${arcs(L)}${arcs(R)}L${f(DW - Ly.xl)} ${f(y)}Z`, L };
}
function lobeMarks(L, off) { // a point just outside each lobe, on both halves
  const out = [];
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1], b = L[i], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
    const p = [(a[0] + b[0]) / 2 + (dy / m) * off, (a[1] + b[1]) / 2 - (dx / m) * off];
    out.push(p, mir(p));
  }
  return out;
}
const frameLine = (xl, sp, ap, bottom, w) => S(`M${f(xl)} ${f(bottom)}L${smooth(archC(xl, sp, ap))}L${f(DW - xl)} ${f(bottom)}`, w);
function lotus(x, y, s) { // a small upright lotus
  let d = petalV(x, y, y - 15 * s, 4.2 * s);
  [-1, 1].forEach(m => { d += petal(x, y, -Math.PI / 2 + m * 0.62, 1 * s, 13 * s, 3.6 * s) + petal(x, y, -Math.PI / 2 + m * 1.2, 1 * s, 10 * s, 3 * s); });
  return d + `M${f(x - 9 * s)} ${f(y + 1 * s)}H${f(x + 9 * s)}V${f(y + 3.2 * s)}H${f(x - 9 * s)}Z`;
}

function layerArt(i, vb) {
  const Ly = LAYERS[i], { xl, sp, ap } = Ly, bot = vb[3];
  const win = windowOf(Ly, bot + 40), sill = Ly.sill == null ? bot + 40 : Ly.sill;
  let gold = "", holes = "", dots = "";
  if (i === 0) {
    gold += frameLine(xl - 10, sp, ap - 16, sill, 2.6) + frameLine(xl - 24, sp, ap - 33, sill, 1);
    dots += beadsOn(archC(xl - 17, sp, ap - 24.5), 7.6, 1.6);
    // spandrels: a rosette ringed with cut petals, and a few gold seeds
    [0, 1].forEach(side => {
      const X = x => (side ? DW - x : x);
      gold += rosette(X(44), 70, 20);
      for (let k = 0; k < 12; k++) holes += petal(X(44), 70, (k / 12) * TAU, 26, 33, 2.3);
      gold += G(circ(X(96), 36, 2) + circ(X(122), 22, 1.6) + circ(X(16), 128, 1.8) + circ(X(12), 170, 1.5));
    });
    gold += G(lotus(VX, ap - 18, 1.05) + circ(VX, ap - 37, 2.2));
    // wide screens: rows of arched niches either side, like a palace front
    for (let x = -86; x - 48 > vb[0]; x -= 118) {
      [[318, 176], [700, 262]].forEach(([yb, hh]) => [x, DW - x].forEach(cx => {
        holes += niche(cx, yb, 33, hh, 3);
        gold += S(niche(cx, yb, 33, hh, 3, 8), 1.5) + G(lotus(cx, yb - hh - 19, 0.6));
      }));
      gold += G(circ(x, 362, 2.2) + circ(DW - x, 362, 2.2));
    }
  }
  if (i === 1) {
    gold += frameLine(xl - 11, sp, ap - 14, sill, 1.6) + S(`M${xl} ${sill + 5}H${DW - xl}`, 1.6);
    dots += lobeMarks(win.L, 6).map(([x, y]) => circ(x, y, 1.35)).join("");
    for (let y = sp + 22; y < sill - 14; y += 24) holes += quatrefoil(50, y, 7) + quatrefoil(DW - 50, y, 7);
    for (let x = xl + 16; x <= DW - xl - 15; x += 22) holes += smallArch(x, sill + 40, 11, 22);
    gold += G(lotus(VX, ap - 17, 0.8));
  }
  if (i === 2) {
    gold += frameLine(xl - 9, sp, ap - 13, sill, 1.5) + S(`M${xl} ${sill + 5}H${DW - xl}`, 1.5);
    gold += G(leavesOn(archC(xl - 17, sp, ap - 22), 11, 4.4));
    for (let y = sp + 14, k = 0; y < sill - 10; y += 15, k++) {
      const a = k % 2 ? Math.PI * 0.25 : Math.PI * 0.75;
      holes += petal(80.5, y, -a, 0, 9.5, 3) + petal(DW - 80.5, y, -(Math.PI - a), 0, 9.5, 3);
    }
    for (let x = xl + 14; x <= DW - xl - 13; x += 17) holes += `M${f(x)} ${sill + 17}l5 7l-5 7l-5 -7Z`;
  }
  if (i === 3) {
    gold += frameLine(xl - 10, sp, ap - 13, sill, 1.4) + S(`M${xl} ${sill + 5}H${DW - xl}`, 1.4);
    dots += lobeMarks(win.L, 5.4).map(([x, y]) => circ(x, y, 1.2)).join("");
    gold += G(lotus(VX, ap - 15, 0.62));
    for (let x = xl + 12; x <= DW - xl - 11; x += 14) holes += circ(x, sill + 20, 3.4);
  }
  return { win: win.d, holes, gold: gold + G(dots) };
}

function sheetSVG(i, vb, k) {
  const Ly = LAYERS[i], [x0, y0, x1, y1] = vb, w = x1 - x0, h = y1 - y0;
  const art = layerArt(i, vb), rect = `x="${f(x0)}" y="${f(y0)}" width="${f(w)}" height="${f(h)}"`;
  const extra = `<linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${Ly.paper[0]}"/><stop offset=".55" stop-color="${Ly.paper[1]}"/><stop offset="1" stop-color="${Ly.paper[2]}"/></linearGradient>
<radialGradient id="sp" gradientUnits="userSpaceOnUse" cx="${VX}" cy="${VY}" r="${Ly.spill}"><stop offset="0" stop-color="#fff8e8" stop-opacity="1"/><stop offset=".5" stop-color="#fff4e0" stop-opacity=".5"/><stop offset="1" stop-color="#fff4e0" stop-opacity="0"/></radialGradient>
<radialGradient id="vg" gradientUnits="userSpaceOnUse" cx="${VX}" cy="${VY}" r="${f(Math.max(w, h) * 0.62)}"><stop offset=".5" stop-color="#8a5636" stop-opacity="0"/><stop offset="1" stop-color="#8a5636" stop-opacity=".2"/></radialGradient>
<mask id="cut" maskUnits="userSpaceOnUse" ${rect}><rect ${rect} fill="#fff"/><path d="${art.win}${art.holes}" fill="#000"/></mask>
<filter id="pp" filterUnits="userSpaceOnUse" ${rect} color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/>
<feDiffuseLighting in="b" surfaceScale="1.7" diffuseConstant="1" result="d"><feDistantLight azimuth="250" elevation="58"/></feDiffuseLighting>
<feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.18" result="lit"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="${f(5.5 + i)}" result="sb"/><feOffset in="sb" dy="${f(4.5 + i * 0.8)}" result="so"/>
<feFlood flood-color="#7a4628" flood-opacity=".3"/><feComposite in2="so" operator="in" result="sh"/>
<feMerge><feMergeNode in="sh"/><feMergeNode in="lit"/></feMerge>
</filter>`;
  const body = defs(110, extra) +
    `<g filter="url(#pp)"><rect ${rect} fill="url(#pg)" mask="url(#cut)"/></g>` +
    `<rect ${rect} fill="url(#sp)" mask="url(#cut)"/>` + (i === 0 ? `<rect ${rect} fill="url(#vg)" mask="url(#cut)"/>` : "") +
    `<g filter="url(#emb)" fill="url(#au)">${art.gold}</g>`;
  return svgDoc(`${f(x0)} ${f(y0)} ${f(w)} ${f(h)}`, w * k, h * k, body);
}
function medalSVG(k) {
  const x = VX, y = VY, R = 50;
  let b = "", big = "", small = "";
  for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU; b += circ(x + Math.cos(a) * (R + 3.5), y + Math.sin(a) * (R + 3.5), 1.3); }
  for (let i = 0; i < 12; i++) {
    big += petal(x, y, (i / 12) * TAU - Math.PI / 2, R + 6, R + 27, 7.6);
    small += petal(x, y, ((i + 0.5) / 12) * TAU - Math.PI / 2, R + 6, R + 17, 3.3);
  }
  const extra = `<radialGradient id="md" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fffdf7"/><stop offset=".7" stop-color="#fbf2e3"/><stop offset="1" stop-color="#f1e0c8"/></radialGradient>`;
  const body = defs(60, extra) + `<circle cx="${x}" cy="${y}" r="${R}" fill="url(#md)"/>` +
    `<g filter="url(#emb)"><path d="${big}" fill="#f6e2d2" stroke="url(#au)" stroke-width="1.5"/><g fill="url(#au)">${G(small)}<path fill-rule="evenodd" d="${circ(x, y, R + 1.6)}${circ(x, y, R - 1.8)}"/>${G(b)}${S(circ(x, y, R - 7), 0.9)}</g></g>`;
  return svgDoc(`${x - 80} ${y - 80} 160 160`, 160 * k, 160 * k, body);
}
function jhumkaSVG(len, k) {
  const W = 28, cx = 14, H = len + 66, ry = len + 6, top = ry + 7, rim = top + 24;
  let chain = ""; for (let y = 2; y < len; y += 5.2) chain += circ(cx, y, 1.05);
  let ros = circ(cx, ry, 1.8); for (let i = 0; i < 8; i++) ros += petal(cx, ry, (i / 8) * TAU, 1.6, 5.4, 1.7);
  const dome = `M${cx - 12} ${rim}C${cx - 12} ${top + 6} ${cx - 5} ${top} ${cx} ${top}C${cx + 5} ${top} ${cx + 12} ${top + 6} ${cx + 12} ${rim}Z`;
  const bar = `M${cx - 13.5} ${rim}H${cx + 13.5}V${rim + 2.6}H${cx - 13.5}Z`;
  let pearls = ""; [2, 3, 4, 3, 2].forEach((n, j) => { for (let m = 0; m < n; m++) pearls += circ(cx - 10 + j * 5, rim + 6.6 + m * 4.6, 1.9); });
  const drop = petalV(cx, rim + 27, rim + 37, 2.7);
  const body = defs(26) + `<g filter="url(#emb)"><g fill="url(#au)">${G(chain + ros + dome + bar + drop)}${S(`M${cx - 8} ${rim - 6}Q${cx} ${rim - 12} ${cx + 8} ${rim - 6}`, 0.7)}</g><g fill="#f8efe0">${G(pearls)}</g></g>`;
  return svgDoc(`0 0 ${W} ${H}`, W * k, H * k, body);
}

/* ---------------- rasterise ---------------- */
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
      } catch (_) { resolve(img); } // keep the image itself if the canvas refuses
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("svg failed")); };
    img.src = url;
  });
}

/* ---------------- the scene ---------------- */
const world = q(".op-world"), fx = q(".op-fx"), ctx = fx.getContext("2d");
const hint = q(".op-hint"), tapBtn = q(".op-tap");
if (matchMedia("(hover: hover) and (pointer: fine)").matches) hint.textContent = "Click to open";
const div = cls => { const d = document.createElement("div"); d.className = cls; return d; };
let vw = 1, vh = 1, sc = 1, L0 = 0, T0 = 0, FX = 0, FY = 0, dpr = 1, VB = [0, 0, DW, DH], builtKey = "";
let layers = [], medal = null, ready = false; // layers: [{ el, z }], back to front
const px = (x, y) => [L0 + x * sc, T0 + y * sc];
function layout() {
  const r = root.getBoundingClientRect();
  vw = Math.max(1, r.width); vh = Math.max(1, r.height);
  sc = Math.min(vw / DW, vh / DH);
  L0 = (vw - DW * sc) / 2; T0 = (vh - DH * sc) / 2;
  const M = 50;
  VB = [-L0 / sc - M, -T0 / sc - M, DW + L0 / sc + M, DH + T0 / sc + M].map(v => Math.round(v));
  [FX, FY] = px(VX, VY);
  root.style.setProperty("--s", sc);
  root.style.setProperty("--fx", FX + "px");
  root.style.setProperty("--fy", FY + "px");
  dpr = Math.min(devicePixelRatio || 1, 2);
  fx.width = Math.round(vw * dpr); fx.height = Math.round(vh * dpr);
  for (const L of layers) L.el.style.transformOrigin = `${FX}px ${FY}px`;
}
function kFor(w, h) { // pixels per design unit, capped so a sheet stays a sensible size
  let k = sc * Math.min(devicePixelRatio || 1, 2);
  const cap = 3.4e6;
  if (w * h * k * k > cap) k = Math.sqrt(cap / (w * h));
  return k;
}
function placeBox(el, x, y, w, h) {
  const [l, t] = px(x, y);
  Object.assign(el.style, { left: l + "px", top: t + "px", width: w * sc + "px", height: h * sc + "px" });
  return el;
}
const JH = [[2, 150], [3, 96]], JS = 0.86; // which cusp of the front arch each jhumka hangs from, its chain length, its scale
async function build() {
  const w = VB[2] - VB[0], h = VB[3] - VB[1], k = kFor(w, h), kSmall = sc * Math.min(devicePixelRatio || 1, 2);
  const cusps = windowOf(LAYERS[0], 0).L;
  const jobs = LAYERS.map((_, i) => raster(sheetSVG(i, VB, k)));
  jobs.push(raster(medalSVG(Math.min(kSmall * 3, 1100 / 160))), ...JH.map(([, len]) => raster(jhumkaSVG(len, kSmall))));
  const art = await Promise.all(jobs);
  builtKey = `${vw}x${vh}`;
  world.textContent = "";
  layers = [];
  const addLayer = (z, cls) => { const el = div("op-layer" + (cls ? " " + cls : "")); world.appendChild(el); layers.push({ el, z }); return el; };
  // the light at the end
  const back = addLayer(Z_BACK, "op-back");
  const sky = div("op-sky"), rays = div("op-rays");
  const ext = Math.max(vw, vh) * 0.35;
  Object.assign(sky.style, { left: -ext + "px", top: -ext + "px", width: vw + 2 * ext + "px", height: vh + 2 * ext + "px" });
  sky.style.background = `radial-gradient(circle at ${FX + ext}px ${FY + ext}px, #fffef9 0, #fff7e5 ${f(sc * 62)}px, #fde8c9 ${f(sc * 160)}px, #f7d6b0 ${f(sc * 300)}px, #efc49c ${f(sc * 520)}px)`;
  const rs = sc * 1300;
  Object.assign(rays.style, { left: FX - rs / 2 + "px", top: FY - rs / 2 + "px", width: rs + "px", height: rs + "px" });
  back.append(sky, rays);
  // the monogram
  const m = addLayer(Z_MEDAL, "op-medal-layer");
  medal = placeBox(div("op-medal"), VX - 80, VY - 80, 160, 160);
  const halo = div("op-halo");
  const mono = document.createElement("span");
  mono.className = "op-mono";
  mono.innerHTML = `${(CONFIG.groom || "K").trim()[0]}<i>&amp;</i>${(CONFIG.bride || "P").trim()[0]}`;
  medal.append(halo, art[LAYERS.length], mono);
  m.appendChild(medal);
  // the sheets, back to front
  for (let i = LAYERS.length - 1; i >= 0; i--) {
    const el = addLayer(LAYERS[i].z), c = art[i];
    c.className = "op-sheet";
    placeBox(c, VB[0], VB[1], w, h);
    el.appendChild(c);
    if (i === 0) { // jhumkas hang from the cusps of the front arch
      JH.forEach(([ci, len], j) => [0, 1].forEach(side => {
        const src = art[LAYERS.length + 1 + j], cv = document.createElement("canvas");
        cv.width = src.width || src.naturalWidth; cv.height = src.height || src.naturalHeight;
        cv.getContext("2d").drawImage(src, 0, 0);
        const [x, y] = side ? mir(cusps[ci]) : cusps[ci];
        cv.className = "op-jh";
        cv.style.animationDuration = (2.9 + j * 0.55 + side * 0.23).toFixed(2) + "s";
        cv.style.animationDelay = (-(j * 1.3 + side * 0.7)).toFixed(2) + "s";
        el.appendChild(placeBox(cv, x - 14 * JS, y - 1, 28 * JS, (len + 66) * JS));
      }));
    }
  }
  for (const L of layers) L.el.style.transformOrigin = `${FX}px ${FY}px`;
}

/* ---------------- light, petals and glints (canvas) ---------------- */
function makeSprite(size, paint) { const c = document.createElement("canvas"); c.width = c.height = size; paint(c.getContext("2d"), size); return c; }
const glow = makeSprite(64, (x, s) => {
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(255,252,240,1)"); g.addColorStop(0.25, "rgba(255,236,190,.75)"); g.addColorStop(0.6, "rgba(250,205,140,.2)"); g.addColorStop(1, "rgba(250,200,130,0)");
  x.fillStyle = g; x.fillRect(0, 0, s, s);
});
const glint = makeSprite(64, (x, s) => { // a four-point star of gold light
  const c = s / 2, g = x.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, "rgba(255,250,232,1)"); g.addColorStop(0.18, "rgba(240,200,120,.75)"); g.addColorStop(0.5, "rgba(214,160,72,.18)"); g.addColorStop(1, "rgba(214,160,72,0)");
  x.fillStyle = g; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill();
  x.fillStyle = "rgba(255,246,220,.95)";
  x.beginPath(); x.moveTo(c, 0); x.quadraticCurveTo(c, c, s, c); x.quadraticCurveTo(c, c, c, s); x.quadraticCurveTo(c, c, 0, c); x.quadraticCurveTo(c, c, c, 0); x.fill();
});
const petalSprites = [["#f6d3cb", "#e2a39b"], ["#f9e2dc", "#ebb8ae"], ["#efc0b6", "#d78f86"], ["#fbe9d6", "#ecc89e"]].map(([a, b]) => makeSprite(48, (x, s) => {
  const g = x.createLinearGradient(s * 0.2, 0, s * 0.8, s); g.addColorStop(0, a); g.addColorStop(1, b);
  x.fillStyle = g; x.beginPath();
  x.moveTo(s / 2, s * 0.06); x.bezierCurveTo(s * 0.95, s * 0.25, s * 0.86, s * 0.78, s / 2, s * 0.95);
  x.bezierCurveTo(s * 0.14, s * 0.78, s * 0.05, s * 0.25, s / 2, s * 0.06); x.fill();
  x.strokeStyle = "rgba(255,255,255,.45)"; x.lineWidth = s * 0.03; x.beginPath(); x.moveTo(s / 2, s * 0.2); x.quadraticCurveTo(s * 0.56, s * 0.55, s / 2, s * 0.86); x.stroke();
}));
function spr(img, x, y, size, a, rot = 0) {
  if (a <= 0.004 || size <= 0.3) return;
  ctx.globalAlpha = Math.min(1, a);
  if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(img, -size / 2, -size / 2, size, size); ctx.restore(); }
  else ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
}
const motes = [], petals = [], glints = [], flyers = [];
{
  const r = rng(5);
  for (let i = 0; i < 34; i++) motes.push({ x: r(), y: r(), z: 0.3 + r() * 0.7, p: r() * TAU, w: 0.4 + r() });
  for (let i = 0; i < 9; i++) petals.push({ x: r(), y: r() * 1.2 - 0.2, s: 0.6 + r() * 0.6, p: r() * TAU, v: 0.6 + r() * 0.6, k: (r() * 4) | 0, spin: (r() - 0.5) * 1.2 });
  for (let i = 0; i < 14; i++) glints.push({ a: r() * TAU, r: 66 + r() * 48, p: r() * TAU, w: 0.7 + r() * 0.9, s: 0.6 + r() * 0.7 });
}

/* ---------------- the timeline ---------------- */
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const eo = x => 1 - (1 - x) ** 3, ei = x => x * x * x;
const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const eio2 = x => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
let t0 = 0, tOpen = -1, raf = 0, last = 0, alive = true, finished = false, flashOn = false, pending = false;
let camX = 0, camY = 0, aimX = 0, aimY = 0;
function state(t, o) {
  const s = {
    fade: reduce ? 1 : eo(seg(t, 0.1, 1.2)),
    c: reduce ? 0 : 0.42 * (1 - eio2(seg(t, 0.1, 2.7))), // the camera eases back from the light to show the arches
    lamp: reduce ? 1 : seg(t, 0.6, 2.2), // glints and petals arrive
    pulse: 0, ring: -1, bloom: 0, push: 0
  };
  if (o >= 0) {
    s.c += -0.045 * Math.sin(Math.PI * seg(o, 0, 0.5)) + 1.9 * eio(seg(o, 0.28, 2.75));
    s.pulse = Math.sin(Math.PI * seg(o, 0, 0.7));
    s.ring = o < 1.2 ? seg(o, 0, 1.2) : -1;
    s.push = seg(o, 0.3, 2.9);
    s.bloom = ei(seg(o, 1.8, 2.95));
  }
  return s;
}
function apply(s) {
  world.style.opacity = s.fade;
  for (const L of layers) {
    const d = L.z - s.c;
    if (d < 0.06) { L.el.style.visibility = "hidden"; continue; }
    const k = L.z / d, a = L.z === Z_BACK || L.z === Z_MEDAL ? 1 : 1 - seg(k, 1.9, 3.1);
    if (a <= 0) { L.el.style.visibility = "hidden"; continue; }
    L.el.style.visibility = "";
    L.el.style.opacity = f(a);
    L.el.style.transform = `translate3d(${f((-camX / d) * sc)}px, ${f((-camY / d) * sc)}px, 0) scale(${f(k * 1000) / 1000})`;
  }
  if (medal) medal.style.setProperty("--glow", f(Math.min(1, s.pulse * 0.9 + s.bloom)));
}
function draw(s, t, o, dt) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, vw, vh);
  const vis = s.fade, K = sc;
  const kM = Z_MEDAL / Math.max(0.06, Z_MEDAL - s.c); // how big the monogram appears now
  const mx = FX - (camX / (Z_MEDAL - s.c)) * sc, my = FY - (camY / (Z_MEDAL - s.c)) * sc;
  // warm light breathing around the monogram
  ctx.globalCompositeOperation = "lighter";
  const br = 0.2 + 0.06 * Math.sin(t * 1.3) + 0.35 * s.pulse;
  spr(glow, mx, my, K * kM * (330 + 90 * s.pulse), br * vis);
  if (s.bloom > 0) { spr(glow, mx, my, K * kM * 420 * (1 + s.bloom), s.bloom * 0.9); spr(glow, FX, FY, Math.max(vw, vh) * (1.2 + 2 * s.bloom), s.bloom * 0.8); }
  ctx.globalCompositeOperation = "source-over";
  // the ring of light when tapped
  if (s.ring >= 0) {
    [0, 0.16].forEach((lag, j) => {
      const r = seg(s.ring, lag, 1), p = eo(r);
      if (r <= 0 || r >= 1) return;
      ctx.globalAlpha = (j ? 0.45 : 0.85) * (1 - r);
      ctx.strokeStyle = "#c9963f"; ctx.lineWidth = Math.max(1, (j ? 1.6 : 3.4) * K * (1 - r * 0.7));
      ctx.beginPath(); ctx.arc(mx, my, K * kM * (82 + 260 * p), 0, TAU); ctx.stroke();
    });
  }
  // glints twinkling around the monogram
  for (const g of glints) {
    const tw = Math.max(0, Math.sin(t * g.w + g.p)) ** 6;
    const a = tw * s.lamp * vis * (1 - s.bloom);
    if (a < 0.01) continue;
    spr(glint, mx + Math.cos(g.a) * g.r * K * kM, my + Math.sin(g.a) * g.r * K * kM, K * kM * 22 * g.s * (0.6 + 0.4 * tw), a, t * 0.3 + g.p);
  }
  // dust in the light
  for (const m of motes) {
    m.y -= ((4 + 9 * m.z) * dt) / vh;
    m.x += (Math.sin(t * 0.5 * m.w + m.p) * 4 * dt) / vw;
    if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
    const push = 1 + 2.2 * ei(s.push);
    const x = FX + (m.x * vw - FX) * push, y = FY + (m.y * vh - FY) * push;
    const tw = 0.55 + 0.45 * Math.sin(t * (1.3 + m.w) + m.p * 3);
    spr(glint, x, y, (3 + 5 * m.z) * push, (0.18 + 0.3 * m.z) * tw * s.lamp * vis);
  }
  // petals drifting down in front
  for (const p of petals) {
    p.y += (0.022 + 0.018 * p.v) * dt;
    p.p += dt * (0.8 + p.v);
    if (p.y > 1.1) { p.y = -0.1; p.x = Math.random(); }
    const push = 1 + 2.6 * ei(s.push);
    const x = FX + ((p.x + 0.03 * Math.sin(p.p)) * vw - FX) * push, y = FY + (p.y * vh - FY) * push;
    spr(petalSprites[p.k], x, y, K * 16 * p.s * push, 0.85 * s.lamp * vis, p.p * p.spin + Math.sin(p.p) * 0.6);
  }
  // as we fly in, petals and glints stream past
  if (o >= 0.35 && o < 2.9) {
    const n = Math.round(70 * dt * (0.3 + s.push));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = (12 + Math.random() * 70) * sc;
      flyers.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0, vz: 260 + Math.random() * 380, petal: Math.random() < 0.45, k: (Math.random() * 4) | 0, rot: Math.random() * TAU, s: 0.6 + Math.random() * 0.8 });
    }
  }
  const PZ = 560;
  for (let i = flyers.length - 1; i >= 0; i--) {
    const p = flyers[i];
    p.z += p.vz * dt; p.rot += dt * 2;
    if (p.z > PZ * 0.92) { flyers.splice(i, 1); continue; }
    const k = PZ / (PZ - p.z), a = Math.min(1, p.z / 60) * (1 - p.z / (PZ * 0.92));
    if (p.petal) spr(petalSprites[p.k], FX + p.x * k, FY + p.y * k, 13 * K * p.s * k, a * 0.9, p.rot);
    else spr(glint, FX + p.x * k, FY + p.y * k, 9 * K * p.s * k, a);
  }
  ctx.globalAlpha = 1;
}
function frame(now) {
  if (!alive) return;
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (last || now)) / 1000);
  last = now;
  const t = (now - t0) / 1000, o = tOpen < 0 ? -1 : (now - tOpen) / 1000;
  // a slow drift of the camera, plus the pointer or the tilt of the phone, so the layers shift in depth
  const ease = 1 - Math.pow(0.04, dt);
  const sx = reduce ? 0 : 5 * Math.sin(t * 0.33) + aimX * 15, sy = reduce ? 0 : 3.5 * Math.sin(t * 0.27 + 1) + aimY * 10;
  const damp = o >= 0 ? 1 - seg(o, 0, 0.8) : 1;
  camX += (sx * damp - camX) * ease; camY += (sy * damp - camY) * ease;
  const s = state(t, o);
  apply(s);
  draw(s, t, o, dt);
  if (t > 2.3 && o < 0) hint.classList.add("on");
  if (o >= 2.85 && !flashOn) { flashOn = true; root.classList.add("flashing"); }
  if (o >= 3.3 && !finished) { finished = true; root.classList.add("done"); opened(); setTimeout(cleanup, 1000); }
}
function cleanup() {
  alive = false;
  cancelAnimationFrame(raf);
  removeEventListener("resize", onResize);
  removeEventListener("deviceorientation", onTilt);
  root.remove();
}

/* ---------------- interaction ---------------- */
function open() {
  if (tOpen >= 0) return;
  if (!ready) { pending = true; return; }
  tOpen = performance.now();
  root.classList.add("is-opening");
  hint.classList.remove("on");
  tapBtn.blur();
  if (reduce) { finished = true; root.classList.add("done"); opened(); setTimeout(cleanup, 1000); }
}
tapBtn.addEventListener("click", open);
root.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return;
  aimX = Math.max(-1, Math.min(1, (e.clientX / vw) * 2 - 1));
  aimY = Math.max(-1, Math.min(1, (e.clientY / vh) * 2 - 1));
});
function onTilt(e) { // phones that report their tilt without asking (Android)
  if (e.gamma == null) return;
  aimX = Math.max(-1, Math.min(1, e.gamma / 25));
  aimY = Math.max(-1, Math.min(1, ((e.beta || 50) - 50) / 25));
}
if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") addEventListener("deviceorientation", onTilt);
let rzT;
function onResize() {
  clearTimeout(rzT);
  rzT = setTimeout(() => {
    if (!alive) return;
    const before = `${vw}x${vh}`;
    layout();
    if (tOpen < 0 && `${vw}x${vh}` !== before) build().catch(err => console.error(err));
  }, 200);
}
addEventListener("resize", onResize);

layout();
build().then(() => {
  ready = true;
  t0 = performance.now();
  raf = requestAnimationFrame(frame);
  if (pending) open();
  if (params.has("demo")) setTimeout(open, Number(params.get("demo")) || 3000);
}).catch(err => { // no artwork: go straight to the invitation
  console.error(err);
  root.classList.add("done");
  opened();
  setTimeout(() => root.remove(), 1000);
});
})();
