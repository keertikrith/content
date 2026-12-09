// =====================================================================
// REELKIT engine — 1080x1920 canvas reels, driven by a timing JSON.
// An episode file defines EP = { caseNo, title, scenes:[fn(t,i)], sfx(), hud? }
// render.py calls setTiming(json) once, then window.render(t) per frame.
// =====================================================================
const W = 1080, H = 1920;
const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const x = cv.getContext('2d');

const C = {
  bg: '#0b0a0c', bg2: '#17121a', paper: '#e9dfc7', paperD: '#c9bc9c', ink: '#1b1712',
  red: '#ff3b3b', redD: '#b3121a', amber: '#ffb347', gold: '#f5c542', white: '#f4efe6',
  grey: '#8a857c', greyD: '#4a4640', green: '#3ddc84', blue: '#4aa3ff'
};
const F = {
  anton: 'Anton, Inter, "DejaVu Sans", sans-serif',
  inter: 'Inter, "DejaVu Sans", sans-serif',
  mono: 'Courier, "DejaVu Sans Mono", monospace'
};

// ---------- maths ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, d) => clamp((t - a) / d);
const ease = {
  out: t => 1 - Math.pow(1 - clamp(t), 3),
  in: t => Math.pow(clamp(t), 3),
  inOut: t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  back: t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
};
function rng(seed) { let s = (seed | 0) || 1; return () => { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

// ---------- timing ----------
let T = null;
function setTiming(tm) { T = tm; T.lines.forEach((l, i) => { l.i = i; l.groups = null; }); }
const ls = i => T.lines[Math.min(i, T.lines.length - 1)].start;
const le = i => T.lines[Math.min(i, T.lines.length - 1)].end;
const norm = s => s.toLowerCase().replace(/[^a-z0-9₹]/g, '');
// time a caption word in line i starts (or ends) — match is a substring of the word
function wt(i, m, which = 's') {
  const l = T.lines[i], k = norm(m);
  for (const w of l.words) if (norm(w.w).includes(k)) return which === 'e' ? w.e : w.s;
  return l.start;
}
function sceneIndex(t) { let k = 0; for (let i = 0; i < T.lines.length; i++) if (t >= T.lines[i].start - 0.12) k = i; return k; }

// ---------- text ----------
function text(s, X, Y, o = {}) {
  const { size = 80, font = F.anton, color = C.white, align = 'center', alpha = 1, weight = '',
    stroke = 0, strokeColor = '#000', base = 'middle', spacing = 0, maxW = 0, glow = 0 } = o;
  x.save(); x.globalAlpha *= alpha;
  let sz = size;
  x.font = `${weight} ${sz}px ${font}`.trim();
  if (spacing) x.letterSpacing = spacing + 'px';
  if (maxW) { const w = x.measureText(s).width; if (w > maxW) { sz = sz * maxW / w; x.font = `${weight} ${sz}px ${font}`.trim(); } }
  x.textAlign = align; x.textBaseline = base;
  if (glow) { x.shadowColor = color; x.shadowBlur = glow; }
  if (stroke) { x.lineJoin = 'round'; x.lineWidth = stroke; x.strokeStyle = strokeColor; x.strokeText(s, X, Y); }
  x.fillStyle = color; x.fillText(s, X, Y);
  x.restore();
}
// typewriter: returns the visible part of s at time t
const typed = (s, t, t0, cps = 22) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));
function typeText(s, X, Y, t, t0, o = {}) {
  const v = typed(s, t, t0, o.cps || 22); if (!v) return;
  const cur = (Math.floor(t * 3) % 2 === 0 && v.length < s.length) ? '▌' : '';
  text(v + cur, X, Y, Object.assign({ font: F.mono, size: 40, weight: 'bold' }, o));
}
function counter(from, to, t, t0, d, fmt = v => Math.round(v).toLocaleString('en-IN')) {
  return fmt(lerp(from, to, ease.out(prog(t, t0, d))));
}

