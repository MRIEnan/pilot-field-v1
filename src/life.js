// The living town: traffic on the mapped roads, people on the pavements, and the town that goes on beyond the mapped square.
import { pub } from './pub.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress } from './world.js';
import { SKIN, stand, talk, stride } from './people.js';
import { buildRiders } from './riders.js';

const rnd = s => { const x = Math.sin(s * 91.7 + 4.1) * 43758.5453; return x - Math.floor(x); }, C = new THREE.Color();
const tint = (g, col) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(col); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const box = (w, h, d, x, y, z, c, rx = 0) => tint(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c);
const ball = (r, x, y, z, c, sy = 1) => tint(new THREE.SphereGeometry(r, 7, 5).scale(1, sy, 1).translate(x, y, z), c);
// A side outline [forward, up] drawn out to the width w; everything faces north (-z).
const slab = (pts, w, c, x = 0) => { const s = new THREE.Shape(pts.map(([f, y]) => new THREE.Vector2(f, y))); return tint(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2).translate(x, 0, 0), c); };
const wheel = (r, x, z, w = .2) => tint(new THREE.CylinderGeometry(r, r, w, 20).rotateZ(Math.PI / 2).translate(x, r, z), '#17171a');
const four = (r, x, f, b) => [wheel(r, -x, -f), wheel(r, x, -f), wheel(r, -x, b), wheel(r, x, b)];
const G = {                                                                       // [painted in the vehicle's own colour, the rest]
  car: [[slab([[2.05, .35], [2.1, .72], [1.15, .92], [-1.75, .95], [-2.05, .85], [-2.05, .35]], 1.66, '#fff'), slab([[.35, 1.38], [-1.2, 1.38], [-1.3, 1.43], [.3, 1.43]], 1.4, '#fff')],
    [slab([[1.1, .9], [.4, 1.39], [-1.25, 1.39], [-1.75, .93]], 1.46, '#1b242b'), ...four(.31, .76, 1.3, 1.25), box(1.2, .12, .04, 0, .62, -2.09, '#e8e6d8'), box(1.4, .12, .04, 0, .72, 2.05, '#a02a20')]],
  cng: [[slab([[1.25, .3], [1.3, .8], [1.02, 1.05], [.7, .75], [.3, .45], [.06, .45], [.06, .33], [-1.2, .33], [-1.2, .22], [.3, .22]], 1.2, '#fff'), slab([[-1.14, .3], [-1.14, 1.12], [-1.25, 1.12], [-1.3, .3]], 1.24, '#fff'), ...[-.6, .6].map(o => slab([[-.42, .33], [-.5, .74], [-.8, .82], [-1.2, .95], [-1.2, .33]], .05, '#fff', o)), box(1.24, .5, .05, 0, .72, .1, '#fff')],
    [slab([[1.02, 1.05], [.78, 1.68], [.7, 1.68], [.94, 1.05]], 1.1, '#9fb2b8'), slab([[.9, 1.64], [.8, 1.76], [-1.15, 1.76], [-1.32, 1.1], [-1.24, 1.1], [-1.08, 1.68]], 1.26, '#1f3b2a'), wheel(.24, 0, -.95, .12), wheel(.24, -.55, .85, .12), wheel(.24, .55, .85, .12), box(.62, .24, .3, 0, .64, -.06, '#26272b'), box(1.1, .16, .42, 0, .62, .78, '#26272b'), box(1.1, .5, .1, 0, .95, 1.02, '#26272b'), box(.5, .03, .03, 0, .98, -.5, '#3a3c40'), box(.04, .42, .04, 0, .78, -.56, '#3a3c40')]],
  bus: [[box(2.4, .95, 8.6, 0, .95, 0, '#fff'), box(2.4, .5, 8.6, 0, 2.62, 0, '#fff'), box(2.3, .12, 8.3, 0, 2.92, 0, '#fff')], [box(2.3, 1, 8.45, 0, 1.9, 0, '#20292f'), ...[-3, -1.8, -.6, .6, 1.8, 3].map(z => box(2.42, 1, .14, 0, 1.9, z, '#d8d4c8')), ...four(.48, 1.05, 2.7, 2.6), box(2, .16, .05, 0, .72, -4.32, '#e8e6d8')]],
  truck: [[box(2.1, 1.5, 1.6, 0, 1.45, -2.3, '#fff')], [box(1.9, .6, .05, 0, 1.75, -3.12, '#20292f'), box(2.14, .55, .8, 0, 1.78, -2.4, '#20292f'), box(2.2, .75, 4.2, 0, 1.25, .75, '#8a5a34'), box(2, .25, 5.8, 0, .72, 0, '#33302c'), box(1.95, .5, 3.9, 0, 1.7, .75, '#b7a786'), ...four(.45, .9, 2.2, 1.7)]],
  bike: [[box(.26, .24, .6, 0, .82, -.18, '#fff')], [wheel(.3, 0, -.65, .1), wheel(.3, 0, .62, .1), box(.2, .35, .7, 0, .5, 0, '#26272b'), box(.24, .1, .7, 0, .82, .35, '#1c1c1f'), box(.6, .05, .05, 0, 1.02, -.5, '#8b8d92')]],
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

// The soft-edged shade under a vehicle.
const soft = () => { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const u = Math.abs((i % n + .5) / n * 2 - 1), w = Math.abs(((i / n | 0) + .5) / n * 2 - 1), k = 1 - Math.min(1, (u ** 3.2 + w ** 3.2) ** (1 / 3.2)), a = Math.min(1, k / .42); d.fill(255 * a * a * (3 - 2 * a), i * 4, i * 4 + 4); } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const white = g => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
export const askLife = () => fetch(pub('life.json')).then(r => r.json());
export async function buildLife(world, crowd, scene, low, life = askLife()) {
  const D = await life, m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), q2 = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const lay = (geo, n, mat, shadow) => { const o = new THREE.InstancedMesh(geo, dress(mat, { gloss: 1 }), n); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); return o; }, paint = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });

  // ---- vehicles: one speed to a lane, so nobody runs into anybody
  const cars = [], count = {}; let k = 0;
  // The two sides of a road make one round, so nothing appears or vanishes at an end.
  // Where a road shares its ground with one that already has its traffic for more than a crossing's length, or is pinched between houses, its vehicles turn round on either side of that stretch.
  const loops = [], had = [], PINCH = [[258, 130, 15], [858, 14, 15], [-205, 226, 14], [176, 135, 15], [712, 118, 14], [615, 146, 20], [404, 189, 22], [-36, 168, 16, 4], [-512, -90, 16, 6], [-78, -199, 18, 6]], near = (x, z) => had.some(q => Math.abs(q[0] - x) < 9 && Math.hypot(q[0] - x, q[1] - z) < 9), part = (r, a, b) => { const o = []; for (let d = a; d < b; d += 4) o.push(...r.at(d)); o.push(...r.at(b)); return o; }, closest = (r, [x, z]) => { let m = 1e9, k = 0; for (let d = 0; d <= r.L; d += 2) { const p = r.at(d), q = Math.hypot(p[0] - x, p[1] - z); if (q < m) { m = q; k = d; } } return k; };
  for (const i of [2, 0, 4, 6, 8]) { const ra = path(D.lanes[i]), rb = path(D.lanes[i + 1]), cuts = []; let from = -1;
    for (let d = 0; d <= ra.L + 4; d += 4) { const e = Math.min(d, ra.L), [x, z] = ra.at(e), pin = PINCH.some(k => (k[3] ?? i) === i && Math.hypot(k[0] - x, k[1] - z) < k[2]), shut = d <= ra.L && (pin || near(x, z)); if (shut && from < 0) from = e; if (!shut && from >= 0) { if (e - from > 36 || PINCH.some(k => { const c = ra.at((from + e) / 2); return (k[3] ?? i) === i && Math.hypot(k[0] - c[0], k[1] - c[1]) < k[2]; })) cuts.push([from, e]); from = -1; } }
    let a = 0; const bits = []; for (const [f, t] of [...cuts, [ra.L, ra.L]]) { if (f - a > 90) bits.push([a, f]); a = t; }
    for (const [a, b] of bits) { const whole = a === 0 && b === ra.L, A = whole ? D.lanes[i] : part(ra, a, b), B = whole ? D.lanes[i + 1] : part(rb, b < ra.L ? closest(rb, ra.at(b)) : 0, a ? closest(rb, ra.at(a)) : rb.L), r = path([...A, ...B, ...A.slice(0, 2)]); r.no = i / 2; loops.push(r); }
    for (const r of loops) if (r.no === i / 2) for (let d = 0; d < r.L; d += 5) had.push(r.at(d)); }
  loops.forEach(r => { const l = r.no; const gap = low ? 34 : 19, n = Math.floor(r.L / gap); for (let i = 0; i < n; i++) { const kind = MIX[Math.floor(rnd(k * 1.7 + l) * MIX.length)]; cars.push({ r, kind, lane: l, s: (i + (rnd(k) - .5) * .35) * r.L / n, v: 3.4 + .5 * (l % 4), n: count[kind] = (count[kind] ?? -1) + 1, col: PAINT[kind][Math.floor(rnd(k + .3) * PAINT[kind].length)] }); k++; } });
  // Beyond the modelled square: room for the vehicles and people of the streets nearest to whoever looks.
  const MORE = low ? 70 : 220, WALK = low ? 40 : 130, room = {}; for (const kind in count) room[kind] = count[kind] + 41 + MORE;
  const fleet = {}; for (const kind in count) { const n = room[kind]; fleet[kind] = kind === 'rickshaw' || kind === 'bike' ? null : [lay(mergeGeometries(G[kind][0]), n, paint(), false), lay(mergeGeometries(G[kind][1]), n, paint(), false)]; }
  { const n = room.rickshaw, o = new THREE.InstancedMesh(world.props.rickshaw.geometry, world.props.rickshaw.material, n); o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); fleet.rickshaw = [o]; }
  const riders = buildRiders(world, crowd, scene, low, room); if (riders.bike) fleet.bike = riders.bike;
  // From a distance a rickshaw is a hood, a seat and two wheels; and every vehicle's shadow is a soft-edged patch.
  if (count.rickshaw >= 0) fleet.rick2 = [lay(mergeGeometries([box(.95, .5, .8, 0, .75, .75, '#a83a30'), box(1, .8, .12, 0, 1.45, 1.15, '#2c5f9a'), box(1, .1, .75, 0, 1.85, .8, '#2c5f9a'), box(.1, .5, 1.4, 0, .6, -.5, '#2b2b2e'), box(.42, .6, .3, 0, 1.3, 0, '#d8d3c4'), box(.24, .26, .24, 0, 1.75, 0, '#3a2a20'), box(.7, .55, .3, 0, 1.2, .7, '#7b4a5e'), box(.08, .7, .7, -.5, .4, .8, '#1a1a1c'), box(.08, .7, .7, .5, .4, .8, '#1a1a1c'), box(.08, .7, .7, 0, .4, -1.15, '#1a1a1c')]), room.rickshaw, paint(), false)];
  const patch = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, alphaMap: soft() }), cars.length + MORE); patch.frustumCulled = false; scene.add(patch);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .16, .06), new THREE.MeshBasicMaterial({ color: '#fff' }), (cars.length + MORE) * 2); lamps.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array((cars.length + MORE) * 6), 3); lamps.frustumCulled = false; lamps.count = 0; scene.add(lamps); for (let i = 0; i < cars.length + MORE; i++) { lamps.setColorAt(i * 2, C.set('#ffe9b8')); lamps.setColorAt(i * 2 + 1, C.set('#ff3a22')); } const ahead = new THREE.Vector3();
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), lamps.material, room.bike + room.rickshaw); beads.frustumCulled = false; beads.count = 0; beads.visible = false; scene.add(beads); for (let i = 0; i < room.bike + room.rickshaw; i++) beads.setColorAt(i, C.set('#ffe9b8'));
  const road = (x, z) => { if (far.visible === false && Math.max(Math.abs(x), Math.abs(z)) > 597) return .1; const y = world.ground(x, z); return Math.max(.26, y > .6 ? .26 : y); };

  // ---- people: runs of pavement clear of anything a walker would bump into
  const runs = []; for (const f of D.walks) { const r = path(f); let cur = []; for (let d = 0; d <= r.L + 1; d += 1) { const [x, z] = r.at(Math.min(d, r.L)); if (d <= r.L && !(Math.max(Math.abs(x - 12), Math.abs(z)) < 294 && (world.blocked(x, z) || world.wet(x, z)))) cur.push([x, z]); else { if (cur.length > 14) runs.push(ruler(cur)); cur = []; } } if (cur.length > 14) runs.push(ruler(cur)); }
  const total = runs.reduce((a, r) => a + r.L, 0), N = low ? 150 : 420, folk = [];
  runs.forEach((r, j) => { const n = Math.max(1, Math.round(N * r.L / total)); for (let i = 0; i < n; i++) { const s = folk.length + 3, pair = rnd(s) < .3; folk.push({ r, s: rnd(s + .1) * r.L, v: .95 + .5 * rnd(s + .2), dir: rnd(s + .4) < .5 ? 1 : -1, off: (rnd(s + .5) - .5) * .7, still: rnd(s + .6) < .22, who: { skin: SKIN[Math.floor(rnd(s + .7) * 5)], top: TOPS[Math.floor(rnd(s + .8) * TOPS.length)], bottom: LEGS[Math.floor(rnd(s + .9) * LEGS.length)], h: .92 + .12 * rnd(s + 1.1), seed: rnd(s + 1.3), long: rnd(s + 1.4) < .4 } }); if (pair) { const a = folk[folk.length - 1]; folk.push({ ...a, off: a.off + .75, who: { ...a.who, top: TOPS[Math.floor(rnd(s + 2.8) * TOPS.length)], seed: a.who.seed + .37, h: .94 + .1 * rnd(s + 5) } }); } } });
  const body = lay(mergeGeometries([box(.42, .56, .24, 0, 1.2, 0, '#fff'), box(.11, .56, .13, -.27, 1.16, 0, '#fff'), box(.11, .56, .13, .27, 1.16, 0, '#fff')]), folk.length + WALK, paint(), true), rest = lay(mergeGeometries([ball(.12, 0, 1.6, 0, '#8d5b3c', 1.2), ball(.127, 0, 1.65, .02, '#15110f')]), folk.length + WALK, paint(), false), leg = lay(mergeGeometries([box(.16, .86, .18, 0, -.43, 0, '#fff')]), (folk.length + WALK) * 2, paint(), false);
  const place = (o, n, x, y, z, f, sc = one) => { m.compose(v.set(x, y, z), q.setFromAxisAngle(Y, -f), sc); o.setMatrixAt(n, m); };
  const all = [...Object.values(fleet).flat(), ...riders.all, lamps, beads, patch, body, rest, leg];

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

  // Each vehicle keeps behind the one before it, waits at a closed gate, gives way where roads join, and makes up the time lost when the road is free.
  const HALF = { car: 2.2, cng: 1.4, bus: 4.4, truck: 3.3, bike: 1.1, rickshaw: 1.7 }, WIDE = { car: .9, cng: .7, bus: 1.25, truck: 1.15, bike: .4, rickshaw: .6 }, rounds = loops.map(r => ({ r, cars: cars.filter(c => c.r === r), late: false, gates: null })); let serial = 0; const roundOf = S => ({ r: S.cars[0].r, cars: S.cars.slice(), late: false, gates: [] });
  // What stands in a vehicle's own way within the next metres? Only near the eye; of two in each other's way the first goes.
  let close = [];
  function giveWay(t, eye, list, dt, train, foot) {
    const N = close = []; for (const c of list) { c.no ??= ++serial; c.stop = 1e9; const s = pos(c, t), [x, z] = c.r.at(s); if (Math.abs(x - eye.x) > 190 || Math.abs(z - eye.z) > 190) { c.held = 0; continue; } const L = c.r.L, a = c.r.at((s + 1) % L), b = c.r.at((s - 1 + L) % L), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; N.push({ c, s, x, z, u: (a[0] - b[0]) / l, v: (a[1] - b[1]) / l, h: HALF[c.kind], w: WIDE[c.kind], by: null, d: 1e9 }); }
    const grid = new Map(), key = (i, j) => i * 512 + j, cell = q => [Math.floor((q.x - eye.x) / 14) + 20, Math.floor((q.z - eye.z) / 14) + 20]; for (const q of N) { const k = key(...cell(q)); (grid.get(k) || grid.set(k, []).get(k)).push(q); }
    // Whoever walks there is seen too: the vehicle stops short of the feet, and after a while creeps past (shove() moves the walker aside).
    if (foot) for (const A of N) if (Math.abs(A.x - foot.x) < 14 && Math.abs(A.z - foot.z) < 14) { const e = sweep(A, A.s, foot.x, foot.z, (A.c.pass ?? -1) > t ? .5 : .3); if (e >= 0) { A.by = { c: { no: -1 } }; A.d = Math.max(0, e - .1); A.meet = 1; } else A.c.side = 0; }
    for (const A of N) { if (A.by) continue; const [ci, cj] = cell(A), near = []; for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const B of grid.get(key(i, j)) || []) if (B !== A && !(B.c.r === A.c.r && A.u * B.u + A.v * B.v > .3)) near.push(B); if (!near.length) continue;
      for (let e = .3; e < 7 && !A.by; e += .8) { const [x, z] = A.c.r.at((A.s + A.h + e) % A.c.r.L); for (const B of near) { const dx = x - B.x, dz = z - B.z; if (Math.abs(dx * B.u + dz * B.v) < B.h + .5 && Math.abs(dz * B.u - dx * B.v) < B.w + A.w + .1) { A.by = B; A.d = Math.max(0, e - .9); break; } } } }
    for (const A of N) if (A.meet === undefined) A.c.shy = 0;
    for (const A of N) if (A.by && !train?.cross.some(c => c.shut && Math.hypot(A.x - c.at[0], A.z - c.at[1]) < 14)) {   /* nobody stops on the rails */ if (A.by.by === A && A.c.no < A.by.c.no) continue; if ((A.c.pass ?? -1) > t) { if (A.meet !== undefined && !(A.c.force > t)) { A.c.stop = A.d; A.c.pass = Math.max(A.c.pass, t + 1); A.c.shy = (A.c.shy || 0) + dt; if (A.c.shy > 8) { A.c.shy = 0; A.c.pass = A.c.force = t + 4; } } continue; }   /* whoever will not be moved in eight seconds is passed all the same */ if (A.by.c.no < 0 && train?.cross.some(c => c.shut && Math.hypot(A.x - c.at[0], A.z - c.at[1]) < 90)) A.c.pass = t + 1; A.c.stop = A.d; if (A.d < .4) { A.c.held = (A.c.held || 0) + dt; if (A.c.held > (A.by.c.no < 0 ? 12 : 25)) { A.c.held = 0; A.c.pass = t + 3; } } } else A.c.held = 0;
  }
  // How far a vehicle at s can drive, up to 7 m, before its body comes within m of (x, z); -1 when it never does. The body turns with the lane,
  // so on a bend its corners reach further than the lane itself.
  function sweep(A, s, x, z, m) {
    const L = A.c.r.L, at = A.c.r.at;
    for (let e = 0; e < 7; e += .2) { const q = s + e + L, a = at((q + 1) % L), ax = a[0], az = a[1], b = at((q - 1) % L), u = ax - b[0], v = az - b[1], l = Math.hypot(u, v) || 1, c = at(q % L), dx = x - c[0], dz = z - c[1];
      const on = dx * u + dz * v; if (on < (A.h + .6) * l && on > -(A.h + .1) * l && Math.abs(dz * u - dx * v) < (A.w + m) * l) return e; }
    return -1;
  }

  // A vehicle is solid to whoever is on foot. One that has waited long enough moves the walker aside, by the shorter way that is free, or on
  // along the lane until there is one, and drives on only when its whole way past is clear. free(x, z) tells where one can stand.
  function shove(foot, dt, t, free) {
    for (const A of close) {
      const s = pos(A.c, t), [x, z] = A.c.r.at(s), dx = foot.x - x, dz = foot.z - z; if (dx * dx + dz * dz > 196) continue;
      const c = A.c, go = (a, b) => { const X = foot.x + a, Z = foot.z + b; if (!free(X, Z)) return false; foot.x = X; foot.z = Z; return true; };
      if ((c.pass ?? -1) > t && !(c.force > t) && (A.meet || sweep(A, s, foot.x, foot.z, .5) >= 0)) {   // giveWay's word counts: it looked from a hair's breadth further on
        const L = c.r.L; let near = 1e9, k = 0; for (let e = -A.h; e < A.h + 7; e += .4) { const [X, Z] = c.r.at((s + e + L) % L), d = Math.hypot(X - foot.x, Z - foot.z); if (d < near) { near = d; k = (s + e + L) % L; } }
        const a = c.r.at((k + .6) % L), ax = a[0], az = a[1], b = c.r.at((k - .6 + L) % L), l = Math.hypot(ax - b[0], az - b[1]) || 1, u = (ax - b[0]) / l, v = (az - b[1]) / l;
        const far = g => { for (let d = .2; d < 4; d += .2) { const X = foot.x - v * g * d, Z = foot.z + u * g * d; if (!free(X, Z)) return 9; if (sweep(A, s - .3, X, Z, .6) < 0) return d; } return 9; };
        if (!c.side || far(c.side) > 4) { const l = far(1), r = far(-1); c.side = Math.min(l, r) > 4 ? 0 : l < r ? 1 : -1; }
        const n = 2.6 * dt; if (c.side ? go(-v * c.side * n, u * c.side * n) : go(u * n, v * n)) c.pass = Math.max(c.pass, t + 1);
        continue;
      }
      const { u, v } = A, on = dx * u + dz * v, off = dz * u - dx * v, w = A.w + .34, h = A.h + .3; if (Math.abs(off) >= w || Math.abs(on) >= h) continue;
      const out = g => { const d = Math.min(5 * dt, w - g * off + .01) * g; return go(-v * d, u * d); }, g = off < 0 ? -1 : 1, q = Math.min(5 * dt, h - Math.abs(on) + .01) * (on < 0 ? -1 : 1);
      if (h - Math.abs(on) < w - Math.abs(off) ? go(u * q, v * q) || out(g) || out(-g) : out(g) || out(-g) || go(u * q, v * q)) continue;
    }
  }
  function queue(train, t, dt, eye, far, foot) {
    giveWay(t, eye, [...cars, ...far.cars], dt, train, foot);
    for (const o of [...rounds, ...far.rounds]) {
      const { r } = o, L = r.L; o.gates ??= train ? train.cross.flatMap(c => { const G = []; let best = 1e9, at = 0; for (let d = 0; d <= L; d += 1) { const [x, z] = r.at(d), q = Math.hypot(x - c.at[0], z - c.at[1]); if (q < 12) { if (q < best) { best = q; at = d; } } else if (best < 1e9) { G.push({ c, s: at - 11 }); best = 1e9; } } return G; }) : null;
      if (!o.late && !o.gates?.some(g => g.c.shut) && !o.cars.some(c => c.stop < 99)) continue; const n = o.cars.length; for (const c of o.cars) c.p = pos(c, t) - c.v * dt; o.cars.sort((a, b) => b.p - a.p); o.late = false;
      for (let i = 0; i < n; i++) { const c = o.cars[i], e = o.cars[(i + n - 1) % n], h = HALF[c.kind]; let free = n > 1 ? ((e.p - c.p) % L + L) % L - h - HALF[e.kind] - 1.3 : 1e9; if (c.stop < 99) free = Math.min(free, c.stop); if (o.gates) for (const g of o.gates) if (g.c.shut) { const d = ((g.s - c.p - h) % L + L) % L; if (d < 400) free = Math.min(free, d); else if (d > L - .6) free = 0; }
        if (o.gates?.length && n > 1) for (const g of o.gates) { const d = ((g.s - c.p - h) % L + L) % L; if (d > 25 && d < L - .6) continue; const line = d < 25 ? d : 0; let need = 2 * h + 1.3, past = 0; for (let k = 1; k < n && !past; k++) { const a = o.cars[(i + n - k) % n], q = ((a.p - c.p) % L + L) % L - h - HALF[a.kind]; if (q > line + 75) break; if (q < line + 4) continue; if (a.idle) past = q; else need += 2 * HALF[a.kind] + 1.3; } if (past && past - (line + 19) < need) free = Math.min(free, line); }
        const go = Math.max(0, Math.min(c.v * dt * (c.lag > .01 ? 1.35 : 1), free * 1.6 * dt)); c.idle = go < c.v * dt * .3; c.lag = Math.max(0, (c.lag || 0) + c.v * dt - go); if (c.lag > .01) o.late = true; }
    }
  }

  // The town's own streets. A lane runs up one side of a road and back down the other, so nothing appears or vanishes at an end.
  let street = null, seen = null, extra = { cars: [], folk: [], rounds: [] };
  const beside = (p, w) => p.map(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + (b[1] - a[1]) / l * w, z - (b[0] - a[0]) / l * w]; });
  function* streets(town, train) {
    // A side street stops short of the rails on both sides, for vehicles and people, unless the crossing has a gate.
    const rails = v => !!train && !train.cross.some(c => Math.hypot(v[0] - c.at[0], v[1] - c.at[1]) < 16) && train.tracks.some(l => { const o = l.at(l.near(v)); return Math.hypot(o[0] - v[0], o[1] - v[1]) < 8; });
    const street0 = []; let id = 1000; const taken = new Set(), key = (x, z) => Math.floor(x / 9) * 4096 + Math.floor(z / 9); for (const r of [...loops.map(r => r.next || r), ...D.lanes.map(path)]) for (let d = 0; d < r.L; d += 4) { const [x, z] = r.at(d); for (const i of [-9, 0, 9]) for (const j of [-9, 0, 9]) taken.add(key(x + i, z + j)); }
    // The wide roads come first; a narrower one turns its vehicles round before it reaches them, so that no two streets share the same ground.
    const held = new Map(), at = (x, z) => Math.floor(x / 10) * 4096 + Math.floor(z / 10), meets = ([x, z], k) => { for (const i of [-10, 0, 10]) for (const j of [-10, 0, 10]) for (const h of held.get(at(x + i, z + j)) || []) if (Math.hypot(h[0] - x, h[1] - z) < (k + h[2]) / 40 + 1.4) return true; return false; };
    for (const o of town.data.roads.filter(o => o.k >= 40).sort((a, b) => b.k - a.k)) { const p = [], mine = []; for (let i = 0; i < o.p.length; i += 2) p.push([o.p[i], o.p[i + 1]]); const r = ruler(p); let q = [];
      const end = () => { q = q.slice(1, -1); if (q.length > 8) { for (let i = 1; i < q.length; i++) mine.push(q[i], [(q[i][0] + q[i - 1][0]) / 2, (q[i][1] + q[i - 1][1]) / 2]); street0.push({ b: [Math.min(...q.map(v => v[0])), Math.min(...q.map(v => v[1])), Math.max(...q.map(v => v[0])), Math.max(...q.map(v => v[1]))], q, k: o.k, cars: null, folk: null, id: ++id }); } q = []; };
      for (let d = 0; d <= r.L; d += 5) { const v = r.at(d); if (taken.has(key(...v)) || town.house(...v, 1) || meets(v, o.k) || rails(v)) end(); else q.push(v); } end(); for (const [x, z] of mine) { const c = at(x, z); (held.get(c) || held.set(c, []).get(c)).push([x, z, o.k]); } yield; }
    street = street0;
  }
  // (Road 0 passes between the school's railing and walls: nothing wide there.)
  // Whether a kind of vehicle gets along a round without cutting a corner off a house.
  // How close the two sides of a round come to each other, away from its ends: neither side's vehicles may be wider than half of it.
  const gapOf = r => { const P = []; for (let d = 0; d < r.L; d += 3) P.push([...r.at(d), d]); let m = 9; for (let i = 0; i < P.length; i++) for (let j = i + 6; j < P.length; j++) { const a = P[i], b = P[j], x = a[0] - b[0], z = a[1] - b[1]; if (x * x + z * z < m * m && Math.min(b[2] - a[2], r.L - b[2] + a[2]) > 18) m = Math.hypot(x, z); } return m; };
  const fits = (r, kind, town) => { const M = r.fits ??= {}; if (kind in M) return M[kind]; const h = HALF[kind], w = WIDE[kind]; let bad = r.no === 0 && w > 1 ? 1 : r.no !== undefined && w > (r.gap ??= gapOf(r)) / 2 + .08 ? 1 : 0; for (let d = 0; d < r.L && !bad; d += 1.5) { const [x, z] = r.at(d), a = r.at((d + 1) % r.L), b = r.at((d - 1 + r.L) % r.L), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, u = (a[0] - b[0]) / l, v = (a[1] - b[1]) / l; for (const [f, g] of [[h, w], [h, -w], [-h, w], [-h, -w]]) if (town.house(x + u * (f - Math.sign(f) * .25) - v * g * .9, z + v * (f - Math.sign(f) * .25) + u * g * .9, 0)) { bad++; break; } } return M[kind] = !bad; };
  // Where a house front stands too near a lane, both sides of the road bend away from it together: pushed off the walls, kept apart, and smoothed.
  function* easeIn(town) {
    const ROOM = 2.4, APART = 2.3;
    for (const r of loops) { const n = Math.ceil(r.L / 3), P = Array.from({ length: n }, (_, i) => r.at(i * r.L / n).slice()), on = new Uint8Array(n), RINGS = [[-222, 210, 4.7], [-199.75, 210.75, 3.5], [-202, 225.5, 3.8]], ring = ([x, z]) => RINGS.find(R => Math.hypot(x - R[0], z - R[1]) < R[2]), wall = i => town.house(...P[i], ROOM) || ring(P[i]);   /* the railing round the Doyel statue, the posts of the two billboards */
      const tight = []; for (let i = 0; i < n; i++) if (wall(i)) tight.push(i); if (!tight.length) continue; const wake = i => { for (let k = -7; k <= 7; k++) on[(i + k + n) % n] = 1; };
      for (const i of tight) { wake(i); for (let j = 0; j < n; j++) if (Math.min(Math.abs(i - j), n - Math.abs(i - j)) > 9 && Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < 7) wake(j); } const A = []; for (let i = 0; i < n; i++) if (on[i]) A.push(i); const mate = A.map(i => A.filter(j => Math.min(Math.abs(i - j), n - Math.abs(i - j)) > 9 && Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < 12));
      for (let it = 0; it < 160; it++) { yield; const soft = it < 100 ? .35 : .1, N = A.map((i, a) => { const p = P[i], l = P[(i + n - 1) % n], q = P[(i + 1) % n]; let x = p[0] + ((l[0] + q[0]) / 2 - p[0]) * soft, z = p[1] + ((l[1] + q[1]) / 2 - p[1]) * soft; for (const j of mate[a]) { const dx = x - P[j][0], dz = z - P[j][1], d = Math.hypot(dx, dz); if (d < APART && d > .01) { x += dx / d * (APART - d) * .4; z += dz / d * (APART - d) * .4; } }
          const RING = ring([x, z]); if (RING) { const dx = x - RING[0], dz = z - RING[1], d = Math.hypot(dx, dz) || 1; x = RING[0] + dx / d * RING[2]; z = RING[1] + dz / d * RING[2]; }
          for (let k = 0; k < 2; k++) { const h = town.house(x, z, ROOM); if (!h) break; const inn = !!town.house(x, z, 0), H = h.p; let m = 1e9, ex = 0, ez = 0; for (let u = 0, v = H.length - 2; u < H.length; v = u, u += 2) { const cx = H[u] - H[v], cz = H[u + 1] - H[v + 1], t = Math.max(0, Math.min(1, ((x - H[v]) * cx + (z - H[v + 1]) * cz) / (cx * cx + cz * cz || 1))), gx = H[v] + cx * t, gz = H[v + 1] + cz * t, d = Math.hypot(x - gx, z - gz); if (d < m) { m = d; ex = gx; ez = gz; } } const g = inn ? -1 : 1, d = m || .01, w = inn ? ROOM + m : ROOM - m; x += (x - ex) / d * g * w * .8; z += (z - ez) / d * g * w * .8; } return [x, z]; }); A.forEach((i, a) => { P[i] = N[a]; }); }
      P.push(P[0]); r.next = { ...r, ...ruler(P) }; yield;
    }
    for (const c of cars) { yield; const r = c.r.next || c.r; if (!fits(r, c.kind, town)) c.next = ['cng', 'rickshaw', 'bike'].find(k => fits(r, k, town)) || 'bike'; }
  }
  // The bent lanes are taken over all at once as someone goes in, never while they are being looked at.
  let bent = false; function takeOver() { bent = true; for (const c of cars) { if (c.r.next) c.s *= c.r.next.L / c.r.L; if (c.next) { c.kind = c.next; c.col = PAINT[c.kind][0]; } } for (const r of loops) if (r.next) { const n = r.next; delete r.next; delete n.next; Object.assign(r, n); } for (const o of rounds) o.gates = null; }
  // Its vehicles: on the left, nearer the middle where a house stands in the way.
  const drive = (S, town) => { const { q, id } = S, w = S.k / 40, busy = S.k > 65, side = g => beside(q, w * g).map((v, i) => { let u = v; for (const k of [.7, .4, .1]) { if (!town.house(...u, busy ? 1.6 : 1)) break; u = [q[i][0] + (v[0] - q[i][0]) * k, q[i][1] + (v[1] - q[i][1]) * k]; } return u; }), out = side(1), back = side(-1).reverse(), r = ruler([...out, ...back, out[0]]), n = Math.max(1, Math.round(r.L / (busy ? 34 : 95))), kinds = (busy ? MIX : ['rickshaw', 'cng', 'bike', 'rickshaw', 'cng', 'car']).filter(k => fits(r, k, town)); S.cars = []; if (!kinds.length && busy && r.L > 400) kinds.push('cng', 'rickshaw', 'bike'); if (!kinds.length) return;
    for (let i = 0; i < n; i++) { const s = id * 3.1 + i, kind = kinds[Math.floor(rnd(s) * kinds.length)]; S.cars.push({ r, kind, lane: id, s: (i + (rnd(s + .3) - .5) * .35) * r.L / n, v: busy ? 7 : 3.2 + rnd(id), col: PAINT[kind][Math.floor(rnd(s + .6) * PAINT[kind].length)] }); } };
  const people = (S, town) => { S.folk = []; for (const g of [1, -1]) { const r0 = ruler(beside(S.q, g * (S.k / 20 + 1.1))); let cur = [], runs = []; for (let d = 0; d <= r0.L; d += 1.5) { const [x, z] = r0.at(d); if (!town.house(x, z, .5) && !town.wet(x, z) && !world.blocked(x, z)) cur.push([x, z]); else { if (cur.length > 9) runs.push(cur); cur = []; } } if (cur.length > 9) runs.push(cur);
    for (const c of runs) { const r = ruler(c), n = Math.max(rnd(S.id + c.length) < .6 ? 1 : 0, Math.round(r.L / 60)); for (let i = 0; i < n; i++) { const s = S.id * 1.7 + g + i * 3.3 + c.length; S.folk.push({ r, s: rnd(s) * r.L, v: .95 + .5 * rnd(s + .2), off: 0, still: rnd(s + .6) < .15, who: { skin: SKIN[Math.floor(rnd(s + .7) * 5)], top: TOPS[Math.floor(rnd(s + .8) * TOPS.length)], bottom: LEGS[Math.floor(rnd(s + .9) * LEGS.length)], h: .92 + .12 * rnd(s + 1.1), seed: rnd(s + 1.3), long: rnd(s + 1.4) < .4 } }); } } } };
  // Laid out once, in small pieces while the start page stands, or at a stretch when someone goes in sooner.
  let laying = null; function* layAll(town, train) { yield* easeIn(town); yield* streets(town, train); }
  const range = (S, eye) => Math.hypot(Math.max(S.b[0] - eye.x, 0, eye.x - S.b[2]), Math.max(S.b[1] - eye.z, 0, eye.z - S.b[3]));
  function* prepare(town, train, eye) { laying ??= layAll(town, train); while (!street && !laying.next().done) yield; for (const S of street) { const d = range(S, eye); if (d < 650 && !S.cars) { drive(S, town); yield; } if (d < 170 && !S.folk) { people(S, town); yield; } } }
  function nearby(eye, town, train) {
    if (!town?.ready) return extra; if (!street) { laying ??= layAll(town, train); while (!laying.next().done); } if (!bent) takeOver(); if (seen && Math.hypot(eye.x - seen.x, eye.z - seen.z) < 45) return extra; seen = { x: eye.x, z: eye.z }; const far = S => Math.hypot(Math.max(S.b[0] - eye.x, 0, eye.x - S.b[2]), Math.max(S.b[1] - eye.z, 0, eye.z - S.b[3])), L = street.map(S => [far(S), S]).filter(v => v[0] < 650).sort((a, b) => a[0] - b[0]), cars = [], folk = [], round = [];
    for (const [d, S] of L) { if (!S.cars) drive(S, town); cars.push(...S.cars); if (S.cars.length) round.push(S.round ??= roundOf(S)); if (d < 170) { if (!S.folk) people(S, town); folk.push(...S.folk); } } return extra = { cars, folk, rounds: round };
  }

  return {
    cars, folk, runs, outer: far, get extra() { return extra; },
    foot: null, shove, prepare, hide() { for (const o of all) o.count = 0, o.visible = false; },
    // hush: the lanes past the school gate are kept clear for the story's own rickshaw, which also keeps passers-by out of its pictures near the gate
    draw(t, eye, cam, hush = -1, town = null) {
      cam.getWorldDirection(ahead); const out = (x, z, y = 0) => { const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.hypot(dx, dy, dz); return d > 760 ? -1 : d > 25 && (dx * ahead.x + dy * ahead.y + dz * ahead.z) / d < .25 ? -1 : d; };
      riders.begin(); const tan = Math.tan(cam.fov * Math.PI / 360) / .466, night = world.mood === 'night' || world.mood === 'dusk', gone = Math.max(0, Math.min(.1, t - (this.last ?? t))); let L = 0; this.last = t;
      const add = nearby(eye, town, this.train); if (gone) queue(this.train, t, gone, eye, add, this.foot); if (!gone && !this.foot) close = []; let walkers = WALK;
      // Of the far streets the nearest vehicles are drawn, as many as there is room for.
      const some = add.cars.map(c => { const [x, z] = c.r.at(pos(c, t)); return [out(x, z), c]; }).filter(v => v[0] >= 0).sort((a, b) => a[0] - b[0]).slice(0, MORE).map(v => v[1]);
      for (const list of [cars, some]) for (const c of list) {
        const { r } = c; if (hush >= 0 && (r.gate ??= nears(r))) continue; const s = pos(c, t), [qx, qz] = r.at(s), away = out(qx, qz); if (away < 0) continue; const kind = c.kind === 'rickshaw' && away > 90 ? 'rick2' : c.kind, e = FRONT[kind] || 1, [x, z] = r.at(s), [x1, z1] = r.at(Math.min(r.L, s + 2)), [x0, z0] = r.at(Math.max(0, s - 2)), f = Math.atan2(x1 - x0, -(z1 - z0)), y = road(x, z); if (away < 5.5 && eye.y < y + 3.2) { const dx = eye.x - x, dz = eye.z - z; if (Math.abs(dx * Math.sin(f) - dz * Math.cos(f)) < HALF[c.kind] + .25 && Math.abs(dx * Math.cos(f) + dz * Math.sin(f)) < WIDE[c.kind] + .25) { continue; } } const n = fleet[kind][0].count++, [a, b] = fleet[kind]; place(a, n, x, y, z, f); if (kind !== 'rickshaw' && kind !== 'rick2') a.setColorAt(n, C.set(c.col)); if (b) place(b, n, x, y, z, f); if (c.kind === 'bike' || c.kind === 'cng' || kind === 'rickshaw') riders.draw(c, x, y, z, f, away * tan, t, s); const sz = SIZE[c.kind]; place(patch, L, x + .25, y + .02, z - .25, f, v2.set(sz * 2.1, 1, (FRONT[c.kind] || 1.2) * 2.1));
        if (night) for (const g of [1, -1]) { if (c.kind === 'rickshaw') { if (g > 0) place(beads, beads.count++, x + Math.sin(f) * .925, y + .95, z - Math.cos(f) * .925, f, v2.set(.056, .056, .035)); place(lamps, L * 2 + (g < 0), x, y, z, f, v2.set(0, 0, 0)); } else if (c.kind === 'bike') { const d = g > 0 ? .575 : -.85; if (g > 0) place(beads, beads.count++, x + Math.sin(f) * d, y + .93, z - Math.cos(f) * d, f, v2.set(.078, .078, .04)); place(lamps, L * 2 + (g < 0), x + Math.sin(f) * d, y + .83, z - Math.cos(f) * d, f, g > 0 ? v2.set(0, 0, 0) : v2.set(.1, .33, .6)); } else place(lamps, L * 2 + (g < 0), x + Math.sin(f) * e * g, y + (kind === 'bus' || kind === 'truck' ? .8 : .62), z - Math.cos(f) * e * g, f, v2.set(SIZE[c.kind] * 1.3, 1, 1)); } L++;
      }
      riders.end(); for (const kind in fleet) { const n = fleet[kind][0].count; for (const o of fleet[kind]) { o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } } patch.count = night ? 0 : L; patch.visible = patch.count > 0; patch.instanceMatrix.needsUpdate = true; lamps.count = night ? L * 2 : 0; lamps.visible = night; lamps.instanceMatrix.needsUpdate = true; beads.visible = beads.count > 0; beads.instanceMatrix.needsUpdate = true;
      let n = 0, near = riders.near(); const gap = cam.userData.roomy ? 3.2 : 1.8, cap = low ? 32 : 92, show = world.mood === 'night' ? .35 : 1;
      for (const list of [folk, add.folk]) list.forEach((w, i) => {
        if (rnd(i + .77) > show || list !== folk && walkers < 1) return; const { r } = w, two = r.L * 2, u = ((w.s + (w.still ? 0 : t * w.v)) % two + two) % two, d = u < r.L ? u : two - u, h = (u < r.L ? 1 : -1), [x0, z0] = r.at(Math.max(0, d - .5)), [x1, z1] = r.at(Math.min(r.L, d + .5)), l = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / l, uz = (z1 - z0) / l, px = (x0 + x1) / 2 - uz * w.off, pz = (z0 + z1) / 2 + ux * w.off, off = Math.hypot(px - eye.x, pz - eye.z) || 1, wide = eye.y < 3 && off < gap * 2 ? (gap + off / 2) / off : 1, x = eye.x + (px - eye.x) * wide, z = eye.z + (pz - eye.z) * wide; if (out(x, z) < 0 || (hush >= 0 && Math.hypot(x + 52, z + 25) < 9)) return; if (list !== folk) walkers--; const y = Math.max(.14, Math.min(1.2, world.ground(x, z))), f = w.still ? w.who.seed * 6.28 : Math.atan2(ux * h, -uz * h), ph = (t * w.v + w.s) / .68 * Math.PI;
        if (near < cap && Math.hypot(x - eye.x, y - eye.y, z - eye.z) < (low ? 60 : 95)) { near++; crowd.draw(w.who, w.still ? talk(t, w.who.seed * 9) : stride(ph), x, y, z, f * 180 / Math.PI); return; }
        const k = w.who.h, S = v2.set(k, k, k); place(body, n, x, y, z, f, S); body.setColorAt(n, C.set(w.who.top)); place(rest, n, x, y, z, f, S); const sw = w.still ? 0 : .42 * Math.sin(ph);
        for (const g of [1, -1]) { m.compose(v.set(x + Math.cos(f) * .1 * g, y + .87 * k, z + Math.sin(f) * .1 * g), q.setFromAxisAngle(Y, -f).multiply(q2.setFromAxisAngle(X, sw * g)), S); leg.setMatrixAt(n * 2 + (g < 0), m); leg.setColorAt(n * 2 + (g < 0), C.set(w.who.bottom)); } n++;
      });
      body.count = rest.count = n; leg.count = n * 2; for (const o of [body, rest, leg]) { o.visible = n > 0; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
    },
  };
}
const v2 = new THREE.Vector3(), pos = (c, t) => { const L = c.r.L; return ((c.s + t * c.v - (c.lag || 0)) % L + L) % L; };
// Does this lane pass the school gate?
const nears = r => { for (let s = 0; s < r.L; s += 3) { const [x, z] = r.at(s); if (Math.hypot(x + 55, z + 25) < 11) return true; } return false; };
