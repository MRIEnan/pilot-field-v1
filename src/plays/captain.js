// The captain's five minutes. One stands before the class and looks round; whoever talks is noted in the mind with a press,
// then one turns to the board and writes, letter by letter, with the class behind one's back. At the end Sir reads the board and asks.
import { classOf, SIR } from './board.js';
import { stand, sit, stride, talk, blend, atten, POSE } from '../people.js';
const rnd = Math.random, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), D = Math.PI / 180, LONG = 80, TIP = [0, .055, -.055];
export default function (e) {
  const { taken, pairs } = classOf(), T = e.THREE, nm = p => p.who === 0 ? e.NAMES[60] : e.NAMES[p.who], RAFI = taken.find(p => p.who === 1), me = e.boy(0);
  let left = LONG, mode = 'watch', turn = 0, snap = 0, talks = [], next = 1.5, mind = [], board = [], job = null, wrote = 0, flash = 0, hint = '', right = 0, wrong = [], missed = 0, blur = 0, dust = 0, rasp = 0, near = null, hx = -1.4, ask = 0;
  // About Rafi: '' nothing yet, 'write', 'hush' or 'skip' chosen; seen = one had him in view while he talked.
  const rafi = { talked: false, seen: 0, did: '' }; let node = null, since = 0;
  const q0 = POSE({ aL: [.1, .1, .2], aR: [2.05, .06, .5], nod: -.1, arms: [0, 1], grip: [0, .85] }), group = new T.Group(), stick = new T.Mesh(new T.CylinderGeometry(.008, .0095, .085, 8), new T.MeshLambertMaterial({ color: '#fffdf4' })), cane = new T.Mesh(new T.CylinderGeometry(.006, .009, .72, 6), new T.MeshLambertMaterial({ color: '#8a6238' }));
  const N = 26, pos = new Float32Array(N * 3).map((_, i) => [0, 301.6, -.2][i % 3]), fall = Array.from({ length: N }, () => [0, 0, 0, 0]), dots = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)), new T.PointsMaterial({ color: '#f0efe6', size: .008, transparent: true, opacity: .75, depthWrite: false })); dots.frustumCulled = false; group.add(stick, cane, dots); stick.visible = cane.visible = false; e.scene.add(group);
  const fresh = () => e.room.write('কথা বলেছে', board, 'নবম শ্রেণি', 5), busy = p => talks.some(k => k.p.includes(p)), hushed = p => talks.concat(gone).find(k => k.p.includes(p)); let gone = [];
  fresh();
  function hud() { e.hud('time', node ? 'স্যার এসেছেন' : `স্যার ফিরবেন ${e.clock(left)}`); e.hud('n', node ? '' : job ? `লিখছেন: ${job.text}` : `বোর্ডে ${e.BN(board.length)}টা`); e.hud('mind', node || !mind.length ? '' : `মনে আছে: ${mind.map(m => m.lost ? '…?' : nm(m.p)).join(', ')}`); }
  function people(t, up = () => null) {
    const now = new Map(talks.flatMap(k => k.p.map((p, i) => [p.who, i ? -1 : 1])));
    for (const p of taken) { const who = e.boy(p.who === 0 ? 70 : p.who), u = up(p, who); if (u) { e.put(who, u, p.s.x, p.s.z - .26, 0); continue; } const side = now.get(p.who), q = side ? e.P.chat(t, who.seed, side) : sit(t, who.seed); if (!side) q.nod += .12 * (Math.sin(t * .3 + who.seed * 40) > .2 ? 1 : 0); e.sitting(p.s, q, who); }
  }
  // ---- cameras: one's own eyes before the class, and over the shoulder at the board
  const eyes = (yaw, pitch) => { const a = yaw * D, tall = e.tall(), p = pitch - (tall ? .1 : 0); return [.35, 1.62, .72, .35 + Math.sin(a) * Math.cos(p), 1.62 + Math.sin(p), .72 - Math.cos(a) * Math.cos(p), tall ? 60 : 56]; };
  const shoulder = (x, y) => e.tall() ? [x + .75, 1.75, 1.95, x + .02, .55 * y + .68, 0, 52] : [x + 1.3, 1.74, 1.5, x + .06, .5 * y + .8, 0, 46], shot = a => e.shootCam([a[0], a[1] + 300, a[2], a[3], a[4] + 300, a[5], a[6]]);
  // The turn itself: the head goes round first, then one is seen from behind, chalk already at the board.
  function look(k) { const [x, y] = near ?? [-1.4, 1.7], w = e.view.yaw, to = w > 180 ? 340 : 20; if (k <= .62) shot(eyes(w + (to - w) * ease(k / .62), (e.view.pitch - .1) * (1 - k / .62))); else shot(mix(eyes(to, 0), shoulder(x, y), ease((k - .62) / .38))); }
  // ---- writing
  function take() { mind = mind.filter(m => !m.lost); const m = mind.shift(); if (!m) return false; job = { ...e.room.trace(board.length, nm(m.p)), k: 0, m }; near = e.room.wall([job.x0 + job.w * .5, job.y0 - 14]); return true; }
  function done() { board.push(job.text); e.room.ink(job, 1); if (!job.m.ok) wrong.push(job.m.p); else right++; if (job.m.p === RAFI) rafi.did = 'write'; job = null; wrote = .55; }
  function hand(dt, t, on) {
    if (!near) return; const w = job ? job.at(job.k) : null, p = w ? e.room.wall(w) : [near[0] + .16, near[1] - .28], lift = on ? 0 : .05, goal = [p[0], 300 + p[1], .035 + lift + (job ? 0 : .12)]; hand.at ??= goal.slice(); const f = Math.min(1, dt * (on ? 26 : 9)); hand.at = mix(hand.at, goal, f); hand.near = Math.hypot(hand.at[0] - goal[0], hand.at[1] - goal[1]) < .06;
    const bx = hand.at[0] - .17, was = hx; hx += (bx - hx) * Math.min(1, dt * 4); const step = Math.abs(hx - was) > dt * .12, bz = .36 + .16 * cl((1.72 - near[1]) / .45); q0.turn = -.12 - (hand.at[0] - near[0]) * .5; q0.nod = -.06 - (near[1] - 1.45) * .5; q0.lean = near[1] < 1.3 ? .1 : .02; const s = step ? .1 : 0; q0.lL[0] = s * Math.sin(t * 9); q0.lR[0] = -q0.lL[0];
    hand.off = e.crowd.reach(me, q0, hx, 300, bz, 6, hand.at, TIP); e.put(me, q0, hx, bz, 6); const a = e.crowd.hold(1).at, v = new T.Vector3(...TIP).normalize(); stick.position.set(a[0], a[1], a[2]).addScaledVector(v, Math.hypot(...TIP) - .0425); stick.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v); stick.visible = true;
    if (on && (dust -= dt) < 0) { dust = .05; const i = Math.floor(rnd() * N); fall[i] = [(rnd() - .5) * .05, -.02, .03 + rnd() * .05, 1.1]; pos.set([hand.at[0] + (rnd() - .5) * .02, hand.at[1] - .01, .045], i * 3); }
  }
  function powder(dt) { for (let i = 0; i < N; i++) { const f = fall[i]; if (f[3] <= 0) continue; f[3] -= dt; f[1] -= .55 * dt; for (let j = 0; j < 3; j++) pos[i * 3 + j] += f[j] * dt; if (f[3] <= 0) pos[i * 3 + 2] = -.2; } dots.geometry.attributes.position.needsUpdate = true; }
  const face = quick => { if (mode !== 'board' && !(mode === 'to')) return; mode = 'back'; snap = quick ? 1 : 0; // Whoever has only just begun is caught in the act; the others fall silent as one turns.
    let caught = false; for (const k of talks) { if (quick && k.age < 2.6) { k.till = k.age + 3; caught = true; } else if (k.age > .4 && !k.friend) k.till = Math.min(k.till, k.age + .75); } hint = caught ? 'হাতেনাতে!' : ''; e.redraw(); };
  // ---- noting a boy
  function pick(best) {
    const n = nm(best); if (board.includes(n)) return tell(`${n}-র নাম বোর্ডে আছে`); if (mind.some(m => m.p === best && !m.lost)) return tell(`${n}, মনে আছে`); const k = hushed(best);
    if (best === RAFI && k && !rafi.did) { ask = 1; tell('দোস্ত, আমার নামটা লিখিস না!', 'রাফি', 99); e.redraw(); return; }
    mind = mind.filter(m => m.p !== best); mind.push({ p: best, ok: !!k, t: 0 }); if (k) { k.caught = 1; k.till = Math.min(k.till, k.age + 1); } tell(k ? ['ধরা!', 'কলম চাইছিলাম, captain!', 'আর বলব না!'][Math.floor(rnd() * 3)] : 'আমি তো কিছু বলি নাই!', n); hud(); e.redraw();
  }
  const tell = (s, who = '', d = 2.3) => { e.say(s, who); flash = d; };
  // ---- Sir comes back: what he says depends on the board, on Rafi and on the answers
  const S = {
    enter(t) { people(t); e.put(me, atten(), .25, .95, 100); const k = cl(since / 1.7), w = cl((1.8 - since) * 5); e.put(SIR, blend(stand(t, .3), stride(since * 4.6, 0), w), 4.2 - 2.9 * k, 2.4 - .3 * k, w > .1 ? 276 : 316); shot(e.tall() ? [-.9, 1.9, 5.2, -.25, 1.3, .5, 64] : [-2.9, 1.95, 5.6, 1, 1.15, .9, 54]); },
    ask(t) { people(t); e.put(SIR, talk(t, .3), .5, 1.55, 318); shot([-.62, 1.55, .42, -.62 + Math.sin(137 * D), e.tall() ? 1.46 : 1.52, .42 - Math.cos(137 * D), e.tall() ? 58 : 48]); },
    call(t) { const L = node.who ?? []; people(t, (p, w) => p === node.speaks ? POSE({ aL: [.05, .1, .2], aR: [1.4, -.05, .12], nod: -.05, arms: [0, 1] }) : L.includes(p) ? blend(sit(t, w.seed), stand(t, w.seed), cl(since * 1.6 - L.indexOf(p) * .5)) : null); e.put(SIR, POSE({ aR: [1.4, .12, .15], aL: [.1, .1, .4], arms: [0, 1] }), -1.5, 1.2, 150); const p = node.speaks?.s; if (p) { const z = p.z - .26, y = e.tall() ? 1.16 : 1.22; shot([p.x * .55, 1.66, Math.max(.3, z - 1.9), p.x, y, z, e.tall() ? 58 : 44]); } else shot(e.tall() ? [.1, 1.75, .35, .1, 1.42, 2, 70] : [.1, 1.66, .35, .24, 1.54, 1.35, 62]); },
    ears(t) { const L = node.who ?? []; people(t, (p, w) => L.includes(p) ? e.P.ears(t, w.seed) : null); e.put(me, stand(t, .1), -1.35, 1.3, 120); e.put(SIR, POSE({ aL: [.05, .12, .3], aR: [.5 + .12 * Math.sin(t * 5), .1, .9], nod: .08, arms: [0, 1], grip: [0, 1] }), -.2, 1.5, 200); rod(); shot(e.tall() ? [-.6, 1.95, .25, .1, 1.05, 4.3, 66] : [-3.4, 1.9, .5, .4, 1.15, 4.6, 56]); },
    self(t) { people(t); e.put(me, e.P.ears(t), .1, 1.35, 205); e.put(SIR, talk(t, .2), 1.2, 1.7, 275); shot(e.tall() ? [-1.3, 1.7, .4, .6, 1.2, 2.2, 62] : [-1.7, 1.75, .35, .6, 1.2, 3.1, 56]); },
    write(t, dt) { people(t); if (job) { job.k = Math.min(1, job.k + dt / 3); e.room.ink(job, job.k); if (job.k >= 1) { board.push(job.text); job = null; } } hand(dt, t, !!job); e.put(SIR, stand(t, .3), near[0] - 1.25, 1.0, 60); shot(shoulder(...near)); },
  };
  function rod() { const h = e.crowd.hold(1); cane.visible = true; cane.position.set(h.at[0], h.at[1] - .24, h.at[2] + .06); cane.rotation.set(.35, 0, .15); }
  const list = () => taken.filter(p => board.includes(nm(p))), some = () => list().filter(p => p !== RAFI).slice(0, 4), say3 = L => L.slice(0, 3).map(nm).join('। ') + '।';
  const go = n => { node = n; since = 0; cane.visible = stick.visible = false; if (n.run) n.run(); e.say(n.say ?? '', n.by ?? ''); hud(); e.redraw(); }, over = (title, text) => () => e.finish({ title, text });
  function verdict() {
    const B = list(), sly = rafi.talked && !board.includes('রাফি') && (rafi.did || rafi.seen > 1.2), bad = wrong.find(p => board.includes(nm(p)) && p !== RAFI), punish = (title, text) => ({ at: 'ears', who: B.slice(0, 5), by: 'স্যার', say: 'কান ধরো সবাই। কাল থেকে captain-এর কথা শুনবে।', b: [['ঠিক আছে স্যার', over(title, text)]] });
    const first = then => ({ at: 'enter', say: 'স্যার দরজায়। বোর্ড পড়ছেন, তারপর আপনার দিকে তাকালেন।', b: [['এগিয়ে যাই', () => go(then())]] });
    if (sly && (rafi.did !== 'hush' || rnd() < .75)) {
      const own = { at: 'write', run() { job = { ...e.room.trace(board.length, 'রাফি'), k: 0, m: { p: RAFI, ok: 1 } }; near = e.room.wall([job.x0 + job.w * .5, job.y0 - 14]); hand.at = null; hx = near[0] - .3; }, by: 'স্যার', say: 'হ্যাঁ, নিজের হাতে লেখো। বন্ধু হলেও নিয়ম এক।', wait: 3.6, b: [['লেখা শেষ', over('দেরিতে হলেও সত্যি', 'রাফিও কান ধরল। ছুটির পরে সে আপনার সঙ্গে কথা বলেছে, তবে পাঁচ মিনিট পরে।')]] };
      const truth = () => go({ at: 'call', who: [RAFI], by: 'স্যার', say: 'রাফি, তুমিও দাঁড়াও। Captain, নামটা এবার নিজে লেখো।', b: [['লিখে দিই', () => go(own)]] }), judge = B.find(p => p !== RAFI) ?? taken.find(p => p.s.r === 1 && p !== RAFI);
      return go(first(() => ({ at: 'ask', by: 'স্যার', say: 'রাফির নাম নেই কেন? আমি বারান্দা থেকে ওর গলা শুনেছি।', b: [['ভুল হয়েছে স্যার', truth], ['আমি দেখিনি স্যার', () => go({ at: 'call', who: [judge], speaks: judge, by: nm(judge), say: rafi.did === 'hush' ? 'স্যার, ও দেখেছে! রাফিকে ইশারাও করেছে!' : 'স্যার, ও সোজা রাফির দিকে তাকিয়ে ছিল!', b: [['এখন সত্যি বলি', truth], ['তবুও অস্বীকার', () => go({ at: 'self', by: 'স্যার', say: 'Captain-ই যদি মিথ্যা বলে, বাকিরা কী শিখবে?', b: [['কান ধরি', over('Captain-ই কান ধরে', `পক্ষপাত ধরা পড়েছে। আজ থেকে দায়িত্ব ${nm(judge)}-এর, আর সে আপনার নামই আগে লিখবে।`)]] })]] })], ['চুপ করে থাকা', () => go({ at: 'call', who: [RAFI], by: 'স্যার', say: 'যারা কথা বলেছ, নিজেরা দাঁড়াও। এক… দুই…', b: [['রাফি নিজেই দাঁড়াল', over('বন্ধু বাঁচাল', 'রাফি নিজে দাঁড়িয়ে গেল। স্যার হেসে দুজনকেই ছেড়ে দিলেন।')]] })]] })));
    }
    if (!B.length) return go(first(() => ({ at: 'ask', by: 'স্যার', say: 'বোর্ড ফাঁকা? আমি তো সিঁড়ি থেকেই হইচই শুনলাম।', b: [['ধরতে পারিনি স্যার', over('সৎ captain', 'স্যার বললেন, "আগামীবার চোখ-কান খোলা রাখবে।" দায়িত্বটা রয়ে গেল।')], ['সবাই চুপ ছিল স্যার', () => go({ at: 'self', by: 'স্যার', say: 'তাহলে হইচইটা তুমি একাই করেছ!', b: [['কান ধরি', over('সবার হয়ে একা', 'পুরো ক্লাস মুখ টিপে হাসল। টিফিনে তারা আপনাকে একটা সিঙ্গারা বেশি দিয়েছে।')]] })]] })));
    if (bad) return go(first(() => ({ at: 'call', who: [bad], speaks: bad, by: nm(bad), say: 'স্যার, আমি একটা কথাও বলিনি! পাশের জনকে জিজ্ঞেস করেন।', b: [['ভুল হয়েছে, নামটা কেটে দিই', () => go({ at: 'ask', by: 'স্যার', say: `ভুল মানা সাহসের কাজ। ${nm(bad)}, বসো। ${B.length > 1 ? 'বাকিরা দাঁড়াও।' : ''}`, run() { board = board.filter(n => n !== nm(bad)); fresh(); B.splice(B.indexOf(bad), 1); }, b: [['জি স্যার', () => B.length ? go(punish('ভুল শুধরানো captain', `একটা নাম কাটা গেল, ${nm(bad)} আপনাকে মাফ করে দিয়েছে।`)) : over('ভুল শুধরানো captain', `${nm(bad)} আপনাকে মাফ করে দিয়েছে। বোর্ডও ফাঁকা হয়ে গেল।`)()]] })], ['না স্যার, ও-ই বলছিল', () => go({ at: 'self', by: 'স্যার', say: `পুরো বেঞ্চ বলছে ${nm(bad)} চুপ ছিল। এবার তুমি কান ধরো।`, b: [['কান ধরি', over('ভুল নামের দাম', `${nm(bad)} হেসে ফেলেছে। পরেরবার আগে দেখে, তারপর লিখবেন।`)]] })]] })));
    const fair = () => ({ at: 'ask', by: 'স্যার', say: ['এদের কথা তুমি নিজে শুনেছ?', 'কে আগে শুরু করেছিল?'][Math.floor(rnd() * 2)], b: [['নিজে দেখেছি স্যার', () => go({ at: 'call', who: B.slice(0, 4), by: 'স্যার', say: `${say3(B)} দাঁড়াও।`, b: [['স্যার বিচার করুন', () => go(punish(right >= 5 ? 'পাকা captain' : 'ন্যায্য captain', `বোর্ডের ${e.BN(right)}টা নামই ঠিক ছিল${missed ? `, ${e.BN(missed)} জোড়া চোখ এড়িয়ে গেছে` : ''}। স্যার কাল আবার আপনাকেই দায়িত্ব দেবেন।`))]] })], ['ওদের এবার মাফ করে দেন', () => go({ at: 'call', who: B.slice(0, 4), by: 'স্যার', say: 'Captain বলছে বলে ছাড়লাম। আরেকবার হলে কান ধরে মাঠে!', b: [['ধন্যবাদ স্যার', over('মন জেতা captain', 'টিফিনে সবাই আপনার সঙ্গে বসতে চাইল। বোর্ড মুছতেও লোকের অভাব হয়নি।')]] })]] });
    go(first(fair));
  }
  const btns = b => `<div class="acts">${b.map(([l], i) => e.act(l, 'hit', i ? '' : 'go', `data-k="${i}"`)).join('')}</div>`;
  const g = {
    // For the tests: what is going on, and the end of the time.
    peek(end) { if (end) left = 0; const k = talks.find(k => !k.friend && !k.caught && k.age < k.till - 1.5); return { talk: k ? k.p[0].s : null, job: !!job, mode, board, mind: mind.length, off: hand.off, at: hand.at, rafiTalks: talks.some(k => k.friend), rafiAt: RAFI.s, node: node?.at }; },
    follow(u, v, k) { if (mode !== 'watch' || node || ask) return; const w = Math.abs(u) < .06 ? 0 : u; e.view.yaw += (180 + 58 * w - e.view.yaw) * k; e.view.pitch += (-v * (v > 0 ? .3 : .12) - e.view.pitch) * k; },
    look: true, turn(dx, dy) { if (mode !== 'watch' || node || ask) return; e.view.yaw = cl(e.view.yaw - dx * .16, 122, 238); e.view.pitch = cl(e.view.pitch + dy * .002, -.3, .12); },
    top: () => e.pill('time') + e.pill('n'),
    body: () => `${mode === 'watch' && !node && !ask ? '<i class="aim"></i>' : ''}<div class="bottom mid">${e.cap()}${node ? node.wait && since < node.wait ? '' : btns(node.b) : ask ? btns([['নাম লিখব'], ['ইশারায় চুপ করতে বলব'], ['দেখেও না দেখা']]) : `${e.pill('mind')}<div class="row write"><button type="button" class="go hold" data-hold="write" ${mode === 'watch' && !mind.some(m => !m.lost) ? 'disabled' : ''}>${mode === 'watch' ? 'বোর্ডে লিখুন' : 'চেপে লিখুন'}<kbd class="key">Space</kbd></button>${mode === 'watch' ? '' : e.act('ফিরে তাকান<kbd class="key">S</kbd>', 'hit', '', 'data-k="back"')}</div>`}</div>`,
    begin() { e.view.yaw = 180; e.view.pitch = 0; hud(); tell((e.touch ? 'টেনে' : 'Mouse নাড়িয়ে') + ' চারদিকে দেখুন। যে কথা বলছে, তাকে চাপ দিন', '', 5); },
    idle(_, t) { people(t); shot(eyes(180 + 14 * Math.sin(t * .2), -.12)); }, leave() { e.scene.remove(group); group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); },
    key(k) { if (k === 's' && !node) face(true); if (k === 'e' && mode === 'watch' && !node && !ask) g.tap(innerWidth / 2, innerHeight * .45, 2.2); },
    hit(d) {
      if (d.k === 'back') return face(!!job && job.k < 1); const i = +d.k;
      if (node) { if (node.b[i] && since > .25) node.b[i][1](); return; }
      if (ask) { ask = 0; rafi.did = ['write', 'hush', 'skip'][i]; const k = hushed(RAFI); if (k) k.till = k.age + (i === 2 ? 2.5 : .4); if (i === 0) { mind.push({ p: RAFI, ok: 1, t: 0 }); tell('রাফি গাল ফুলিয়ে বসে আছে।'); } else tell(i === 1 ? 'রাফি চুপ করল। কিন্তু বারান্দায় কার ছায়া?' : 'কেউ কিছু বলল না। দুজন মুখ চাওয়াচাওয়ি করল।'); hud(); e.redraw(); }
    },
    tap(x, y, wide = 1) {
      if (mode !== 'watch' || node || ask) return; let best = null, d0 = 1e9; for (const p of taken) { const s = e.spot(p.s.x, 301.08, p.s.z - .12), h = e.spot(p.s.x, 300.75, p.s.z - .12); if (!s || !h) continue; const r = wide * Math.max(24, Math.abs(h[1] - s[1]) * 1.1), d = Math.hypot(s[0] - x, s[1] - y); if (d < r && d / r < d0) { d0 = d / r; best = p; } } if (best) pick(best);
    },
    frame(dt, t) {
      since += dt; powder(dt);
      if (node) { const n = node; if (n.wait && since >= n.wait && since - dt < n.wait) e.redraw(); S[n.at](t, dt); return; }
      if (!ask) left -= dt; const [mx, my] = e.move(); if ((mx || my) && mode === 'watch') g.turn(-mx * 540 * dt / 1, -my * dt * 160); const press = e.held.has('write') || e.keys.has(' ');
      // Whispering: it starts more easily while one's back is turned.
      if (!ask && (next -= dt * (mode === 'board' ? 1.35 : 1)) <= 0 && left > 5) {
        next = 2.7 + rnd() * 2.4; const mate = pairs.find(q => q.includes(RAFI)), free = pairs.filter(q => q.every(p => p.who && p !== RAFI && !busy(p) && !board.includes(nm(p)) && !mind.some(m => m.p === p)));
        if (!rafi.talked && left < LONG * .6 && mate && !mate.some(busy) && mode === 'watch') { rafi.talked = true; talks.push({ p: mate, age: 0, till: 9, friend: 1 }); } else if (free.length && talks.length < 3) { const p = free[Math.floor(rnd() * free.length)], k = { p, age: 0, till: 5 + rnd() * 2.5 }; talks.push(k); if (mode !== 'watch') tell('হি হি… চুপ, captain শুনবে!', p[0].s.x > 0 ? 'পেছনে, বাঁ দিকে' : 'পেছনে, ডান দিকে', 2.2); }
      }
      for (const k of talks) k.age += ask ? 0 : dt; for (const k of talks) if (k.age > k.till) { k.end = 1.1; gone.push(k); if (!k.caught && !k.friend) missed++; } talks = talks.filter(k => k.age <= k.till); for (const k of gone) k.end -= dt; gone = gone.filter(k => k.end > 0);
      // Three names are too many to carry for long.
      for (const m of mind) m.t += dt; if (mind.filter(m => !m.lost).length > 2) { blur += dt; if (blur > 7) { blur = 0; const m = mind.find((m, i) => i && !m.lost); m.lost = true; tell(`একটা নাম মনে নেই! ${nm(m.p)[0]}…? ন… না…?`); if (m.p === RAFI) rafi.did = 'skip'; hud(); } } else blur = 0;
      if (mode === 'watch') { if (press && !ask && take()) { mode = 'to'; turn = 0; hand.at = null; hx = near[0] - .3; hint = ''; hud(); e.redraw(); } else if (talks.some(k => k.friend)) { const s = e.spot(RAFI.s.x, 301, RAFI.s.z); if (s && s[0] > 0 && s[0] < innerWidth) rafi.seen += dt; } }
      if (mode === 'to') { turn = Math.min(1, turn + dt / .85); if (turn >= 1) { mode = 'board'; e.redraw(); } } else if (mode === 'back') { turn = Math.max(0, turn - dt / (snap ? .48 : .85)); if (turn <= 0) { mode = 'watch'; stick.visible = false; if (job) { mind.unshift(job.m); job = null; fresh(); } if (hint) tell(hint); hud(); e.redraw(); } }
      else if (mode === 'board') { if (job) { const on = press && hand.near; if (on) { job.k = Math.min(1, job.k + dt / (.9 + job.w / 62)); if ((rasp -= dt) < 0) { rasp = 1.5; e.sound('chalk', .5); } e.room.ink(job, job.k); if (job.k >= 1) { done(); hud(); } } } else if ((wrote -= dt) < 0 && !(press && take())) { if (!mind.some(m => !m.lost)) face(false); else if (press) take(); hud(); } else hud(); }
      if ((flash -= dt) < 0) { const k = mode === 'watch' && talks.find(k => k.age > 1.4 && !k.caught); let d = ''; if (k) { const s = e.spot(k.p[0].s.x, 301, k.p[0].s.z); d = s && s[0] > 0 && s[0] < innerWidth ? 'সামনে ফিসফাস হচ্ছে' : `${Math.sin((e.view.yaw - Math.atan2(k.p[0].s.x - .35, -(k.p[0].s.z - .72)) / D) * D) > 0 ? 'বাঁ দিকে' : 'ডান দিকে'} ফিসফাস শোনা যাচ্ছে`; } else if (mode === 'board' && job && !press) d = 'চেপে ধরে রাখলে লেখা চলে'; e.say(d); }
      hud(); people(t); if (mode === 'watch') shot(eyes(e.view.yaw, e.view.pitch - .1)); else { if (turn > .7) hand(dt, t, mode === 'board' && !!job && press); else stick.visible = false; look(turn); }
      if (left <= 0) { talks = []; gone = []; if (job) { if (job.k > .5) { e.room.ink(job, 1); done(); } else fresh(); job = null; } mode = 'watch'; turn = 0; mind = []; ask = 0; verdict(); }
    },
  };
  return g;
}
