/* Canvas drawings used below the hero. Each returns a draw function driven by progress or time. */
import { bondUnits, rng } from './bonds.js';
export const BRICKS = ['#b5664f', '#954f43', '#c67e65', '#7d4a4c', '#a85c48', '#8d4a40'];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

export function fitCanvas(cv) {
  const d = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d);
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  return g;
}
export function brick(g, x, y, a, w, h, col, lift = 0) {
  g.save(); g.translate(x, y);
  if (lift > 0.01) { g.save(); g.translate(lift * 16, lift * 24); g.rotate(a); g.fillStyle = 'rgba(15,5,10,.34)'; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
  g.rotate(a); g.scale(1 + lift * 0.35, 1 + lift * 0.35);
  const j = w * 0.022, e = h * 0.11;
  g.fillStyle = col; g.fillRect(-w / 2 + j, -h / 2 + j, w - 2 * j, h - 2 * j);
  g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-w / 2 + j, -h / 2 + j, w - 2 * j, e); g.fillRect(-w / 2 + j, -h / 2 + j, e * 0.7, h - 2 * j);
  g.fillStyle = 'rgba(25,5,15,.28)'; g.fillRect(-w / 2 + j, h / 2 - j - e, w - 2 * j, e); g.fillRect(w / 2 - j - e * 0.7, -h / 2 + j, e * 0.7, h - 2 * j);
  g.restore();
}

/* one bond, drawn flat into a small canvas */
export function bondSample(cv, bond) {
  const g = fitCanvas(cv), W = cv.clientWidth, H = cv.clientHeight, R = rng(3), B = 72;
  bondUnits(bond, 0, 0, W / B * 0.2, H / B * 0.2).forEach(u => brick(g, u.x / 0.2 * B, u.y / 0.2 * B, u.a, B, B / 2, BRICKS[R() * BRICKS.length | 0]));
}

/* ---------- one set of blocks, four bonds ---------- */
export const BOND_ORDER = ['stretcher', 'basket', 'herringbone90', 'herringbone45'];
export function bondsArt(cv) {
  let g, W, H, B, blocks = [];
  function layout() {
    g = fitCanvas(cv); W = cv.clientWidth; H = cv.clientHeight;
    const x0 = 0, y0 = 0;
    B = clamp(W / 9, 70, 128); // block length in pixels
    const sets = BOND_ORDER.map(b => bondUnits(b, -0.3, -0.3, W / B * 0.2 + 0.3, H / B * 0.2 + 0.3).map(u => ({ x: x0 + u.x / 0.2 * B, y: y0 + u.y / 0.2 * B, a: u.a }))
      .filter(u => u.x > -B * 1.4 && u.y > -B * 1.4 && u.y < H + B * 1.4 && u.x < W + B * 1.4));
    const n = Math.min(...sets.map(s => s.length)), cx = (x0 + W) / 2, cy = (y0 + H) / 2, R = rng(3), far = p => Math.max(Math.abs(p.x - cx) - W / 2, Math.abs(p.y - cy) - H / 2); // trim the rim, keep the corners
    sets.forEach(s => { s.sort((p, q) => far(p) - far(q)); s.length = n; });
    blocks = sets[0].map(u => ({ at: [u], c: BRICKS[R() * BRICKS.length | 0], d: 0, s: (R() - 0.5) }));
    for (let k = 1; k < 4; k++) { // each block walks to the nearest free place in the next bond
      const free = sets[k].slice();
      blocks.forEach(b => {
        const p = b.at[k - 1]; let best = 0, bd = 1e9;
        free.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; best = i; } });
        const q = free.splice(best, 1)[0];
        let a = q.a; while (a - p.a > Math.PI / 2) a -= Math.PI; while (a - p.a < -Math.PI / 2) a += Math.PI;
        b.at.push({ ...q, a });
      });
    }
    blocks.forEach(b => { b.d = clamp((b.at[0].x - x0) / (W - x0) * 0.6 + b.at[0].y / H * 0.4); });
  }
  layout();
  return {
    layout,
    draw(p) { // p runs 0 to 3, a whole number is a finished bond
      g.clearRect(0, 0, W, H);
      const k = Math.min(2, Math.floor(p)), f = p - k;
      const moving = [];
      for (const b of blocks) {
        const t = clamp((f * 1.5 - b.d * 0.5)), e = t * t * (3 - 2 * t), lift = Math.sin(t * Math.PI), u = b.at[k], v = b.at[k + 1];
        const o = [u.x + (v.x - u.x) * e, u.y + (v.y - u.y) * e, u.a + (v.a - u.a) * e + lift * b.s * 0.5, B, B / 2, b.c, lift];
        if (lift > 0.02) moving.push(o); else brick(g, ...o);
      }
      moving.forEach(o => brick(g, ...o));
    }
  };
}

