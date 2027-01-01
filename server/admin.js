// The owner's side: one admin account, its sessions, and everything owner.html shows and does.
// Roles: 'admin' runs the site. 'member' is kept for later: nobody can become one or sign in as one yet, and no route lets one in.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { PILOT, known } from '../src/schools.js';

const DAY = 864e5, WEEK = 7 * DAY, ZONE = 6 * 36e5, N = 2 ** 15;
export const ROLES = { admin: { dashboard: true }, member: { dashboard: false } };
export const GAMES = ['board', 'hand', 'penfight', 'singara', 'roll', 'flee', 'bar', 'field', 'cock', 'biscuit', 'exam', 'guard', 'pen'], TIMES = ['morning', 'noon', 'match', 'dusk', 'night'], SCENES = 10;
// A day is Bangladesh's, from midnight to midnight, wherever the server stands.
export const dayOf = (t = Date.now()) => new Date(+t + ZONE).toISOString().slice(0, 10), dayStart = (t = Date.now()) => new Date(Math.floor((+t + ZONE) / DAY) * DAY - ZONE);
const daysBack = n => Array.from({ length: n }, (_, i) => dayOf(Date.now() - (n - 1 - i) * DAY));

// ---- what the admin has set for the site
export const PLAIN = { note: '', noteOn: false, cards: true, rooms: true, songs: true, say: true, time: '', hide: [] }; let held = null, heldAt = 0;
export async function site(db) { if (!held || Date.now() - heldAt > 10e3) { const { _id, ...d } = await db.settings.findOne({ _id: 'site' }) || {}; held = { ...PLAIN, ...d }; heldAt = Date.now(); } return held; }
// For visitors: a note that is not up is nobody's business.
export const shown = s => ({ note: s.noteOn ? s.note : '', cards: s.cards, rooms: s.rooms, songs: s.songs, say: s.say, time: s.time, hide: s.hide });

// ---- numbers kept by the day, for the log is only kept ninety days
export const count = (db, day, inc) => db.days.updateOne({ _id: day }, { $inc: inc }, { upsert: true });
// What a batch of log lines adds to each day.
export function tally(list) { const d = {}, add = (e, k) => { const o = d[dayOf(e.at)] ??= {}; o[k] = (o[k] || 0) + 1; }; for (const e of list) { if (e.e === 'game' && GAMES.includes(e.d)) add(e, 'games.' + e.d); else if (e.e === 'reach' && /^\d$/.test(e.d) && +e.d < SCENES) add(e, 'reach.' + e.d); else if (e.e === 'school' && known(e.d)) add(e, 'schools.' + e.d); else if (e.e === 'story-end') add(e, 'ends'); else if (e.e === 'error') add(e, 'errors'); } return d; }
// Days from before this was counted, read once from the log.
async function backfill(db) {
  if (await db.settings.findOne({ _id: 'backfill' })) return; const day = { $dateToString: { date: '$at', format: '%Y-%m-%d', timezone: '+06:00' } }, max = {}, put = (k, f, n) => { (max[k] ??= {})[f] = n; };
  for (const r of await db.log.aggregate([{ $match: { v: { $ne: '' } } }, { $group: { _id: { d: day, v: '$v' } } }, { $group: { _id: '$_id.d', n: { $sum: 1 } } }]).toArray()) put(r._id, 'visitors', r.n);
  for (const r of await db.log.aggregate([{ $match: { e: { $in: ['game', 'school', 'story-end', 'error'] } } }, { $group: { _id: { d: day, e: '$e', k: { $cond: [{ $in: ['$e', ['game', 'school']] }, '$d', ''] } }, n: { $sum: 1 } } }]).toArray()) { const { d, e, k } = r._id; if (e === 'game' ? GAMES.includes(k) : e !== 'school' || known(k)) put(d, { game: 'games.' + k, school: 'schools.' + k, 'story-end': 'ends', error: 'errors' }[e], r.n); }
  const L = Object.entries(max).map(([k, v]) => ({ updateOne: { filter: { _id: k }, update: { $max: v }, upsert: true } })); if (L.length) await db.days.bulkWrite(L, { ordered: false }); await db.settings.updateOne({ _id: 'backfill' }, { $set: { at: new Date() } }, { upsert: true });
}
// Cards turned down go for good after thirty days, with their pictures; feedback thrown away after one.
let swept = 0; export async function sweep(db) {
  if (Date.now() - swept < 6 * 36e5) return; swept = Date.now(); const old = { state: 'no', decided: { $lt: new Date(Date.now() - 30 * DAY) } };
  for (const d of await db.alumni.find(old).limit(300).toArray()) { const r = await db.alumni.deleteOne({ _id: d._id, ...old }); if (r.deletedCount && d.photo) await db.photos.deleteOne({ _id: d.photo }); } await db.feedback.deleteMany({ gone: { $lt: new Date(Date.now() - DAY) } });
}
export const forget = () => { swept = 0; held = null; };

