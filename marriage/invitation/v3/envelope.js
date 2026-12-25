/* Karan & Pooja · v3 — the opening: a velvet envelope rendered with WebGL.
   Everything is drawn in code: embossed florals (as a height map), gold piping,
   a wax seal, and the light inside. */
(() => {
"use strict";
const root = document.getElementById("envelope");
if (!root) return;
const params = new URLSearchParams(location.search);
if (params.has("open")) return; // app.js skips the envelope for ?open
const canvas = document.getElementById("env-canvas");
const tapBtn = document.getElementById("env-tap");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const opened = () => { if (window.inviteOpened) window.inviteOpened(); };
function skip() { // no WebGL: go straight to the invitation
  root.classList.add("done");
  opened();
  setTimeout(() => root.remove(), 1100);
}
const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, premultipliedAlpha: false, powerPreference: "high-performance" });
if (!gl) { skip(); return; }

/* ---------------- helpers ---------------- */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const G = v => { const c = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${c},${c},${c})`; };
function blur(a, W, H, r, passes) { // separable box blur, repeated ≈ gaussian
  const t = new Float32Array(a.length), k = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {
      const o = y * W;
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += a[o + Math.min(W - 1, Math.max(0, i))];
      for (let x = 0; x < W; x++) {
        t[o + x] = acc * k;
        acc += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += t[Math.min(H - 1, Math.max(0, i)) * W + x];
      for (let y = 0; y < H; y++) {
        a[y * W + x] = acc * k;
        acc += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x];
      }
    }
  }
}

/* ---------------- embossed florals, drawn as heights (white = raised) ---------------- */
function lobe(x, cx, cy, a, hw, rIn, rOut, ruff, rnd) {
  const P = (ang, r) => [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
  x.beginPath();
  x.moveTo(...P(a - hw * 0.5, rIn));
  x.quadraticCurveTo(...P(a - hw * 1.2, rOut * 0.62), ...P(a - hw * 0.92, rOut * 0.96));
  for (let k = 0; k < ruff; k++) {
    const a0 = a - hw * 0.92 + (k / ruff) * hw * 1.84, a1 = a - hw * 0.92 + ((k + 1) / ruff) * hw * 1.84;
    x.quadraticCurveTo(...P((a0 + a1) / 2, rOut * (1.05 + rnd() * 0.05)), ...P(a1, rOut * (0.94 + rnd() * 0.05)));
  }
  x.quadraticCurveTo(...P(a + hw * 1.2, rOut * 0.62), ...P(a + hw * 0.5, rIn));
  x.closePath();
}
function petals(x, cx, cy, r, rot, rnd, layers, ruff) {
  layers.forEach(([n, k, base], L) => {
    const rOut = r * k;
    for (let i = 0; i < n; i++) {
      const a = rot + (i + (L % 2) * 0.5) * ((2 * Math.PI) / n) + (rnd() - 0.5) * 0.18;
      lobe(x, cx, cy, a, (Math.PI / n) * 1.3, r * 0.06, rOut, ruff, rnd);
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rOut * 1.05);
      g.addColorStop(0, G(base * 0.5)); g.addColorStop(0.5, G(base * 0.95));
      g.addColorStop(0.86, G(base + 0.2)); g.addColorStop(1, G(base + 0.07));
      x.fillStyle = g; x.fill();
      x.lineWidth = Math.max(1, r * 0.018); x.strokeStyle = G(base * 0.62); x.stroke();
    }
  });
}
function dome(x, cx, cy, r, h) {
  const g = x.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 0, cx, cy, r);
  g.addColorStop(0, G(h)); g.addColorStop(1, G(h * 0.35));
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
}
function leaf(x, px, py, len, ang, rnd) {
  const w = len * (0.3 + rnd() * 0.06);
  x.save(); x.translate(px, py); x.rotate(ang);
  x.beginPath(); x.moveTo(0, 0);
  x.bezierCurveTo(len * 0.28, -w, len * 0.74, -w * 0.92, len, 0);
  x.bezierCurveTo(len * 0.74, w * 0.92, len * 0.28, w, 0, 0);
  x.closePath();
  const g = x.createLinearGradient(0, -w, 0, w);
  g.addColorStop(0, G(0.1)); g.addColorStop(0.5, G(0.4)); g.addColorStop(1, G(0.1));
  x.fillStyle = g; x.fill();
  x.lineWidth = Math.max(1, len * 0.025); x.strokeStyle = G(0.05); x.stroke();
  x.clip();
  x.beginPath(); x.moveTo(len * 0.03, 0); x.quadraticCurveTo(len * 0.5, -w * 0.08, len * 0.97, 0);
  x.lineWidth = Math.max(1, len * 0.035); x.strokeStyle = G(0.56); x.stroke();
  x.lineWidth = Math.max(0.8, len * 0.016); x.strokeStyle = G(0.22);
  for (let k = 1; k <= 5; k++) {
    const t = k / 6.2;
    x.beginPath();
    x.moveTo(len * t, 0); x.quadraticCurveTo(len * (t + 0.07), -w * 0.42, len * (t + 0.16), -w * 0.75);
    x.moveTo(len * t, 0); x.quadraticCurveTo(len * (t + 0.07), w * 0.42, len * (t + 0.16), w * 0.75);
    x.stroke();
  }
  x.restore();
}
function stem(x, pts, w) {
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    x.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  }
  const l = pts[pts.length - 1]; x.lineTo(l[0], l[1]);
  x.lineWidth = w * 1.9; x.strokeStyle = G(0.07); x.stroke();
  x.lineWidth = w; x.strokeStyle = G(0.34); x.stroke();
}
function tendril(x, px, py, r, dir) {
  x.beginPath();
  for (let t = 0; t < 3.4 * Math.PI; t += 0.12) {
    const rr = r * (1 - t / (3.6 * Math.PI));
    const qx = px + Math.cos(t * dir) * rr, qy = py + Math.sin(t * dir) * rr;
    t ? x.lineTo(qx, qy) : x.moveTo(qx, qy);
  }
  x.lineWidth = Math.max(1, r * 0.08); x.strokeStyle = G(0.3); x.stroke();
}
function berries(x, px, py, r, rnd) {
  for (let i = 0; i < 4; i++) dome(x, px + (rnd() - 0.5) * r * 4, py + (rnd() - 0.5) * r * 4, r * (0.8 + rnd() * 0.5), 0.6);
}
const FLOWER = {
  peony(x, cx, cy, r, rot, rnd) {
    petals(x, cx, cy, r, rot, rnd, [[9, 1, 0.24], [8, 0.8, 0.36], [7, 0.6, 0.48], [6, 0.42, 0.6]], 3);
    for (let i = 0; i < 22; i++) { const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * r * 0.17; dome(x, cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.035, 0.86); }
  },
  rose(x, cx, cy, r, rot, rnd) {
    petals(x, cx, cy, r, rot, rnd, [[6, 1, 0.24], [5, 0.76, 0.36]], 2);
    dome(x, cx, cy, r * 0.5, 0.6);
    for (let i = 0; i < 5; i++) { // the heart: curled petals wrapped around a bud
      const a = rot + i * 2.3, rr = r * (0.46 - i * 0.08), o = r * 0.035 * i;
      x.beginPath(); x.arc(cx + Math.cos(a + 2) * o, cy + Math.sin(a + 2) * o, rr, a, a + Math.PI * (1.25 - i * 0.08));
      x.lineWidth = r * (0.075 - i * 0.008); x.strokeStyle = G(0.78 + i * 0.02); x.stroke();
      x.lineWidth = Math.max(1, r * 0.016); x.strokeStyle = G(0.5); x.stroke();
    }
  },
  blossom(x, cx, cy, r, rot, rnd) {
    petals(x, cx, cy, r, rot, rnd, [[5, 1, 0.3]], 2);
    dome(x, cx, cy, r * 0.22, 0.75);
  },
  bud(x, cx, cy, r, rot, rnd) {
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.beginPath(); x.moveTo(-r * 0.2, 0);
    x.bezierCurveTo(-r * 0.2, -r * 0.6, r * 0.9, -r * 0.5, r * 1.3, 0);
    x.bezierCurveTo(r * 0.9, r * 0.5, -r * 0.2, r * 0.6, -r * 0.2, 0);
    const g = x.createLinearGradient(0, -r * 0.6, 0, r * 0.6);
    g.addColorStop(0, G(0.2)); g.addColorStop(0.5, G(0.56)); g.addColorStop(1, G(0.2));
    x.fillStyle = g; x.fill(); x.lineWidth = Math.max(1, r * 0.05); x.strokeStyle = G(0.12); x.stroke();
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(r * 0.6, -r * 0.1, r * 1.1, 0); x.strokeStyle = G(0.3); x.stroke();
    x.restore();
    leaf(x, cx, cy, r * 0.9, rot + Math.PI + 0.5, rnd);
    leaf(x, cx, cy, r * 0.9, rot + Math.PI - 0.5, rnd);
  }
};

/* the floral spray on the left side flap (the right one is its mirror image) */
function side(x, W, H, rnd) {
  const cx = W / 2, cy = H / 2, R = Math.min(cx * 0.34, H * 0.082);
  const half = y => cx * (1 - Math.abs(y - cy) / cy);
  const P = (t, f) => [half(H * t) * f, H * t];
  x.save();
  x.beginPath(); x.moveTo(0, R * 0.05); x.lineTo(cx - R * 0.12, cy); x.lineTo(0, H - R * 0.05); x.closePath(); x.clip();
  stem(x, [[0.06, 0.3], [0.18, 0.42], [0.32, 0.36], [0.5, 0.44], [0.68, 0.36], [0.82, 0.42], [0.94, 0.3]].map(([t, f]) => P(t, f)), R * 0.05);
  [[0.24, 1], [0.27, -1], [0.4, 1], [0.44, -1], [0.56, 1], [0.6, -1], [0.73, 1], [0.76, -1]].forEach(([t, k]) => {
    const [px, py] = P(t, 0.4), up = t < 0.5 ? 1 : -1, a0 = 0.55 + rnd() * 0.3;
    leaf(x, px, py, R * (0.72 + rnd() * 0.2), k > 0 ? -up * a0 : Math.PI + up * a0, rnd);
  });
  const flowers = [
    { t: 0.5, f: 0.44, r: R, k: "peony", rot: 0.3, lv: [-2.6, -0.5, 0.45, 2.5] },
    { t: 0.31, f: 0.38, r: R * 0.64, k: "rose", rot: 1.1, lv: [-2.2, -0.2] },
    { t: 0.69, f: 0.38, r: R * 0.64, k: "rose", rot: 2.0, lv: [2.2, 0.2] },
    { t: 0.41, f: 0.8, r: R * 0.36, k: "blossom", rot: 0.2, lv: [-0.4] },
    { t: 0.59, f: 0.8, r: R * 0.36, k: "blossom", rot: 0.9, lv: [0.4] },
    { t: 0.17, f: 0.42, r: R * 0.3, k: "bud", rot: -Math.PI / 2 },
    { t: 0.83, f: 0.42, r: R * 0.3, k: "bud", rot: Math.PI / 2 },
    { t: 0.1, f: 0.36, r: R * 0.2, k: "blossom", rot: 0.5 },
    { t: 0.9, f: 0.36, r: R * 0.2, k: "blossom", rot: 1.4 }
  ];
  flowers.forEach(fl => {
    const [px, py] = P(fl.t, fl.f);
    (fl.lv || []).forEach(a => leaf(x, px + Math.cos(a) * fl.r * 0.55, py + Math.sin(a) * fl.r * 0.55, fl.r * 1.15, a, rnd));
  });
  [[0.27, 0.72], [0.73, 0.72], [0.45, 0.12], [0.55, 0.12]].forEach(([t, f]) => berries(x, ...P(t, f), R * 0.06, rnd));
  [[0.36, 0.12, 1], [0.64, 0.12, -1]].forEach(([t, f, d]) => tendril(x, ...P(t, f), R * 0.25, d));
  flowers.forEach(fl => { const [px, py] = P(fl.t, fl.f); FLOWER[fl.k](x, px, py, fl.r, fl.rot, rnd); });
  x.restore();
}
/* a low spray along the bottom flap */
function bottom(x, W, H, rnd) {
  const cx = W / 2, cy = H / 2, R = Math.min(cx * 0.34, H * 0.082);
  const y = H - Math.min(H * 0.075, R * 1.1);
  x.save();
  x.beginPath(); x.moveTo(R * 0.1, H); x.lineTo(cx, cy + R * 0.15); x.lineTo(W - R * 0.1, H); x.closePath(); x.clip();
  stem(x, [[cx - W * 0.36, y + R * 0.3], [cx - W * 0.18, y - R * 0.1], [cx, y], [cx + W * 0.18, y - R * 0.1], [cx + W * 0.36, y + R * 0.3]], R * 0.04);
  [-0.3, -0.22, -0.13, 0.13, 0.22, 0.3].forEach((f, i) =>
    leaf(x, cx + W * f, y - R * 0.05 + (Math.abs(f) - 0.2) * R, R * 0.62, (f < 0 ? Math.PI : 0) + (i % 2 ? 0.45 : -0.45), rnd));
  FLOWER.blossom(x, cx - W * 0.17, y - R * 0.05, R * 0.3, 0.4, rnd);
  FLOWER.blossom(x, cx + W * 0.17, y - R * 0.05, R * 0.3, 1.2, rnd);
  FLOWER.rose(x, cx, y - R * 0.05, R * 0.46, 0.8, rnd);
  x.restore();
}
function buildSurface(ew, eh, S) {
  const W = Math.max(2, Math.round(ew * 2 * S)), H = Math.max(2, Math.round(eh * 2 * S));
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  x.lineCap = "round"; x.lineJoin = "round";
  side(x, W, H, rng(21));
  x.save(); x.translate(W, 0); x.scale(-1, 1); side(x, W, H, rng(21)); x.restore();
  bottom(x, W, H, rng(5));
  const px = x.getImageData(0, 0, W, H).data, h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) h[i] = px[i * 4] / 255 + (Math.random() - 0.5) / 255;
  blur(h, W, H, Math.max(1, Math.round(S * 0.7)), 2);
  // a softer quarter-size copy for ambient occlusion and the golden bloom
  const bW = Math.ceil(W / 4), bH = Math.ceil(H / 4), hb = new Float32Array(bW * bH);
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) hb[(y >> 2) * bW + (xx >> 2)] += h[y * W + xx] / 16;
  blur(hb, bW, bH, 2, 3);
  return { W, H, h, hb, bW, bH };
}

/* ---------------- the wax seal: height (R) and outline mask (G) ---------------- */
async function buildSeal() {
  try { await Promise.race([document.fonts.load('120px "Pinyon Script"'), new Promise(r => setTimeout(r, 1800))]); } catch (_) { /* fallback font */ }
  const N = 512, cx = N / 2, R = N * 0.39;
  const c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d", { willReadFrequently: true });
  const drips = [[0.7, 0.09], [2.6, 0.07], [4.4, 0.1], [5.6, 0.06]];
  const outline = () => {
    x.beginPath();
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * 6.2832;
      let r = R * (1 + 0.03 * Math.sin(a * 5 + 0.6) + 0.018 * Math.sin(a * 11 + 2) + 0.01 * Math.sin(a * 23));
      drips.forEach(([ad, k]) => { const d = Math.atan2(Math.sin(a - ad), Math.cos(a - ad)); r += R * k * Math.exp(-(d * d) / 0.012); });
      const qx = cx + Math.cos(a) * r, qy = cx + Math.sin(a) * r;
      i ? x.lineTo(qx, qy) : x.moveTo(qx, qy);
    }
    x.closePath();
  };
  x.fillStyle = "#000"; x.fillRect(0, 0, N, N);
  outline(); x.fillStyle = "#fff"; x.fill();
  const maskPx = x.getImageData(0, 0, N, N).data;
  x.fillStyle = "#000"; x.fillRect(0, 0, N, N);
  outline();
  const g = x.createRadialGradient(cx - R * 0.15, cx - R * 0.2, 0, cx, cx, R * 1.1);
  g.addColorStop(0, G(0.66)); g.addColorStop(1, G(0.44));
  x.fillStyle = g; x.fill();
  x.beginPath(); x.arc(cx, cx, R * 0.66, 0, 6.2832); x.fillStyle = G(0.3); x.fill();             // pressed medallion
  x.beginPath(); x.arc(cx, cx, R * 0.7, 0, 6.2832); x.lineWidth = R * 0.06; x.strokeStyle = G(0.64); x.stroke(); // raised rim
  for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.2832; dome(x, cx + Math.cos(a) * R * 0.585, cx + Math.sin(a) * R * 0.585, R * 0.022, 0.5); }
  const g1 = (CONFIG.groom || "K").trim()[0], b1 = (CONFIG.bride || "P").trim()[0];
  x.fillStyle = x.strokeStyle = G(0.6); x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.lineWidth = R * 0.028; x.lineJoin = "round";
  x.font = `${Math.round(R * 0.9)}px "Pinyon Script", "Great Vibes", cursive`;
  [[g1, -0.21, 0.22], [b1, 0.25, 0.32]].forEach(([ch, dx, dy]) => { x.fillText(ch, cx + R * dx, cx + R * dy); x.strokeText(ch, cx + R * dx, cx + R * dy); });
  x.lineWidth = R * 0.016;
  x.font = `${Math.round(R * 0.42)}px "Pinyon Script", cursive`;
  x.fillText("&", cx + R * 0.02, cx + R * 0.12); x.strokeText("&", cx + R * 0.02, cx + R * 0.12);
  const hPx = x.getImageData(0, 0, N, N).data;
  const h = new Float32Array(N * N), m = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { h[i] = hPx[i * 4] / 255; m[i] = maskPx[i * 4] / 255; }
  blur(h, N, N, 1, 2);
  const mb = m.slice(); blur(mb, N, N, 9, 3);
  const out = new Float32Array(N * N * 2);
  for (let i = 0; i < N * N; i++) {
    const f = Math.min(1, Math.max(0, (mb[i] - 0.5) * 2)); // 0 at the rim → 1 inside: a rounded wax edge
    out[i * 2] = h[i] * (0.12 + 0.88 * Math.sqrt(f));
    out[i * 2 + 1] = m[i];
  }
  return out;
}

/* ---------------- sizes ---------------- */
let vw = 1, vh = 1, dpr = 1, ew = 1, eh = 1, S = 1, sealR = 60, D = 2000;
function measure() {
  const r = root.getBoundingClientRect();
  vw = Math.max(1, r.width); vh = Math.max(1, r.height);
  dpr = Math.min(devicePixelRatio || 1, 2);
  if (vw * vh * dpr * dpr > 3.4e6) dpr = Math.sqrt(3.4e6 / (vw * vh));
  ew = Math.min(vw, vh * 0.64) / 2; eh = vh / 2;
  S = Math.min(2, Math.max(1, dpr));
  sealR = Math.max(46, Math.min(ew * 0.31, 84));
  D = eh * 4.8;
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
  root.style.setProperty("--seal-r", sealR.toFixed(1) + "px");
}

/* ---------------- shaders ---------------- */
const COMMON = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.17; a *= .5; } return s; }
uniform float uExpo;
vec3 tone(vec3 c) { return pow(1. - exp(-max(c, 0.) * uExpo), vec3(1. / 2.2)); }
`;
const VS_GEO = `#version 300 es
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUV;
uniform vec2 uScale, uOff, uView, uHinge;
uniform int uAxis;
uniform float uAng, uD, uZoom, uLift;
out vec2 vEnv; out vec2 vUV; out vec3 vW;
void main() {
  vec2 p = aPos * uScale + uOff;
  vEnv = p; vUV = aUV;
  vec3 q = vec3(p - uHinge, uLift);
  float c = cos(uAng), s = sin(uAng);
  vec3 r = uAxis == 0 ? vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c)
                      : vec3(q.x * c + q.z * s, q.y, -q.x * s + q.z * c);
  vW = r + vec3(uHinge, 0.);
  gl_Position = vec4(vW.xy * uZoom / (uView * .5), 0., (uD - vW.z) / uD);
}`;
const FS_FLAP = `#version 300 es
precision highp float;
in vec2 vEnv; in vec3 vW;
uniform sampler2D uH, uHB;
uniform vec2 uTx;
uniform float uTexS, uEW, uEH, uT;
uniform mat3 uRot;
uniform vec3 uLP, uCam;
uniform float uGlow, uFront, uGlint, uLight, uPipe, uShT, uShB, uSeal, uSealR, uHalo;
uniform int uFlap; // 0 left, 1 right, 2 bottom, 3 top
out vec4 outC;
${COMMON}
float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
void main() {
  vec3 V = normalize(uCam - vW), L = normalize(uLP - vW), Hh = normalize(L + V);
  float spot = 1.3 / (1. + pow(length(uLP - vW) / (uEH * 2.4), 2.));
  vec3 lamp = vec3(1., .88, .76) * spot;
  vec3 warm = vec3(1., .6, .28);
  float dc = length(vEnv);
  vec3 c;
  if (!gl_FrontFacing) { // the inside of a flap: gold satin, the embossing faintly showing through
    vec3 N = uRot * vec3(0., 0., -1.);
    float ndl = max(dot(N, L), 0.);
    vec2 uvb = vec2((vEnv.x + uEW) / (2. * uEW), (uEH - vEnv.y) / (2. * uEH));
    float hb = texture(uHB, uvb).r;
    vec3 lin = vec3(.2, .085, .03) * (.85 + .2 * noise(vEnv * vec2(.03, .5))) * (1. - .35 * smoothstep(.02, .3, hb));
    c = lin * (.12 + .7 * ndl) * lamp + lin * warm * uLight * .55;
    c += vec3(.9, .62, .32) * pow(max(dot(N, Hh), 0.), 18.) * .22 * spot;
    outC = vec4(tone(c), 1.);
    return;
  }
  vec2 uv = vec2((vEnv.x + uEW) / (2. * uEW), (uEH - vEnv.y) / (2. * uEH));
  float h = texture(uH, uv).r;
  float hL = texture(uH, uv - vec2(uTx.x, 0.)).r, hR = texture(uH, uv + vec2(uTx.x, 0.)).r;
  float hU = texture(uH, uv - vec2(0., uTx.y)).r, hD = texture(uH, uv + vec2(0., uTx.y)).r;
  float k = .5 * uTexS * 5.5;
  vec3 nT = vec3(-(hR - hL) * k, -(hU - hD) * k, 1.);
  vec2 q = vEnv * .013;
  float pile = fbm(vEnv * .045 + 3.1);
  nT.xy += (vec2(fbm(q), fbm(q + 5.2)) - .5) * .24; // crushed pile
  vec3 N = normalize(uRot * normalize(nT));
  float ndl = dot(N, L), ndv = clamp(dot(N, V), 0., 1.), ndh = clamp(dot(N, Hh), 0., 1.);
  float mask = smoothstep(.04, .14, h);
  // velvet: a deep pile that glows where it turns away from the eye
  float fib = hash(floor(vEnv * 2.4));
  // each flap's pile leans toward the centre, so each catches the moving light differently
  vec2 napDir = uFlap == 0 ? vec2(1., 0.) : uFlap == 1 ? vec2(-1., 0.) : uFlap == 2 ? vec2(0., 1.) : vec2(0., -1.);
  vec3 Ll = transpose(uRot) * L;
  float nap = .72 + .62 * pow(clamp(dot(normalize(Ll.xy + 1e-4), napDir) * .5 + .5, 0., 1.), 2.);
  vec3 base = vec3(.068, .0022, .0062) * nap * (.78 + .34 * fib) * (.88 + .24 * pile);
  float wrap = clamp((ndl + .3) / 1.3, 0., 1.);
  c = base * (.1 + 1.1 * wrap) * lamp;
  float rim = pow(1. - ndv, 2.);
  c += vec3(.6, .1, .12) * rim * (.3 + .7 * clamp(ndl, 0., 1.)) * spot * (.85 + .3 * fib);
  c += vec3(.42, .1, .09) * pow(ndh, 22.) * (.04 + .16 * mask) * spot;
  float hb = texture(uHB, uv).r;
  c *= 1. - clamp((hb - h) * 2.4, 0., .6);
  // shadows: the top and bottom flaps lie over the sides; the seal over everything
  if (uFlap < 2) {
    float sx = uFlap == 0 ? -1. : 1.;
    c *= 1. - .6 * exp(-segD(vEnv, vec2(sx * uEW, uEH), vec2(0.)) / 9.) * uShT;
    c *= 1. - .5 * exp(-segD(vEnv, vec2(sx * uEW, -uEH), vec2(0.)) / 7.) * uShB;
  }
  c *= 1. - .62 * uSeal * smoothstep(uSealR * 1.32, uSealR * .62, length(vEnv - vec2(7., -11.)));
  // embossed florals turn to gold, spreading out from the seal
  float r = dc / uEH;
  float wave = smoothstep(uFront, uFront - .32, r) * uGlow;
  float edge = exp(-pow((r - uFront) / .04, 2.)) * step(.001, uGlow) * (1. - smoothstep(1.2, 1.55, uFront));
  vec3 goldA = vec3(.8, .4, .075), goldB = vec3(1., .84, .52);
  vec3 gold = goldA * (.12 + .72 * clamp(ndl, 0., 1.)) * spot + goldB * pow(ndh, 46.) * .95 * spot + goldA * rim * .5 * spot;
  c = mix(c, gold, mask * wave);
  c += goldA * edge * mask * .3 + warm * edge * .03;
  c += vec3(1., .5, .18) * smoothstep(.02, .3, hb) * wave * .07 * spot;
  // an idle glint sweeping across the embroidery
  float band = exp(-pow((dot(vEnv / uEH, vec2(.86, -.51)) - uGlint) / .17, 2.));
  c += goldB * pow(ndh, 14.) * band * mask * spot * (1. - wave) * .55;
  c += vec3(.6, .16, .12) * band * rim * .45 * spot;
  // the seal's halo, and light escaping as the flaps lift
  c += warm * uHalo * exp(-pow((dc - uSealR * 1.1) / (uSealR * .1), 2.)) * .04;
  c += warm * exp(-dc / (uEH * .22)) * uLight * .55;
  // gold piping along the edges of the top and bottom flaps, drawn in from the centre
  if (uFlap >= 2) {
    float sy = uFlap == 3 ? 1. : -1.;
    vec2 p = vec2(abs(vEnv.x), vEnv.y), A = vec2(uEW, sy * uEH);
    float Ln = length(A);
    vec2 u = -A / Ln;
    vec2 nIn = sy > 0. ? vec2(u.y, -u.x) : vec2(-u.y, u.x);
    float sd = dot(p - A, nIn), along = 1. - dot(p - A, u) / Ln;
    float rp = 1.8, tt = (sd - rp - .5) / rp;
    float on = smoothstep(uPipe + .012, uPipe - .012, along);
    float aa = max(fwidth(sd) / rp, .02);
    float cover = smoothstep(1. + aa, 1. - aa, abs(tt)) * on;
    float tc = clamp(tt, -1., 1.);
    vec2 pn = nIn * vec2(vEnv.x < 0. ? -1. : 1., 1.);
    vec3 nc = normalize(uRot * vec3(pn * tc, sqrt(max(1. - tc * tc, 0.))));
    vec3 gc = goldA * (.12 + .95 * clamp(dot(nc, L), 0., 1.)) * spot + goldB * pow(clamp(dot(nc, Hh), 0., 1.), 70.) * 2.4 * spot;
    gc += warm * exp(-dc / (uEH * .22)) * uLight * .5;
    c *= 1. - .55 * on * exp(-max(abs(tt) - 1., 0.) * rp / 1.6) * (1. - cover);
    c = mix(c, gc, cover);
  }
  outC = vec4(tone(c), 1.);
}`;
const FS_SEAL = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vW;
uniform sampler2D uWax;
uniform float uTxS, uSlope, uAlpha, uHot;
uniform mat3 uRot;
uniform vec3 uLP, uCam;
out vec4 outC;
${COMMON}
void main() {
  if (!gl_FrontFacing) discard;
  vec2 s = texture(uWax, vUV).rg;
  float a = smoothstep(.3, .7, s.g) * uAlpha;
  if (a < .003) discard;
  float hL = texture(uWax, vUV - vec2(uTxS, 0.)).r, hR = texture(uWax, vUV + vec2(uTxS, 0.)).r;
  float hU = texture(uWax, vUV - vec2(0., uTxS)).r, hD = texture(uWax, vUV + vec2(0., uTxS)).r;
  vec3 N = normalize(uRot * normalize(vec3(-(hR - hL) * uSlope, -(hU - hD) * uSlope, 1.)));
  vec3 L = normalize(uLP - vW), V = normalize(uCam - vW), H = normalize(L + V);
  float ndl = dot(N, L), ndh = clamp(dot(N, H), 0., 1.);
  float spot = 1.3 / (1. + pow(length(uLP - vW) / 1000., 2.));
  vec3 wax = vec3(.56, .26, .055);
  vec3 c = wax * (.1 + .95 * clamp((ndl + .3) / 1.3, 0., 1.)) * spot;
  c += vec3(1., .86, .6) * (pow(ndh, 70.) * 1.7 + pow(ndh, 12.) * .2) * spot;
  c *= .5 + .5 * smoothstep(.18, .56, s.r);
  c += vec3(1., .66, .3) * uHot * (.2 + .25 * s.r);
  outC = vec4(tone(c), a);
}`;
const VS_BG = `#version 300 es
layout(location = 0) in vec2 aPos;
uniform vec2 uView;
out vec2 vP;
void main() { vP = aPos * uView * .5; gl_Position = vec4(aPos, 0., 1.); }`;
const FS_BG = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec2 uView;
uniform float uEW, uEH, uZoom, uLight, uT;
out vec4 outC;
${COMMON}
void main() {
  vec2 p = vP / uZoom, qd = abs(p) - vec2(uEW, uEH);
  float inside = 1. - step(0., max(qd.x, qd.y));
  vec2 vv = vP / (uView * .5);
  vec3 warm = vec3(1., .6, .28);
  vec3 bg = vec3(.011, .0008, .002) * (1.25 - .6 * dot(vv, vv));
  bg *= 1. - .6 * exp(-length(max(qd, 0.)) / 40.);
  float d = length(p) / uEH, a = atan(p.y, p.x), lt = uLight;
  float rays = fbm(vec2(cos(a), sin(a)) * 2.6 + vec2(uT * .12, -uT * .09));
  rays = pow(clamp(rays * 1.4 - .25, 0., 1.), 2.);
  float silk = .85 + .3 * noise(p * vec2(.02, .3));
  vec3 inner = vec3(.12, .011, .02) * silk * (.3 + lt) * (1.2 - .5 * clamp(d, 0., 1.));
  inner += warm * exp(-d * d * 6. / max(lt, .01)) * lt * 1.6;
  inner += warm * rays * exp(-d * 1.4) * lt * .9;
  vec3 c = mix(bg, inner, inside);
  c += warm * exp(-d * d / max(lt * .35, .01)) * smoothstep(1.2, 2.8, lt) * .9 * (1. - inside);
  outC = vec4(tone(c), 1.);
}`;
const VS_PT = `#version 300 es
layout(location = 0) in vec4 aS; // angle, speed, size, delay
uniform float uPT, uT, uZoom, uDpr, uEH, uSealR;
uniform vec2 uView;
out float vA;
void main() {
  float t = uPT - aS.w, tp = max(t, 0.);
  float life = 1.7 + aS.y * 1.5, k = clamp(t / life, 0., 1.);
  float dir = fract(aS.x * 3.7) > .5 ? 1. : -1.;
  float ang = aS.x + dir * tp * (.45 + aS.y * .6);
  float rad = uSealR * .85 + uEH * (.2 + aS.y * .95) * (1. - exp(-tp * 1.3));
  vec2 p = vec2(cos(ang), sin(ang)) * rad + vec2(0., tp * (14. + 26. * aS.z));
  gl_Position = vec4(p * uZoom / (uView * .5), 0., 1.);
  gl_PointSize = (2. + aS.z * 7.) * uDpr;
  float tw = .55 + .45 * sin(uT * (4. + aS.z * 6.) + aS.x * 11.);
  vA = step(0., t) * smoothstep(0., .2, t) * (1. - smoothstep(.55, 1., k)) * tw;
}`;
const FS_PT = `#version 300 es
precision mediump float;
in float vA;
out vec4 outC;
void main() {
  vec2 d = gl_PointCoord - .5;
  float r2 = dot(d, d) * 4.;
  float g = exp(-r2 * 3.5) * .55 + exp(-r2 * 28.);
  float star = (max(0., 1. - abs(d.x) * 14.) * max(0., 1. - abs(d.y) * 2.2) + max(0., 1. - abs(d.y) * 14.) * max(0., 1. - abs(d.x) * 2.2)) * .5;
  outC = vec4(vec3(1., .8, .48) * (g + star) * vA, 1.);
}`;

