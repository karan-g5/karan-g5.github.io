/* Karan & Pooja · v4 — fills in the details, draws the artwork, opens the doors,
   reveals the sections as you scroll, runs the countdown and sends RSVPs on WhatsApp. */
(() => {
"use strict";
const C = typeof CONFIG !== "undefined" ? CONFIG : {};
const EV = typeof EVENTS !== "undefined" ? EVENTS : [];
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const params = new URLSearchParams(location.search);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const parseDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const longDate = d => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const dayDate = d => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
function parseTime(s) {
  const m = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i.exec(s || "");
  if (!m) return null;
  let h = +m[1];
  const mi = +(m[2] || 0), ap = (m[3] || "").toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  return h < 24 && mi < 60 ? { h, m: mi } : null;
}
const groom = C.groom || "", bride = C.bride || "";
const pair = `${esc(groom)} <i>&amp;</i> ${esc(bride)}`;
const wedding = parseDate(C.weddingDate);
const town = (C.city || "").split(",")[0].trim();

/* ---------------- words ---------------- */
document.title = `${groom} & ${bride} · Wedding Invitation`;
$(".dr-names").innerHTML = pair;
$(".dr-bless").textContent = C.blessing || "";
$(".hc-mono").innerHTML = `${esc(groom.charAt(0))}<span>${esc(bride.charAt(0))}</span>`;
$(".hc-names").innerHTML = pair;
$(".hc-date").textContent = wedding ? longDate(wedding) : "";
$(".hc-city").textContent = C.city || "";
$(".note-text").textContent = C.note || "";
$(".sign").innerHTML = pair;
$(".foot-names").innerHTML = pair;
$(".foot-date").textContent = wedding ? longDate(wedding) + (town ? ` · ${town}` : "") : "";
$(".note-art").innerHTML = Art.jasmine();
$(".foot-art").innerHTML = Art.jasmine();
$(".cd-art").innerHTML = Art.diya();

/* ---------------- celebrations ---------------- */
$("#celebrate").style.setProperty("--damask", Art.damask());
const groups = [];
for (const e of EV) {
  const key = parseDate(e.date) ? e.date : "";
  let g = groups.find(x => x.key === key);
  if (!g) groups.push((g = { key, d: parseDate(key), items: [] }));
  g.items.push(e);
}
$("#days").innerHTML = groups.map(g => {
  const n = g.items.length;
  const evs = g.items.map((e, i) =>
    `<div class="ev${n > 1 && n % 2 && i === n - 1 ? " full" : ""}"><div class="art">${Art.eventArt(e.art)}</div>` +
    `<h4>${esc(e.name)}</h4>${e.time ? `<p class="t">${esc(e.time)}</p>` : ""}${e.venue ? `<p class="v">${esc(e.venue)}</p>` : ""}</div>`).join("");
  const title = g.d ? dayDate(g.d) : n > 1 ? "Dates to be announced" : "Date to be announced";
  return `<article class="day rv"><div class="day-border"></div><h3>${title}</h3><div class="day-grid${n === 1 ? " one" : ""}">${evs}</div></article>`;
}).join("");
const dated = EV.map(e => parseDate(e.date)).filter(Boolean).sort((a, b) => a - b);
if (dated.length) {
  const a = dated[0], b = dated[dated.length - 1];
  $("#celebrate-dates").textContent = +a === +b ? longDate(a)
    : a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MONTHS[a.getMonth()]} ${a.getFullYear()}`
    : a.getFullYear() === b.getFullYear() ? `${a.getDate()} ${MONTHS[a.getMonth()]} – ${longDate(b)}` : `${longDate(a)} – ${longDate(b)}`;
}
const tz = $("#tz");
if (EV.some(e => e.time) || C.weddingTime) tz.textContent = town ? `All times are local to ${town}, IST.` : "All times are in Indian Standard Time (IST).";
else tz.remove();
function drawBorders() {
  for (const d of $$(".day")) {
    const w = d.offsetWidth, h = d.offsetHeight;
    if (!w || (d._w === w && d._h === h)) continue;
    d._w = w; d._h = h;
    d.querySelector(".day-border").innerHTML = Art.cardBorder(w, h);
  }
}
drawBorders();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawBorders);

/* ---------------- add to calendar ---------------- */
const time = parseTime(C.weddingTime);
const calBtn = $("#add-cal");
if (!wedding) calBtn.remove();
else calBtn.addEventListener("click", () => {
  const p2 = n => String(n).padStart(2, "0");
  const ymd = d => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
  const utc = d => `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}00Z`;
  const icsText = s => String(s).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
  let when;
  if (time) {
    const start = new Date(Date.UTC(wedding.getFullYear(), wedding.getMonth(), wedding.getDate(), time.h, time.m) - 5.5 * 36e5);
    when = [`DTSTART:${utc(start)}`, `DTEND:${utc(new Date(+start + 5 * 36e5))}`];
  } else {
    const next = new Date(wedding); next.setDate(next.getDate() + 1);
    when = [`DTSTART;VALUE=DATE:${ymd(wedding)}`, `DTEND;VALUE=DATE:${ymd(next)}`];
  }
  const where = [C.venue, C.city].filter(Boolean).join(", ");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Karan & Pooja//Wedding//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${ymd(wedding)}-${groom}-${bride}-wedding@invite`.replace(/\s+/g, ""), `DTSTAMP:${utc(new Date())}`, ...when,
    `SUMMARY:${icsText(`${groom} & ${bride}'s Wedding`)}`, where ? `LOCATION:${icsText(where)}` : "", `URL:${location.href.split(/[?#]/)[0]}`,
    "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `${groom}-${bride}-wedding.ics`.toLowerCase();
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});

