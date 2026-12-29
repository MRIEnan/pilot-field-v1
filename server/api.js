// The whole back end: visitors, log, alumni cards, feedback and the owner's pages, on one MongoDB database.
// Needs MONGODB_URI, OWNER_PASSWORD and SECRET in the environment; without them every address answers 503 and the page hides these features.
import { MongoClient, Binary } from 'mongodb';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { PILOT, known, school } from '../src/schools.js';

const env = process.env, P = env.DB_PREFIX || '', DAY = 864e5, FIRST = 1950; let ready = null;
const C = async () => (ready ??= (async () => {
  const client = await new MongoClient(env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 4000 }).connect(), db = client.db(env.MONGODB_DB || 'pilot_math'), c = n => db.collection(P + n);
  const o = { client, db, visitors: c('visitors'), live: c('live'), log: c('log'), alumni: c('alumni'), photos: c('photos'), feedback: c('feedback'), rate: c('rate'), rooms: c('rooms') };
  await Promise.all([o.live.createIndex({ at: 1 }, { expireAfterSeconds: 300 }), o.log.createIndex({ at: 1 }, { expireAfterSeconds: 90 * 86400 }), o.rate.createIndex({ until: 1 }, { expireAfterSeconds: 0 }), o.alumni.createIndex({ state: 1, school: 1, batch: 1, at: 1 }), o.alumni.createIndex({ key: 1 }, { unique: true }), o.feedback.createIndex({ at: -1 }), o.rooms.createIndex({ at: 1 }, { expireAfterSeconds: 86400 })]); return o;
})().catch(e => { ready = null; throw e; }));
export const close = async () => { (await ready)?.client.close(); ready = null; };

