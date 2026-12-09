// MONEY AUTOPSY #004 — Kingfisher Airlines. Scenes are indexed by script line.
const LAST = 13;

function sparkles(t, cx, cy, n = 14, spread = 360) {
  const r = rng(91);
  for (let k = 0; k < n; k++) {
    const ox = (r() - .5) * spread * 2, oy = (r() - .5) * spread * .7, ph = r() * 6, s = 10 + r() * 16;
    const a = Math.max(0, Math.sin(t * 4 + ph)); if (a < .05) continue;
    x.save(); x.translate(cx + ox, cy + oy); x.globalAlpha = a; x.fillStyle = C.gold; x.shadowColor = C.gold; x.shadowBlur = 18;
    x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .22, 0); x.lineTo(0, s); x.lineTo(-s * .22, 0); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(-s, 0); x.lineTo(0, s * .22); x.lineTo(s, 0); x.lineTo(0, -s * .22); x.closePath(); x.fill(); x.restore();
  }
}
function payslip(X, Y, label, a, s = 1, big = false) {
  if (a <= 0) return;
  x.save(); x.translate(X, Y); x.scale(s, s); x.globalAlpha *= clamp(a);
  paper(0, 0, big ? 420 : 200, big ? 300 : 230, { rows: 0, title: label });
  text('₹0', 0, big ? 40 : 30, { size: big ? 150 : 96, color: C.red });
  x.restore();
}
function placard(X, Y, word, t, t0, k) {
  if (t < t0) return;
  const p = ease.back(prog(t, t0, .35)), bob = Math.sin((t - t0) * 9 + k * 2) * 10;
  const yy = lerp(Y + 420, Y, p) + bob;
  x.save(); x.fillStyle = '#6b5a44'; x.fillRect(X - 9, yy, 18, 260);
  x.translate(X, yy); x.rotate((k - 1) * .06); x.fillStyle = C.paper; x.fillRect(-140, -80, 280, 150);
  x.strokeStyle = C.ink; x.lineWidth = 6; x.strokeRect(-140, -80, 280, 150);
  x.restore(); text(word, X, yy - 4, { size: 70, color: C.redD, maxW: 250 });
}
function cashStack(X, Y, n) {
  for (let k = 0; k < n; k++) {
    const yy = Y - k * 26; x.fillStyle = k % 2 ? '#5f7a5a' : '#6f8b68'; rrect(X - 150, yy, 300, 34, 6); x.fill();
    x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(X, yy + 17, 11, 0, 7); x.fill();
  }
}
function hbar(Y, val, maxVal, p, color, label, valueLabel) {
  if (p <= 0) return;
  const X0 = 120, MW = 840, w = MW * val / maxVal * ease.out(p);
  text(label, X0, Y - 62, { font: F.mono, weight: 'bold', size: 30, color: C.grey, align: 'left', alpha: clamp(p * 4) });
  x.fillStyle = color; rrect(X0, Y - 34, Math.max(4, w), 68, 8); x.fill();
  x.font = `58px ${F.anton}`; const lw = x.measureText(valueLabel).width;
  const inside = X0 + w + 18 + lw > W - 70;
  text(valueLabel, inside ? X0 + w - 18 : X0 + w + 18, Y + 2, { size: 58, color: inside ? C.ink : color, align: inside ? 'right' : 'left', alpha: clamp(p * 2 - .3) });
}

