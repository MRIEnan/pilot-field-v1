// The games' own screens: the list by role, how to play, the running game, the pause and the result. A game is
// { id, name, role, pic, line, how: [3 lines], start(), frame(dt), stop(), html(), actions, over() } ; app.game is the running one.
import { BN, btn, row, act } from './ui.js';
export function addGames(ui, app, games) {
  const { screens: X, actions: A } = ui, by = Object.fromEntries(games.map(g => [g.id, g])), roles = [...new Set(games.map(g => g.role))]; let role = roles[0], g = games[0], outcome = null;
  X.games = { tab: 'games', full: 1, on: () => app.home(), html: () => `<main class="page"><h2>${roles.length > 1 ? 'কী হয়ে খেলবেন?' : 'খেলা'}</h2>${roles.length > 1 ? `<div class="two">${roles.map(r => act(r, 'role', '', `data-r="${r}" aria-pressed="${r === role}"`)).join('')}</div>` : ''}<div class="list">${games.filter(q => q.role === role).map(q => row(q.name, q.line, q.pic, 'intro', `data-game="${q.id}"`)).join('')}</div></main>` };
  X.intro = { sheet: 1, passing: 1, on(d) { if (d?.game) g = by[d.game]; if (d?.opt) g.choose?.(d.opt); app.scenery(g); }, html: () => `<div class="top">${btn('ফিরে যান', 'back')}</div><main class="sheet"><h2>${g.name}</h2>${roles.length > 1 ? `<p>আপনার ভূমিকা: ${g.role}</p>` : ''}${g.opts ? `<div class="two">${g.opts.map(([k, t]) => act(t, 'opt', '', `data-k="${k}" aria-pressed="${g.opt === k}"`)).join('')}</div>` : ''}<ol>${g.how.map(t => `<li>${t}</li>`).join('')}</ol>${btn('শুরু', 'play', 'go')}</main>` };
  X.play = { passing: 1, on(d, was) { if (was === 'pause' && !d?.fresh) app.hold(false); else app.play(g); }, html: () => `<div class="top"><div class="stat">${g.html?.top?.() ?? ''}</div>${btn('থামান', 'pause')}</div>${g.html?.body?.() ?? ''}` };
  X.pause = { passing: 1, on: () => app.hold(true), html: () => `<main class="plate card centre"><h2>থামানো আছে</h2>${btn('চালিয়ে যান', 'play', 'go')}${act('আবার শুরু', 'again')}${btn('খেলার তালিকা', 'games')}</main>` };
  X.result = { passing: 1, on() { app.hold(true); }, html: () => `<p class="big">${outcome?.title ?? 'শেষ'}</p><main class="plate card"><p>${outcome?.text ?? ''}</p>${act('আবার খেলুন', 'again', 'go')}<div class="row">${btn('অন্য খেলা', 'games')}${btn('শুরুর পাতা', 'home')}</div></main>` };
  Object.assign(A, { opt(d) { g.choose(d.k); app.scenery(g); ui.draw(); }, role(d) { role = d.r; ui.draw(); }, again() { app.stop(); ui.show('play', { keep: false, data: { fresh: 1 } }); }, hit(d, b) { g.hit?.(d, b); } });
  return { finish(o) { outcome = o; ui.show('result'); }, get list() { return games; }, by, BN };
}