/* ---------- the ground: full width layers behind the text, and water working down through them ---------- */
export function groundArt(section, still, water) {
  let g, w, W, H, tops, drops, R;
  function layout() {
    g = fitCanvas(still); w = fitCanvas(water); W = still.clientWidth; H = still.clientHeight; R = rng(21);
    const y0 = section.getBoundingClientRect().top;
    tops = [...section.querySelectorAll('.layers li')].map(li => Math.round(li.getBoundingClientRect().top - y0)).concat(H);
    const [tB, tG, tS, tE] = tops;
    const pebble = (x, y, r, c) => {
      g.fillStyle = c; g.beginPath();
      const n = 6 + R() * 3 | 0, a0 = R() * 6;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28, q = r * (0.72 + R() * 0.45); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.85); }
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y, r * 0.55, 3.4, 5); g.stroke();
    };
    const band = (a, b, base, fn) => { g.save(); g.beginPath(); g.rect(0, a, W, b - a); g.clip(); g.fillStyle = base; g.fillRect(0, a, W, b - a); fn(W * (b - a)); g.restore(); };
    g.clearRect(0, 0, W, H); g.fillStyle = '#ccd7db'; g.fillRect(0, 0, W, tB + 4);
    band(tE, H, '#7c4733', A => { for (let i = 0; i < A / 1500; i++) { g.fillStyle = ['#6b3a28', '#8d5640', '#5c3122', '#9b6a52'][i % 4]; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(R() * W, tE + R() * (H - tE), 8 + R() * 50, 4 + R() * 11, 0, 0, 7); g.fill(); } g.globalAlpha = 1; for (let i = 0; i < A / 9000; i++) pebble(R() * W, tE + 20 + R() * (H - tE), 5 + R() * 13, '#a68d7c'); });
    band(tS, tE, '#3b4045', A => { for (let i = 0; i < A / 330; i++) pebble(R() * W, tS - 4 + R() * (tE - tS + 8), 12 + R() * 23, ['#8b9196', '#a3a8ab', '#757b81', '#9a9a94', '#b4b7b8', '#676e74'][R() * 6 | 0]); });
    band(tG, tS, '#5a5349', A => { for (let i = 0; i < A / 32; i++) pebble(R() * W, tG + R() * (tS - tG), 2.5 + R() * 5, ['#b5a78e', '#948872', '#cbbfa6', '#7e745f', '#a59a88'][R() * 5 | 0]); });
    const bw = W > 900 ? 300 : 170, jn = W > 900 ? 22 : 16, hB = tG - tB;
    band(tB, tG, '#43373a', () => {
      for (let x = -bw * 0.4, n = 0; x < W; x += bw, n++) {
        const gr = g.createLinearGradient(0, tB, 0, tG), c = [['#a5583f', '#7d3c2c'], ['#8b4637', '#6b3229'], ['#b96a4e', '#8d4a36'], ['#74383a', '#5a2a2c']][n % 4]; gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
        g.fillStyle = gr; g.beginPath(); g.moveTo(x + jn / 2, tB + 12); g.lineTo(x + jn / 2 + 10, tB); g.lineTo(x + bw - jn / 2 - 10, tB); g.lineTo(x + bw - jn / 2, tB + 12); g.lineTo(x + bw - jn / 2, tG + 4); g.lineTo(x + jn / 2, tG + 4); g.fill();
        for (let i = 0; i < 240; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(20,5,0,.2)'; g.fillRect(x + jn / 2 + 4 + R() * (bw - jn - 8), tB + 6 + R() * hB, 2.5, 2.5); }
        for (let i = 0; i < 60; i++) pebble(x - jn / 2 + R() * jn, tB + 6 + R() * hB, 2 + R() * 3.4, ['#b5a78e', '#cbbfa6', '#948872'][i % 3]);
      }
    });
    g.strokeStyle = '#191a1e'; g.lineWidth = 7; g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, tE + Math.sin(x * 0.04) * 4); g.stroke();
    const rnd = rng(6), joints = []; for (let x = -bw * 0.4; x < W + bw; x += bw) joints.push(x);
    drops = Array.from({ length: Math.round(W / 5) }, () => ({ o: rnd(), v: 0.7 + rnd() * 0.7, j: joints[rnd() * joints.length | 0] + (rnd() - 0.5) * jn * 0.5, s: (rnd() - 0.5) * bw, w: rnd() * 6, r: rnd() }));
  }
  layout();
  return {
    layout,
    draw(t, push) { // rain in the air strip, then down the joints, spreading in the stone, fading in the ground
      const [tB, tG, , tE] = tops, total = H - tB + 120;
      w.clearRect(0, 0, W, H); w.lineCap = 'round';
      for (const d of drops) {
        const y = tB - 120 + ((t * d.v * 80 * (1 + push * 0.5) + d.o * total) % total);
        if (y < tB) continue;
        const k = Math.min(1, Math.max(0, (y - tG) / 260)), x = d.j + d.s * k + Math.sin(y * 0.05 + d.w) * 8 * k;
        w.globalAlpha = y > tE ? Math.max(0, 1 - (y - tE) / (H - tE)) : 1;
        w.fillStyle = '#7fd0f2'; w.beginPath(); w.ellipse(x, y, 2.6, 5.4, 0, 0, 7); w.fill();
      }
      w.globalAlpha = 1;
    }
  };
}