/* ---------------- venue and photos ---------------- */
const photos = C.photos || {};
$("#venue-name").textContent = C.venue || "To be announced";
$("#venue-city").textContent = C.city || "";
$("#venue-note").textContent = C.venueNote || (C.venue ? "" : "We'll share the venue details here soon.");
const map = $("#venue-map"), q = [C.venue, C.city].filter(Boolean).join(", ");
const mapHref = C.mapLink || (q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : "");
if (mapHref) { map.href = mapHref; map.querySelector("span").textContent = C.venue || !town ? "View on Google Maps" : `View ${town} on Google Maps`; }
else map.hidden = true;
$("#venue-pic").innerHTML = photos.venue ? `<img src="${esc(photos.venue)}" alt="${esc(C.venue || "The venue")}" loading="lazy" />` : Art.venueArt();
const photo = $("#photo");
if (photos.couple) photo.innerHTML = `<img src="${esc(photos.couple)}" alt="${esc(groom)} and ${esc(bride)}" loading="lazy" />`;
else if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(async es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    try {
      const r = photo.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
      photo.appendChild(await Art.raster(Art.bandArt(W, H).svg(Art.scaleFor(W, H, 2.6e6))));
    } catch (e) { /* the plain velvet colour stays */ }
  }, { rootMargin: "700px 0px" });
  io.observe(photo);
}

/* ---------------- countdown ---------------- */
$("#cd-date").textContent = wedding ? longDate(wedding) : "";
const target = wedding ? Date.UTC(wedding.getFullYear(), wedding.getMonth(), wedding.getDate(), time ? time.h : 0, time ? time.m : 0) - 5.5 * 36e5 : 0;
const cd = { d: $("#cd-d"), h: $("#cd-h"), m: $("#cd-m"), s: $("#cd-s") };
function tick() {
  let ms = Math.max(0, target - Date.now());
  const d = Math.floor(ms / 864e5); ms -= d * 864e5;
  const h = Math.floor(ms / 36e5); ms -= h * 36e5;
  const m = Math.floor(ms / 6e4); ms -= m * 6e4;
  const s = Math.floor(ms / 1e3);
  cd.d.textContent = d; cd.h.textContent = String(h).padStart(2, "0"); cd.m.textContent = String(m).padStart(2, "0"); cd.s.textContent = String(s).padStart(2, "0");
  if (target && target <= Date.now()) $("#cd-title").textContent = "Happily married";
}
if (wedding) { tick(); setInterval(tick, 1000); } else $("#countdown").remove();

