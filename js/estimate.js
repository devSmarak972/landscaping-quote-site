/* Prices, days and the paving rule. No DOM. All money is GBP before VAT unless the name says otherwise. */
export const VAT = 0.2;

/* rate: laid price per square metre on a standard dig. lay: square metres a three person crew lays in a day. */
export const MATERIALS = {
  block: { name: 'Concrete block', rate: [82, 106], lay: 16, permeable: false, bonds: ['herringbone45', 'herringbone90', 'stretcher', 'basket'], size: [0.2, 0.1], colours: ['#9c4a38', '#7d3a33', '#b4614a', '#5f3434', '#a8563f'] },
  permeable: { name: 'Permeable block', rate: [99, 128], lay: 15, permeable: true, bonds: ['herringbone45', 'herringbone90', 'stretcher', 'basket'], size: [0.2, 0.1], colours: ['#59616b', '#6b737c', '#484f59', '#7a8189', '#525a66'] },
  clay: { name: 'Clay paver', rate: [116, 152], lay: 13, permeable: false, bonds: ['herringbone45', 'herringbone90', 'stretcher', 'basket'], size: [0.2, 0.1], colours: ['#b5472b', '#c4573a', '#9e3a26', '#8a3427', '#cb6a48'] },
  sandstone: { name: 'Sandstone', rate: [94, 130], lay: 13, permeable: false, bonds: ['stretcher', 'stack'], size: [0.9, 0.6], colours: ['#c9ab82', '#bb9a74', '#d6bd98', '#b7a189', '#cdb08f'] },
  porcelain: { name: 'Porcelain', rate: [112, 154], lay: 11, permeable: false, bonds: ['stretcher', 'stack'], size: [0.9, 0.6], colours: ['#aab1b5', '#b3babd', '#a1a9ae', '#b9bfc1', '#a7aeb3'] },
  gravel: { name: 'Gravel in grids', rate: [46, 63], lay: 40, permeable: true, bonds: [], size: [0.05, 0.05], colours: ['#c9b48f', '#a38e72', '#dccdb0', '#8d8174', '#bfa27c'] }
};
export const BONDS = {
  herringbone45: { name: '45° herringbone', cost: 1.06, speed: 0.88 },
  herringbone90: { name: '90° herringbone', cost: 1.03, speed: 1 },
  stretcher: { name: 'Stretcher', cost: 1, speed: 1.1 },
  basket: { name: 'Basketweave', cost: 1, speed: 1.05 },
  stack: { name: 'Stack', cost: 1.02, speed: 1 }
};
/* add: extra per square metre. dig: square metres dug in a day. */
export const BASES = {
  soil: { name: 'Lawn or soil', add: [0, 0], dig: 25 },
  sound: { name: 'Sound hardcore', add: [-9, -7], dig: 45 },
  concrete: { name: 'Old concrete', add: [18, 28], dig: 16 },
  clay: { name: 'Soft clay', add: [20, 34], dig: 18 }
};
export const DRAINS = {
  border: { name: 'To a bed or lawn on my land', add: [140, 220] },
  soakaway: { name: 'To a new soakaway', add: [850, 1250] },
  road: { name: 'Towards the road', add: [0, 0] }
};
const SETUP = [650, 900];   // skip, delivery, machine hire
const EDGE = [24, 33];      // haunched edging, per metre of perimeter
const VEHICLE_SLAB = [26, 36]; // thicker slab on a concrete base when cars drive on it

export function area(pts) {
  let s = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; s += p.x * q.y - q.x * p.y; });
  return Math.abs(s) / 2;
}
export function perimeter(pts) {
  return pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + Math.hypot(q.x - p.x, q.y - p.y); }, 0);
}