/* ---------------- WebGL plumbing ---------------- */
function prog(vs, fs) {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const a = gl.getActiveUniform(p, i);
    u[a.name] = { loc: gl.getUniformLocation(p, a.name), type: a.type };
  }
  return {
    use() { gl.useProgram(p); return this; },
    set(vals) {
      for (const k in vals) {
        const x = u[k], v = vals[k];
        if (!x) continue;
        if (x.type === gl.FLOAT) gl.uniform1f(x.loc, v);
        else if (x.type === gl.FLOAT_VEC2) gl.uniform2fv(x.loc, v);
        else if (x.type === gl.FLOAT_VEC3) gl.uniform3fv(x.loc, v);
        else if (x.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(x.loc, false, v);
        else gl.uniform1i(x.loc, v);
      }
      return this;
    }
  };
}
function upload(t, w, h, data, internal, format) {
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.FLOAT, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
const rotM = (axis, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return axis === 0 ? [1, 0, 0, 0, c, s, 0, -s, c] : [c, 0, -s, 0, 1, 0, s, 0, c];
};
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const eo = x => 1 - (1 - x) ** 3, ei = x => x * x * x;
const eio = x => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const back = x => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;

let BG, FL, SE, PT, vao, vaoPts, texH, texHB, texSeal, surf = null;
const NP = 150;
// flaps in drawing order: the sides lie under the bottom flap, the top flap over everything
const FLAPS = [
  { id: 0, first: 6, axis: 1, hx: -1, hy: 0, ang: s => -s.side },
  { id: 1, first: 9, axis: 1, hx: 1, hy: 0, ang: s => s.side },
  { id: 2, first: 3, axis: 0, hx: 0, hy: -1, ang: s => s.bot },
  { id: 3, first: 0, axis: 0, hx: 0, hy: 1, ang: s => -s.top }
];
function buildAndUpload() {
  surf = buildSurface(ew, eh, S);
  upload(texH, surf.W, surf.H, surf.h, gl.R16F, gl.RED);
  upload(texHB, surf.bW, surf.bH, surf.hb, gl.R16F, gl.RED);
  surf.h = surf.hb = null;
}
try {
  measure();
  BG = prog(VS_BG, FS_BG); FL = prog(VS_GEO, FS_FLAP); SE = prog(VS_GEO, FS_SEAL); PT = prog(VS_PT, FS_PT);
  vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0,      // top
    -1, -1, 0, 0, 1, -1, 0, 0, 0, 0, 0, 0,    // bottom
    -1, 1, 0, 0, -1, -1, 0, 0, 0, 0, 0, 0,    // left
    1, -1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0,      // right
    -1, -1, 0, 1, 1, -1, 1, 1, 1, 1, 1, 0,    // unit quad (seal, backdrop)
    -1, -1, 0, 1, 1, 1, 1, 0, -1, 1, 0, 0
  ]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
  const rnd = rng(9), pts = new Float32Array(NP * 4);
  for (let i = 0; i < NP; i++) {
    const early = i < 55;
    pts.set([rnd() * 6.2832, rnd(), rnd() ** 1.6, early ? 0.03 + rnd() * 0.3 : 1.05 + rnd() * 1.6], i * 4);
  }
  vaoPts = gl.createVertexArray(); gl.bindVertexArray(vaoPts);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  texH = gl.createTexture(); texHB = gl.createTexture(); texSeal = gl.createTexture();
  buildAndUpload();
} catch (err) {
  console.error(err);
  skip();
  return;
}

