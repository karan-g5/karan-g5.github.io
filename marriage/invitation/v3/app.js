/* Karan & Pooja · v3 invitation — behaviour (details live in index.html) */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const parseDate = iso => (iso ? new Date(iso + "T00:00:00") : null);
const fmt = (d, o) => d.toLocaleDateString("en-GB", o);
const f1 = n => n.toFixed(1);

/* ---------------- Fill in the details ---------------- */
$("groom-name").textContent = CONFIG.groom;
$("bride-name").textContent = CONFIG.bride;
$("groom-parents").textContent = CONFIG.groomParents;
$("bride-parents").textContent = CONFIG.brideParents;
$("families").textContent = CONFIG.families;
$("sign").textContent = `${CONFIG.groom} & ${CONFIG.bride}`;
$("wedding-venue").textContent = CONFIG.venue;
const WD = parseDate(CONFIG.weddingDate);
if (WD) {
  $("wedding-when").innerHTML = esc(fmt(WD, { weekday: "long", day: "numeric", month: "long", year: "numeric" })) +
    (CONFIG.weddingTime ? `<small>${esc(CONFIG.weddingTime)}</small>` : "");
  $("sd-day").textContent = fmt(WD, { weekday: "long" });
  $("sd-date").textContent = WD.getDate();
  $("sd-month").textContent = fmt(WD, { month: "long" });
  $("sd-year").textContent = WD.getFullYear();
  document.querySelector(".foot .label").textContent =
    [WD.getDate(), WD.getMonth() + 1, WD.getFullYear()].map(n => String(n).padStart(2, "0")).join(" · ");
}
if (CONFIG.whatsapp) {
  const b = $("bless");
  b.hidden = false;
  b.href = `https://wa.me/${CONFIG.whatsapp.replace(/\D/g, "")}?text=` +
    encodeURIComponent(`Congratulations ${CONFIG.groom} & ${CONFIG.bride}! Sending you our love and blessings.`);
}

/* ---------------- Drawing helpers (all original artwork) ---------------- */
const P = (cx, cy, a, r) => `${f1(cx + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)}`;
const circ = (cx, cy, r) => `M${f1(cx - r)} ${f1(cy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
function petal(cx, cy, a, hw, rIn, rOut) {
  return `<path d="M${P(cx, cy, a - hw, rIn)} C${P(cx, cy, a - hw * 1.3, rOut * 1.05)} ${P(cx, cy, a + hw * 1.3, rOut * 1.05)} ${P(cx, cy, a + hw, rIn)} Z"/>`;
}
function rose(cx, cy, r, rot = 0) {
  let s = "";
  for (let i = 0; i < 6; i++) s += petal(cx, cy, rot + (i * Math.PI) / 3, Math.PI / 6.2, r * 0.3, r);
  for (let i = 0; i < 5; i++) s += petal(cx, cy, rot + 0.5 + (i * 2 * Math.PI) / 5, Math.PI / 5.4, r * 0.2, r * 0.72);
  for (let i = 0; i < 4; i++) s += petal(cx, cy, rot + 1.1 + (i * Math.PI) / 2, Math.PI / 4.6, r * 0.1, r * 0.46);
  return s + `<path d="M${f1(cx - r * 0.16)} ${f1(cy + r * 0.04)} C${f1(cx - r * 0.14)} ${f1(cy - r * 0.2)} ${f1(cx + r * 0.17)} ${f1(cy - r * 0.18)} ${f1(cx + r * 0.14)} ${f1(cy + r * 0.03)} C${f1(cx + r * 0.1)} ${f1(cy + r * 0.17)} ${f1(cx - r * 0.07)} ${f1(cy + r * 0.14)} ${f1(cx - r * 0.02)} ${f1(cy)}"/>`;
}
function leaf(x, y, len, deg, w = len * 0.32) {
  return `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(deg)})" d="M0 0C${f1(len * 0.3)} ${f1(-w)} ${f1(len * 0.75)} ${f1(-w * 0.9)} ${f1(len)} 0C${f1(len * 0.75)} ${f1(w * 0.9)} ${f1(len * 0.3)} ${f1(w)} 0 0ZM${f1(len * 0.08)} 0Q${f1(len * 0.5)} ${f1(-w * 0.14)} ${f1(len * 0.9)} 0"/>`;
}
/* Hanging jhumka-style ornament: chain, rosette, gold dome, pearl strands */
function jhumka(L) {
  const cx = 23, ry = L + 12, top = ry + 10, rim = top + 30;
  let s = `<svg viewBox="0 0 46 ${L + 104}" width="46" height="${L + 104}">`;
  s += `<line x1="${cx}" y1="0" x2="${cx}" y2="${L}" stroke="#c39443" stroke-width="1.4" stroke-dasharray="4 3" />`;
  for (let y = 12; y < L; y += 22) s += `<circle cx="${cx}" cy="${y}" r="2.3" fill="url(#g-pearl)" />`;
  for (let i = 0; i < 8; i++) s += `<ellipse cx="${cx}" cy="${ry - 7}" rx="3.3" ry="7" fill="url(#g-gold)" transform="rotate(${i * 45} ${cx} ${ry})" />`;
  s += `<circle cx="${cx}" cy="${ry}" r="4" fill="#8e2232" stroke="#e9cd8c" stroke-width="1" />`;
  s += `<path d="M${cx - 18} ${rim}C${cx - 18} ${top + 4} ${cx - 6} ${top} ${cx} ${top}C${cx + 6} ${top} ${cx + 18} ${top + 4} ${cx + 18} ${rim}Z" fill="url(#g-gold)" stroke="#8e6224" stroke-width=".8" />`;
  s += `<path d="M${cx - 12} ${rim - 7}Q${cx} ${rim - 15} ${cx + 12} ${rim - 7}M${cx - 8} ${rim - 15}Q${cx} ${rim - 20} ${cx + 8} ${rim - 15}" fill="none" stroke="#8e6224" stroke-width=".8" />`;
  s += `<rect x="${cx - 20}" y="${rim}" width="40" height="3.6" rx="1.8" fill="#d8b15f" />`;
  [2, 3, 4, 3, 2].forEach((n, i) => { for (let k = 0; k < n; k++) s += `<circle cx="${cx - 16 + i * 8}" cy="${rim + 9 + k * 7}" r="2.7" fill="url(#g-pearl)" />`; });
  s += `<path d="M${cx} ${rim + 38}q5 7 0 12q-5 -5 0 -12z" fill="#7a1424" stroke="#d8b15f" stroke-width=".8" />`;
  return s + "</svg>";
}

