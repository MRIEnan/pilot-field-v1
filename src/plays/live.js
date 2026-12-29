// A room shared with friends: a four digit number, two to four seats, and the list of flicks. Each phone plays the same list, so only the flick travels.
import { call, net } from '../net.js';
export const invite = { code: '', game: '' };
const read = () => { const m = /^#(pen|ball)=(\d{4})$/.exec(location.hash); if (m) { invite.code = m[2]; invite.game = m[1] === 'ball' ? 'field' : 'penfight'; history.replaceState(null, '', location.pathname); } return !!m; };
export const watchLink = open => { if (read()) open(invite.game); addEventListener('hashchange', () => read() && open(invite.game)); };
export const link = (code, k = 'pen') => `${location.origin}${location.pathname}#${k}=${code}`;
export const saved = () => { try { const s = JSON.parse(net.keep('penroom') || 'null'); return s && Date.now() - s.t < 72e5 ? s : null; } catch { return null; } };
export class Room {
  // news(room): something changed. It is asked for often while others play and seldom while one thinks oneself.
  constructor(news, store = 'penroom') { this.store = store; this.news = news; this.events = []; this.state = null; this.bad = 0; this.off = false; this.idle = false; this.got = 0; }
  take(r) { if (r.code) { this.code = r.code; this.key = r.key; this.i = r.i; this.store && net.keep(this.store, JSON.stringify({ code: r.code, key: r.key, t: Date.now() })); } if (r.state) { for (const e of r.events) if (e.k === this.events.length) this.events.push(e); this.state = { ...r, events: 0 }; this.got = performance.now(); } this.bad = 0; this.news(this); return this; }
  async open(body) { this.take(await call('room', body, 9000)); this.loop(); return this; }
  // How long the present turn has lasted, in seconds.
  age() { return this.state ? this.state.age + (performance.now() - this.got) / 1000 : 0; }
  loop() { clearTimeout(this.timer); if (this.off) return; this.timer = setTimeout(async () => { try { const r = await call('beat', { code: this.code, key: this.key, from: this.events.length }, 8000); if (!this.off) this.take(r); } catch (e) { if (this.off) return; this.bad++; if (e.code === 404) { this.gone = true; this.off = true; this.store && net.keep(this.store, ''); } this.news(this); } this.loop(); }, this.idle ? 5000 : this.bad ? 3000 : document.hidden ? 9000 : 1300); }
  soon() { this.idle = false; this.loop(); }
  async flick(f) { for (let i = 0; i < 6 && !this.off; i++) { try { const r = await call('flick', { code: this.code, key: this.key, ...f }, 8000); this.take(r); return true; } catch (e) { if (e.code === 409) { this.soon(); return false; } await new Promise(r => setTimeout(r, 1200)); } } return false; }
  async fill() { this.take(await call('fill', { code: this.code, key: this.key })); }
  leave() { if (this.off) return; this.off = true; clearTimeout(this.timer); this.store && net.keep(this.store, ''); call('quit', { code: this.code, key: this.key }).catch(() => {}); }
  // Closed without saying goodbye, so that the same phone may come back.
  drop() { this.off = true; clearTimeout(this.timer); }
}
