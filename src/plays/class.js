// Going about in the classroom itself: between the benches, up to the board, to the windows.
import { SEATS } from './room.js';
import { sit, stand } from '../people.js';
import { man, body, aisle, D, cl } from './run.js';
export default function (e) {
  const some = SEATS.filter(s => (s.n * 7) % 5 < 2), me = man(0, 1.4, 180); e.room.write('', ['আজকের পড়া', 'পৃষ্ঠা ৪২'], 'নবম শ্রেণি');
  let off = 0, own = false; const fits = (x, z) => x > -4.4 && x < 4.4 && z > .35 && z < 12.3;
  return { stick: 1, look: 1, gaze: 1, key(k) { if (k === 'v') own = !own; }, turn(dx, dy) { me.yaw += dx * .25; e.view.pitch = cl(e.view.pitch - dy * .004, -.5, .5); }, begin() {},
    frame(dt, t) { aisle(e, me, dt, 1.7); for (const s of some) { const w = e.boy(10 + s.n), q = s.n % 3 ? sit(t, w.seed) : e.P.chat(t, w.seed, s.i > 1 ? -1 : 1); e.sitting(s, q, w); } [[-3.9, 1.5, 100, 1], [-3.3, 1.7, 260, 3]].forEach(([x, z, f, i]) => e.put(e.boy(i), stand(t, i), x, z, f)); if (own) { e.eye(me.x, 1.5 + Math.abs(Math.sin(me.ph)) * .02 * Math.min(1, me.v), me.z, me.yaw, e.view.pitch - .1, 66); return; } e.put(e.boy(0), body(me, t), me.x, me.z, me.f); // With a wall behind him the camera goes round to the side, so that he stays in the picture.
      const y = me.yaw * D, free = document.body.classList.contains('gazing'), R = !free ? 2.1 : [2.1, 1.8, 1.5, 1.2, .9].find(r => fits(me.x - Math.sin(y) * r, me.z + Math.cos(y) * r)) ?? .7, at = a => [me.x - Math.sin(y + a) * R, me.z + Math.cos(y + a) * R], want = free ? 0 : [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2, -2].find(a => fits(...at(a))) ?? 0; off += (want - off) * Math.min(1, dt * 4 || 1); const [cx, cz] = at(off), k = 1.6 * Math.max(0, Math.cos(off)); e.cam([cl(cx, -4.4, 4.4), 2.15 - e.view.pitch, cl(cz, .35, 12.3), me.x + Math.sin(y) * k, 1.25 + e.view.pitch, me.z - Math.cos(y) * k, 60]); } };
}