/* ---------------- the timeline ---------------- */
let tStart = performance.now(), tOpen = -1, sealAt = -1, raf = 0, alive = true, finished = false;
let gx = 0, gy = 0, tx = 0, ty = 0;
function timeline(t, o) {
  const s = { expo: 1.55 * eo(seg(t, 0, 1.6)), pipe: eio(seg(t, 0.35, 2.0)) };
  const sa = sealAt < 0 ? 1e9 : sealAt;
  s.sealA = seg(t, sa, sa + 0.45);
  s.sealS = 1 + 0.22 * (1 - back(seg(t, sa, sa + 0.8)));
  let halo = reduce ? 0 : seg(t, 2.2, 3.0) * (0.5 - 0.5 * Math.cos((t - 2.2) * 2.4));
  const gp = (t - 1.8) % 5.5;
  s.glint = !reduce && o < 0 && t > 1.8 && gp < 1.7 ? -1.7 + (gp / 1.7) * 3.4 : -9;
  let glow = 0, front = 0, hot = 0, press = 1, top = 0, bot = 0, side = 0, light = 0, zoom = 1;
  if (o >= 0) {
    glow = eo(seg(o, 0.1, 1.0));
    front = 1.6 * eo(seg(o, 0.1, 1.6));
    hot = Math.sin(Math.PI * seg(o, 0, 0.55));
    press = 1 - 0.05 * Math.sin(Math.PI * seg(o, 0, 0.32));
    top = 2.96 * eio(seg(o, 1.0, 2.3));
    bot = 2.7 * eio(seg(o, 1.75, 2.85));
    side = 2.2 * eio(seg(o, 2.0, 3.15));
    light = 0.45 * ei(seg(o, 1.1, 2.1)) + 0.9 * eio(seg(o, 2.05, 2.95)) + 1.8 * ei(seg(o, 2.85, 3.45));
    zoom = 1 - 0.13 * eio(seg(o, 0.55, 1.9)) + 0.33 * ei(seg(o, 2.0, 3.4)); // pull back to watch it open, then fly into the light
    halo *= 1 - seg(o, 0, 0.35);
  }
  Object.assign(s, { glow, front, hot, press, top, bot, side, light, zoom, halo, pt: o });
  s.shT = 1 - seg(top, 0, 0.5);
  s.shB = 1 - seg(bot, 0, 0.5);
  s.sealSh = s.sealA * (1 - seg(top, 0, 0.35));
  return s;
}
function render(s, t) {
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(vao);
  const view = [vw, vh], cam = [0, 0, D];
  const drift = reduce ? 0 : 1;
  const lp = [ew * (-0.5 + Math.sin(t * 0.31) * 0.32 * drift + tx * 0.5), eh * (0.5 + Math.cos(t * 0.23) * 0.16 * drift - ty * 0.35), eh * 1.45];
  BG.use().set({ uView: view, uEW: ew, uEH: eh, uZoom: s.zoom, uLight: s.light, uT: t, uExpo: s.expo });
  gl.drawArrays(gl.TRIANGLES, 12, 6);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texH);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texHB);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texSeal);
  FL.use().set({
    uView: view, uD: D, uZoom: s.zoom, uScale: [ew, eh], uOff: [0, 0], uLift: 0,
    uH: 0, uHB: 1, uTx: [1 / surf.W, 1 / surf.H], uTexS: surf.W / (2 * ew), uEW: ew, uEH: eh, uT: t, uExpo: s.expo,
    uLP: lp, uCam: cam, uGlow: s.glow, uFront: s.front, uGlint: s.glint, uLight: s.light, uPipe: s.pipe,
    uShT: s.shT, uShB: s.shB, uSeal: s.sealSh, uSealR: sealR, uHalo: s.halo
  });
  for (const f of FLAPS) {
    const a = f.ang(s);
    FL.set({ uHinge: [f.hx * ew, f.hy * eh], uAxis: f.axis, uAng: a, uRot: rotM(f.axis, a), uFlap: f.id });
    gl.drawArrays(gl.TRIANGLES, f.first, 3);
  }
  gl.enable(gl.BLEND);
  if (s.sealA > 0) {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const k = sealR * 1.28 * s.sealS * s.press;
    SE.use().set({
      uView: view, uD: D, uZoom: s.zoom, uScale: [k, k], uOff: [0, 0], uLift: 2, uHinge: [0, eh], uAxis: 0,
      uAng: -s.top, uRot: rotM(0, -s.top), uWax: 2, uTxS: 1 / 512, uSlope: (sealR * 0.16) / ((4 * k) / 512),
      uLP: lp, uCam: cam, uAlpha: s.sealA, uHot: s.hot, uExpo: s.expo
    });
    gl.drawArrays(gl.TRIANGLES, 12, 6);
  }
  if (s.pt >= 0) {
    gl.blendFunc(gl.ONE, gl.ONE);
    PT.use().set({ uPT: s.pt, uT: t, uZoom: s.zoom, uDpr: dpr, uEH: eh, uSealR: sealR, uView: view });
    gl.bindVertexArray(vaoPts);
    gl.drawArrays(gl.POINTS, 0, NP);
  }
}
function frame(now) {
  if (!alive) return;
  raf = requestAnimationFrame(frame);
  const t = (now - tStart) / 1000, o = tOpen < 0 ? -1 : (now - tOpen) / 1000;
  tx += (gx - tx) * 0.04; ty += (gy - ty) * 0.04;
  if (o >= 2.9) root.classList.add("flashing");
  if (o >= 3.4 && !finished) { finished = true; root.classList.add("done"); opened(); setTimeout(cleanup, 1200); }
  render(timeline(t, o), t);
}
function cleanup() {
  alive = false;
  cancelAnimationFrame(raf);
  removeEventListener("deviceorientation", onTilt);
  removeEventListener("resize", onResize);
  const lose = gl.getExtension("WEBGL_lose_context");
  root.remove();
  if (lose) lose.loseContext();
}

