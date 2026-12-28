// The living town: traffic on the mapped roads, people on the pavements, and the town that goes on beyond the mapped square.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress } from './world.js';
import { SKIN, stand, talk, stride } from './people.js';

const rnd = s => { const x = Math.sin(s * 91.7 + 4.1) * 43758.5453; return x - Math.floor(x); }, C = new THREE.Color();
const tint = (g, col) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(col); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const box = (w, h, d, x, y, z, c, rx = 0) => tint(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c);
const ball = (r, x, y, z, c, sy = 1) => tint(new THREE.SphereGeometry(r, 7, 5).scale(1, sy, 1).translate(x, y, z), c);
// A side outline [forward, up] drawn out to the width w; everything faces north (-z).
const slab = (pts, w, c, x = 0) => { const s = new THREE.Shape(pts.map(([f, y]) => new THREE.Vector2(f, y))); return tint(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2).translate(x, 0, 0), c); };
const wheel = (r, x, z, w = .2) => tint(new THREE.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2).translate(x, r, z), '#17171a');
const four = (r, x, f, b) => [wheel(r, -x, -f), wheel(r, x, -f), wheel(r, -x, b), wheel(r, x, b)];
const seated = (x, y, z, top, legs) => [box(.4, .52, .24, x, y + .28, z, top), ball(.125, x, y + .7, z, '#8d5b3c', 1.15), ball(.13, x, y + .75, z + .025, '#15110f'), box(.36, .14, .42, x, y + .05, z - .25, legs), box(.34, .42, .14, x, y - .2, z - .42, legs), box(.09, .09, .42, x - .24, y + .36, z - .2, top), box(.09, .09, .42, x + .24, y + .36, z - .2, top)];
const G = {                                                                       // [painted in the vehicle's own colour, the rest]
  car: [[slab([[2.05, .35], [2.1, .72], [1.15, .92], [-1.75, .95], [-2.05, .85], [-2.05, .35]], 1.66, '#fff'), slab([[.35, 1.38], [-1.2, 1.38], [-1.3, 1.43], [.3, 1.43]], 1.4, '#fff')],
    [slab([[1.1, .9], [.4, 1.39], [-1.25, 1.39], [-1.75, .93]], 1.46, '#1b242b'), ...four(.31, .76, 1.3, 1.25), box(1.2, .12, .04, 0, .62, -2.09, '#e8e6d8'), box(1.4, .12, .04, 0, .72, 2.05, '#a02a20')]],
  cng: [[slab([[1.25, .3], [1.3, .8], [1.02, 1.05], [.7, .75], [.3, .45], [-1.2, .45], [-1.25, .3]], 1.2, '#fff'), slab([[-.45, .45], [-.5, 1.1], [-1.25, 1.1], [-1.3, .45]], 1.24, '#fff'), box(1.24, .5, .05, 0, .72, .1, '#fff')],
    [slab([[1.02, 1.05], [.78, 1.68], [.7, 1.68], [.94, 1.05]], 1.1, '#9fb2b8'), slab([[.9, 1.64], [.8, 1.76], [-1.15, 1.76], [-1.32, 1.1], [-1.24, 1.1], [-1.08, 1.68]], 1.26, '#1f3b2a'), wheel(.24, 0, -.95, .12), wheel(.24, -.55, .85, .12), wheel(.24, .55, .85, .12), ...seated(0, .72, -.05, '#4c5d73', '#33363d'), ...seated(-.27, .72, .72, '#c9c4b6', '#3a3f4a'), ...seated(.28, .72, .72, '#a7564a', '#2d3038')]],
  bus: [[box(2.4, .95, 8.6, 0, .95, 0, '#fff'), box(2.4, .5, 8.6, 0, 2.62, 0, '#fff'), box(2.3, .12, 8.3, 0, 2.92, 0, '#fff')], [box(2.3, 1, 8.45, 0, 1.9, 0, '#20292f'), ...[-3, -1.8, -.6, .6, 1.8, 3].map(z => box(2.42, 1, .14, 0, 1.9, z, '#d8d4c8')), ...four(.48, 1.05, 2.7, 2.6), box(2, .16, .05, 0, .72, -4.32, '#e8e6d8')]],
  truck: [[box(2.1, 1.5, 1.6, 0, 1.45, -2.3, '#fff')], [box(1.9, .6, .05, 0, 1.75, -3.12, '#20292f'), box(2.14, .55, .8, 0, 1.78, -2.4, '#20292f'), box(2.2, .75, 4.2, 0, 1.25, .75, '#8a5a34'), box(2, .25, 5.8, 0, .72, 0, '#33302c'), box(1.95, .5, 3.9, 0, 1.7, .75, '#b7a786'), ...four(.45, .9, 2.2, 1.7)]],
  bike: [[box(.26, .24, .6, 0, .82, -.18, '#fff')], [wheel(.3, 0, -.65, .1), wheel(.3, 0, .62, .1), box(.2, .35, .7, 0, .5, 0, '#26272b'), box(.24, .1, .7, 0, .82, .35, '#1c1c1f'), box(.6, .05, .05, 0, 1.02, -.5, '#8b8d92'), ...seated(0, .86, .15, '#3f5a78', '#2b2f3a').slice(0, 2), ball(.17, 0, 1.6, .15, '#a8342a'), box(.42, .14, .5, 0, .84, -.08, '#2b2f3a'), box(.4, .45, .14, 0, .58, -.26, '#2b2f3a'), box(.5, .08, .5, 0, 1.18, -.18, '#3f5a78')]],
};
const PAINT = { car: ['#e6e4de', '#c9ccce', '#2a2d33', '#7d1f1f', '#23456e', '#8f9396'], cng: ['#2f8a4a', '#2c7d45', '#34935a'], bus: ['#b8342c', '#2c6ea8', '#d9a92c', '#3a8a62'], truck: ['#c8982c', '#2d6a9a', '#b8402f'], bike: ['#8a1f1f', '#1f2f5a', '#222222'], rickshaw: ['#ffffff'] };
const SIZE = { car: .95, cng: .62, bus: 1.2, truck: 1.1, bike: .3, rickshaw: .5 }, FRONT = { car: 2.1, cng: 1.3, bus: 4.32, truck: 3.15, bike: .95, rickshaw: 0 };
const MIX = ['rickshaw', 'cng', 'cng', 'rickshaw', 'car', 'cng', 'rickshaw', 'bike', 'cng', 'car', 'rickshaw', 'truck', 'cng', 'bus', 'rickshaw', 'cng', 'bike'];
const TOPS = ['#e9e9e4', '#c8483a', '#3f6fae', '#d9a93a', '#4f8f6a', '#7a5aa0', '#2f3b52', '#d98a4a', '#b9b3a2', '#a23f63', '#2c7f86', '#e3d7bd'], LEGS = ['#2f3644', '#4a4238', '#39465c', '#22262c', '#d9d5c8', '#5b4a63'];