// ---- the password, kept only as a print that cannot be read back
const stretch = (p, salt) => new Promise((ok, no) => scrypt(p.normalize('NFKC'), salt, 32, { N, r: 8, p: 1, maxmem: 64 * 2 ** 20 }, (e, k) => e ? no(e) : ok(k)));
const lock = async p => { const salt = randomBytes(16); return { salt: salt.toString('base64'), key: (await stretch(p, salt)).toString('base64') }; };
const opens = async (p, l) => { const k = await stretch(p, Buffer.from(l?.salt || 'AAAAAAAAAAAAAAAAAAAAAA==', 'base64')); return !!l && timingSafeEqual(k, Buffer.from(l.key, 'base64')); };
const ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', newCode = () => { const c = [...randomBytes(10)].map(b => ALPHA[b & 31]).join(''); return c.slice(0, 5) + '-' + c.slice(5); };
const device = ua => { const u = String(ua || ''), os = /android/i.test(u) ? 'Android ফোন' : /iphone/i.test(u) ? 'iPhone' : /ipad/i.test(u) ? 'iPad' : /windows/i.test(u) ? 'Windows computer' : /mac os/i.test(u) ? 'Mac' : /linux/i.test(u) ? 'Linux computer' : 'অন্য যন্ত্র', b = /edg\//i.test(u) ? 'Edge' : /opr\//i.test(u) ? 'Opera' : /samsung/i.test(u) ? 'Samsung browser' : /firefox|fxios/i.test(u) ? 'Firefox' : /chrome|crios/i.test(u) ? 'Chrome' : /safari/i.test(u) ? 'Safari' : ''; return os + (b && ', ' + b); };

export function adminRoutes({ Stop, hash, same, text, year, word, limit, pub, seen, which, of, now, env }) {
  const token = req => word(/(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie || '')?.[1], /^[\w-]{40,64}$/), out = () => new Stop(401, 'আগে ঢুকুন।');
  // Every route below asks this first: a live session, of an account whose role may open the dashboard.
  async function admin(db, req) {
    const t = token(req); if (!t) throw out(); const s = await db.sessions.findOne({ _id: hash('sid' + t), until: { $gt: new Date() } }), u = s && await db.users.findOne({ _id: s.user }); if (!u || !ROLES[u.role]?.dashboard || u.turn !== s.turn) throw out();
    if (Date.now() - s.last > 3e5) await db.sessions.updateOne({ _id: s._id }, { $set: { last: new Date() } }); return { u, s };
  }
  const note = (db, t) => db.history.insertOne({ at: new Date(), t });
  const cookie = (req, res, v, age) => res.setHeader('set-cookie', `sid=${v}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`);
  async function enter(db, req, res, u) { const t = randomBytes(32).toString('base64url'), at = new Date(); await db.sessions.insertOne({ _id: hash('sid' + t), pid: randomBytes(6).toString('hex'), user: u._id, turn: u.turn, on: device(req.headers['user-agent']), at, last: at, until: new Date(+at + WEEK) }); cookie(req, res, t, WEEK / 1000); }
  const tries = (db, who) => limit(db, who, 'login', 8, 9e5), fine = (db, who) => db.rate.deleteMany({ _id: { $in: [0, 1].map(i => `login:${Math.floor(Date.now() / 9e5) - i}:${who}`) } });
  const wrong = async (db, t) => { const h = new Date(Math.floor(Date.now() / 36e5) * 36e5); await db.history.updateOne({ _id: 'wrong:' + h.getTime() }, { $set: { at: new Date(), t: 'ভুল চেষ্টা, ঢুকতে পারেনি' }, $inc: { n: 1 } }, { upsert: true }); throw new Stop(403, t); };
  const mail = v => { const m = typeof v === 'string' ? v.trim().toLowerCase() : ''; if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(m) || m.length > 120) throw new Stop(400, 'Email-টা ঠিক করে লিখুন।'); return m; };
  const pass = v => { if (typeof v !== 'string' || [...v].length < 12) throw new Stop(400, 'Password অন্তত ১২ অক্ষরের হতে হবে।'); if (v.length > 200) throw new Stop(400, 'Password এত লম্বা হবে না।'); if (same(v, env.OWNER_PASSWORD)) throw new Stop(400, 'Setup code-টাই password করা যাবে না, নতুন একটা দিন।'); if (new Set(v).size < 5) throw new Stop(400, 'একই অক্ষর বারবার নয়, আরেকটু কঠিন password দিন।'); return v; };
  const str = v => typeof v === 'string' ? v.slice(0, 200) : '', codes = () => { const plain = Array.from({ length: 8 }, newCode); return { plain, kept: plain.map(c => hash('code' + c)) }; }, turn = () => randomBytes(9).toString('base64url');

  // ---- cards
  const STATE = { on: 'বোর্ডে তোলা', no: 'বাদ দেওয়া', wait: 'অপেক্ষায় ফেরানো' }, digits = s => s.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)), safe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exact = d => ({ _id: d._id, name: d.name, batch: d.batch, note: d.note, photo: d.photo, ...of(d.school || PILOT) }), late = () => new Stop(409, 'কার্ডটা এর মধ্যে বদলেছে, আবার দেখে নিন।');
  const say = async (db, v) => { const i = word(v, /^[0-9a-f]{24}$/); if (!i) throw new Stop(404, 'মতামতটা আর নেই।'); return new ObjectId(i); };
  // One fault, however often and with whatever numbers in it.
  const kind = d => d.replace(/\d+/g, '#').slice(0, 160), faultId = (d, s) => hash('fault' + kind(d) + '|' + (s || ''));
  async function faults(db) {
    const from = new Date(Date.now() - 30 * DAY), [L, done] = await Promise.all([db.log.aggregate([{ $match: { e: 'error', at: { $gt: from } } }, { $sort: { at: -1 } }, { $group: { _id: { d: '$d', s: '$s' }, n: { $sum: 1 }, phone: { $sum: { $cond: ['$p', 1, 0] } }, last: { $first: '$at' } } }, { $limit: 2000 }]).toArray(), db.faults.find().toArray()]), D = new Map(done.map(f => [f._id, f.done])), G = new Map();
    for (const { _id: { d, s }, n, phone, last } of L) { const k = faultId(d, s), g = G.get(k); if (!g) G.set(k, { id: k, t: d, s: s || '', n, phone, last }); else { g.n += n; g.phone += phone; if (last > g.last) { g.last = last; g.t = d; } } } return [...G.values()].map(g => ({ ...g, open: !(D.get(g.id) >= g.last) })).sort((a, b) => b.open - a.open || b.last - a.last).slice(0, 100);
  }
  const space = db => db.db.stats().then(s => Math.round(((s.dataSize || 0) + (s.indexSize || 0)) / 1048576 * 10) / 10, () => 0), sum = (L, f) => { const o = {}; for (const d of L) for (const [k, n] of Object.entries(d[f] || {})) o[k] = (o[k] || 0) + n; return o; };
  const daily = async (db, n) => { const K = daysBack(n), M = new Map((await db.days.find({ _id: { $in: K } }).toArray()).map(d => [d._id, d])), today = await db.visitors.countDocuments({ last: { $gte: dayStart() } }); return K.map((k, i) => ({ visitors: 0, ...M.get(k), ...(i === n - 1 && { visitors: today }), _id: k })); };

  return {
    async 'GET me'({ db, req }) { const u = await db.users.findOne({ role: 'admin' }, { projection: { _id: 1 } }); if (!u) return { state: 'none' }; try { const a = await admin(db, req); return { state: 'in', email: a.u.email, role: a.u.role, codes: a.u.codes.length }; } catch (e) { if (e.code === 401) return { state: 'out' }; throw e; } },
    // Once only. The account's _id is fixed, so that two at the same moment cannot both get in.
    async 'POST join'({ db, b, req, res, who }) {
      const shut = () => new Stop(403, 'Registration বন্ধ, admin আগেই আছে।'); if (await db.users.findOne({ _id: 'admin' })) throw shut(); await tries(db, who); if (!same(str(b.setup), env.OWNER_PASSWORD)) await wrong(db, 'Setup code মেলেনি।'); const email = mail(b.email), p = pass(b.password), c = codes(), u = { _id: 'admin', role: 'admin', email, pass: await lock(p), codes: c.kept, turn: turn(), at: new Date() };
      try { await db.users.insertOne(u); } catch (e) { if (e.code === 11000) throw shut(); throw e; } await fine(db, who); await enter(db, req, res, u); await note(db, 'Admin account খোলা হলো'); return { email, codes: c.plain };
    },
    async 'POST login'({ db, b, req, res, who }) { await tries(db, who); const u = await db.users.findOne({ email: str(b.email).trim().toLowerCase() }), ok = await opens(str(b.password), u?.pass); if (!ok || !ROLES[u.role]?.dashboard) await wrong(db, 'Email বা password মেলেনি।'); await fine(db, who); await enter(db, req, res, u); await note(db, `ঢোকা হলো, ${device(req.headers['user-agent'])}`); return { ok: 1 }; },
    async 'POST logout'({ db, req, res }) { const t = token(req); if (t) await db.sessions.deleteOne({ _id: hash('sid' + t) }); cookie(req, res, '', 0); return { ok: 1 }; },
    // A recovery code works once, and throws everybody out.
    async 'POST recover'({ db, b, req, res, who }) {
      await tries(db, who); const c = str(b.code).toUpperCase().replace(/[^0-9A-Z]/g, ''), k = hash('code' + c.slice(0, 5) + '-' + c.slice(5)), email = str(b.email).trim().toLowerCase(), u = await db.users.findOne({ email, role: 'admin', codes: k }); if (!u) await wrong(db, 'Email বা code মেলেনি।'); const p = await lock(pass(b.password)), r = await db.users.findOneAndUpdate({ _id: u._id, codes: k }, { $pull: { codes: k }, $set: { pass: p, turn: turn() } }, { returnDocument: 'after' }); if (!r) await wrong(db, 'Email বা code মেলেনি।');
      await db.sessions.deleteMany({ user: u._id }); await fine(db, who); await enter(db, req, res, r); await note(db, 'উদ্ধারের code দিয়ে password বদলানো হলো'); return { left: r.codes.length };
    },
    async 'POST password'({ db, b, req, res, who }) { const { u } = await admin(db, req); await tries(db, who); if (!await opens(str(b.old), u.pass)) await wrong(db, 'এখনকার password মেলেনি।'); const p = await lock(pass(b.password)), r = await db.users.findOneAndUpdate({ _id: u._id, turn: u.turn }, { $set: { pass: p, turn: turn() } }, { returnDocument: 'after' }); if (!r) throw out(); await db.sessions.deleteMany({ user: u._id }); await fine(db, who); await enter(db, req, res, r); await note(db, 'Password বদলানো হলো, বাকি সব জায়গা থেকে বেরিয়ে গেছে'); return { ok: 1 }; },
    async 'POST codes'({ db, b, req, who }) { const { u } = await admin(db, req); await tries(db, who); if (!await opens(str(b.old), u.pass)) await wrong(db, 'Password মেলেনি।'); await fine(db, who); const c = codes(); await db.users.updateOne({ _id: u._id }, { $set: { codes: c.kept } }); await note(db, 'উদ্ধারের নতুন ৮টা code নেওয়া হলো'); return { codes: c.plain }; },
    async 'GET sessions'({ db, req }) { const { u, s } = await admin(db, req); return { list: (await db.sessions.find({ user: u._id, turn: u.turn, until: { $gt: new Date() } }).sort({ last: -1 }).limit(50).toArray()).map(d => ({ id: d.pid, on: d.on, at: d.at, last: d.last, here: d._id === s._id })) }; },
    async 'POST drop'({ db, b, req }) { const { u, s } = await admin(db, req), r = await db.sessions.deleteMany({ user: u._id, _id: { $ne: s._id }, ...(b.all ? {} : { pid: word(b.id) || '-' }) }); if (r.deletedCount) await note(db, b.all ? 'বাকি সব জায়গা থেকে বের করা হলো' : 'একটা জায়গা থেকে বের করা হলো'); return { ok: r.deletedCount }; },

    async 'GET cards'({ db, q, req }) {
      await admin(db, req); const state = ['wait', 'on', 'no'].includes(q.get('state')) ? q.get('state') : 'wait', s = text(q.get('q') || '', 40), y = digits(s), many = Math.min(3000, Math.max(60, Math.floor(+q.get('many')) || 0)), f = { state, ...(q.get('school') ? of(which(q.get('school'))) : {}), ...(s && { $or: [{ name: { $regex: safe(s), $options: 'i' } }, { note: { $regex: safe(s), $options: 'i' } }, ...(year(y) ? [{ batch: year(y) }] : [])] }) };
      const [L, found, n] = await Promise.all([db.alumni.find(f).sort(state === 'wait' ? { at: 1, _id: 1 } : { decided: -1, at: -1, _id: 1 }).limit(many).toArray(), db.alumni.countDocuments(f), db.alumni.aggregate([{ $group: { _id: '$state', n: { $sum: 1 } } }]).toArray()]), twin = L.length && state !== 'no' ? await db.alumni.find({ name: { $in: L.map(d => d.name) }, state: { $ne: 'no' } }, { projection: { name: 1, batch: 1, school: 1 } }).toArray() : [], key = d => [d.name, d.batch, d.school || PILOT].join('|'), T = {}; for (const d of twin) T[key(d)] = (T[key(d)] || 0) + 1;
      return { list: L.map(d => ({ ...pub(d), v: seen(d), at: d.at, twice: T[key(d)] > 1 })), found, next: L.length < found && many < 3000 ? 1 : 0, n: { wait: 0, on: 0, no: 0, ...Object.fromEntries(n.map(d => [d._id, d.n])) } };
    },
    // Up to two hundred at once; a card that has changed since it was seen stays where it is.
    async 'POST cards'({ db, b, req }) {
      await admin(db, req); const to = word(b.to, /^(on|no|wait)$/), L = (Array.isArray(b.list) ? b.list : []).slice(0, 200); if (!to || !L.length) throw new Stop(400, 'cards'); const got = new Map((await db.alumni.find({ _id: { $in: L.map(c => word(c?.id)).filter(Boolean) } }).toArray()).map(d => [d._id, d])), done = [], left = []; let name = '';
      for (const c of L) { const d = got.get(c?.id), r = d && typeof c.v === 'string' && same(c.v, seen(d)) && await db.alumni.updateOne(exact(d), { $set: { state: to, decided: new Date() } }); if (r?.matchedCount) { done.push(d._id); name = d.name; } else left.push(word(c?.id)); }
      if (!done.length) throw late(); await note(db, `${done.length === 1 ? `“${name}”` : `${done.length} জনকে`} ${STATE[to]} হলো`); return { done, left };
    },
    async 'POST card'({ db, b, req }) {
      await admin(db, req); const d = await db.alumni.findOne({ _id: word(b.id) }); if (!d) throw new Stop(404, 'কার্ডটা আর নেই।'); if (typeof b.v !== 'string' || !same(b.v, seen(d))) throw late(); const name = text(b.name, 40), batch = year(b.batch), school = which(b.school || d.school); if ((name.match(/\p{L}/gu) || []).length < 2) throw new Stop(400, 'নাম লিখুন।'); if (!batch) throw new Stop(400, 'ব্যাচ চার অঙ্কে লিখুন, যেমন ২০১০।'); const set = { name, batch, school, note: text(b.note, 60), ...(b.nophoto && { photo: '' }) };
      const r = await db.alumni.findOneAndUpdate(exact(d), { $set: set }, { returnDocument: 'after' }); if (!r) throw late(); if (b.nophoto && d.photo) await db.photos.deleteOne({ _id: d.photo }); await note(db, `“${d.name}” বদলানো হলো${name !== d.name ? `, এখন “${name}”` : ''}`); return { card: { ...pub(r), v: seen(r) } };
    },

    async 'GET says'({ db, q, req }) { await admin(db, req); const k = text(q.get('kind') || '', 30), many = Math.min(3000, Math.max(60, Math.floor(+q.get('many')) || 0)), live = { gone: null }, f = { ...live, ...(q.get('new') ? { seen: { $ne: true } } : k && { kind: k }) }, [L, kinds, fresh] = await Promise.all([db.feedback.find(f).sort({ at: -1, _id: -1 }).limit(many + 1).toArray(), db.feedback.distinct('kind', live), db.feedback.countDocuments({ ...live, seen: { $ne: true } })]); return { list: L.slice(0, many).map(d => ({ id: String(d._id), kind: d.kind, text: d.text, at: d.at, seen: !!d.seen })), next: L.length > many && many < 3000 ? 1 : 0, kinds: kinds.filter(Boolean).slice(0, 20), fresh }; },
    async 'POST says'({ db, b, req }) { await admin(db, req); const to = word(b.to, /^(seen|new|gone|back)$/), _id = await say(db, b.id); if (!to) throw new Stop(400, 'says'); const r = await db.feedback.updateOne({ _id }, { seen: { $set: { seen: true } }, new: { $set: { seen: false } }, gone: { $set: { gone: new Date() } }, back: { $unset: { gone: 1 } } }[to]); if (!r.matchedCount) throw new Stop(404, 'মতামতটা আর নেই।'); if (to === 'gone') await note(db, 'একটা মতামত মোছা হলো'); return { ok: 1 }; },

    async 'GET today'({ db, req }) {
      const { u } = await admin(db, req); await backfill(db); const [days, live, wait, fresh, F, full] = await Promise.all([daily(db, 14), now(db), db.alumni.countDocuments({ state: 'wait' }), db.feedback.countDocuments({ gone: null, seen: { $ne: true } }), faults(db), space(db)]), t = days.at(-1);
      return { days: days.map(d => [d._id, d.visitors]), live, today: t.visitors, before: days.at(-2).visitors, games: Object.values(t.games || {}).reduce((a, n) => a + n, 0), ends: t.ends || 0, wait, fresh, faults: F.filter(f => f.open).length, full, room: 512, codes: u.codes.length };
    },
    async 'GET visits'({ db, req }) {
      await admin(db, req); await backfill(db); const from = dayStart(Date.now() - 6 * DAY), [days, seen7, phone, back, opens, all] = await Promise.all([daily(db, 30), db.visitors.countDocuments({ last: { $gte: from } }), db.visitors.countDocuments({ last: { $gte: from }, phone: true }), db.visitors.countDocuments({ last: { $gte: from }, $expr: { $gt: [{ $subtract: ['$last', '$first'] }, 12 * 36e5] } }), db.log.find({ e: 'open', at: { $gte: from } }, { projection: { d: 1 } }).sort({ at: -1 }).limit(3000).toArray(), db.visitors.estimatedDocumentCount()]), T = opens.map(o => parseFloat(o.d)).filter(n => n > 0 && n < 600).sort((a, b) => a - b), add = L => L.reduce((a, d) => a + d.visitors, 0);
      return { days: days.slice(-14).map(d => [d._id, d.visitors]), week: add(days.slice(-7)), past: add(days.slice(-14, -7)), all, phone: seen7 ? Math.round(phone / seen7 * 100) : 0, back: seen7 ? Math.round(back / seen7 * 100) : 0, ready: T.length ? T[T.length >> 1] : 0, games: sum(days, 'games'), reach: sum(days, 'reach'), ends: days.reduce((a, d) => a + (d.ends || 0), 0), schools: sum(days, 'schools') };
    },
    async 'GET faults'({ db, req }) { await admin(db, req); return { list: await faults(db) }; },
    async 'POST fault'({ db, b, req }) { await admin(db, req); const _id = word(b.id, /^[\w-]{32}$/); if (!_id) throw new Stop(404, 'নেই'); if (b.done) await db.faults.updateOne({ _id }, { $set: { done: new Date() } }, { upsert: true }); else await db.faults.deleteOne({ _id }); return { ok: 1 }; },

    async 'GET settings'({ db, req }) { await admin(db, req); held = null; return { site: await site(db) }; },
    async 'POST settings'({ db, b, req }) {
      await admin(db, req); const s = b.site || {}, set = {}, told = []; held = null; const old = await site(db), N = { cards: 'নতুন নাম নেওয়া', rooms: 'বন্ধুর সঙ্গে খেলা', songs: 'গান', say: 'মতামত নেওয়া' };
      for (const k in N) if (typeof s[k] === 'boolean' && s[k] !== old[k]) { set[k] = s[k]; told.push(`${N[k]} ${s[k] ? 'চালু' : 'বন্ধ'} করা হলো`); }
      if (typeof s.note === 'string') set.note = text(s.note, 120); if (typeof s.noteOn === 'boolean') { set.noteOn = s.noteOn; if (s.noteOn && !(set.note ?? old.note)) throw new Stop(400, 'আগে ঘোষণাটা লিখুন।'); told.push(s.noteOn ? `ঘোষণা দেওয়া হলো: “${set.note ?? old.note}”` : 'ঘোষণা নামানো হলো'); }
      if (s.time === '' || TIMES.includes(s.time)) { set.time = s.time; told.push('প্রথমে কোন সময় দেখাবে, বদলানো হলো'); } if (Array.isArray(s.hide)) { set.hide = GAMES.filter(g => s.hide.includes(g)); told.push(set.hide.length ? `লুকানো খেলা এখন ${set.hide.length}টা` : 'সব খেলা দেখা যাবে'); }
      // One game at a time, so that two devices do not undo each other.
      if (GAMES.includes(b.game) && typeof b.gone === 'boolean') { await db.settings.updateOne({ _id: 'site' }, { [b.gone ? '$addToSet' : '$pull']: { hide: b.game } }, { upsert: true }); held = null; const now = await site(db); await note(db, now.hide.length ? `লুকানো খেলা এখন ${now.hide.length}টা` : 'সব খেলা দেখা যাবে'); return { site: now }; }
      if (!Object.keys(set).length) return { site: old }; await db.settings.updateOne({ _id: 'site' }, { $set: set }, { upsert: true }); held = null; if (told.length) await note(db, told.join('; ')); return { site: await site(db) };
    },

    async 'GET storage'({ db, req }) { await admin(db, req); const old = new Date(Date.now() - 30 * DAY), [full, log, past, L] = await Promise.all([space(db), db.log.estimatedDocumentCount(), db.log.countDocuments({ at: { $lt: old } }), db.history.find().sort({ at: -1 }).limit(100).toArray()]); return { full, room: 512, log, past, history: L.map(d => ({ at: d.at, t: d.t + (d.n > 1 ? `, ${d.n} বার` : '') })) }; },
    // Every card with its picture, forty at a time; owner.html puts the parts into one file.
    async 'GET backup'({ db, q, req }) { await admin(db, req); const after = word(q.get('after')), L = await db.alumni.find(after ? { _id: { $gt: after } } : {}).sort({ _id: 1 }).limit(40).toArray(), P = new Map((await db.photos.find({ _id: { $in: L.map(d => d.photo).filter(Boolean) } }).toArray()).map(p => [p._id, p])), b64 = b => b ? Buffer.from(b.buffer).toString('base64') : null; if (!after) await note(db, 'সব নামের backup নামানো হলো'); return { cards: L.map(d => { const p = P.get(d.photo); return { ...d, picture: p ? { type: p.type, data: b64(p.data), small: b64(p.small) } : null }; }), next: L.length === 40 ? L.at(-1)._id : '', ...(!after && { total: await db.alumni.countDocuments() }) }; },
    async 'POST clean'({ db, req }) { await admin(db, req); await backfill(db); const r = await db.log.deleteMany({ at: { $lt: new Date(Date.now() - 30 * DAY) } }); await note(db, `৩০ দিনের পুরোনো log মোছা হলো, ${r.deletedCount}টা`); return { gone: r.deletedCount }; },
    admin,
  };
}