/* ---------------- interaction ---------------- */
function open() {
  if (tOpen >= 0) return;
  tOpen = performance.now();
  root.classList.add("opening");
  tapBtn.blur();
  if (reduce) { finished = true; root.classList.add("done"); opened(); setTimeout(cleanup, 1200); }
}
tapBtn.addEventListener("click", open);
root.addEventListener("pointermove", e => { gx = (e.clientX / vw) * 2 - 1; gy = (e.clientY / vh) * 2 - 1; });
function onTilt(e) { // the light follows the phone's tilt
  if (e.gamma == null || e.beta == null) return;
  gx = Math.max(-1, Math.min(1, e.gamma / 25));
  gy = Math.max(-1, Math.min(1, (e.beta - 50) / 25));
}
addEventListener("deviceorientation", onTilt);
canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); if (alive) { alive = false; skip(); } });
let rzT;
function onResize() {
  clearTimeout(rzT);
  rzT = setTimeout(() => {
    if (!alive) return;
    measure();
    if (tOpen < 0) buildAndUpload();
  }, 180);
}
addEventListener("resize", onResize);
if (params.has("demo")) setTimeout(open, Number(params.get("demo")) || 2800);

tStart = performance.now();
raf = requestAnimationFrame(frame);
buildSeal().then(data => {
  if (!alive) return;
  upload(texSeal, 512, 512, data, gl.RG16F, gl.RG);
  sealAt = Math.max(0.9, (performance.now() - tStart) / 1000);
}).catch(err => console.error(err));
})();
