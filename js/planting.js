/* The planting bed in 3D: four species behind a block kerb, in the same light as the house. */
import { rng } from './bonds.js';

export function createBed(THREE, canvas) {
  const R = rng(31), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.9); sun.position.set(6, 10, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 5, bottom: -4, near: 1, far: 30 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
  scene.add(new THREE.HemisphereLight(0xdcecf6, 0x7a6a55, 1.6), sun);
  const std = o => new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide, ...o }), o3 = new THREE.Object3D(), col = new THREE.Color();

  /* a leaf: a strip one unit tall, with its own width profile and bend */
  function ribbon(width, bend, fold = 0, across = 2, up = 9) {
    const g = new THREE.PlaneGeometry(1, 1, across, up), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, x = p.getX(i); p.setXYZ(i, x * width(t), t * (1 - bend * 0.35 * t * t), bend * t * t * 0.8 + Math.abs(x) * fold * width(t)); }
    g.computeVertexNormals(); return g;
  }
  function inst(parent, geo, mat, n, place) {
    const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    for (let i = 0; i < n; i++) { o3.position.set(0, 0, 0); o3.rotation.set(0, 0, 0, 'YXZ'); o3.scale.setScalar(1); m.setColorAt(i, place(i)); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }
    parent.add(m); return m;
  }
  const hsl = (h, s, l) => col.clone().setHSL(h, Math.min(1, s * 1.35), l * 0.74);

  const make = {
    lavender(g) {
      const n = 86, stems = Array.from({ length: n }, () => ({ a: R() * 6.28, t: Math.pow(R(), 0.7) * 0.62, h: 1.5 + R() * 0.55 }));
      inst(g, ribbon(t => 0.07 * (1 - t * 0.5), 0.5), std(), 150, () => { o3.rotation.set(0.35 + R() * 0.6, R() * 6.28, 0); o3.scale.set(1, 0.75 + R() * 0.4, 1); return hsl(0.27, 0.14, 0.42 + R() * 0.12); });
      inst(g, new THREE.CylinderGeometry(0.011, 0.016, 1, 5).translate(0, 0.5, 0), std(), n, i => { const s = stems[i]; o3.rotation.set(s.t, s.a, 0); o3.scale.set(1, s.h, 1); return hsl(0.26, 0.17, 0.44); });
      inst(g, new THREE.IcosahedronGeometry(0.052, 1), std(), n * 6, i => {
        const s = stems[i / 6 | 0], k = i % 6; o3.rotation.set(s.t, s.a, 0); o3.position.set(0, s.h - k * 0.062 + 0.03, 0).applyEuler(o3.rotation); o3.position.x += (R() - 0.5) * 0.03; o3.scale.setScalar(k ? 0.75 + k * 0.07 : 0.6);
        return hsl(0.74 + R() * 0.03, 0.36, 0.42 + R() * 0.16);
      });
    },
    grass(g) {
      [0.35, 0.8, 1.3].forEach((b, j) => inst(g, ribbon(t => 0.026 * (1 - t * 0.85), b, 0, 1, 10), std({ roughness: 0.7 }), 95, () => { o3.rotation.set(0.04 + R() * 0.3, R() * 6.28, 0); o3.scale.set(1, 1.5 + R() * 0.75, 1); return hsl(0.125 + R() * 0.03, 0.42, 0.45 + R() * 0.2 + j * 0.02); }));
    },
    geranium(g) {
      const leaf = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 0.17 * (0.72 + 0.28 * Math.abs(Math.cos(a * 2.5))); leaf[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const petal = new THREE.Shape(); for (let i = 0; i <= 50; i++) { const a = i / 50 * 6.283, r = 0.14 * (0.35 + 0.65 * Math.sqrt(Math.abs(Math.cos(a * 2.5)))); petal[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const on = (rad, squash, lift) => { const a = R() * 6.28, e = Math.asin(Math.pow(R(), 0.8)); const v = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); o3.position.set(v.x * rad, v.y * squash + lift, v.z * rad); o3.lookAt(o3.position.x + v.x, o3.position.y + v.y + 0.45, o3.position.z + v.z); o3.rotateZ(R() * 6); };
      inst(g, new THREE.ShapeGeometry(leaf, 1), std(), 260, () => { on(0.62 + R() * 0.16, 0.6 + R() * 0.14, 0.12); o3.scale.setScalar(0.75 + R() * 0.5); return hsl(0.27 + R() * 0.03, 0.34, 0.24 + R() * 0.15); });
      const f = []; inst(g, new THREE.ShapeGeometry(petal, 1), std({ roughness: 0.6 }), 40, () => { on(0.72, 0.7, 0.2); f.push(o3.matrix.clone()); o3.updateMatrix(); f[f.length - 1].copy(o3.matrix); return hsl(0.66 + R() * 0.03, 0.5, 0.52 + R() * 0.1); });
      const c = new THREE.InstancedMesh(new THREE.CircleGeometry(0.035, 10).translate(0, 0, 0.012), std({ color: 0xf5eefa }), f.length); f.forEach((m, i) => c.setMatrixAt(i, m)); c.frustumCulled = false; g.add(c);
    },
    fern(g) {
      const w = t => 0.3 * Math.sin(Math.min(1, t * 1.25 + 0.16) * 2.6) * (t > 0.93 ? 0.6 : 1) * (1 + Math.sin(t * 40) * 0.03);
      [0.6, 1.15].forEach(b => inst(g, ribbon(w, b, 0.35, 4, 14), std({ roughness: 0.42 }), 10, i => { o3.rotation.set(0.1 + R() * 0.45, i * 0.628 + R() * 0.4, 0); o3.scale.set(0.9 + R() * 0.25, 1.25 + R() * 0.5, 1); return hsl(0.34, 0.36, 0.2 + R() * 0.12); }));
    }
  };
  const beds = ['lavender', 'grass', 'geranium', 'fern'].map(k => { const b = new THREE.Group(), c = new THREE.Group(); make[k](c); b.add(c); scene.add(b); return b; });

  const tex = document.createElement('canvas'); tex.width = tex.height = 256; const tg = tex.getContext('2d'); tg.fillStyle = '#5c3f2f'; tg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1100; i++) { tg.fillStyle = ['#4a3124', '#6d4d3a', '#7d5c47', '#3d281d'][i % 4]; tg.beginPath(); tg.ellipse(R() * 256, R() * 256, 1 + R() * 4, 1 + R() * 3, 0, 0, 7); tg.fill(); }
  const map = new THREE.CanvasTexture(tex); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(12, 2); map.colorSpace = THREE.SRGBColorSpace;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(44, 0.3, 4.4), std({ map, roughness: 1 })); soil.position.set(0, -0.17, -1.1); soil.receiveShadow = true; scene.add(soil);
  const kerb = new THREE.InstancedMesh(new THREE.BoxGeometry(0.39, 0.3, 0.2), std({ roughness: 0.9 }), 100); kerb.castShadow = kerb.receiveShadow = true; kerb.frustumCulled = false;
  for (let i = 0; i < 100; i++) { o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); o3.position.set(-20 + i * 0.4, -0.05, 1.22); o3.updateMatrix(); kerb.setMatrixAt(i, o3.matrix); kerb.setColorAt(i, col.set([0x57494f, 0x665860, 0x4c4046, 0x5f5158][(i * 7 + (i / 3 | 0)) % 4])); }
  scene.add(kerb);

  // the painted garden wall behind, with a little weather on it
  const wt = document.createElement('canvas'); wt.width = 1024; wt.height = 256; const wg = wt.getContext('2d'); wg.fillStyle = '#66757e'; wg.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 2600; i++) { wg.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(10,20,30,.06)'; wg.fillRect(R() * 1024, R() * 256, 1 + R() * 5, 1 + R() * 3); }
  for (let i = 0; i < 40; i++) { wg.fillStyle = 'rgba(20,30,36,.05)'; wg.fillRect(R() * 1024, 0, 4 + R() * 22, 60 + R() * 190); }
  const wm = new THREE.CanvasTexture(wt); wm.wrapS = THREE.RepeatWrapping; wm.repeat.set(3, 1); wm.colorSpace = THREE.SRGBColorSpace;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(44, 4.6, 0.3), std({ map: wm })); wall.position.set(0, 2, -1.7); wall.receiveShadow = true; scene.add(wall);

  return {
    resize(w, h, dpr) {
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      const asp = w / h, gap = Math.max(1.95, asp * 3.35 / 4.1), H = gap * 4.1 / asp;
      beds.forEach((b, i) => { b.position.x = (i - 1.5) * gap; });
      cam.left = -H * asp / 2; cam.right = H * asp / 2; cam.top = H - 0.52; cam.bottom = -0.52;
      cam.position.set(0, 6, 20); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
    },
    frame(t, push) { beds.forEach((b, i) => b.children.forEach((c, j) => { c.rotation.z = Math.sin(t * 1.4 + i * 2 + j) * 0.018 * (i === 1 ? 2.2 : 1) - push * 0.16; })); renderer.render(scene, cam); }
  };
}
