// The screens themselves, apart from the games' own and the alumni board's.
import { BN, act, btn, flip, row } from './ui.js';
import { SPOTS } from '../places.js';
const back = (t = 'ফিরে যান') => btn(t, 'back'), PIC = ['s4', 'gate', 's9', 's11', 's14', 's18', 's25', 's28', 's36'];
const LOOK = '<span class="l0"><kbd>Click</kbd> mouse দিয়ে তাকানো</span><span class="l1"><kbd>Mouse</kbd> তাকান</span> <kbd>V</kbd> চোখ বদল <span class="l1"><kbd>Esc</kbd> cursor</span>';
export function addScreens(ui, app) {
  const { screens: X, actions: A } = ui, mode2 = air => `<div class="two">${btn('হেঁটে', 'walk', air ? '' : 'go')}${btn('উপর থেকে', 'air', air ? 'go' : '')}</div>`;
  // [what it says, a line under it, the screen, its data, where it stands (x, y, z), look]
  const PINS = () => [['গল্প দেখুন', 'নতুন এলে এখান থেকে', 'story', 'data-scene="0"', '-49,6,-23.6', 'one'], ['পেনাল্টি', 'তিনটা শট', 'intro', 'data-game="pen" data-opt="west"', '-27.6,2.7,5', 'low'], ['খেলা', `${BN(app.gameCount)}টা, class আর মাঠের`, 'games', '', '25,8,33', ''], ['স্কুল ঘুরে দেখুন', 'হেঁটে বা ওপর থেকে', 'walk', '', '-5,12,-38', ''], ['পাইলটিয়ান বোর্ড', 'ব্যাচ ধরে নাম ও ছবি', 'alumni', '', '15,3,-11', ''], ['পেনাল্টি', 'তিনটা শট', 'intro', 'data-game="pen" data-opt="east"', '68.2,2.7,-12.2', 'low']];
  const start = btn('গল্প শুরু করুন', 'story', 'go', 'data-scene="0"');
  X.home = { on: () => app.home(), html: () => app.wide
    ? `<main class="plate map"><h1>পাইলট মাঠ</h1><p>ফেনী সরকারি পাইলট উচ্চ বিদ্যালয়ের একটা দিন, সামাদের চোখে।</p>${start}${btn('দৃশ্য বেছে দেখুন', 'scenes', 'link')}${ui.count ? `<p class="now">${ui.count}</p>` : ''}</main>${PINS().map(([t, q, to, d, at, c]) => btn(`${t}<small>${q}</small>`, to, `pin ${c}`, `${d} data-at="${at}"`)).join('')}`
    : `${ui.count ? `<p class="pill count">${ui.count}</p>` : ''}<main class="plate home"><h1>পাইলট মাঠ</h1><div class="row">${start}${btn('খেলুন', 'games')}${btn('পাইলটিয়ান বোর্ড', 'alumni')}</div>${act('Credit দেখুন', 'credit', 'link')}</main>` };
  // The camera flies in over the dighi once, then the start page stands there. The five views can be seen again from above.
  X.opening = { passing: 1, on: () => app.opening(), html: () => `<div class="bottom"><span class="x"></span>${btn('এড়িয়ে যান', 'home')}</div>` };
  X.cinema = { passing: 1, on: () => app.cinema(), html: () => `<div class="top">${btn('বন্ধ করুন', 'air')}</div><div class="bottom mid"><p class="pill where">${app.view?.name ?? ''}</p></div>` };
  X.scenes = { tab: 'story', full: 1, on: () => app.home(), html: () => `<main class="page"><h2>সামাদের গল্প</h2><div>${btn('শুরু থেকে দেখুন', 'story', 'go', 'data-scene="0"')}</div><div class="list">${app.scenes.map((s, i) => row(s.name, `দৃশ্য ${BN(i + 1)}`, PIC[i], 'story', `data-scene="${i}"`)).join('')}</div></main>` };
  X.story = { passing: 1, on: d => app.story(+(d?.scene ?? 0)), html: () => `<div class="top">${btn('বন্ধ করুন', 'scenes')}</div><div class="bottom mid"><p class="pill where">${BN(app.scene + 1)}. ${app.scenes[app.scene].name}</p><div class="row steps">${act('আগের', 'prev')}${act(app.paused ? 'চালান' : 'থামান', 'pause', 'go')}${act('পরের', 'next')}</div></div>` };
  X.end = { passing: 0, on: () => app.gate(), html: () => `<p class="big">আবার দেখা হবে</p><main class="plate card"><p>আপনিও কি পাইলটিয়ান?</p>${X.form ? btn('বোর্ডে নিজের নাম বসান', 'form', 'go') : ''}<div class="row">${btn('আবার দেখুন', 'story', X.form ? '' : 'go', 'data-scene="0"')}${btn('খেলুন', 'games')}${btn('শুরুর পাতা', 'home')}</div></main>` };
  X.room = { passing: 1, home: 1, on: () => app.room(), html: () => `<div class="top">${btn('বেরিয়ে যান', 'walk')}${app.roomReady ? '' : '<span class="pill">Class আসছে…</span>'}</div><div class="bottom"><p class="pill keys"><kbd>W A S D</kbd> হাঁটুন ${LOOK}</p></div>` };
  X.walk = { tab: 'walk', on: () => app.walk(), html: () => `<div class="top">${mode2(0)}</div><div class="bottom"><p class="pill keys"><kbd>W A S D</kbd> হাঁটুন <kbd>Shift</kbd> দৌড়ান ${LOOK}</p><span class="x"></span><div class="side">${flip('নাম', 'names', app.names)}${btn('জায়গা', 'places')}</div></div>` };
  X.air = { tab: 'walk', on: () => app.air(), drawn: ui => ui.append(app.ball.el), html: () => `<div class="top">${mode2(1)}</div><div class="bottom"><span class="x"></span><div class="side">${btn('Cinematic দেখুন', 'cinema')}${flip('নাম', 'names', app.names)}${btn('জায়গা', 'places')}</div></div>` };
  const sheet = (title, body) => `<div class="shade" data-back></div><main class="sheet"><div class="line"><h2>${title}</h2>${back('বন্ধ')}</div>${body}</main>`;
  X.places = { tab: 'walk', sheet: 1, passing: 1, html: () => sheet('কোথায় যাবেন?', SPOTS.map(([n], i) => act(n, 'go', '', `data-i="${i}"`)).join('')) };
  const more = () => `${[['গান', app.songs, 'songs'], ['সব শব্দ', !app.muted, 'mute'], ['হালকা mode, পুরোনো ফোন বা computer-এর জন্য', app.light, 'light']].map(([t, on, k]) => `<div class="line"><span>${t}</span>${flip(on ? 'চালু' : 'বন্ধ', k, on)}</div>`).join('')}${X.mine && app.wide ? btn('আমার batch card', 'mine') : ''}${X.feedback ? btn('মতামত জানান', 'feedback') : ''}${act('Credit দেখুন', 'credit')}`;
  X.more = { tab: 'more', get full() { return !app.wide; }, get sheet() { return app.wide; }, on: () => app.home(), html: () => app.wide ? sheet('আরও', more()) : `<main class="page narrow"><h2>আরও</h2>${more()}${btn('শুরুর পাতা', 'home')}</main>` };
  // After a press the words stay a moment, for screens without hover.
  const told = k => { ui.draw(); const b = document.querySelector(`.corner [data-do=${k}]`); if (b) { b.classList.add('show'); setTimeout(() => b.classList.remove('show'), 1500); } };
  Object.assign(A, {
    credit: () => document.querySelector('#credit').showModal(), prev: () => app.jump(-1), next: () => app.jump(1),
    pause() { app.pause(); ui.draw(); }, songs() { app.setSongs(!app.songs); told('songs'); }, mute() { app.setMuted(!app.muted); told('mute'); }, names() { app.setNames(!app.names); ui.draw(); }, light() { app.setLight(!app.light); },
    go(d) { if (SPOTS[d.i][0] === 'Class') return ui.show('room'); ui.back(); app.go(SPOTS[d.i]); },
  });
  document.querySelector('#ui').addEventListener('click', e => { if (e.target.hasAttribute('data-back')) ui.back(); });
}