/* Line-art pieces: strokes draw themselves when revealed */
let li = 0;
const L = (d, cls = "") => `<path class="art-line ${cls}" pathLength="1" style="--i:${li++}" d="${d}" />`;
const F = (d, fill, op = 1) => `<path class="art-fill" d="${d}" fill="${fill}" fill-opacity="${op}" />`;
function scallop(cx, cy, r, n = 10) {
  let d = `M${P(cx, cy, 0, r * 0.82)}`;
  for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, b = ((i + 1) * 2 * Math.PI) / n; d += ` Q${P(cx, cy, (a + b) / 2, r * 1.18)} ${P(cx, cy, b, r * 0.82)}`; }
  return d + "Z";
}

function ganeshaSVG() {
  li = 0;
  return [
    L("M74 66L78 44C86 36 94 32 100 22C106 32 114 36 122 44L126 66"),
    L("M72 68Q100 60 128 68"), L("M86 57Q100 51 114 57"), L(circ(100, 43, 3)), L("M100 22L100 13"), L(circ(100, 9.5, 2.6)),
    L("M74 72C52 60 30 72 28 96C26 118 42 134 62 128C68 126 72 122 74 116"),
    L("M126 72C148 60 170 72 172 96C174 118 158 134 138 128C132 126 128 122 126 116"),
    L("M66 84C52 80 42 90 42 104C42 114 50 120 58 118"), L("M134 84C148 80 158 90 158 104C158 114 150 120 142 118"),
    L("M74 70C72 92 76 112 88 126"), L("M126 70C128 92 124 112 112 126"),
    L("M82 92C86 87 92 87 95 92"), L("M105 92C108 87 114 87 118 92"),
    L("M100 70L100 82"), L("M95 72C96 80 104 80 105 72"),
    L("M88 126C84 146 86 164 96 176C106 188 124 190 134 180C142 172 140 160 130 158C124 157 120 162 123 167", "thick"),
    L("M112 126C112 142 112 154 118 162C121 166 125 168 128 166", "thick"),
    L("M90 142Q100 146 110 140"), L("M92 156Q101 161 112 154"),
    L("M112 127C122 132 126 142 122 152C118 146 115 138 110 134"), L("M88 127C82 130 80 136 82 140C85 137 87 134 90 133"),
    F(circ(88.5, 93.5, 1.6), "#a87a2e"), F(circ(111.5, 93.5, 1.6), "#a87a2e"), F(circ(100, 87.5, 2.2), "#9a3040")
  ].join("");
}
function mandalaSVG() {
  let s = `<g fill="none" stroke="#b8893a" stroke-width=".8"><circle r="96" stroke-opacity=".45" /><circle r="62" stroke-opacity=".55" />`;
  s += `<circle r="88" stroke-width="1.8" stroke-dasharray=".1 5.5" stroke-linecap="round" />`;
  for (let i = 0; i < 16; i++) s += `<path d="M0 -64C10 -74 10 -82 0 -88C-10 -82 -10 -74 0 -64Z" transform="rotate(${i * 22.5})" />`;
  for (let i = 0; i < 16; i++) s += `<path d="M0 -66C5 -72 5 -76 0 -80" stroke-opacity=".5" transform="rotate(${i * 22.5 + 11.25})" />`;
  return s + "</g>";
}
function kalashSVG() {
  return `<svg viewBox="0 0 84 76" aria-hidden="true">
    <path d="M26 46C16 56 20 70 42 72C64 70 68 56 58 46Z" fill="url(#g-gold)" stroke="#8e6224" stroke-width=".8" />
    <path d="M33 39H51V46H33Z" fill="url(#g-gold)" stroke="#8e6224" stroke-width=".8" />
    <path d="M42 12C50 12 54 20 54 28C54 34 49 38 42 38C35 38 30 34 30 28C30 20 34 12 42 12Z" fill="#8e6224" stroke="#e6bf72" stroke-width=".8" />
    <g fill="url(#g-gold)" stroke="#8e6224" stroke-width=".8">${leaf(42, 38, 30, -168, 7)}${leaf(42, 38, 28, -145, 7)}${leaf(42, 38, 30, -12, 7)}${leaf(42, 38, 28, -35, 7)}</g>
    <path d="M24 56Q42 62 60 56" fill="none" stroke="#7a5320" stroke-width="1" />
    <circle cx="42" cy="61" r="2.4" fill="#7a1424" />
  </svg>`;
}
function crownSVG() {
  return `<svg viewBox="0 0 180 64" aria-hidden="true"><g fill="url(#g-gold)" fill-opacity=".9" stroke="#8e6224" stroke-width=".7">
    ${leaf(90, 40, 46, -170, 9)}${leaf(90, 40, 46, -10, 9)}${leaf(90, 40, 34, -150, 8)}${leaf(90, 40, 34, -30, 8)}
    ${rose(62, 40, 11, 0.3)}${rose(118, 40, 11, 1.1)}${rose(90, 34, 17, 0.8)}</g>
    <g fill="url(#g-pearl)">${[30, 44, 136, 150].map(x => `<circle cx="${x}" cy="${44 + (x % 3)}" r="2.6" />`).join("")}</g></svg>`;
}

