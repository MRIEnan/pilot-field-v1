// Getting about beyond walking: the bicycle (made in Blender, part 34) and swimming in the ponds.
import * as THREE from 'three';
import { POSE, stand, blend } from './people.js';

const D = Math.PI / 180, turnTo = (a, b) => ((b - a + 540) % 360) - 180;

// ---- the bicycle. North (-z) is forward; its own origin is on the ground between the wheels.
export function buildCycle(world, scene) {
  const P = world.props, g = new THREE.Group(), fork = new THREE.Group(), put = (o, x, y, z, to = g) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); to.add(o); return o; };
  const wheel = P.cyc_wheel, front = wheel.clone(), pedals = [P.cyc_pedal, P.cyc_pedal.clone()];
  g.rotation.order = 'YXZ'; put(P.cyc_frame, 0, 0, 0); put(wheel, 0, .33, .5); put(P.cyc_crank, 0, .28, .02); pedals.forEach(o => put(o, 0, 0, 0)); put(P.cyc_fork, 0, 0, 0, fork); put(front, 0, -.55, -.2, fork); put(fork, 0, .88, -.38); g.visible = false; scene.add(g);
  const v = new THREE.Vector3(), out = o => g.localToWorld(v.set(...o)).toArray(), out2 = o => fork.localToWorld(v.set(...o)).toArray(), way = (x, y, z) => v.set(x, y, z).applyQuaternion(g.quaternion).toArray();
  return {
    g, on: false,
    place(x, y, z, f, lean = 0, steer = 0, roll = 0, turn = 0) {
      g.visible = true; g.position.set(x, y, z); g.rotation.set(0, -f * D, -lean); fork.rotation.y = -steer; wheel.rotation.x = front.rotation.x = -roll / .33; P.cyc_crank.rotation.x = -turn;
      // turn 0: the right pedal is at the bottom; it goes forward over the top
      for (const [i, s] of [[0, 1], [1, -1]]) { const a = turn + (i ? Math.PI : 0); pedals[i].position.set(s * .135, .28 - Math.cos(a) * .165, .02 + Math.sin(a) * .165); }
      g.updateMatrixWorld(true);
    },
    // The rider sits on the saddle, hands on the grips, feet on the pedals.
    rider(crowd, who, t, stop) {
      const hip = out([0, .87, .17]), f = -g.rotation.y / D, ik = [];
      for (const [i, b, s] of [[0, 15, 1], [1, 7, -1]]) ik.push({ b, to: out2([s * .272, .125, .195]), part: 'grip', t: way(s * -.15, -.55, -.82), n: way(s * -.05, -.8, .6), pole: way(s * .75, -.6, .25) });
      for (const [i, b, s] of [[0, 18, 1], [1, 10, -1]]) { const q = pedals[i].position, foot = stop && i ? [-.3, .05, -.02] : [q.x, q.y + .055, q.z + .02]; ik.push({ b, to: out(foot), pole: way(s * .12, .25, -1) }); }
      crowd.draw(who, POSE({ aL: [.9, .16, .4], aR: [.9, .16, .4], lL: [1, .05, .9], lR: [1, .05, .9], lean: .3, nod: -.1, tilt: -g.rotation.z * .9, grip: [1, 1], seat: .955 + .004 * Math.sin(t * 1.7), ik }), hip[0], g.position.y, hip[2], f);
    },
    hide() { g.visible = false; this.on = false; },
  };
}

