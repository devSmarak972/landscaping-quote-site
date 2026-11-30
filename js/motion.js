/* Drawings for every visitor, then motion only when html.motion is set and GSAP and Lenis have loaded. */
import { bondsArt, coreArt, streaks, driveSection, plantsArt, wordArt } from './art.js';
import { createScene, STAGES } from './scene.js';
import { MATERIALS } from './estimate.js';

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const { gsap, ScrollTrigger, SplitText, Lenis } = window;
const motion = root.classList.contains('motion') && gsap && ScrollTrigger && SplitText && Lenis;
if (!motion) root.classList.remove('motion');

/* ---------- drawn for everyone ---------- */
['.bonds', '.price', '.week', '.rates', '.faq', '.foot'].forEach(s => { const k = document.createElement('div'); k.className = 'kerb-row'; k.setAttribute('aria-hidden', 'true'); k.innerHTML = '<i></i>'; $(s).before(k); });
coreArt($('.core'));
const bonds = bondsArt($('.bonds-canvas')), rainBack = streaks($('.rain-canvas')), plants = plantsArt($('.plants-canvas')), word = wordArt($('.foot-word'));
const sections = $$('.rain-pair figure').map((f, i) => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); f.append(c); return driveSection(c, i === 1); });
$$('.tapes li').forEach(li => {
  const [lo, hi] = MATERIALS[li.dataset.mat].rate, t = document.createElement('div');
  t.className = 'tape'; t.setAttribute('aria-hidden', 'true');
  t.innerHTML = `<div class="tape-case"></div><div class="tape-win"><div class="tape-blade" style="width:${hi / 160 * 100}%"><div class="tape-zone" style="width:${(hi - lo) / hi * 100}%"></div></div></div>`;
  $('h3', li).after(t);
});
const broom = $('.broom');
broom.innerHTML = '<svg viewBox="0 0 130 760"><path d="M58 0h14l-4 640h-6z" fill="#c99a5b"/><path d="M6 632h118v34H6z" fill="#a8452f"/><path d="M6 632h118v8H6z" fill="#cf6a4e"/><path d="M8 666h114l6 78-12-8-8 12-11-10-12 10-10-12-12 12-12-10-12 10-10-12-12 10-9-12-10 10z" fill="#3a1d33"/><path d="M22 668l-4 60M44 668l-2 64M65 668v62M86 668l3 64M108 668l5 58" stroke="#6b4a62" stroke-width="3"/></svg>';

const still = { p: 3 };
function stills() {
  bonds.draw(still.p); plants.draw(1, 0, 0); word.draw(1); rainBack.draw(0.3, 0);
  sections.forEach(d => { for (let i = 0; i < 120; i++) d(0.05, 0.75, 0); });
}
let w0 = innerWidth;
addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; [bonds, rainBack, plants, word].forEach(a => a.layout()); if (!motion) stills(); else repaint(); });
let repaint = () => {};
if (!motion) { stills(); document.fonts?.ready.then(() => word.draw(1)); }
else start();