const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const onSeg = (a, b, p) => Math.min(a.x, b.x) <= p.x && p.x <= Math.max(a.x, b.x) && Math.min(a.y, b.y) <= p.y && p.y <= Math.max(a.y, b.y);
function touch(a, b, c, d) {
  const s = v => (Math.abs(v) < 1e-9 ? 0 : Math.sign(v));
  const d1 = s(cross(c, d, a)), d2 = s(cross(c, d, b)), d3 = s(cross(a, b, c)), d4 = s(cross(a, b, d));
  if (d1 !== d2 && d3 !== d4) return true;
  return (d1 === 0 && onSeg(c, d, a)) || (d2 === 0 && onSeg(c, d, b)) || (d3 === 0 && onSeg(a, b, c)) || (d4 === 0 && onSeg(a, b, d));
}
/* true when edges cross, touch, or two corners sit on the same spot */
export function selfCrosses(pts) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], c = pts[(i + 2) % n];
    if (Math.hypot(a.x - b.x, a.y - b.y) < 0.05) return true;
    // the next edge may share a corner with this one but must not fold back along it
    if (Math.abs(cross(a, b, c)) < 1e-9 && (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) < 0) return true;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (touch(a, b, pts[j], pts[(j + 1) % n])) return true;
    }
  }
  return false;
}

/* Front gardens of houses in England. Careful wording on purpose: this says when to check, it does not give a decision. */
export function pavingRule(place, material, m2, drain) {
  if (place === 'back') return { level: 'clear', text: 'The 5 m² rule covers front gardens, so it does not apply to a back garden patio. Raised or very large work can still need permission.' };
  if (MATERIALS[material].permeable) return { level: 'clear', text: 'This surface lets water through, so the front garden paving rule does not normally ask for planning permission, whatever the size.' };
  if (m2 <= 5) return { level: 'clear', text: 'Solid paving of 5 m² or less in a front garden does not normally need planning permission.' };
  if (drain !== 'road') return { level: 'check', text: 'Over 5 m² of solid paving is normally allowed without permission when the water runs to a permeable area on your own land. We draw that route on your quote.' };
  return { level: 'stop', text: 'Over 5 m² of solid paving in a front garden that does not drain to a permeable area may need planning permission. Change the surface or the water route, or ask the council first.' };
}

const r50 = v => Math.round(v / 50) * 50;

export function estimate(job) {
  const m = MATERIALS[job.material], base = BASES[job.base];
  if (!m || !base) throw new Error('unknown material or base');
  const bond = m.bonds.length ? BONDS[job.bond] : null;
  if (m.bonds.length && !m.bonds.includes(job.bond)) throw new Error('that bond does not suit the material');
  if (selfCrosses(job.points)) return { ok: false, reason: 'Two edges cross. Drag a corner until the outline is a single shape.' };
  const m2 = Math.round(area(job.points) * 10) / 10, edge = perimeter(job.points);
  if (m2 < 2) return { ok: false, reason: 'That is under 2 m². Drag the corners out to at least the size of a doorstep.' };

  const slabDrive = job.place === 'front' && !m.permeable && m.size[0] > 0.5;
  const drains = job.place === 'front' && !m.permeable;
  const price = [0, 1].map(i => r50(
    SETUP[i] + m2 * (m.rate[i] * (bond ? bond.cost : 1) + base.add[i] + (slabDrive ? VEHICLE_SLAB[i] : 0)) +
    edge * EDGE[i] + (drains ? DRAINS[job.drain].add[i] : 0)
  ));
  const vat = price.map(p => Math.round(p * VAT));
  const work = 1 + m2 / base.dig + m2 / 30 + m2 / (m.lay * (bond ? bond.speed : 1));
  const low = Math.max(2, Math.ceil(work));
  return {
    ok: true, m2, edge: Math.round(edge * 10) / 10,
    net: price, vat, total: price.map((p, i) => p + vat[i]),
    days: [low, Math.ceil(low * 1.25)],
    units: m.bonds.length ? Math.ceil(m2 * 1.06 / (m.size[0] * m.size[1])) : 0,
    rule: pavingRule(job.place, job.material, m2, job.drain),
    notes: [
      job.place === 'front' && bond && m.size[0] < 0.5 && (job.bond === 'stretcher' || job.bond === 'basket') && 'Stretcher and basketweave can creep under turning tyres. For a drive we would lay herringbone.',
      slabDrive && 'Slabs that carry cars need a thicker grade on a concrete base. That is in this price.',
      job.material === 'permeable' && 'Permeable blocks sit on clean open stone, so the dig is about 360 mm deep.'
    ].filter(Boolean)
  };
}

export function checkEnquiry(f) {
  const e = {};
  if (!f.name.trim()) e.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter an email like name@example.com.';
  if (!/^BS\d{1,2}$/i.test(f.district.trim())) e.district = 'Enter the first half of a Bristol postcode, such as BS7.';
  return e;
}
