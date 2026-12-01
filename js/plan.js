/* The estimator: a drawing sheet 10 by 7 metres, choices, live price and the enquiry form. Works without GSAP. */
import { MATERIALS, BASES, DRAINS, BONDS, estimate, area, perimeter, checkEnquiry } from './estimate.js';
import { bondUnits, rng } from './bonds.js';

const $ = (s, c = document) => c.querySelector(s);
const MW = 10, MH = 7, PAD = 0.7;
const SHAPES = {
  one: [[3.4, 0.9], [6.2, 0.9], [6.2, 5.8], [3.4, 5.8]],
  two: [[2, 0.9], [7.6, 0.9], [7.6, 5.8], [2, 5.8]],
  ell: [[1.8, 0.9], [5.2, 0.9], [5.2, 2.9], [8.4, 2.9], [8.4, 5.9], [1.8, 5.9]],
  patio: [[1.6, 0.9], [7.8, 0.9], [7.8, 3.6], [5.4, 5.2], [1.6, 4.4]]
};
const state = { points: toPoints('ell'), place: 'front', material: 'block', bond: 'herringbone45', base: 'soil', drain: 'border' };
function toPoints(k) { return SHAPES[k].map(([x, y]) => ({ x, y })); }
const form = $('#estimator'), plan = $('#plan'), canvas = $('canvas', plan), svg = $('svg', plan), holder = $('.plan-handles');
const g = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gbp = n => '£' + n.toLocaleString('en-GB');

/* ---------- choices ---------- */
function radios(root, name, items) {
  root.innerHTML = Object.entries(items).map(([k, v]) => `<label><input type="radio" name="${name}" value="${k}"${state[name] === k ? ' checked' : ''}><span><canvas width="200" height="110" aria-hidden="true"></canvas><b>${v.name}</b></span></label>`).join('');
}
radios($('#materials'), 'material', MATERIALS);
radios($('#bases'), 'base', BASES);
radios($('#drains'), 'drain', DRAINS);
const bondItems = () => Object.fromEntries(MATERIALS[state.material].bonds.map(b => [b, BONDS[b]]));
radios($('#bond-opts'), 'bond', bondItems());

