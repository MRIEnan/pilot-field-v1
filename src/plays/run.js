// Running about on the real ground: the one you steer, those who run by themselves, and the camera behind.
import { stand, stride, blend } from '../people.js';
import { slide } from './slide.js';
export const D = Math.PI / 180, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), turnTo = (a, b) => ((b - a + 540) % 360 + 360) % 360 - 180, bear = (x, z, tx, tz) => Math.atan2(tx - x, -(tz - z)) / D;
export const man = (x, z, f = 0) => ({ x, z, f, yaw: f, v: 0, ph: Math.random() * 6 });
export function legs(m, dt) { const run = cl(m.v - 1.9), y = m.v; m.ph += y * dt / (.61 + .45 * run + .12 * Math.max(0, y - 3)) * Math.PI; }
export const body = (m, t, s = .1) => { const run = cl(m.v - 1.9), go = Math.min(1, m.v / .7); return go < 1 ? blend(stand(t, s), stride(m.ph, run), go) : stride(m.ph, run); };
export function step(e, m, dt, block = 1) { const a = m.f * D, w = e.world, q = slide((x, z) => block && w.blocked(x, z), m.x, m.z, Math.sin(a) * m.v * dt, -Math.cos(a) * m.v * dt, m); if (q) { m.x = q[0]; m.z = q[1]; } else { m.v *= .4; m.stuck = (m.stuck || 0) + dt; return false; } legs(m, dt); return true; }
// Steered by the stick relative to where the camera looks; the camera slowly swings round behind.
export function steer(e, m, dt, top, swing = 1.4) { const [mx, my] = e.move(), l = Math.min(1, Math.hypot(mx, my)); m.v += ((l > .08 ? top * l : 0) - m.v) * Math.min(1, dt * 6); if (l > .08) { m.f += turnTo(m.f, m.yaw + Math.atan2(mx, my) / D) * Math.min(1, dt * 9); if (my > -.4) m.yaw += turnTo(m.yaw, m.f) * Math.min(1, dt * swing); } step(e, m, dt); }
export function chase(e, m, x, z, v, dt, near = .4, block = 1) { const d = Math.hypot(x - m.x, z - m.z); m.v += ((d > near ? Math.min(v, d * 3) : 0) - m.v) * Math.min(1, dt * 5); if (d > near) m.f += turnTo(m.f, bear(m.x, m.z, x, z)) * Math.min(1, dt * 7); step(e, m, dt, block); return d; }
export function follow(e, m, dist = 4.6, high = 2.5, fov = 56) { const a = m.yaw * D, y = e.world.ground(m.x, m.z); let r = dist; if (e.camera.aspect < 1) { r *= 1.25; high *= 1.15; } for (let d = .6; d <= r; d += .3) if (e.world.blocked(m.x - Math.sin(a) * d, m.z + Math.cos(a) * d)) { r = Math.max(1.2, d - .3); break; } m.r = (m.r ?? r) + (r - (m.r ?? r)) * .12; e.shootCam([m.x - Math.sin(a) * m.r, y + high, m.z + Math.cos(a) * m.r, m.x + Math.sin(a) * 3, y + 1.05, m.z - Math.cos(a) * 3, fov]); }
export const put = (e, w, q, m, y) => e.crowd.draw(w, q, m.x, (y ?? e.world.ground(m.x, m.z)), m.z, m.f);
// Things that exist only while the game runs.
export function stage(e) { const g = new e.THREE.Group(); e.scene.add(g); return { root: g, add(geo, color, more = {}) { const m = new e.THREE.Mesh(geo, new e.THREE.MeshLambertMaterial({ color, ...more })); m.castShadow = true; g.add(m); return m; }, end() { e.scene.remove(g); g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); } }; }
// Between the benches: slides along them, and is drawn into the aisle when close to one.
export function aisle(e, m, dt, top) { const [mx, my] = e.move(), l = Math.hypot(mx, my), ok = (x, z) => e.room.free(x, z, .2); m.v += ((l > .08 ? top * l : 0) - m.v) * Math.min(1, dt * 9); if (l > .08) { m.f += turnTo(m.f, m.yaw + Math.atan2(mx, my) / D) * Math.min(1, dt * 8); if (!document.body.classList.contains('gazing') && my > -.3 && (!e.touch || Math.abs(mx) < .8)) m.yaw += turnTo(m.yaw, m.f) * Math.min(1, dt * 1.3); }
  const a = m.f * D, nx = m.x + Math.sin(a) * m.v * dt, nz = m.z - Math.cos(a) * m.v * dt; if (ok(nx, nz)) { m.x = nx; m.z = nz; } else { if (ok(m.x, nz)) m.z = nz; else if (ok(nx, m.z)) m.x = nx; for (const c of [-1.525, 1.525]) { const s = Math.sign(c - m.x) * Math.min(Math.abs(c - m.x), dt); if (Math.abs(m.x - c) < .8 && Math.abs(Math.cos(a)) > .5 && ok(m.x + s, m.z)) m.x += s; } } m.ph += m.v * dt / .61 * Math.PI; }

// A way on foot or wheels between two places outdoors, as a list of points a metre apart that keeps clear of walls. null when there is none.
const clear = new Map(); const wide = (w, x, z) => { const k = x * 4096 + z; let v = clear.get(k); if (v === undefined) { v = ![[0, 0], [.4, .4], [-.4, .4], [.4, -.4], [-.4, -.4]].some(([a, b]) => w.blocked(x + a, z + b)); clear.set(k, v); } return v; };
export function route(w, x0, z0, x1, z1, most = 7000) {
  const near = (x, z) => { x = Math.round(x); z = Math.round(z); for (let r = 0; r < 5; r++) { let b = null; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && wide(w, x + i, z + j) && (!b || i * i + j * j < b[2])) b = [x + i, z + j, i * i + j * j]; if (b) return b; } return null; };
  const a = near(x0, z0), b = near(x1, z1); if (!a || !b) return null; const key = (x, z) => x * 4096 + z, h = (x, z) => { const p = Math.abs(x - b[0]), q = Math.abs(z - b[1]); return Math.max(p, q) + .414 * Math.min(p, q); };
  const heap = [], push = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; } heap[i] = n; }, pop = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
  const best = new Map([[key(a[0], a[1]), 0]]), done = new Set(); push({ x: a[0], z: a[1], g: 0, f: h(a[0], a[1]) });
  while (heap.length && most--) {
    const n = pop(), k = key(n.x, n.z); if (n.x === b[0] && n.z === b[1]) { const out = []; for (let p = n; p; p = p.up) out.unshift([p.x, p.z]); return out; } if (done.has(k)) continue; done.add(k);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const x = n.x + i, z = n.z + j; if (!wide(w, x, z) || i && j && !(wide(w, n.x, z) && wide(w, x, n.z))) continue; const g = n.g + (i && j ? 1.414 : 1), q = key(x, z); if (g < (best.get(q) ?? 1e9)) { best.set(q, g); push({ x, z, g, f: g + h(x, z), up: n }); } }
  } return null;
}
