import assert from 'node:assert/strict';
import { area, perimeter, selfCrosses, estimate, pavingRule, checkEnquiry, MATERIALS, BASES, DRAINS } from '../js/estimate.js';
import { bondUnits } from '../js/bonds.js';

const P = a => a.map(([x, y]) => ({ x, y }));
const sq = P([[0, 0], [5, 0], [5, 5], [0, 5]]);
const job = o => ({ points: sq, place: 'front', material: 'block', bond: 'herringbone90', base: 'soil', drain: 'border', ...o });

// geometry
assert.equal(area(sq), 25);
assert.equal(area([...sq].reverse()), 25);
assert.equal(perimeter(sq), 20);
assert.equal(area(P([[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]])), 12);
assert.equal(selfCrosses(sq), false);
assert.equal(selfCrosses(P([[0, 0], [5, 5], [5, 0], [0, 5]])), true);
assert.equal(selfCrosses(P([[0, 0], [0, 0], [5, 5], [0, 5]])), true);
assert.equal(selfCrosses(P([[0, 0], [4, 0], [2, 0], [2, 4]])), true, 'edge folding back on itself');
assert.equal(selfCrosses(P([[0, 0], [2, 0], [4, 0], [4, 4]])), false, 'a corner on a straight edge is fine');

// price: every part by hand. 650 + 25*(82*1.03) + 20*24 + 140 = 3381.5, to 3400
const e = estimate(job());
assert.equal(e.net[0], 3400);
assert.equal(e.vat[0], 680);
assert.equal(e.total[0], 4080);
// 900 + 25*106*1.03 + 20*33 + 220 = 4509.5, to 4500
assert.equal(e.net[1], 4500);
// days: 1 + 25/25 + 25/30 + 25/16 = 4.4, so 5
assert.deepEqual(e.days, [5, 7]);
for (const material of Object.keys(MATERIALS)) for (const base of Object.keys(BASES)) for (const drain of Object.keys(DRAINS)) for (const place of ['front', 'back']) {
  for (const bond of MATERIALS[material].bonds.length ? MATERIALS[material].bonds : [null]) {
    const r = estimate(job({ material, bond, base, drain, place }));
    assert.ok(r.ok && r.net[0] < r.net[1] && r.net[0] > 0, material + base);
    r.total.forEach((t, i) => assert.equal(t, r.net[i] + r.vat[i]));
    assert.ok(r.days[0] >= 2 && r.days[1] >= r.days[0]);
  }
}
assert.ok(estimate(job({ base: 'concrete' })).net[0] > e.net[0]);
assert.equal(estimate(job({ place: 'back', drain: 'soakaway' })).net[0], estimate(job({ place: 'back', drain: 'road' })).net[0], 'no front drainage charge on a back patio');
assert.equal(estimate(job({ points: P([[0, 0], [5, 5], [5, 0], [0, 5]]) })).ok, false);
assert.equal(estimate(job({ points: P([[0, 0], [1, 0], [1, 1], [0, 1]]) })).ok, false);
assert.throws(() => estimate(job({ material: 'porcelain', bond: 'basket' })));

// the 5 m2 rule
assert.equal(pavingRule('front', 'block', 5, 'road').level, 'clear');
assert.equal(pavingRule('front', 'block', 5.1, 'road').level, 'stop');
assert.equal(pavingRule('front', 'block', 40, 'border').level, 'check');
assert.equal(pavingRule('front', 'permeable', 80, 'road').level, 'clear');
assert.equal(pavingRule('back', 'block', 80, 'road').level, 'clear');

// every bond covers each point of the ground exactly once
for (const [bond, L, W] of [['herringbone90', .2, .1], ['herringbone45', .2, .1], ['stretcher', .2, .1], ['basket', .2, .1], ['stack', .9, .6], ['stretcher', .9, .6]]) {
  const units = bondUnits(bond, 0, 0, 3, 2, L, W);
  for (let i = 1; i < 400; i++) {
    const px = (i * 0.61803 % 1) * 3, py = (i * 0.75488 % 1) * 2;
    const hits = units.filter(b => {
      const c = Math.cos(b.a), s = Math.sin(b.a), dx = px - b.x, dy = py - b.y;
      return Math.abs(dx * c + dy * s) < L / 2 - 1e-9 && Math.abs(-dx * s + dy * c) < W / 2 - 1e-9;
    }).length;
    assert.ok(hits === 1, bond + ' covers a point ' + hits + ' times');
  }
}

assert.deepEqual(checkEnquiry({ name: 'A', email: 'a@b.co', district: 'bs7' }), {});
assert.deepEqual(Object.keys(checkEnquiry({ name: ' ', email: 'a@b', district: 'M1' })), ['name', 'email', 'district']);
console.log('estimate tests passed');

// the printed rates match the rates the estimator uses
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const [k, m] of Object.entries(MATERIALS)) assert.ok(html.includes(`data-mat="${k}"><h3>${m.name}</h3><b>£${m.rate[0]} to £${m.rate[1]}</b>`), 'printed rate for ' + k);
console.log('printed rates match');