/* ---------- two drives in section ---------- */
export function driveSection(cv, permeable) {
  const W = 640, H = 440, R = rng(permeable ? 4 : 9);
  cv.width = W * 2; cv.height = 660;
  const g = cv.getContext('2d'); g.scale(2, 2); g.translate(0, -62); // shows 62 to 392 of the drawing
  const top = x => 168 + (permeable ? 0 : (x - 120) / 400 * 22); // solid drive falls to the road
  const still = document.createElement('canvas'); still.width = W * 2; still.height = H * 2;
  const s = still.getContext('2d'); s.scale(2, 2);
  s.fillStyle = '#7c4733'; s.fillRect(0, 168, W, H); s.clearRect(528, 160, 112, 44); s.beginPath(); s.moveTo(92, 160); s.lineTo(530, 160); s.lineTo(530, top(530)); s.lineTo(92, top(92)); s.save(); s.clip(); s.clearRect(92, 150, 440, 60); s.restore();
  for (let i = 0; i < 150; i++) { s.fillStyle = ['#6b3a28', '#8d5640', '#5c3122'][i % 3]; s.globalAlpha = 0.55; s.beginPath(); s.ellipse(R() * W, 190 + R() * 250, 5 + R() * 26, 2 + R() * 6, 0, 0, 7); s.fill(); } s.globalAlpha = 1;
  // house wall
  s.fillStyle = '#e3c79a'; s.fillRect(0, 0, 92, 168); s.fillStyle = '#d9d3c4'; s.fillRect(0, 150, 98, 60); s.fillStyle = '#f4f3ee'; s.fillRect(22, 74, 62, 56); s.fillStyle = '#27414f'; s.fillRect(28, 80, 50, 44); s.fillStyle = '#f4f3ee'; s.fillRect(28, 100, 50, 4); s.fillRect(51, 80, 4, 44); s.fillStyle = '#d9d3c4'; s.fillRect(16, 130, 74, 8);
  const depth = permeable ? 150 : 84;
  for (let i = 0; i < (permeable ? 1000 : 620); i++) { const x = 98 + R() * 428, y = top(x) + 34 + R() * (depth - 34); s.fillStyle = ['#8b9196', '#a3a8ab', '#757b81', '#676e74', '#b4b7b8'][R() * 5 | 0]; s.beginPath(); s.ellipse(x, y, 4 + R() * 6, 3 + R() * 4, R() * 3, 0, 7); s.fill(); }
  s.fillStyle = permeable ? '#c9bda4' : '#e4b458'; s.beginPath(); s.moveTo(98, top(98) + 22); s.lineTo(530, top(530) + 22); s.lineTo(530, top(530) + 36); s.lineTo(98, top(98) + 36); s.fill();
  for (let i = 0, x = 100; x < 524; x += 36, i++) { s.save(); s.translate(x, top(x)); s.rotate(permeable ? 0 : 0.055); s.fillStyle = (permeable ? ['#59616b', '#6b737c', '#4e565f'] : BRICKS)[i % 3]; s.fillRect(0, 0, permeable ? 31 : 34.5, 23); s.fillStyle = 'rgba(255,255,255,.22)'; s.fillRect(0, 0, 31, 3); s.restore(); }
  // kerb, road, gully
  s.fillStyle = '#c3c7c9'; s.fillRect(528, 176, 22, 60); s.fillStyle = '#4d5257'; s.fillRect(550, 204, 90, 30); s.fillStyle = '#6f757b'; s.fillRect(550, 234, 90, 22);
  s.fillStyle = '#23313a'; s.fillRect(564, 204, 52, 130); s.fillStyle = '#9aa3a9'; s.fillRect(558, 204, 6, 136); s.fillRect(616, 204, 6, 136); s.fillRect(558, 334, 64, 7);
  const drops = [], N = 110;
  for (let i = 0; i < N; i++) drops.push({ x: 100 + R() * 420, y: -R() * 1600, v: 300 + R() * 160, m: 0 });
  const joint = x => 100 + Math.round((x - 100) / 36) * 36 - 2.5;
  let fill = 0.06;
  return function draw(dt, level, push) { // level is scroll progress through the section, 0 to 1
    g.clearRect(0, 0, W, H); g.drawImage(still, 0, 0, W, H);
    const target = permeable ? 0.03 : clamp(0.06 + level * 1.05, 0, 1);
    fill += (target - fill) * Math.min(1, dt * 3);
    g.fillStyle = 'rgba(70,160,205,.9)'; g.fillRect(564, 334 - fill * 130, 52, fill * 130);
    if (fill > 0.93) { g.fillStyle = 'rgba(70,160,205,.75)'; const w = (fill - 0.93) / 0.07; g.beginPath(); g.ellipse(592, 205, 24 + 48 * w, 3 + 3 * w, 0, 0, 7); g.fill(); }
    if (permeable) { g.fillStyle = 'rgba(70,170,220,.36)'; const h = 8 + level * 52; g.fillRect(98, 318 - h, 430, h); }
    else { g.strokeStyle = 'rgba(95,180,220,.9)'; g.lineWidth = 2 + level * 3.5; g.beginPath(); g.moveTo(100, top(100) - 1); g.lineTo(528, top(528) - 1); g.lineTo(552, 203); g.lineTo(572, 203); g.stroke(); }
    g.lineCap = 'round';
    for (const d of drops) {
      if (d.m === 0) { d.y += d.v * dt * (1 + push); if (d.y >= top(d.x) - 2) { d.y = top(d.x) - 2; d.m = 1; d.t = 0; if (permeable) d.x = joint(d.x); } g.strokeStyle = 'rgba(245,252,255,.85)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(d.x, d.y - 14); g.lineTo(d.x, d.y); g.stroke(); }
      else {
        if (permeable) { d.y += dt * (d.y < 200 ? 46 : 70); if (d.y > 204) d.x += Math.sin(d.y * 0.2 + d.v) * 0.7; if (d.y > 300) d.m = 2; }
        else { d.x += dt * (110 + d.v * 0.25); d.y = d.x < 528 ? top(d.x) - 3 : Math.min(202, d.y + dt * 80); if (d.x > 590) d.m = 2; }
        g.fillStyle = permeable ? '#58c1f5' : '#d8f2ff'; g.beginPath(); g.ellipse(d.x, d.y, permeable ? 2.4 : 4, permeable ? 4.4 : 2, 0, 0, 7); g.fill();
        if (d.m === 2) { d.m = 0; d.x = 100 + R() * 420; d.y = -R() * 120; }
      }
    }
  };
}

/* ---------- planting ---------- */
export function plantsArt(cv) {
  let g, W, H, list = []; const base = () => H - 34;
  function layout() {
    g = fitCanvas(cv); W = cv.clientWidth; H = cv.clientHeight;
    const R = rng(14), inset = Math.min(110, W * 0.09), n = Math.max(7, Math.round(W / 92)); list = [];
    for (let i = 0; i < n; i++) {
      const kind = [0, 1, 2, 3][Math.min(3, Math.floor(i / n * 4))], x = inset + (i + 0.5 + (R() - 0.5) * 0.3) / n * (W - inset * 2), u = H / 420 * (0.86 + R() * 0.3), stems = [];
      const m = [34, 60, 30, 13][kind];
      for (let s = 0; s < m; s++) stems.push({ l: (R() - 0.5) * 2, h: 0.7 + R() * 0.35, w: R() * 6, c: R() });
      list.push({ kind, x, u, stems, d: R() * 0.18 + i / n * 0.28 });
    }
  }
  layout();
  return {
    layout,
    draw(p, t, push) {
      g.clearRect(0, 0, W, H);
      const y0 = base();
      for (const q of list) {
        const gr = clamp((p - q.d) / 0.5); if (!gr) continue;
        q.stems.forEach((s, i) => {
          const r = clamp(gr * 1.4 - (i % 7) * 0.05), sway = Math.sin(t * 1.5 + s.w + q.x * 0.01) * 10 * q.u + push * 60 * q.u;
          if (!r) return;
          g.lineCap = 'round';
          if (q.kind === 0) { // lavender
            const h = 250 * q.u * s.h * r, x = q.x + s.l * 96 * q.u * r + sway * r, y = y0 - h * (1 - Math.abs(s.l) * 0.22);
            g.strokeStyle = s.c > 0.5 ? '#7d9479' : '#93a88c'; g.lineWidth = 3 * q.u; g.beginPath(); g.moveTo(q.x + s.l * 22 * q.u, y0); g.quadraticCurveTo(q.x + s.l * 40 * q.u, y0 - h * 0.6, x, y); g.stroke();
            const f = clamp((r - 0.55) / 0.45); if (f) for (let k = 0; k < 7; k++) { g.fillStyle = ['#6a4c9c', '#8867bd', '#573d87'][(k + i) % 3]; const e = back(f); g.beginPath(); g.ellipse(x + (k % 2 ? 3 : -3) * q.u + s.l * k * 1.6, y - k * 8.5 * q.u, 5.4 * q.u * e, 5 * q.u * e, 0, 0, 7); g.fill(); }
          } else if (q.kind === 1) { // feather grass
            const h = 330 * q.u * s.h * r, x = q.x + s.l * 150 * q.u * r + sway * 2 * r, y = y0 - h * (1 - Math.abs(s.l) * 0.36);
            g.strokeStyle = ['#b99a54', '#cfb676', '#97824a', '#dccb98'][i % 4]; g.lineWidth = (1 + s.c * 1.6) * q.u + 0.4; g.beginPath(); g.moveTo(q.x + s.l * 14 * q.u, y0); g.quadraticCurveTo(q.x + s.l * 30 * q.u, y0 - h, x, y); g.stroke();
            if (r > 0.8) { g.globalAlpha = (r - 0.8) * 4; g.strokeStyle = '#eee1ba'; g.lineWidth = 3.4 * q.u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s.l * 24 * q.u + sway * 0.5, y + 22 * q.u); g.stroke(); g.globalAlpha = 1; }
          } else if (q.kind === 2) { // geranium: lobed leaves, five petal flowers
            const h = 170 * q.u * s.h * r, x = q.x + s.l * 130 * q.u * r + sway * 0.6 * r, y = y0 - h * (1 - Math.abs(s.l) * 0.5);
            g.strokeStyle = '#5d7c4c'; g.lineWidth = 2.6 * q.u; g.beginPath(); g.moveTo(q.x + s.l * 10 * q.u, y0); g.quadraticCurveTo(q.x + s.l * 60 * q.u, y0 - h * 0.8, x, y); g.stroke();
            if (i % 2) { g.fillStyle = s.c > 0.5 ? '#4f7443' : '#658a55'; for (let k = -2; k < 3; k++) { g.save(); g.translate(x, y); g.rotate(k * 0.62 + s.l); g.beginPath(); g.ellipse(0, -15 * q.u * r, 7.5 * q.u * r, 17 * q.u * r, 0, 0, 7); g.fill(); g.restore(); } }
            else { const f = back(clamp((r - 0.6) / 0.4)); if (f > 0) { for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(k * 1.257 + s.w); g.fillStyle = s.c > 0.5 ? '#5a63c4' : '#7379d6'; g.beginPath(); g.ellipse(0, -13 * q.u * f, 10 * q.u * f, 13 * q.u * f, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#f4ecf7'; g.beginPath(); g.arc(x, y, 5 * q.u * f, 0, 7); g.fill(); } }
          } else { // hart's tongue fern: single straps that uncurl
            const h = 250 * q.u * s.h * r, x = q.x + s.l * 165 * q.u * r + sway * 0.7 * r, y = y0 - h * (1 - Math.abs(s.l) * 0.55), mx = q.x + s.l * 40 * q.u, my = y0 - h * 1.05, w = 15 * q.u * r;
            g.fillStyle = ['#3d6a47', '#4d7f55', '#335b3d'][i % 3]; g.beginPath(); g.moveTo(q.x - 3, y0);
            g.quadraticCurveTo(mx - w * 1.6, my, x, y); g.quadraticCurveTo(mx + w * 1.6, my + w, q.x + 3, y0); g.fill();
            g.strokeStyle = '#86ac7d'; g.lineWidth = 2 * q.u; g.beginPath(); g.moveTo(q.x, y0); g.quadraticCurveTo(mx, my + w * 0.4, x, y); g.stroke();
          }
        });
      }
      for (let x = -20, i = 0; x < W; x += 104, i++) { const k = clamp(p * 5 - x / W * 1.6), y = y0 + (1 - k) * 60; g.fillStyle = ['#a5583f', '#8b4637', '#b96a4e', '#74383a'][i % 4]; g.fillRect(x, y, 101, 40); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y, 101, 5); }
    }
  };
}

/* ---------- the name, laid in herringbone ---------- */
export function wordArt(cv) {
  let g, W, H, units;
  function layout() {
    g = fitCanvas(cv); W = cv.clientWidth; H = cv.clientHeight;
    const B = Math.max(16, W / 52), R = rng(2);
    units = bondUnits('herringbone45', 0, 0, W / B * 0.2, H / B * 0.2).map(u => ({ x: u.x / 0.2 * B, y: u.y / 0.2 * B, a: u.a, c: ['#b5664f', '#e4b458', '#c27a5c', '#d8a94f', '#a3533d', '#cf9a6a'][R() * 6 | 0], r: R(), B }));
  }
  layout();
  return {
    layout,
    draw(p) {
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
      for (const u of units) { const t = clamp((p * 1.5 - u.x / W - u.r * 0.14) / 0.2); if (t > 0) brick(g, u.x, u.y - (1 - t) * (1 - t) * 80, u.a + (1 - t) * (u.r - 0.5) * 4, u.B, u.B / 2, u.c, 1 - t); }
      g.globalCompositeOperation = 'destination-in';
      let fs = H; g.textBaseline = 'middle'; g.textAlign = 'left';
      g.font = `800 ${fs}px Rokkitt, Rockwell, serif`;
      fs *= Math.min(1, W * 0.985 / g.measureText('Tamp and Fall').width);
      g.font = `800 ${fs}px Rokkitt, Rockwell, serif`;
      g.fillText('Tamp and Fall', 0, H / 2);
      g.globalCompositeOperation = 'source-over';
    }
  };
}
