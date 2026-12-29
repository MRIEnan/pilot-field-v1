// The man who rings the brass plate: how he holds it, lifts the mallet, strikes, and how the plate answers. Used by the story and by the reels.
import * as THREE from 'three'; import { POSE } from './people.js';
const D = Math.PI / 180, cl = v => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => (k = cl(k), k * k * (3 - 2 * k)), blend3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
// left: the arm that carries the plate; hit / back / down: the right arm at the blow, drawn back, and hanging. yaw: how far the plate's face is turned to the mallet.
export const RING = { left: [1.12, -.17, 1.08], hit: [.35, -.2, .63], back: [-.05, .16, 1.75], down: [.12, .3, .28], yaw: 60, sup: .3, turn: -.25, nod: .28, lean: .05, first: .6, beat: .3, n: 9 };
const v = () => new THREE.Vector3(), X = v(), Y = v(), Z = v(), mt = new THREE.Matrix4(), qh = new THREE.Quaternion(), qf = new THREE.Quaternion();
// Seconds since the first blow -> how far the mallet is drawn back (0 = on the plate), how hard it was just struck, and whether the ringing is over.
export function beat(s) {
  const A = RING, end = A.beat * (A.n - 1); if (s < 0) return { lift: s < -.16 ? mix(.62, 1, ease((s + .6) / .4)) : 1 - (1 + s / .16) ** 2, sw: 0, rest: 0 };
  const k = Math.min(A.n - 1, Math.floor(s / A.beat + 1e-6)), p = s - k * A.beat, last = k === A.n - 1, u = p / A.beat;
  return { lift: last ? .4 * ease(p / .25) : .5 * Math.abs(Math.sin(Math.PI * u)) ** .85, sw: last ? .15 * Math.exp(-1.6 * p) * Math.sin(p * 5.4) : .12 * Math.sin(Math.PI * Math.min(1, u)) * (1 - .4 * u), rest: last ? ease((p - .35) / .7) : 0 };
}
// lift 0..1 as above; rest 0..1 lets the right arm hang.  Draws the man, sets the plate and the mallet.
export function ring(crowd, held, man, [x, y, z], head, { lift = 0, rest = 0, sw = 0, turn = 0, nod = 0, look = 1, more = {} } = {}) {
  const A = RING, f = head * D, a = f + A.yaw * D, R = blend3(blend3(A.hit, A.back, lift), A.down, rest);
  crowd.draw(man, POSE({ aL: A.left, aR: R, lean: A.lean * look, twist: mix(.04, -.02, lift) * (1 - rest), turn: A.turn * look + turn, nod: A.nod * look + nod, sup: A.sup, grip: [1, 1], ...more }), x, y, z, head);
  const L = crowd.hold(0), H = crowd.hold(1), B = held.bell, w = held.mallet; B.visible = w.visible = true; B.position.set(...L.at); B.rotation.order = 'YXZ'; B.rotation.set(sw, Math.PI - a, 0);
  const n = [Math.sin(a), 0, -Math.cos(a)]; w.position.set(...H.at);
  // On the plate the shaft points from the fist to where the head must lie; drawn back, it lies as the fist holds it.
  Y.set(L.at[0] + n[0] * .052 - H.at[0], L.at[1] - .29 - H.at[1], L.at[2] + n[2] * .052 - H.at[2]).normalize(); X.set(-n[0], 0, -n[2]); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); qh.setFromRotationMatrix(mt.makeBasis(X, Y, Z));
  Y.set(...H.l); if (Y.y < 0) Y.negate(); if (rest) Y.lerp(Z.set(Math.sin(f) * .85 - Math.cos(f + Math.PI) * .3, -.45, -Math.cos(f) * .85 - Math.sin(f + Math.PI) * .3), rest).normalize(); X.set(-n[0], 0, -n[2]); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); qf.setFromRotationMatrix(mt.makeBasis(X, Y, Z)); w.quaternion.copy(qh).slerp(qf, Math.max(ease(lift * 1.6), rest));
  return { L, H };
}
