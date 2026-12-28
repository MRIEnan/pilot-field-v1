// After-hours on the field: cricket on the middle pitch, and other groups with games of their own in every corner. Everything is a function of time.
import * as THREE from 'three';
import { dress } from './world.js';
import { SKIN, POSE, stand, sit, ready, kick, bearing } from './people.js';
import { GOAL } from './pitch.js';

const D = Math.PI / 180, AX = -10.4, cl = v => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), rnd = s => { const x = Math.sin(s * 78.23 + 1.7) * 43758.5453; return x - Math.floor(x); };
const TOP = ['#e9e9e4', '#c8483a', '#3f6fae', '#e9e9e4', '#d9a93a', '#4f8f6a', '#7a5aa0', '#e9e9e4', '#2f3b52', '#d98a4a'], LEG = ['#2f3644', '#e9e9e4', '#4a4238', '#39465c', '#22262c'];
const player = i => ({ skin: SKIN[Math.floor(rnd(i) * 5)], h: .84 + rnd(i + .4) * .17, seed: rnd(i + .7), top: TOP[Math.floor(rnd(i + .2) * TOP.length)], bottom: LEG[Math.floor(rnd(i + .9) * 5)] });
export const bat = up => POSE({ aL: [mix(.75, 1.5, up), -.12, .5], aR: [mix(.62, 1.7, up), -.2, .6], lL: [.3, .1, .35], lR: [-.12, .12, .3], lean: .42 - .2 * up, nod: -.3, lift: -.05, twist: -.3 * up });
export const bowl = k => POSE({ aR: [mix(-1.2, 3.1, cl(k * 1.6)) - 2.2 * cl(k * 2 - 1), .1, .1], aL: [mix(2.2, -.5, k), .2, .3], lL: [.55, .03, .15], lR: [-.5, .03, .4], lean: .12 + .3 * k, lift: -.06 });
export const crouch = POSE({ aL: [.8, .1, .7], aR: [.8, .1, .7], lL: [1.35, .3, 2.1], lR: [1.35, .3, 2.1], lean: .5, nod: -.4, lift: -.32 });

