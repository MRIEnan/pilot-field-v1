// Talking to the back end: who is here, what happened, and the forms. Everything still works when it is not there.
const base = import.meta.env.BASE_URL + 'api/', keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
let id = keep('visitor'); if (!/^[\w-]{16,40}$/.test(id || '')) { id = [...crypto.getRandomValues(new Uint8Array(18))].map(b => (b % 36).toString(36)).join('') + Date.now().toString(36); keep('visitor', id); }
export class NetError extends Error { constructor(code, text) { super(text); this.code = code; } }
export async function call(path, body, ms = 15000) {
  let r; try { r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) }); } catch { throw new NetError(0, 'Internet নেই। লেখা হারায়নি, একটু পরে আবার চাপুন।'); }
  const j = await r.json().catch(() => null); if (!r.ok || !j) { if (r.status === 503 || !j) net.on = false; if (j ? j.error === 'off' : r.status === 404) document.body.classList.add('noapi'); throw new NetError(j ? r.status : 503, (j?.error !== 'off' && j?.error) || 'এই অংশটা এখনো চালু হয়নি।'); } net.on = true; document.body.classList.remove('noapi'); return j;
}
const queue = []; let errors = 0, phone = false;
export const net = {
  on: null, keep, photo: (id, key) => `${base}photo?id=${id}${key ? '&key=' + key : ''}`,
  // What happened, without anything that says who: screen, game, result, loading time, fault.
  log(e, d = '') { if (net.on === false || queue.length > 60) return; queue.push({ e, d: String(d).slice(0, 200), t: Date.now(), ...(e === 'error' && { s: document.body.dataset.screen }) }); },
  flush(last) { if (!queue.length || net.on === false) return; const b = JSON.stringify({ v: id, phone, e: queue.splice(0, 30) }); if (last && navigator.sendBeacon) navigator.sendBeacon(base + 'log', b); else fetch(base + 'log', { method: 'POST', body: b, keepalive: true }).catch(() => {}); },
  // site: what the owner has set just now (a note, songs, hidden games), told with every count.
  start(show, touch, site) {
    phone = touch; const hit = async () => { if (document.hidden) return; try { const n = await call('hit', { v: id, phone }); show(n.now, n.all); if (n.site) site(n.site); } catch { show(0, 0); } }; hit(); setInterval(() => { if (net.on !== false || Math.random() < .1) hit(); }, 60e3); setInterval(() => net.flush(), 15e3);
    document.addEventListener('visibilitychange', () => { if (document.hidden) net.flush(true); }); addEventListener('pagehide', () => net.flush(true));
    const bad = m => { if (errors++ < 5) net.log('error', m); }; addEventListener('error', e => bad(`${e.message} ${(e.filename || '').split('/').pop()}:${e.lineno}`)); addEventListener('unhandledrejection', e => bad(e.reason?.message || e.reason));
  },
};
