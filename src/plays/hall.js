// What both sides of an exam share: the class at its papers, pens in the fists, lines that grow, and Sir on his round.
import * as THREE from 'three'; import { SEATS } from './room.js'; import { sit, POSE } from '../people.js';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), r1 = s => { const x = Math.sin(s * 57.3 + 1.7) * 9631.7; return x - Math.floor(x); };
export const A = 1.525, SIR = { face: 'sir', top: '#d5dbe6', bottom: '#2b2f38', long: true, skin: '#a06a47', h: 1.05, seed: .3, hair: '#3a3634' };
export const angle = (a, b) => ((a - b + 540) % 360) - 180, bearing = (ax, az, bx, bz) => Math.atan2(bx - ax, -(bz - az)) * 57.2958;
// Writing, and every now and then: a look at the ceiling for the answer, a shaken wrist, a turned page.
export function pupil(t, s) {
  const c = (t + s.n * 3.71) % (11 + 6 * r1(s.n)), kind = Math.floor(r1(s.n + Math.floor((t + s.n * 3.71) / (11 + 6 * r1(s.n)))) * 3), k = cl(c * 2) * cl((2.6 - c) * 2), q = sit(t, r1(s.n + 9)), w = Math.sin(t * 7 + s.n * 9);
  q.lean = .5; q.nod = .46 + .04 * Math.sin(t * .9 + s.n); q.turn = -.05; q.aR = [.98 + .02 * w, -.12, .92 + .05 * w]; q.aL = [.86, .02, 1.05]; q.grip = [0, .8];
  if (k > 0) { if (kind === 0) { q.nod -= .75 * k; q.lean -= .2 * k; q.turn += .25 * k * Math.sin(s.n); q.aR[0] += .15 * k; q.aR[2] += .75 * k; } else if (kind === 1) { q.aR[0] -= .1 * k; q.aR[2] += (.5 + .22 * Math.sin(t * 19)) * k; q.lean -= .15 * k; } else { q.aL[1] = .02 - .3 * k * Math.sin(c * 1.6); q.aL[0] += .1 * k; q.nod -= .1 * k; } } return q;
}
export function buildHall(e, seats) {
  const g = new THREE.Group(); g.position.y = 300; e.scene.add(g); e.room.books(false); const lines = n => { const c = document.createElement('canvas'); c.width = 128; c.height = 176; const x = c.getContext('2d'); x.fillStyle = '#f3f1e6'; x.fillRect(0, 0, 128, 176); x.strokeStyle = 'rgba(178,70,60,.5)'; x.beginPath(); x.moveTo(20, 0); x.lineTo(20, 176); x.stroke(); x.strokeStyle = '#2b3c74'; x.lineWidth = 1.7; for (let i = 0; i < n; i++) { const y = 18 + i * 11; x.beginPath(); for (let k = 0, X = 26; X < (i % 4 === 3 ? 62 : 118); k++, X += 2.4) x[k ? 'lineTo' : 'moveTo'](X, y + 3 * Math.sin(k * 2.1 + i) * r1(k + i * 40)); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const geo = new THREE.PlaneGeometry(.2, .275).rotateX(-Math.PI / 2), pages = [2, 6, 10, 14].map(n => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: lines(n) }), seats.length); m.count = 0; m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; }), pens = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0042, .0042, .14, 6), new THREE.MeshLambertMaterial({ color: '#23366e' }), seats.length); pens.frustumCulled = false; g.add(pens);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); let done = -1, off = new Set(), n = 0;
  return { group: g,
    // k: how much of the time has gone; gone: seats without a paper.
    pages(k, gone = off) { const key = Math.floor(k * 40) + gone.size * 100; if (key === done) return; done = key; pages.forEach(m => m.count = 0); for (const s of seats) { if (gone.has(s)) continue; const m = pages[Math.min(3, Math.floor(cl(k * (.75 + .6 * r1(s.n))) * 4))]; m.setMatrixAt(m.count++, M.compose(p.set(s.x + (r1(s.n + 3) - .5) * .05, .7575, s.z - .55), q.setFromAxisAngle(UP, (r1(s.n + 5) - .5) * .3), one)); } pages.forEach(m => m.instanceMatrix.needsUpdate = true); },
    begin() { n = 0; }, end() { pens.count = n; pens.instanceMatrix.needsUpdate = true; },
    // The pen in the fist of the figure drawn last.
    pen() { const h = e.crowd.hold(1); d.set(.25, .8, .5).normalize(); M.compose(p.set(h.at[0], h.at[1] - 300, h.at[2]).addScaledVector(d, .015), q.setFromUnitVectors(UP, d), one); pens.setMatrixAt(n++, M); },
    leave() { e.room.books(true); g.removeFromParent(); geo.dispose(); [...pages, pens].forEach(m => { m.material.map?.dispose(); m.material.dispose(); m.dispose(); }); } };
}
// His round: along the front, down one aisle, along the back, up the other, now and then stopping to look about.
export function round() {
  const sir = { x: 0, z: 2.4, f: 180, ph: 0, v: 0, look: null, pause: 1 }; let to = [A, 2.4];
  const choose = () => { const { x, z } = sir, front = z < 3, back = z > 11.5; if ((front || back) && Math.abs(Math.abs(x) - A) < .1) to = Math.random() < .75 ? [x, front ? 12.1 : 2.4] : [-x, z]; else if (front || back) to = [x < 0 ? -A : A, z]; else to = [x, Math.random() < .3 ? (Math.random() < .5 ? 2.4 : 12.1) : to[1]]; };
  sir.walk = dt => { if (sir.pause > 0) { sir.pause -= dt; sir.v = 0; sir.f += angle(sir.look ?? sir.f, sir.f) * Math.min(1, dt * 3); if (sir.pause <= 0) { sir.look = null; choose(); } return; } const dx = to[0] - sir.x, dz = to[1] - sir.z, d = Math.hypot(dx, dz), v = 1.05; if (d < .08) { sir.pause = .5 + Math.random() * 1.6; sir.look = Math.random() < .5 ? 180 * Math.round(Math.random()) : sir.f; return; } sir.x += dx / d * Math.min(d, v * dt); sir.z += dz / d * Math.min(d, v * dt); sir.f += angle(Math.atan2(dx, -dz) * 57.296, sir.f) * Math.min(1, dt * 6); sir.ph += v * dt / .61 * Math.PI; sir.v = 1; if (Math.random() < dt * .1 && sir.z > 3.5 && sir.z < 11) { sir.pause = .8 + Math.random(); sir.look = sir.f + 180; } };
  sir.sees = (x, z) => { const d = Math.hypot(x - sir.x, z - sir.z); return d < 1.1 || (d < 9 && Math.abs(angle(bearing(sir.x, sir.z, x, z), sir.f)) < 52); };
  return sir;
}
export const benches = SEATS.filter(s => s.i !== 1), HANDS = POSE({ aL: [-.3, .1, .5], aR: [-.3, .1, .5] });
