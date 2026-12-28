// The administrative building from the inside: three floors, their rooms, doors, furniture and the stair, for whoever walks there.
// Local metres: a along the front from the left end, o outward from the front (rooms are at negative o). Matches blender/parts/04_admin.py.
import * as THREE from 'three';
import { buildRoom } from './plays/room.js';
import { slide } from './plays/slide.js';
export const FH = 3.5, FL = .465, BEAR = 80.57, AD = (a, o, y = 0) => [54.1 + .9865 * a + .1638 * o, y, -53.4 - .1638 * a + .9865 * o], inv = (x, z) => { const u = x - 54.1, v = z + 53.4; return [.9865 * u - .1638 * v, .1638 * u + .9865 * v]; };
const L = 26.863, W = L / 7, F = -2.5, B = -12.18, M = (F + B) / 2, room = (lv, i, j, kind, name) => { const a0 = Math.max(.3, i * W + .08), a1 = Math.min(L - .3, j * W - .08), doors = []; for (let k = i; k < j; k++) doors.push([(k + .5) * W - .9, 1.04]); return { lv, a0, a1, kind, name, doors }; };
export const ROOMS = [{ lv: 0, a0: 1.355, a1: 13.955, kind: 'long', name: 'শ্রেণিকক্ষ ১', doors: [[2.78, 1.05], [12.53, 1.05]] }, room(0, 5, 7, 'class', 'শ্রেণিকক্ষ ২'), room(1, 0, 2, 'class', 'শ্রেণিকক্ষ ৩'), room(1, 2, 4, 'teachers', 'শিক্ষক কক্ষ'), room(1, 5, 7, 'head', 'প্রধান শিক্ষক'), room(2, 0, 2, 'class', 'শ্রেণিকক্ষ ৪'), room(2, 2, 4, 'class', 'শ্রেণিকক্ষ ৫'), room(2, 5, 7, 'class', 'শ্রেণিকক্ষ ৬')];
export const STAIR = { a0: 15.5, m: 17.25, a1: 19, top: -4.4, land: -7.4, back: -9.2 }, GATE = [15.6, 18.95];
// The benches of a class made in Blender: [middle of the seat along a, middle along o], the pupils look towards +a, the teacher's board is at a1.
export const seatsOf = r => { const out = []; const rows = Math.floor((r.a1 - r.a0 - 2.95) / .98) + 1; for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) for (const s of [-.6, 0, .6]) out.push({ a: r.a0 + .42 + i * .98, o: M - 2.75 + j * 2.75 + s, i, j, n: out.length }); return out; };
// What stands in the way on each floor: [a0, a1, o0, o1, full height or not].
const solid = [0, 1, 2].map(lv => {
  const R = [[-2, .28, -14, 2, 1], [L - .28, L + 2, -14, 2, 1], [-2, L + 2, -14, -12.05, 1]], rail = (a, b) => R.push([a, b, -.22, .06, 0]);
  if (lv) rail(-1, L + 1); else { rail(-1, GATE[0]); rail(GATE[1], L + 1); }
  const doors = ROOMS.filter(r => r.lv === lv).flatMap(r => r.doors).sort((p, q) => p[0] - q[0]); let a = -1; for (const [c, w] of doors.filter(d => d[0] < 15)) { R.push([a, c - w / 2, -2.56, -2.3, 1]); a = c + w / 2; } R.push([a, STAIR.a0, -2.56, -2.3, 1]); a = STAIR.a1; for (const [c, w] of doors.filter(d => d[0] > 15)) { R.push([a, c - w / 2, -2.56, -2.3, 1]); a = c + w / 2; } R.push([a, L + 1, -2.56, -2.3, 1]);
  const rs = ROOMS.filter(r => r.lv === lv); rs.forEach((r, i) => { const n = rs[i + 1]; if (n && r.a1 < 15 && n.a0 < 15.4) R.push([r.a1, n.a0, -12.2, -2.4, 1]); });
  R.push([rs.filter(r => r.a1 < 15.4).at(-1).a1, STAIR.a0, -12.2, -2.35, 1], [STAIR.a1, rs.at(-1).a0, -12.2, -2.35, 1], [STAIR.a0, STAIR.a1, -12.2, STAIR.back, 1], [STAIR.m - .1, STAIR.m + .1, STAIR.land, STAIR.top + .08, 0]);
  // The store door under the stairs, and the rail where no flight goes on upwards.
  if (!lv) R.push([STAIR.m, STAIR.a1, STAIR.back, STAIR.top + .12, 1]); if (lv === 2) R.push([STAIR.a0, STAIR.m, STAIR.top - .1, STAIR.top + .1, 0]);
  for (const r of rs) {
    if (r.kind === 'class') { const rows = Math.floor((r.a1 - r.a0 - 2.95) / .98) + 1; for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) { const x = r.a0 + .45 + i * .98, o = M - 2.75 + j * 2.75; R.push([x - .16, x + .68, o - 1, o + 1, 0]); } R.push([r.a1 - 1.35, r.a1 - .75, M - .7, M + .7, 0]); }
    if (r.kind === 'teachers') R.push([r.a0 + 1.1, r.a1 - 1.1, M - 1.63, M + .73, 0], [r.a0, r.a0 + .5, B + .35, B + 3.2, 1], [r.a1 - .4, r.a1, B + .38, B + 3.2, 1], [r.a1 - .62, r.a1, F - 1.5, F - .75, 0]);
    if (r.kind === 'head') R.push([r.a1 - 2.5, r.a1 - .5, M - 1.25, M + .85, 0], [r.a1 - 4.45, r.a1 - 2.9, M - 1.6, M + 1.25, 0], [r.a0, r.a0 + .5, B + .4, B + 2.35, 1], [r.a0, r.a0 + .44, M - .6, M + 1.4, 1], [r.a0 + 1.6, r.a0 + 2.7, F - 1.35, F - .75, 0]);
  }
  return R;
});
let long = null;
// Whether someone r wide fits at (a, o) on a floor. st: the flight pair one is on, or null.
export function fits(a, o, lv, r = .21, st = null) {
  if (st !== null) return a > STAIR.a0 + r && a < STAIR.a1 - r && o > STAIR.back + r && !(Math.abs(a - STAIR.m) < .1 + r && o > STAIR.land - r * .5);
  for (const q of solid[lv]) if (a > q[0] - r && a < q[1] + r && o > q[2] - r && o < q[3] + r) return false;
  if (lv === 0 && a > 1.355 && a < 13.955 && o < -2.56 - r) return !long || long.free(-7.25 - o, a - 1.355, r); return true;
}
// Whether a straight look from one place to another on the same floor is free of walls; low: also free of rails and benches.
export function sees(a0, o0, a1, o1, lv, low = false) { const n = Math.ceil(Math.hypot(a1 - a0, o1 - o0) / .12); for (let i = 1; i < n; i++) { const a = a0 + (a1 - a0) * i / n, o = o0 + (o1 - o0) * i / n; for (const q of solid[lv]) if ((q[4] || low) && a > q[0] && a < q[1] && o > q[2] && o < q[3]) return false; } return true; }
export const yOf = p => { if (p.st === null || p.st === undefined) { const r = ROOMS.find(r => r.kind === 'class' && r.lv === p.lv && p.a > r.a1 - 1.5 && p.a < r.a1 && p.o < F - 1.1 && p.o > B + .5); return FL + p.lv * FH + (r ? .13 : 0); } const k = Math.min(1, Math.max(0, (STAIR.top - p.o) / 3)), z = FL + p.st * FH; return p.o < STAIR.land ? z + FH / 2 : p.a < STAIR.m ? z + k * FH / 2 : z + FH - k * FH / 2; };
export const roomAt = p => p.st != null ? null : ROOMS.find(r => r.lv === p.lv && p.a > r.a0 && p.a < r.a1 && p.o < -2.4) || null;
// Moves p = {a, o, lv, st} by a step, sliding along what is in the way. Returns false when it could not move at all.
export function go(p, da, dO, r = .21) {
  const one = (a, o) => {
    if (p.st == null && o < STAIR.top && p.o >= STAIR.top && a > STAIR.a0 && a < STAIR.a1) { const up = a < STAIR.m, st = up ? p.lv : p.lv - 1; if (st < 0 || st > 1 || !fits(a, o, p.lv, r, st)) return false; p.st = st; }
    else if (p.st != null && o >= STAIR.top) { p.lv = a < STAIR.m ? p.st : p.st + 1; p.st = null; if (!fits(a, o, p.lv, r)) { p.st = a < STAIR.m ? p.lv : p.lv - 1; return false; } }
    else if (!fits(a, o, p.lv, r, p.st)) return false; p.a = a; p.o = o; return true;
  }; return one(p.a + da, p.o + dO) || one(p.a + da, p.o) || one(p.a, p.o + dO);
}
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// The long ground-floor class with its writable board, name plates over the doors, and the papers on the boards of the two offices.
export function furnish(scene, low) {
  if (long) return long; long = buildRoom(scene, low, true); long.root.position.set(...AD(1.355, -7.25, .46)); long.root.rotation.y = Math.atan2(.9865, -.1638); long.root.scale.y = .945; long.show(true);
  const g = new THREE.Group(); g.position.set(...AD(0, 0)); g.rotation.y = Math.atan2(.1638, .9865); scene.add(g);
  const put = (t, w, h, a, o, y, turn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); m.position.set(a, y, o); m.rotation.y = turn; g.add(m); };
  for (const r of ROOMS) put(canvas(512, 112, (c, w, h) => { c.fillStyle = '#1f4d36'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e9e4d2'; c.lineWidth = 4; c.strokeRect(7, 7, w - 14, h - 14); c.fillStyle = '#f4f0e2'; c.textAlign = 'center'; c.font = '56px "Tiro Bangla"'; c.fillText(r.name, w / 2, 76); }), .96, .21, r.doors[0][0], -2.255, FL + r.lv * FH + 2.42, 0);
  const T = ROOMS[3], H = ROOMS[4], z = FL + FH;
  put(canvas(768, 292, (c, w, h) => { c.fillStyle = '#f1ecda'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b2621'; c.textAlign = 'center'; c.font = '34px "Tiro Bangla"'; c.fillText('ক্লাস রুটিন', w / 2, 40); c.font = '20px "Anek Bangla Variable"'; const D = ['', 'শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ'], S = ['বাংলা', 'গণিত', 'ইংরেজি', 'ভূগোল', 'বিজ্ঞান', 'ধর্ম', 'ইতিহাস', 'কৃষি']; c.strokeStyle = '#8b8371'; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const x = 12 + i * 106, y = 56 + j * 32; c.strokeRect(x, y, 106, 32); c.fillText(j ? i ? S[(i * 3 + j * 5) % 8] : ['', 'ষষ্ঠ', 'সপ্তম', 'অষ্টম', 'নবম', 'দশম', 'বিরতি'][j] : D[i], x + 53, y + 23); } }), 2.38, .9, T.a0 + .047, M + 1.35, z + 1.66, Math.PI / 2);
  put(canvas(512, 72, (c, w, h) => { c.fillStyle = '#4a2f1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f0d58a'; c.textAlign = 'center'; c.font = '46px "Tiro Bangla"'; c.fillText('প্রধান শিক্ষক', w / 2, 52); }), .68, .096, H.a1 - 2.327, M - .2, z + .85, -Math.PI / 2);
  put(canvas(768, 398, (c, w, h) => { c.fillStyle = '#2b2118'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2bf62'; c.textAlign = 'center'; c.font = '46px "Tiro Bangla"'; c.fillText('কৃতী শিক্ষার্থী', w / 2, 60); c.font = '26px "Anek Bangla Variable"'; c.fillText('সাল                    নাম                    ফল', w / 2, 104); c.strokeStyle = 'rgba(226,191,98,.45)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(40, 130 + i * 29); c.lineTo(w - 40, 130 + i * 29); c.stroke(); } }), 1.74, .9, H.a1 - .067, M + 1.95, z + 2.075, -Math.PI / 2);
  for (const [i, t, l] of [[1, 'গণিত', 'ক² + খ² = ?'], [2, 'ইংরেজি', 'Tense'], [5, 'বিজ্ঞান', 'আলোর প্রতিফলন'], [6, 'ভূগোল', 'বাংলাদেশের নদনদী'], [7, 'ধর্ম', 'সততা']]) { const r = ROOMS[i]; put(canvas(1024, 340, (c, w, h) => { c.fillStyle = '#1d2422'; c.fillRect(0, 0, w, h); c.fillStyle = '#f0efe6'; c.textAlign = 'center'; c.font = '70px "Tiro Bangla"'; c.fillText(t, w / 2, 92); c.font = '52px "Tiro Bangla"'; c.fillText(l, w / 2, 190); }), 3.7, 1.2, r.a1 - .078, M, FL + r.lv * FH + 1.53, -Math.PI / 2); }
  return long;
}
export const theLong = () => long;
// How far inside the light has to come up, 0 to 1: rooms are darker than the verandah.
export const dim = p => !p ? 0 : p.st != null ? .75 : Math.min(1, Math.max(.12, (-p.o - .6) / 3));

// ---- one who walks both outside and in. m = {x, z, y, f, v, p}; p is the place inside (a, o, lv, st) or null outside.
export const enter = (a, o, lv) => { const p = { a, o, lv, st: null }, [x, , z] = AD(a, o); return { p, x, z, y: yOf(p) }; };
export function tread(m, world, dx, dz, dt, r = .21) {
  let ok = true; if (m.p) { ok = go(m.p, .9865 * dx - .1638 * dz, .1638 * dx + .9865 * dz, r); const [x, , z] = AD(m.p.a, m.p.o); m.x = x; m.z = z; if (m.p.lv === 0 && m.p.st == null && m.p.o > .45) m.p = null; }
  else { const nx = m.x + dx, nz = m.z + dz, [a, o] = inv(nx, nz); if (a > GATE[0] + r && a < GATE[1] - r && o < .45 && o > -.6) { m.p = { a, o, lv: 0, st: null }; m.x = nx; m.z = nz; } else { const q = slide((x, z) => world.blocked(x, z), m.x, m.z, dx, dz, m); if (q) { m.x = q[0]; m.z = q[1]; } else ok = false; } }
  const y = m.p ? yOf(m.p) : world.ground(m.x, m.z); m.y = m.y === undefined || Math.abs(y - m.y) > 1.4 ? y : m.y + (y - m.y) * Math.min(1, dt * 13); return ok;
}
// How far back a camera can stand from someone inside before a wall is in the way; dx, dz: the way back, one metre long.
export function back(m, dx, dz, far) {
  const da = .9865 * dx - .1638 * dz, dO = .1638 * dx + .9865 * dz, p = m.p; for (let d = .15; d <= far; d += .1) { const a = p.a + da * d, o = p.o + dO * d;
    if (p.st != null) { if (a < STAIR.a0 + .15 || a > STAIR.a1 - .15 || o < STAIR.back + .15 || Math.abs(a - STAIR.m) < .2 && o < STAIR.top || o > -.4) return Math.max(.1, d - .15); }
    else { if (o > -.15) { if (p.lv || p.a > GATE[0] + .3 && p.a < GATE[1] - .3) return far; return Math.max(.1, d - .15); } if (o < STAIR.top && a > STAIR.a0 && a < STAIR.a1 && p.o > STAIR.top) return Math.max(.1, d - .1); for (const q of solid[p.lv]) if (q[4] && a > q[0] - .14 && a < q[1] + .14 && o > q[2] - .14 && o < q[3] + .14) return Math.max(.1, d - .15); if (p.lv === 0 && o < -2.4 && a > 1.2 && a < 14.1 && (a < 1.5 || a > 13.8 || o < -11.7)) return Math.max(.1, d - .15); } } return far;
}
export const roof = m => m.p.st != null ? m.y + 2.35 : FL + m.p.lv * FH + 2.98;