/* ---------------- RSVP ---------------- */
const by = parseDate(C.rsvpBy);
$("#rsvp-by").textContent = by ? `RSVP by ${longDate(by)}` : "RSVP";
const form = $("#rsvp-form"), done = $("#rsvp-done"), err = $("#rs-err"), guests = $(".rs-guests");
form.addEventListener("change", () => { guests.hidden = form.elements.coming.value !== "yes"; });
form.addEventListener("submit", e => {
  e.preventDefault();
  const name = form.elements.name.value.trim(), coming = form.elements.coming.value, count = form.elements.count.value, note = form.elements.message.value.trim();
  if (!name) { err.textContent = "Please add your name."; form.elements.name.focus(); return; }
  if (!coming) { err.textContent = "Please let us know if you can come."; return; }
  err.textContent = "";
  const lines = [`RSVP for ${groom} & ${bride}'s wedding`, `Name: ${name}`,
    coming === "yes" ? `Joyfully accepts (${count} ${count === "1" ? "guest" : "guests"})` : "Regretfully declines", note ? `Note: ${note}` : ""];
  const num = String(C.whatsapp || "").replace(/\D/g, "");
  window.open(`https://wa.me/${num}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`, "_blank", "noopener");
  const first = name.split(/\s+/)[0];
  $(".rsvp-thanks", done).textContent = coming === "yes" ? `Thank you, ${first}! We can't wait to celebrate with you.` : `Thank you for letting us know, ${first}. You'll be missed.`;
  form.hidden = true; done.hidden = false;
});
$("#rs-again").addEventListener("click", () => { done.hidden = true; form.hidden = false; });

