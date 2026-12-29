// The other schools and colleges of Feni, built in Blender (blender/parts/40_campuses.py): one small file, fetched with the town.
import { pub } from './pub.js';
import * as THREE from 'three';
const BASE = import.meta.env.BASE_URL, inside = (P, x, z) => { let ins = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[j + 1] > z) !== (P[i + 1] > z) && x < (P[i] - P[j]) * (z - P[j + 1]) / (P[i + 1] - P[j + 1]) + P[j]) ins = !ins; return ins; };
const near = (P, x, z, r) => { for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const u = P[i] - P[j], v = P[i + 1] - P[j + 1], k = Math.max(0, Math.min(1, ((x - P[j]) * u + (z - P[j + 1]) * v) / (u * u + v * v || 1))); if (Math.hypot(x - P[j] - u * k, z - P[j + 1] - v * k) < r) return true; } return false; };

export function buildCampuses(world, scene) {
  const group = new THREE.Group(), mats = {}; group.visible = false; scene.add(group); let list = null, asked = false, lost = 0, raw, at;
  async function load() { raw = new Uint8Array(await new Response((await fetch(pub('campuses.dat'))).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); const n = new DataView(raw.buffer).getUint32(0, true); at = 4 + n; list = JSON.parse(new TextDecoder().decode(raw.subarray(4, at))).list; }
  // The file keeps steps between neighbours, low bytes first: added up again here.
  const get = ([o, l], T, k) => { const w = T.BYTES_PER_ELEMENT, b = raw.subarray(at + o, at + o + l * w), out = new T(l); for (let i = 0; i < l; i++) { let v = b[i]; if (w > 1) v |= b[l + i] << 8; if (w > 2) v |= b[2 * l + i] << 16 | b[3 * l + i] << 24; out[i] = i < k ? v : out[i - k] + v; } return out; };
  function raise(c) { c.g = new THREE.Group(); c.g.position.set(c.o[0], 0, c.o[1]); for (const g of c.groups) { const p = get(g.pos, Int16Array, 3), P = new Float32Array(p.length), u = get(g.uv, Int16Array, 2), U = new Float32Array(u.length), rgb = get(g.col, Uint8Array, 3), C = new Uint8Array(g.n * 4); for (let i = 0; i < p.length; i++) P[i] = p[i] / 100; for (let i = 0; i < u.length; i++) U[i] = u[i] / g.us; for (let i = 0; i < g.n; i++) { C[i * 4] = rgb[i * 3]; C[i * 4 + 1] = rgb[i * 3 + 1]; C[i * 4 + 2] = rgb[i * 3 + 2]; C[i * 4 + 3] = 255; }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('uv', new THREE.BufferAttribute(U, 2)); b.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); b.setIndex(new THREE.BufferAttribute(get(g.idx, g.wide ? Uint32Array : Uint16Array, 3), 1)); b.computeBoundingSphere(); const m = new THREE.Mesh(b, mats[g.tex] ??= world.paint(g.tex)); m.receiveShadow = true; c.g.add(m); } c.g.updateMatrixWorld(true); group.add(c.g); }
  const campus = { group, get ready() { return !!list; }, get list() { return list; }, busy: false,
    step(on, x, z, far) { group.visible = on && !!list; if (!on) return; if (!list) { if (!asked && performance.now() > lost) { asked = true; load().catch(e => { asked = false; lost = performance.now() + 2e4; console.warn('campuses', e); }); } return; }
      let job = null, best = 1e9; for (const c of list) { const d = Math.hypot(c.o[0] - x, c.o[1] - z) - 60; if (d < far && !c.g && d < best) { best = d; job = c; } if (c.g) { c.g.visible = d < far; const s = d < 160; if (s !== c.s) { c.s = s; for (const m of c.g.children) m.castShadow = s; } } } if (job) raise(job); campus.busy = !!job; },
    solid(x, z, r = .28) { if (list) for (const c of list) if (Math.abs(x - c.o[0]) < 160 && Math.abs(z - c.o[1]) < 160) for (const P of c.solid) if (inside(P, x, z) || near(P, x, z, r)) return true; return false; },
    raised(x, z) { if (list) for (const c of list) if (Math.abs(x - c.o[0]) < 160 && Math.abs(z - c.o[1]) < 160) for (const P of c.floor) if (inside(P, x, z)) return true; return false; } };
  const { blocked, ground } = world; world.blocked = (x, z) => blocked(x, z) || campus.solid(x, z); world.ground = (x, z) => campus.raised(x, z) ? .36 : ground(x, z);
  return campus;
}