const ART = {
  haldi: () => (li = 0, `<svg viewBox="0 0 132 112">
    ${F("M22 64C24 88 44 100 66 100C88 100 108 88 110 64Z", "url(#g-gold)", 0.22)}
    ${F("M34 62C40 46 54 40 66 40C78 40 92 46 98 62Z", "#e9b44c", 0.55)}
    ${L("M22 64C24 88 44 100 66 100C88 100 108 88 110 64")}${L("M22 64C22 58 44 56 66 56C88 56 110 58 110 64C110 70 88 72 66 72C44 72 22 70 22 64")}
    ${L("M34 62C40 46 54 40 66 40C78 40 92 46 98 62")}${L("M50 100L48 106H84L82 100")}
    ${L(scallop(34, 46, 9))}${L(circ(34, 46, 3))}${L(scallop(100, 50, 8))}${L(circ(100, 50, 2.6))}
    ${L("M92 34C100 22 114 20 122 24C116 34 104 38 92 34ZM92 34L120 24")}
    ${L("M40 80Q66 90 92 80")}</svg>`),
  mehendi: () => (li = 0, `<svg viewBox="0 0 132 112">
    ${F("M62 14C50 26 30 42 30 66C30 88 44 102 62 102C80 102 92 88 90 70C88 54 76 46 70 36C67 30 68 22 74 20Z", "url(#g-gold)", 0.2)}
    ${L("M74 20C68 22 67 30 70 36C76 46 88 54 90 70C92 88 80 102 62 102C44 102 30 88 30 66C30 42 50 26 62 14")}
    ${L("M62 26C52 36 40 50 40 68C40 84 50 93 62 93C74 93 82 84 81 72C80 60 70 54 64 44")}
    ${L(scallop(61, 72, 8, 8))}${L(circ(61, 72, 2.6))}
    ${L("M47 54Q54 50 56 44M50 86Q44 82 44 76M76 86Q80 82 80 77")}
    ${L("M98 14L118 72L106 76Z")}${L("M102 26L110 24M104 38L113 35M107 50L116 47")}${L("M112 76C112 88 100 94 92 88")}</svg>`),
  sangeet: () => (li = 0, `<svg viewBox="0 0 132 112">
    ${F("M30 44C50 36 82 36 102 44V86C82 94 50 94 30 86Z", "url(#g-gold)", 0.2)}
    ${L("M30 42C20 42 18 86 30 86C40 86 40 42 30 42")}${L("M102 42C92 42 92 86 102 86C112 86 112 42 102 42")}
    ${L("M30 42C50 34 82 34 102 42")}${L("M30 86C50 94 82 94 102 86")}
    ${L("M36 44L46 89L56 40L66 91L76 40L86 89L96 44")}
    ${L("M58 26V8L80 3V21")}${L("M52 27C52 23 58 22 59 25C60 29 53 31 52 27ZM74 22C74 18 80 17 81 20C82 24 75 26 74 22")}
    ${L("M22 18L24 12L26 18L32 20L26 22L24 28L22 22L16 20Z")}</svg>`),
  wedding: () => (li = 0, `<svg viewBox="0 0 132 112">
    ${F("M66 94C57 86 59 75 66 66C66 74 72 77 72 83C74 79 75 74 72 70C81 78 79 91 66 94Z", "#f2b45a", 0.85)}
    ${F("M46 106L51 94H81L86 106Z", "url(#g-gold)", 0.3)}
    ${L("M28 106V52M104 106V52")}${L("M22 106H34M98 106H110")}${L("M18 52H114")}
    ${L("M22 50C30 30 50 22 66 10C82 22 102 30 110 50")}${L(circ(66, 7, 3))}
    ${L("M28 58Q37 68 47 58Q56 68 66 58Q76 68 85 58Q94 68 104 58")}
    ${L("M40 52V66M92 52V66")}${L(circ(40, 69, 2.5))}${L(circ(92, 69, 2.5))}
    ${L("M46 106L51 94H81L86 106")}${L("M66 94C57 86 59 75 66 66C66 74 72 77 72 83C74 79 75 74 72 70C81 78 79 91 66 94")}</svg>`)
};