/* ---------------- share ---------------- */
$("#share").addEventListener("click", async e => {
  const btn = e.currentTarget, url = location.href.split(/[?#]/)[0];
  try {
    if (navigator.share) { await navigator.share({ title: document.title, text: `You're invited to the wedding of ${groom} & ${bride}`, url }); return; }
  } catch (x) { if (x && x.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); btn.textContent = "Link copied"; setTimeout(() => (btn.textContent = "Share this invitation"), 2200); }
  catch (_) { window.prompt("Copy this link:", url); }
});

/* ---------------- scroll reveals ---------------- */
for (const sec of $$("section, footer")) $$(".rv", sec).forEach((el, i) => el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`));
if ("IntersectionObserver" in window && !reduce) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px", threshold: 0.1 });
  $$(".rv").forEach(el => io.observe(el));
} else $$(".rv").forEach(el => el.classList.add("in"));

/* ---------------- the hero collage ---------------- */
const hero = $(".hero"), card = $(".hero-card"), bgC = $(".hero-bg"), fgC = $(".hero-fg");
const paint = (cv, src) => { cv.width = src.width; cv.height = src.height; cv.getContext("2d").drawImage(src, 0, 0); };
let heroKey = "";
async function buildHero() {
  const r = hero.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height), key = `${W}x${H}`;
  if (key === heroKey || !W || !H) return;
  heroKey = key;
  const art = Art.heroArt(W, H), c = art.card;
  Object.assign(card.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
  card.style.setProperty("--cw", `${c.w}px`);
  card.style.setProperty("--u", f2(c.w / 273 * 100) / 100);
  card.style.transformOrigin = `${W / 2 - c.x}px ${H / 2 - c.y}px`; // zoom with the collage, about the screen centre
  const k = Art.scaleFor(W, H, 3.4e6);
  const bg = await Art.raster(art.bg(k));
  if (key !== heroKey) return;
  paint(bgC, bg);
  const fg = await Art.raster(art.fg(k));
  if (key === heroKey) paint(fgC, fg);
}
// a little depth while scrolling past the hero
const f2 = n => Math.round(n * 10) / 10;
let ticking = false;
addEventListener("scroll", () => {
  if (ticking || reduce) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = Math.min(scrollY, hero.offsetHeight * 1.2);
    hero.style.setProperty("--pb", `${f2(y * 0.3)}px`);
    hero.style.setProperty("--pf", `${f2(y * 0.14)}px`);
  });
}, { passive: true });
const showHero = () => { hero.classList.remove("pre"); hero.classList.add("show"); };

/* ---------------- the doors ---------------- */
const doors = $("#doors");
let state = "idle", doorKey = "";
const L = doors && $(".dr-l", doors), R = doors && $(".dr-r", doors);
async function buildDoors() {
  const vw = doors.clientWidth, vh = doors.clientHeight, W = Math.ceil(vw / 2), H = vh, key = `${W}x${H}`;
  if (key === doorKey || !W || !H) return;
  doorKey = key;
  doors.style.setProperty("--persp", `${Math.round(Math.max(vw, vh) * 1.6)}px`);
  const d = Art.door(W, H), k = Art.scaleFor(W, H, 2.4e6);
  const src = await Art.raster(d.svg(k));
  if (key !== doorKey) return;
  paint($("canvas", L), src);
  const rc = $("canvas", R);
  rc.width = src.width; rc.height = src.height;
  const x = rc.getContext("2d");
  x.setTransform(-1, 0, 0, 1, src.width, 0);
  x.drawImage(src, 0, 0);
  if (d.knock) {
    const r = d.knock.r, s = r * 2.6, svg = Art.knockerSVG(r);
    for (const [el, cx] of [[L, d.knock.x], [R, W - d.knock.x]]) {
      const kn = $(".dr-knock", el);
      kn.innerHTML = svg;
      Object.assign(kn.style, { left: `${cx - s / 2}px`, top: `${d.knock.y - r * 0.39}px`, width: `${s}px`, height: `${s}px`, transformOrigin: "50% 15%" });
    }
  }
  doors.classList.add("ready");
}
function finish() {
  state = "done";
  if (doors) doors.remove();
  document.body.classList.remove("locked");
}
async function openDoors() {
  if (state !== "idle") return;
  state = "opening";
  doors.classList.add("opening");
  await Promise.race([heroReady, wait(5000)]);
  if (reduce || !doors.animate) { showHero(); doors.classList.add("fade"); setTimeout(finish, 650); return; }
  const light = $(".dr-light", doors), behind = $(".dr-behind", doors), stage = $(".dr-stage", doors);
  const go = (el, kf, o) => el.animate(kf, Object.assign({ fill: "forwards" }, o));
  light.style.opacity = "1";
  await wait(260);
  const swing = { duration: 2050, easing: "cubic-bezier(.5,.04,.2,1)" };
  go(L, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(3deg)", offset: 0.1 }, { transform: "rotateY(-104deg)" }], swing);
  go(R, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-3deg)", offset: 0.1 }, { transform: "rotateY(104deg)" }], swing);
  go(stage, [{ transform: "scale(1)" }, { transform: "scale(1.06)" }], { duration: 2300, easing: "cubic-bezier(.4,0,.2,1)" });
  await wait(300);
  hero.classList.remove("pre");
  await wait(160);
  go(behind, [{ opacity: 1 }, { opacity: 0 }], { duration: 1100, easing: "ease" });
  go(light, [{ opacity: 1 }, { opacity: 0 }], { duration: 1400, easing: "ease" });
  await wait(420);
  hero.classList.add("show");
  await wait(720);
  go(stage, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease" });
  await wait(460);
  finish();
}

let heroReady = Promise.resolve();
async function start() {
  if (doors && !params.has("open")) {
    doors.addEventListener("click", openDoors);
    doors.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
    addEventListener("keydown", e => { if (state === "idle" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openDoors(); } });
    try { await buildDoors(); } catch (e) { console.warn(e); }
    heroReady = buildHero().catch(e => console.warn(e));
    if (params.has("demo")) { await heroReady; setTimeout(openDoors, +params.get("demo") || 1200); }
  } else {
    if (doors) doors.remove();
    state = "done";
    document.body.classList.remove("locked");
    heroReady = buildHero().catch(e => console.warn(e));
    await heroReady;
    requestAnimationFrame(() => requestAnimationFrame(showHero));
  }
}
start();

let rz = 0;
addEventListener("resize", () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (state === "idle" && doors && doors.isConnected) buildDoors().catch(() => {});
    buildHero().catch(() => {});
    drawBorders();
  }, 220);
});
})();
