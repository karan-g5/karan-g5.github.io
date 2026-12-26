/* Karan & Pooja · v3 — the opening: carved palace doors under a gilded arch.
   All artwork is drawn here as SVG, rasterised once, then animated with
   CSS 3D transforms; flames, light and sparks are painted on a canvas. */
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

/* ---------------- geometry, in design units (400 × 800) ---------------- */
const DW = 400, DH = 800, FLOOR = 746;
const INT = [[70, 300], [70, 214], [134, 156], [200, 132]]; // inner edge of the arch (left half)
const EXT = [[22, 300], [22, 168], [112, 102], [200, 74]];  // outer edge
const DTOP = [[60, 300], [60, 202], [124, 136], [200, 110]]; // the door leaves reach just past the cusps
const MED = [200, 432];
const WICKS = [[44, 775], [356, 775]];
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
const lerpC = (a, b, k) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]);
const mir = ([x, y]) => [DW - x, y];
const P = p => `${f(p[0])} ${f(p[1])}`;
const C = c => `C${P(c[1])} ${P(c[2])} ${P(c[3])}`;
const Cm = c => `C${P(mir(c[2]))} ${P(mir(c[1]))} ${P(mir(c[0]))}`;
const arch = c => `M${P(c[0])}${C(c)}${Cm(c)}`;
const MID1 = lerpC(EXT, INT, 0.2), MID2 = lerpC(EXT, INT, 0.45), MID3 = lerpC(EXT, INT, 0.7);
function cusps(n) { // the cusped inner edge, down both jambs to the floor
  const L = even(INT, n), R = L.map(mir).reverse();
  const arcs = pts => pts.slice(1).map((p, i) => { const r = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) * 0.62; return `A${f(r)} ${f(r)} 0 0 1 ${P(p)}`; }).join("");
  return { d: `M70 ${FLOOR}L${P(L[0])}${arcs(L)}${arcs(R)}L330 ${FLOOR}`, pts: [...L.slice(1, -1), ...R.slice(1, -1)] };
}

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
function ray(cx, cy, a, r0, r1, w) {
  const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
  return `M${f(cx + ux * r0 + vx * w)} ${f(cy + uy * r0 + vy * w)}L${f(cx + ux * r1)} ${f(cy + uy * r1)}L${f(cx + ux * r0 - vx * w)} ${f(cy + uy * r0 - vy * w)}Z`;
}
function onCurve(c, step) { // points along a cubic with the local direction
  const n = Math.max(2, Math.round(lut(c)[160] / step)), pts = even(c, n);
  return pts.map((p, i) => { const a = pts[Math.min(n, i + 1)], b = pts[Math.max(0, i - 1)]; return [p[0], p[1], Math.atan2(a[1] - b[1], a[0] - b[0])]; });
}
function beadsOn(c, step, r) {
  const pts = onCurve(c, step);
  return pts.map(([x, y]) => circ(x, y, r)).join("") + pts.slice(0, -1).map(([x, y]) => circ(DW - x, y, r)).join("");
}
function leavesOn(c, step, size) {
  return onCurve(c, step).slice(0, -1).map(([x, y, a]) =>
    petal(x, y, a, -size * 0.45, size * 0.85, size * 0.3) + petal(DW - x, y, Math.PI - a, -size * 0.45, size * 0.85, size * 0.3)).join("");
}
function rosette(cx, cy, r) {
  let d = circ(cx, cy, r * 0.17), b = "";
  for (let i = 0; i < 8; i++) d += petal(cx, cy, (i / 8) * TAU - Math.PI / 2, r * 0.22, r * 0.6, r * 0.17);
  for (let i = 0; i < 16; i++) d += petal(cx, cy, ((i + 0.5) / 16) * TAU - Math.PI / 2, r * 0.7, r * 0.93, r * 0.075);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; b += circ(cx + Math.cos(a) * r * 1.04, cy + Math.sin(a) * r * 1.04, r * 0.042); }
  return G(d + b) + S(circ(cx, cy, r * 0.66), r * 0.035);
}
function curl([x, y], a0, r, side) { // a spiral that carries on from a stem and winds in
  let d = `M${f(x)} ${f(y)}`, a = a0;
  for (let i = 1; i <= 28; i++) {
    const step = r * 0.22 * (1 - i / 31);
    a += side * 0.3;
    x += Math.cos(a) * step; y += Math.sin(a) * step;
    d += `L${f(x)} ${f(y)}`;
  }
  return d;
}
function sprig([p0, c, p1], leaf, side) {
  const qp = t => [0, 1].map(i => (1 - t) * (1 - t) * p0[i] + 2 * (1 - t) * t * c[i] + t * t * p1[i]);
  const qt = t => [0, 1].map(i => 2 * (1 - t) * (c[i] - p0[i]) + 2 * t * (p1[i] - c[i]));
  let g = S(`M${P(p0)}Q${P(c)} ${P(p1)}`, 1.5), d = "";
  [0.16, 0.34, 0.52, 0.7].forEach((t, i) => {
    const p = qp(t), v = qt(t), a = Math.atan2(v[1], v[0]) + (i % 2 ? 0.85 : -0.85) * side;
    d += petal(p[0], p[1], a, 0, leaf * (1 - t * 0.38), leaf * 0.32);
  });
  const v = qt(1);
  return g + G(d) + S(curl(p1, Math.atan2(v[1], v[0]), leaf * 0.75, side), 1.3);
}