/* ---------------- Render the static artwork ---------------- */
$("ganesha").innerHTML = ganeshaSVG();
$("mandala").innerHTML = mandalaSVG();
$("apex").innerHTML = kalashSVG();
$("cd-crown").innerHTML = crownSVG();

const hangs = innerWidth > 900
  ? [[5, 46], [14, 104], [27, 64], [73, 64], [86, 104], [95, 46]]
  : [[7, 34], [21, 88], [79, 88], [93, 34]];
$("hangings").innerHTML = hangs.map(([x, len], i) =>
  `<div class="jhumka" style="left:calc(${x}% - 23px);--d:${(0.1 + i * 0.12).toFixed(2)}s">${jhumka(len)}</div>`).join("");

const DAY = { weekday: "long" }, DATE = { day: "numeric", month: "long", year: "numeric" };
$("events").innerHTML = EVENTS.map(e => {
  const d = parseDate(e.date);
  return `<article class="event reveal">
    <div class="event-art">${(ART[e.art] || ART.wedding)()}</div>
    <h3 class="title">${esc(e.name)}</h3>
    ${e.sub ? `<p class="label ev-sub">${esc(e.sub)}</p>` : ""}
    <div class="ev-sep"></div>
    ${d ? `<p class="ev-day">${esc(fmt(d, DAY))}</p><p class="ev-date">${esc(fmt(d, DATE))}</p>` : `<p class="ev-tbd">Date to be announced</p>`}
    ${e.time ? `<p class="ev-time">${esc(e.time)}</p>` : ""}
    ${e.venue ? `<p class="ev-venue">${esc(e.venue)}</p>` : ""}
    ${e.address ? `<p class="ev-addr">${esc(e.address)}</p>` : ""}
    ${e.dress ? `<p class="ev-dress"><span class="label">Dress code</span>${esc(e.dress)}</p>` : ""}
    ${e.map ? `<a class="pill" href="${esc(e.map)}" target="_blank" rel="noopener">View on map</a>` : ""}
  </article>`;
}).join("");