class Stop extends Error { constructor(code, text) { super(text); this.code = code; } }
const hash = s => createHmac('sha256', env.SECRET).update(String(s)).digest('base64url').slice(0, 32), same = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
// Plain text only: no control or direction characters, single spaces, a set length.
const text = (v, max) => typeof v === 'string' ? [...v.normalize('NFC').replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/(?![\u200c\u200d])[\p{Cf}\u115f\u1160\u2800\u3164\uffa0]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '';
const year = v => { const n = Number(String(v ?? '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d))); return Number.isInteger(n) && n >= FIRST && n <= new Date().getFullYear() + 1 ? n : 0; };
const word = (v, re = /^[\w-]{1,64}$/) => typeof v === 'string' && re.test(v) ? v : '';

async function limit(db, who, what, most, ms) {
  const slot = Math.floor(Date.now() / ms), r = await db.rate.findOneAndUpdate({ _id: `${what}:${slot}:${who}` }, { $inc: { n: 1 }, $setOnInsert: { until: new Date((slot + 2) * ms) } }, { upsert: true, returnDocument: 'after' }); if (r.n > most) throw new Stop(429, 'একটু পরে আবার চেষ্টা করুন।');
}
function photo(v, most = 30000) {
  if (!v) return null; const m = /^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(v); if (!m) throw new Stop(400, 'ছবিটা নেওয়া গেল না।'); const b = Buffer.from(m[2], 'base64');
  const ok = m[1] === 'jpeg' ? b[0] === 255 && b[1] === 216 && b[2] === 255 : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'; if (!ok || b.length > most) throw new Stop(400, 'ছবিটা নেওয়া গেল না।'); return { type: 'image/' + m[1], data: new Binary(b) };
}
const both = b => { const p = photo(b.photo), s = p && photo(b.small, 9000); return p && { ...p, small: s ? s.data : null }; };
// Cards from before there were other schools have none written: they are Pilot's.
const which = v => { const s = v == null || v === '' ? PILOT : v; if (!known(s)) throw new Stop(400, 'স্কুলটা তালিকায় নেই।'); return s; }, of = s => ({ school: s === PILOT ? { $in: [PILOT, null] } : s });
function person(b) { const name = text(b.name, 40), batch = year(b.batch), at = which(b.school); if ((name.match(/\p{L}/gu) || []).length < 2) throw new Stop(400, 'নাম লিখুন।'); if (!batch) throw new Stop(400, `${school(at).year} লিখুন, যেমন ২০১০।`); return { school: at, name, batch, note: text(b.note, 60) }; }
// What the owner saw, so that a card changed in the meantime is not let through unread.
const seen = d => hash(JSON.stringify([d._id, d.name, d.batch, d.note, d.photo, d.school || PILOT]));
const pub = d => ({ id: d._id, school: d.school || PILOT, name: d.name, batch: d.batch, note: d.note, photo: d.photo ? d.photo : '' }), id = n => randomBytes(n).toString('base64url');
const token = () => { const t = String(Date.now() + 7 * DAY); return `${t}.${hash('owner' + t + env.OWNER_PASSWORD)}`; };
function owner(req) { const c = /(?:^|;\s*)owner=([^;]+)/.exec(req.headers.cookie || '')?.[1] || '', [t, s] = c.split('.'); if (!t || !s || +t < Date.now() || !same(s, hash('owner' + t + env.OWNER_PASSWORD))) throw new Stop(401, 'আগে ঢুকুন।'); }
// Several visitors behind one address (a school, a phone company) are common, so the limits are wide for reading.
const now = db => db.live.countDocuments({ at: { $gt: new Date(Date.now() - 100e3) } });

// The pen fight with friends. A room holds its seats and the flicks so far; a seat silent for half a minute may be played by the others.
const AWAY = 30e3, TURN = 34e3, seat = b => ({ name: text(b.name, 16) || 'বন্ধু', pen: Math.min(3, Math.max(0, Math.floor(+b.pen) || 0)), key: id(12), at: Date.now(), bot: false });
const gone = s => s.bot || Date.now() - s.at > AWAY;
const show = (r, i, from = 0) => ({ state: r.state, n: r.n, seed: r.seed, turn: r.turn, by: i, age: (Date.now() - r.turnAt) / 1000, open: !!r.open, ...(r.game && { game: r.game, place: r.place, sdp: r.seats[1 - i]?.sdp ?? null }), seats: r.seats.map(s => ({ name: s.name, pen: s.pen, away: gone(s), bot: s.bot })), events: r.events.slice(from) });
async function sat(db, b) { const code = word(b.code, /^\d{4}$/), key = word(b.key), r = code && key && await db.rooms.findOne({ _id: code }), i = r ? r.seats.findIndex(s => s.key === key) : -1; if (i < 0) throw new Stop(404, 'ঘরটা আর নেই।'); return [r, i]; }
const num = (v, a, b) => { v = Number(v); if (!Number.isFinite(v)) throw new Stop(400, 'flick'); return Math.min(b, Math.max(a, v)); };
async function sitDown(db, r, b) { const s = seat(b); for (let t = 0; t < 4 && r; t++) { const i = r.seats.length; if (r.state !== 'wait' || i >= r.n) return null; const full = i + 1 === r.n, n = await db.rooms.findOneAndUpdate({ _id: r._id, state: 'wait', seats: { $size: i } }, { $push: { seats: s }, ...(full && { $set: { state: 'play', turnAt: Date.now() } }) }, { returnDocument: 'after' }); if (n) return { code: n._id, key: s.key, i, ...show(n, i) }; r = await db.rooms.findOne({ _id: r._id }); } return null; }

const ROUTES = {
  // kind: new (for n friends), join (by number, or back into one's own seat), find (whoever is waiting just now).
  async 'POST room'({ db, b, who }) {
    await limit(db, who, 'room', 90, 6e5); const game = b.game === 'ball' ? 'ball' : 'pen', code = word(b.code, /^\d{4}$/);
    if (b.kind === 'join') { const r = code && await db.rooms.findOne({ _id: code }); if (!r) throw new Stop(404, 'এই নম্বরের কোনো ঘর নেই।'); if ((r.game || 'pen') !== game) throw new Stop(404, r.game === 'ball' ? 'এটা ফুটবলের ঘর। খেলার তালিকা থেকে ফুটবল খুলুন।' : 'এটা কলম মারামারির ঘর। খেলার তালিকা থেকে সেটা খুলুন।'); const back = word(b.key) ? r.seats.findIndex(s => s.key === b.key) : -1; if (back >= 0) { await db.rooms.updateOne({ _id: code }, { $set: { [`seats.${back}.at`]: Date.now(), [`seats.${back}.bot`]: false } }); r.seats[back].at = Date.now(); r.seats[back].bot = false; return { code, key: b.key, i: back, ...show(r, back) }; } const got = await sitDown(db, r, b); if (!got) throw new Stop(409, r.state === 'over' ? 'এই খেলা শেষ হয়ে গেছে।' : 'ঘরে আর জায়গা নেই।'); return got; }
    if (b.kind === 'find') { const L = await db.rooms.find({ open: true, state: 'wait', game: game === 'ball' ? 'ball' : { $exists: false }, 'seats.0.at': { $gt: Date.now() - 6000 } }).sort({ at: 1 }).limit(5).toArray(); for (const r of L) { const got = await sitDown(db, r, b); if (got) return got; } }
    const s = seat(b), n = game === 'ball' || b.kind === 'find' ? 2 : Math.min(4, Math.max(2, Math.floor(+b.n) || 2)); for (let t = 0; t < 30; t++) { const r = { _id: String(randomInt(1000, 10000)), n, open: b.kind === 'find', state: 'wait', seed: randomInt(1, 2 ** 31), turn: 0, turnAt: Date.now(), seats: [s], events: [], at: new Date(), ...(game === 'ball' && { game, place: ['east', 'old', 'west', 'college'].includes(b.place) ? b.place : 'east' }) }; try { await db.rooms.insertOne(r); } catch (e) { if (e.code === 11000) continue; throw e; } return { code: r._id, key: s.key, i: 0, ...show(r, 0) }; } throw new Stop(503, 'এখন ঘর খালি নেই।');
  },
  async 'POST beat'({ db, b }) { const [r, i] = await sat(db, b); await db.rooms.updateOne({ _id: r._id }, { $set: { [`seats.${i}.at`]: Date.now(), [`seats.${i}.bot`]: false } }); r.seats[i].at = Date.now(); r.seats[i].bot = false; return show(r, i, Math.max(0, Math.floor(+b.from) || 0)); },
  // The football goes straight from phone to phone; here the two only leave the note that lets them find each other.
  async 'POST meet'({ db, b, who }) { await limit(db, who, 'meet', 60, 6e5); const [r, i] = await sat(db, b); if (r.game !== 'ball' || r.state === 'wait' || typeof b.sdp !== 'string' || b.sdp.length > 12000 || !/^v=0/.test(b.sdp)) throw new Stop(400, 'meet'); await db.rooms.updateOne({ _id: r._id }, { $set: { [`seats.${i}.sdp`]: b.sdp, [`seats.${i}.at`]: Date.now(), ...(!i && { 'seats.1.sdp': null }) } }); return { ok: 1 }; },
  // One flick: whose, how, where every pen came to rest, and who is next. Played for another only when that one is away or out of time.
  async 'POST flick'({ db, b }) {
    const [r, i] = await sat(db, b), k = Math.floor(+b.k), late = () => new Stop(409, 'late'); if (r.state !== 'play' || k !== r.events.length || k > 400) throw late(); const s = r.turn, wait = Date.now() - r.turnAt; if (+b.seat !== s || (s !== i && !(gone(r.seats[s]) && wait > 1500) && wait < TURN)) throw late();
    const end = Array.isArray(b.end) && b.end.length === r.n ? b.end.map(p => [num(p?.[0], -2, 2), num(p?.[1], 0, 5), num(p?.[2], -1e4, 1e4), p?.[3] ? 1 : 0]) : null; if (!end) throw new Stop(400, 'flick'); const next = Math.floor(num(b.next, 0, r.n - 1)), e = { k, i: s, s: b.s ? { at: num(b.s.at, -.5, .5), dir: num(b.s.dir, -10, 10), pow: num(b.s.pow, 0, 1) } : null, end, next };
    const n = await db.rooms.findOneAndUpdate({ _id: r._id, state: 'play', events: { $size: k } }, { $push: { events: e }, $set: { turn: next, turnAt: Date.now() + (e.s ? 3500 : 0), [`seats.${i}.at`]: Date.now(), ...(b.over && { state: 'over' }) } }, { returnDocument: 'after' }); if (!n) throw late(); return show(n, i, k);
  },
  // The first one seated may give the empty seats to classmates.
  async 'POST fill'({ db, b }) { const [r, i] = await sat(db, b); if (i || r.game || r.state !== 'wait') throw new Stop(409, 'late'); const names = ['রাফি', 'আশফাক', 'নয়ন'], add = Array.from({ length: r.n - r.seats.length }, (_, j) => ({ ...seat({ name: names[j], pen: j + 1 }), bot: true })), n = await db.rooms.findOneAndUpdate({ _id: r._id, state: 'wait', seats: { $size: r.seats.length } }, { $push: { seats: { $each: add } }, $set: { state: 'play', turnAt: Date.now() } }, { returnDocument: 'after' }); if (!n) throw new Stop(409, 'late'); return show(n, 0); },
  async 'POST quit'({ db, b }) { const [r, i] = await sat(db, b); if (r.state === 'wait' && r.seats.length === 1) await db.rooms.deleteOne({ _id: r._id, seats: { $size: 1 } }); else await db.rooms.updateOne({ _id: r._id }, { $set: { [`seats.${i}.at`]: 0, ...(r.state === 'wait' && { [`seats.${i}.bot`]: true }) } }); return { ok: 1 }; },
  async 'POST hit'({ db, b, who }) {
    const v = word(b.v, /^[\w-]{16,40}$/); if (!v) throw new Stop(400, 'v'); await limit(db, who, 'hit', 600, 6e4); const at = new Date(), k = hash('v' + v);
    await Promise.all([db.live.updateOne({ _id: k }, { $set: { at } }, { upsert: true }), db.visitors.updateOne({ _id: k }, { $set: { last: at }, $setOnInsert: { first: at, phone: !!b.phone } }, { upsert: true })]); return { now: await now(db), all: await db.visitors.estimatedDocumentCount() };
  },
  async 'POST log'({ db, b, who }) {
    await limit(db, who, 'log', 240, 6e4); const v = word(b.v, /^[\w-]{16,40}$/), list = (Array.isArray(b.e) ? b.e : []).slice(0, 30).map(e => ({ at: new Date(Math.min(Date.now(), Math.max(Date.now() - 36e5, +e?.t || Date.now()))), v: v && hash('v' + v), e: word(e?.e), d: text(e?.d, 200) })).filter(e => e.e); if (list.length) await db.log.insertMany(list); return { ok: list.length };
  },
  async 'GET batches'({ db, q }) { return { batches: (await db.alumni.aggregate([{ $match: { state: 'on', ...of(which(q.get('school'))) } }, { $group: { _id: '$batch', n: { $sum: 1 } } }, { $sort: { _id: -1 } }]).toArray()).map(d => [d._id, d.n]) }; },
  // How many cards each school has, for the list of schools.
  async 'GET schools'({ db }) { const n = {}; for (const d of await db.alumni.aggregate([{ $match: { state: 'on' } }, { $group: { _id: '$school', n: { $sum: 1 } } }]).toArray()) n[d._id || PILOT] = (n[d._id || PILOT] || 0) + d.n; return { schools: n }; },
  async 'GET alumni'({ db, q }) { const at = of(which(q.get('school'))), batch = year(q.get('batch')); if (!batch) throw new Stop(400, 'batch'); return { batch, list: (await db.alumni.find({ state: 'on', ...at, batch }).sort({ at: 1 }).limit(2000).toArray()).map(pub) }; },
  // The little pictures of a batch, sixty at a time, so that a full board needs a few requests and not five hundred.
  async 'GET faces'({ db, q, res }) { const at = of(which(q.get('school'))), batch = year(q.get('batch')), from = Math.max(0, Math.min(5000, Math.floor(+q.get('from')) || 0)), L = await db.alumni.find({ state: 'on', ...at, batch, photo: { $ne: '' } }, { projection: { photo: 1 } }).sort({ at: 1 }).skip(from).limit(60).toArray(), pics = new Map((await db.photos.find({ _id: { $in: L.map(d => d.photo) } }, { projection: { small: 1 } }).toArray()).map(p => [p._id, p.small])); res.setHeader('cache-control', 'public, max-age=120'); return { faces: L.filter(d => pics.get(d.photo)).map(d => [d._id, Buffer.from(pics.get(d.photo).buffer).toString('base64')]), next: L.length === 60 ? from + 60 : 0 }; },
  async 'GET photo'({ db, q, req, res }) { const p = await db.photos.findOne({ _id: word(q.get('id')) }); if (!p) throw new Stop(404, 'নেই'); const d = await db.alumni.findOne({ photo: p._id }); if (d?.state !== 'on' && !(q.get('key') && d && same(q.get('key'), d.key))) owner(req); res.setHeader('content-type', p.type); res.setHeader('cache-control', d?.state === 'on' ? 'public, max-age=86400' : 'private, no-store'); res.setHeader('x-content-type-options', 'nosniff'); res.end(p.data.buffer); },
  async 'POST alumni'({ db, b, who }) {
    if (b.site) return { ok: 1 }; const p = person(b), pic = both(b); await limit(db, who, 'join', 12, 36e5); const d = { _id: id(9), ...p, key: id(24), state: 'wait', at: new Date(), photo: '' }; if (pic) { d.photo = id(12); await db.photos.insertOne({ _id: d.photo, ...pic }); } await db.alumni.insertOne(d); return { id: d._id, key: d.key };
  },
  async 'GET mine'({ db, q }) { const d = await mine(db, q.get('key')); return { ...pub(d), state: d.state }; },
  // A changed card waits for the owner again.
  async 'POST mine'({ db, b, who }) {
    const d = await mine(db, b.key); await limit(db, who, 'mine', 30, 36e5); if (b.remove) { await db.alumni.deleteOne({ _id: d._id }); if (d.photo) await db.photos.deleteOne({ _id: d.photo }); return { gone: 1 }; }
    const p = person(b); let pic = d.photo; if (b.photo || b.nophoto) { const f = both(b); pic = f ? id(12) : ''; if (f) await db.photos.insertOne({ _id: pic, ...f }); if (d.photo) await db.photos.deleteOne({ _id: d.photo }); } await db.alumni.updateOne({ _id: d._id }, { $set: { ...p, photo: pic, state: 'wait' } }); return { ok: 1 };
  },
  async 'POST feedback'({ db, b, who }) { if (b.site) return { ok: 1 }; const t = text(b.text, 500); if (t.length < 2) throw new Stop(400, 'দুই লাইনে কিছু লিখুন।'); await limit(db, who, 'say', 10, 36e5); await db.feedback.insertOne({ kind: text(b.kind, 30), text: t, at: new Date(), seen: false }); return { ok: 1 }; },
  async 'POST login'({ db, b, who, res, req }) { await limit(db, who, 'login', 8, 9e5); if (typeof b.password !== 'string' || !same(b.password, env.OWNER_PASSWORD)) throw new Stop(403, 'Password মেলেনি।'); const s = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''; res.setHeader('set-cookie', `owner=${token()}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=604800${s}`); return { ok: 1 }; },
  async 'POST logout'({ res }) { res.setHeader('set-cookie', 'owner=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0'); return { ok: 1 }; },
  async 'GET queue'({ db, req }) { owner(req); return { list: (await db.alumni.find({ state: 'wait' }).sort({ at: 1 }).limit(200).toArray()).map(d => ({ ...pub(d), v: seen(d) })), wait: await db.alumni.countDocuments({ state: 'wait' }) }; },
  async 'POST decide'({ db, b, req }) { owner(req); const d = await db.alumni.findOne({ _id: word(b.id) }); if (!d) throw new Stop(404, 'কার্ডটা আর নেই।'); const late = () => new Stop(409, 'কার্ডটা এর মধ্যে বদলেছে, আবার দেখে নিন।'); if (typeof b.v !== 'string' || !same(b.v, seen(d))) throw late(); const r = await db.alumni.updateOne({ _id: d._id, name: d.name, batch: d.batch, note: d.note, photo: d.photo, ...of(d.school || PILOT) }, { $set: { state: b.ok ? 'on' : 'no', decided: new Date() } }); if (!r.matchedCount) throw late(); return { ok: 1 }; },
  async 'GET numbers'({ db, req }) {
    owner(req); const day = new Date(); day.setHours(0, 0, 0, 0); const [live, all, phone, today, on, wait, plays, errors, scenes, log, said] = await Promise.all([now(db), db.visitors.countDocuments(), db.visitors.countDocuments({ phone: true }), db.visitors.countDocuments({ last: { $gte: day } }), db.alumni.countDocuments({ state: 'on' }), db.alumni.countDocuments({ state: 'wait' }), db.log.aggregate([{ $match: { e: 'game' } }, { $group: { _id: '$d', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 12 }]).toArray(), db.log.countDocuments({ e: 'error', at: { $gte: day } }), db.log.countDocuments({ e: 'story-end' }), db.log.find({}, { projection: { _id: 0, at: 1, e: 1, d: 1 } }).sort({ at: -1 }).limit(60).toArray(), db.feedback.find().sort({ at: -1 }).limit(60).toArray()]);
    const size = await db.db.stats().then(s => (s.dataSize || 0) + (s.indexSize || 0), () => 0);
    return { full: Math.round(size / 1048576 * 10) / 10, room: 512, live, all, phone, today, on, wait, errors, ends: scenes, plays: plays.map(d => [d._id, d.n]), log, said: said.map(d => ({ kind: d.kind, text: d.text, at: d.at })) };
  },
};
async function mine(db, key) { const d = word(key) && await db.alumni.findOne({ key }); if (!d) throw new Stop(404, 'এই link-এর কার্ড পাওয়া গেল না।'); return d; }

async function body(req) {
  if (req.body !== undefined) return typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.body || '{}'); let n = 0; const parts = []; for await (const c of req) { n += c.length; if (n > 120000) throw new Stop(413, 'ছবিটা বেশি বড়।'); parts.push(c); } try { const b = JSON.parse(Buffer.concat(parts).toString() || '{}'); return b && typeof b === 'object' ? b : {}; } catch { throw new Stop(400, 'লেখাটা পড়া গেল না।'); }
}
export async function handle(req, res) {
  const url = new URL(req.url, 'http://x'), name = `${req.method} ${url.pathname.replace(/^\/api\/?/, '')}`, send = (code, o) => { res.statusCode = code; res.setHeader('content-type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); }; res.setHeader('cache-control', 'no-store');
  try {
    if (!env.MONGODB_URI || !env.OWNER_PASSWORD || !env.SECRET) throw new Stop(503, 'off'); const go = Object.hasOwn(ROUTES, name) && ROUTES[name]; if (!go) throw new Stop(404, 'নেই');
    // Only this site's own pages may write.
    if (req.method === 'POST') { const o = req.headers.origin; if (o && (URL.canParse(o) ? new URL(o).host : '') !== (req.headers['x-forwarded-host'] || req.headers.host)) throw new Stop(403, 'origin'); }
    const b = req.method === 'POST' ? await body(req) : {}, ip = String(req.headers['x-real-ip'] || req.socket?.remoteAddress || ''), who = hash('ip' + new Date().toDateString() + ip), out = await go({ db: await C(), b, q: url.searchParams, req, res, who }); if (out) send(200, out);
  } catch (e) { if (!(e instanceof Stop)) console.error('api', name, e.message); if (!res.headersSent) send(e instanceof Stop ? e.code : 503, { error: e instanceof Stop ? e.message : 'এখন সংযোগ নেই, একটু পরে চেষ্টা করুন।' }); }
}
