// The railway: a train comes at odd times, stops at Feni station, and goes on to one side or the other; the gates at the level crossings close for it.
// Lines: OpenStreetMap, west to east, in map metres. The engine, coach and gate arm are made in Blender (part 35); north is forward for them.
import * as THREE from 'three';
import { SKIN, stand, talk } from './people.js';

const LINES = [[[-1480.8,-1434.2],[-1473.5,-1428.7],[-1398.9,-1371.9],[-1391.2,-1366.0],[-1386.0,-1362.3],[-1159.5,-1192.7],[-1154.6,-1189.2],[-946.2,-1026.3],[-945.3,-1025.6],[-941.0,-1022.9],[-688.7,-833.4],[-685.3,-830.8],[-610.3,-774.8],[-539.2,-720.4],[-531.2,-713.2],[-489.9,-682.5],[-478.0,-672.9],[-442.2,-645.0],[-425.4,-634.3],[-95.1,-385.8],[-84.5,-377.1],[-77.6,-372.4],[-73.3,-369.4],[-65.8,-364.2],[-48.0,-350.4],[302.7,-83.0],[504.0,69.8],[560.2,112.7],[608.4,147.8],[628.3,163.7],[1045.3,478.9]],      // beside the first platform
  [[-1480.3,-1441.2],[-1388.6,-1370.6],[-1383.0,-1366.2],[-1156.1,-1196.7],[-941.1,-1031.1],[-940.3,-1030.5],[-685.9,-839.7],[-606.4,-777.5],[-535.2,-725.1],[-526.7,-718.4],[-475.0,-677.4],[-423.1,-639.3],[-82.7,-381.3],[-76.3,-376.8],[-67.5,-369.5],[-56.5,-361.2],[304.2,-88.3],[509.4,64.6],[604.1,138.6],[614.5,146.0],[632.9,157.1],[1057.3,463.6]]];      // beside the island platform
const TOP = .34, FAST = 17, SLOW = .55, GONE = 1000, COACH = 19.2, Y = new THREE.Vector3(0, 1, 0);
// Middle of the platforms, and the two level crossings near the town: where, and which way the road runs (compass degrees).
const HALT = [231, -140], CROSS = [{ at: [-79, -377], f: 22, w: 5.4 }, { at: [508.5, 64.5], f: 42, w: 4.2 }];

const line = P => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = s => { let a = 0, b = D.length - 2; while (a < b) { const c = (a + b + 1) >> 1; if (D[c] <= s) a = c; else b = c - 1; } const k = (s - D[a]) / (D[a + 1] - D[a]); return [P[a][0] + (P[a + 1][0] - P[a][0]) * k, P[a][1] + (P[a + 1][1] - P[a][1]) * k]; };
  const near = ([x, z]) => { let best = 1e9, s = 0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], ux = P[i][0] - ax, uz = P[i][1] - az, k = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))), d = Math.hypot(x - ax - ux * k, z - az - uz * k); if (d < best) { best = d; s = D[i - 1] + k * (D[i] - D[i - 1]); } } return s; };
  return { P, L: D[D.length - 1], at, near }; };

