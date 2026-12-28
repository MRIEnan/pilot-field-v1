// The penalty: aim with the pointer (or arrows), hold to build power, let go to shoot.
import * as THREE from 'three';
import { GOAL, HALF, BAR, SPOT, SX, SZ, goalPt, SAMAD, KEEPER, kit } from './pitch.js';
import { stand, ready, dive, kick, cheer, stride, blend, POSE, bearing } from './people.js';

const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
export class Penalty {
  constructor() { this.aim = [1.6, 1.1]; this.shots = 0; this.goals = 0; this.reset(0); }
  reset(t) { this.phase = 'aim'; this.t0 = t; this.power = 0; this.held = -1; this.result = null; }
  hold(t) { if (this.phase === 'aim' && this.held < 0) this.held = t; }
  charge(t) { return this.held < 0 ? 0 : Math.min(1, (t - this.held) / 1.15); }
  release(t, seed = Math.random()) {
    if (this.phase !== 'aim' || this.held < 0) return; const p = Math.max(.12, this.charge(t)); this.held = -1; this.shoot(t, p, seed);
  }
  shoot(t, p, seed, keeperSide) {
    const wild = Math.max(0, p - .82) / .18, [ax, ay] = this.aim, r1 = rnd(seed + 1) - .5, r2 = rnd(seed + 2) - .5;
    this.end = [ax + r1 * (.85 + wild * 1.5), Math.max(.12, ay * (.55 + .5 * Math.min(1, p / .8)) + r2 * .5 + wild * (.2 + rnd(seed + 3) * 1.5))]; this.fly = 1.02 - .52 * p; this.p = p;
    const reads = rnd(seed + 4) < .56; this.side = keeperSide ?? (reads ? Math.sign(this.end[0]) || 1 : -Math.sign(this.end[0]) || 1); if (Math.abs(ax) < .9 && !keeperSide) this.side = rnd(seed + 5) < .4 ? 0 : rnd(seed + 6) < .5 ? 1 : -1;
    this.phase = 'run'; this.t0 = t; this.shots++;
    // The keeper covers more ground the longer the ball is in the air.
    const reach = this.side ? 1.35 + Math.max(0, this.fly - .3) * 3.1 : .95, x = this.end[0] * (this.side || 1), y = this.end[1];
    const cover = this.side ? x > .1 && x < reach + .45 && y < 2.15 - .28 * x : Math.abs(this.end[0]) < reach && y < 2.2, inside = Math.abs(this.end[0]) < HALF - .1 && y < BAR - .1, post = !inside && Math.abs(this.end[0]) < HALF + .16 && y < BAR + .16;
    this.result = cover && inside ? 'save' : inside ? 'goal' : post ? 'post' : 'miss'; if (this.result === 'goal') this.goals++;
  }
  events(a, b) { const k = this.t0 + .92, o = []; if (this.phase !== 'run') return o; if (a < k && b >= k) o.push('kick'); const h = k + this.fly; if (a < h && b >= h) o.push(this.result); return o; }
  done(t) { return this.phase === 'run' && t > this.t0 + .92 + this.fly + 2.6; }
  ball(t) {
    if (this.phase === 'aim') return [SX, GOAL.y + .11, SZ];
    const k = (t - this.t0 - .92) / this.fly; if (k <= 0) return [SX, GOAL.y + .11, SZ]; const [ex, ey] = this.end;
    if (k <= 1) return goalPt(ex * k, .11 + (ey - .11) * k + (ey < .5 ? .1 : .55) * Math.sin(Math.PI * k) * (1 - this.p * .6), SPOT * (1 - k));
    const s = (k - 1) * this.fly, fall = y => Math.max(.11, y + (this.result === 'save' ? 1.6 * s : 0) - 4.9 * s * s);
    if (this.result === 'goal') { const d = Math.min(.55 + 1.05 * (1 - Math.min(1, fall(ey) / 2.4)), s * 9); return goalPt(ex * (1 - Math.min(.06, s * .05)), fall(ey), -d); }
    if (this.result === 'save') return goalPt(ex + this.side * s * 1.2, fall(ey), Math.min(5.5, s * 5));
    if (this.result === 'post') return goalPt(ex + Math.sign(ex) * s * .8, fall(ey), Math.min(6, s * 6));
    return goalPt(ex + ex * .1 * s * 9, ey < BAR ? Math.max(.11, ey - 4.9 * s * s) : Math.max(.11, ey + 1.5 * s - 4.9 * s * s), -Math.min(9, s * 11));
  }
  draw(crowd, t, who = kit(SAMAD, true)) {
    const EAST = bearing(SX, SZ, GOAL.x, GOAL.z), [bx, , bz] = [SX, 0, SZ], u = t - this.t0, back = [bx - GOAL.n[0] * 3.1 - GOAL.r[0] * 1, bz - GOAL.n[1] * 3.1 - GOAL.r[1] * 1], plant = [bx - GOAL.n[0] * .38 - GOAL.r[0] * .22, bz - GOAL.n[1] * .38 - GOAL.r[1] * .22];
    let q, x, z, f = EAST;
    if (this.phase === 'aim') { [x, z] = back; q = stand(t, .1); f = bearing(x, z, GOAL.x, GOAL.z); }
    else {
      const k = Math.min(1, u / .72); x = back[0] + (plant[0] - back[0]) * k; z = back[1] + (plant[1] - back[1]) * k; f = bearing(back[0], back[1], bx, bz) + (EAST - bearing(back[0], back[1], bx, bz)) * k;
      q = u < .72 ? blend(stand(t, .1), stride(u * 9.5, .75 * k), Math.min(1, u * 5)) : u < 1.35 ? blend(stride(.72 * 9.5, .75), kick((u - .72) / .42 * .5 + .02), Math.min(1, (u - .72) * 14)) : null;
      const over = u - .92 - this.fly; if (!q) q = blend(kick(1), stand(t, .1), Math.min(1, (u - 1.35) * 3));
      if (over > .25) q = blend(q, this.result === 'goal' ? cheer(t, .2) : POSE({ aL: [2.5, .5, 2], aR: [2.5, .5, 2], nod: .5, lean: .15 }), Math.min(1, (over - .25) * 3));
    }
    crowd.draw(who, q, x, GOAL.y, z, f); this.kicker = [x, z];
    const sway = this.phase === 'aim' ? Math.sin(t * 1.9) * .5 : 0, dk = this.phase === 'run' ? Math.max(0, Math.min(1, (u - .84) / Math.max(.42, this.fly * .92))) : 0, e = dk * (2 - dk), go = (this.side || 0) * e * (.35 + Math.min(1.35, Math.abs(this.end?.[0] ?? 0) * .4)), high = this.end ? Math.min(.75, this.end[1] * .32) : 0;
    const [kx, , kz] = goalPt(sway + go, 0, .35), after = this.phase === 'run' ? Math.max(0, u - .92 - this.fly) : 0;
    // He faces the kicker, so his left is the shooter's right.
    crowd.draw(KEEPER, this.side && dk ? blend(ready(t), dive(1, -this.side), e) : ready(t), kx, GOAL.y + (this.side ? Math.sin(Math.min(1, dk * .8 + after * 1.4) * Math.PI) * high + .1 * e : 0), kz, EAST + 180);
    return this.ball(t);
  }
}
export const penaltyCam = asp => { const back = asp < .8 ? 8.6 : 6.4, [x, , z] = goalPt(-.35, 0, SPOT + back), t = goalPt(0, asp < .8 ? 1.0 : 1.35, 0); return [x, asp < .8 ? 2.7 : 2.15, z, ...t, asp < .8 ? 47 : 42]; };
export const pointerToGoal = (ndc, camera, ray) => {
  ray.setFromCamera(ndc, camera); const n = new THREE.Vector3(GOAL.n[0], 0, GOAL.n[1]), p = new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(GOAL.x, 0, GOAL.z)), h = ray.ray.intersectPlane(p, new THREE.Vector3()); if (!h) return null;
  const s = (h.x - GOAL.x) * GOAL.r[0] + (h.z - GOAL.z) * GOAL.r[1]; return [Math.max(-3.9, Math.min(3.9, s)), Math.max(.15, Math.min(2.7, h.y - GOAL.y))];
};