const opening = $("opening");

/* ---------------- Auto-scroll ---------------- */
const AutoScroll = (() => {
  const btn = $("auto");
  let on = false, pos = 0, last = 0;
  function step(t) {
    if (!on) return;
    const dt = Math.min(64, t - last); last = t;
    if (Math.abs(scrollY - pos) > 4) pos = scrollY; // the guest nudged it: carry on from there
    pos += dt * 0.048;
    scrollTo(0, pos);
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return stop();
    requestAnimationFrame(step);
  }
  function start() { on = true; pos = scrollY; btn.setAttribute("aria-pressed", "true"); requestAnimationFrame(t => { last = t; step(t); }); }
  function stop() { on = false; btn.setAttribute("aria-pressed", "false"); }
  btn.addEventListener("click", () => (on ? stop() : start()));
  ["wheel", "touchstart", "keydown"].forEach(ev => addEventListener(ev, e => {
    if (on && !(e.target.closest && e.target.closest("#auto"))) stop();
  }, { passive: true }));
  return { stop };
})();

/* ---------------- Falling blush petals and gold dust ---------------- */
const Petals = (() => {
  const cv = $("petals"), ctx = cv.getContext("2d");
  let W = 0, H = 0, items = [], running = false, last = 0;
  const shades = [["#f2c6bf", "#d9928b"], ["#f6d8d1", "#e4aaa2"], ["#ecb8af", "#cf8179"], ["#f8e3cf", "#e6bf98"]];
  function resize() { const dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function make(burst) {
    const gold = Math.random() < 0.4;
    return {
      x: Math.random() * W, y: burst ? -Math.random() * H * 0.7 - 20 : Math.random() * H,
      s: gold ? 1.2 + Math.random() * 2 : 6 + Math.random() * 7,
      vy: (gold ? 0.25 : 0.45) + Math.random() * 0.6 + (burst ? 1.6 : 0), vx: -0.3 + Math.random() * 0.6,
      a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.03, f: Math.random() * 6.28, vf: 0.02 + Math.random() * 0.03,
      gold, c: shades[(Math.random() * shades.length) | 0], burst
    };
  }
  function draw(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    if (p.gold) {
      ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(p.f)); ctx.fillStyle = "#d1a654";
      ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 6.283); ctx.fill();
    } else {
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.f))); // flutter as it turns
      const g = ctx.createLinearGradient(-p.s, 0, p.s, 0); g.addColorStop(0, p.c[0]); g.addColorStop(1, p.c[1]);
      ctx.globalAlpha = 0.85; ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, -p.s);
      ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.6, p.s * 0.8, p.s * 0.7, 0, p.s);
      ctx.bezierCurveTo(-p.s * 0.8, p.s * 0.7, -p.s * 0.9, -p.s * 0.6, 0, -p.s); ctx.fill();
    }
    ctx.restore();
  }
  function tick(t) {
    if (!running) return;
    const dt = Math.min(3, (t - last) / 16.7 || 1); last = t;
    ctx.clearRect(0, 0, W, H);
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i];
      p.f += p.vf * dt; p.a += p.va * dt; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.f) * 0.4) * dt;
      if (p.burst && p.vy > 1.8) p.vy *= 0.994;
      if (p.y > H + 24) { if (p.burst) { items.splice(i, 1); continue; } Object.assign(p, make(false), { y: -20 }); }
      draw(p);
    }
    requestAnimationFrame(tick);
  }
  const run = () => { running = true; requestAnimationFrame(t => { last = t; tick(t); }); };
  return {
    start(burst) {
      if (reduce) return;
      resize(); addEventListener("resize", resize);
      for (let i = 0, n = innerWidth < 600 ? 9 : 15; i < n; i++) items.push(make(false));
      if (burst) for (let i = 0; i < 26; i++) items.push(make(true));
      run();
      document.addEventListener("visibilitychange", () => { if (document.hidden) running = false; else if (!running) run(); });
    }
  };
})();