function unitsFor(mat, bond, w, h) {
  const m = MATERIALS[mat], R = rng(5);
  if (!m.bonds.length) { // loose stones, one per 9 cm cell, pushed about
    const out = [];
    for (let y = 0; y < h; y += 0.09) for (let x = 0; x < w; x += 0.09) out.push({ x: x + R() * 0.09, y: y + R() * 0.09, a: R() * 3, c: m.colours[R() * m.colours.length | 0], r: 0.035 + R() * 0.035 });
    return out;
  }
  return bondUnits(bond, 0, 0, w, h, ...m.size).map(u => ({ ...u, c: m.colours[R() * m.colours.length | 0] }));
}
function drawUnit(c, u, size, s, k) {
  c.save();
  c.translate(u.x * s, u.y * s); c.rotate(u.a + (1 - k) * 0.5);
  if (u.r) { c.scale(k, k); c.fillStyle = u.c; c.beginPath(); c.ellipse(0, 0, u.r * s, u.r * s * 0.75, 0, 0, 7); c.fill(); c.restore(); return; }
  const z = 1 + (1 - k) * 0.9, w = size[0] * s * z, h = size[1] * s * z, j = Math.max(0.6, 0.008 * s);
  c.globalAlpha = Math.min(1, k * 1.6);
  if (k < 1) { c.fillStyle = 'rgba(40,20,30,.3)'; c.fillRect(-w / 2 + (1 - k) * 14, -h / 2 + (1 - k) * 18, w, h); }
  c.fillStyle = u.c; c.fillRect(-w / 2 + j / 2, -h / 2 + j / 2, w - j, h - j);
  if (h > 5) { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-w / 2 + j / 2, -h / 2 + j / 2, w - j, Math.max(0.8, h * 0.1)); c.fillStyle = 'rgba(30,10,20,.2)'; c.fillRect(-w / 2 + j / 2, h / 2 - j / 2 - Math.max(0.8, h * 0.1), w - j, Math.max(0.8, h * 0.1)); }
  c.restore();
}
/* every choice is a drawn sample of the thing itself */
function sample(c, name, k) {
  const R = rng(9), W = 200, H = 110, rect = (f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const bits = (cols, n, lo, hi) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[R() * cols.length | 0]; c.beginPath(); c.ellipse(R() * W, R() * H, lo + R() * (hi - lo), (lo + R() * (hi - lo)) * 0.75, R() * 3, 0, 7); c.fill(); } };
  const pave = (mat, bond) => {
    const m = MATERIALS[mat], s = m.size[0] > 0.5 ? (name === 'bond' ? 60 : 110) : 190;
    rect(m.bonds.length ? '#3b3036' : '#9d8b70', 0, 0, W, H);
    unitsFor(mat, bond, W / s + 0.1, H / s + 0.1).forEach(u => drawUnit(c, u, m.size, s, 1));
  };
  if (name === 'material') pave(k, MATERIALS[k].bonds[0] === 'herringbone45' ? 'herringbone45' : 'stretcher');
  else if (name === 'bond') pave(state.material, k);
  else if (name === 'base') {
    if (k === 'soil') { rect('#6d4733', 0, 0, W, H); bits(['#553524', '#7d5540', '#8a6148'], 160, 1, 5); for (let i = 0; i < 260; i++) { c.strokeStyle = ['#6c8846', '#86a05a', '#587338'][i % 3]; c.lineWidth = 2; const x = R() * W, y = 20 + R() * 34; c.beginPath(); c.moveTo(x, y + 12); c.lineTo(x + (R() - 0.5) * 9, y - 8); c.stroke(); } }
    if (k === 'sound') { rect('#5d6367', 0, 0, W, H); bits(['#8b9196', '#a3a8ab', '#757b81', '#b98f7a', '#676e74'], 260, 4, 11); }
    if (k === 'concrete') { rect('#b4b3ab', 0, 0, W, H); bits(['#a6a59d', '#c2c1b9', '#98978f'], 260, 0.6, 2.4); c.strokeStyle = '#56544e'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 34); c.lineTo(46, 46); c.lineTo(78, 30); c.lineTo(120, 58); c.lineTo(200, 48); c.moveTo(78, 30); c.lineTo(92, 0); c.moveTo(120, 58); c.lineTo(104, 110); c.stroke(); }
    if (k === 'clay') { rect('#8c5238', 0, 0, W, H); for (let i = 0; i < 26; i++) { c.fillStyle = ['#7a4530', '#a0644a', '#6d3b28'][i % 3]; c.globalAlpha = 0.7; c.beginPath(); c.ellipse(R() * W, R() * H, 14 + R() * 34, 4 + R() * 8, 0.1, 0, 7); c.fill(); } c.globalAlpha = 0.8; c.fillStyle = '#9fb9c4'; c.beginPath(); c.ellipse(128, 74, 44, 13, -0.06, 0, 7); c.fill(); c.globalAlpha = 1; }
  } else if (name === 'drain') { // a cut through the edge of the drive
    rect('#ccd7db', 0, 0, W, H); rect('#7c4733', 0, 52, W, H);
    for (let x = 0; x < 110; x += 28) { rect('#9c4a38', x, 46 + x * 0.03, 26, 14); }
    c.strokeStyle = c.fillStyle = '#2f83ad'; c.lineWidth = 5; c.lineCap = 'round';
    const flow = pts => { c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.stroke(); };
    if (k === 'border') { rect('#4a2d1f', 114, 54, 86, 30); for (let i = 0; i < 40; i++) { c.strokeStyle = ['#6c8846', '#8a6cc0', '#586f3d'][i % 3]; c.lineWidth = 3; const x = 120 + R() * 76; c.beginPath(); c.moveTo(x, 56); c.lineTo(x + (R() - 0.5) * 14, 22 + R() * 14); c.stroke(); } c.strokeStyle = '#2f83ad'; c.lineWidth = 5; flow([[8, 42], [112, 46], [130, 62], [150, 84]]); }
    if (k === 'soakaway') { rect('#4e565b', 124, 66, 62, 40); for (let y = 70; y < 104; y += 12) for (let x = 128; x < 182; x += 12) rect('#97a1a6', x, y, 8, 8); flow([[8, 42], [112, 46], [120, 56], [138, 78]]); }
    if (k === 'road') { rect('#c3c7c9', 114, 48, 16, 34); rect('#ccd7db', 130, 48, 70, 18); rect('#4d5257', 130, 64, 70, 20); flow([[8, 42], [112, 45], [134, 48], [142, 60], [186, 60]]); }
  } else { // place: plan of house, drive and road or lawn
    rect('#86996a', 0, 0, W, H); rect('#59616b', 0, name === 'place' && k === 'front' ? 92 : 200, W, 18);
    const hy = k === 'front' ? 6 : 58;
    rect('#6b5861', 52, hy, 100, 44); rect('#7d6a73', 52, hy, 100, 22);
    if (k === 'front') { rect('#9c4a38', 100, 50, 44, 42); rect('#e9eef0', 110, 56, 24, 32); rect('#2b343b', 113, 63, 18, 7); rect('#2b343b', 113, 78, 18, 5); }
    else { rect('#c9ab82', 62, 12, 80, 46); c.strokeStyle = '#8a7456'; c.lineWidth = 1.5; for (let x = 82; x < 142; x += 20) { c.beginPath(); c.moveTo(x, 12); c.lineTo(x, 58); c.stroke(); } for (let y = 27; y < 58; y += 15) { c.beginPath(); c.moveTo(62, y); c.lineTo(142, y); c.stroke(); } }
  }
}
function samples(name) { form.querySelectorAll(`input[name="${name}"]`).forEach(i => sample(i.parentElement.querySelector('canvas').getContext('2d'), name, i.value)); }
['place', 'material', 'bond', 'base', 'drain'].forEach(samples);

