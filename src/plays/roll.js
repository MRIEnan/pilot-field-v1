// The roll call from Sir's side: a number, a voice from somewhere in the class, a mark in the register. A voice heard twice is a proxy.
import { SEATS } from './room.js'; import { sit, stand, POSE } from '../people.js'; import { angle, bearing } from './hall.js';
import CLIP from './voices.json'; import VOICES from '/voice/class.mp3?url';
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), D = Math.PI / 180, ease = k => k * k * (3 - 2 * k);
const YES = ['ইয়েস স্যার!', 'ইয়েস স্যার!', 'ইয়েস স্যার!', 'প্রেজেন্ট স্যার!', 'উপস্থিত!'], FROM = 27, WORD = ['সাতাশ', 'আটাশ', 'ঊনত্রিশ', 'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ', 'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ'], N = WORD.length;
export default function (e) {
  // Rolls 1 to 26 are in the register already. Of the last sixteen some are away, some do not hear, and some are answered by a friend.
  const seats = [...SEATS].sort(() => rnd() - .5).slice(0, 38), kind = Array(N).fill('here'), put = (k, n, from) => { while (n) { const i = from + Math.floor(rnd() * (N - from)); if (kind[i] === 'here') { kind[i] = k; n--; } } }; put('proxy', 3, 4); put('away', 2, 2); put('deaf', 2, 1);
  const rollOf = new Map(), mine = kind.map((k, i) => { if (k === 'proxy' || k === 'away') return null; const s = seats[26 + i] ?? seats[i]; rollOf.set(s, FROM + i); return s; }); seats.forEach(s => { if (!rollOf.has(s)) { let r = 1; const used = new Set(rollOf.values()); while (used.has(r)) r++; rollOf.set(s, r); } });
  const cap = seats.reduce((a, s) => rollOf.get(s) <= 26 && s.r < a.r ? s : a, { r: 99 }), nameAt = r => e.NAMES[4 + (r * 7) % 58], nm = s => nameAt(rollOf.get(s));
  let i = 0, phase = 'ready', since = 0, voice = null, heard = 0, ans = '', said = [], here = 26, wrong = 0, caught = 0, passed = 0, unfair = 0, node = null, cam = null, asked = false, named = false; e.room.write('হাজিরা', [], 'নবম শ্রেণি');
  const side = s => `${s.r > 3 ? 'পেছনের ' : s.r < 2 ? 'সামনের ' : ''}${s.x > .9 ? 'বাঁ দিক' : s.x < -.9 ? 'ডান দিক' : 'মাঝখান'} থেকে`, hud = () => { e.hud('here', `হাজির ${e.BN(here)}`); e.hud('roll', phase === 'end' ? 'খাতা শেষ' : `খাতা: রোল ${e.BN(FROM + Math.min(i, N - 1))}`); }, set = p => { phase = p; since = 0; hud(); e.redraw(); };
  const say = (s, by = '') => e.say(s, by), speak = (s, by, key, at) => { say(s, by); const c = CLIP[key], rate = at ? .95 + .12 * ((rollOf.get(at) * 7) % 10) / 9 : 1; long = c[1] / rate; heardIt = !!e.cut?.('class', c, at ? cl(-at.x / 3.4, -1, 1) * .8 : 0, rate, at ? 1 - at.r * .07 : 1.1); }; let long = 0, heardIt = false; e.record?.('class', VOICES);
  function call(full) { if (node || !['ready', 'ask'].includes(phase)) return; asked = true; named = !!full; voice = null; speak(full ? `${nameAt(FROM + i)}! রোল ${WORD[i]}, ${nameAt(FROM + i)}!` : `রোল ${WORD[i]}!`, 'আপনি', full ? `name${i}` : `roll${i}`); set('called'); }
  function reply() {
    const k = kind[i]; if (k === 'here' || (k === 'deaf' && named)) { voice = mine[i]; ans = k === 'deaf' ? 'উপস্থিত স্যার! শুনতে পাইনি।' : pick(YES); if (!said.includes(voice)) said.push(voice); } else if (k === 'proxy') { voice = proxies[i] ??= pick(said.some(s => s.r > 1) ? said.filter(s => s.r > 1) : said); ans = named ? 'উপস্থিত…' : pick(['প্রেজেন্ট স্যার…', 'ইয়েস স্যার…']); }
    if (voice) { heard = 3.2; speak(ans, side(voice), `yes${rollOf.get(voice) % 4}${ans.includes('শুনতে') ? 3 : ans.startsWith('উপ') ? 2 : ans.startsWith('প্র') ? 1 : 0}`, voice); if (!heardIt) e.sound('ping', .12); } else say(named ? 'এবারও কেউ সাড়া দিল না।' : 'ক্লাস চুপ। কেউ কেউ পেছনে তাকাচ্ছে।'); set('ask');
  }
  const proxies = [];
  function mark(yes) {
    if (node || phase !== 'ask') return; const k = kind[i]; e.sound('chalk', .25); if (yes) { here++; if (k === 'proxy') { passed++; say('পেছনে চাপা হাসি…'); e.sound('laugh', .3); } else if (k === 'away' || !voice) { wrong++; say('ওই নামে তো কেউ সাড়া দেয়নি!', e.NAMES ? nm(cap) : ''); } else say('খাতায় টিক।'); } else if (k === 'here' || k === 'deaf') { wrong++; if (k === 'deaf' && !named) say('পেছনে একজন চমকে তাকাল: "আমার রোল কি ডেকেছে?"'); else say('স্যার, আমি তো আছি!', nameAt(FROM + i)); } else say('অনুপস্থিত লেখা হলো।'); set('mark');
  }
  function accuse(s) {
    if (node || phase !== 'ask') return; const right = kind[i] === 'proxy' && s === voice; cam = null;
    if (right) { caught++; node = { s, say: `তোমার রোল তো ${e.BN(rollOf.get(s))}। ${WORD[i]} কোথায়?`, by: 'আপনি', b: [['মাথা নিচু…', () => { node = { s, down: 1, say: 'স্যার, ও অসুস্থ… মানে, মাঠে… মানে…', by: nm(s), b: [['দুজনেই কাল কান ধরবে', () => close('অনুপস্থিত লেখা হলো। ক্লাস একদম চুপ।')], ['আজ মাফ, খাতায় অনুপস্থিত', () => close('ধন্যবাদ স্যার।', nm(s))]] }; since = 0; say(node.say, node.by); e.redraw(); }]] }; }
    else { unfair++; node = { s, say: s === voice ? `স্যার, আমারই তো রোল ${WORD[i]}!` : 'স্যার, আমি তো কিছুই বলিনি!', by: nm(s), b: [['আচ্ছা, বসো', () => { node = null; say('সবাই মুচকি হাসছে।'); set('ask'); }]] }; }
    since = 0; say(node.say, node.by); e.redraw();
  }
  const close = (t, by) => { node = null; say(t, by); set('mark'); };
  function next() { i++; asked = named = false; voice = null; if (i >= N) { set('end'); say(`৪২ জনে ${e.BN(here)} জন হাজির।`, 'আপনি'); } else { say(''); set('ready'); call(); } }
  const act = (l, k, key, c = '') => e.act(`${l}${e.tall() ? '' : `<kbd class="key">${key}</kbd>`}`, 'hit', c, `data-k="${k}"`);
  const g = {
    follow(u, _, k) { if (!node && phase !== 'mark') e.view.yaw += (44 * u - e.view.yaw) * k; },
    look: 1, turn(dx) { e.view.yaw = cl(e.view.yaw - dx * .16, -44, 44); }, peek: () => ({ i, phase, kind: kind[i], voice, node: node?.say, here, caught, passed, wrong, unfair, other: seats.find(s => s !== voice && s.r === 1) }),
    top: () => e.pill('here') + e.pill('roll'), begin() { hud(); say(`${e.touch ? '"ডাকুন" চাপুন।' : 'Enter বা "ডাকুন"।'} সাড়া কোন দিক থেকে এল, খেয়াল করুন।`); },
    body: () => `<div class="bottom mid">${e.cap()}${node ? `<div class="acts">${node.b.map(([l], n) => e.act(l, 'hit', n ? '' : 'go', `data-n="${n}"`)).join('')}</div>` : phase === 'ready' ? `<div class="row write">${act('ডাকুন', 'call', 'Enter', 'go')}</div>` : phase === 'ask' ? `<div class="row write four">${act('হাজির', 'yes', 'H', voice ? 'go' : '')}${act('অনুপস্থিত', 'no', 'A')}${act('আরেকবার', 'call', 'Enter')}${act('নাম ধরে', 'name', 'N', voice ? '' : 'go')}</div>${voice ? '<p class="pill keys show">একই গলা দুবার? ছেলেটার ওপর চাপ দিন</p>' : ''}` : ''}</div>`,
    hit(d) { if (node) { if (since > .25) node.b[+d.n]?.[1](); return; } if (d.k === 'call') call(); else if (d.k === 'name') call(true); else if (d.k === 'yes') mark(true); else if (d.k === 'no') mark(false); },
    key(k) { if (node) { if (k === 'enter') g.hit({ n: 0 }); return; } if (k === 'enter') call(); else if (k === 'n') call(true); else if (k === 'h') mark(true); else if (k === 'a') mark(false); else if (k === 'arrowleft') g.turn(40); else if (k === 'arrowright') g.turn(-40); },
    tap(x, y) { if (node || phase !== 'ask') return; let best = null, d0 = 1; for (const s of seats) { const up = s === voice && kind[i] !== 'proxy' ? .4 : 0, h = e.spot(s.x, 301.08 + up, s.z - .12), b = e.spot(s.x, 300.78 + up, s.z - .12); if (!h || !b) continue; const d = Math.hypot((h[0] + b[0]) / 2 - x, (h[1] + b[1]) / 2 - y) / Math.max(20, Math.abs(b[1] - h[1]) * .9); if (d < d0) { d0 = d; best = s; } } if (best) accuse(best); },
    frame(dt, t) {
      since += dt; heard -= dt; if (!node) { if (phase === 'called' && since > Math.max(named ? 1.7 : 1.05, heardIt ? long + .15 : 0)) reply(); if (phase === 'mark' && since > 1.25) next(); if (phase === 'end' && since > 2.6) finish(); }
      const real = voice && kind[i] !== 'proxy' && !node, k = ease(cl(phase === 'ask' ? since * 3.5 : phase === 'mark' ? 1 - since * 3 : 0));
      for (const s of seats) {
        const w = e.boy(10 + s.n); if (node?.s === s) { const q = node.down ? POSE({ aL: [.1, .06, .3], aR: [.1, .06, .3], nod: .42 + .02 * Math.sin(t * 2) }) : stand(t, w.seed); if (!node.down) q.nod = -.12; e.put(w, q, s.x, s.z - .26, 0); continue; }
        if (real && s === voice && k > .02) { e.put(w, e.P.up(stand(t, w.seed), k), s.x, s.z - .26 * k, 0); continue; } let q = sit(t, w.seed);
        if (voice && kind[i] === 'proxy' && s === voice && !node && (phase === 'ask')) { const h = cl(heard); q.lean = .3 + .14 * h; q.nod = .3; q.aR = [1.0 + .3 * h, .1, 1.2 + .7 * h]; q.arms = [0, 1]; } else if (voice && kind[i] === 'proxy' && s.r === voice.r && s.k === voice.k && !node && phase === 'ask' && heard > 0) q = e.P.chat(t, w.seed, s.x < voice.x ? 1 : -1); else if (phase === 'ask' && !voice && s.n % 4 === 0) q.turn = .9 * Math.sin(t * .8 + s.n); else if (node && s.n % 3 === 0) q.turn = cl(angle(bearing(s.x, s.z, node.s.x, node.s.z), 0) * D, -1, 1);
        e.sitting(s, q, w);
      }
      const tall = e.tall(); if (tall && voice && !node && phase === 'ask' && since < 1.2) e.view.yaw += (cl(angle(bearing(0, .55, voice.x, voice.z), 180), -44, 44) * .85 - e.view.yaw) * Math.min(1, dt * 5); // a narrow screen turns towards the voice
      let to = [0, 1.74, .55, 180 + e.view.yaw, -.15 - (tall ? .06 : 0), tall ? 72 : 60]; if (node) { const { s } = node, x = cl(s.i === 2 ? s.x + .8 : s.x - .8, -4.2, 4.2), z = Math.max(.75, s.z - 1.75); to = [x, 1.62, z, bearing(x, z, s.x, s.z - .26), -.13 - (tall ? .12 : 0), tall ? 60 : 50]; } cam ??= to; const f = node || phase === 'mark' ? Math.min(1, dt * 7) : 1; cam = f === 1 ? to : cam.map((v, j) => j === 3 ? v + angle(to[3], v) * f : v + (to[j] - v) * f); e.eye(...cam);
    },
  };
  function finish() {
    const bad = passed + wrong, tail = ` প্রক্সি ধরেছেন ${e.BN(caught)}টা, পার পেয়েছে ${e.BN(passed)}টা।`; say('');
    e.finish(unfair > 2 ? { title: 'সবাইকেই সন্দেহ', text: `ভুল করে দাঁড় করিয়েছেন ${e.BN(unfair)} জনকে। কাল কেউ আর জোরে সাড়া দেবে না।` + tail } : caught && !passed ? { title: bad ? 'প্রক্সি ধরা পড়েছে' : 'খাতা ঠিক আছে', text: `৪২ জনে ${e.BN(here)} জন হাজির। এই সংখ্যাই যাবে সিঙ্গারার slip-এ।` + tail } : passed ? { title: 'প্রক্সি পার পেয়েছে', text: `খাতায় ${e.BN(here)} জন, বেঞ্চে তার চেয়ে কম। সিঙ্গারা বাঁচবে, ক্যাপ্টেনের মজা।` + tail } : { title: 'হাজিরা শেষ', text: `৪২ জনে ${e.BN(here)} জন হাজির।` + tail });
  }
  return g;
}