// ---------- shapes ----------
function rrect(X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
function pop(t, t0, d = 0.28) { return t < t0 ? 0 : ease.back(prog(t, t0, d)); }

function stamp(s, X, Y, t0, t, o = {}) {
  if (t < t0) return;
  const { size = 110, color = C.red, rot = -8, pad = 28, font = F.anton, lines = null } = o;
  const p = prog(t, t0, 0.2), sc = lerp(2.3, 1, ease.out(p)), a = clamp(p * 3);
  const rows = lines || [s];
  x.save(); x.translate(X, Y); x.rotate(rot * Math.PI / 180); x.scale(sc, sc); x.globalAlpha *= a;
  x.font = `${size}px ${font}`;
  const w = Math.max(...rows.map(r => x.measureText(r).width)), lh = size * 1.05, h = lh * rows.length;
  x.strokeStyle = color; x.lineWidth = 10; x.strokeRect(-w / 2 - pad, -h / 2 - pad * .6, w + pad * 2, h + pad * 1.2);
  x.lineWidth = 3; x.strokeRect(-w / 2 - pad + 12, -h / 2 - pad * .6 + 12, w + pad * 2 - 24, h + pad * 1.2 - 24);
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  rows.forEach((r, k) => x.fillText(r, 0, -h / 2 + lh * (k + .5) + 4));
  const R = rng(s.length * 97 + Math.round(t0 * 10)); x.fillStyle = 'rgba(11,10,12,0.55)';
  for (let k = 0; k < 120; k++) x.fillRect((R() - .5) * (w + pad * 2), (R() - .5) * (h + pad), 2 + R() * 6, 2 + R() * 4);
  x.restore();
}

function paper(X, Y, w, h, o = {}) {
  const { rot = 0, alpha = 1, title = '', sub = '', rows = 6, color = C.paper } = o;
  x.save(); x.translate(X, Y); x.rotate(rot); x.globalAlpha *= alpha;
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 30; x.shadowOffsetY = 12;
  x.fillStyle = color; rrect(-w / 2, -h / 2, w, h, 10); x.fill(); x.shadowColor = 'transparent';
  x.strokeStyle = 'rgba(27,23,18,.18)'; x.lineWidth = 3;
  for (let k = 0; k < rows; k++) { const yy = -h / 2 + h * .38 + k * (h * .5 / Math.max(rows, 1)); x.beginPath(); x.moveTo(-w / 2 + 40, yy); x.lineTo(w / 2 - 40 - (k % 3) * 60, yy); x.stroke(); }
  if (title) text(title, 0, -h / 2 + h * .14, { font: F.mono, weight: 'bold', size: Math.min(46, w / 12), color: C.ink, maxW: w - 60 });
  if (sub) text(sub, 0, -h / 2 + h * .25, { font: F.mono, size: Math.min(30, w / 18), color: '#5a5247', maxW: w - 60 });
  x.restore();
}

function calendar(X, Y, mon, day, year, o = {}) {
  const { s = 1, alpha = 1, rot = 0 } = o;
  x.save(); x.translate(X, Y); x.rotate(rot); x.scale(s, s); x.globalAlpha *= alpha;
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 30; x.shadowOffsetY = 12;
  x.fillStyle = C.paper; rrect(-160, -180, 320, 360, 22); x.fill(); x.shadowColor = 'transparent';
  x.fillStyle = C.redD; rrect(-160, -180, 320, 96, [22, 22, 0, 0]); x.fill();
  text(mon, 0, -132, { size: 58, color: C.white, spacing: 6 });
  text(String(day), 0, 10, { size: 150, color: C.ink });
  text(String(year), 0, 128, { font: F.mono, weight: 'bold', size: 46, color: '#5a5247' });
  x.fillStyle = '#2a2520'; for (const k of [-90, 90]) { x.beginPath(); x.arc(k, -180, 12, 0, 7); x.fill(); }
  x.restore();
}

// generic side-view jet (no airline branding)
function plane(X, Y, s = 1, o = {}) {
  const { color = C.red, rot = 0, alpha = 1, body = C.white, flip = false } = o;
  x.save(); x.translate(X, Y); x.rotate(rot); x.scale(flip ? -s : s, s); x.globalAlpha *= alpha;
  x.fillStyle = '#a69f93'; x.beginPath(); x.moveTo(-20, 0); x.lineTo(-95, -42); x.lineTo(-70, -42); x.lineTo(30, -4); x.fill(); // far wing
  x.fillStyle = body; x.beginPath(); x.moveTo(-200, -18); x.lineTo(150, -22); x.quadraticCurveTo(205, -20, 216, 0);
  x.quadraticCurveTo(205, 19, 150, 21); x.lineTo(-188, 18); x.quadraticCurveTo(-216, 10, -216, -2); x.closePath(); x.fill();
  x.fillStyle = color; x.fillRect(-196, 5, 346, 9);
  x.beginPath(); x.moveTo(-150, -18); x.lineTo(-206, -98); x.lineTo(-174, -98); x.lineTo(-108, -18); x.fill(); // tail
  x.fillStyle = '#c9c2b6'; x.beginPath(); x.moveTo(-168, -2); x.lineTo(-218, 20); x.lineTo(-199, 20); x.lineTo(-138, 2); x.fill();
  x.fillStyle = '#2b2b33'; for (let k = 0; k < 15; k++) x.fillRect(-128 + k * 17, -10, 8, 7);
  x.beginPath(); x.moveTo(178, -14); x.lineTo(201, -7); x.lineTo(184, -5); x.fill();
  x.fillStyle = '#d6d0c5'; x.beginPath(); x.moveTo(-10, 4); x.lineTo(-90, 62); x.lineTo(-62, 62); x.lineTo(45, 6); x.fill(); // near wing
  x.fillStyle = '#8f897f'; x.beginPath(); x.ellipse(-2, 30, 34, 12, 0, 0, 7); x.fill();
  x.restore();
}
function miniPlane(X, Y, s, color, alpha = 1) { // top-down icon
  x.save(); x.translate(X, Y); x.scale(s, s); x.globalAlpha *= alpha; x.fillStyle = color;
  x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(5, -26, 5, -14); x.lineTo(5, -6); x.lineTo(30, 6); x.lineTo(30, 11); x.lineTo(5, 5);
  x.lineTo(4, 20); x.lineTo(12, 27); x.lineTo(12, 31); x.lineTo(0, 27); x.lineTo(-12, 31); x.lineTo(-12, 27); x.lineTo(-4, 20);
  x.lineTo(-5, 5); x.lineTo(-30, 11); x.lineTo(-30, 6); x.lineTo(-5, -6); x.lineTo(-5, -14); x.quadraticCurveTo(-5, -26, 0, -30); x.fill(); x.restore();
}
function bank(X, Y, s = 1, o = {}) {
  const { color = C.paperD, label = '', hi = false, alpha = 1 } = o;
  x.save(); x.translate(X, Y); x.scale(s, s); x.globalAlpha *= alpha; x.fillStyle = hi ? C.amber : color;
  x.beginPath(); x.moveTo(-60, -30); x.lineTo(0, -62); x.lineTo(60, -30); x.closePath(); x.fill();
  x.fillRect(-56, -26, 112, 10); for (let k = 0; k < 4; k++) x.fillRect(-48 + k * 28, -12, 14, 44); x.fillRect(-62, 34, 124, 12);
  x.restore();
  if (label) text(label, X, Y + 78 * s, { size: 34 * s, color: hi ? C.amber : C.grey });
}
function crown(X, Y, s = 1, alpha = 1) {
  x.save(); x.translate(X, Y); x.scale(s, s); x.globalAlpha *= alpha; x.fillStyle = C.gold; x.shadowColor = C.gold; x.shadowBlur = 40;
  x.beginPath(); x.moveTo(-110, 50); x.lineTo(-120, -50); x.lineTo(-55, 0); x.lineTo(0, -75); x.lineTo(55, 0); x.lineTo(120, -50); x.lineTo(110, 50); x.closePath(); x.fill();
  x.shadowBlur = 0; x.fillStyle = C.redD; for (const k of [-60, 0, 60]) { x.beginPath(); x.arc(k, 25, 11, 0, 7); x.fill(); }
  x.restore();
}
function skyline(Y, alpha = 1) { // generic city + clock tower silhouette
  x.save(); x.globalAlpha *= alpha; x.fillStyle = '#050406';
  const R = rng(77); let X = -20;
  while (X < W) { const w = 50 + R() * 90, h = 80 + R() * 220; x.fillRect(X, Y - h, w, h + 400); X += w - 4; }
  x.fillRect(690, Y - 470, 80, 480); x.beginPath(); x.moveTo(680, Y - 470); x.lineTo(730, Y - 600); x.lineTo(780, Y - 470); x.fill();
  x.fillStyle = C.amber; x.globalAlpha *= .85; x.beginPath(); x.arc(730, Y - 405, 26, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,179,71,.5)'; const R2 = rng(5);
  for (let k = 0; k < 70; k++) x.fillRect(R2() * W, Y - 40 - R2() * 220, 6, 9);
  x.restore();
}
function arrowRight(X1, Y1, X2, p, color = C.red, wdt = 10) {
  const xe = lerp(X1, X2, ease.out(p)); if (p <= 0) return;
  x.save(); x.strokeStyle = color; x.fillStyle = color; x.lineWidth = wdt; x.lineCap = 'round';
  x.beginPath(); x.moveTo(X1, Y1); x.lineTo(xe - 20, Y1); x.stroke();
  x.beginPath(); x.moveTo(xe, Y1); x.lineTo(xe - 34, Y1 - 22); x.lineTo(xe - 34, Y1 + 22); x.fill(); x.restore();
}

// ---------- post FX ----------
function background(t) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120d12'); g.addColorStop(.55, C.bg); g.addColorStop(1, '#060507');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = x.createRadialGradient(W * .5, 820, 40, W * .5, 820, 760);
  r.addColorStop(0, `rgba(179,18,26,${.16 + .03 * Math.sin(t * 2)})`); r.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = r; x.fillRect(0, 0, W, H);
}
function grain(t, amt = .09) { const r = rng(Math.floor(t * 30) * 7919 + 13); for (let i = 0; i < 1300; i++) { const v = r(); x.fillStyle = v > .5 ? `rgba(255,255,255,${amt * r()})` : `rgba(0,0,0,${amt * 1.6 * r()})`; x.fillRect(r() * W, r() * H, 2 + r() * 2, 2 + r() * 2); } }
function scanlines(a = .06) { x.fillStyle = `rgba(0,0,0,${a})`; for (let y = 0; y < H; y += 4) x.fillRect(0, y, W, 2); }
function vignette(a = .82) { const g = x.createRadialGradient(W / 2, H * .42, H * .2, W / 2, H * .45, H * .78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
function glitch(t) {
  const r = rng(Math.floor(t * 60) + 3);
  for (let k = 0; k < 7; k++) { const y = r() * H, h = 20 + r() * 90, dx = (r() - .5) * 90; x.drawImage(cv, 0, y, W, h, dx, y, W, h); }
  x.fillStyle = 'rgba(255,59,59,.10)'; x.fillRect(0, 0, W, H);
}
let SHAKES = [];
function shakeOffset(t) {
  let a = 0; for (const s of SHAKES) { const d = t - s.t; if (d >= 0 && d < .45) a += s.amp * Math.exp(-d * 9); }
  const r = rng(Math.floor(t * 60) + 11); return { x: (r() - .5) * 2 * a, y: (r() - .5) * 2 * a };
}

// ---------- HUD ----------
function header() {
  text('MONEY AUTOPSY', W / 2, 168, { size: 50, color: C.red, spacing: 12, glow: 18 });
  text(`CASE ${EP.caseNo} · ${EP.title}`, W / 2, 228, { font: F.mono, weight: 'bold', size: 30, color: C.grey, spacing: 3, maxW: 900 });
}
// ECG strip; flat after flatAt
function ecg(t, Y, flatAt = 1e9) {
  x.save(); x.strokeStyle = C.red; x.lineWidth = 4; x.shadowColor = C.red; x.shadowBlur = 12; x.beginPath();
  const per = 1.1, speed = 420;
  for (let X = 60; X <= W - 60; X += 4) {
    const tt = t - (W - 60 - X) / speed; let v = 0;
    if (tt < flatAt) { const ph = ((tt % per) + per) % per; if (ph < .06) v = -ph / .06 * 18; else if (ph < .1) v = -18 + (ph - .06) / .04 * 88; else if (ph < .15) v = 70 - (ph - .1) / .05 * 110; else if (ph < .2) v = -40 + (ph - .15) / .05 * 40; else if (ph > .45 && ph < .6) v = -Math.sin((ph - .45) / .15 * Math.PI) * 14; }
    const yy = Y + v * .6; X === 60 ? x.moveTo(X, yy) : x.lineTo(X, yy);
  }
  x.stroke(); x.restore();
}

// ---------- word-by-word captions ----------
const CAP_Y = 1415, CAP_SIZE = 98, CAP_MAXW = 960;
function capGroups(l) {
  if (l.groups) return l.groups;
  const gs = []; let g = [], len = 0;
  for (const w of l.words) {
    const n = w.w.length;
    if (g.length && (g.length >= 3 || len + n > 16)) { gs.push(g); g = []; len = 0; }
    g.push(w); len += n + 1;
    if (/[.,!?…:;—]$/.test(w.w)) { gs.push(g); g = []; len = 0; }
  }
  if (g.length) gs.push(g);
  return (l.groups = gs);
}
const capWord = s => s.replace(/[.,;:…—]+$/g, '').replace(/^["“]|["”]$/g, '').toUpperCase();
function captions(t) {
  let l = null;
  for (const L of T.lines) if (t >= L.start - .05 && t <= L.end + .3) l = L;
  if (!l) return;
  const gs = capGroups(l); let gi = 0;
  for (let k = 0; k < gs.length; k++) if (t >= gs[k][0].s - .04) gi = k;
  const g = gs[gi];
  x.save(); x.font = `${CAP_SIZE}px ${F.anton}`; x.letterSpacing = '1px';
  const words = g.map(w => capWord(w.w)), sp = CAP_SIZE * .28;
  const ws = words.map(s => x.measureText(s).width);
  let tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const sc = tot > CAP_MAXW ? CAP_MAXW / tot : 1;
  const gp = ease.back(prog(t, g[0].s - .04, .14)), gsc = lerp(.82, 1, gp);
  x.translate(W / 2, CAP_Y); x.scale(sc * gsc, sc * gsc);
  let X = -tot / 2;
  let cur = -1; g.forEach((w, k) => { if (t >= w.s - .03) cur = k; });
  g.forEach((w, k) => {
    const active = k === cur;
    const ap = active ? 1 + .14 * Math.sin(Math.PI * clamp((t - w.s) / .16)) : 1;
    x.save(); x.translate(X + ws[k] / 2, 0); x.scale(ap, ap);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 16; x.strokeStyle = '#000'; x.strokeText(words[k], 0, 0);
    x.fillStyle = active ? C.amber : (t >= w.s ? C.white : 'rgba(244,239,230,.55)'); x.fillText(words[k], 0, 0);
    x.restore(); X += ws[k] + sp;
  });
  x.restore();
}

// ---------- main ----------
window.render = function (t) {
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  background(t);
  const si = sceneIndex(t), sh = shakeOffset(t);
  x.save(); x.translate(sh.x, sh.y); EP.scenes[si](t, si); x.restore();
  const ts = T.lines[si].start - .12; if (si > 0 && t - ts < .13) glitch(t);
  header(); if (EP.hud) EP.hud(t);
  captions(t); scanlines(); vignette(); grain(t);
};
window.initEpisode = function (tm) {
  setTiming(tm);
  SHAKES = EP.sfx().filter(e => e.shake).map(e => ({ t: e.t, amp: e.shake }));
  return JSON.stringify({ dur: T.dur, sfx: EP.sfx() });
};
