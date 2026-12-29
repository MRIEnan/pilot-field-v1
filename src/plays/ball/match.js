// The rules and minds of the field football, without a picture: metres on the pitch, u towards the goal team 0 attacks, w across. Runs the same in a page and in a test.
const D = Math.PI / 180, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, turn = (a, b) => ((b - a + 540) % 360 + 360) % 360 - 180, hyp = Math.hypot;
export const DT = 1 / 60, R = .11, HIT = .5, TOUCH = .36;
export const face = (u0, w0, u1, w1) => Math.atan2(u1 - u0, -(w1 - w0)) / D, way = f => [Math.sin(f * D), -Math.cos(f * D)];
// Where the men of a side stand, as parts of the half length and half width; the first is the keeper or the last man.
const FORM = { 3: [[-.8, 0], [-.35, -.45], [-.1, .4]], 4: [[-.86, 0], [-.5, -.45], [-.45, .45], [-.08, 0]], 5: [[-.9, 0], [-.55, -.45], [-.55, .45], [-.2, -.1], [-.02, .35]], 6: [[-.93, 0], [-.6, -.45], [-.62, .4], [-.3, 0], [-.05, -.45], [-.03, .45]], 7: [[-.95, 0], [-.64, -.5], [-.7, .02], [-.62, .52], [-.32, -.25], [-.28, .3], [-.03, 0]] };
export class Match {
  // o: L, B half sizes; G half the goal, H its height; n men a side; keeper; left seconds; level 0..1 of the others; seed.
  constructor(o) {
    Object.assign(this, { level: .5, left: 150, keeper: true, seed: 1 }, o); this.t = 0; this.score = [0, 0]; this.events = []; this.stop = 0; this.over = false; this.first = 0; this.human = [0, null]; this.input = [{ u: 0, w: 0, run: 0 }, { u: 0, w: 0, run: 0 }]; this.stats = [{ shots: 0, saves: 0, pass: 0, good: 0, took: 0 }, { shots: 0, saves: 0, pass: 0, good: 0, took: 0 }];
    this.men = [0, 1].flatMap(s => FORM[this.n].map((h, i) => ({ s, i, home: [h[0] * this.L, h[1] * this.B], u: 0, w: 0, f: 0, v: 0, ph: i, wind: 1, act: null, think: 0, plan: null, down: 0, lag: this.rnd() }))); this.ball = { u: 0, w: 0, y: 0, vu: 0, vw: 0, vy: 0, spin: 0, own: null, last: null, since: 0, f: 0, x: 0, squash: 0 }; this.pick = [null, null]; this.kickoff(0);
  }
  rnd() { this.seed = this.seed + 0x6D2B79F5 | 0; let t = Math.imul(this.seed ^ this.seed >>> 15, 1 | this.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  say(k, x = {}) { this.events.push({ k, ...x }); }
  side(s) { return this.men.filter(m => m.s === s); }
  kickoff(s) {
    this.first = s; for (const m of this.men) { const d = m.s ? -1 : 1; m.u = d * Math.min(m.s === s ? -1.4 : -2.8, m.home[0]); m.w = d * m.home[1]; m.f = d * 90; m.v = 0; m.act = null; m.plan = null; m.down = 0; } const d = s ? -1 : 1, q = this.men[(s + 1) * this.n - 1]; q.u = -d * .45; q.w = 0; this.have(q); this.ball.last = q; this.pick[s] = q; const o = this.side(1 - s); this.pick[1 - s] = o[o.length - 1]; this.hold = .7; this.fresh = q; this.restart = null; Object.assign(this.ball, { u: q.u + d * (TOUCH + .1), w: q.w, y: 0, squash: 0, kind: '' });
  }
  have(m) { const b = this.ball; if (this.fresh && this.fresh !== m) this.fresh = null; b.own = m; b.since = 0; b.f = m.f; b.x = 0; b.vu = b.vw = b.vy = b.spin = 0; b.keep = this.keeper && !m.i; m.plan = null; m.think = .15 + .25 * this.rnd(); if (this.human[m.s] !== null && (m.i || !this.keeper)) this.pick[m.s] = m; }
  // ---- what a player may ask for
  // k: pass (p: 0 on the ground to a mate near by … 1 long and high), through, shot (p: how hard), feint, tackle, press, swap
  ask(s, k, p = 0) {
    const m = this.pick[s], b = this.ball; if (!m || this.over || this.stop || this.restart || m.down > 0) return false;
    if (b.own === m) { if (m.act) return false; if (k === 'pass') return this.pass(m, p, this.aim(s)); if (k === 'through') return this.through(m, this.aim(s)); if (k === 'shot') return this.shoot(m, p, this.aim(s)); if (k === 'feint') return this.feint(m, this.aim(s)); return false; }
    if (k === 'tackle' && !m.act && !(b.own && b.own.s === s)) { m.act = { k: 'tackle', t: 0 }; return true; } if (k === 'press') { this.pressing = [this.pressing?.[0] ?? 0, this.pressing?.[1] ?? 0]; this.pressing[s] = 1.6; return true; }
    if (k === 'swap') { const L = this.side(s).filter(q => q !== m && (q.i || !this.keeper) && q.down <= 0).sort((p, q) => hyp(p.u - b.u, p.w - b.w) - hyp(q.u - b.u, q.w - b.w)); if (L[0]) { this.pick[s] = L[0]; this.swapped = .9; } return true; } return false;
  }
  aim(s) { const q = this.input[s]; return hyp(q.u, q.w) > .25 ? face(0, 0, q.u, q.w) : null; }
  // How open the way from one place to another is: metres to the nearest foe beside it, sooner foes counting less.
  lane(s, u0, w0, u1, w1) { const du = u1 - u0, dw = w1 - w0, l = hyp(du, dw) || 1; let best = 9; for (const q of this.men) { if (q.s === s) continue; const a = ((q.u - u0) * du + (q.w - w0) * dw) / l; if (a < .3 || a > l + 1.2) continue; best = Math.min(best, Math.abs((q.u - u0) * dw - (q.w - w0) * du) / l - a * .06); } return best; }
  mate(m, dir, far, lead) {
    const t = m.s ? -1 : 1, mine = dir !== null; let best = null, k0 = -99; for (const q of this.men) {
      if (q.s !== m.s || q === m || q.down > 0 || this.keeper && !q.i && (!mine || hyp(q.u - m.u, q.w - m.w) < 6)) continue; const [a, c] = way(q.f), d0 = hyp(q.u - m.u, q.w - m.w), tm = d0 / 13, go = Math.min(1, q.v / 3), qu = cl(q.u + a * q.v * tm * .8 + (lead ? t * (3.2 + go * 2.5) : 0), -this.L + .6, this.L - .8), qw = cl(q.w + c * q.v * tm * .8, -this.B + .5, this.B - .5), d = hyp(qu - m.u, qw - m.w); if (d < 1.6 || d > (far ? 60 : 24)) continue;
      const f = face(m.u, m.w, qu, qw), off = Math.abs(turn(mine ? dir : m.f, f)), free = Math.min(...this.men.filter(p => p.s !== m.s).map(p => hyp(p.u - qu, p.w - qw))); let k = -off / (mine ? 24 : 120) + Math.min(3, this.lane(m.s, m.u, m.w, qu, qw)) * (mine ? .35 : .9) + Math.min(4, free) * (mine ? .1 : .3) + (qu - m.u) * t * (mine ? .02 : .13) - (far ? Math.abs(d - 16) * .05 : d * .04); if (mine && off > 75) k -= 3; if (k > k0) { k0 = k; best = { q, u: qu, w: qw, d, f, k, off }; } } return best;
  }
  pass(m, p, dir) {
    const far = p > .35, g = this.mate(m, dir, far, false); let u, w; if (g && g.off < 80 | dir === null) { u = g?.u; w = g?.w; } if (u === undefined) { const [a, c] = way(dir ?? m.f), d = 7 + 12 * p; u = m.u + a * d; w = m.w + c * d; } const d = hyp(u - m.u, w - m.w); this.stats[m.s].pass++; m.to = g?.q ?? null;
    if (!far) return this.strike(m, u, w, cl(3.3 + d * .84, 4.6, 15), 0, 0, 'pass'); const T = cl(.62 + d * .036, .7, 1.7); return this.strike(m, u, w, d / T * 1.06, 4.905 * T * .94, 0, 'long');
  }
  through(m, dir) { const g = this.mate(m, dir, true, true); if (!g) return this.pass(m, 0, dir); this.stats[m.s].pass++; m.to = g.q; g.q.dash = { u: g.u, w: g.w, t: 2 }; return this.strike(m, g.u, g.w, cl(4.4 + g.d * .86, 6, 17), g.d > 13 && this.lane(m.s, m.u, m.w, g.u, g.w) < .7 ? 3.4 : 0, 0, 'through'); }
  shoot(m, p, dir) {
    const t = m.s ? -1 : 1, d = hyp(t * this.L - m.u, m.w), k = this.men.find(q => q.s !== m.s && !q.i); this.stats[m.s].shots++; let side; const [, c] = dir === null ? [0, 0] : way(dir), human = this.human[m.s] !== null; if (dir !== null && Math.abs(c) > .22) side = Math.sign(c); else side = (k?.w ?? 0) > 0 ? -1 : 1;
    // Too soft and a keeper has time; too hard and it flies: best near .7. The faster one runs and the further it is, the wider it goes.
    const miss = (human ? .16 : .42 - .2 * this.level) + d * (.012 + .03 * Math.max(0, p - .8)) + (m.v > 5 ? .12 : 0), gw = side * this.G * (.74 - .1 * this.rnd()) + (this.rnd() - .5) * 2 * miss, v = mix(11, 24, p), T = d / v, hi = this.H * cl(.12 + p * .62 + (p > .86 ? (p - .86) * 5.5 : 0) + (this.rnd() - .5) * .18), curl = -side * (p > .3 ? 2.6 + 3.6 * this.rnd() : 1); return this.strike(m, t * this.L, gw, v, (hi - R) / T + 4.905 * T, curl, 'shot');
  }
  // One step aside with the ball: a foe who lunges just then is left behind.
  feint(m, dir) { if (m.tired > 0) return false; const a = dir === null ? 0 : turn(m.f, dir), s = Math.abs(a) > 12 ? Math.sign(a) : this.rnd() < .5 ? 1 : -1; m.act = { k: 'feint', t: 0, s, f: m.f }; m.tired = 1.1; const b = this.ball; for (const q of this.men) if (q.s !== m.s && q.down <= 0 && hyp(q.u - m.u, q.w - m.w) < 2.1 && Math.abs(turn(m.f, face(m.u, m.w, q.u, q.w))) < 100 && (q.act?.k === 'tackle' || this.rnd() < (this.human[q.s] !== null ? 0 : .62 - .3 * this.level))) q.down = .75; this.say('feint', { m }); return true; }
  // The foot is drawn back; the ball leaves only when it meets it.
  strike(m, u, w, v, vy, spin, kind) { const held = this.ball.keep; this.ball.keep = false; m.act = { k: 'kick', t: 0, T: held ? .36 : kind === 'shot' ? .2 : .15, u, w, v, vy, spin, kind, f0: m.f, f1: face(m.u, m.w, u, w), v0: m.v }; return true; }
  release(m) {
    if (this.ball.own !== m) { m.act.gone = true; return; } // someone else has had it meanwhile: the foot swings through the air
    const a = m.act, b = this.ball, f = face(b.u, b.w, a.u, a.w), d = hyp(a.u - b.u, a.w - b.w); let [x, c] = way(f); if (a.spin) { const T = d / a.v, off = .5 * a.spin * T * T, r = Math.atan2(off, d), cs = Math.cos(r), sn = Math.sin(r); [x, c] = [x * cs + c * sn, c * cs - x * sn]; } const e = this.human[m.s] !== null ? .4 : 1.6 - this.level; { const r = (this.rnd() - .5) * 2 * e * D * (a.kind === 'shot' ? .4 : 1.2), cs = Math.cos(r), sn = Math.sin(r); [x, c] = [x * cs + c * sn, c * cs - x * sn]; }
    Object.assign(b, { own: null, last: m, since: 0, vu: x * a.v, vw: c * a.v, vy: a.vy, spin: a.spin, y: 0, kind: a.kind, squash: 2, keep: false }); a.gone = true; this.say('kick', { m, kind: a.kind, v: a.v }); if (a.kind === 'shot') { const g = this.men.find(q => q.s !== m.s && !q.i); if (this.keeper) { g.dive = null; g.react = .16 + .16 * this.rnd() - .06 * this.level; } }
  }
  // ---- one step of time
  step(dt = DT) {
    if (this.over) return; this.t += dt; this.tick = (this.tick ?? 0) + 1; const b = this.ball; if (this.swapped > 0) this.swapped -= dt; if (this.pressing) this.pressing = this.pressing.map(v => v - dt); if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) this.say('go'); for (const m of this.men) m.v = 0; return; }
    if (this.stop > 0) { this.fly(dt); for (const m of this.men) { m.v *= Math.exp(-dt * 2.4); const [a, c] = way(m.f); m.u += a * m.v * dt; m.w += c * m.v * dt; if (m.act) this.acting(m, dt); } if ((this.stop -= dt) <= 0) { this.stop = 0; if (this.left <= 0) this.end(); else this.kickoff(1 - this.scored); } return; }
    if (this.restart) return this.again(dt);
    this.left -= dt; b.since += dt; this.choose(dt); for (const m of this.men) this.mind(m, dt); this.apart(); if (b.own) this.dribble(dt); else this.fly(dt); if (!this.stop) this.meet(dt); if (this.left <= 0 && !this.stop && (b.own || hyp(b.vu, b.vw) < 7 || this.left < -3)) this.end();
  }
  end() { this.over = true; this.say('end'); }
  // The one a human steers: on the ball, else whoever gets there first; it does not jump about.
  choose() { const b = this.ball; for (const s of [0, 1]) if (this.human[s] !== null) { const own = b.own; if (own?.s === s && (own.i || !this.keeper)) { this.pick[s] = own; continue; } if (this.swapped > 0) continue; const T = m => this.reach(m).t + (m === this.pick[s] ? 0 : .55), L = this.side(s).filter(m => (m.i || !this.keeper) && m.down <= 0); const to = b.last?.s === s && b.last.to && !own && b.last.to.i && b.since < 1.6 ? b.last.to : L.length ? L.reduce((p, q) => T(q) < T(p) ? q : p) : null; if (to && to !== this.pick[s] && !(this.pick[s]?.act)) this.pick[s] = to; } }
  // Where and when a man can meet the ball as it rolls now.
  reach(m, top = 5.4) {
    const k = this.tick; if (m.rk === k && m.rt === top) return m.rr; const b = this.ball; let r = null; if (b.own) { const [a, c] = way(b.own.f), d = hyp(b.u - m.u, b.w - m.w), t = d / (top + 1); r = { u: b.u + a * b.own.v * t * .7, w: b.w + c * b.own.v * t * .7, t: d / top }; }
    else { const P = this.path(); for (let i = 0; i < P.length; i += 3) { const t = i / 30; if (P[i + 2] < 1 && hyp(P[i] - m.u, P[i + 1] - m.w) < .5 + top * Math.max(0, t - .12)) { r = { u: P[i], w: P[i + 1], t }; break; } } if (!r) { const u = P[P.length - 3], w = P[P.length - 2]; r = { u, w, t: 3 + hyp(u - m.u, w - m.w) / top }; } }
    m.rk = k; m.rt = top; return m.rr = r;
  }
  // The way a loose ball will go, a tenth of a second at a time: worked out once a step for all.
  path() { if (this.pk === this.tick) return this.pp; const b = this.ball, P = []; let { u, w, vu, vw, y, vy } = b; for (let i = 0; i < 30; i++) { P.push(u, w, y); vy -= .981; y += vy * .1; if (y < 0) { y = 0; vy = vy < -1.4 ? -vy * .5 : 0; } const k = Math.exp(-.1 * (y > .1 ? .12 : .62)); vu *= k; vw *= k; u += vu * .1; w += vw * .1; } this.pk = this.tick; return this.pp = P; }
  move(m, tu, tw, v, dt, near = .25, look = null) { const d = hyp(tu - m.u, tw - m.w), want = d > near ? Math.min(v, d * 2.6) : 0; m.v += cl(want - m.v, -11 * dt, 7.5 * dt); if (d > near) { const f = face(m.u, m.w, tu, tw), a = turn(m.f, f); m.f += a * Math.min(1, dt * (Math.abs(a) > 90 ? 11 : 8)); if (Math.abs(a) > 70) m.v *= 1 - Math.min(1, dt * 4); } else if (look !== null) m.f += turn(m.f, look) * Math.min(1, dt * 7); this.go(m, dt); }
  go(m, dt) { const [a, c] = way(m.f); m.u = cl(m.u + a * m.v * dt, -this.L - 1.4, this.L + 1.4); m.w = cl(m.w + c * m.v * dt, -this.B - 1, this.B + 1); m.ph += m.v * dt / (.61 + .45 * cl(m.v - 1.9) + .12 * Math.max(0, m.v - 3)) * Math.PI; }
  acting(m, dt) {
    const a = m.act, b = this.ball; a.t += dt;
    if (a.k === 'kick') { const T = a.T; if (!a.gone) { m.f += turn(m.f, a.f1) * Math.min(1, dt * 16); m.v = mix(m.v, a.v0 * .55, Math.min(1, dt * 9)); if (a.t >= T) this.release(m); } else m.v = mix(m.v, a.v0 * .45, Math.min(1, dt * 5)); if (a.t > T + .42) m.act = null; }
    else if (a.k === 'feint') { const f = a.f + a.s * (a.t < .16 ? -14 : 48); m.f += turn(m.f, f) * Math.min(1, dt * 15); m.v += ((a.t < .16 ? 2.4 : 6.2) - m.v) * Math.min(1, dt * 8); if (a.t > .46) m.act = null; }
    else if (a.k === 'tackle') { const f = face(m.u, m.w, b.u, b.w), d = hyp(b.u - m.u, b.w - m.w); if (a.t < .2 && d < 3) m.f += turn(m.f, f) * Math.min(1, dt * 12); m.v += ((a.t < .24 ? 6.4 : 1.6) - m.v) * Math.min(1, dt * 9); if (!a.done && a.t > .08 && a.t < .32 && b.y < .5 && d < .78 && b.own?.s !== m.s && !(b.own?.act?.k === 'feint') && !(b.keep)) { a.done = true; this.win(m); } if (a.t > .52) { m.act = null; if (!a.done) m.down = .28; } }
    this.go(m, dt);
  }
  win(m) { const was = this.ball.own; if (was) { was.act = null; was.down = .32; } this.stats[m.s].took++; this.have(m); this.ball.last = m; this.say('took', { m, from: was }); }
  mind(m, dt) {
    const b = this.ball, t = m.s ? -1 : 1, own = b.own, has = own === m; if (m.tired > 0) m.tired -= dt; if (m.dash && (m.dash.t -= dt) < 0) m.dash = null; if (m.down > 0) { m.down -= dt; m.v *= Math.exp(-dt * 7); this.go(m, dt); return; } if (m.act) return this.acting(m, dt); if (this.keeper && !m.i) return this.guard(m, dt);
    if (this.human[m.s] !== null && this.pick[m.s] === m) {
      const q = this.input[m.s], l = Math.min(1, hyp(q.u, q.w)), run = q.run && m.wind > .02; m.wind = cl(m.wind + dt * (run && l > .2 ? -.16 : .13)); const top = has ? run ? 5.7 : 4.1 : run ? 6.7 : 4.9; m.v += cl((l > .12 ? top * l : 0) - m.v, -13 * dt, 9 * dt); if (l > .12) { const a = turn(m.f, face(0, 0, q.u, q.w)); m.f += a * Math.min(1, dt * (has ? run ? 6.5 : 10 : 11)); if (Math.abs(a) > 80) m.v *= 1 - Math.min(1, dt * 5); }
      // Coming for a loose ball with the stick at rest, one goes to it by oneself.
      else if (!own && b.last?.to === m && b.since < 2.5) { const r = this.reach(m); return this.move(m, r.u, r.w, 5.2, dt, .15); } return this.go(m, dt);
    }
    if (has) return this.carry(m, dt); const top = 4.6 + 1.4 * (m.s === 1 || this.human[1] !== null ? this.level : .5);
    if (m.dash) return this.move(m, m.dash.u, m.dash.w, 6.5, dt, .3);
    // Who goes for the ball: the first of a side to reach it, a second when asked to press.
    const L = this.side(m.s).filter(q => (q.i || !this.keeper) && q.down <= 0 && !(this.human[m.s] !== null && q === this.pick[m.s])); L.sort((p, q) => this.reach(p).t - this.reach(q).t); const mineB = own?.s === m.s, far = this.human[m.s] !== null ? hyp(this.pick[m.s].u - b.u, this.pick[m.s].w - b.w) : 99, chase = !mineB && (L[0] === m && (far > 2.4 || this.pressing?.[m.s] > 0 || !own) || L[1] === m && this.pressing?.[m.s] > 0);
    if (chase) { const r = this.reach(m, top); if (own) { const g = -t * this.L, d = hyp(b.u - m.u, b.w - m.w), d1 = hyp(g - b.u, b.w), stand = d < 5 ? 1.05 : 0, tu = r.u + (g - b.u) / d1 * stand, tw = r.w - b.w / d1 * stand; if (d < 1.55 && b.since > .5 && m.i !== undefined && this.rnd() < dt * (.9 + 2 * this.level) && !own.act) m.act = { k: 'tackle', t: 0 }; return this.move(m, tu, tw, d < 2.5 ? Math.min(top, own.v + 1.2) : top, dt, .12, face(m.u, m.w, b.u, b.w)); } return this.move(m, r.u, r.w, top, dt, .1); }
    if (!this.keeper && !m.i && !mineB) { const g = -t * this.L, d = hyp(b.u - g, b.w) || 1, o = cl(d * .22, 1.1, 3); return this.move(m, g + (b.u - g) / d * o, b.w / d * o, top, dt, .25, face(m.u, m.w, b.u, b.w)); }
    this.place(m, dt, t, mineB, top);
  }
  // Without the ball: spread out and offer oneself in front, or stand between one's foe and the goal.
  place(m, dt, t, ours, top) {
    const b = this.ball, L = this.L, B = this.B; if ((m.think -= dt) < 0 || !m.spot) {
      m.think = .35 + .3 * this.rnd(); const hu = t * m.home[0], hw = t * m.home[1];
      if (ours || !b.own && b.last?.s === m.s) { let best = null, k0 = -99; const du = hu + b.u * .62 + t * L * .4; for (let i = 0; i < 9; i++) { const u = cl(du + (this.rnd() - .5) * L * .5, -L + 1, L - 1.6), w = cl(hw * 1.15 + (this.rnd() - .5) * B * .9, -B + .6, B - .6), free = Math.min(...this.men.filter(q => q.s !== m.s).map(q => hyp(q.u - u, q.w - w))), near = Math.min(...this.men.filter(q => q.s === m.s && q !== m).map(q => hyp((q.spot?.[0] ?? q.u) - u, (q.spot?.[1] ?? q.w) - w))), k = Math.min(4, free) * .5 + Math.min(5, near) * .5 + Math.min(2.5, this.lane(m.s, b.u, b.w, u, w)) * .7 - Math.abs(u - du) * .1 - hyp(u - m.u, w - m.w) * .12 + t * u * .06; if (k > k0) { k0 = k; best = [u, w]; } } m.spot = best; }
      else { const foes = this.men.filter(q => q.s !== m.s && (q.i || !this.keeper) && q !== b.own), mates = this.side(m.s).filter(q => q.i || !this.keeper), i = mates.indexOf(m), order = foes.sort((p, q) => t * p.u - t * q.u), f = order[(mates.length - 1 - i + order.length * 9) % order.length], g = -t * L; let best = f, k0 = 99; for (const q of foes) { const taken = mates.some(p => p !== m && p.mark === q && hyp(p.u - q.u, p.w - q.w) < hyp(m.u - q.u, m.w - q.w)), k = hyp(q.u - m.u, q.w - m.w) + (taken ? 9 : 0) + t * (q.u - g) * .12; if (k < k0) { k0 = k; best = q; } } m.mark = best ?? f; if (m.mark) { const q = m.mark, k = cl(.2 + hyp(q.u - b.u, q.w - b.w) * .015, .2, .42); m.spot = [mix(q.u, g, k), mix(q.w, 0, k)]; } else m.spot = [hu, hw]; }
    }
    this.move(m, m.spot[0], m.spot[1], hyp(m.spot[0] - m.u, m.spot[1] - m.w) > 4 ? top : 3.3, dt, .5, face(m.u, m.w, b.u, b.w));
  }
  // With the ball and no one steering: look up now and then, else run where there is room.
  carry(m, dt) {
    const t = m.s ? -1 : 1, L = this.L, g = t * L, d = hyp(g - m.u, m.w), foes = this.men.filter(q => q.s !== m.s && q.down <= 0), close = foes.reduce((a, q) => Math.min(a, hyp(q.u - m.u, q.w - m.w)), 99), lv = m.s === 1 || this.human[1] !== null ? this.level : .5;
    if ((m.think -= dt) < 0) {
      m.think = .22 + .22 * (1 - lv) + .15 * this.rnd(); const open = this.lane(m.s, m.u, m.w, g, 0), ang = Math.abs(turn(m.f, face(m.u, m.w, g, 0))), reachG = this.keeper ? 15 + 4 * lv : 8 + 2 * lv;
      if (d < reachG && ang < 95 && (open > .12 || d < 5) && this.rnd() < .3 + (reachG - d) * .08) return this.shoot(m, cl(.42 + d * .025 + .12 * this.rnd(), .3, .84), null);
      const p = this.mate(m, null, false, false); if (p && (close < 2.3 && p.k > .6 || p.k > 3.3 && this.rnd() < .3) && this.ball.since > .45) { if (t * (p.u - m.u) > 3 && this.rnd() < .3) return this.through(m, p.f); return this.pass(m, p.d > 15 ? .6 : 0, p.f); } if (close < 1.7 && !(m.tired > 0) && this.rnd() < .25 + .35 * lv) return this.feint(m, null);
      let best = null, k0 = -99; for (let i = -4; i <= 4; i++) { const f = face(m.u, m.w, g, m.w * .35) + i * 24, [a, c] = way(f), u = m.u + a * 3, w = m.w + c * 3, room = Math.min(...foes.map(q => Math.min(hyp(q.u - u, q.w - w), hyp(q.u - m.u - a * 1.5, q.w - m.w - c * 1.5) + .4))); const k = Math.min(3.4, room) - Math.abs(i) * .22 - (Math.abs(w) > this.B - .5 ? 2.5 : 0) - (Math.abs(u) > L - .4 ? 1.5 : 0); if (k > k0) { k0 = k; best = f; } } m.plan = best;
    }
    const [a, c] = way(m.plan ?? t * 90); this.move(m, m.u + a * 4, m.w + c * 4, close > 3 ? 5.1 : 4.1 + .5 * lv, dt);
  }
  // The keeper: on the line between ball and goal, out when someone comes alone, and a dive that starts only after a moment.
  guard(m, dt) {
    const b = this.ball, t = m.s ? -1 : 1, g = -t * this.L, G = this.G; if (m.dive) { m.dive.t += dt; m.v = 0; const k = cl(m.dive.t / m.dive.T); m.w = mix(m.dive.w0, m.dive.w1, k * (2 - k)); if (m.dive.t > m.dive.T + .75) m.dive = null; return; }
    if (b.own === m) { m.v *= Math.exp(-dt * 6); m.f += turn(m.f, t * 90) * Math.min(1, dt * 6); if (b.since > 1.1) { const p = this.mate(m, null, true, false); this.pass(m, p && p.d > 13 ? .7 : 0, p?.f ?? t * 90); } return this.go(m, dt); }
    const come = b.vu * -t > 4 && !b.own; if (come) { if ((m.react -= dt) > 0) return this.go(Object.assign(m, { v: 0 }), dt); const T = (g + t * .35 - b.u) / b.vu; if (T > 0 && T < .75) { const w = b.w + b.vw * T + .5 * (b.spin ?? 0) * T * T, y = b.y + b.vy * T - 4.905 * T * T, off = w - m.w; if (Math.abs(w) < G + .5 && y < this.H + .4 && Math.abs(off) > .42) { const far = 1.55 + .45 * this.level; m.dive = { t: 0, T: Math.max(.2, Math.min(.42, T)), w0: m.w, w1: m.w + Math.sign(off) * cl(Math.abs(off) - 1.45, 0, far * .62 - .8), s: Math.sign(off) * t, y: Math.max(0, y) }; return; } if (Math.abs(off) < .42) { m.v = 0; return; } } }
    const d = hyp(b.u - g, b.w), foe = b.own && b.own.s !== m.s, alone = foe && d < 9 && !this.side(m.s).some(q => q.i && hyp(q.u - g, q.w) < d - .5 && Math.abs(q.w - b.w) < 3), loose = !b.own && d < 7 && b.y < 1 && hyp(b.vu, b.vw) < 7 && this.men.every(q => q === m || hyp(q.u - b.u, q.w - b.w) > hyp(m.u - b.u, m.w - b.w)); if (loose) return this.move(m, b.u, b.w, 5.6, dt, .1); const out = alone ? cl((10 - d) * .55, 1, 4) : cl(d * .07, .5, 1.6); this.move(m, g + (b.u - g) / d * out, cl(b.w / d * out * 1.05, -G + .25, G - .25), alone ? 4.6 : 3.4, dt, .12, face(m.u, m.w, b.u, b.w));
  }
  apart() { const M = this.men; for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { const p = M[i], q = M[j], du = p.u - q.u, dw = p.w - q.w, d = hyp(du, dw) || .01; if (d < .6) { const k = (.6 - d) * .5 / d; p.u += du * k; p.w += dw * k; q.u -= du * k; q.w -= dw * k; } } }
  // On the ground at the feet: pushed on with every stride of the right foot, a little ahead of it, and caught up again.
  dribble(dt) {
    const b = this.ball, m = b.own; if (b.keep) { const [a, c] = way(m.f); const k = Math.min(1, dt * 10); b.u += (m.u + a * .3 - b.u) * k; b.w += (m.w + c * .3 - b.w) * k; b.y += (1.02 - b.y) * k; return; } if (m.act?.k === 'kick') { b.f += turn(b.f, m.act.f1) * Math.min(1, dt * 14); } else b.f += turn(b.f, m.f) * Math.min(1, dt * 13);
    const st = (m.ph / (2 * Math.PI) - (this.beat ?? .5)) % 1, x = st < 0 ? st + 1 : st, out = m.act?.k === 'kick' ? 0 : cl((m.v - 1) / 4.5) * .62 * 4 * x * (1 - x); b.x += (out - b.x) * Math.min(1, dt * 18); if (m.v > .8 && x < (b.px ?? 0) - .5) this.say('tap', { m }); b.px = x; const [a, c] = way(b.f), r = TOUCH + .1 + b.x, u = m.u + a * r - c * -.1 * -1, w = m.w + c * r + a * .1; const k = Math.min(1, dt * 22); b.vu = (u - b.u) * k / dt; b.vw = (w - b.w) * k / dt; b.u += (u - b.u) * k; b.w += (w - b.w) * k; b.y = Math.max(0, b.y - dt * 4);
    if (Math.abs(b.u) > this.L + .3 || Math.abs(b.w) > this.B + .3) this.out();
  }
  fly(dt) {
    const b = this.ball, u0 = b.u, w0 = b.w, L = this.L, G = this.G, v = hyp(b.vu, b.vw); if (b.squash > 0) b.squash--; if (v > .5 && b.spin) { const k = b.spin * Math.min(1, v / 12) * dt; [b.vu, b.vw] = [b.vu - b.vw / v * k * Math.sign(1), b.vw + b.vu / v * k]; } b.vy -= 9.81 * dt; b.u += b.vu * dt; b.w += b.vw * dt; b.y += b.vy * dt; if (b.y < 0) { b.y = 0; if (b.vy < -1.3) { this.say('bounce', { v: -b.vy }); b.vy *= -.48; b.vu *= .86; b.vw *= .86; } else b.vy = 0; b.spin *= .5; } const k = Math.exp(-dt * (b.y > .05 ? .1 : .62)); b.vu *= k; b.vw *= k; if (b.y <= .02 && v < 1.2) { b.vu *= 1 - dt * 1.4; b.vw *= 1 - dt * 1.4; }
    const s = b.u > 0 ? 1 : -1; if (this.stop > 0) { if (Math.abs(b.u) > L + .55) { const q = Math.exp(-dt * 14); b.vu *= q; b.vw *= q; if (Math.abs(b.u) > L + .9) { b.u = s * (L + .9); b.vu = 0; } } return; }
    if (Math.abs(b.u) >= L && Math.abs(u0) < L) { const q = (L * s - u0) / (b.u - u0), w = w0 + (b.w - w0) * q, y = b.y; const edge = Math.abs(Math.abs(w) - G); if (edge < .15 && y < this.H) { b.u = L * s - s * .05; b.vu *= -.5; b.vw = Math.sign(w) * (Math.abs(w) < G ? -1 : 1) * Math.abs(b.vu) * .5; this.say('post'); return; } if (Math.abs(w) < G && y > this.H - .1 && y < this.H + .1 && this.bar) { b.u = L * s - s * .05; b.vu *= -.45; b.vy = -Math.abs(b.vy) * .4; this.say('post'); return; } if (Math.abs(w) < G && y < this.H && !this.fresh) { const t = s > 0 ? 0 : 1; this.score[t]++; this.scored = t; this.stop = 3.1; this.say('goal', { s: t, m: b.last }); return; } }
    if (Math.abs(b.w) > this.B + .6 || Math.abs(b.u) > L + .6) this.out();
  }
  // Over the line: the other side has it, at the place or, behind the goal, with the last man.
  out() {
    if (this.left <= 0) return this.end(); const b = this.ball, by = b.own ?? b.last, s = by ? 1 - by.s : 0, end = Math.abs(b.u) > this.L, t = s ? -1 : 1, back = end && Math.sign(b.u) === -t; if (b.own) b.own.act = null; if (b.last) b.last.act = null;
    const u = back ? -t * (this.L - .5) : cl(b.u, -this.L + .5, this.L - .5), w = back ? cl(b.w, -this.G - 1, this.G + 1) : cl(b.w, -this.B + .1, this.B - .1), L = this.side(s).filter(q => q.i && q.down <= 0), m = back ? this.side(s)[0] : L.sort((p, q) => hyp(p.u - u, p.w - w) - hyp(q.u - u, q.w - w))[0] ?? this.side(s)[1];
    m.act = null; m.down = 0; m.dive = null; Object.assign(b, { own: null, last: m, vu: 0, vw: 0, vy: 0, spin: 0, kind: '', keep: false }); this.pressing = null; this.restart = { m, u, w, back, f: back ? t * 90 : face(u, w, 0, 0), t: 0 }; if (this.human[s] !== null && (m.i || !this.keeper)) this.pick[s] = m; this.say('out', { m, back });
  }
  // The clock stands while the one who takes it walks to the ball and the others make room.
  again(dt) {
    const r = this.restart, b = this.ball, m = r.m, k = Math.min(1, dt * 5); r.t += dt; b.vu = (r.u - b.u) * k / dt; b.vw = (r.w - b.w) * k / dt; b.u += (r.u - b.u) * k; b.w += (r.w - b.w) * k; b.y = Math.max(0, b.y - dt * 3); const [a, c] = way(r.f), tu = r.u - a * (TOUCH + .1), tw = r.w - c * (TOUCH + .1), at = hyp(tu - m.u, tw - m.w);
    for (const q of this.men) {
      const t = q.s ? -1 : 1; if (q.tired > 0) q.tired -= dt; q.wind = cl(q.wind + dt * .13); if (q.down > 0) q.down -= dt; if (q.act) { this.acting(q, dt); continue; } if (q.dive) { this.guard(q, dt); continue; }
      if (q === m) { this.move(q, tu, tw, 6.4, dt, .12, r.f); continue; } const du = q.u - r.u, dw = q.w - r.w, d = hyp(du, dw) || 1; if (q.s !== m.s && d < 3) { this.move(q, cl(r.u + du / d * 3.4, -this.L, this.L), cl(r.w + dw / d * 3.4, -this.B, this.B), 4.5, dt, .2, face(q.u, q.w, r.u, r.w)); continue; }
      if (this.keeper && !q.i) { this.move(q, -t * (this.L - .7), 0, 4, dt, .25, t * 90); continue; } if (this.human[q.s] !== null && this.pick[q.s] === q) { this.mind(q, dt); continue; } this.place(q, dt, t, q.s === m.s, 4.6);
    }
    this.apart(); if (at < .3 && r.t > .45 && Math.abs(turn(m.f, r.f)) < 30 || r.t > 5) { this.restart = null; this.have(m); b.last = m; }
  }
  // A loose ball meets a body: taken, or, when it comes hard, only turned aside.
  meet(dt) {
    const b = this.ball; if (b.own) return; const v = hyp(b.vu, b.vw); let q0 = null, d0 = 9; for (const q of this.men) {
      if (q.down > .1 || q === b.last && b.since < .45) continue; const keep = this.keeper && !q.i, d = hyp(q.u - b.u, q.w - b.w); let r = .62, top = 1.1; if (keep) { r = q.dive ? .75 : .7; top = 2.15; if (q.dive) { const k = cl(q.dive.t / q.dive.T), w = q.w + q.dive.s * (q.s ? -1 : 1) * 1.65 * k; if (Math.abs(b.u - q.u) < .55 && Math.min(q.w, w) - .3 < b.w && b.w < Math.max(q.w, w) + .3 && b.y < 1.9) { q0 = q; d0 = 0; } continue; } } if (d < r && b.y < top && d < d0) { d0 = d; q0 = q; } }
    if (!q0) return; const keep = this.keeper && !q0.i, shot = b.kind === 'shot' && b.last?.s !== q0.s;
    if (keep) { if (shot) { this.stats[q0.s].saves++; this.say('save', { m: q0, dive: !!q0.dive }); } if (v < 15 || this.rnd() < .55) { this.have(q0); b.last = q0; } else { b.vu *= -.35; b.vw = (Math.sign(b.w - q0.w) || 1) * (3 + 3 * this.rnd()); b.vy = 2; b.last = q0; b.since = 0; b.kind = ''; } return; }
    if (b.y > .75 && v > 6 || v > 13.5) { if (q0.s === b.last?.s && v > 13.5) return; b.vu *= -.25 + .2 * this.rnd(); b.vw = b.vw * .3 + (this.rnd() - .5) * 5; b.vy = 1.5 * this.rnd(); b.last = q0; b.since = 0; b.kind = ''; this.say('block', { m: q0 }); return; }
    if (b.last?.s === q0.s && b.last !== q0 && ['pass', 'long', 'through'].includes(b.kind)) this.stats[q0.s].good++; const cut = b.last && b.last.s !== q0.s; this.have(q0); b.last = q0; b.kind = ''; this.say(cut ? 'cut' : 'got', { m: q0 });
  }
}
