// Seven a side in the middle of the field. You are always the man on the ball, or the one nearest to it.
import { stand, cheer, kick, ready } from '../people.js';
import { cl, mix, man, body, legs, bear, turnTo, stage, D } from './run.js';
const O = [18, 0], A = -10.4 * D, ca = Math.cos(A), sa = Math.sin(A), L = 23, B = 14.5, G = 2.1, W = (u, w) => [O[0] + u * ca - w * sa, O[1] + u * sa + w * ca], FORM = [[-21.6, 0], [-14, -6], [-14, 6], [-6, -9], [-7, 1], [-6, 9], [2, 0]];
export default function (e) {
  const st = stage(e), T = e.THREE, ball = st.add(new T.IcosahedronGeometry(.11, 3), '#f4f4ef'), ring = st.add(new T.RingGeometry(.42, .52, 32).rotateX(-Math.PI / 2), '#f0c23a', { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), b = { u: 0, w: 0, y: 0, vu: 0, vw: 0, vy: 0, own: null, from: null, t: -9 }; ring.castShadow = false;
  for (const s of [-1, 1]) for (const w of [-G, G]) for (let j = 0; j < 5; j++) { const m = st.add(new T.BoxGeometry(.25, .09, .13), '#a5523c'), [x, z] = W(s * L, w); m.position.set(x, e.world.ground(x, z) + .05 + j * .09, z); m.rotation.y = j * 1.3; }
  // In field measures: u towards their goal, w across. Team 0 is ours, in white; theirs in red.
  const men = [0, 1].flatMap(s => FORM.map((f, i) => ({ s, i, u: 0, w: 0, f: 0, v: 0, ph: i, k: -9, home: f, w_: s ? { ...e.boy(100 + i), top: '#b3352c' } : i === 6 ? e.boy(0) : i > 2 && i < 6 ? e.boy(i - 2) : e.boy(92 + i) }))); let me = men[6], left = 120, score = [0, 0], stop = 0, note = 2, over = 0, now = 0, first = 0, lock = 0;
  const reset = s => { first = s; for (const m of men) { const d = m.s ? -1 : 1; m.u = d * Math.min(-1.5, m.home[0]); m.w = d * m.home[1]; m.f = m.s ? -90 : 90; m.v = 0; } const q = men[s * 7 + 6]; q.u = s ? .6 : -.6; q.w = 0; Object.assign(b, { u: 0, w: 0, y: 0, vu: 0, vw: 0, vy: 0, own: q, from: null, t: now }); if (!s) me = q; }; reset(0);
  const hud = () => { e.hud('n', `আমরা ${e.BN(score[0])}, ওরা ${e.BN(score[1])}`); e.hud('time', `${e.clock(left)}`); };
  // heading: 90 looks along +u
  const dir = f => [Math.sin(f * D), -Math.cos(f * D)], face = (u0, w0, u1, w1) => Math.atan2(u1 - u0, -(w1 - w0)) / D;
  const strike = (m, f, v, up = 0) => { const [a, c] = dir(f); Object.assign(b, { own: null, from: m, t: now, vu: a * v, vw: c * v, vy: up, u: m.u + a * .55, w: m.w + c * .55 }); m.k = now; m.f = f; e.sound('kick', .55); };
  const pass = m => { const t = m.s ? -1 : 1, foes = men.filter(q => q.s !== m.s); let best = null, k0 = -9; for (const q of men) { if (q.s !== m.s || q === m || !q.i) continue; const d = Math.hypot(q.u - m.u, q.w - m.w); if (d < 2.5 || d > 24) continue; const f = face(m.u, m.w, q.u, q.w), a = Math.abs(turnTo(m.f, f)), free = Math.min(...foes.map(p => Math.hypot(p.u - q.u, p.w - q.w))), k = -a / (m === me ? 35 : 110) + free * .25 + (q.u - m.u) * t * .05 - d * .03; if (k > k0) { k0 = k; best = [q, f, d]; } } if (!best) return false; strike(m, best[1], 6.5 + best[2] * .62); return true; };
  const shoot = m => { const t = m.s ? -1 : 1, d = Math.hypot(t * L - m.u, m.w), aim = m === me ? cl((e.move()[0] || 0) * -1 * 0 + (Math.random() - .5) * 1.2, -.8, .8) * G : (Math.random() - .5) * 2.2 * G; strike(m, face(m.u, m.w, t * L, aim) + (Math.random() - .5) * d * .35, 15 + Math.random() * 3, 1.4 + Math.random() * 1.4); };
  const run = (m, tu, tw, v, dt, near = .3) => { const d = Math.hypot(tu - m.u, tw - m.w); m.v += ((d > near ? Math.min(v, d * 2.2) : 0) - m.v) * Math.min(1, dt * 5); if (d > near) m.f += turnTo(m.f, face(m.u, m.w, tu, tw)) * Math.min(1, dt * 7); const [a, c] = dir(m.f); m.u += a * m.v * dt; m.w += c * m.v * dt; legs(m, dt); };
  const g = {
    stick: 1, leave() { st.end(); }, focus: () => { const [x, z] = W(b.u, b.w); return [x, z, 26]; }, top: () => e.pill('n') + e.pill('time'),
    body: () => `<div class="bottom mid">${e.cap()}</div><div class="bottom"><p class="pill keys"><kbd>W A S D</kbd> দৌড় <kbd>E</kbd> পাস <kbd>Space</kbd> শট</p><span class="x"></span><div class="row two-round">${e.act('পাস', 'hit', 'round hold', 'data-k="pass"')}${e.act('শট', 'hit', 'round hold go', 'data-k="shot"')}</div></div>`,
    begin() { hud(); e.say('লালদের gol-এর দিকে, ডান দিকে খেলুন'.replace('gol', 'গোল')); }, key(k) { if (k === ' ') g.hit({ k: 'shot' }); if (k === 'e') g.hit({ k: 'pass' }); },
    hit(q) { if (stop || over) return; if (b.own !== me) { e.say('বলের কাছে গেলেই কেড়ে নেবেন'); note = 1.3; return; } q.k === 'pass' ? pass(me) || shoot(me) : shoot(me); },
    frame(dt, t) {
      now = t; if (e.live && !over) { if (!stop) left -= dt; if ((note -= dt) < 0) e.say(''); }
      if (e.live && !stop && !over) {
        const own = b.own, near = s => men.filter(m => m.s === s && m.i).sort((p, q) => Math.hypot(p.u - b.u, p.w - b.w) - Math.hypot(q.u - b.u, q.w - b.w)); lock -= dt;
        if (own && !own.s && own.i) me = own; else if (lock <= 0) { const n = near(0)[0]; if (n !== me && Math.hypot(me.u - b.u, me.w - b.w) > Math.hypot(n.u - b.u, n.w - b.w) + 1.2) { me = n; lock = .8; } }
        const hunter = [near(0).find(m => m !== me), near(1)[0]];
        for (const m of men) {
          const t1 = m.s ? -1 : 1, has = own === m;
          if (m === me) { const [mx, my] = e.move(), l = Math.min(1, Math.hypot(mx, my)); m.v += ((l > .1 ? (has ? 4.7 : 5.3) * l : 0) - m.v) * Math.min(1, dt * 6); if (l > .1) m.f += turnTo(m.f, Math.atan2(mx, my) / D) * Math.min(1, dt * 9); const [a, c] = dir(m.f); m.u += a * m.v * dt; m.w += c * m.v * dt; legs(m, dt); }
          else if (!m.i) { const gu = -t1 * (L - .7); if (has) { m.v = 0; m.f = t1 * 90; if (t - b.t > 1.1) pass(m); } else { run(m, gu, cl(b.w * .35, -G + .3, G - .3), 3.2, dt, .12); if (m.v < .4) m.f = face(m.u, m.w, b.u, b.w); } }
          else if (has) { const foe = Math.min(...men.filter(q => q.s !== m.s).map(q => Math.hypot(q.u - m.u, q.w - m.w))), d = Math.hypot(t1 * L - m.u, m.w); if (d < 9.5 && Math.random() < dt * 2.2) shoot(m); else if (t - b.t > .7 && foe < 2.4 && Math.random() < dt * 2.4) pass(m) || shoot(m); else run(m, t1 * L, m.w * .6 + 3 * Math.sin(t * .7 + m.i), m.s ? 3.9 : 4.2, dt); }
          else if (m === hunter[m.s] && !(own && own.s === m.s)) run(m, b.u + b.vu * .3, b.w + b.vw * .3, m.s ? 4.55 : 4.5, dt, .1);
          else { const push = own ? (own.s === m.s ? 5 : -3) : 0; run(m, cl(t1 * m.home[0] + b.u * .55 + t1 * push, -L + 1, L - 1), cl(t1 * m.home[1] * .9 + b.w * .3 + 1.2 * Math.sin(t * .5 + m.i * 2), -B, B), 4.1, dt, .7); if (m.v < .4) m.f = face(m.u, m.w, b.u, b.w); }
          m.u = cl(m.u, -L - 1, L + 1); m.w = cl(m.w, -B - .8, B + .8);
        }
        for (const m of men) for (const q of men) if (m !== q) { const du = m.u - q.u, dw = m.w - q.w, d = Math.hypot(du, dw) || 1; if (d < .55) { m.u += du / d * (.55 - d) * .5; m.w += dw / d * (.55 - d) * .5; } }
        if (b.own) { const m = b.own, [a, c] = dir(m.f), roll = .5 + .12 * Math.sin(m.ph * 2); b.u = m.u + a * roll; b.w = m.w + c * roll; b.y = 0; for (const q of men) if (q.s !== m.s && t - b.t > .55 && m.i && Math.hypot(q.u - b.u, q.w - b.w) < .85 && Math.random() < dt * (q === me ? 5 : 1.9)) { b.own = q; b.t = t; if (q === me) { e.sound('kick', .3); e.say('কেড়ে নিয়েছেন!'); note = 1; } else if (m === me) { e.say('বল গেল!'); note = 1; } break; } }
        else { const pu = b.u; b.u += b.vu * dt; b.w += b.vw * dt; b.vy -= 9.8 * dt; b.y += b.vy * dt; if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) > 1.4 ? -b.vy * .5 : 0; } const k = Math.exp(-dt * (b.y > .1 ? .15 : .75)); b.vu *= k; b.vw *= k; const v = Math.hypot(b.vu, b.vw);
          if (Math.abs(b.u) >= L && Math.abs(pu) < L && Math.abs(b.w) < G && b.y < 1.9) { const s = b.u > 0 ? 0 : 1; score[s]++; stop = 2.6; first = 1 - s; hud(); e.say(s ? 'ওরা গোল দিয়েছে' : 'গোওওল!'); note = 9; e.sound(s ? 'groan' : 'cheer', .9); }
          else { let q0 = null, d0 = .8; for (const q of men) { if (q === b.from && t - b.t < .4) continue; const d = Math.hypot(q.u - b.u, q.w - b.w), r = q.i ? .8 : 1.15; if (d < r && d < d0 + (q.i ? 0 : .35) && b.y < (q.i ? 1 : 2) && (v < 12 || !q.i || Math.random() < dt * 5)) { d0 = d; q0 = q; } } if (q0 && (q0.i || v < 9 || Math.random() < .55)) { b.own = q0; b.t = t; b.vu = b.vw = 0; if (!q0.i && v > 8) { e.say(q0.s ? 'Keeper ধরে ফেলেছে' : 'আমাদের keeper বাঁচাল!'); note = 1.4; } } else if (q0) { b.from = q0; b.t = t; b.vu *= -.35; b.vw += (Math.random() - .5) * 6; }
            if (!b.own && (Math.abs(b.w) > B + 1 || Math.abs(b.u) > L + .6)) { const s = b.from?.s ? 0 : 1, end = Math.abs(b.u) > L, m = end && (b.u > 0) === (s === 1) ? men[s * 7] : near(s)[0]; if (m.i) { m.u = cl(b.u, -L + 1, L - 1); m.w = cl(b.w, -B, B); } Object.assign(b, { own: m, t, vu: 0, vw: 0, y: 0 }); e.sound('whistle', .3); } } }
        if (left <= 0) { over = t; e.sound('whistle', .8); e.say('বাঁশি! খেলা শেষ'); note = 9; }
      } else if (e.live && stop > 0) { b.u += b.vu * dt * .4; b.w += b.vw * dt * .4; b.vu *= .95; b.vw *= .95; stop -= dt; if (stop <= 0) { stop = 0; reset(first); e.say(''); } }
      hud(); if (over && t - over > 2.4) e.finish({ title: score[0] > score[1] ? 'জিতেছেন!' : score[0] < score[1] ? 'হেরে গেছেন' : 'ড্র', text: `আমরা ${e.BN(score[0])}, ওরা ${e.BN(score[1])}। ${score[0] > score[1] ? 'সিঙ্গারা আজ ওরা খাওয়াবে।' : 'ঘণ্টা পড়ে গেছে, বাকিটা ছুটির পরে।'}` });
      for (const m of men) { const [x, z] = W(m.u, m.w), y = e.world.ground(x, z), k = (t - m.k) / .55, glad = stop && first !== m.s; e.crowd.draw(m.w_, k < 1 ? kick(.25 + k * .75) : glad && m.v < 9 ? cheer(t, m.i * .3) : !m.i && m.v < .4 ? ready(t + m.s) : stop || over ? stand(t, m.i * .2) : body(m, t, m.i * .2), x, y, z, m.f - 10.4); }
      { const [x, z] = W(b.u, b.w); ball.position.set(x, e.world.ground(x, z) + .11 + b.y, z); ball.rotation.set(b.w * 5, 0, -b.u * 5); const [mx, mz] = W(me.u, me.w); ring.position.set(mx, e.world.ground(mx, mz) + .04, mz); }
      const pt = e.camera.aspect < 1, cu = cl(b.u, pt ? -19 : -15, pt ? 19 : 15); g.u = mix(g.u ?? cu, cu, 1 - Math.exp(-dt * 3)); g.w = mix(g.w ?? 0, b.w * .8, 1 - Math.exp(-dt * 3)); const c = W(g.u, g.w + (pt ? 10.5 : 13.5)), l = W(g.u, g.w - (pt ? 0 : 1)); e.shootCam([c[0], pt ? 8.6 : 7.4, c[1], l[0], pt ? -.8 : 0, l[1], pt ? 46 : 42]);
    },
  };
  return g;
}