export function buildGames(crowd, world, scene, go) {
  const box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), dress(new THREE.MeshLambertMaterial()), 60), orb = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), dress(new THREE.MeshLambertMaterial()), 12), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (const o of [box, orb]) { o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.count * 3), 3); o.castShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); }
  const gy = (x, z) => world.ground(x, z);
  const cube = (x, y, z, w, h, d, face, tilt, col) => { m.compose(v.set(x, y, z), q.setFromEuler(e.set(tilt, -face * D, 0, 'YXZ')), s.set(w, h, d)); box.setMatrixAt(box.count, m); box.setColorAt(box.count++, c.set(col)); };
  const ball = (x, y, z, r, col) => { m.makeScale(r, r, r).setPosition(x, y, z); orb.setMatrixAt(orb.count, m); orb.setColorAt(orb.count++, c.set(col)); };
  const put = (w, p, x, z, f) => crowd.draw(w, p, x, gy(x, z), z, f);

  // o: centre, a: axis in degrees, L: between the wickets, F: fielders [along, across], P: seconds from ball to ball, two: a wicket at both ends
  function cricket(id, o, a, L, F, P, two) {
    const ca = Math.cos(a * D), sa = Math.sin(a * D), W = (u, w) => [o[0] + u * ca - w * sa, o[1] + u * sa + w * ca], H = L / 2, men = [...Array(F.length + 5)].map((_, i) => player(id * 40 + i)), run = two ? 9 : 5;
    const hit = n => { const k = Math.floor(rnd(n * 3 + id) * F.length), f = F[k]; return { k, u: f[0] + (rnd(n + .3) - .5) * 5, w: f[1] + (rnd(n + .6) - .5) * 5 }; };
    const stumps = u => { for (let i = -1; i <= 1; i++) { const [x, z] = W(u, i * .1); cube(x, gy(x, z) + .36, z, .035, .72, .035, 0, 0, '#d8b98a'); } };
    return t => {
      t += id * 1.9; const n = Math.floor(t / P), T = t - n * P, h = hit(n), eastward = 90 + a;
      stumps(H); if (two) stumps(-H);
      // bowler runs in from the far end, lets go at 1.7 s and strolls back
      const by = r => { const T = r - Math.floor(r / P) * P; return W(-H + .4 - run * (T < 1.7 ? 1 - T / 1.7 : T < 2.6 ? 0 : cl((T - 2.6) / (P - 2.8))), .7); };
      if (T > 1.5 && T < 2.3) { const [x, z] = by(t); put(men[0], bowl((T - 1.5) / .8), x, z, eastward); } else go(men[0], by, t, stand(t, .3), eastward);
      const [bx, bz] = W(H - 1.1, .35), up = T < 1.9 ? cl((T - 1.2) * 1.6) * .8 : T < 2.4 ? .8 - 1.2 * cl((T - 2.1) / .2) : 0; put(men[1], { ...bat(Math.max(0, up)), grip: [1, 1] }, bx, bz, eastward + 180 + 35);
      { const a = crowd.hold(0).at, b = crowd.hold(1).at, sw = T > 2.1 && T < 2.7 ? mix(1.8, -1.2, cl((T - 2.1) / .15)) : .15 + up * 2.1, at = d => [(a[0] + b[0]) / 2 + ca * Math.sin(sw) * d, (a[1] + b[1]) / 2 - Math.cos(sw) * d, (a[2] + b[2]) / 2 + sa * Math.sin(sw) * d]; cube(...at(.44), .108, .56, .045, eastward, sw, '#d9b77f'); cube(...at(.04), .032, .34, .032, eastward, sw, '#3a2a22'); }
      { const [x, z] = W(H + (two ? 4 : 2.6), 0); put(men[2], T > 1.4 && T < 2.6 ? crouch : stand(t, .8), x, z, eastward + 180); }
      if (two) { const [x, z] = W(-H + 1.2, -1.3); put(men[3], stand(t, .5), x, z, eastward); const [ux, uz] = W(-H - 1.6, -.5); put({ ...men[4], top: '#f0efe8', bottom: '#23262c', h: 1.04 }, stand(t, .1), ux, uz, eastward); }
      F.forEach((f, i) => go(men[5 + i], r => { const n = Math.floor(r / P), T = r - n * P, h = hit(n), k = h.k === i ? ease(cl((T - 2.4) / 1.9)) - ease(cl((T - 5) / (P - 5.1))) : 0; return W(mix(f[0], h.u, k), mix(f[1], h.w, k)); }, t, T > 1.3 && T < 2.6 ? ready(t + i) : stand(t, i * .17), (x, z) => bearing(x, z, bx, bz)));
      let u, w, y; const g = .04;
      if (T < 1.7) { const [x, z] = by(t); ball(x + .15, gy(x, z) + 1.05, z, .04, id % 2 ? '#d8d23a' : '#a8221e'); return; }
      if (T < 2.35) { const k = (T - 1.7) / .65; u = mix(-H + .6, H - 1.3, k); w = mix(.5, .1, k); y = k < .68 ? mix(1.95, g, (k / .68) ** 1.4) : g + .55 * Math.sin((k - .68) / .32 * 1.3); }
      else if (T < 4.7) { const k = 1 - (1 - cl((T - 2.35) / 1.95)) ** 2; u = mix(H - 1.3, h.u, k); w = mix(.1, h.w, k); y = g + Math.abs(Math.sin(k * 7)) * .9 * (1 - k); }
      else { const k = cl((T - 4.7) / 1); u = mix(h.u, H + 3.4, k); w = mix(h.w, 0, k); y = 1.1 + 2.6 * k * (1 - k) * 2; if (T > 5.7) { const j = cl((T - 5.9) / .9); u = mix(H + 3.4, -H - 2, j); y = 1.1 + 5 * j * (1 - j); } }
      const [x, z] = W(u, w); ball(x, gy(x, z) + y, z, .04, id % 2 ? '#d8d23a' : '#a8221e');
    };
  }
  // N boys in two sides pass a ball about; two piles of bricks make each goal.
  function football(id, o, a, L, B, N, cols) {
    const ca = Math.cos(a * D), sa = Math.sin(a * D), W = (u, w) => [o[0] + u * ca - w * sa, o[1] + u * sa + w * ca], men = [...Array(N)].map((_, i) => ({ ...player(id * 40 + i), top: cols[i % 2] })), S = 1.7, K = 2;
    const spot = (i, r) => { const col = Math.floor(i / 2), nc = Math.ceil(N / 2), sd = i % 2 ? 1 : -1, u0 = sd * (L * .38 - col * L * .7 / nc), w0 = ((col * 2.3) % 3 - 1) * B * .32; return [u0 + 2.6 * Math.sin(r * .33 + i * 1.7 + id), w0 + 2.1 * Math.sin(r * .41 + i * 2.9)]; };
    const who = n => { let k = Math.floor(rnd(n * 1.3 + id) * N); if (k === Math.floor(rnd((n - 1) * 1.3 + id) * N)) k = (k + 1) % N; return k; };
    const at = r => { const n = Math.floor(r / S), f = cl((r / S - n - .22) / .6), A = spot(who(n), n * S + .37), C = spot(who(n + 1), (n + 1) * S + .37), k = 1 - (1 - f) ** 1.6; return [mix(A[0], C[0], k) + .35, mix(A[1], C[1], k)]; };
    return t => {
      t += id * 3.1; const n = Math.floor(t / S), f = t / S - n, k0 = who(n), [bu, bw] = at(t), [bx, bz] = W(bu, bw); ball(bx, gy(bx, bz) + .11, bz, .11, '#f2f2ee');
      men.forEach((m, i) => { const pos = r => W(...spot(i, r)); if (i === k0 && f < .42) { const [x, z] = pos(t), [cu, cw] = spot(who(n + 1), (n + 1) * S); put(m, kick(cl(f / .42)), x, z, bearing(x, z, ...W(cu, cw))); } else go(m, pos, t, stand(t, i * .2), (x, z) => bearing(x, z, bx, bz)); });
      for (const e of [-1, 1]) for (const w of [-1.3, 1.3]) for (let j = 0; j < 2; j++) { const [x, z] = W(e * L / 2, w); cube(x, gy(x, z) + .05 + j * .09, z, .25, .09, .13, a + j * 40, 0, '#a5523c'); }
    };
  }
  // Two boys take turns at a keeper in the real goal.
  const kp = player(301), k1 = player(302), k2 = player(303), G = (d, w) => [GOAL.x - GOAL.n[0] * d + GOAL.r[0] * w, GOAL.z - GOAL.n[1] * d + GOAL.r[1] * w];
  function shots(t) {
    const P = 5, n = Math.floor(t / P), T = t - n * P, aim = (rnd(n) - .5) * 5.4, dv = cl((T - 1.5) / .8) * (1 - cl((T - 3) / 1.4)), [sx, sz] = G(10.4, .3), [gx, gz] = G(.8, aim * .5 * dv);
    put(kp, ready(t), gx, gz, bearing(gx, gz, sx, sz)); const me = n % 2 ? k1 : k2, wait = n % 2 ? k2 : k1, [wx, wz] = G(12.5, 3); put(wait, stand(t, .2), wx, wz, bearing(wx, wz, GOAL.x, GOAL.z));
    if (T < 1.1) go(me, r => { const T = r - Math.floor(r / P) * P; return G(mix(12.6, 10.4, cl(T / 1.1)), .3); }, t, stand(t, .1), bearing(sx, sz, GOAL.x, GOAL.z)); else put(me, T < 1.9 ? kick((T - 1.1) / .8) : stand(t, .1), sx, sz, bearing(sx, sz, GOAL.x, GOAL.z));
    const f = cl((T - 1.5) / .6), back = cl((T - 3.6) / 1.2), [x, z] = G(mix(mix(9.8, -.7, f), 9.8, back), mix(mix(.3, aim, f), .3, back)); ball(x, gy(x, z) + .11 + (f < 1 ? 1.1 * f : back ? 0 : 1.1 * (1 - cl((T - 2.1) / .5))), z, .11, '#f2f2ee');
  }
  // Onlookers on the low gallery along the College Road wall: metres north of its south end, feet on the first grass step.
  const seats = [[[-38.6, 34.4], [-43.3, 4.2], [4.1, 4.75, 9.6, 15.2, 15.8, 16.45, 22.3]], [[-44, 0], [-46.7, -15.5], [5.2, 5.8, 11.4]]].flatMap(([a, b, xs]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return xs.map(k => [a[0] + u[0] * k - u[1] * .42, a[1] + u[1] * k + u[0] * .42]); });
  function gallery(t) { seats.forEach(([x, z], i) => { const q = sit(t, rnd(i + 60)); q.turn = .5 * Math.sin(t * .22 + i * 2.1); q.nod = -.02; crowd.draw(player(320 + i), q, x, .285, z, 90 - 9 + 4 * Math.sin(i * 5)); }); }
  const games = [
    cricket(0, [16, -4], AX, 18.6, [[2, -13], [-3, 14], [17, -9], [20, 9], [-15, -11], [-17, 8]], 8, true),       // the middle pitch
    football(1, [-10, 18], AX + 4, 23, 13, 8, ['#c8483a', '#e9e9e4']),                                         // towards the primary school
    cricket(2, [45, -25], AX + 90, 11, [[-3, 7], [1, -7], [-9, 3]], 7.4, false),                                // north-east corner
    football(3, [46, 12.5], AX, 22, 11, 8, ['#d9a93a', '#3f6fae']),                                             // south-east corner
    cricket(4, [-8, -23], AX, 11, [[-1, 4.5], [-6, -3]], 7, false),                                         // before the old building
    shots, gallery,
    cricket(7, [-28.6, 25], 80.3, 8, [[-1.5, 5.5]], 6.4, false) ];                                              // on the cement practice pitch
  return { hide() { box.count = orb.count = 0; }, draw(t, list) { games.forEach((g, i) => { if (!list || list.includes(i)) g(t); }); }, end() { for (const o of [box, orb]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; } } };
}
