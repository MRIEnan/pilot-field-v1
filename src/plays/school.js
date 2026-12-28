// What the escape and the bar share: walking in and out of the building with one's own eyes or from behind, crouching, and being seen.
import { stand, stride, blend, POSE } from '../people.js';
import { D, cl, mix, turnTo } from './run.js';
import { AD, inv, BEAR, FL, FH, enter, tread, back, roof, dim, sees, furnish, theLong } from '../inside.js';
export * from '../inside.js';
export const SIR = { face: 'sir', top: '#d5dbe6', bottom: '#2b2f38', long: true, skin: '#a06a47', h: 1.05, seed: .3, hair: '#3a3634' }, SIR2 = { ...SIR, top: '#c9b98f', seed: .7 }, SIR3 = { ...SIR, top: '#b9cbb6', seed: .5 };
export const WRITE = t => POSE({ aR: [1.95 + .04 * Math.sin(t * 6), .1, .55 + .04 * Math.cos(t * 5)], arms: [0, 1] }), LOW = POSE({ lean: .62, nod: -.42, lL: [1.25, .12, 1.75], lR: [.55, .12, 1.75], aL: [.75, .15, 1.0], aR: [.55, .15, 1.0] });
export const crouched = (ph, go) => { const s = Math.sin(ph) * go; return { ...LOW, lL: [.95 + .4 * s, .12, 1.72 - .2 * s], lR: [.95 - .4 * s, .12, 1.72 + .2 * s], aL: [.65 - .3 * s, .15, 1], aR: [.65 + .3 * s, .15, 1] }; };
export function walker(e, a, o, lv, psi) {
  const m = { ...enter(a, o, lv), f: psi + BEAR, yaw: psi + BEAR, pitch: -.03, v: 0, ph: 0, low: false, eyes: true, h: 1.45, sit: false, back: 0, cam: null, bob: 0 }; let was = null, tone = -1;
  return Object.assign(m, {
    // Stick or keys, relative to where one looks.
    steer(dt, top = null) { const [mx, my] = e.move(), l = Math.min(1, Math.hypot(mx, my)), run = e.keys.has('shift') || e.held.has('run'), fast = top ?? (m.low ? 1.35 : run ? 4.6 : m.p ? 2.0 : 2.3); m.run = run && !m.low && l > .1; m.v += ((l > .08 ? fast * l : 0) - m.v) * Math.min(1, dt * 7);
      if (l > .08) { const want = m.yaw + Math.atan2(mx, my) / D; m.f += turnTo(m.f, want) * Math.min(1, dt * 10); if (e.touch && !m.eyes && my > -.3) m.yaw += turnTo(m.yaw, m.f) * Math.min(1, dt * 1.2); } m.on(dt); },
    on(dt, r = .21) { const s = m.f * D; if (m.v > .03 && !tread(m, e.world, Math.sin(s) * m.v * dt, -Math.cos(s) * m.v * dt, dt, r)) m.v *= .5; else if (m.v <= .03) tread(m, e.world, 0, 0, dt, 0); const k = cl(m.v - 1.9); m.ph += m.v * dt / (.61 + .45 * k + .12 * Math.max(0, m.v - 3)) * Math.PI; },
    look(dx, dy) { m.yaw += dx * .25; m.pitch = cl(m.pitch - dy * .0042, -1.1, .8); },
    place(a, o, lv, psi) { Object.assign(m, enter(a, o, lv), { f: psi + BEAR, v: 0 }); m.yaw = m.f; m.pitch = -.03; m.cam = null; },
    pose(t) { if (m.low) return crouched(m.ph, cl(m.v)); const run = cl(m.v - 1.9), g = Math.min(1, m.v / .7); return g < 1 ? blend(stand(t, .1), stride(m.ph, run), g) : stride(m.ph, run); },
    // own: whether one sees with one's own eyes. The body is left out of the picture then.
    shoot(dt, eye = null) {
      const tall = e.camera.aspect < 1, a = m.yaw * D, c = Math.cos(m.pitch); m.h += ((eye ?? (m.low ? .86 : 1.46)) - m.h) * Math.min(1, dt * 7); m.bob = Math.sin(m.ph) * .028 * cl(m.v / 3);
      if (m.eyes) { const y = m.y + m.h + Math.abs(m.bob), w = [m.x, y, m.z]; m.cam = m.cam ? m.cam.map((v, i) => Math.abs(w[i] - v) > 2 ? w[i] : v + (w[i] - v) * Math.min(1, dt * 16)) : w; const q = m.cam, p = m.pitch - (tall ? .06 : 0); e.shootCam([q[0], q[1], q[2], q[0] + Math.sin(a) * Math.cos(p), q[1] + Math.sin(p), q[2] - Math.cos(a) * Math.cos(p), tall ? 78 : 66 + 6 * cl((m.v - 3) / 2)]); if (tall) { e.camera.fov = 90; e.camera.updateProjectionMatrix(); } }
      else { const far = m.p ? tall ? 2.9 : 2.5 : tall ? 5 : 4.4, dx = -Math.sin(a), dz = Math.cos(a); let r = m.p ? back(m, dx, dz, far) : far; if (!m.p) for (let d = .6; d <= far; d += .3) if (e.world.blocked(m.x + dx * d, m.z + dz * d)) { r = Math.max(.9, d - .3); break; } m.r = r < (m.r ?? r) ? r : (m.r ?? r) + (r - (m.r ?? r)) * Math.min(1, dt * 4); const ty = m.y + m.h + .02; let y = ty + .42 - Math.sin(m.pitch) * m.r; if (m.p) y = Math.min(y, roof(m)); y = Math.max(y, m.y + .35); e.shootCam([m.x + dx * m.r * c, y, m.z + dz * m.r * c, m.x + Math.sin(a) * 1.5, ty - .1 + Math.sin(m.pitch) * .8, m.z - Math.cos(a) * 1.5, tall ? 72 : 62]); }
      const k = dim(m.p); if (was === null || tone !== e.tone) { was = e.renderer.toneMappingExposure; tone = e.tone; } m.lit = (m.lit ?? k) + (k - (m.lit ?? k)) * Math.min(1, dt * 3); e.renderer.toneMappingExposure = was * mix(1, 1.95, m.lit); },
    draw(w, t, q) { if (!m.eyes && !(m.p && m.r < .85)) e.crowd.draw(w, q ?? m.pose(t), m.x, m.y, m.z, m.f); }, end() { if (was !== null && tone === e.tone) e.renderer.toneMappingExposure = was; }, focus: () => [m.x, m.z, m.p ? 17 : 36],
  });
}
export const putIn = (e, w, q, a, o, y, psi) => { const p = AD(a, o); e.crowd.draw(w, q, p[0], y, p[2], psi + BEAR); };
// A teacher on a floor: strolls between two ends, stops, sometimes looks into a room.
export const teacher = (w, a, o, lv, ends) => ({ w, a, o, lv, psi: 180, v: 0, ph: 0, to: ends?.[0] ?? a, ends, rest: 0, peep: 0 });
export function stroll(s, dt, doors = []) {
  const was = s.a; if (s.rest > 0) { s.rest -= dt; s.v = 0; if (s.peep) s.psi += turnTo(s.psi, -90) * Math.min(1, dt * 5); if (s.rest <= 0) { s.peep = 0; if (Math.abs(s.a - s.to) < .15) s.to = Math.abs(s.to - s.ends[0]) < .5 ? s.ends[1] - Math.random() * 2 : s.ends[0] + Math.random() * 2; } }
  else { const g = Math.sign(s.to - s.a); s.v = 1.05; s.a += g * s.v * dt; s.ph += s.v * dt / .61 * Math.PI; s.psi += turnTo(s.psi, g > 0 ? 0 : 180) * Math.min(1, dt * 6); if (Math.abs(s.to - s.a) < .1) s.rest = 1.2 + Math.random() * 2; else if (doors.some(d => (was - d) * (s.a - d) <= 0 && s.a !== was) && Math.random() < .55) { s.rest = 1.9; s.peep = 1; } }
}
export const drawTeacher = (e, s, t, q) => putIn(e, s.w, q ?? (s.v ? stride(s.ph, 0) : stand(t, s.w.seed)), s.a, s.o, FL + s.lv * FH + (s.up || 0), s.psi);
// How strongly a teacher sees m now, 0 to about 1.6 a second: nearness, the way he faces, and what one hides behind.
export function sight(s, m, half = 62, far = 15) {
  if (m.p && (m.p.st != null || m.p.lv !== s.lv) || !m.p && s.lv) return 0; const [a, o] = m.p ? [m.p.a, m.p.o] : inv(m.x, m.z), d = Math.hypot(a - s.a, o - s.o); if (d > far) return 0; const off = Math.abs(turnTo(s.psi, Math.atan2(o - s.o, a - s.a) / D)); if (off > half && !(d < 1.1 && !m.low)) return 0;
  if (!sees(s.a, s.o, a, o, s.lv, m.low)) return 0; return (.25 + 1.35 * (1 - d / far)) * (m.low ? .5 : 1) * (m.run ? 1.35 : 1);
}
export const seenWord = k => k < .08 ? 'কেউ দেখছে না' : k < .35 ? 'চোখে পড়া: কম' : k < .7 ? 'চোখে পড়া: বেশি' : 'প্রায় ধরা!';
export { furnish, theLong, mix, cl, D, turnTo };

// Footsteps under the background sounds: nothing when still, soft when bent low, quick when running.
export function feet(e, base) { const B = { still: base, low: { ...base, steps: .1 }, walk: { ...base, steps: .3 }, run: { ...base, runs: .5 } }; return me => e.bed(B[me.v < .3 ? 'still' : me.v > 2.6 ? 'run' : me.low ? 'low' : 'walk']); }