/* ---------- drawing sheet ---------- */
let units = [], born = [], S = 60, raf = 0, live = reduce;
function reset() { units = unitsFor(state.material, state.bond, MW, MH); born = new Array(units.length).fill(0); }
function inside(x, y) {
  let on = false;
  const p = state.points;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > y) !== (p[j].y > y) && x < (p[j].x - p[i].x) * (y - p[i].y) / (p[j].y - p[i].y) + p[i].x) on = !on;
  return on;
}
function mark(stagger) { // units entering the outline start their drop now, units leaving it are lifted
  const now = performance.now(), m = MATERIALS[state.material].size, r = Math.max(...m) / 2;
  const top = Math.min(...state.points.map(p => p.y));
  units.forEach((u, i) => {
    const on = inside(u.x, u.y) || inside(u.x - r, u.y) || inside(u.x + r, u.y) || inside(u.x, u.y - r) || inside(u.x, u.y + r);
    if (on && !born[i]) born[i] = reduce ? 1 : now + (stagger ? (u.y - top) * 260 + u.x * 60 : 0);
    else if (!on) born[i] = 0;
  });
}
function paint() {
  raf = 0;
  const now = performance.now(), m = MATERIALS[state.material], p = state.points;
  let busy = false;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
  const k = canvas.width / MW;
  g.strokeStyle = 'rgba(70,120,150,.28)'; g.lineWidth = 1;
  for (let x = 0; x <= MW; x += 0.5) { g.globalAlpha = x % 1 ? 0.5 : 1; g.beginPath(); g.moveTo(x * k, 0); g.lineTo(x * k, canvas.height); g.stroke(); }
  for (let y = 0; y <= MH; y += 0.5) { g.globalAlpha = y % 1 ? 0.5 : 1; g.beginPath(); g.moveTo(0, y * k); g.lineTo(canvas.width, y * k); g.stroke(); }
  g.globalAlpha = 1;
  g.save();
  g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x * k, q.y * k)); g.closePath();
  g.fillStyle = m.bonds.length ? '#d9ac58' : '#9d8b70'; g.fill();
  g.clip();
  if (live) units.forEach((u, i) => {
    if (!born[i]) return;
    const t = Math.min(1, (now - born[i]) / 320);
    if (t < 1) busy = true;
    if (t > 0) drawUnit(g, u, m.size, k, t);
  });
  g.restore();
  g.lineWidth = Math.max(3, 0.055 * k); g.strokeStyle = '#3f2a38'; g.lineJoin = 'miter';
  g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x * k, q.y * k)); g.closePath(); g.stroke();
  const mini = $('#o-mini'); mini.width = canvas.width; mini.height = canvas.height; mini.getContext('2d').drawImage(canvas, 0, 0);
  if (busy) queue();
}
const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };

