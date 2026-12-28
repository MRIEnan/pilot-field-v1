// A step (dx, dz) from (x, z) that glides along whatever it meets, however the wall is turned, and finds its way round a corner, a post or a notch in a hedge.
// Returns the new place, or null when there is no way. `m` keeps the last few steps and the way being taken; give each walker its own.
const TURN = [.14, .28, .45, .65, .9, 1.2], C = .1, N = 13, W = 2 * N + 1, NEXT = [[1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 0], [-1, 1], [-1, -1]], from = new Int16Array(W * W), line = new Int16Array(W * W);
const along = (blocked, m, x, z, l) => { const w = m.way.pts; let left = l * .85, px = x, pz = z; while (w.length && left > 1e-6) { const [u, v] = w[w.length - 1], d = Math.hypot(u - px, v - pz), k = d > left ? left / d : 1; px += (u - px) * k; pz += (v - pz) * k; left -= d; if (k === 1) w.pop(); } if (w.length && blocked(px, pz)) [px, pz] = w.pop(); if (w.length) m.way.at = [px, pz]; else m.way = null; return [px, pz]; };
// The shortest way from (sx, sz), within a metre and a bit, to a place that lies ahead of (x, z).
function search(blocked, sx, sz, x, z, ux, uz) {
  const fx = ux * C, fz = uz * C, at = (i, j) => [sx + fx * i - fz * j, sz + fz * i + fx * j], need = 2.6 + ((x - sx) * ux + (z - sz) * uz) / C; from.fill(-1); const s0 = N * W + N; from[s0] = s0; line[0] = s0;
  for (let h = 0, n = 1; h < n; h++) { const p = line[h], i = Math.floor(p / W) - N, j = p % W - N; for (const [a, b] of NEXT) { const u = i + a, v = j + b; if (u < -N || u > N || v < -N || v > N) continue; const q = (u + N) * W + v + N; if (from[q] >= 0 || blocked(...at(u, v)) || blocked(...at(i + a / 3, j + b / 3)) || blocked(...at(i + a / 1.5, j + b / 1.5))) continue; from[q] = p; line[n++] = q; if (u >= need) { const pts = []; for (let e = q; e !== s0; e = from[e]) pts.push(at(Math.floor(e / W) - N, e % W - N)); return pts; } } }
  return null;
}
export function slide(blocked, x, z, dx, dz, m = {}) {
  const l = Math.hypot(dx, dz); if (l < 1e-6) return [x, z]; const ux = dx / l, uz = dz / l, w = m.way, T = m.trail ??= [], e = T[T.length - 1];
  if (e && Math.hypot(e[0] - x, e[1] - z) > .6) T.length = 0; if (!e || Math.hypot(e[0] - x, e[1] - z) > .03) { T.push([x, z]); if (T.length > 45) T.shift(); }
  // Once taken, the way is walked to its end while the wish stays much the same: the next plain step would lead straight back into the notch.
  if (w) { if (ux * w.x + uz * w.z > .7 && Math.hypot(x - w.at[0], z - w.at[1]) < .02) return along(blocked, m, x, z, l); m.way = null; }
  if (!blocked(x + dx, z + dz)) return [x + dx, z + dz];
  for (const a of TURN) { const c = Math.cos(a), s = Math.sin(a), k = Math.max(.6, c); for (const g of [1, -1]) { const u = (dx * c - dz * s * g) * k, v = (dz * c + dx * s * g) * k; if (!blocked(x + u, z + v)) return [x + u, z + v]; } }
  // Square on to something. From here, or from a few steps back, look for the way round.
  let far = 0, next = 0; for (let i = T.length - 1; i >= 0; i--) { if (i < T.length - 1) far += Math.hypot(T[i][0] - T[i + 1][0], T[i][1] - T[i + 1][1]); if (far > 1) break; if (far < next) continue; next = far + .2; const pts = search(blocked, T[i][0], T[i][1], x, z, ux, uz); if (pts) { m.way = { pts: [...pts, ...T.slice(i)], x: ux, z: uz, at: [x, z] }; return along(blocked, m, x, z, l); } }
  return null;
}