/* ---------------- SVG documents ---------------- */
const GOLD = {
  dim: ["#f3dca6", "#d6a95a", "#a2702c", "#ebc87f", "#b58238", "#7a501b"],
  lit: ["#fff7dc", "#f4d185", "#cf9c44", "#ffe8ad", "#dfa94f", "#ad7729"]
};
function defs(lit, extra = "") {
  const st = GOLD[lit ? "lit" : "dim"].map((c, i) => `<stop offset="${[0, 0.22, 0.43, 0.6, 0.8, 1][i]}" stop-color="${c}"/>`).join("");
  return `<defs>
<linearGradient id="au" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="230" spreadMethod="reflect">${st}</linearGradient>
<radialGradient id="stud" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#fff6d8"/><stop offset=".4" stop-color="#deae58"/><stop offset="1" stop-color="#6a4114"/></radialGradient>
<filter id="emb" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="1.05" result="b"/>
<feDiffuseLighting in="b" surfaceScale="2.4" diffuseConstant="1" result="d"><feDistantLight azimuth="235" elevation="50"/></feDiffuseLighting>
<feSpecularLighting in="b" surfaceScale="2.4" specularConstant="1.05" specularExponent="22" lighting-color="#fff1cf" result="s"><feDistantLight azimuth="235" elevation="50"/></feSpecularLighting>
<feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
<feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.28" result="m"/>
<feComposite in="s2" in2="m" operator="arithmetic" k2=".8" k3="1" result="l"/>
<feOffset in="SourceAlpha" dx="1" dy="1.8"/><feGaussianBlur stdDeviation="1.4" result="ob"/>
<feFlood flood-color="#0c0103" flood-opacity=".85"/><feComposite in2="ob" operator="in" result="sh"/>
<feMerge><feMergeNode in="sh"/><feMergeNode in="l"/></feMerge>
</filter>
<filter id="glow" x="-12%" y="-12%" width="124%" height="124%">
<feGaussianBlur in="SourceAlpha" stdDeviation="4.5" result="g"/><feFlood flood-color="#ffb44a" flood-opacity=".5"/>
<feComposite in2="g" operator="in" result="gc"/><feMerge><feMergeNode in="gc"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
${extra}</defs>`;
}
const svgDoc = (vb, w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${Math.max(1, Math.round(w))}" height="${Math.max(1, Math.round(h))}">${body}</svg>`;

const scallops = (x0, x1, y, r) => { let d = `M${f(x0)} ${f(y)}`; for (let x = x0; x < x1 - 0.1; x += 2 * r) d += `A${f(r)} ${f(r)} 0 0 0 ${f(x + 2 * r)} ${f(y)}`; return d + "Z"; };
function pillarL() {
  // capital: abacus, a cushion, a scalloped collar and a beaded neck, stepping in to the shaft
  let g = G("M19 300H71V307.5H19Z") + G("M22 309C22 314.5 25 317.5 30 318H60C65 317.5 68 314.5 68 309Z");
  g += G(scallops(26, 62, 319.5, 3) + "M26 319.5H62V321.5H26Z") + G("M28 327.5H60V331H28Z");
  let b = ""; for (let x = 30; x <= 58.1; x += 4) b += circ(x, 335, 1.3);
  g += G(b) + G("M29 337.5H59V339.5H29Z");
  g += S("M30 340V684M58 340V684", 2.2) + S("M37.5 345V500M44 345V500M50.5 345V500M37.5 528V679M44 528V679M50.5 528V679", 1.1); // fluted shaft
  g += G("M27 505H61V509H27ZM27 519H61V523H27Z" + circ(44, 514, 3.2));                                                  // carved ring
  // base: a beaded ring, a torus and a scalloped skirt stepping out to the plinth
  g += G("M29 684.5H59V686.5H29Z");
  b = ""; for (let x = 30; x <= 58.1; x += 4) b += circ(x, 689.5, 1.3);
  g += G(b) + G("M27 692.5H61C63.5 693.5 64.5 696 64.5 698.5H23.5C23.5 696 24.5 693.5 27 692.5Z");
  g += G("M22 700.5H66V702.5H22Z" + scallops(22, 66, 702.5, 2.75).replace(/A(\S+) (\S+) 0 0 0/g, "A$1 $2 0 0 1")) + G("M20 707H68V709H20Z");
  g += S("M19 711H69V744H19Z", 1.8) + S("M24 716H64V739H24Z", 1);
  let r = circ(44, 727.5, 2.2); for (let i = 0; i < 8; i++) r += petal(44, 727.5, (i / 8) * TAU, 3, 8.5, 2.4);
  return g + G(r);
}
function spandrelL() {
  return rosette(53, 92, 27) +
    sprig([[80, 86], [112, 64], [156, 60]], 11, 1) +
    sprig([[47, 121], [31, 150], [30, 186]], 8.5, -1) +
    G(circ(170, 61, 2.2) + circ(30, 200, 2));
}
function diyaL() {
  return G("M36 799H52L49.5 793H38.5Z") + G("M41 793H47V789.5H41Z") +
    G("M23 776.5C24.5 786 32.5 790.6 44 790.6C55.5 790.6 63.5 786 65 776.5Z") +
    `<path d="M23 776.5C23 773.8 65 773.8 65 776.5C65 778.8 23 778.8 23 776.5Z" fill="#4a1c08"/>` +
    S("M27 782.5C33 786 55 786 61 782.5", 0.8);
}
function crest() {
  let g = "", d = "";
  for (let i = 0; i < 13; i++) { const a = Math.PI + ((i + 0.5) * Math.PI) / 13; g += S(`M${f(200 + Math.cos(a) * 21)} ${f(44 + Math.sin(a) * 21)}L${f(200 + Math.cos(a) * 39)} ${f(44 + Math.sin(a) * 39)}`, 1); }
  for (let i = 0; i < 7; i++) { const a = Math.PI + ((i + 0.5) * Math.PI) / 7, L = i === 3 ? 31 : 26 - Math.abs(i - 3) * 1.8; d += petal(200, 44, a, 2, L, L * 0.33); }
  return g + G(d + petalV(200, 13, 1, 3.6) + circ(200, 15.5, 2.6) + "M170 40H230V45H170Z");
}
function frameSVG(lit, k) {
  const cu = cusps(5);
  let g = S("M6 746V36H394V746", 3) + S("M18 746V48H382V746", 1.8), b = "";
  for (let x = 16; x <= 384; x += 8) b += circ(x, 42, 1.7);
  for (let y = 52; y <= 740; y += 8) b += circ(12, y, 1.7) + circ(388, y, 1.7);
  g += G(b);
  g += S(arch(EXT), 5.2) + S(arch(MID1), 1.3) + G(beadsOn(MID2, 10.5, 2.5)) + G(leavesOn(MID3, 12.5, 4.4)) + S(cu.d, 4.6);
  g += G(cu.pts.map(([x, y]) => { const dx = 200 - x, dy = 340 - y, m = Math.hypot(dx, dy); return circ(x + (dx / m) * 4.5, y + (dy / m) * 4.5, 2.3); }).join(""));
  g += G(petal(200, 128, -Math.PI / 2, 0, 46, 8.5));                       // keystone bud
  g += `<g id="h">${pillarL()}${spandrelL()}${diyaL()}</g><use href="#h" transform="translate(400 0) scale(-1 1)"/>`;
  g += crest();
  b = ""; for (let x = 8; x <= 392; x += 9) b += circ(x, 757.5, 1.8);
  g += G("M2 746H398V753H2Z" + b) + S("M2 761.5H398", 1);
  const gold = `<g filter="url(#emb)" fill="url(#au)">${g}</g>`;
  const body = defs(lit, `<linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#21050a"/><stop offset=".6" stop-color="#2d070e"/><stop offset="1" stop-color="#3c0a13"/></linearGradient>
<linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c070d"/><stop offset="1" stop-color="#0b0103"/></linearGradient>
<linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc27a" stop-opacity=".09"/><stop offset="1" stop-color="#ffc27a" stop-opacity="0"/></linearGradient>`) +
    `<path fill-rule="evenodd" fill="url(#bk)" d="M6 36H394V${FLOOR}H6Z${cu.d}Z"/>` +
    `<rect y="${FLOOR}" width="400" height="54" fill="url(#fl)"/><path d="M70 762H330V800H70Z" fill="url(#rf)"/>` +
    (lit ? `<g filter="url(#glow)">${gold}</g>` : gold);
  return svgDoc("0 0 400 800", 400 * k, 800 * k, body);
}
function jali(x0, y0, x1, y1, c) {
  let d = "", dots = "";
  const R = c * 0.43, ri = R * 0.765;
  for (let y = y1 - c / 2; y > y0 - c; y -= c) {
    for (let x = x0 + c / 2; x < x1 + c / 2; x += c) {
      for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, r = k % 2 ? ri : R; d += `${k ? "L" : "M"}${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}`; }
      d += `ZM${f(x + R)} ${f(y)}H${f(x + c - R)}M${f(x)} ${f(y - R)}V${f(y - c + R)}`;
      dots += circ(x, y, c * 0.08);
    }
  }
  return { d, dots };
}
function doorSVG(right, k) {
  const shape = `M60 742V300${C(DTOP)}V742Z`;
  const panel = "M96 712V546Q96 514 140 508Q184 514 184 546V712Z", panelIn = "M101.5 706.5V547Q101.5 519.5 140 514Q178.5 519.5 178.5 547V706.5Z";
  const rnd = rng(7);
  let grain = "";
  for (let i = 0; i < 34; i++) { let x = 62 + rnd() * 136, d = `M${f(x)} 110`; for (let y = 136; y <= 742; y += 26) { x += (rnd() - 0.5) * 3; d += `L${f(x)} ${y}`; } grain += d; }
  const base = `<path d="${shape}" fill="url(#lac)"/><path d="${shape}" fill="url(#lacx)"/><path d="${shape}" fill="url(#halo)"/>` +
    `<path d="${grain}" fill="none" stroke="#000" stroke-opacity=".17" stroke-width=".6" clip-path="url(#dc)"/>` +
    `<path d="${panel}" fill="#1e0307" fill-opacity=".5"/>`;
  let rays = "";
  for (let i = 0; i <= 14; i++) {
    const a = 1.5 * Math.PI - i * ((Math.PI / 2 + 0.42) / 14), long = i % 2 === 0;
    rays += ray(MED[0], MED[1], a, 63, long ? 330 : 158, long ? 4.3 : 2.8);
    if (!long) rays += circ(MED[0] + Math.cos(a) * 166, MED[1] + Math.sin(a) * 166, 2.6);
  }
  const jl = jali(101.5, 514, 178.5, 706.5, 15.4);
  let studs = "";
  for (let y = 514; y <= 708; y += 21.5) studs += circ(86, y, 3.3);
  for (let x = 102; x <= 182; x += 16) studs += circ(x, 726, 3.3);
  const gold = `<g clip-path="url(#up)">${G(rays)}</g>` +
    S("M76 300V737H196M76 494H196", 2.6) + S("M196 108V742", 3) +
    S(panel, 2.4) + S(panelIn, 1) + `<g clip-path="url(#pc)">${S(jl.d, 1.1)}${G(jl.dots)}</g>` +
    `<g fill="url(#stud)">${G(studs)}</g>`;
  const extra = `<linearGradient id="lac" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="742"><stop offset="0" stop-color="#2e060e"/><stop offset=".45" stop-color="#450b16"/><stop offset="1" stop-color="#5a1220"/></linearGradient>
<linearGradient id="lacx" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="200" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#ffb070" stop-opacity=".07"/></linearGradient>
<radialGradient id="halo" gradientUnits="userSpaceOnUse" cx="200" cy="432" r="250"><stop offset="0" stop-color="#ffc47a" stop-opacity=".2"/><stop offset="1" stop-color="#ffc47a" stop-opacity="0"/></radialGradient>
<clipPath id="dc"><path d="${shape}"/></clipPath><clipPath id="up"><path d="M80 90H196V490H80Z"/></clipPath><clipPath id="pc"><path d="${panelIn}"/></clipPath>`;
  const m = "translate(400 0) scale(-1 1)";
  const body = defs(false, extra) + (right
    ? `<g transform="${m}">${base}</g><g filter="url(#emb)" fill="url(#au)"><g transform="${m}">${gold}</g></g>`
    : `${base}<g filter="url(#emb)" fill="url(#au)">${gold}</g>`);
  return svgDoc(right ? "200 110 140 632" : "60 110 140 632", 140 * k, 632 * k, body);
}
const SWAG = [70, 156.67, 243.33, 330];
function toranSVG(k) { // festoons of pearls and a fine gold chain, with gold drops
  const y0 = 301, rnd = rng(11);
  let pearls = "", chain = "", drops = "", knots = "";
  const swag = (a, b, sag, fn, step) => {
    const cx = (a + b) / 2, cy = y0 + 2 * sag, n = Math.round((b - a) / step);
    for (let j = 1; j < n; j++) {
      const t = j / n, u = 1 - t;
      fn(u * u * a + 2 * u * t * cx + t * t * b, u * u * y0 + 2 * u * t * cy + t * t * y0, j, n);
    }
  };
  for (let i = 0; i < 3; i++) {
    const a = SWAG[i], b = SWAG[i + 1];
    swag(a, b, 15, (x, y, j) => {
      pearls += circ(x, y, 2.55);
      if (j % 3 === 0) drops += petalV(x, y + 3, y + 12.5 + rnd() * 1.5, 2.3) + circ(x, y + 13.8, 1.1);
    }, 5.4);
    swag(a, b, 24, (x, y) => { chain += circ(x, y, 1.25); }, 3.6);
  }
  SWAG.forEach(x => { knots += circ(x, y0, 2.6); for (let i = 0; i < 8; i++) knots += petal(x, y0, (i / 8) * TAU, 2.8, 8, 2.6); });
  const body = defs(false) + `<g filter="url(#emb)"><g fill="url(#au)">${G(chain + drops)}</g><g fill="#f1e3c6">${G(pearls)}</g><g fill="url(#au)">${G(knots)}</g></g>`;
  return svgDoc("60 288 280 72", 280 * k, 72 * k, body);
}
function bellSVG(k) {
  const body = defs(false) + `<g filter="url(#emb)" fill="url(#au)">${S("M8 0V22", 1)}${G(circ(8, 11, 2) + "M8 21.5C3.2 21.5 2.6 30 2 37.6H14C13.4 30 12.8 21.5 8 21.5Z" + "M1 37.4H15V40H1Z" + circ(8, 43, 2.4))}</g>`;
  return svgDoc("0 0 16 50", 16 * k, 50 * k, body);
}
function medalSVG(k) {
  const [x, y] = MED;
  let b = "", p = "";
  for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; b += circ(x + Math.cos(a) * 47, y + Math.sin(a) * 47, 1.9); }
  for (let i = 0; i < 16; i++) p += petal(x, y, (i / 16) * TAU, 35, 44, 4.6);
  const body = defs(false, `<radialGradient id="md" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#5c1020"/><stop offset="1" stop-color="#28050b"/></radialGradient>`) +
    `<circle cx="${x}" cy="${y}" r="55" fill="url(#md)"/>` +
    `<g filter="url(#emb)" fill="url(#au)"><path fill-rule="evenodd" d="${circ(x, y, 56)}${circ(x, y, 50)}"/>${G(b)}${G(p)}${S(circ(x, y, 34.5), 1.8)}</g>`;
  return svgDoc("136 368 128 128", 128 * k, 128 * k, body);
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
const world = q(".op-world"), stage = q(".op-stage"), fx = q(".op-fx"), ctx = fx.getContext("2d");
const beam = q(".op-beam"), hint = q(".op-hint"), tapBtn = q(".op-tap");
if (matchMedia("(hover: hover) and (pointer: fine)").matches) hint.textContent = "Click to open";
const div = cls => { const d = document.createElement("div"); d.className = cls; return d; };
const place = (el, x, y, w, h) => { Object.assign(el.style, { left: (x / DW) * 100 + "%", top: (y / DH) * 100 + "%", width: (w / DW) * 100 + "%", height: (h / DH) * 100 + "%" }); return el; };
let vw = 1, vh = 1, sc = 1, L0 = 0, T0 = 0, FX = 0, FY = 0, dpr = 1, builtK = 0;
let doorsBox, doorL, doorR, shadeL, shadeR, frameLit, medal, inner, ready = false;
function layout() {
  const r = root.getBoundingClientRect();
  vw = Math.max(1, r.width); vh = Math.max(1, r.height);
  sc = Math.min(vw / DW, vh / DH);
  L0 = (vw - DW * sc) / 2; T0 = (vh - DH * sc) / 2;
  Object.assign(stage.style, { left: L0 + "px", top: T0 + "px", width: DW * sc + "px", height: DH * sc + "px" });
  stage.style.setProperty("--s", sc);
  FX = L0 + 200 * sc; FY = T0 + 430 * sc;
  world.style.transformOrigin = `${FX}px ${FY}px`;
  root.style.setProperty("--fx", FX + "px");
  root.style.setProperty("--fy", FY + "px");
  dpr = Math.min(devicePixelRatio || 1, 2);
  fx.width = Math.round(vw * dpr); fx.height = Math.round(vh * dpr);
  if (doorsBox) doorsBox.style.perspective = 600 * sc + "px";
}
async function build() {
  const k = sc * Math.min(devicePixelRatio || 1, 2);
  const [fd, fl, dl, dr, to, me, be] = await Promise.all([
    raster(frameSVG(false, k)), raster(frameSVG(true, k)), raster(doorSVG(false, k)), raster(doorSVG(true, k)),
    raster(toranSVG(k)), raster(medalSVG(k)), raster(bellSVG(k))
  ]);
  builtK = k;
  stage.textContent = "";
  inner = place(div("op-inner"), 56, 100, 288, 646);
  inner.appendChild(div("op-rays"));
  doorsBox = place(div("op-doors"), 60, 110, 280, 632);
  doorsBox.style.perspective = 600 * sc + "px";
  doorL = div("op-door l"); doorR = div("op-door r");
  shadeL = div("op-shade"); shadeR = div("op-shade");
  doorL.append(dl, shadeL); doorR.append(dr, shadeR);
  doorsBox.append(doorL, doorR);
  const frameDim = place(fd, 0, 0, 400, 800); frameDim.className = "op-frame";
  frameLit = place(fl, 0, 0, 400, 800); frameLit.className = "op-frame op-lit";
  const toran = place(to, 60, 288, 280, 72); toran.className = "op-toran";
  const bells = SWAG.map((x, i) => {
    const c = document.createElement("canvas");
    c.width = be.width || be.naturalWidth; c.height = be.height || be.naturalHeight;
    c.getContext("2d").drawImage(be, 0, 0);
    c.className = "op-bell";
    c.style.animationDuration = (2.6 + i * 0.37).toFixed(2) + "s";
    c.style.animationDelay = (-i * 0.9).toFixed(2) + "s";
    return place(c, x - 8, 304, 16, 50);
  });
  medal = place(div("op-medal"), 136, 368, 128, 128);
  const mono = document.createElement("span");
  mono.className = "op-mono";
  mono.innerHTML = `${(CONFIG.groom || "K").trim()[0]}<i>&amp;</i>${(CONFIG.bride || "P").trim()[0]}`;
  medal.append(me, mono);
  stage.append(inner, doorsBox, frameDim, frameLit, toran, ...bells, medal);
}