const handles = [];
let chosen = 0;
function buildHandles() {
  holder.textContent = ''; handles.length = 0;
  state.points.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'handle';
    b.addEventListener('focus', () => { chosen = i; });
    b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); b.classList.add('held'); chosen = i; });
    b.addEventListener('pointermove', e => {
      if (!b.hasPointerCapture(e.pointerId)) return;
      const r = plan.getBoundingClientRect();
      move(i, (e.clientX - r.left) / r.width * MW, (e.clientY - r.top) / r.height * MH);
    });
    const stop = () => b.classList.remove('held');
    b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop);
    b.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      if (!d) return;
      e.preventDefault();
      move(i, state.points[i].x + d[0], state.points[i].y + d[1]);
    });
    holder.append(b); handles.push(b);
  });
}
const snap = (v, max) => Math.round(Math.min(max - PAD, Math.max(PAD, v)) * 10) / 10;
function move(i, x, y) {
  state.points[i] = { x: snap(x, MW), y: snap(y, MH) };
  document.querySelectorAll('[data-shape]').forEach(b => b.setAttribute('aria-pressed', 'false'));
  mark(false); overlay(); quote();
}
function overlay() {
  const w = plan.clientWidth, h = plan.clientHeight; S = w / MW;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const p = state.points;
  let out = `<g class="ends"><rect width="${w}" height="${S * 0.48}" fill="#9c4a38"/><text x="14" y="${S * 0.24 + 6}">House</text>`;
  if (state.place === 'front') out += `<rect y="${h - S * 0.48}" width="${w}" height="${S * 0.48}" fill="#4d5560"/><text x="14" y="${h - S * 0.24 + 6}">Road</text>`;
  out += '</g>';
  let sign = 0;
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; sign += a.x * b.y - b.x * a.y; });
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L * S < 76) return;
    // label sits just inside the edge, where neither the house nor the handles cover it
    const nx = -(b.y - a.y) / L * Math.sign(sign), ny = (b.x - a.x) / L * Math.sign(sign);
    out += `<text text-anchor="middle" x="${((a.x + b.x) / 2 * S + nx * 32).toFixed(1)}" y="${((a.y + b.y) / 2 * S + ny * 20 + 6).toFixed(1)}">${L.toFixed(1)} m</text>`;
  });
  svg.innerHTML = out;
  handles.forEach((b, i) => {
    b.style.left = p[i].x / MW * 100 + '%'; b.style.top = p[i].y / MH * 100 + '%';
    b.setAttribute('aria-label', `Corner ${i + 1} of ${p.length}, ${p[i].x.toFixed(1)} m across, ${p[i].y.toFixed(1)} m down`);
  });
  queue();
}