// One step of riding. m: the walker (x, z, f, v), want: the compass way wished for or null, gas: 0 stop, 1 easy, 2 fast, back: the rider pushes backwards.
export function ride(m, world, want, gas, back, dt) {
  const R = m.ride, top = back ? -.9 : [0, 4.6, 8.4][gas]; m.v += (top - m.v) * Math.min(1, dt * (gas ? (m.v > top ? 1.2 : .9) : back ? 3 : 1.1)); if (!gas && !back && Math.abs(m.v) < .12) m.v = 0;
  const d = want === null || back ? 0 : turnTo(m.f, want), hold = Math.max(-1, Math.min(1, d / 38)), rate = Math.min(1, Math.abs(m.v) / 1.6) * (110 - 52 * Math.min(1, Math.abs(m.v) / 8)); R.steer += (hold * (.62 - .4 * Math.min(1, m.v / 7)) - R.steer) * Math.min(1, dt * 7);
  const turn = hold * rate * dt; m.f += Math.abs(turn) > Math.abs(d) ? d : turn; R.lean += (Math.max(-.32, Math.min(.32, hold * m.v * m.v * .0085)) - R.lean) * Math.min(1, dt * 5);
  const a = m.f * D, fits = (x, z) => { for (const k of [-.55, 0, .62]) { const u = x + Math.sin(a) * k, w = z - Math.cos(a) * k; if (world.blocked(u, w) || world.wet(u, w) > .05) return false; } return true; };
  const s = m.v * dt; let nx = m.x + Math.sin(a) * s, nz = m.z - Math.cos(a) * s, ok = fits(nx, nz);
  if (!ok && fits(m.x, m.z)) for (const e of [.35, -.35, .8, -.8, 1.25, -1.25]) { const x = m.x + Math.sin(a + e) * s * Math.cos(e), z = m.z - Math.cos(a + e) * s * Math.cos(e); if (fits(x, z)) { nx = x; nz = z; m.f += Math.sign(e) * 95 * dt; ok = true; m.v *= 1 - Math.min(.5, dt * 1.5); break; } }
  if (!ok) for (const o of [.1, -.1, .22, -.22, .4, -.4]) { const u = Math.cos(a) * o, w = Math.sin(a) * o; if (fits(m.x + u + Math.sin(a) * s, m.z + w - Math.cos(a) * s) || fits(m.x + u, m.z + w)) { const k = Math.min(1, dt * 9); nx = m.x + u * k; nz = m.z + w * k; ok = !world.blocked(nx, nz); m.f -= Math.sign(o) * -26 * dt; m.v *= 1 - Math.min(.3, dt); break; } }            // brushing a wall or a post: ease off it
  if (!ok && !fits(m.x, m.z) && !world.blocked(nx, nz) && world.wet(nx, nz) <= .05) ok = true;            // got on in a tight place: let the rider out of it
  if (ok) { m.x = nx; m.z = nz; R.roll += s; if (m.v > .05 && gas) R.turn += s / 1.9; } else m.v *= -.12;
  const y = Math.max(world.ground(m.x + Math.sin(a) * .5, m.z - Math.cos(a) * .5), world.ground(m.x - Math.sin(a) * .5, m.z + Math.cos(a) * .5)); m.y = Number.isFinite(m.y) ? m.y + (y - m.y) * Math.min(1, dt * 12) : y; return ok;
}

// ---- swimming: a crawl when moving, treading water when still. k: how far into it the swimmer is, 0 on foot, 1 afloat.
export function swim(crowd, who, m, t, k) {
  const go = Math.min(1, m.v / .7), p = m.sw, S = Math.sin(p), sculls = Math.sin(t * 2.4), arm = a => [((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), .12, .25 + .55 * Math.max(0, Math.sin(a))];
  const still = POSE({ aL: [.75 + .18 * sculls, .75, .5], aR: [.75 - .18 * sculls, .75, .5], lL: [.45 + .35 * sculls, .2, .7], lR: [.45 - .35 * sculls, .2, .7], lean: .1, nod: -.12, lift: .001 });
  const crawl = POSE({ aL: arm(-p), aR: arm(-p + Math.PI), lL: [.24 * Math.sin(p * 3), .04, .14], lR: [-.24 * Math.sin(p * 3), .04, .14], pitch: 1.36, twist: .22 * S, nod: -.75, turn: .5 * Math.max(0, S), lift: .001 });
  const q = go < .02 ? still : go > .98 ? crawl : blend(still, crawl, go), sink = (1.13 * (1 - go) + .86 * go) * k; crowd.draw(who, k < .98 ? blend(stand(t, .1), q, k) : q, m.x, m.y - sink + .02 * Math.sin(t * 1.9), m.z, m.f);
}
// Rings on the water round the swimmer.
export function buildRings(scene) {
  const N = 14, mat = [], L = [...Array(N)].map(() => { const m = new THREE.MeshBasicMaterial({ color: '#dfe9e2', transparent: true, opacity: 0, depthWrite: false }); mat.push(m); const o = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 40).rotateX(-Math.PI / 2), m); o.visible = false; scene.add(o); return { o, t: 9 }; }); let next = 0, last = 0;
  return {
    drop(x, y, z, t, gap) { if (t - last < gap && t > last) return; last = t; const r = L[next++ % N]; r.t = 0; r.o.position.set(x, y + .012, z); r.o.visible = true; },
    step(dt) { L.forEach((r, i) => { if (!r.o.visible) return; r.t += dt; const k = r.t / 1.7; if (k > 1) { r.o.visible = false; return; } r.o.scale.setScalar(.25 + 1.5 * k); mat[i].opacity = .2 * (1 - k) * Math.min(1, k * 6); }); },
  };
}
