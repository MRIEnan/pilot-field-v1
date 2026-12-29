// Sir on the Honda: a panjabi to below the knee, a white cap and a long beard without a moustache, added to the body, face and shirt already on the site. Nothing extra to download.
import * as THREE from 'three'; import { beard } from './beard.js';
const S = 2.048;
function panjabi(crowd, scene) {
  const base = crowd.men.sir_long, g0 = base.lod[0].geometry, P = g0.attributes.position, K = g0.attributes.aK, Jt = g0.attributes.aJ, Wt = g0.attributes.aW, U = g0.attributes.uv, cloth = [], head = [];
  for (let i = 0; i < P.count; i++) { const k = Math.round(K.getX(i)), p = [P.getX(i) * S, P.getY(i) * S, P.getZ(i) * S, i]; if (k === 1 && Math.abs(p[0]) < .24 && p[1] > .4 && p[1] < 1.2) cloth.push(p); if ((k === 3 || k === 0) && p[1] > 1.58) head.push(p); }
  // Farthest point of a slice in every direction from its middle, smoothed.
  const ring = (L, y, h, cz, N) => { let r = Array(N).fill(0); for (const [x, py, z] of L) if (Math.abs(py - y) < h) { const a = Math.atan2(z - cz, x), d = Math.hypot(x, z - cz); for (let i = 0; i < N; i++) r[i] = Math.max(r[i], d * Math.cos(Math.min(1.5, Math.abs(((a - i / N * 2 * Math.PI + 9 * Math.PI) % (2 * Math.PI)) - Math.PI)))); } for (let n = 0; n < 2; n++) r = r.map((v, i) => (r[(i + N - 1) % N] + 2 * v + r[(i + 1) % N]) / 4); return r; };
  const pos = [], idx = [], jj = [], ww = [], kind = [], uv = [], sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // plain shirt cloth from the middle of the back, so that the skirt has the very colour of the shirt
  let at = 0, best = 9; for (const [x, y, z, i] of cloth) if (z > 0) { const d = Math.hypot(x, y - 1.12); if (d < best) { best = d; at = i; } }
  const cu = [U.getX(at), U.getY(at)], lay = K.getY(at);
  const near = (x, y, z) => { let b = 9, n = 0; for (const p of cloth) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2; if (d < b) { b = d; n = p[3]; } } return n; };
  const sheet = (rows, N) => { const o = pos.length / 3 - rows * N; for (let r = 0; r < rows - 1; r++) for (let i = 0; i < N; i++) { const a = o + r * N + i, b = o + r * N + (i + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); } };
  { const N = 48, R = 17, top = 1.13, bot = .43, cz = -.02; let was = null;
    for (let r = 0; r < R; r++) { const t = r / (R - 1), y = top + (bot - top) * t, q = ring(cloth, Math.max(y, .6), .035, cz, N).map((v, i) => Math.max(v, was && y < 1.02 ? was[i] : 0)); was = q; const flare = Math.max(0, .95 - y);
      for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, side = Math.abs(Math.cos(a)), d = q[i] - .006 + .02 * sm(1.13, 1.05, y) + .008 * sm(1.04, .96, y) * Math.max(0, Math.sin(a)) + flare * .1 + (flare * .06 + .0035 * sm(1.1, .95, y)) * Math.sin(a * 9 + .7 + 1.5 * Math.sin(a * 2)) * (1 - .4 * side), x = Math.cos(a) * d, z = cz + Math.sin(a) * d; pos.push(x, y, z); uv.push(...cu); kind.push(1, lay, 0, 0);
        if (y > .99) { const n = near(x, y, z); for (let j = 0; j < 4; j++) { jj.push(Jt.getComponent(n, j)); ww.push(Wt.getComponent(n, j)); } }
        else { const back = sm(-.05, .1, z), leg = sm(.99, .8, y) * (1 - .42 * back), L = sm(.09, -.09, x), c = sm(.56, .4, y) * .45 * (1 - back), v = [1 - leg, leg * L, leg * (1 - L), 0]; if (c > 0) { v[3] = leg * c; v[L > .5 ? 1 : 2] -= leg * c * (L > .5 ? L : 1 - L); const s = v[0] + v[1] + v[2] + v[3]; for (let j = 0; j < 4; j++) v[j] /= s; } jj.push(0, 10, 18, L > .5 ? 11 : 19); ww.push(...v); } } }
    sheet(R, N); }
  { // the cap: straight sides and a low, softly rounded top
    const N = 32, cz = -.045, r0 = ring(head, 1.655, .022, cz, N), rows = [[0, 1.0, .0], [.03, 1.0, 0], [.058, .985, 0], [.072, .93, 0], [.08, .8, 0], [.086, .5, 0], [.089, .02, 0]];
    for (const [h, s] of rows) for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, d = (r0[i] + .007) * s, z = Math.sin(a) * d; pos.push(Math.cos(a) * d, 1.638 + h - z * .16 * (1 - h * 6), cz + z); uv.push(.1, .75); jj.push(5, 0, 0, 0); ww.push(1, 0, 0, 0); kind.push(2, 9, 0, 1); }   // drawn like a sock: plain, in the colour called sock
    sheet(rows.length, N); }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setIndex(idx); f.computeVertexNormals(); const nn = f.attributes.normal; let n = pos.length / 3;
  { let s = 0; for (let i = 0; i < 48; i++) s += nn.getX(i + 96) * pos[(i + 96) * 3]; if (s < 0) for (let i = 0; i < nn.array.length; i++) nn.array[i] *= -1; }
  let hk = 0; while (Math.round(K.getX(hk)) !== 3) hk++; const B = beard(g0, S, [K.getX(hk), K.getY(hk), K.getZ(hk), K.getW(hk)]), n0 = n; pos.push(...B.pos); uv.push(...B.uv); jj.push(...B.jj); ww.push(...B.ww); kind.push(...B.kind); idx.push(...B.idx.map(v => v + n0)); n = pos.length / 3; const nor = [...nn.array, ...B.nor];
  // The shares of the bones must add up to exactly 255: a missing 1 would pull the cloth towards the middle of the map.
  const whole = w => { const s = w.reduce((a, b) => a + b, 0) || 1, r = w.map(v => Math.round(v / s * 255)); r[r.indexOf(Math.max(...r))] += 255 - r.reduce((a, b) => a + b, 0); return r; };
  const more = { position: [Int16Array, i => [...pos.slice(i * 3, i * 3 + 3).map(v => Math.round(v / S * 32767)), 0]], normal: [Int8Array, i => [...nor.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 127)), 0]], uv: [Uint16Array, i => [Math.round(uv[i * 2] * 65535), Math.round(uv[i * 2 + 1] * 65535)]], aJ: [Uint8Array, i => jj.slice(i * 4, i * 4 + 4)], aW: [Uint8Array, i => whole(ww.slice(i * 4, i * 4 + 4))], aK: [Uint8Array, i => kind.slice(i * 4, i * 4 + 4)], aG: [Int16Array, () => [0, 0, 0, 0]], aGn: [Int8Array, () => [0, 0, 0, 0]] };
  const made = new Map(), join = o => { if (!o) return o; if (made.has(o)) return made.get(o); const g = o.geometry, out = new THREE.InstancedBufferGeometry(), m = g.attributes.position.count;
    for (const k in more) { const a = g.attributes[k], z = a.itemSize, A = new more[k][0]((m + n) * z); A.set(a.array.subarray(0, m * z)); for (let i = 0; i < n; i++) A.set(more[k][1](i).slice(0, z), (m + i) * z); out.setAttribute(k, new THREE.BufferAttribute(A, z, a.normalized)); }
    // his face without the painted moustache
    { const k = out.attributes.aK; for (let i = 0; i < m; i++) if (Math.round(k.getX(i)) === 0 && Math.round(k.getY(i)) === 1) k.setY(i, 0); }
    // skin under the shirt goes in a little, or it shows through as dots
    { const p = out.attributes.position, k = out.attributes.aK, q = out.attributes.normal; for (let i = 0; i < m; i++) { const y = p.getY(i) * S, x = Math.abs(p.getX(i) * S); if (Math.round(k.getX(i)) === 0 && Math.round(k.getY(i)) !== 0 && y < 1.41 && y > .95 && x > .05 && x < .25) { const w = -.018 * sm(.05, .08, x) / S; p.setXYZ(i, p.getX(i) + q.getX(i) * w, p.getY(i) + q.getY(i) * w, p.getZ(i) + q.getZ(i) * w); } } }
    // hair under the cap would come through it: pull it in
    { const p = out.attributes.position, k = out.attributes.aK; for (let i = 0; i < m; i++) if (Math.round(k.getX(i)) === 3 && p.getY(i) * S > 1.65) { const y = p.getY(i) * S; p.setXYZ(i, p.getX(i) * .9, Math.min(y, 1.7) / S, (-.045 + (p.getZ(i) * S + .045) * .9) / S); } }
    // the trousers become a plain, loose pajama: thinner where the skirt covers them, wider at the ankle
    { const p = out.attributes.position, k = out.attributes.aK, u = out.attributes.uv, q = out.attributes.normal; let b = 0, d = 9; for (let i = 0; i < m; i++) if (Math.round(k.getX(i)) === 1) { const e = Math.hypot(p.getX(i) * S - .13, p.getY(i) * S - .7, p.getZ(i) * S + .1); if (e < d) { d = e; b = i; } } const u0 = u.getX(b), u1 = u.getY(b);
      for (let i = 0; i < m; i++) if (Math.round(k.getX(i)) === 1) { const y = p.getY(i) * S; if (y > .93 || Math.abs(p.getX(i) * S) > .28) { if (y > .93) { u.setXY(i, cu[0], cu[1]); k.setZ(i, 0); } continue; } const w = (y > .5 ? -.022 : .014 * sm(.46, .3, y)) / S; u.setXY(i, u0, u1); k.setZ(i, 0); p.setXYZ(i, p.getX(i) + q.getX(i) * w, p.getY(i), p.getZ(i) + q.getZ(i) * w); } }
    const I = new Uint32Array(g.index.count + idx.length); I.set(g.index.array); idx.forEach((v, i) => { I[g.index.count + i] = v + m; }); out.setIndex(new THREE.BufferAttribute(I, 1));
    const r = new THREE.InstancedBufferAttribute(new Float32Array(crowd.max), 1); r.setUsage(THREE.DynamicDrawUsage); out.setAttribute('iRow', r); out.instanceCount = 0; const q = new THREE.Mesh(out, o.material); q.customDepthMaterial = o.customDepthMaterial; q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.visible = false; scene.add(q); crowd.list.push(q); made.set(o, q); return q; };
  const men = { ...base, lod: base.lod.map(join), fit: 'long' }; crowd.men.sir_panjabi = men;
  return { face: 'sir', long: true, top: '#f4e9cd', bottom: '#eceae2', sock: '#ffffff', shoe: '#4a3324', skin: '#a06a47', h: 1.05, seed: .7, hair: '#3a3634', _m: men };
}

// Made once and kept; made anew only when the closer shapes of the people have come in.
export function sirOnHonda(crowd, scene) {
  const b = crowd.men.sir_long.lod[0], old = crowd.panjabi; if (old?.b === b) return old.look;
  if (old) for (const o of new Set(old.look._m.lod)) if (o) { scene.remove(o); o.geometry.dispose(); crowd.list = crowd.list.filter(q => q !== o); }
  crowd.panjabi = { b, look: panjabi(crowd, scene) }; return crowd.panjabi.look;
}