/* ---------- price ---------- */
const shown = { low: 0, high: 0 };
let tick = 0, result;
function count(low, high) {
  const from = { ...shown }, t0 = performance.now();
  (function step(now) {
    const t = reduce ? 1 : Math.min(1, Math.max(0, (now - t0) / 450)), e = 1 - (1 - t) ** 3;
    shown.low = Math.round(from.low + (low - from.low) * e); shown.high = Math.round(from.high + (high - from.high) * e);
    $('#o-low').textContent = gbp(shown.low); $('#o-high').textContent = gbp(shown.high);
    $('#o-tag').textContent = `${gbp(shown.low)} to ${gbp(shown.high)} including VAT at 20%`;
    $('#o-mini-text').textContent = `${result.m2} m² in ${MATERIALS[state.material].name.toLowerCase()}, ${gbp(shown.low)} to ${gbp(shown.high)} including VAT`;
    if (t < 1) tick = requestAnimationFrame(step);
  })(t0);
}
function quote() {
  cancelAnimationFrame(tick);
  $('#o-area').textContent = area(state.points).toFixed(1);
  $('#o-edge').textContent = perimeter(state.points).toFixed(1);
  const r = result = estimate(state);
  $('#o-ok').hidden = $('#o-rule').hidden = !r.ok;
  $('#o-bad').hidden = r.ok;
  $('#o-tag').hidden = !r.ok;
  if (!r.ok) { $('#o-mini-text').textContent = r.reason; $('#o-bad').textContent = r.reason; $('#o-notes').textContent = ''; return; }
  count(...r.total);
  $('#o-net').textContent = r.net.map(gbp).join(' to ');
  $('#o-vat').textContent = r.vat.map(gbp).join(' to ');
  $('#o-days').textContent = r.days[0] === r.days[1] ? r.days[0] : r.days.join(' to ');
  $('#units-row').hidden = !r.units;
  $('#o-units').textContent = r.units.toLocaleString('en-GB') + (MATERIALS[state.material].size[0] > 0.5 ? ' slabs' : ' blocks');
  $('#o-rule').dataset.level = r.rule.level; $('#o-rule p').textContent = r.rule.text;
  $('#o-notes').innerHTML = r.notes.map(n => `<li>${n}</li>`).join('');
}
function gates() {
  const m = MATERIALS[state.material];
  $('#bond-set').hidden = !m.bonds.length;
  $('#drain-set').hidden = state.place === 'back' || m.permeable;
}
form.addEventListener('change', e => {
  const { name, value, type } = e.target;
  if (type !== 'radio') return;
  state[name] = value;
  if (name === 'material') {
    if (!MATERIALS[value].bonds.includes(state.bond)) state.bond = MATERIALS[value].bonds[0] || null;
    if (MATERIALS[value].bonds.length) radios($('#bond-opts'), 'bond', bondItems());
  }
  if (name === 'material' || name === 'bond') { reset(); mark(true); }
  if (name === 'material') samples('bond');
  gates(); overlay(); quote();
});
document.querySelectorAll('[data-shape]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('[data-shape]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
  state.points = toPoints(b.dataset.shape);
  if (b.dataset.shape === 'patio' || state.place === 'back') {
    state.place = b.dataset.shape === 'patio' ? 'back' : 'front';
    form.elements.place.value = state.place;
  }
  chosen = 0; born.fill(0); buildHandles(); mark(true); gates(); overlay(); quote();
}));
$('#add-corner').addEventListener('click', () => {
  const p = state.points;
  if (p.length >= 10) return;
  const len = p.map((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(b.x - a.x, b.y - a.y); }), i = len.indexOf(Math.max(...len)), a = p[i], b = p[(i + 1) % p.length];
  p.splice(i + 1, 0, { x: snap((a.x + b.x) / 2, MW), y: snap((a.y + b.y) / 2, MH) });
  buildHandles(); mark(false); overlay(); quote(); handles[i + 1].focus({ preventScroll: true });
});
$('#drop-corner').addEventListener('click', () => {
  if (state.points.length <= 3) return;
  state.points.splice(Math.min(chosen, state.points.length - 1), 1);
  chosen = 0; buildHandles(); mark(false); overlay(); quote();
});

/* ---------- enquiry ---------- */
form.addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(['name', 'email', 'district', 'note'].map(k => [k, form.elements[k].value]));
  const errs = checkEnquiry(f), sent = $('#sent');
  sent.textContent = '';
  ['name', 'email', 'district'].forEach(k => {
    const input = form.elements[k];
    $('#e-' + k).textContent = errs[k] || '';
    input.setAttribute('aria-invalid', String(!!errs[k])); input.setAttribute('aria-describedby', 'e-' + k);
  });
  const first = Object.keys(errs)[0];
  if (first) { form.elements[first].focus(); return; }
  if (!result.ok) { sent.textContent = result.reason; sent.focus(); return; }
  try {
    const all = JSON.parse(localStorage.getItem('tamp-enquiries') || '[]');
    all.push({ ...f, job: { ...state }, total: result.total, days: result.days });
    localStorage.setItem('tamp-enquiries', JSON.stringify(all));
    sent.textContent = `Saved on this device, ${f.name.trim()}: ${result.m2} m² at ${gbp(result.total[0])} to ${gbp(result.total[1])} including VAT. Online enquiries are not switched on yet, so nothing has been sent to us.`;
  } catch {
    sent.textContent = 'This browser would not save the enquiry, and nothing has been sent. Online enquiries are not switched on yet.';
  }
  sent.focus();
});

function fit() { canvas.width = plan.clientWidth * Math.min(2, devicePixelRatio || 1); canvas.height = canvas.width * MH / MW; overlay(); }
reset(); buildHandles(); gates(); quote(); fit();
new ResizeObserver(fit).observe(plan);
if (reduce) mark(false);
else new IntersectionObserver((en, io) => { if (en.some(x => x.isIntersecting)) { io.disconnect(); live = true; mark(true); queue(); } }, { rootMargin: '0px 0px -30% 0px' }).observe(plan);
queue();
