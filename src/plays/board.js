// Names on the board: as the captain (captain.js), or as the one who chats behind the captain's back.
import { SEATS } from './room.js';
import { stand, sit, stride, blend, POSE } from '../people.js';
import captain from './captain.js';
const rnd = Math.random, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const SIR = { face: 'sir', top: '#d5dbe6', bottom: '#2b2f38', long: true, skin: '#a06a47', h: 1.05, seed: .3, hair: '#3a3634' };
// Who sits where today, and the pairs on one bench who can whisper to each other.
export function classOf() { const taken = SEATS.filter(s => (s.n * 37 % 63) < 50).map((s, who) => ({ s, who })); return { taken, pairs: taken.flatMap(a => taken.filter(b => b.s.r === a.s.r && b.s.k === a.s.k && b.s.i === a.s.i + 1).map(b => [a, b])) }; }
export default (e, role) => role === 'talker' ? talker(e) : captain(e);
function talker(e) {
  const { taken, pairs } = classOf(), nm = p => e.NAMES[p.who], [mine, pal] = pairs.find(([a]) => a.s.r === 3) ?? pairs[4];
  let left = 60, talking = false, end = -1, looking = 0, face = 0, goal = 0, wait = 2, story = 0, strikes = 0, seen = 0, flash = 0, names = [];
  const board = () => e.room.write('কথা বলেছে', names, 'নবম শ্রেণি', 5), hud = () => { e.hud('time', e.clock(left)); e.hud('n', `ধরা ${e.BN(strikes)}/৩`); const b = document.querySelector('#ui .fill i'); if (b) b.style.width = story * 100 + '%'; }; board();
  function people(t) { for (const p of taken) { const who = e.boy(p.who), side = talking ? p === mine ? 1 : p === pal ? -1 : 0 : 0, q = side ? e.P.chat(t, who.seed, side) : sit(t, who.seed); if (strikes > 2 && end > 2 && p === mine) e.put(who, e.P.ears(t, who.seed), p.s.x, p.s.z - .28, 0); else e.sitting(p.s, q, who); } }
  function sir(t) { if (end < 0) return; const k = cl(end / 2.2), w = cl((2.3 - end) * 4); e.put(SIR, blend(blend(stand(t, .3), POSE({ aR: [1.05 + .35 * Math.sin(t * 6), .1, .5], arms: [0, 1], grip: [0, 1] }), end > 3 ? .8 : 0), stride(end * 4.4, 0), w), 4.3 - 3.2 * k, 1.5 + .9 * k, w > .1 ? 270 : 180); }
  function view(t) { people(t); e.put(e.boy(71), POSE({ aL: [.35, .15, 1.1], aR: [.9, .12, 1.3], arms: [.6, .9], nod: .05, grip: [0, .8] }), .5, 1.2, 180 + face); if (strikes > 2) sir(t); e.cam([mine.s.x + .9, 1.75, mine.s.z + 2.0, .2 + mine.s.x * .4, .95, 1.4, 50]); }
  const done = () => e.finish(story >= 1 ? { title: 'গল্প শেষ!', text: strikes ? `পুরো গল্পটা বলা হলো, তবে বোর্ডে নাম উঠেছে ${e.BN(strikes)} বার।` : 'পুরো গল্পটা বলা হলো, captain টেরই পায়নি।' } : strikes > 2 ? { title: 'ধরা!', text: 'তিনবার নাম উঠেছে। স্যার এসে কান ধরিয়ে দাঁড় করালেন।' } : { title: 'স্যার এসে গেলেন', text: 'গল্পটা শেষ হলো না। টিফিনে বাকিটা।' });
  return {
    top: () => e.pill('time') + e.pill('n'), body: () => `<div class="bottom mid">${e.cap()}<div class="fill"><i style="width:${story * 100}%"></i></div><button type="button" class="go hold" data-hold="talk">চেপে ধরে গল্প করুন</button></div>`,
    begin() { hud(); e.say('Captain অন্য দিকে তাকালে গল্প করুন'); }, idle(_, t) { view(t); },
    frame(dt, t) {
      if (end < 0) {
        left -= dt; wait -= dt; if (wait <= 0) { looking = 1 - looking; if (looking) { goal = (rnd() - .5) * 26; wait = 1.5 + rnd() * 1.6; } else { goal = (rnd() < .5 ? -1 : 1) * (70 + rnd() * 90); wait = 2 + rnd() * 2.4; } }
        face += (goal - face) * Math.min(1, dt * 5.5); const eyes = Math.abs(face) < 38; talking = e.held.has('talk') || e.keys.has(' '); if (talking) story = Math.min(1, story + dt / 17);
        seen = eyes && talking ? seen + dt : 0; if (seen > .38) { strikes++; seen = -2.2; names = [`${nm(mine)} ×${e.BN(strikes)}`]; board(); e.sound('chalk', .6); e.say(`${nm(mine)}, নাম লিখলাম!`, 'Captain'); flash = 2.2; } if ((flash -= dt) < 0) e.say(eyes ? 'Captain তাকিয়ে আছে, চুপ!' : 'এখন বলা যায়'); hud(); if (strikes > 2 || story >= 1 || left <= 0) { end = 0; talking = false; e.say(''); }
      } else { end += dt; if (end > (strikes > 2 ? 5.5 : 1.4)) done(); }
      view(t);
    },
  };
}