const path = flat => { const p = []; for (let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]); return ruler(p); };
function ruler(p) {
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, L: s[s.length - 1], at(d) { let a = 0, b = s.length - 1; while (b - a > 1) { const m = a + b >> 1; s[m] <= d ? a = m : b = m; } const k = Math.min(1, Math.max(0, (d - s[a]) / (s[b] - s[a] || 1))), A = p[a], B = p[b]; return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]; } };
}

const white = g => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
export async function buildLife(world, crowd, scene, low) {
  const D = await (await fetch(import.meta.env.BASE_URL + 'life.json')).json(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), q2 = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const lay = (geo, n, mat, shadow) => { const o = new THREE.InstancedMesh(geo, dress(mat, { gloss: 1 }), n); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); return o; }, paint = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });

  // ---- vehicles: one speed to a lane, so nobody runs into anybody
  const cars = [], count = {}; let k = 0;
  D.lanes.forEach((flat, l) => { const r = path(flat), gap = low ? 34 : 19, n = Math.floor(r.L / gap); for (let i = 0; i < n; i++) { const kind = MIX[Math.floor(rnd(k * 1.7 + l) * MIX.length)]; cars.push({ r, kind, lane: l, s: (i + (rnd(k) - .5) * .35) * r.L / n, v: 3.4 + .5 * (l % 4), n: count[kind] = (count[kind] ?? -1) + 1, col: PAINT[kind][Math.floor(rnd(k + .3) * PAINT[kind].length)] }); k++; } });
  const fleet = {}; for (const kind in count) { const n = count[kind] + 1; fleet[kind] = kind === 'rickshaw' ? null : [lay(mergeGeometries(G[kind][0]), n, paint(), false), lay(mergeGeometries(G[kind][1]), n, paint(), false)]; }
  { const n = count.rickshaw + 1, o = new THREE.InstancedMesh(world.props.rickshaw.geometry, world.props.rickshaw.material, n), men = lay(mergeGeometries([...seated(0, 1.02, -.05, '#d8d3c4', '#4a4f5c'), ...seated(0, .86, .72, '#7b4a5e', '#3a3440')]), n, paint(), false); o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); fleet.rickshaw = [o, men]; }
  // From a distance a rickshaw is a hood, a seat and two wheels; and every vehicle's shadow is a soft-edged patch.
  if (count.rickshaw >= 0) fleet.rick2 = [lay(mergeGeometries([box(.95, .5, .8, 0, .75, .75, '#a83a30'), box(1, .8, .12, 0, 1.45, 1.15, '#2c5f9a'), box(1, .1, .75, 0, 1.85, .8, '#2c5f9a'), box(.1, .5, 1.4, 0, .6, -.5, '#2b2b2e'), box(.42, .6, .3, 0, 1.3, 0, '#d8d3c4'), box(.24, .26, .24, 0, 1.75, 0, '#3a2a20'), box(.7, .55, .3, 0, 1.2, .7, '#7b4a5e'), box(.08, .7, .7, -.5, .4, .8, '#1a1a1c'), box(.08, .7, .7, .5, .4, .8, '#1a1a1c'), box(.08, .7, .7, 0, .4, -1.15, '#1a1a1c')]), count.rickshaw + 1, paint(), false)];
  const patch = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cars.length); patch.frustumCulled = false; scene.add(patch);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .16, .06), new THREE.MeshBasicMaterial({ color: '#fff' }), cars.length * 2); lamps.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cars.length * 6), 3); lamps.frustumCulled = false; lamps.count = 0; scene.add(lamps); cars.forEach((c, i) => { lamps.setColorAt(i * 2, C.set('#ffe9b8')); lamps.setColorAt(i * 2 + 1, C.set('#ff3a22')); }); const ahead = new THREE.Vector3();
  const road = (x, z) => { const y = world.ground(x, z); return Math.max(.26, y > .6 ? .26 : y); };

  // ---- people: runs of pavement clear of anything a walker would bump into
  const runs = []; for (const f of D.walks) { const r = path(f); let cur = []; for (let d = 0; d <= r.L + 1; d += 1) { const [x, z] = r.at(Math.min(d, r.L)); if (d <= r.L && !(Math.max(Math.abs(x - 12), Math.abs(z)) < 138 && world.blocked(x, z))) cur.push([x, z]); else { if (cur.length > 14) runs.push(ruler(cur)); cur = []; } } if (cur.length > 14) runs.push(ruler(cur)); }
  const total = runs.reduce((a, r) => a + r.L, 0), N = low ? 150 : 420, folk = [];
  runs.forEach((r, j) => { const n = Math.max(1, Math.round(N * r.L / total)); for (let i = 0; i < n; i++) { const s = folk.length + 3, pair = rnd(s) < .3; folk.push({ r, s: rnd(s + .1) * r.L, v: .95 + .5 * rnd(s + .2), dir: rnd(s + .4) < .5 ? 1 : -1, off: (rnd(s + .5) - .5) * .7, still: rnd(s + .6) < .22, who: { skin: SKIN[Math.floor(rnd(s + .7) * 5)], top: TOPS[Math.floor(rnd(s + .8) * TOPS.length)], bottom: LEGS[Math.floor(rnd(s + .9) * LEGS.length)], h: .92 + .12 * rnd(s + 1.1), seed: rnd(s + 1.3), long: rnd(s + 1.4) < .4 } }); if (pair) { const a = folk[folk.length - 1]; folk.push({ ...a, off: a.off + .75, who: { ...a.who, top: TOPS[Math.floor(rnd(s + 2.8) * TOPS.length)], seed: a.who.seed + .37, h: .94 + .1 * rnd(s + 5) } }); } } });
  const body = lay(mergeGeometries([box(.42, .56, .24, 0, 1.2, 0, '#fff'), box(.11, .56, .13, -.27, 1.16, 0, '#fff'), box(.11, .56, .13, .27, 1.16, 0, '#fff')]), folk.length, paint(), true), rest = lay(mergeGeometries([ball(.12, 0, 1.6, 0, '#8d5b3c', 1.2), ball(.127, 0, 1.65, .02, '#15110f')]), folk.length, paint(), false), leg = lay(mergeGeometries([box(.16, .86, .18, 0, -.43, 0, '#fff')]), folk.length * 2, paint(), false);
  const place = (o, n, x, y, z, f, sc = one) => { m.compose(v.set(x, y, z), q.setFromAxisAngle(Y, -f), sc); o.setMatrixAt(n, m); };
  const all = [...Object.values(fleet).flat(), lamps, patch, body, rest, leg];

  // ---- the town beyond the mapped square, always there
  const far = new THREE.Group(); scene.add(far);
  { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#cfcabf'; g.fillRect(0, 0, 64, 5); g.fillStyle = '#3a4046'; g.fillRect(19, 18, 26, 28); g.fillStyle = '#b9b5ab'; g.fillRect(31, 18, 2, 28);
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const mat = dress(new THREE.MeshLambertMaterial({ map: tex, flatShading: true })), base = mat.onBeforeCompile;
    mat.onBeforeCompile = s => { base(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vec3 sc = vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) ); vMapUv = abs( normal.y ) > .5 ? vec2( .05, .3 ) : uv * vec2( floor( ( abs( normal.x ) > .5 ? sc.z : sc.x ) / 3.1 + .5 ), max( 1., floor( sc.y / 3.2 ) ) );'); }; mat.customProgramCacheKey = () => 'outer';
    const n = D.houses.length / 8, o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), mat, n), W = ['#e8e4da', '#dcd6c8', '#e4d9b8', '#c9d3d6', '#d9b9a8', '#e9e6df', '#b9c6b4', '#cfc6b6', '#d8cfd2'], T = ['#8d7468', '#9a9da0', '#7a5a4c', '#a8a59c', '#6f7f8c'], roofG = new THREE.BufferGeometry(), tin = [], sc = new THREE.Vector3();
    { const P = [[-.55, 0, -.56], [.55, 0, -.56], [.55, 0, .56], [-.55, 0, .56], [-.55, 1, 0], [.55, 1, 0]], I = [0, 4, 5, 0, 5, 1, 2, 5, 4, 2, 4, 3, 0, 3, 4, 1, 5, 2]; roofG.setAttribute('position', new THREE.Float32BufferAttribute(I.flatMap(i => P[i]), 3)); roofG.computeVertexNormals(); white(roofG); }
    for (let i = 0; i < n; i++) { const [x, z, w, d, h, a, t, c] = D.houses.slice(i * 8, i * 8 + 8); m.compose(v.set(x, -1.25, z), q.setFromAxisAngle(Y, a / 100), sc.set(w / 10, h / 10 + 1.2, d / 10)); o.setMatrixAt(i, m); o.setColorAt(i, C.set(W[c % W.length]).multiplyScalar(.78 + .22 * rnd(i))); if (t) { m.compose(v.set(x, h / 10 - .05, z), q, sc.set(w / 10, 1.5, d / 10)); tin.push([m.clone(), T[c % T.length]]); } }
    const r = new THREE.InstancedMesh(roofG, dress(paint()), tin.length); tin.forEach(([M, c], i) => { r.setMatrixAt(i, M); r.setColorAt(i, C.set(c)); });
    const step = low ? 2 : 1, spots = []; for (let i = 0; i < D.trees.length; i += 3 * step) spots.push(D.trees.slice(i, i + 3));
    const grove = (list, fine) => { const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = (fine ? .82 : .95) + .3 * rnd(Math.round(p.getX(i) * 9) + 7 * Math.round(p.getY(i) * 9) + 13 * Math.round(p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * .8, p.getZ(i) * s); } g.computeVertexNormals(); white(g);
      const o = new THREE.InstancedMesh(g, dress(paint()), list.length); list.forEach(([x, z, s], i) => { const R = s / 10; m.compose(v.set(x, R * .95, z), q.setFromAxisAngle(Y, i), sc.set(R, R * (.9 + .4 * rnd(i)), R)); o.setMatrixAt(i, m); o.setColorAt(i, C.setHSL(.25 + .05 * rnd(i + .2), .42 + .12 * rnd(i + .5), .15 + .1 * rnd(i + .8))); }); return o; };
    const close = ([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < 860, tr = grove(spots.filter(close), 1), tr2 = grove(spots.filter(s => !close(s)), 0);
    const pos = [], idx = []; for (const [w, f] of D.roads) { const p = path(f).p; p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, e = w / 2, j = pos.length / 3; pos.push(x - dz / l * e, .2, z + dx / l * e, x + dz / l * e, .2, z - dx / l * e); if (i) idx.push(j - 2, j - 1, j, j - 1, j + 1, j); }); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals(); white(rg); const rd = new THREE.InstancedMesh(rg, dress(paint()), 1); rd.setMatrixAt(0, m.identity()); rd.setColorAt(0, C.set('#6b6966')); 
    for (const e of [o, r, tr, tr2, rd]) { if (e !== o) e.receiveShadow = true; e.frustumCulled = false; e.updateMatrixWorld(); far.add(e); } }

  return {
    cars, folk, runs,
    hide() { for (const o of all) o.count = 0, o.visible = false; },
    // hush: the lanes past the school gate are kept clear for the story's own rickshaw, which also keeps passers-by out of its pictures near the gate
    draw(t, eye, cam, hush = -1) {
      cam.getWorldDirection(ahead); const out = (x, z, y = 0) => { const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.hypot(dx, dy, dz); return d > 760 ? -1 : d > 25 && (dx * ahead.x + dy * ahead.y + dz * ahead.z) / d < .25 ? -1 : d; };
      const night = world.mood === 'night' || world.mood === 'dusk'; let L = 0;
      for (const c of cars) {
        const { r } = c; if (hush >= 0 && (r.gate ??= nears(r))) continue; const s = ((c.s + t * c.v) % r.L), [qx, qz] = r.at(s), away = out(qx, qz); if (away < 0) continue; const kind = c.kind === 'rickshaw' && away > 90 ? 'rick2' : c.kind, n = fleet[kind][0].count++, e = FRONT[kind] || 1, [x, z] = r.at(s), [x1, z1] = r.at(Math.min(r.L, s + 2)), [x0, z0] = r.at(Math.max(0, s - 2)), f = Math.atan2(x1 - x0, -(z1 - z0)), y = road(x, z), [a, b] = fleet[kind]; place(a, n, x, y, z, f); if (kind !== 'rickshaw' && kind !== 'rick2') a.setColorAt(n, C.set(c.col)); if (b) place(b, n, x, y, z, f); const sz = SIZE[c.kind]; place(patch, L, x + .25, y + .02, z - .25, f, v2.set(sz * 2.1, 1, (FRONT[c.kind] || 1.2) * 2.1));
        if (night) for (const g of [1, -1]) { place(lamps, L * 2 + (g < 0), x + Math.sin(f) * e * g, y + (kind === 'bus' || kind === 'truck' ? .8 : .62), z - Math.cos(f) * e * g, f, v2.set(SIZE[c.kind] * 1.3, 1, 1)); } L++;
      }
      for (const kind in fleet) { const n = fleet[kind][0].count; for (const o of fleet[kind]) { o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } } patch.count = night ? 0 : L; patch.visible = patch.count > 0; patch.instanceMatrix.needsUpdate = true; lamps.count = night ? L * 2 : 0; lamps.visible = night; lamps.instanceMatrix.needsUpdate = true;
      let n = 0, near = 0; const gap = cam.userData.roomy ? 3.2 : 1.8, cap = low ? 24 : 70, show = world.mood === 'night' ? .35 : 1;
      folk.forEach((w, i) => {
        if (rnd(i + .77) > show) return; const { r } = w, two = r.L * 2, u = ((w.s + (w.still ? 0 : t * w.v)) % two + two) % two, d = u < r.L ? u : two - u, h = (u < r.L ? 1 : -1), [x0, z0] = r.at(Math.max(0, d - .5)), [x1, z1] = r.at(Math.min(r.L, d + .5)), l = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / l, uz = (z1 - z0) / l, px = (x0 + x1) / 2 - uz * w.off, pz = (z0 + z1) / 2 + ux * w.off, off = Math.hypot(px - eye.x, pz - eye.z) || 1, wide = eye.y < 3 && off < gap * 2 ? (gap + off / 2) / off : 1, x = eye.x + (px - eye.x) * wide, z = eye.z + (pz - eye.z) * wide; if (out(x, z) < 0 || (hush >= 0 && Math.hypot(x + 52, z + 25) < 9)) return; const y = Math.max(.14, Math.min(1.2, world.ground(x, z))), f = w.still ? w.who.seed * 6.28 : Math.atan2(ux * h, -uz * h), ph = (t * w.v + w.s) / .68 * Math.PI;
        if (near < cap && Math.hypot(x - eye.x, y - eye.y, z - eye.z) < (low ? 60 : 95)) { near++; crowd.draw(w.who, w.still ? talk(t, w.who.seed * 9) : stride(ph), x, y, z, f * 180 / Math.PI); return; }
        const k = w.who.h, S = v2.set(k, k, k); place(body, n, x, y, z, f, S); body.setColorAt(n, C.set(w.who.top)); place(rest, n, x, y, z, f, S); const sw = w.still ? 0 : .42 * Math.sin(ph);
        for (const g of [1, -1]) { m.compose(v.set(x + Math.cos(f) * .1 * g, y + .87 * k, z + Math.sin(f) * .1 * g), q.setFromAxisAngle(Y, -f).multiply(q2.setFromAxisAngle(X, sw * g)), S); leg.setMatrixAt(n * 2 + (g < 0), m); leg.setColorAt(n * 2 + (g < 0), C.set(w.who.bottom)); } n++;
      });
      body.count = rest.count = n; leg.count = n * 2; for (const o of [body, rest, leg]) { o.visible = n > 0; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
    },
  };
}
const v2 = new THREE.Vector3();
// Does this lane pass the school gate?
const nears = r => { for (let s = 0; s < r.L; s += 3) { const [x, z] = r.at(s); if (Math.hypot(x + 55, z + 25) < 11) return true; } return false; };
