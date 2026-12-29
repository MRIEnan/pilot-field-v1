// Everything on the screen that is not the 3D picture: five tabs, full pages, sheets and the few buttons over the running scene.
// A screen is { tab, full, html(), on } ; pressing [data-to] goes to a screen, [data-do] calls an action of the app.
import { pub } from '../pub.js';
import { MOODS } from '../world.js';
export const BN = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ICON = { story: 'M5 4h9a4 4 0 0 1 4 4v12H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10', walk: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', games: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8l4 3-1.5 4.5h-5L8 11zM12 3v5M20.5 10 16 11M17.5 19l-3-3.5M6.5 19l3-3.5M3.5 10 8 11', board: 'M3 5h18v11H3zM7 16v4M17 16v4M8 9h.01M12 9h.01M16 9h.01M7 12.5h2M11 12.5h2M15 12.5h2', more: 'M4 7h16M4 12h16M4 17h16' };
const TABS = [['story', 'গল্প', 'scenes'], ['walk', 'ঘুরুন', 'walk'], ['games', 'খেলা', 'games'], ['board', 'পাইলটিয়ান', 'alumni'], ['more', 'আরও', 'more']];
export const btn = (text, to, cls = '', more = '') => `<button type="button" ${to ? `data-to="${to}"` : ''} class="${cls}" ${more}>${text}</button>`, act = (text, name, cls = '', more = '') => btn(text, '', cls, `data-do="${name}" ${more}`);
export const flip = (text, name, on) => act(text, name, '', `aria-pressed="${!!on}"`);
export const pic = n => `background-image:url(${pub(`ui/${n}.webp`)})`;
// Sound and song as two pictures; the words come on hover, and crossed out in red means off.
const TOOL = { mute: ['শব্দ', '<path d="M3 9v6h4l5 4.5v-15L7 9z" fill="currentColor"/>', '<path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>'], songs: ['গান', '<path d="M9 17.5V5l10-2v12.5"/><ellipse cx="6.4" cy="17.6" rx="2.9" ry="2.3" fill="currentColor"/><ellipse cx="16.4" cy="15.6" rx="2.9" ry="2.3" fill="currentColor"/>', ''] };
const tool = (k, on) => { const [n, a, w] = TOOL[k]; return act(`<svg viewBox="0 0 24 24" aria-hidden="true">${a}${on ? w : '<path class="cut" d="M3 3l18 18"/><path d="M3 3l18 18"/>'}</svg><span class="tip">${n} ${on ? 'চালু আছে' : 'বন্ধ আছে'}<small>চাপলে ${on ? 'বন্ধ' : 'চালু'} হবে</small></span>`, k, `tool ${on ? '' : 'off'}`, `aria-label="${n} ${on ? 'বন্ধ' : 'চালু'} করুন"`); };
export const tools = app => tool('mute', !app.muted) + tool('songs', app.songs);
// The hour of the day, right of the song. The story keeps its own.
const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.8M12 18.7v2.8M2.5 12h2.8M18.7 12h2.8M5.3 5.3l2 2M16.7 16.7l2 2M5.3 18.7l2-2M16.7 7.3l2-2"/></svg>';
const hour = (app, on, told) => act(`${SUN}<span class="tip">${told ? 'গল্পের সময় বদলায় না' : `সময়: ${app.time ? MOODS[app.time].name : 'যেমন ছিল'}`}</span>`, 'hour', `tool ${on ? 'on' : ''} ${told ? 'fixed' : ''}`, `aria-label="দিনের সময়" ${told ? 'aria-disabled="true"' : `aria-expanded="${on}"`}`) + (on ? `<div class="hours" role="group" aria-label="দিনের সময়">${[...Object.entries(MOODS).map(([k, m]) => [k, m.name]), ['', 'যেমন ছিল']].map(([k, n]) => act(n, 'time', '', `data-k="${k}" aria-pressed="${(app.time ?? '') === k}"`)).join('')}</div>` : '');
const FILL = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'}"/></svg><span class="tip">${on ? 'ছোট করুন' : 'পুরো screen'}<small>keyboard-এ F</small></span>`;
export const row = (title, sub, n, to, more = '') => `<button type="button" class="game" data-to="${to}" ${more}><i style="${pic(n)}"></i><span><b>${title}</b><span>${sub}</span></span></button>`;

