/* Drawings for every visitor, then motion only when html.motion is set and GSAP and Lenis have loaded.
   Reading text never animates. Headings are complete within 400 ms of arriving. */
import { bondsArt, bondSample, BOND_ORDER, groundArt, driveSection, bayArt, specArt, wordArt } from './art.js';
import { createScene, STAGES } from './scene.js';
import { MATERIALS } from './estimate.js';

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const { gsap, ScrollTrigger, SplitText, Lenis } = window;
const motion = root.classList.contains('motion') && gsap && ScrollTrigger && SplitText && Lenis;
if (!motion) root.classList.remove('motion');

/* ---------- drawn for everyone ---------- */
const bonds = bondsArt($('.bonds-canvas')), word = wordArt($('.foot-word'));
const ground = groundArt($('.ground'), $('.ground-still'), $('.ground-water'));
const samples = $$('.bond-list li').map(li => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); li.append(c); return c; });
const drawSamples = () => samples.forEach((c, i) => c.clientWidth && bondSample(c, BOND_ORDER[i]));
const sections = $$('.rule-pair figure').map((f, i) => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); f.append(c); return driveSection(c, i === 1); });
$$('.tapes li').forEach(li => {
  const [lo, hi] = MATERIALS[li.dataset.mat].rate, t = document.createElement('div');
  t.className = 'tape'; t.setAttribute('aria-hidden', 'true');
  t.innerHTML = `<div class="tape-case"></div><div class="tape-win"><div class="tape-blade" style="width:${hi / 160 * 100}%"><div class="tape-zone" style="width:${(hi - lo) / hi * 100}%"></div></div></div>`;
  li.append(t);
});