export function buildTrain(world, crowd, scene, low) {
  const N = low ? 6 : 8, tracks = LINES.map(line).map(l => ({ ...l, halt: l.near(HALT), cross: CROSS.map(c => l.near(c.at)) })), P = world.props;
  const many = (o, n) => { const q = new THREE.InstancedMesh(o.geometry, o.material, n); q.castShadow = !low; q.receiveShadow = true; q.frustumCulled = false; q.visible = false; scene.add(q); scene.remove(o); return q; };
  const loco = many(P.loco, 1), coach = many(P.coach, N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  // Where each road meets the lines there is an arm on either side, across the lane that comes toward the rails.
  const arms = CROSS.flatMap(c => [0, 180].map(t => { const a = (c.f + t) * Math.PI / 180, g = new THREE.Group(), o = new THREE.Mesh(P.gatearm.geometry.clone().translate(0, -1.01, 0), P.gatearm.material), post = new THREE.Mesh(new THREE.BoxGeometry(.24, 1.15, .24).translate(0, .57, 0), new THREE.MeshLambertMaterial({ color: '#e9e6da' }));
    g.position.set(c.at[0] - Math.sin(a) * 10 - Math.cos(a) * c.w, .1, c.at[1] + Math.cos(a) * 10 - Math.sin(a) * c.w); g.rotation.y = -a - Math.PI / 2; g.add(post, o); o.position.y = 1.01; o.castShadow = true; scene.add(g); return { o, c }; })); scene.remove(P.gatearm);
  // Beyond the drawn square the line goes on as a strip of gravel with two dark rails.
  { const pos = [], col = [], idx = [], C = new THREE.Color(), strip = (P, o, w, y, c) => { C.set(c); let on = false; P.forEach(([x, z], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, k = pos.length / 3; for (const s of [-w, w]) { pos.push(x + nx * (o + s), y, z + nz * (o + s)); col.push(C.r, C.g, C.b); } if (on) idx.push(k - 2, k - 1, k, k - 1, k + 1, k); on = true; }); };
    for (const t of tracks) for (const [a, b] of [[0, t.L]]) { let run = []; const flush = () => { if (run.length > 1) { strip(run, 0, 2.1, .24, '#8f8577'); for (const o of [-.5, .5]) strip(run, o, .05, .36, '#4a3a30'); } run = []; }; for (let s = a; s <= b; s += 12) { const p = t.at(s); if (Math.max(Math.abs(p[0]), Math.abs(p[1])) > 590) run.push(p); else flush(); } flush(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.frustumCulled = false; scene.add(o); }
  // People waiting on the first platform, and a few on the island one.
  const U = [.7975, .6033], W = [-.6033, .7975], TOPS = ['#e8e4d8', '#7c93b5', '#8a4a3c', '#46685a', '#c9b27c', '#5a5f77', '#a9606e'], folk = []; for (let i = 0; i < (low ? 10 : 20); i++) { const r = k => { const x = Math.sin((i * 7 + k) * 91.7) * 43758.5; return x - Math.floor(x); }, isle = i % 4 === 3, a = isle ? 20 + r(1) * 58 : i % 2 ? -66 + r(1) * 52 : 18 + r(1) * 80, o = isle ? -8.2 - r(2) * 1.6 : 3 + r(2) * 1.4; folk.push({ x: 184 + U[0] * a + W[0] * o, z: -173.4 + U[1] * a + W[1] * o, f: (isle ? 217 : 37) + (r(3) - .5) * 90, talk: r(4) < .35, n: i, who: { skin: SKIN[Math.floor(r(5) * 5)], top: TOPS[Math.floor(r(6) * 7)], bottom: ['#2c3038', '#4a4238', '#30425a'][Math.floor(r(7) * 3)], h: .93 + .12 * r(8), seed: r(9), long: r(10) < .4 } }); }

  // The roofed footbridge can be climbed: a flight from each platform and the deck across. (x, o) as in part 35; up is true while one is on it.
  const TOPZ = 5.62, LOWZ = .54, RUN = 13, FL = [[6.3, 8.9], [-14.2, -11.6]], loc = (x, z) => [.7975 * (x - 184) + .6033 * (z + 173.4), -.6033 * (x - 184) + .7975 * (z + 173.4)], lane = o => FL.some(([a, b]) => o > a && o < b), rail = o => FL.some(([a, b]) => o > a && o < a + .1 || o > b - .1 && o < b);
  let up = false; const near = (x, z) => Math.abs(x - 187) < 18 && Math.abs(z + 172) < 18, step = u => Math.max(LOWZ, TOPZ - (TOPZ - LOWZ) * Math.max(0, u) / RUN), cars = [], inCar = (x, z, w) => { for (const c of cars) { const dx = x - c[0], dz = z - c[1]; if (Math.abs(dx) + Math.abs(dz) < 16 && Math.abs(dx * c[2] + dz * c[3]) < 9.7 && Math.abs(dz * c[2] - dx * c[3]) < w) return c; } return null; };
  const wasBlocked = world.blocked, wasGround = world.ground;
  world.blocked = (x, z) => { if (cars.length && inCar(x, z, 1.42)) return true; if (near(x, z)) { const [u, o] = loc(x, z); if (u > 11.9 && u < 13.6 && lane(o)) return rail(o); if (up && u < 13.6) return !(u > -4.3 && u < 0 && o > -14.7 && o < 9.5 && (u < -.3 || lane(o)) || u >= 0 && lane(o) && !rail(o)); } return wasBlocked(x, z); };
  world.ground = (x, z) => { if (near(x, z)) { const [u, o] = loc(x, z); if (up && u > -4.7 && u <= 0 || u > (up ? 0 : 11.9) && u < 13.6 && lane(o)) return step(u); } return wasGround(x, z); };

  const S = { on: false, s: 0, v: 0, dir: 1, t: 0, wait: 14 + Math.random() * 16, tr: tracks[0], came: 0, far: 1e9, gate: 0 };
  const start = () => { S.dir = Math.random() < .5 ? 1 : -1; S.tr = tracks[S.dir > 0 ? 0 : 1]; S.on = true; S.phase = 'come'; S.v = FAST; const half = ((N + 1) * COACH) / 2; S.stop = S.tr.halt + S.dir * half; S.s = S.stop - S.dir * GONE; S.blown = 0; };
  const closed = c => { if (!S.on) return false; const k = CROSS.indexOf(c), d = (S.tr.cross[k] - S.s) * S.dir; return d < 330 && d > -(N + 1) * COACH - 12 && !(S.phase === 'stay' && d > 0 && S.t > 6); };
  return {
    S, tracks, arms, start, cross: CROSS, get busy() { return CROSS.some(c => c.shut); },
    // Cars wait before a closed gate: is there one within r metres ahead of (x, z) going the way f (radians)?
    shut(x, z, f, r) { for (const c of CROSS) { if (!c.shut) continue; const dx = c.at[0] - x, dz = c.at[1] - z, d = dx * Math.sin(f) - dz * Math.cos(f); if (Math.hypot(dx, dz) < r + 11 && d > 10.5 && d < r + 10.5) return d - 10.5; } return 0; },
    step(dt, horn) {
      if (!S.on) { S.wait -= dt; if (S.wait <= 0) start(); }
      else if (S.phase === 'come') { const d = (S.stop - S.s) * S.dir; S.v = Math.min(FAST, Math.sqrt(Math.max(.02, 2 * SLOW * d))); S.s += S.dir * Math.min(S.v * dt, d); if (d < .06) { S.phase = 'stay'; S.v = 0; S.t = 22 + Math.random() * 16; } if (!S.blown && d < 520) { S.blown = 1; horn(1); } }
      else if (S.phase === 'stay') { S.t -= dt; if (S.t < 3.2 && S.blown === 1) { S.blown = 2; horn(2); } if (S.t <= 0) { S.phase = 'go'; } }
      else { S.v = Math.min(FAST, S.v + .42 * dt); S.s += S.dir * S.v * dt; const tail = (S.s - S.stop) * S.dir; if (tail > GONE + 80 || S.s > S.tr.L - 14 && S.dir > 0 && tail > GONE || S.s < 14 && S.dir < 0 && tail > GONE) { S.on = false; S.wait = 45 + Math.random() * 110; } }
      for (const c of CROSS) c.shut = closed(c); for (const a of arms) { a.k = (a.k ?? 0) + Math.max(-dt * .4, Math.min(dt * .4, (a.c.shut ? 1 : 0) - (a.k ?? 0))); }
    },
    // The one who walks: on the footbridge or not, and out of the way of a train.
    walker(me) { const [u, o] = near(me.x, me.z) ? loc(me.x, me.z) : [99, 0]; up = up ? u < 12.6 && u > -4.9 && (u <= .1 || lane(o)) : u < 12.6 && u > 11.5 && lane(o); const c = inCar(me.x, me.z, 1.72); if (c && !up) { const d = (me.z - c[1]) * c[2] - (me.x - c[0]) * c[3], g = d < 0 ? -1 : 1, on = w => [me.x - c[3] * (g * w - d), me.z + c[2] * (g * w - d)], up1 = on(2.2), p = world.ground(...up1) > .4 ? up1 : on(1.76); me.x = p[0]; me.z = p[1]; me.y = world.ground(...p); } },
    // Is (x, z) inside or right against a coach?
    hit(x, z) { return cars.length > 0 && !up && !!inCar(x, z, 1.58); }, get aloft() { return up; },
    // Under the bridge's roof: how high the eye may be at (x, z).
    roof(x, z) { return up && near(x, z) ? step(Math.min(RUN, loc(x, z)[0])) + 1.95 : 1e9; },
    stair(x, z) { if (!near(x, z)) return false; const [u, o] = loc(x, z); return u < 13.7 && u > 0 && lane(o); },
    hide() { cars.length = 0; loco.visible = coach.visible = false; },
    draw(t, eye) {
      for (const a of arms) a.o.rotation.x = (1 - a.k * a.k * (3 - 2 * a.k)) * 1.36;
      const T = S.tr; loco.visible = coach.visible = S.on; S.far = 1e9; let n = 0; cars.length = 0;
      if (S.on) { for (let i = 0; i <= N; i++) { const c = S.s - S.dir * (i ? 8.6 + COACH * i - COACH / 2 + 1.4 : 8.6), a = T.at(Math.max(.1, Math.min(T.L - .1, c + 6.2 * S.dir))), b = T.at(Math.max(.1, Math.min(T.L - .1, c - 6.2 * S.dir))), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (c < 8 || c > T.L - 8) { if (!i) loco.visible = false; continue; }
          { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); cars.push([x, z, (a[0] - b[0]) / l, (a[1] - b[1]) / l]); } const y = TOP + (S.v > 1 ? .008 * Math.sin(t * 9 + i * 1.7) : 0); m.compose(v.set(x, y, z), q.setFromAxisAngle(Y, -Math.atan2(a[0] - b[0], b[1] - a[1])), one); if (i) coach.setMatrixAt(n++, m); else loco.setMatrixAt(0, m); S.far = Math.min(S.far, Math.hypot(x - eye.x, eye.y, z - eye.z)); }
        coach.count = n; loco.instanceMatrix.needsUpdate = coach.instanceMatrix.needsUpdate = true; }
      if (world.mood !== 'night' && Math.hypot(eye.x - 210, eye.z + 150) < 190 && eye.y < 40) for (const w of folk) if (Math.hypot(w.x - eye.x, w.z - eye.z) < 75) crowd.draw(w.who, w.talk ? talk(t, w.n * 3) : stand(t, w.n * .37), w.x, world.ground(w.x, w.z), w.z, w.f);
    },
  };
}
