// A long full beard without a moustache: many thin locks that grow from the jaw, cheeks and chin of the face itself and fall to a rounded point on the chest.
// S: scale of the stored positions; g: the geometry of the man; hairK: the kind numbers of his own hair. Gives lists to add to the panjabi mesh.
export function beard(g, S, hairK, count = 1000) {
  const P = g.attributes.position, K = g.attributes.aK, N = g.attributes.normal, I = g.index.array; let seed = 11; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  const cl = v => Math.min(1, Math.max(0, v)), at = i => [P.getX(i) * S, P.getY(i) * S, P.getZ(i) * S], nor = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Where hair grows: below a line from the ear to the corner of the mouth, not on the lips and nothing above them.
  const grows = ([x, y, z]) => { const a = Math.abs(x); if (y < 1.484 || y > 1.612 || z > -.026) return false; if (a < .036 && y > 1.523) return false; if (z > -.036 && y > 1.53) return false; return y < 1.527 + Math.max(0, z + .132) * .86 || a > .06 && z > -.068 && z < -.04 && y < 1.61; };
  const tri = [], cum = []; let sum = 0;
  for (let i = 0; i < I.length; i += 3) { const q = [I[i], I[i + 1], I[i + 2]]; if (q.some(v => Math.round(K.getX(v)) !== 0 || Math.round(K.getY(v)) !== 1)) continue; const v = q.map(at); if (!v.some(grows)) continue; const e = cross(v[1].map((b, j) => b - v[0][j]), v[2].map((b, j) => b - v[0][j])); sum += Math.hypot(...e); tri.push([v, q]); cum.push(sum); }
  const out = { pos: [], nor: [], idx: [], uv: [], jj: [], ww: [], kind: [] }, R = 7;
  for (let made = 0, tries = 0; made < count && tries < count * 8; tries++) {
    const s = rnd() * sum, [v, q] = tri[cum.findIndex(c => c >= s)]; let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const c = 1 - a - b, p = [0, 1, 2].map(j => v[0][j] * c + v[1][j] * a + v[2][j] * b); if (!grows(p)) continue;
    let n = nor([0, 1, 2].map(j => { const f = [N.getX, N.getY, N.getZ][j]; return f.call(N, q[0]) * c + f.call(N, q[1]) * a + f.call(N, q[2]) * b; })); const ax = Math.abs(p[0]);
    const low = cl((1.572 - p[1]) / .05), end = 1.314 + Math.pow(ax / .066, 2) * .08 + rnd(-.018, .034), len = .034 + (Math.max(.05, p[1] - end) - .034) * low * low, y2 = p[1] - len;
    let tip = [p[0] * (1 - .34 * low * cl(len / .16)) + rnd(-.011, .011), y2, p[2] * .62 - .063 + rnd(-.008, .008)]; if (low < .6) tip[2] = p[2] - .012 + rnd(-.006, .006);
    const keep = y => -.098 - Math.max(0, 1.45 - y) * .36;   // clear of the collar and the chest
    const mid = [p[0] + n[0] * .016 + (tip[0] - p[0]) * .3, p[1] - len * .42, p[2] + n[2] * .016 + (tip[2] - p[2]) * .35], w = rnd(.0042, .0078) * (len < .06 ? .7 : 1), twist = rnd(-.6, .6), u0 = rnd(.4, .6), wave = rnd(-1, 1) * .004, o = out.pos.length / 3; let last = p;
    for (let r = 0; r < R; r++) { const t = r / (R - 1), m = 1 - t, c0 = m * m, c1 = 2 * m * t, c2 = t * t, x = [0, 1, 2].map(j => p[j] * c0 + mid[j] * c1 + tip[j] * c2); x[0] += wave * Math.sin(t * 7 + u0 * 40) * t; if (x[1] < 1.47) x[2] = Math.min(x[2], keep(x[1]) + (hash(made) - .5) * .012); if (!r) x[0] -= n[0] * .003, x[1] -= n[1] * .003, x[2] -= n[2] * .003;
      const tan = r ? nor(x.map((k, j) => k - last[j])) : nor([0, 1, 2].map(j => mid[j] - p[j])); last = x; const f = nor([x[0] * 1.5, -.02, x[2] + .055]), sd = nor(cross(tan, f)), side = nor(sd.map((k, j) => k + f[j] * twist)), W = w * (t < .15 ? .7 + t * 2 : t < .6 ? 1 : 1 - Math.pow((t - .6) / .4, 1.6) * .93);
      for (const e of [-1, 1]) { out.pos.push(...x.map((k, j) => k + side[j] * W * e)); out.nor.push(...nor(f.map((k, j) => k + side[j] * e * .55 + tan[j] * (hash(made * 3) - .5) * .5))); out.uv.push(u0 + e * .009, .33 - t * .27); const l = cl((1.475 - x[1]) / .13) * .45; out.jj.push(5, 3, 0, 0); out.ww.push(1 - l, l, 0, 0); out.kind.push(...hairK); } }
    for (let r = 0; r < R - 1; r++) { const k = o + r * 2; out.idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } made++;
  }
  // Eyebrows: short hairs along an arc above each eye, lying outwards.
  const face = []; for (const f of brow(I, K)) { const v = f.map(at); if (v.every(p => p[1] > 1.575 && p[1] < 1.68 && p[2] < -.06)) face.push(v); }
  const front = (x, y) => { for (const [a, b, c] of face) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u > -.01 && w > -.01 && u + w < 1.01) return u * a[2] + w * b[2] + (1 - u - w) * c[2]; } return null; };
  for (const e of [-1, 1]) for (let i = 0; i < 90; i++) { const t = rnd(), ax = .0135 + t * .036, arc = 1.6215 + .0065 * Math.sin(Math.min(1, t * 1.15) * 2.35), y = arc + rnd(-.0026, .0026) * (1 - t * .6), l = rnd(.006, .01), up = .55 * (1 - t) - .35 * t, X = [ax * e, (ax + l * .85) * e], Y = [y, y + l * up * .7], z0 = front(X[0], Y[0]), z1 = front(X[1], Y[1]); if (z0 === null || z1 === null) continue; const o = out.pos.length / 3, w = .0011;
    out.pos.push(X[0], Y[0] - w, z0 - .0012, X[0], Y[0] + w, z0 - .0012, X[1], Y[1], z1 - .0016); for (let j = 0; j < 3; j++) { out.nor.push(...nor([e * .25, .1, -1])); out.uv.push(.5 + j * .004, .2); out.jj.push(5, 0, 0, 0); out.ww.push(1, 0, 0, 0); out.kind.push(...hairK); } out.idx.push(o, o + 1, o + 2); }
  return out;
}
function* brow(I, K) { for (let i = 0; i < I.length; i += 3) { const q = [I[i], I[i + 1], I[i + 2]]; if (q.every(v => Math.round(K.getX(v)) === 0 && Math.round(K.getY(v)) === 1)) yield q; } }
const hash = i => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