/* three.js is one download, shared by the opening, the week and the planting bed */
let three;
const getThree = () => (three ||= import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'));
/* the week without WebGL: the same days as still renders */
const dayItems = $$('.days li');
let setDay = k => { dayItems.forEach((li, i) => { li.classList.toggle('on', i === k); li.classList.toggle('done', i < k); $('button', li).setAttribute('aria-pressed', String(i === k)); }); $('.week-img').src = `img/day-${k + 1}.webp`; };
dayItems.forEach((li, k) => $('button', li).addEventListener('click', () => pickDay(k)));
let pickDay = k => setDay(k);

let wp = 1, bp = { p: motion ? 0 : 3 }, w0 = innerWidth;
function paint() {
  drawSamples(); bonds.draw(bp.p); bayArt($('.bay-canvas')); word.draw(wp); ground.draw(3, 0);
  sections.forEach(d => { for (let i = 0; i < 120; i++) d(0.05, 0.75, 0); });
}
const relayout = () => { [bonds, word, ground].forEach(a => a.layout()); paint(); };
paint();
addEventListener('resize', () => { if (innerWidth !== w0) { w0 = innerWidth; relayout(); } });
document.fonts?.ready.then(() => { relayout(); if (motion) start(); }); // text height sets where the soil layers sit

function start() {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lenis = new Lenis({ lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (!location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  const small = matchMedia('(max-width: 900px)').matches;
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = $(a.getAttribute('href')); if (!t) return;
    e.preventDefault();
    lenis.scrollTo(t.id === 'top' ? 0 : t, { duration: 1.3 });
    t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }));
  let push = 0; // scroll speed, about -1 to 1, shared by the sway and rain drawings
  gsap.ticker.add(() => { push += (gsap.utils.clamp(-1, 1, lenis.velocity / 60) - push) * 0.08; });

  const live = (sel, fn) => { let on = false; ScrollTrigger.create({ trigger: sel, start: 'top bottom', end: 'bottom top', onToggle: s => { on = s.isActive; } }); gsap.ticker.add(t => { if (on) fn(t); }); };
  hero(); rest(); headings(); staff(); ScrollTrigger.refresh();

  function headings() { // laid like blocks in 0.36 s, started by time on arrival, so a heading never rests half laid
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const s = SplitText.create(e.target, { type: 'words,chars', wordsClass: 'split-w', aria: 'auto' });
      setTimeout(() => s.revert(), 400); // hard stop, so a slow machine still shows the finished heading
      gsap.from(s.chars, { y: -34, rotation: i => (i % 2 ? 40 : -40), duration: 0.24, stagger: { amount: 0.12 }, ease: 'back.out(1.5)' });
    }));
    $$('section:not(.hero) h2').forEach(h => io.observe(h));
  }

  /* ---------- hero ---------- */
  async function hero() {
    const st = { p: 0 }, lis = $$('.build li'), cells = $$('.course li');
    let now = -2, model = null, seen = true;
    const show = k => {
      if (k === now) return;
      now = k;
      lis.forEach((li, i) => li.classList.toggle('on', i === Math.max(0, k)));
      specArt($('.spec'), Math.max(0, k));
      cells.forEach((c, i) => { c.classList.toggle('laid', i <= k); c.classList.toggle('now', i === k); if (i === k) $('button', c).setAttribute('aria-current', 'step'); else $('button', c).removeAttribute('aria-current'); });
      gsap.set('.board, .pegs', { visibility: k < 0 ? 'hidden' : 'visible' });
      gsap.set('.hero-intro', { visibility: k < 0 ? 'visible' : 'hidden' });
    };
    const apply = () => {
      let k = -1; STAGES.forEach((s, i) => { if (st.p >= s - 0.015) k = i; });
      show(k);
      if (model) { model.st.p = st.p; gsap.set('.hero-wet', { opacity: model.st.wet * 0.7 }); }
    };
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: small ? '+=520%' : '+=620%', pin: true, scrub: 0.5 } });
    tl.to(st, { p: 1, duration: 1, ease: 'none', onUpdate: apply });
    apply();
    $$('.course button').forEach((b, i) => b.addEventListener('click', () => { const t = tl.scrollTrigger, next = STAGES[i + 1] || 0.97; lenis.scrollTo(t.start + (t.end - t.start) * (STAGES[i] * 0.4 + next * 0.6), { duration: 1.2 }); }));
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: s => { seen = s.isActive; } });
    try {
      const THREE = await getThree();
      const canvas = $('.stage-canvas'), m = createScene(THREE, canvas);
      const size = () => {
        m.resize(canvas.clientWidth, canvas.clientHeight, Math.min(small ? 1.5 : 1.75, devicePixelRatio || 1));
        const c = canvas.getBoundingClientRect(), s = $('.board').getBoundingClientRect();
        m.st.free = innerWidth > 900 ? 1 - (s.right + 26 - c.left) / c.width : 1; // the sign stands clear of the model
      };
      size();
      new ResizeObserver(size).observe(canvas);
      model = m; m.st.intro = 0; apply(); m.frame(0);
      $('.stage').classList.add('live');
      gsap.to(m.st, { intro: 1, duration: 2.4, ease: 'power3.out' });
      m.house.children.forEach((o, i) => { const y = o.position.y; gsap.from(o.position, { y: y + 5 + (i % 5) * 0.8, duration: 0.75, delay: 0.1 + i * 0.011, ease: 'bounce.out' }); gsap.from(o.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.3, delay: 0.1 + i * 0.011, ease: 'power2.out' }); });
      gsap.from(m.plot.scale, { x: 0.3, z: 0.3, duration: 0.8, ease: 'back.out(1.4)' });
      gsap.ticker.add(t => { if (seen) m.frame(t); });
    } catch (err) { console.warn('3D model unavailable, showing the still.', err.message); }
  }

  function rest() {

    /* bonds: the same blocks walk from one bond to the next */
    const items = $$('.bond-list li');
    const drawBonds = () => bonds.draw(bp.p);
    if (!small) {
      // scroll picks the bond, time lays it, so the floor always comes to rest finished
      let want = 0;
      ScrollTrigger.create({ trigger: '.bonds-pin', start: 'top top', end: '+=240%', pin: true, onUpdate: s => {
        const k = Math.min(3, Math.floor(s.progress * 4));
        if (k === want) return;
        want = k;
        items.forEach((li, i) => li.classList.toggle('on', i === k));
        gsap.to(bp, { p: k, duration: 0.8, ease: 'power1.inOut', overwrite: true, onUpdate: drawBonds });
      } });
      items[0].classList.add('on');
      drawBonds();
    }

    /* swatches and the sheet: each block presses down under the pointer */
    $$('#materials label').forEach(l => l.addEventListener('change', () => gsap.fromTo($('canvas', l), { scale: 1.18 }, { scale: 1, duration: 0.35, ease: 'back.out(2)' })));

    live('.ground', t => ground.draw(t, Math.abs(push)));

    let level = 0, last = 0;
    ScrollTrigger.create({ trigger: '.rule-pair', start: 'top 70%', end: 'bottom 60%', onUpdate: s => { level = s.progress; } });
    live('.rule', t => { const dt = Math.min(0.05, t - last); last = t; sections.forEach(d => d(dt, level, Math.abs(push) * 1.5)); });
    week(); bed();

    $$('.tapes li').forEach(li => gsap.fromTo($('.tape-blade', li), { xPercent: -30 }, { xPercent: 0, ease: 'power1.out', scrollTrigger: { trigger: li, start: 'top bottom', end: 'top 80%', scrub: 0.3 } }));

    /* the name is laid in blocks, quickly, when the footer arrives */
    const o = { p: 0 };
    wp = 0; word.draw(0);
    gsap.to(o, { p: 1, duration: 0.4, ease: 'none', onUpdate: () => { wp = o.p; word.draw(wp); }, scrollTrigger: { trigger: '.foot', start: 'top bottom' } });
  }

  /* one drive, one camera: scroll or a press picks the day, the work moves to the end of that day and stops there */
  async function week() {
    const ENDS = [0.156, 0.272, 0.56, 0.742, 0.845], st = { p: 0 };
    let now = -1, model = null, seen = false;
    const go = k => {
      if (k === now) return;
      now = k; setDay(k);
      gsap.to(st, { p: ENDS[k], duration: 1.1, ease: 'power1.inOut', overwrite: true });
    };
    const trig = ScrollTrigger.create({ trigger: '.week', start: 'top top', end: 'bottom bottom', onUpdate: s => go(Math.min(4, Math.floor(s.progress * 5))) });
    ScrollTrigger.create({ trigger: '.week', start: 'top bottom', end: 'bottom top', onToggle: s => { seen = s.isActive; } });
    pickDay = k => lenis.scrollTo(trig.start + (trig.end - trig.start) * (k + 0.5) / 5, { duration: 0.8 });
    go(0);
    const THREE = await getThree().catch(() => null);
    if (!THREE) return;
    const canvas = $('.week-stage canvas'), m = createScene(THREE, canvas);
    m.st.crop = 6.3; m.st.fix = [0.68, 0.58];
    const size = () => m.resize(canvas.clientWidth, canvas.clientHeight, Math.min(1.5, devicePixelRatio || 1));
    $('.week-stage').classList.add('live'); // shown first, so it has a size to measure
    let drawn = -1;
    size(); new ResizeObserver(() => { size(); drawn = -1; }).observe(canvas);
    model = m; m.st.p = st.p; m.frame(0);
    gsap.ticker.add(t => { if (!seen || st.p === drawn) return; drawn = model.st.p = st.p; model.frame(t); });
  }

  async function bed() {
    const THREE = await getThree().catch(() => null);
    if (!THREE) return;
    const { createBed } = await import('./planting.js'), canvas = $('.bed canvas'), b = createBed(THREE, canvas);
    const size = () => b.resize(canvas.clientWidth, canvas.clientHeight, Math.min(1.5, devicePixelRatio || 1));
    $('.bed').classList.add('live');
    size(); b.frame(0, 0); new ResizeObserver(() => { size(); b.frame(0, 0); }).observe(canvas);
    live('.plants', t => b.frame(t, push));
  }

  function staff() { // the pointer on the staff reads the section you are in
    const links = $$('.rail nav a'), targets = links.map(a => $(a.getAttribute('href'))), mark = $('.staff-mark');
    let now = -2;
    const read = () => {
      let k = -1; targets.forEach((t, i) => { if (t.getBoundingClientRect().top < innerHeight * 0.45) k = i; });
      if (k === now) return;
      now = k;
      links.forEach((a, i) => { a.classList.toggle('here', i === k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      gsap.fromTo('.brand-blocks rect', { rotation: 0 }, { rotation: 180, transformOrigin: '50% 50%', duration: 0.35, stagger: 0.04, ease: 'power2.inOut', overwrite: true }); // turns over once and ends assembled
      mark.style.visibility = k < 0 ? 'hidden' : 'visible';
      if (k < 0) return;
      const r = links[k].getBoundingClientRect();
      mark.style.transform = `translateY(${r.top + r.height / 2}px)`; // same moment as the bold label
    };
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: read });
    addEventListener('resize', () => { now = -2; read(); });
    read();
  }
}