/* ---------------- light, flames and sparks (canvas) ---------------- */
const hash1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise1 = x => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return hash1(i) * (1 - u) + hash1(i + 1) * u; };
const sprite = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,251,238,1)"); g.addColorStop(0.18, "rgba(255,226,160,.9)");
  g.addColorStop(0.45, "rgba(255,178,88,.32)"); g.addColorStop(1, "rgba(255,150,60,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return c;
})();
function dot(x, y, r, a) {
  if (a <= 0.004 || r <= 0.15) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(sprite, x - r, y - r, 2 * r, 2 * r);
}
function pool(x, y, r, a, rgb = "255,166,80") {
  if (a <= 0.003) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.35, `rgba(${rgb},${a * 0.45})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function flame(x, y, K, t, seed, size) {
  if (size <= 0.01) return;
  const n1 = reduce ? 0.5 : noise1(t * 7.3 + seed), n2 = reduce ? 0.5 : noise1(t * 3.1 + seed * 3);
  const h = K * (15 + 4 * n1) * size, w = K * (5.4 + 0.9 * n2) * size;
  const sway = reduce ? 0 : K * 2.4 * (noise1(t * 2.2 + seed * 7) - 0.5) * size;
  pool(x, y - h * 0.45, h * 2.6, 0.3 * size);
  ctx.globalAlpha = 1;
  const body = (hh, ww, c0, c1, c2) => {
    ctx.beginPath();
    ctx.moveTo(x + sway, y - hh);
    ctx.bezierCurveTo(x + ww * 0.95 + sway * 0.35, y - hh * 0.5, x + ww * 0.8, y - hh * 0.04, x, y);
    ctx.bezierCurveTo(x - ww * 0.8, y - hh * 0.04, x - ww * 0.95 + sway * 0.35, y - hh * 0.5, x + sway, y - hh);
    const g = ctx.createLinearGradient(0, y - hh, 0, y);
    g.addColorStop(0, c0); g.addColorStop(0.45, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.fill();
  };
  body(h, w, "rgba(255,110,30,0)", "rgba(255,168,60,.85)", "rgba(255,226,150,1)");
  body(h * 0.55, w * 0.5, "rgba(255,240,190,0)", "rgba(255,248,220,.9)", "rgba(255,255,245,1)");
}
let FUSE = null;
function fusePath() {
  const pts = [[44, 772], [44, 300], ...even(MID2, 28).slice(1), [200, 30]], len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, len, total: len[len.length - 1] };
}
function fuseAt(u) {
  const d = Math.min(1, Math.max(0, u)) * FUSE.total;
  let i = 1;
  while (i < FUSE.len.length - 1 && FUSE.len[i] < d) i++;
  const a = FUSE.pts[i - 1], b = FUSE.pts[i], k = (d - FUSE.len[i - 1]) / ((FUSE.len[i] - FUSE.len[i - 1]) || 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
const motes = [], sparks = [], sparks3 = [];
{
  const r = rng(3);
  for (let i = 0; i < 46; i++) motes.push({ x: r(), y: r(), z: 0.3 + r() * 0.7, p: r() * TAU, w: 0.4 + r() });
}
function burst(x, y, n, speed, life) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7);
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.12, life: life * (0.55 + Math.random() * 0.6), age: 0, r: 1 + Math.random() * 2.2 });
  }
}

/* ---------------- the timeline ---------------- */
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const eo = x => 1 - (1 - x) ** 3, ei = x => x * x * x;
const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
let t0 = 0, tOpen = -1, raf = 0, last = 0, alive = true, finished = false, flashOn = false, crestDone = false, medalDone = false, litDone = false, pending = false;
function state(t, o) {
  const s = {
    lamp: reduce ? 1 : eo(seg(t, 0.1, 0.8)),
    fade: reduce ? 1 : eo(seg(t, 0.35, 1.9)),
    zoom: reduce ? 1 : 1.05 - 0.05 * eo(seg(t, 0.35, 2.6)),
    motes: reduce ? 0 : seg(t, 0.9, 2.8),
    fuse: -1, glowMed: 0, med: 1, medS: 1, door: 0, inner: 0, beam: 0, seam: 1, flare: 0
  };
  if (o >= 0) {
    s.fuse = eio(seg(o, 0.05, 0.85));
    s.flare = Math.sin(Math.PI * seg(o, 0, 0.9));
    s.glowMed = seg(o, 0.7, 1.1);
    s.med = 1 - eo(seg(o, 1.1, 1.38));
    s.medS = 1 + 0.06 * eo(s.glowMed) + 0.25 * eo(seg(o, 1.1, 1.38));
    s.door = 84 * eio(seg(o, 1.18, 2.85)) + 1.8 * Math.sin(Math.PI * seg(o, 1.1, 1.26));
    s.inner = eo(seg(o, 1.12, 2.1));
    s.beam = 0.85 * ei(seg(o, 1.55, 2.95));
    s.zoom *= 1 + 2.4 * ei(seg(o, 1.75, 3.4));
    s.seam = 1 + 1.6 * seg(o, 0.7, 1.12) - 2.6 * seg(o, 1.2, 1.8);
  }
  return s;
}
function apply(s, o) {
  world.style.opacity = s.fade;
  world.style.transform = `scale(${f(s.zoom * 1000) / 1000})`;
  doorL.style.transform = `rotateY(${f(s.door)}deg)`;
  doorR.style.transform = `rotateY(${f(-s.door)}deg)`;
  shadeL.style.opacity = shadeR.style.opacity = f(0.7 * (1 - Math.cos((s.door * Math.PI) / 180)));
  medal.style.opacity = s.med;
  medal.style.transform = `scale(${f(s.medS * 1000) / 1000})`;
  inner.style.opacity = s.inner;
  beam.style.opacity = s.beam;
  if (s.fuse >= 0 && !litDone) {
    const head = fuseAt(s.fuse), p = ((DH - head[1]) / DH) * 100;
    frameLit.style.opacity = 1;
    const m = `linear-gradient(to top, #000 ${f(p - 3)}%, transparent ${f(p + 5)}%)`;
    frameLit.style.webkitMaskImage = frameLit.style.maskImage = m;
    if (s.fuse >= 1) { litDone = true; frameLit.style.webkitMaskImage = frameLit.style.maskImage = "none"; }
  }
}
function draw(s, t, o, dt) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, vw, vh);
  ctx.globalCompositeOperation = "lighter";
  const z = s.zoom, K = sc * z;
  const X = x => FX + (L0 + x * sc - FX) * z, Y = y => FY + (T0 + y * sc - FY) * z;
  const vis = s.fade;
  // the diyas: pools of warm light on the arch and the floor, then the flames
  WICKS.forEach(([x, y], i) => {
    const fl = reduce ? 1 : 0.82 + 0.3 * noise1(t * 5.1 + i * 9);
    pool(X(x), Y(y - 16), K * 175, (0.17 + 0.1 * s.flare) * s.lamp * fl * vis);
    pool(X(x), Y(796), K * 34, 0.12 * s.lamp * fl * vis);
    flame(X(x), Y(y), K, t, i * 17.3, s.lamp * (1 + 0.25 * s.flare));
  });
  // light through the gap between the doors
  const seam = Math.max(0, s.seam) * vis * (reduce ? 1 : 0.8 + 0.3 * noise1(t * 3.7));
  if (seam > 0.01) {
    const x = X(200);
    [[134, 372], [492, 742]].forEach(([y0, y1]) => {
      const a = Y(y0), b = Y(y1);
      [[16, 0.05], [7, 0.12], [2.4, 0.4], [1, 0.75]].forEach(([w, al]) => {
        const ww = Math.max(1, w * K), g = ctx.createLinearGradient(0, a, 0, b);
        g.addColorStop(0, "rgba(255,214,150,0)"); g.addColorStop(0.25, `rgba(255,222,165,${al * seam})`);
        g.addColorStop(0.75, `rgba(255,222,165,${al * seam})`); g.addColorStop(1, "rgba(255,214,150,0)");
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x - ww / 2, a, ww, b - a);
      });
    });
    pool(X(200), Y(742), K * 40, 0.25 * seam);
  }
  // the seal: an idle pulse, then it glows as the doors unlock
  if (o < 0 && !reduce && t > 2.2) {
    const p = ((t - 2.2) % 2.8) / 2.8;
    ctx.globalAlpha = 0.3 * (1 - p) * vis;
    ctx.strokeStyle = "rgba(255,210,140,1)"; ctx.lineWidth = Math.max(1, 1.6 * K);
    ctx.beginPath(); ctx.arc(X(MED[0]), Y(MED[1]), (57 + 26 * eo(p)) * K, 0, TAU); ctx.stroke();
  }
  if (s.glowMed > 0) pool(X(MED[0]), Y(MED[1]), K * (90 + 60 * s.glowMed), 0.5 * s.glowMed * s.med, "255,200,120");
  // the light running up the arch from the lamps
  if (s.fuse >= 0 && s.fuse < 1) {
    for (let side = 0; side < 2; side++) {
      for (let j = 14; j >= 0; j--) {
        const [x, y] = fuseAt(s.fuse - j * 0.011), xx = side ? DW - x : x;
        dot(X(xx), Y(y), K * (j ? 5 - j * 0.28 : 11), j ? 0.55 * (1 - j / 15) : 1);
      }
      const [x, y] = fuseAt(s.fuse);
      pool(X(side ? DW - x : x), Y(y), K * 46, 0.35);
    }
  }
  if (o >= 0.85 && !crestDone) { crestDone = true; burst(200, 30, 34, 120, 1.3); }
  if (o >= 1.1 && !medalDone) { medalDone = true; burst(MED[0], MED[1], 70, 210, 1.4); }
  if (o >= 1.1 && o < 1.75) { // shockwave as the seal breaks
    const p = seg(o, 1.1, 1.75);
    ctx.globalAlpha = 0.55 * (1 - p);
    ctx.strokeStyle = "rgba(255,226,170,1)"; ctx.lineWidth = Math.max(1, 3 * K * (1 - p));
    ctx.beginPath(); ctx.arc(X(MED[0]), Y(MED[1]), K * (56 + 240 * eo(p)), 0, TAU); ctx.stroke();
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.age += dt;
    if (p.age > p.life) { sparks.splice(i, 1); continue; }
    const drag = Math.pow(0.12, dt);
    p.vx *= drag; p.vy = p.vy * drag + 60 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    dot(X(p.x), Y(p.y), p.r * K * 2.4, 1 - p.age / p.life);
  }
  // sparks streaming out of the open doorway towards us
  if (o >= 1.25 && o < 3.0) {
    const n = Math.round(110 * dt * (0.4 + s.door / 84)), gap = (s.door / 84) * 120 * K;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      sparks3.push({ x: (Math.random() - 0.5) * gap, y: (Math.random() - 0.6) * 300 * K, z: 0, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50 - 25, vz: 240 + Math.random() * 420, r: 0.8 + Math.random() * 2.4, age: 0 });
    }
  }
  const PZ = 560;
  for (let i = sparks3.length - 1; i >= 0; i--) {
    const p = sparks3[i];
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.z > PZ * 0.9 || p.age > 2.2) { sparks3.splice(i, 1); continue; }
    const k = PZ / (PZ - p.z);
    dot(FX + p.x * k * z, FY + p.y * k * z, p.r * k * 2.2, Math.min(1, p.age * 4) * (1 - p.z / (PZ * 0.9)));
  }
  // dust drifting in the lamplight
  if (s.motes > 0) {
    const push = Math.pow(z, 1.3);
    for (const m of motes) {
      m.y -= ((5 + 12 * m.z) * dt) / vh;
      m.x += (Math.sin(t * 0.5 * m.w + m.p) * 5 * dt) / vw;
      if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
      const x = FX + (m.x * vw - FX) * push, y = FY + (m.y * vh - FY) * push;
      const tw = 0.55 + 0.45 * Math.sin(t * (1.3 + m.w) + m.p * 3);
      dot(x, y, (1 + 2.6 * m.z) * push, (0.18 + 0.4 * m.z) * tw * s.motes);
    }
  }
  ctx.globalAlpha = 1;
}
function frame(now) {
  if (!alive) return;
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (last || now)) / 1000);
  last = now;
  const t = (now - t0) / 1000, o = tOpen < 0 ? -1 : (now - tOpen) / 1000;
  const s = state(t, o);
  apply(s, o);
  draw(s, t, o, dt);
  if (t > 2.1 && o < 0) hint.classList.add("on");
  if (o >= 2.95 && !flashOn) { flashOn = true; root.classList.add("flashing"); }
  if (o >= 3.45 && !finished) { finished = true; root.classList.add("done"); opened(); setTimeout(cleanup, 1000); }
}
function cleanup() {
  alive = false;
  cancelAnimationFrame(raf);
  removeEventListener("resize", onResize);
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
let rzT;
function onResize() {
  clearTimeout(rzT);
  rzT = setTimeout(() => {
    if (!alive) return;
    layout();
    const k = sc * Math.min(devicePixelRatio || 1, 2);
    if (tOpen < 0 && Math.abs(k / builtK - 1) > 0.2) build().catch(err => console.error(err));
  }, 200);
}
addEventListener("resize", onResize);

layout();
FUSE = fusePath();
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