function start() {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lenis = new Lenis({ lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (!location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  const small = innerWidth <= 820;
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = $(a.getAttribute('href')); if (!t) return;
    e.preventDefault();
    lenis.scrollTo(t.id === 'top' ? 0 : t, { offset: t.id === 'top' ? 0 : -60, duration: 1.5 });
    t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }));
  let push = 0; // scroll speed, about -1 to 1, shared by the sway and rain drawings
  gsap.ticker.add(() => { push += (gsap.utils.clamp(-1, 1, lenis.velocity / 60) - push) * 0.08; });

  document.fonts.ready.then(() => { headings(); hero(); middle(); ScrollTrigger.refresh(); });

  /* headings: letters are laid like blocks, alternately turned */
  const splitLaid = el => SplitText.create(el, { type: 'words,chars', wordsClass: 'split-w', aria: 'auto' });
  const laid = (chars, vars) => gsap.from(chars, { y: -70, rotation: i => (i % 2 ? 90 : -90), opacity: 0, duration: 0.5, ease: 'back.out(1.6)', stagger: 0.022, ...vars });
  function headings() {
    $$('section:not(.hero) h2, .foot h2').forEach(h => laid(splitLaid(h).chars, { scrollTrigger: { trigger: h, start: 'top 84%' } }));
    // paragraphs under headings are screeded: each line wiped level from the left, behind a moving edge
    $$('.price-head p, .under-head p, .rain-copy p, .week-head p, .plants-copy p, .rates-head p, .rates-foot, .scale > p').forEach(p => {
      SplitText.create(p, { type: 'lines', autoSplit: true, onSplit: s => gsap.fromTo(s.lines, { clipPath: 'inset(-10% 100% -10% 0%)', skewX: -14 }, { clipPath: 'inset(-10% -2% -10% 0%)', skewX: 0, ease: 'none', stagger: 0.35, scrollTrigger: { trigger: p, start: 'top 92%', end: 'top 58%', scrub: 0.5 } }) });
    });
  }

  /* ---------- hero ---------- */
  async function hero() {
    const st = { p: 0 }, lis = $$('.build li'), cells = $$('.course i');
    const introParts = splitLaid('#hero-title');
    laid(introParts.chars, { delay: 0.15, stagger: 0.016 });
    gsap.from('.hero-intro p, .hero-intro .btn', { clipPath: 'inset(0 100% 0 0)', duration: 0.8, delay: 0.7, stagger: 0.15, ease: 'power2.inOut', clearProps: 'clipPath' });
    gsap.to('.clouds i', { x: i => [160, -220, 260][i], duration: 22, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    const splits = lis.map(li => splitLaid($('h2', li)));
    let now = -1;
    const show = k => {
      if (k === now) return;
      now = k;
      lis.forEach((li, i) => {
        li.classList.toggle('on', i === k);
        if (i !== k) return;
        gsap.fromTo(splits[i].chars, { y: -90, rotation: j => (j % 2 ? 90 : -90), opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.6)', stagger: 0.03, overwrite: true });
        gsap.fromTo($('p', li), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, delay: 0.15, ease: 'power2.inOut', overwrite: true });
      });
    };
    const apply = () => {
      const p = st.p;
      let k = -1; STAGES.forEach((s, i) => { if (p >= s - 0.005) k = i; });
      show(k);
      cells.forEach((c, i) => c.style.setProperty('--f', gsap.utils.clamp(0, 1, (p - STAGES[i]) / ((STAGES[i + 1] || 0.98) - STAGES[i]))));
      if (model) { model.st.p = p; gsap.set('.hero-wet', { opacity: model.st.wet * 0.85 }); }
    };
    let model = null, seen = true;
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: small ? '+=520%' : '+=640%', pin: true, scrub: 0.5, onToggle: s => { seen = s.isActive; } } });
    tl.to(st, { p: 1, duration: 1, ease: 'none', onUpdate: apply }, 0);
    tl.to('.hero-intro', { xPercent: -14, autoAlpha: 0, clipPath: 'inset(0% 100% 0% 0%)', duration: 0.035, ease: 'power1.in' }, 0.004);
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: s => { seen = s.isActive; } });

    try {
      const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
      const canvas = $('.stage-canvas');
      const m = createScene(THREE, canvas);
      const size = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        m.resize(w, h, Math.min(small ? 1.5 : 1.75, devicePixelRatio || 1));
        m.st.shiftX = w > 820 ? 0.2 : 0; m.st.shiftY = w > 820 ? -0.02 : -0.2;
      };
      size();
      new ResizeObserver(size).observe(canvas);
      model = m; m.st.intro = 0; apply(); m.frame(0);
      $('.stage').classList.add('live');
      // the model goes together: ground first, then every piece of the house in building order
      const parts = m.house.children;
      gsap.to(m.st, { intro: 1, duration: 2.6, ease: 'power3.out' });
      parts.forEach((o, i) => { const y = o.position.y; gsap.from(o.position, { y: y + 5 + (i % 5) * 0.8, duration: 0.8, delay: 0.1 + i * 0.013, ease: 'bounce.out' }); gsap.from(o.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.3, delay: 0.1 + i * 0.013, ease: 'power2.out' }); });
      gsap.from(m.plot.scale, { x: 0.3, z: 0.3, duration: 0.8, ease: 'back.out(1.4)' });
      gsap.ticker.add(t => { if (seen) m.frame(t); });
    } catch (err) { console.warn('3D model unavailable, showing the still.', err.message); }
  }

  function middle() {
    /* kerb strips slide past, opposite ways */
    $$('.kerb-row').forEach((k, i) => gsap.fromTo($('i', k), { x: i % 2 ? -380 : 380 }, { x: i % 2 ? 380 : -380, ease: 'none', scrollTrigger: { trigger: k, start: 'top bottom', end: 'bottom top', scrub: 0.3 } }));

    /* bonds: the same blocks walk from one bond to the next */
    const bp = { p: 0 }, items = $$('.bond-list li');
    const drawBonds = () => { bonds.draw(bp.p); const k = Math.round(bp.p); items.forEach((li, i) => li.classList.toggle('on', i === k)); };
    const bt = gsap.timeline({ scrollTrigger: { trigger: '.bonds-pin', start: 'top top', end: '+=330%', pin: true, scrub: 0.5 }, defaults: { ease: 'none', onUpdate: drawBonds } });
    [1, 2, 3].forEach(k => bt.to(bp, { p: k, duration: 1 }).to(bp, { p: k, duration: 0.45 }));
    drawBonds();

    /* estimator: the sheet unrolls, options are set down like blocks */
    gsap.from('.plan', { clipPath: 'inset(0 0 100% 0)', ease: 'none', scrollTrigger: { trigger: '.plan', start: 'top 92%', end: 'top 45%', scrub: 0.4 } });
    gsap.from('.choices label', { rotation: i => (i % 2 ? 24 : -24), y: -44, opacity: 0, duration: 0.45, ease: 'back.out(1.7)', stagger: 0.025, clearProps: 'all', scrollTrigger: { trigger: '.choices', start: 'top 82%' } });
    gsap.from('.result', { clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 0)', ease: 'none', scrollTrigger: { trigger: '.result', start: 'top 95%', end: 'top 60%', scrub: 0.4 } });
    gsap.from('.fields p', { scaleX: 0.2, transformOrigin: '0 50%', opacity: 0, duration: 0.6, stagger: 0.09, ease: 'back.out(1.5)', scrollTrigger: { trigger: '.enquiry', start: 'top 85%' } });

    /* core: drilled out of the ground, depth reads true */
    const read = $('.core-read'), num = $('.core-read b'), layers = $$('.layers li'), core = { f: 0 };
    const marks = layers.map(li => (+li.dataset.top + +li.dataset.mm) / 482);
    gsap.timeline({ scrollTrigger: { trigger: '.layers', start: 'top 75%', end: 'bottom 80%', scrub: 0.4 }, defaults: { ease: 'none' },
      onUpdate() {
        gsap.set('.core', { clipPath: `inset(0% -20% ${100 - core.f * 100}% -20%)` });
        gsap.set(read, { y: core.f * Math.max(0, $('.core').clientHeight - 46) });
        num.textContent = Math.round(core.f * 482);
      } })
      .to(core, { f: marks[0] }).to(core, { f: marks[1] }).to(core, { f: marks[2] }).to(core, { f: marks[3], duration: 0.5 }).to(core, { f: 1 });
    gsap.set('.core', { clipPath: 'inset(0% -20% 100% -20%)' });
    gsap.fromTo('.core', { rotation: -1 }, { rotation: 1, ease: 'none', scrollTrigger: { trigger: '.core-wrap', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    layers.forEach(li => {
      laid(splitLaid($('h3', li)).chars, { y: 60, scrollTrigger: { trigger: li, start: 'top 60%', toggleActions: 'play none none reverse' } });
      gsap.fromTo($('p', li), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', ease: 'none', scrollTrigger: { trigger: $('p', li), start: 'top 88%', end: 'top 55%', scrub: 0.4 } });
    });

    /* rain */
    let level = 0, wet = false, last = 0;
    ScrollTrigger.create({ trigger: '.rain', start: 'top bottom', end: 'bottom top', onToggle: s => { wet = s.isActive; } });
    ScrollTrigger.create({ trigger: '.rain-pair', start: 'top 80%', end: 'bottom 40%', onUpdate: s => { level = s.progress; } });
    gsap.ticker.add(t => { const dt = Math.min(0.05, t - last); last = t; if (!wet) return; rainBack.draw(t, Math.abs(push)); sections.forEach(d => d(dt, level, Math.abs(push) * 1.5)); });
    gsap.fromTo('.rain-pair figure', { rotation: i => (i ? 4 : -4), y: 80 }, { rotation: 0, y: 0, ease: 'none', scrollTrigger: { trigger: '.rain-pair', start: 'top bottom', end: 'top 45%', scrub: 0.5 } });
    gsap.fromTo('.scale-draw path', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.4, ease: 'none', scrollTrigger: { trigger: '.scale', start: 'top 85%', end: 'top 45%', scrub: 0.4 } });
    gsap.from('.scale-car', { x: 420, ease: 'none', scrollTrigger: { trigger: '.scale', start: 'top 80%', end: 'top 30%', scrub: 0.6 } });

    /* week: everything starts out of level, the bubble settles */
    gsap.timeline({ scrollTrigger: { trigger: '.level', start: 'top bottom', end: 'top 25%', scrub: 0.6 } })
      .fromTo('.level', { rotation: -5 }, { rotation: 2.4, ease: 'sine.inOut' }).to('.level', { rotation: 0, ease: 'sine.inOut' });
    gsap.timeline({ scrollTrigger: { trigger: '.level', start: 'top bottom', end: 'top 25%', scrub: 0.9 } })
      .fromTo('.bubble', { x: () => $('.vial').clientWidth * 0.36 }, { x: () => -$('.vial').clientWidth * 0.2, ease: 'sine.inOut' }).to('.bubble', { x: 0, ease: 'sine.inOut' });
    $$('.days li').forEach((li, i) => {
      gsap.fromTo(li, { rotation: i % 2 ? -5 : 5, transformOrigin: i % 2 ? '0% 100%' : '100% 100%', xPercent: i % 2 ? -7 : 7 }, { rotation: 0, xPercent: 0, ease: 'power1.out', scrollTrigger: { trigger: li, start: 'top 105%', end: 'top 62%', scrub: 0.5 } });
      laid(splitLaid($('h3', li)).chars, { scrollTrigger: { trigger: li, start: 'top 82%' } });
    });
    const tool = (sel, from, to) => gsap.fromTo(sel, from, { ...to, ease: 'none', scrollTrigger: { trigger: $(sel).closest('li'), start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
    tool('.t-dig', { rotation: 38, transformOrigin: '80% 10%' }, { rotation: -30 });
    tool('.t-plate', { x: -26 }, { x: 26 });
    tool('.t-board', { x: -50, rotation: -5, transformOrigin: '50% 100%' }, { x: 40, rotation: 3 });
    tool('.t-block', { y: -70, rotation: -18, transformOrigin: '50% 50%' }, { y: 12, rotation: 2 });
    tool('.t-broom', { x: -40, rotation: -14, transformOrigin: '60% 0%' }, { x: 34, rotation: 20 });
    gsap.to('.t-plate', { y: 2.5, duration: 0.05, repeat: -1, yoyo: true, ease: 'none' });

    /* plants */
    let pg = 0, pOn = false;
    ScrollTrigger.create({ trigger: '.plants-canvas', start: 'top 95%', end: 'bottom 85%', onUpdate: s => { pg = s.progress; } });
    ScrollTrigger.create({ trigger: '.plants', start: 'top bottom', end: 'bottom top', onToggle: s => { pOn = s.isActive; } });
    gsap.ticker.add(t => { if (pOn) plants.draw(pg, t, push); });
    gsap.from('.plant-list li', { y: 46, rotation: i => (i % 2 ? 6 : -6), clipPath: 'inset(100% 0 0 0)', duration: 0.6, stagger: 0.12, ease: 'back.out(1.5)', scrollTrigger: { trigger: '.plant-list', start: 'top 92%' } });

    /* rates: tapes pull out, then the price is read off */
    $$('.tapes li').forEach(li => {
      const hi = MATERIALS[li.dataset.mat].rate[1], b = $('b', li);
      gsap.timeline({ scrollTrigger: { trigger: li, start: 'top 98%', end: 'top 55%', scrub: 0.5 } })
        .fromTo($('.tape-blade', li), { xPercent: -100 }, { xPercent: 2.5, duration: 1, ease: 'power1.out' }).to($('.tape-blade', li), { xPercent: 0, duration: 0.15 })
        .fromTo($('.tape-case', li), { rotation: -9 }, { rotation: 0, duration: 1 }, 0)
        .fromTo(b, { clipPath: 'inset(0 100% 0 0)', x: -40 * hi / 160 }, { clipPath: 'inset(0 0% 0 0)', x: 0, duration: 0.55 }, 0.6);
    });

    /* questions: a broom goes across and leaves the words behind it */
    const fl = $('.faq-list');
    gsap.set(broom, { display: 'block' });
    const sweep = gsap.timeline({ scrollTrigger: { trigger: fl, start: 'top 78%', end: 'top 22%', scrub: 0.5 } });
    sweep.fromTo(fl.children, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'none' }, 0)
      .fromTo(broom, { x: () => fl.offsetLeft - 90, rotation: -10, transformOrigin: '50% 0%' }, { x: () => innerWidth + 40, duration: 1, ease: 'none' }, 0)
      .to(broom, { keyframes: { rotation: [-10, 9, -10, 9, -10, 9, -6] }, duration: 1, ease: 'sine.inOut' }, 0);
    sweep.set(fl.children, { clipPath: 'none' });
    $$('.faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open) gsap.fromTo($('p', d), { clipPath: 'inset(0 0 100% 0)', y: -16 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.45, ease: 'power2.out' }); ScrollTrigger.refresh(); }));

    /* the name laid in blocks */
    const wp = { p: 0 };
    gsap.to(wp, { p: 1, ease: 'none', onUpdate: () => word.draw(wp.p), scrollTrigger: { trigger: '.foot', start: 'top 70%', end: 'bottom bottom', scrub: 0.6 } });
    repaint = () => { drawBonds(); word.draw(wp.p); };

    /* plumb line: hangs lower as you read, and swings with scroll speed */
    const path = $('.line-cord'), bob = $('.line-bob'); let sw = 0, sv = 0;
    gsap.ticker.add(() => {
      sv += (-push * 26 - sw) * 0.06; sv *= 0.9; sw += sv;
      const y = 78 + (innerHeight - 130) * (lenis.progress || 0);
      path.setAttribute('d', `M24 0 Q${24 - sw * 0.7} ${y * 0.6} ${24 + sw} ${y}`);
      bob.setAttribute('transform', `translate(${24 + sw} ${y + 12}) rotate(${-sw * 1.2})`);
    });
    /* logo blocks turn over as sections pass */
    gsap.to('.brand-blocks rect', { rotation: 180, transformOrigin: '50% 50%', stagger: 0.12, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.6 } });
  }
}
