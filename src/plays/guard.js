// The exam hall through Sir's eyes: walk between the benches, call the boy whose eyes wander, hear him, then decide what becomes of him.
import { stand, sit, stride, blend, POSE } from '../people.js'; import { buildHall, pupil, angle, bearing, benches } from './hall.js';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), D = Math.PI / 180, rnd = Math.random, ease = k => k * k * (3 - 2 * k);
const PLEA = ['স্যার, শুধু স্কেল চাইছিলাম!', 'স্যার, ঘাড় ব্যথা করছিল!', 'স্যার, ও নিজেই দেখাচ্ছিল!', 'স্যার, আর হবে না…'], PURE = ['স্যার, আমি তো ঘড়ি দেখছিলাম!', 'স্যার, আমি তো ভাবছিলাম!', 'স্যার, আমার লেখা শেষ, দেখেন!'];
export default function (e) {
  const T = e.THREE, all = benches.map(s => ({ s, w: e.boy(10 + s.n), n: e.NAMES[4 + s.n % 58], warns: 0, was: 0 })), pairs = all.filter(p => p.s.i === 0).map(p => [p, all.find(q => q.s.r === p.s.r && q.s.k === p.s.k && q.s.i === 2)]), hall = buildHall(e, benches), me = { x: 0, z: 2.35, yaw: 180, pitch: -.12, v: 0, bob: 0 }, EYE = 1.66;
  e.room.write('বার্ষিক পরীক্ষা', ['গণিত', 'সময়: ৩ ঘণ্টা', 'কথা বলা নিষেধ'], 'নবম শ্রেণি');
  // look: who is spying on whom; state of a boy: ears, up, bare (no paper), out (sent away), each until a time.
  let left = 100, tries = [], next = 1.5, awe = 0, node = null, since = 0, flash = 0, now = 0, hard = 0, just = 0, unjust = 0, caught = 0, away = 0, out = [], cam = null, back = 0, hush = null;
  const bare = new Set(), hud = () => { e.hud('time', e.clock(left)); e.hud('n', `ধরা ${e.BN(caught)}`); e.hud('m', away ? `পার ${e.BN(away)}` : ''); }, tell = (s, by = '', d = 2.4) => { e.say(s, by); flash = d; };
  const go = n => { if (n && !node) cam = { ...me }; if (!n && node) back = .35; node = n; since = 0; if (n) { n.run?.(); e.say(n.say ?? '', n.by ?? ''); } else e.say(''); hud(); e.redraw(); }, on = (s, by, d) => () => { go(null); if (s) tell(s, by, d); };
  const free = p => !p.out && !p.state, near = () => { let best = null, d0 = 1e9; for (const p of all) { if (!free(p)) continue; const dx = p.s.x - me.x, dz = p.s.z - .1 - me.z, d = Math.hypot(dx, dz), a = Math.abs(angle(bearing(me.x, me.z, p.s.x, p.s.z - .1), me.yaw)), k = d + a / 30; if (d < 3 && a < 40 && k < d0) { d0 = k; best = p; } } return best; };
  function call(p) {
    const T0 = tries.find(q => q.p[q.side] === p), sly = !!T0; tries = tries.filter(q => q !== T0); p.seen = now; if (sly) { caught++; if (!p.was) p.was = 1; } e.sound('post', .3);
    go({ p, pose: 'look', by: 'আপনি', say: p.warns ? 'আবার তুমি? এবার কী দেখছিলে?' : 'এই যে, তুমি। কী দেখছিলে?', b: [['শুনি কী বলে', () => sly ? judge(p) : pure(p)]] });
  }
  function judge(p) {
    const w = p.warns, five = [
      ['কান ধরাই', () => { hard++; just++; awe = 9; p.state = { k: 'ears', till: now + 14 }; go({ p, pose: 'far', by: p.n, say: 'আর হবে না স্যার…', b: [['বসতে বলি', () => { p.state = null; on('বসল, আর খাতা থেকে চোখ তুলল না।')(); }], ['দাঁড়িয়ে থাকুক', on('আশপাশের সবাই সোজা হয়ে বসল।')]] }); }],
      ['দাঁড় করিয়ে রাখি', () => { hard++; just++; awe = 8; p.state = { k: 'up', till: now + 18 }; go({ p, pose: 'far', say: 'সে মাথা নিচু করে দাঁড়িয়ে। সময় কমছে, খাতা খোলা।', b: [['বসতে বলি', () => { p.state = null; on('জি স্যার।', p.n)(); }], ['একটু দাঁড়াক', on()]] }); }],
      ['খাতা নিয়ে রাখি', () => { hard += 2; just++; awe = 11; bare.add(p.s); p.state = { k: 'bare', till: 1e9 }; go({ p, pose: 'near', say: 'খাতা আপনার হাতে। সে মাথায় হাত দিয়ে বসে আছে।', b: [['পাঁচ মিনিট পরে ফেরত', () => { p.state.till = now + 15; on('পাঁচ মিনিট পরে পাবে।', 'আপনি')(); }], ['শেষ পর্যন্ত রাখি', () => { hard += 2; on('খাতা টেবিলে জমা রইল।')(); }]] }); }],
      ['হল থেকে বের করি', () => { hard += 5; just++; awe = 20; bare.add(p.s); p.out = true; const o = { p, x: p.s.x < -.1 ? -1.525 : p.s.x > .1 && p.s.k < 2 ? 1.525 : 1.525, z: p.s.z - .28, f: 90, sx: p.s.x, ph: 0 }; out.push(o); go({ p, o, pose: 'leave', say: 'সে ব্যাগ নিয়ে দরজার দিকে। পুরো হল নিস্তব্ধ।', b: [['লিখিত report দেব', on('Report-এ তার নাম উঠল।')], ['ফিরে ডাকি', () => { hard -= 3; o.back = true; on('ফিরে এসো। এবারই শেষ সুযোগ।', 'আপনি', 3)(); }]] }); }],
      ['সাবধান করে ছাড়ি', () => { p.warns++; awe = Math.max(awe, 3); if (w) hard -= 1; on('জি স্যার।', p.n)(); }]];
    go({ p, pose: 'look', by: p.n, say: w ? 'স্যার, এবার সত্যিই শেষ…' : PLEA[Math.floor(rnd() * PLEA.length)], five: 1, b: five });
  }
  const pure = p => go({ p, pose: 'look', by: p.n, say: PURE[Math.floor(rnd() * PURE.length)], b: [['ঠিক আছে, লেখো', () => { just++; left -= 2; on('ভুল মানলেন। ছেলেটা হাসিমুখে লিখছে।')(); }], ['তবুও দাঁড়াও', () => { unjust++; hard++; p.state = { k: 'up', till: now + 12 }; go({ p, pose: 'far', say: 'সে দাঁড়াল। হলের সবাই দেখেছে, সে কিছু করেনি।', b: [['আচ্ছা, বসো', () => { p.state = null; on('ধন্যবাদ স্যার।', p.n)(); }], ['দাঁড়িয়েই থাকো', () => { unjust++; on()(); }]] }); }]] });
  const btns = n => `<div class="acts${n.five ? ' five' : ''}">${n.b.map(([l], i) => e.act(`${l}${n.five ? `<kbd class="key">${i + 1}</kbd>` : ''}`, 'hit', i ? '' : 'go', `data-k="${i}"`)).join('')}</div>`;
  function finish() {
    const n = caught, tail = ` ধরা ${e.BN(n)}, পার পেয়েছে ${e.BN(away)}। কড়া ${e.BN(cl(Math.round(hard), 0, 10))}/১০, ন্যায্য ${e.BN(cl(10 - unjust * 4 - Math.floor(away / 3), 0, 10))}/১০।`;
    e.finish(unjust > 1 || unjust > n ? { title: 'অন্যায় শাস্তি', text: 'যে কিছু করেনি তাকেও দাঁড় করিয়েছেন। শেষে প্রধান শিক্ষক আপনাকেও ডাকবেন।' + tail } : hard > 8 ? { title: 'কঠিন স্যার', text: 'আজ আর কেউ তাকায়নি। তবে করিডরে আপনার নতুন নাম চালু হয়েছে।' + tail } : n > away ? { title: 'শান্ত হল', text: 'কড়া, কিন্তু ন্যায্য।' + tail } : n ? { title: 'নরম স্যার', text: 'ছাত্ররা আপনাকে ভালোবাসে, নকলও করে।' + tail } : { title: 'হল নিজের মতো চলেছে', text: 'পেছনের বেঞ্চে আরও নজর লাগবে।' + tail });
  }
  function people(t) {
    hall.begin(); for (const p of all) {
      if (p.out) continue; const { s, w } = p, st = p.state, T0 = tries.find(q => q.p.includes(p)), up = q => e.put(w, q, s.x, s.z - .26, 0); if (st?.k === 'ears') { up(e.P.ears(t, w.seed)); continue; } if (st?.k === 'up') { up(POSE({ aL: [.1, .06, .3], aR: [.1, .06, .3], nod: .42 + .03 * Math.sin(t * 2) })); continue; }
      let q = pupil(t, s), pen = true; if (st?.k === 'bare') { q = sit(t, w.seed); q.nod = .55; q.lean = .42; q.aL = [1.68, -.8, 1.76]; q.aR = [1.68, -.8, 1.76]; q.arms = [1, 1]; pen = false; }
      else if (node?.p === p && node.pose === 'look') { const k = ease(cl(since * 4)), a = angle(bearing(s.x, s.z, me.x, me.z), 0), jump = Math.max(0, 1 - since * 3) * .06; q = sit(t, w.seed); q.nod = .1 - .42 * k; q.turn = cl(a * D, -1.05, 1.05) * k; q.lean = .1 - .1 * k; q.lift += jump; pen = false; }
      else if (T0) { const k = cl(T0.age * 2) * cl((T0.till - T0.age) * 2), dir = s.i ? -1 : 1, now0 = Math.sin(T0.age * 1.7 + s.n) > -.55 ? 1 : .15; if (T0.p[T0.side] === p) { q = sit(t, w.seed); q.lean = .4 + .1 * k; q.turn = dir * 1.0 * k * now0; q.tilt = -dir * .09 * k; q.nod = .3; q.aR = [.98, -.12, .92]; q.aL = [.86, .02, 1.05]; q.grip = [0, .8]; } else { q.turn = -dir * .3 * k; q.aL[1] += dir > 0 ? .2 * k : 0; } }
      else if (awe > 0 && node?.p !== p && Math.hypot(s.x - me.x, s.z - me.z) < 3.4) { const k = cl(awe / 2); q.lean = .5 - .42 * k; q.nod = .46 - .1 * k; if (s.n % 3 === 0) q.turn = cl(angle(bearing(s.x, s.z, node?.p?.s.x ?? me.x, node?.p?.s.z ?? me.z), 0) * D, -.8, .8) * .6 * k; }
      e.sitting(s, q, w); if (pen) hall.pen(); }
    for (const o of out) { if (o.gone) continue; const w = { ...o.p.w, bag: '#31486f', _m: null }; o.w ??= w; e.put(o.w, o.v > .05 ? stride(o.ph, 0) : stand(t, .3), o.px ?? o.sx, o.pz ?? o.z, o.f); }
    hall.end(); hall.pages(cl(1 - left / 100), bare);
  }
  // He gets up, goes along the bench into the aisle, to the front and out of the door; called back, he returns the same way.
  function leaving(dt) { for (const o of out) { if (o.gone) continue; o.path ??= [[o.x, o.z], [o.x, 2.35], [4.0, 1.42], [6.2, 1.42]]; o.i ??= 0; o.px ??= o.sx; o.pz ??= o.z; if (o.back && !o.turned) { o.turned = 1; o.path = [...o.path.slice(0, Math.max(1, o.i)).reverse(), [o.sx, o.z]]; o.i = 0; } const to = o.path[o.i]; if (!to) { if (o.back) { o.gone = true; o.p.out = false; bare.delete(o.p.s); hall.pages(-1, bare); } else o.gone = true; continue; } const dx = to[0] - o.px, dz = to[1] - o.pz, d = Math.hypot(dx, dz), v = 1.25 * dt; o.v = 1; o.ph += v / .61 * Math.PI; o.f += angle(bearing(0, 0, dx, dz), o.f) * Math.min(1, dt * 7); if (d < v) { o.px = to[0]; o.pz = to[1]; o.i++; } else { o.px += dx / d * v; o.pz += dz / d * v; } } }
  function camera(dt) {
    const tall = e.tall(), y0 = tall ? .1 : 0; let x = me.x, z = me.z, y = EYE + .012 * Math.sin(me.bob * 2), yaw = me.yaw, pitch = me.pitch - y0, fov = tall ? 72 : 64;
    if (node) { const { s } = node.p, ax = Math.abs(s.x) < .1 ? me.x : cl(s.i === 2 ? s.x + .86 : s.x - .86, -4.2, 4.2); x = ax; if (node.pose === 'leave') { x = cl(ax, -1.525, 1.525); z = 1.0; const o = node.o; yaw = bearing(x, z, o.px ?? o.sx, o.pz ?? o.z); pitch = -.14 - y0; if (o.gone) yaw = cam.lyaw ?? yaw; cam.lyaw = yaw; fov = 60; } else { z = s.z - (node.pose === 'far' ? 1.6 : node.pose === 'near' ? 1.2 : 1.05); yaw = bearing(x, z, s.x, s.z - .15); pitch = (node.pose === 'far' ? -.2 : -.52) - y0 * .6; fov = tall ? 62 : 54; } }
    const f = dt ? Math.min(1, dt * (node ? 6 : back > 0 ? 9 : 40)) : 1; cam ??= { x, z }; const c = camera.c ??= { x, y, z, yaw, pitch, fov }; back -= dt; c.x += (x - c.x) * f; c.y += (y - c.y) * f; c.z += (z - c.z) * f; c.yaw += angle(yaw, c.yaw) * f; c.pitch += (pitch - c.pitch) * f; c.fov += (fov - c.fov) * f; const a = c.yaw * D, q = Math.cos(c.pitch); e.shootCam([c.x, 300 + c.y, c.z, c.x + Math.sin(a) * q, 300 + c.y + Math.sin(c.pitch), c.z - Math.cos(a) * q, c.fov]);
  }
  const g = {
    stick: 1, look: 1, gaze: 1, get cursor() { return !!node; }, turn(dx, dy, free) { if (node) return; const s = free ? -1.1 : 1; me.yaw = (me.yaw - dx * .22 * s + 720) % 360; me.pitch = cl(me.pitch + dy * .003 * s, -.8, .35); }, peek: () => ({ me, tries: tries.map(q => q.p[q.side].s), node: node?.say, hard, just, unjust, caught, away, free: all.filter(p => free(p) && !tries.some(q => q.p.includes(p))).map(p => p.s) }),
    top: () => e.pill('time') + e.pill('n') + e.pill('m'),
    body: () => node ? `<div class="bottom mid">${e.cap()}${btns(node)}</div>` : `<i class="aim"></i><div class="bottom mid">${e.cap()}</div><div class="bottom"><p class="pill keys"><kbd>W A S D</kbd> হাঁটুন <span class="l0"><kbd>Click</kbd> mouse দিয়ে তাকানো</span><span class="l1"><kbd>Click</kbd> ডাকুন <kbd>Esc</kbd> cursor</span></p><span class="x"></span>${e.act('ডাকুন', 'hit', 'go round', 'data-k="call"')}</div>`,
    begin() { me.yaw = 180; hud(); tell('বেঞ্চের মাঝ দিয়ে হাঁটুন। কে পাশে তাকাচ্ছে?', '', 5); }, idle(_, t) { me.yaw = 180 + 10 * Math.sin(t * .3); people(t); camera(0); }, leave() { hall.leave(); },
    hit(d) { if (node) { if (since > .25) node.b[+d.k]?.[1](); return; } const p = near(); if (p) call(p); else tell('আরও কাছে যান', '', 1.4); }, key(k) { const n = +k; if (node && n >= 1 && n <= node.b.length) g.hit({ k: n - 1 }); else if (node && k === 'enter' && !node.five) g.hit({ k: 0 }); else if (!node && (k === ' ' || k === 'enter')) g.hit({ k: 'call' }); },
    tap(x, y) { if (node) return; let best = null, d0 = 1; for (const p of all) { if (!free(p)) continue; const h = e.spot(p.s.x, 301.05, p.s.z - .12), b = e.spot(p.s.x, 300.72, p.s.z - .12); if (!h || !b) continue; const r = Math.max(26, Math.abs(b[1] - h[1]) * 1.1), d = Math.hypot((h[0] + b[0]) / 2 - x, (h[1] + b[1]) / 2 - y) / r; if (d < d0) { d0 = d; best = p; } } if (!best) return; if (Math.hypot(best.s.x - me.x, best.s.z - me.z) > 4.2) return tell('আরও কাছে যান', '', 1.4); call(best); },
    frame(dt, t) {
      now = t; since += dt; awe -= dt; leaving(dt); if (node) { people(t); camera(dt); return; }
      left -= dt; const [mx, my] = e.move(), l = Math.min(1, Math.hypot(mx, my)); me.v += (l * 1.7 - me.v) * Math.min(1, dt * 8); if (l > .05) { const a = me.yaw * D + Math.atan2(mx, my), nx = me.x + Math.sin(a) * me.v * dt, nz = me.z - Math.cos(a) * me.v * dt, ok = (x, z) => e.room.free(x, z, .2); if (ok(nx, nz)) { me.x = nx; me.z = nz; } else { if (ok(me.x, nz)) me.z = nz; else if (ok(nx, me.z)) me.x = nx; for (const c of [-1.525, 1.525]) { const s = Math.sign(c - me.x) * Math.min(Math.abs(c - me.x), dt * 1.2); if (Math.abs(me.x - c) < .8 && Math.abs(Math.cos(a)) > .5 && ok(me.x + s, me.z)) me.x += s; } } me.bob += me.v * dt / .61 * Math.PI; }
      for (const p of all) if (p.state && now > p.state.till) { if (p.state.k === 'bare') bare.delete(p.s); p.state = null; }
      if ((next -= dt * (awe > 0 ? .35 : 1)) <= 0 && left > 5) { next = 2.4 + rnd() * 2.2; const f = pairs.filter(p => p.every(free) && !tries.some(q => q.p === p) && Math.hypot(p[0].s.x - me.x, p[0].s.z - me.z) > 1.5 && p.every(q => now - (q.seen ?? -99) > 12)); if (f.length && tries.length < 5) tries.push({ p: f[Math.floor(rnd() * f.length)], age: 0, till: 12 + rnd() * 5, side: rnd() < .5 ? 0 : 1 }); }
      for (const q of tries) q.age += dt; away += tries.filter(q => q.age > q.till).length; tries = tries.filter(q => q.age <= q.till);
      if ((flash -= dt) < 0) e.say(''); hud(); people(t); camera(dt); if (left <= 0) finish();
    },
  };
  return g;
}
