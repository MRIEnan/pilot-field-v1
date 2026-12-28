// The pen fight itself: flat sticks sliding on a bench, no drawing. Same start and same flick always give the same end, so a live game only has to send the flick.
export const T = { x: .27, z0: 1.72, z1: 2.66, y: .74 }, L = .178, R = .0072, G = 9.8, MU = .3, DT = 1 / 480;
export const PENS = [['নীল বলপেন', 1, '#f2f1ec', '#1f49b5', 'মাঝারি, সোজা চলে'], ['লাল জেল', 1.25, '#b3262b', '#7d1418', 'একটু ভারী, কম ঘোরে'], ['কালো মোটা', 1.6, '#454b5a', '#14161b', 'ভারী, সরানো কঠিন'], ['সবুজ সরু', .8, '#2f8a57', '#e9e7dc', 'হালকা, জোরে ছোটে']];
export const pen = (kind, x, z, a) => ({ kind, m: PENS[kind][1], x, z, a, vx: 0, vz: 0, w: 0, out: false });
const seats = { 2: [[0, 2.42], [0, 1.95]], 3: [[0, 2.45], [-.13, 1.93], [.13, 1.93]], 4: [[0, 2.47], [-.15, 2.18], [0, 1.9], [.15, 2.18]] };
export const lay = (kinds, rnd = Math.random) => kinds.map((k, i) => pen(k, seats[kinds.length][i][0], seats[kinds.length][i][1], (rnd() - .5) * .7 + (kinds.length === 4 && i % 2 ? Math.PI / 2 : 0)));
const on = p => Math.abs(p.x) < T.x && p.z > T.z0 && p.z < T.z1;
function hit(A, B, ax, az, bx, bz) { let nx = ax - bx, nz = az - bz, d = Math.hypot(nx, nz); if (d >= 2 * R) return 0; if (d < 1e-6) { nx = A.x - B.x; nz = A.z - B.z; d = Math.hypot(nx, nz) || 1; nx /= d; nz /= d; d = 0; } else { nx /= d; nz /= d; }
  const ia = 1 / A.m, ib = 1 / B.m, Ia = 12 / (A.m * L * L), Ib = 12 / (B.m * L * L), k = (2 * R - d) / (ia + ib); A.x += nx * k * ia; A.z += nz * k * ia; B.x -= nx * k * ib; B.z -= nz * k * ib;
  const rx = ax - A.x, rz = az - A.z, sx = bx - B.x, sz = bz - B.z, ux = A.vx - A.w * rz - B.vx + B.w * sz, uz = A.vz + A.w * rx - B.vz - B.w * sx, vn = ux * nx + uz * nz; if (vn > 0) return 0;
  const ca = rx * nz - rz * nx, cb = sx * nz - sz * nx, j = -(1.5) * vn / (ia + ib + ca * ca * Ia + cb * cb * Ib); A.vx += nx * j * ia; A.vz += nz * j * ia; A.w += ca * j * Ia; B.vx -= nx * j * ib; B.vz -= nz * j * ib; B.w -= cb * j * Ib; return -vn; }
const near = (p, x, z) => { const c = Math.cos(p.a), s = Math.sin(p.a), t = Math.max(-L / 2, Math.min(L / 2, (x - p.x) * c + (z - p.z) * s)); return [p.x + c * t, p.z + s * t]; };
// One small step. Returns how hard the hardest knock was.
export function step(P) { let knock = 0;
  for (const p of P) { if (p.out) continue; const c = Math.cos(p.a), s = Math.sin(p.a); let fx = 0, fz = 0, tq = 0; for (let i = -2; i <= 2; i++) { const r = i * L / 5, rx = c * r, rz = s * r, vx = p.vx - p.w * rz, vz = p.vz + p.w * rx, v = Math.hypot(vx, vz), f = MU * G / 5 / (v + .012); fx -= vx * f; fz -= vz * f; tq -= (rx * vz - rz * vx) * f; }
    p.vx += fx * DT; p.vz += fz * DT; p.w += tq * 12 / (L * L) * DT; p.x += p.vx * DT; p.z += p.vz * DT; p.a += p.w * DT; if (!on(p)) p.out = true; }
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const A = P[i], B = P[j]; if (A.out || B.out || Math.hypot(A.x - B.x, A.z - B.z) > L + 2 * R) continue; for (const e of [-1, 1]) { let x = A.x + e * Math.cos(A.a) * L / 2, z = A.z + e * Math.sin(A.a) * L / 2, q = near(B, x, z); knock = Math.max(knock, hit(A, B, x, z, q[0], q[1])); x = B.x + e * Math.cos(B.a) * L / 2; z = B.z + e * Math.sin(B.a) * L / 2; q = near(A, x, z); knock = Math.max(knock, hit(A, B, q[0], q[1], x, z)); } }
  return knock; }
export const still = P => P.every(p => p.out || Math.hypot(p.vx, p.vz) < .012 && Math.abs(p.w) < .15);
// at: where on the pen it is touched (-.5 to .5), dir: angle of the flick, pow: 0 to 1.
export function flick(p, { at, dir, pow }) { const v = 2.2 * pow * p.m ** -.4, dx = Math.cos(dir), dz = Math.sin(dir), r = at * L; p.vx += dx * v; p.vz += dz * v; p.w += .3 * v * r * (Math.cos(p.a) * dz - Math.sin(p.a) * dx) * 12 / (L * L); }
export const run = (P, max = 2400) => { for (let i = 0; i < max; i++) { step(P); if (i > 20 && i % 8 === 0 && still(P)) break; } return P; };
const edge = p => p.out ? -.1 : Math.min(T.x - Math.abs(p.x), p.z - T.z0, T.z1 - p.z);
// A classmate looks at several flicks in the head, takes a good one, and the finger is never quite steady.
export function think(P, me, tries = 46, shake = 2.4, rnd = Math.random) { let best = null, top = -99; const foes = P.filter((p, i) => i !== me && !p.out); for (let i = 0; i < tries; i++) { const f = foes[i % foes.length], t = (rnd() - .5) * L * .8, dir = Math.atan2(f.z + Math.sin(f.a) * t - P[me].z, f.x + Math.cos(f.a) * t - P[me].x), s = { at: (rnd() - .5) * .5, dir, pow: .4 + .6 * rnd() }, Q = P.map(p => ({ ...p })); flick(Q[me], s); run(Q, 1100); let v = Q[me].out ? -2.4 : 2 * Math.min(.15, edge(Q[me])); Q.forEach((q, k) => { if (k !== me && !P[k].out) v += q.out ? 1.5 : -1.2 * edge(q); }); if (v > top) { top = v; best = s; } } return { at: best.at, dir: best.dir + (rnd() - .5) * .13 * shake, pow: Math.min(1, best.pow * (1 + (rnd() - .5) * .22 * shake)) }; }