export function buildUi(app) {
  const $ = s => document.querySelector(s), nav = $('#nav'), ui = $('#ui'), screens = {}, actions = {}; ui.tabIndex = -1; let id = '', from = null, stack = [], skip = 0, drawn = '', hours = false;
  nav.innerHTML = `<b class="name">${'পাইলট মাঠ'}</b>` + TABS.map(([k, t, to]) => `<button type="button" data-to="${to}" data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg><span>${t}</span></button>`).join('') + '<span class="live"></span>';
  // Full screen, sound, song and the hour stand in the top right corner; a phone shows what there is room for, and the hour everywhere.
  const corner = s => { const w = app.wide, few = !w && ['play', 'room'].includes(id), some = !w && !['home', 'story', 'end', 'pause', 'result', 'more'].includes(id); return `<div class="corner">${app.canFill && !some ? act(FILL(app.filled), 'fill', 'tool', `aria-label="${app.filled ? 'ছোট করুন' : 'পুরো screen-এ দেখুন'}"`) : ''}${few ? '' : some ? tool('songs', app.songs) : tools(app)}${hour(app, hours, id === 'story')}${!w ? '' : id === 'home' ? btn('আরও', 'more') : s.tab || s.home ? btn('শুরুর পাতা', 'home') : ''}</div>`; };
  const self = {
    screens, actions, get id() { return id; },
    // Draw the present screen again, keeping the scroll and the focus.
    draw() { const s = screens[id], f = document.activeElement, key = drawn === id && ui.contains(f) ? [...ui.querySelectorAll('button,input,select,textarea,a')].indexOf(f) : -1, y = ui.firstElementChild?.scrollTop; ui.innerHTML = (s.html?.() || '') + corner(s); if (!app.wide) { const c = ui.querySelector(':scope > .corner'), p = ui.querySelector(':scope > .page'), t = ['play', 'room'].includes(id) && ui.querySelector(':scope > .top'); if (p) p.prepend(c); else if (t) id === 'play' ? t.lastElementChild.before(c) : t.append(c); } if (y) ui.firstElementChild.scrollTop = y; if (key >= 0) ui.querySelectorAll('button,input,select,textarea,a')[key]?.focus({ preventScroll: true }); if (drawn !== id) { drawn = id; ui.focus({ preventScroll: true }); } s.drawn?.(ui); },
    show(to, { keep = true, data } = {}) {
      const s = screens[to]; if (!s) return; if (id && keep && to !== id && !screens[id].passing) { stack.push(id); if (stack.length > 20) stack.shift(); } while (stack.at(-1) === to) stack.pop(); if (to === 'home') stack = [];
      const was = id; id = to; if (to !== was) hours = false; document.body.dataset.screen = to; document.body.classList.toggle('bare', !s.tab && to !== 'home'); document.body.classList.toggle('full', !!s.full); document.body.classList.toggle('sheeted', !!s.sheet);
      for (const b of nav.querySelectorAll('[data-tab]')) b.dataset.tab === s.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
      s.on?.(data, was); if (id !== to) return; self.draw(); if (to !== was) { ui.firstElementChild?.scrollTo?.(0, 0); ui.classList.remove('in'); void ui.offsetWidth; ui.classList.add('in'); }
      if (from !== 'pop') { if (to === 'home') { if (history.state?.deep) { skip = 1; history.back(); } } else history.state?.deep ? history.replaceState({ deep: 1 }, '') : history.pushState({ deep: 1 }, ''); }
    },
    back() { const old = id, to = stack.pop() || 'home'; self.show(to, { keep: false }); (ui.querySelector(`[data-to="${old}"]`) || ui).focus({ preventScroll: true }); },
    toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(t.off); t.off = setTimeout(() => t.classList.remove('on'), 2600); },
    live(now, all) { nav.querySelector('.live').textContent = now ? `এখন ${BN(now)} জন` : ''; self.count = now ? `এখন ${BN(now)} জন, মোট ${BN(all.toLocaleString('en-IN'))}` : ''; if (id === 'home') self.draw(); },
  };
  actions.fill = () => app.fill();
  actions.hour = () => { if (id === 'story') return self.toast('গল্প নিজের সময়ে চলে, এখানে সময় বদলানো যায় না।'); hours = !hours; self.draw(); };
  actions.time = d => { app.setPick(d.k || null); hours = false; self.draw(); ui.querySelector('[data-do=hour]')?.focus({ preventScroll: true }); };
  addEventListener('pointerdown', e => { if (hours && !e.target.closest?.('.hours, [data-do=hour]')) { hours = false; self.draw(); } }, true);
  addEventListener('keydown', e => { if (hours && e.key === 'Escape') { e.stopImmediatePropagation(); hours = false; self.draw(); ui.querySelector('[data-do=hour]')?.focus({ preventScroll: true }); } }, true);
  const press = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (e.detail) b.blur(); app.wake(); if (b.dataset.do) (actions[b.dataset.do] || id === 'play' && actions.hit)?.(b.dataset, b); else if (b.dataset.to === 'back') self.back(); else if (b.dataset.to) self.show(b.dataset.to, { data: b.dataset }); };
  nav.addEventListener('click', press); ui.addEventListener('click', press);
  // The phone's own back button goes one screen back, and leaves the site only from the start page.
  addEventListener('popstate', () => { if (skip) { skip = 0; if (id !== 'home') history.pushState({ deep: 1 }, ''); return; } if (id === 'home') return; from = 'pop'; self.back(); from = null; if (id !== 'home') history.pushState({ deep: 1 }, ''); });
  return self;
}