/* ---------------- Reveal as things scroll into view (staggered per batch) ---------------- */
function startReveals() {
  const io = new IntersectionObserver(entries => {
    const hits = entries.filter(e => e.isIntersecting).map(e => e.target)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    hits.forEach((t, i) => {
      const el = t._rev;
      el.style.transitionDelay = `${Math.min(i * 0.16, 1.4).toFixed(2)}s`;
      el.classList.add("in");
      io.unobserve(t);
      setTimeout(() => { el.style.transitionDelay = ""; }, 3200);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  // a fully clipped "handwriting" name never counts as visible, so watch its wrapper instead
  document.querySelectorAll(".reveal").forEach(el => {
    const t = el.classList.contains("write") ? el.parentElement : el;
    t._rev = el;
    io.observe(t);
  });
}

/* ---------------- Opening: opening.js plays the arches, then calls this ---------------- */
let opened = false;
function finishOpen() {
  if (opened) return;
  opened = true;
  document.body.classList.remove("locked");
  document.body.classList.add("opened");
  scrollTo(0, 0);
  startReveals();
  Petals.start(true);
}
window.inviteOpened = finishOpen;

/* ---------------- Save the date: scratch the gold heart ---------------- */
(() => {
  const box = $("scratch"), cv = $("scratch-canvas"), under = $("scratch-under"), frame = $("heart-frame");
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  let W = 0, H = 0, heart = null, samples = [], drawing = false, lastPt = null, moves = 0, done = false;
  const RAW = [];
  for (let i = 0; i <= 140; i++) {
    const t = (i / 140) * Math.PI * 2;
    RAW.push([16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
  }
  const bx = RAW.map(p => p[0]), by = RAW.map(p => p[1]);
  const minX = Math.min(...bx), maxX = Math.max(...bx), minY = Math.min(...by), maxY = Math.max(...by);
  const heartPts = (w, h, k = 1, o = 0) => RAW.map(([x, y]) => [
    o + w / 2 + ((x - minX) / (maxX - minX) * w - w / 2) * k,
    o + h / 2 + ((y - minY) / (maxY - minY) * h - h / 2) * k
  ]);
  const toD = pts => "M" + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L") + "Z";
  function star(x, y, r) {
    ctx.beginPath(); ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  }
  function paintFoil() {
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.clip(new Path2D(toD(heart)));
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#8e6224"); g.addColorStop(0.3, "#e6bf72"); g.addColorStop(0.5, "#fbecc6"); g.addColorStop(0.72, "#d4a24c"); g.addColorStop(1, "#8e6224");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 280; i++) { ctx.fillStyle = `rgba(255,255,255,${(Math.random() * 0.55).toFixed(2)})`; const s = Math.random() * 1.8; ctx.fillRect(Math.random() * W, Math.random() * H, s, s); }
    ctx.fillStyle = "rgba(255,250,235,.9)";
    for (let i = 0; i < 16; i++) star(Math.random() * W, Math.random() * H, 2 + Math.random() * 3.5);
    ctx.restore();
  }
  function layout() {
    const r = box.getBoundingClientRect();
    if (!r.width || (Math.abs(r.width - W) < 1 && heart)) return;
    W = r.width; H = r.height;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    heart = heartPts(W, H);
    under.style.clipPath = `path("${toD(heart)}")`;
    frame.setAttribute("viewBox", `0 0 ${W + 24} ${H + 24}`);
    frame.innerHTML =
      `<path d="${toD(heartPts(W + 16, H + 16, 1, 4))}" fill="none" stroke="url(#g-gold)" stroke-width="2.5" />` +
      `<path d="${toD(heartPts(W, H, 1, 12))}" fill="none" stroke="#c9a052" stroke-width="1" opacity=".7" />` +
      `<path d="${toD(heartPts(W, H, 0.93, 12))}" fill="none" stroke="#c9a052" stroke-width="2.4" stroke-dasharray=".1 7" stroke-linecap="round" opacity=".8" />`;
    const p2 = new Path2D(toD(heart));
    samples = [];
    for (let y = 6; y < H; y += 10) for (let x = 6; x < W; x += 10) if (ctx.isPointInPath(p2, x * dpr, y * dpr)) samples.push([x, y]);
    if (!done) paintFoil();
  }
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function scratch(p) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 36; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(...(lastPt || [p[0] - 0.1, p[1]])); ctx.lineTo(...p); ctx.stroke();
    lastPt = p;
    if (++moves % 8 === 0) check();
  }
  function check() {
    if (done || !samples.length) return;
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data, k = cv.width / W;
    let clear = 0;
    for (const [x, y] of samples) if (data[((Math.round(y * k) * cv.width + Math.round(x * k)) << 2) + 3] < 40) clear++;
    if (clear / samples.length > 0.45) reveal();
  }
  function reveal() {
    done = true;
    box.classList.add("revealed", "touched");
    if (reduce) return;
    const colors = ["#d8b15f", "#c39443", "#e9cd8c", "#e3a39a", "#c97b74"];
    for (let i = 0; i < 34; i++) {
      const b = document.createElement("span"), s = 8 + Math.random() * 10;
      b.className = "burst-bit";
      b.style.cssText = `width:${s}px;height:${s}px;margin:${-s / 2}px 0 0 ${-s / 2}px`;
      b.innerHTML = `<svg viewBox="0 0 20 18" width="${s}" height="${s}"><path d="M10 17C4 12 0 9 0 5A5 5 0 0 1 10 3a5 5 0 0 1 10 2c0 4-4 7-10 12z" fill="${colors[i % colors.length]}" /></svg>`;
      box.appendChild(b);
      const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 150;
      b.animate([
        { transform: "translate(0, 0) scale(.2)", opacity: 1 },
        { transform: `translate(${f1(Math.cos(a) * d)}px, ${f1(Math.sin(a) * d - 40)}px) rotate(${(Math.random() * 360) | 0}deg) scale(1)`, opacity: 0 }
      ], { duration: 1400 + Math.random() * 700, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" }).onfinish = () => b.remove();
    }
  }
  cv.addEventListener("pointerdown", e => {
    if (done) return;
    drawing = true; lastPt = null; box.classList.add("touched"); AutoScroll.stop();
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    scratch(pos(e));
  });
  cv.addEventListener("pointermove", e => { if (drawing) scratch(pos(e)); });
  ["pointerup", "pointercancel"].forEach(t => cv.addEventListener(t, () => { drawing = false; lastPt = null; check(); }));
  layout();
  addEventListener("resize", layout);
})();

/* ---------------- Countdown (India time) ---------------- */
(() => {
  if (!WD) return;
  const T = new Date(CONFIG.weddingDate + "T00:00:00+05:30");
  const els = ["cd-d", "cd-h", "cd-m", "cd-s"].map($);
  const pad = n => String(n).padStart(2, "0");
  function tick() {
    const s = Math.max(0, Math.floor((T - Date.now()) / 1000));
    const v = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].map(pad);
    els.forEach((el, i) => {
      if (el.textContent === v[i]) return;
      el.textContent = v[i];
      if (!reduce) { el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick"); }
    });
  }
  tick(); setInterval(tick, 1000);
})();

/* ---------------- Calendar, share, toast ---------------- */
function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200);
}
const pageURL = () => location.href.split("#")[0].split("?")[0];
$("add-cal").addEventListener("click", () => {
  if (!WD) return;
  const ymd = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const next = new Date(WD); next.setDate(next.getDate() + 1);
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Karan & Pooja//Wedding//EN", "BEGIN:VEVENT",
    `UID:wedding-${ymd(WD)}@karan-g5.github.io`,
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z",
    `DTSTART;VALUE=DATE:${ymd(WD)}`, `DTEND;VALUE=DATE:${ymd(next)}`,
    `SUMMARY:${CONFIG.groom} & ${CONFIG.bride}'s Wedding`,
    CONFIG.venue ? "LOCATION:" + CONFIG.venue.replace(/[,;\\]/g, "\\$&") : "",
    "DESCRIPTION:" + pageURL(),
    "END:VEVENT", "END:VCALENDAR"
  ].filter(Boolean).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `${CONFIG.groom}-${CONFIG.bride}-wedding.ics`.toLowerCase();
  document.body.appendChild(a); a.click(); a.remove();
});
$("share").addEventListener("click", async () => {
  const url = pageURL();
  try {
    if (navigator.share) await navigator.share({ title: document.title, text: `You're invited to the wedding of ${CONFIG.groom} & ${CONFIG.bride}`, url });
    else { await navigator.clipboard.writeText(url); toast("Link copied"); }
  } catch (_) { /* share sheet dismissed */ }
});

/* ?open skips the opening (handy for previews) */
const params = new URLSearchParams(location.search);
if (params.has("open")) { opening.remove(); finishOpen(); }
})();
