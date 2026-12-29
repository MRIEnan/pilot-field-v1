// The four places where football was played, faintly marked on the ground for whoever walks there, and which of them one stands on.
import * as T from 'three'; import { PLACES, frame } from './plays/ball/places.js'; import { dress } from './world.js';
const all = Object.entries(PLACES).map(([id, p]) => ({ id, p, ...frame(p) }));
export const pitchAt = (x, z) => all.find(({ p, U }) => { const [u, w] = U(x, z); return Math.abs(u) < p.L && Math.abs(w) < p.B; }) ?? null;
export function markPitches(world, scene) {
  const v = [], ix = [], line = (W, pts) => pts.forEach(([u, w], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, du = -(b[1] - a[1]) / l * .045, dw = (b[0] - a[0]) / l * .045, k = v.length / 3; for (const s of [-1, 1]) { const [x, z] = W(u + du * s, w + dw * s); v.push(x, world.ground(x, z) + .02, z); } if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); }), run = (a, b) => Array.from({ length: 13 }, (_, i) => [a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12]);
  for (const { p: { L, B }, W } of all) { const c = [[-L, -B], [L, -B], [L, B], [-L, B]]; c.forEach((a, i) => line(W, run(a, c[(i + 1) % 4]))); line(W, run([0, -B], [0, B])); line(W, Array.from({ length: 33 }, (_, i) => [Math.cos(i * Math.PI / 16) * 2.2, Math.sin(i * Math.PI / 16) * 2.2])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
  const m = new T.Mesh(g, dress(new T.MeshStandardMaterial({ color: '#efe9d6', roughness: 1, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), {})); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return m;
}