const EP = {
  caseNo: '#004', title: 'KINGFISHER AIRLINES',
  hud(t) { ecg(t, 300, ls(LAST) + 0.4); },
  scenes: [
    // 0 — hook: glamour + King of Good Times
    (t, i) => {
      const p = ease.out(prog(t, 0, 1.5)), px = lerp(-320, W / 2, p), py = 800 + Math.sin(t * 2) * 8;
      sparkles(t, W / 2, 800);
      plane(px, py, 1.7, { color: C.red });
      const kt = wt(i, 'king') - .1;
      if (t >= kt) {
        crown(W / 2, 560, .9 * pop(t, kt, .4));
        text('KING OF GOOD TIMES', W / 2, 1080, { size: 104, color: C.gold, glow: 30, alpha: clamp((t - kt) / .2), maxW: 960 });
      }
    },
    // 1 — 7 years later, 7 months unpaid
    (t, i) => {
      typeText('7 YEARS LATER', W / 2, 420, t, ls(i), { color: C.amber, size: 52 });
      const m = ['MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP'];
      const pos = [[195, 640], [425, 640], [655, 640], [885, 640], [310, 920], [540, 920], [770, 920]];
      const t0 = wt(i, 'staff');
      m.forEach((mm, k) => payslip(pos[k][0], pos[k][1], mm + ' 2012', pop(t, t0 + k * .16, .3), pop(t, t0 + k * .16, .3)));
      stamp('UNPAID', W / 2, 790, wt(i, 'paid'), t, { size: 170, rot: -10 });
    },
    // 2 — launch, May 2005
    (t, i) => {
      calendar(270, 600, 'MAY', 9, 2005, { s: .85 * pop(t, ls(i)), rot: -.05 });
      text('FIRST FLIGHT', 720, 520, { font: F.mono, weight: 'bold', size: 34, color: C.grey, alpha: clamp((t - ls(i) - .3) * 4) });
      typeText('MUMBAI → DELHI', 720, 590, t, ls(i) + .4, { color: C.amber, size: 46, font: F.inter });
      const lt = wt(i, 'launches') - .2, p = ease.inOut(prog(t, lt, 2.0));
      if (t >= lt) {
        const px = lerp(-200, 1300, p), py = lerp(1200, 760, p);
        x.save(); x.strokeStyle = 'rgba(244,239,230,.35)'; x.lineWidth = 10; x.lineCap = 'round';
        x.beginPath(); x.moveTo(-200, 1215); x.lineTo(px - 250, py + 40 + (1200 - py) * .02); x.stroke(); x.restore();
        plane(px, py, 1.25, { rot: -.3 });
      } else plane(170, 1200, 1.25, { rot: 0, alpha: clamp((t - ls(i)) * 3) });
    },
    // 3 — buys Air Deccan (loss-making)
    (t, i) => {
      const a1 = pop(t, ls(i)), a2 = pop(t, ls(i) + .25), bt = wt(i, 'buys'), mt = ease.inOut(prog(t, bt, .5));
      plane(310, 520, .85 * a1, { color: C.red });
      text('KINGFISHER', 310, 640, { size: 50, color: C.red, alpha: a1 });
      plane(lerp(820, 760, mt), 1000, .85 * a2, { color: C.amber, body: '#e6e1d6' });
      text('AIR DECCAN', 760, 1115, { size: 50, color: C.amber, alpha: a2 });
      if (t >= bt) stamp('ACQUIRED · 2007', W / 2, 800, bt, t, { size: 86, rot: -7 });
      const lo = wt(i, 'losing');
      if (t >= lo) {
        const p = prog(t, lo, .6); x.save(); x.strokeStyle = C.red; x.lineWidth = 8; x.lineJoin = 'round'; x.beginPath();
        const pts = [[150, 1080], [230, 1100], [290, 1090], [370, 1160], [450, 1210]];
        pts.forEach(([u, v], k) => { if (k / (pts.length - 1) <= p + .001) k ? x.lineTo(u, v) : x.moveTo(u, v); }); x.stroke(); x.restore();
        text('LOSS-MAKING', 760, 1200, { size: 60, color: C.red, alpha: clamp(p * 3) });
      }
    },
    // 4 — fleet of ~60, losses keep growing
    (t, i) => {
      const g0 = wt(i, 'grows') - .1, g1 = wt(i, 'planes', 'e'), n = Math.round(60 * prog(t, g0, g1 - g0));
      const lt = wt(i, 'losses'), dim = 1 - .88 * prog(t, lt, .3);
      for (let k = 0; k < n; k++) { const c = k % 6, r = Math.floor(k / 6); miniPlane(190 + c * 140, 430 + r * 62, .8, C.red, dim); }
      text('≈ ' + n + ' PLANES', W / 2, 1110, { size: 110, color: C.white, alpha: clamp((t - g0) * 3) * dim });
      if (t >= lt) {
        text('LOSSES', W / 2, 540, { size: 120, color: C.red, glow: 20, alpha: clamp((t - lt) * 4) });
        x.fillStyle = C.red;
        for (let k = 0; k < 6; k++) { const p = ease.out(prog(t, lt + .1 + k * .12, .4)); rrect(210 + k * 120, 630, 80, (70 + k * 75) * p, 6); x.fill(); }
        x.strokeStyle = C.white; x.lineWidth = 4; x.beginPath(); x.moveTo(170, 630); x.lineTo(910, 630); x.stroke();
      }
    },
    // 5 — 2012: money runs out, salaries stop, strike
    (t, i) => {
      text('2012', W / 2, 450, { size: 150, color: C.amber, alpha: pop(t, ls(i)) });
      const d0 = wt(i, 'money'), d1 = wt(i, 'out', 'e') + .3;
      cashStack(310, 860, Math.round(10 * (1 - prog(t, d0, d1 - d0))));
      const st = wt(i, 'stop');
      payslip(760, 760, 'SALARY', pop(t, st - .1), pop(t, st - .1));
      const sk = wt(i, 'strike') - .15;
      ['STRIKE', 'PAY US', 'STRIKE'].forEach((w, k) => placard(250 + k * 290, 1110, w, t, sk + k * .1, k));
    },
    // 6 — licence suspended
    (t, i) => {
      const a = pop(t, ls(i));
      x.save(); x.translate(W / 2, 790); x.scale(a, a);
      paper(0, 0, 620, 760, { rot: -.03, title: 'FLYING LICENCE', sub: 'KINGFISHER AIRLINES', rows: 5 });
      miniPlane(0, -80, 2.2, '#5a5247');
      x.restore();
      typeText('20 · 10 · 2012', W / 2, 1060, t, ls(i) + .2, { color: C.ink, size: 54 });
      stamp('SUSPENDED', W / 2, 820, wt(i, 'suspended'), t, { size: 140, rot: -12 });
    },
    // 7 — 17 banks, ₹9,000+ crore
    (t, i) => {
      const rows = [6, 6, 5]; let k = 0;
      rows.forEach((n, r) => {
        for (let c = 0; c < n; c++) {
          const X = W / 2 + (c - (n - 1) / 2) * 150, Y = 520 + r * 200, hi = k === 0;
          bank(X, Y, (hi ? 1.05 : .85) * pop(t, ls(i) + k * .06), { hi, label: hi ? 'SBI' : '' }); k++;
        }
      });
      const ct = wt(i, '9000') - .15;
      if (t >= ct) text('₹' + counter(0, 9000, t, ct, .9) + '+ CRORE', W / 2, 1160, { size: 110, color: C.red, glow: 16 });
    },
    // 8 — March 2, 2016: banks go to tribunal, Mallya leaves
    (t, i) => {
      calendar(W / 2, 560, 'MAR', 2, 2016, { s: .8 * pop(t, ls(i)), rot: .04 });
      const tt = wt(i, 'tribunal') - .1, lv = wt(i, 'leaves') - .1, out = ease.inOut(prog(t, lv, .4));
      if (t >= tt) { x.save(); x.globalAlpha = 1 - out; paper(lerp(W / 2, 200, out), 1010, 640, 300, { rot: -.02, title: 'BANKS vs MALLYA', sub: 'DEBT RECOVERY TRIBUNAL', rows: 2 }); x.restore(); }
      if (t >= lv) {
        x.save(); x.fillStyle = '#121014'; rrect(110, 950, 860, 140, 14); x.fill(); x.strokeStyle = C.greyD; x.lineWidth = 4; x.stroke(); x.restore();
        typeText('LONDON', 160, 1020, t, lv + .1, { color: C.amber, size: 64, align: 'left', cps: 14 });
        typeText('DEPARTED', 930, 1020, t, lv + .5, { color: C.red, size: 64, align: 'right', cps: 14 });
        plane(lerp(-250, 1350, ease.in(prog(t, lv, 1.6))), lerp(820, 700, prog(t, lv, 1.6)), 1, { rot: -.08 });
      }
    },
    // 9 — fugitive economic offender
    (t, i) => {
      const a = pop(t, ls(i));
      x.save(); x.translate(W / 2, 770); x.scale(a, a);
      paper(0, 0, 640, 760, { title: 'CASE FILE · V. MALLYA', rows: 4 });
      x.fillStyle = '#3a342c'; x.beginPath(); x.arc(0, -120, 80, 0, 7); x.fill();
      x.beginPath(); x.ellipse(0, 40, 150, 90, 0, Math.PI, 0); x.fill();
      x.restore();
      stamp('', W / 2, 820, wt(i, 'fugitive'), t, { size: 104, rot: -9, lines: ['FUGITIVE', 'ECONOMIC', 'OFFENDER'] });
      typeText('JAN 2019 · FIRST UNDER THE NEW LAW', W / 2, 1230, t, wt(i, 'first'), { color: C.amber, size: 36, cps: 30 });
    },
    // 10 — government: ₹14,131 cr recovered
    (t, i) => {
      text('WHO IS RIGHT?', W / 2, 430, { size: 76, color: C.white, alpha: pop(t, ls(i)) });
      const rt = wt(i, 'recovered') - .1;
      if (t >= ls(i) + .2) hbar(640, 14131, 14131, prog(t, rt, .8), C.amber, 'GOVT: RECOVERED FROM HIS ASSETS', '₹14,131 CR');
      text('Finance Minister, Lok Sabha, Dec 2024', 120, 730, { font: F.inter, size: 28, color: C.grey, align: 'left', alpha: clamp((t - rt) * 2) });
    },
    // 11 — Mallya: double what he owed; banks: still owes more
    (t, i) => {
      text('WHO IS RIGHT?', W / 2, 430, { size: 76, color: C.white });
      hbar(640, 14131, 14131, 1, C.amber, 'GOVT: RECOVERED FROM HIS ASSETS', '₹14,131 CR');
      const dt = wt(i, 'double') - .15, ot = wt(i, 'owes') - .15;
      if (t >= dt) hbar(880, 6203, 14131, prog(t, dt, .6), C.paperD, 'MALLYA: DEBT SET BY TRIBUNAL', '₹6,203 CR');
      if (t >= ot) hbar(1120, 8752, 14131, prog(t, ot, .6), C.red, 'BANKS: STILL DUE (OCT 2026)', '₹8,752 CR');
    },
    // 12 — still in the UK
    (t, i) => {
      const a = clamp((t - ls(i) + .1) * 3);
      skyline(1290, a);
      x.save(); x.strokeStyle = 'rgba(180,190,210,.25)'; x.lineWidth = 2; const r = rng(Math.floor(t * 24));
      for (let k = 0; k < 60; k++) { const X = r() * W, Y = r() * 1300; x.beginPath(); x.moveTo(X, Y); x.lineTo(X - 10, Y + 40); x.stroke(); } x.restore();
      text('2026', W / 2, 500, { size: 150, color: C.amber, alpha: pop(t, ls(i)) });
      typeText('STILL IN THE UK', W / 2, 630, t, ls(i) + .2, { color: C.white, size: 56, cps: 18 });
      typeText('EXTRADITION: PENDING', W / 2, 710, t, ls(i) + .9, { color: C.red, size: 44, cps: 20 });
    },
    // 13 — autopsy report, flatline, follow
    (t, i) => {
      const a = pop(t, ls(i));
      x.save(); x.translate(W / 2, 800); x.scale(a, a);
      paper(0, 0, 760, 820, { title: 'AUTOPSY REPORT', sub: 'KINGFISHER AIRLINES · 2005–2012', rows: 0 });
      x.restore();
      if (a > .9) {
        typeText('AGE AT DEATH: 7 YEARS', 190, 690, t, ls(i) + .2, { color: C.ink, size: 36, align: 'left', cps: 30 });
        typeText('UNPAID STAFF: 7 MONTHS', 190, 760, t, ls(i) + .9, { color: C.ink, size: 36, align: 'left', cps: 30 });
        typeText('BANK DEBT: ₹9,000+ CR', 190, 830, t, ls(i) + 1.6, { color: C.ink, size: 36, align: 'left', cps: 30 });
        text('CAUSE OF DEATH:', 190, 930, { font: F.mono, weight: 'bold', size: 40, color: C.redD, align: 'left', alpha: clamp((t - wt(i, 'cause')) * 4) });
      }
      stamp('', W / 2, 1060, wt(i, 'borrowed') - .1, t, { size: 92, rot: -6, lines: ['FLYING ON', 'BORROWED MONEY'] });
      const ft = le(i) + .45;
      if (t >= ft) text('FOLLOW FOR CASE #005', W / 2, CAP_Y, { size: 84, color: C.amber, stroke: 14, alpha: pop(t, ft) });
    },
  ],
  sfx() {
    const e = [], add = (n, t, v = .5, shake = 0) => e.push({ n, t: Math.round(t * 1000) / 1000, v, ...(shake ? { shake } : {}) });
    const keys = (t0, n, cps = 22, v = .22) => { for (let k = 0; k < n; k++) add('key', t0 + k / cps, v); };
    for (let k = 0; k * 1.1 + .08 < ls(LAST) + .4; k++) add('heart', k * 1.1 + .08, .16);
    for (let i = 1; i <= LAST; i++) add('whoosh', ls(i) - .14, .28);
    // 0
    add('jet', 0, .35); add('riser', wt(0, 'king') - 1.3, .3); add('impact', wt(0, 'king') - .1, .7, 12);
    // 1
    keys(ls(1), 13); for (let k = 0; k < 7; k++) add('pop', wt(1, 'staff') + k * .16, .25); add('stamp', wt(1, 'paid'), .9, 16);
    // 2
    add('pop', ls(2), .35); keys(ls(2) + .4, 14); add('jet', wt(2, 'launches') - .3, .6);
    // 3
    add('pop', ls(3), .3); add('pop', ls(3) + .25, .3); add('stamp', wt(3, 'buys'), .85, 12); add('impact', wt(3, 'losing'), .4, 5);
    // 4
    { const g0 = wt(4, 'grows') - .1, g1 = wt(4, 'planes', 'e'); for (let s = g0; s < g1; s += .09) add('coin', s, .12); }
    add('impact', wt(4, 'losses'), .6, 9);
    // 5
    add('impact', ls(5), .45, 6); { const d0 = wt(5, 'money'), d1 = wt(5, 'out', 'e') + .3; for (let s = d0; s < d1; s += (d1 - d0) / 10) add('coin', s, .14); }
    add('stamp', wt(5, 'stop') - .1, .7, 8); add('impact', wt(5, 'strike') - .15, .45, 6);
    // 6
    add('pop', ls(6), .3); keys(ls(6) + .2, 13); add('stamp', wt(6, 'suspended'), 1, 18);
    // 7
    for (let k = 0; k < 17; k++) add('pop', ls(7) + k * .06, .12);
    { const ct = wt(7, '9000') - .15; for (let s = ct; s < ct + .9; s += .07) add('coin', s, .14); add('impact', ct + .9, .5, 8); }
    // 8
    add('pop', ls(8), .35); add('whoosh', wt(8, 'tribunal') - .1, .35); add('jet', wt(8, 'leaves') - .2, .65); keys(wt(8, 'leaves'), 6, 14, .3); keys(wt(8, 'leaves') + .4, 8, 14, .3);
    // 9
    add('pop', ls(9), .3); add('stamp', wt(9, 'fugitive'), 1, 18); keys(wt(9, 'first'), 34, 30, .16);
    // 10–11
    add('pop', ls(10), .3); add('riser', wt(10, 'recovered') - 1, .25); add('impact', wt(10, 'recovered') + .7, .45, 5);
    add('impact', wt(11, 'double') + .45, .45, 5); add('impact', wt(11, 'owes') + .45, .55, 7);
    // 12
    keys(ls(12) + .2, 15, 18, .2); keys(ls(12) + .9, 20, 20, .2);
    // 13
    add('pop', ls(13), .3); keys(ls(13) + .2, 21, 30, .14); keys(ls(13) + .9, 22, 30, .14); keys(ls(13) + 1.6, 21, 30, .14);
    add('flatline', ls(LAST) + .4, .4); add('stamp', wt(13, 'borrowed') - .1, 1, 16); add('pop', le(13) + .45, .4);
    return e.sort((a, b) => a.t - b.t);
  }
};
