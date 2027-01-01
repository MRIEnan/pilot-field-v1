import '@fontsource/tiro-bangla';
import '@fontsource-variable/anek-bangla';
import './style.css';
import * as THREE from 'three';
import { buildCycle, buildRings, ride, swim } from './ride.js';
import { tread, enter, back, roof, dim, inv, furnish, theLong } from './inside.js';
import { buildNana } from './nana.js';
import { buildGames } from './games.js';
import { buildLife, askLife } from './life.js';
import { buildTrain } from './train.js';
import { buildTown } from './town.js'; import { buildCampuses } from './campus.js'; import { CAMPUSES } from './campuses.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadWorld, MOODS, U } from './world.js'; import { VIEWS, between } from './cinema.js';
import { Crowd, loadCast, stand, stride, blend, mover } from './people.js';
import { buildStory, SAMAD } from './story.js';
import { buildBall } from './ball.js';
import { gaze } from './gaze.js';
import { buildTape } from './tape.js';
import { Penalty, penaltyCam, pointerToGoal } from './penalty.js';
import { GOAL, GOALS, goalPt, useGoal } from './pitch.js';
import { Sound } from './sound.js';
import { LABELS, TOWN } from './places.js';
import { buildUi, BN } from './ui/ui.js';
import { addScreens } from './ui/screens.js';
import { addGames } from './ui/games.js';
import { addAlumni } from './ui/alumni.js';
import { net } from './net.js';
import { buildPlays } from './plays/host.js';
import { watchLink } from './plays/live.js';
import { pitchAt, markPitches } from './pitches.js';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), film = Q.has('film'), touch = matchMedia('(pointer: coarse)').matches, light = (() => { try { return localStorage.light === 'on'; } catch { return false; } })(), low = !film && (light || Q.has('low') || touch || (navigator.deviceMemory || 8) < 4);
const body = document.body, canvas = $('#scene');
body.classList.toggle('touch', touch); body.classList.toggle('film', film);
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', reversedDepthBuffer: !Q.has('norev'), preserveDrawingBuffer: film }); }
catch { window.__main = 1; window.__sorry('এই browser-এ 3D চলছে না। Chrome, Edge বা Safari-র নতুন version দিয়ে খুলুন।', true); throw new Error('no WebGL'); }
renderer.debug.checkShaderErrors = import.meta.env.DEV; renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .12, 7000), look = new THREE.Vector3(), controls = new OrbitControls(camera, canvas); Object.assign(controls, { enabled: false, enableDamping: true, minDistance: 8, maxDistance: 320, maxPolarAngle: 1.5 });
let ratio = Math.min(devicePixelRatio, low ? 1.4 : 1.6); if (film) ratio = +(Q.get('ratio') || 1);
let blunt = 0; // the picture is made coarser just before the next drawing, as it empties the canvas
function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let world, story, crowd, people, games, life, nana, train, town, campus;
window.__main = 1; const sorry = () => window.__sorry();
{ let seen = -1, still = 0, k0 = 0; const MB = 1e6, all = low ? 5.9 : 7.9, look = setInterval(() => {
    const done = performance.getEntriesByType('resource').reduce((s, e) => s + (e.encodedBodySize || 0), 0) / MB, n = Math.min(all, done + k0 * 2.2); { const bar = $('#wait b'); if (bar) bar.style.width = Math.min(100, n / all * 100) + '%'; } if (n === seen) { if (++still === 50) window.__slow(); if (still > 200) { stop(); fail(new Error('stalled')); } } else still = 0; seen = n; }, 500), stop = () => clearInterval(look); let fail; const stalled = new Promise((_, no) => { fail = no; });
  const street = askLife(); street.catch(() => {}); const fonts = Promise.race([Promise.allSettled([document.fonts.load('40px "Tiro Bangla"', 'ফেনী'), document.fonts.load('16px "Anek Bangla Variable"', 'মাঠ')]), new Promise(r => setTimeout(r, 12000))]);
  try {
    [world, people] = await Promise.race([stalled, Promise.all([loadWorld(renderer, scene, low, k => { k0 = k < 1 ? k : 0; }), loadCast(low), fonts])]);
    crowd = new Crowd(people, scene, 256, camera); town = buildTown(world, scene); campus = buildCampuses(world, scene); story = buildStory(world, crowd, scene); games = buildGames(crowd, world, scene, story.go); nana = buildNana(world, crowd, scene); life = await Promise.race([stalled, buildLife(world, crowd, scene, low, street)]); life.train = train = buildTrain(world, crowd, scene, low);
  } catch (e) { sorry(); throw e; } finally { stop(); } }

// ---- sound: starts with the first press, as browsers require
let sound, built = false, muted = false; const spoken = Object.fromEntries(Object.entries(import.meta.glob('/voice/lines/*.mp3', { eager: true, query: '?url', import: 'default' })).map(([k, u]) => [+k.match(/(\d+)\.mp3/)[1], u])), begun = new Set();
function wake() { if (film) return; if (!sound) { sound = new Sound(new AudioContext({ sampleRate: 44100 })); sound.out.gain.value = muted ? 0 : 1; sound.build(['ting', 'kick', 'net', 'whistle', 'chalk', 'birds', 'street', 'tune', 'cheer', 'post', 'bells', 'fan', 'crickets', 'ping', 'steps', 'runs', 'ride', 'horn', 'rails']).then(() => { built = true; if (bedNow) sound.bed(bedNow); }); } if (!paused) sound.ctx.resume(); }
// Voices come scene by scene, one scene ahead; the close-up people when someone first goes in.
const asked = new Set(), voices = c => { if (sound) for (const s of [story.scenes[c], story.scenes[c + 1]]) for (const shot of s?.shots || []) for (const [, id] of shot.say || []) if (!asked.has(id) && spoken[id]) { asked.add(id); sound.load({ [id]: fetch(spoken[id]).then(r => r.arrayBuffer()).catch(() => { asked.delete(id); return new ArrayBuffer(0); }) }); } };
let finer = null; const closer = () => finer ??= people.fine().then(b => crowd.refine(b)).catch(() => { finer = null; });
let bedNow = null; const cues = [];
const bed = b => { if (film) { if (bedNow !== b) { bedNow = b; cues.push([clock, 'bed', b]); } } else if (bedNow !== b) { bedNow = b; if (built) sound.bed(b); } }, play = (n, g = 1) => { if (film) cues.push([clock, n, g]); else sound?.play(n, g); };
// Songs, each only where it belongs: the anthem at the assembly, "bikel" over the last two scenes, "school" while looking round. at = seconds into the file.
const SONGS = import.meta.glob('/songs/*.mp3', { eager: true, query: '?url', import: 'default' }), LEVEL = { anthem: .34, bikel: .2, school: .15, told: .24 }, decks = {}; let songsOn = true, songNow = null, siteNow = { note: '', hide: [], songs: true, cards: true, rooms: true, say: true, time: '' }, chose = false, timed = false; const sing = () => songsOn && siteNow.songs; try { songsOn = localStorage.songs !== 'off'; } catch {}
const deck = n => Object.assign(new Audio(SONGS[`/songs/${n}.mp3`]), { loop: n === 'school', preload: 'auto' });
function music(name, at = 0, g = LEVEL[name], seek = false) {
  if (!SONGS[`/songs/${name}.mp3`] || !sing()) name = null;
  if (film) { if (name !== songNow) cues.push([clock, 'song', name, at]); songNow = name; return; }
  if (!sound) { songNow = null; return; }
  if (name !== songNow) { const old = decks[songNow]; if (old) { const slow = mode === 'story' && songNow === 'school'; sound.song(old, 0, slow ? .9 : .35); clearTimeout(old.end); old.end = setTimeout(() => old.pause(), slow ? 4500 : 1500); } songNow = name; if (!name) return; const d = decks[name] ??= deck(name); clearTimeout(d.end); d.currentTime = at; sound.song(d, g); d.play().catch(() => {}); }
  else if (name && (decks[name]?.paused || decks[name]?.error) && !decks[name].ended && !seek && performance.now() - (decks[name].tried || 0) > 2500) { const d = decks[name]; d.tried = performance.now(); if (d.error) d.load(); d.currentTime = at; sound.song(d, g); d.play().catch(() => {}); }   // the network came back
  else if (name === 'school') { if (seek) { const d = decks[name]; d.currentTime = at; sound.song(d, g); } }
  else if (name && name !== 'school') { const d = decks[name]; if (Math.abs(d.currentTime - at) > .6 && d.readyState > 2 && !d.seeking && at < d.duration) d.currentTime = at; }
}
const hush = on => { const d = decks[songNow]; if (d) on ? d.pause() : d.play().catch(() => {}); };
function setSongs(on) { songsOn = on; try { localStorage.songs = on ? 'on' : 'off'; } catch {} resing(); }
function resing() { bedNow = null; if (mode === 'free' || mode === 'walk') { music('school'); setTime(timeNow); } else if (mode === 'home') { music(null); bed(dark(BEDS.home)); } }
// What the owner has set in the dashboard; it comes with every count of visitors.
function setSite(o) { const was = JSON.stringify(siteNow), songs = siteNow.songs; siteNow = { ...siteNow, ...o }; if (!timed) { timed = true; if (siteNow.time && !chose && mode !== 'game') setPick(siteNow.time); } if (JSON.stringify(siteNow) === was) return; body.classList.toggle('nosongs', !siteNow.songs); body.classList.toggle('nocards', !siteNow.cards); body.classList.toggle('nosay', !siteNow.say); body.classList.toggle('norooms', !siteNow.rooms); if (songs !== siteNow.songs) { if (mode === 'story') songOf(flat[si]) || music(null); else resing(); } if (ui.id === 'home' || ui.id === 'games') ui.draw(); }
function setMuted(on) { muted = on; if (sound) sound.out.gain.value = on ? 0 : 1; }
const BEDS = { home: { birds: .3, tune: .3 }, morning: { birds: .5, street: .15 }, noon: { birds: .3, street: .15 }, match: { birds: .25 }, dusk: { crickets: .2, birds: .12, street: .12 }, night: { crickets: .5, street: .05 }, pen: { birds: .3, street: .1 } };

// ---- state
let plays = null, board = null, timeNow = 'morning', pick = null, shots5 = 0, mode = 'home', clock = 0, si = 0, st = 0, paused = false, pen = null, series = false, shadowTick = 0; const flat = story.scenes.flatMap((s, c) => s.shots.map(shot => ({ ...shot, c, mood: s.mood })));
// "আয় আয় বন্ধুরা" runs from the essay in class without a break until "bikel" begins at the last afternoon.
{ let t = 0; const a = flat.findIndex(f => story.scenes[f.c].id === 'class'), z = flat.findIndex(f => f.song?.[0] === 'bikel'); for (let i = a; i < z; i++) { flat[i].song = ['school', t]; if (flat[i].need !== 'goal') t += flat[i].d ?? 5.2; } }
// An hour chosen with the button at the top holds everywhere but in the story; without one each place keeps its own.
{ const own = world.setMood; world.setMood = id => own(pick && mode !== 'story' ? pick : id); }
const dark = b => pick === 'night' || pick === 'dusk' ? { ...b, birds: 0, crickets: b.birds ? .3 : b.crickets || 0 } : b, homeMood = () => { const gate = body.classList.contains('gate'); world.setMood(gate ? 'dusk' : 'morning'); if (!gate) U.hazeA.value.z *= .42; bed(gate ? BEDS.dusk : dark(BEDS.home)); };
function setPick(id) { pick = id; if (mode === 'story') return; if (mode === 'home') homeMood(); else if (mode === 'walk' || mode === 'free') setTime(pick ?? 'morning'); else if (mode === 'board') { setTime(pick ?? 'match'); board?.mood(world.mood); } else if (mode === 'pen') { world.setMood('match'); bed(dark(BEDS.pen)); } else plays.tone(); world.sun.shadow.needsUpdate = true; }
function setMode(m) {
  if (m !== 'story') tape.stop();
  if (m !== 'board') board?.leave(); if (m !== 'game') plays?.leave();
  if (me.ride && m !== 'walk') { me.ride = null; me.v = 0; } if (cycle) cycle.g.visible = m === 'walk' && cycle.g.visible; rings.step(9); if (m !== 'home') closer(); mode = body.dataset.mode = m; camera.userData.roomy = m === 'story'; body.classList.remove('shoot', 'above'); sound?.quiet(); $('#cap').classList.remove('on'); $('#verdict').classList.remove('on'); $('#title').style.opacity = 0; controls.enabled = false; if (m !== 'story') music(m === 'free' || m === 'walk' ? 'school' : null); world.sun.shadow.needsUpdate = true; story.reset(); pen = null; series = false; useGoal('east'); canvas.focus({ preventScroll: true });
}
const fovFor = f => { const a = camera.aspect, want = 1.6; if (a >= want) return f; const h = Math.tan(f * Math.PI / 360), k = a < 1 ? .62 + .38 * a : 1; return Math.min(78, Math.atan(h * Math.min(1.75, (want / a) ** .62 * k)) * 360 / Math.PI); };
// The picture sits a little high so the captions below cover ground, not people.
let shifted = ''; function shift(k, x = 0) { const w = innerWidth, h = innerHeight, id = [k, x, w, h].join(); if (id === shifted) return; shifted = id; k || x ? camera.setViewOffset(w, h, x, h * k, w, h) : camera.clearViewOffset(); }
function shootCam(c) { camera.position.set(c[0], c[1], c[2]); look.set(c[3], c[4], c[5]); camera.lookAt(look); const f = fovFor(c[6]); if (Math.abs(f - camera.fov) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } }

// ---- story
const songOf = s => s.song && sing() ? s.song : null, shotBed = s => bed(Object.fromEntries(Object.entries(s.bed || {}).map(([k, v]) => [k, k === 'tune' && songOf(s) ? 0 : v * .75])));
let seekSong = false, upTo = -1;
// The story runs from a film; ?draw, or a browser that cannot play it, has it drawn live as before.
let waits = false; const tape = film || Q.has('draw') ? { ok: false, on: false, stop() {}, play() {} } : buildTape({ lost: was => { if (was && mode === 'story') { const p = paused; startShot(si, Math.max(0, st)); if (p) hush(true); } },
  wait(on) { waits = on; body.classList.toggle('waits', on); if (paused || mode !== 'story') return; hush(on); if (sound) on ? sound.ctx.suspend() : sound.ctx.resume(); } });
function startShot(i, t = 0, on = false) {
  { const c = flat[i].c; if (!film && ((!i && !t && !on && upTo < 0) || (upTo >= 0 && c === upTo + 1))) net.log('reach', upTo = c); }
  seekSong = !on; if (sound && sing() && !film) for (const n of new Set(flat.slice(i, i + 6).map(f => f.song?.[0]))) if (n) decks[n] ??= deck(n);   // the next song is fetched a few pictures ahead
  sound?.quiet(); begun.clear();
  $('#title').style.opacity = 0;
  si = i; st = t; const s = flat[i]; story.reset(); voices(s.c); if (tape.ok) { if (!on || !tape.on) tape.cue(i, t); tape.play(!paused); } else { tape.stop(); world.setMood(s.mood); } if (s.lift && !tape.ok) { renderer.toneMappingExposure *= 2 ** s.lift; world.sun.intensity *= .8; world.hemi.color.lerp(new THREE.Color(.72, .70, .64), .75); } shotBed(s); $('#cap').classList.remove('on'); $('#verdict').classList.remove('on'); body.classList.remove('shoot'); pen = null;
  if (s.play) { pen = new Penalty(); pen.reset(clock); series = false; }
  if (ui?.id === 'story') ui.draw();
}
let result = 'goal';
function nextShot() { let i = si + 1; while (flat[i]?.need && flat[i].need !== (result === 'goal' ? 'goal' : 'miss')) i++; if (i >= flat.length) { if (film) { ended = true; return; } net.log('story-end'); if (upTo === story.scenes.length - 1) net.log('reach', 9); upTo = -1; return ui.show('end'); } startShot(i, 0, true); }
function tellStory(dt) {
  const s = flat[si], a = st; let filmed = false; if (tape.on) { const t = tape.time(si); filmed = tape.on; if (filmed) { if (t === null) return; st = Math.max(st - .3, t); clock += Math.max(0, st - a); } } else if (!paused) st += dt;
  { const g = songOf(s), at = g ? g[1] + st : 0; if (!paused) { music(g && at >= 0 ? g[0] : null, at, g?.[0] === 'school' ? LEVEL.told : undefined, seekSong); seekSong = false; } if (!bedNow) shotBed(s); }
  // In the story Samad takes the penalty himself, always into the far corner.
  if (s.play) { if (!film && !paused && pen.phase === 'aim' && st > 2) { pen.aim = [2.75, 1.75]; pen.shoot(clock, .74, .37, -1); } shootFrame(dt); if (!filmed) s.draw(clock); if (filmed ? st >= tape.long(si) : pen.done(clock)) { result = pen.result; nextShot(); } return; }
  for (const [at, n, g] of s.snd || []) if (at >= a && at < st) play(n, g);
  for (const [at, id] of s.say || []) if (st > at && !begun.has(id)) { if (film) { begun.add(id); cues.push([clock, 'say', id]); } else if (sound?.say(id, st - at > .12 ? st - at : 0)) begun.add(id); }   // a line that loads late joins in where it should be by now
  const t = Math.min(st, s.d), k = t / s.d; if (!filmed) { s.draw(t, k);
  shootCam(typeof s.cam === 'function' ? s.cam(t) : s.cam[0].map((v, i) => v + (s.cam[1][i] - v) * k));
  if (camera.aspect < .9 && (s.pan || s.wide)) { if (s.pan) camera.rotateY(s.pan); if (s.wide) { camera.fov = Math.min(84, camera.fov * s.wide); camera.updateProjectionMatrix(); } } }
  if (s.title) $('#title').style.opacity = Math.max(0, Math.min(1, (t - .8) / 1.2, (s.d - .3 - t) / .9));
  const c = (s.cap || []).find(c => t >= c[0] && t < c[1]), el = $('#cap'); if (c && el.dataset.k !== si + c[3]) { el.dataset.k = si + c[3]; el.children[0].textContent = c[2]; el.children[1].textContent = c[3]; } el.classList.toggle('on', !!c); if (!c) el.dataset.k = '';
  if (st >= (filmed ? tape.long(si) : s.d)) nextShot();
}

// ---- penalty
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v3 = new THREE.Vector3(), SAY = { goal: 'গোল!', save: 'আটকে দিল!', post: 'বারে!', miss: 'বাইরে!' };
let introPen = false; const CUPS = 3, penAt = { opt: 'east' }; let ui; function shootUi() { body.classList.add('shoot'); $('#hint').textContent = touch ? 'গোলে আঙুল চেপে ধরুন, ছাড়লেই শট' : 'Mouse দিয়ে নিশানা, চেপে ধরে জোর বাড়ান, ছেড়ে দিলে শট'; if (ui?.id === 'play') ui.draw(); }
function startSeries() { wake(); setMode('pen'); useGoal(penAt.opt, world.ground(...goalPt(0, 0, .6).filter((_, i) => i !== 1))); world.setMood('match'); series = true; pen = new Penalty(); pen.reset(clock); shootUi(); bed(dark(BEDS.pen)); }
let pt0 = 0;
function shootFrame() {
  const t = clock; shootCam(penaltyCam(camera.aspect)); story.ball(...pen.draw(crowd, t));
  for (const e of pen.events(pt0, t)) { if (e === 'kick') play('kick', 1); else { play({ goal: 'net', post: 'post', save: 'kick', miss: 'net' }[e], e === 'miss' ? 0 : .8); play(e === 'goal' ? 'cheer' : 'groan', e === 'goal' ? 1 : .7); $('#verdict').textContent = SAY[e]; $('#verdict').classList.add('on'); if (ui?.id === 'play') ui.draw(); } } pt0 = t;
  const aiming = series && pen.phase === 'aim'; $('#ring').style.display = $('#hint').style.display = $('#meter').style.display = aiming ? 'block' : 'none';
  if (aiming) { for (const [k, x, y] of [['arrowleft', -1, 0], ['arrowright', 1, 0], ['arrowup', 0, 1], ['arrowdown', 0, -1], ['a', -1, 0], ['d', 1, 0], ['w', 0, 1], ['s', 0, -1]]) if (keys.has(k)) { pen.aim[0] = Math.max(-3.9, Math.min(3.9, pen.aim[0] + x * .055)); pen.aim[1] = Math.max(.15, Math.min(2.7, pen.aim[1] + y * .035)); }
    v3.set(GOAL.x + GOAL.r[0] * pen.aim[0], GOAL.y + pen.aim[1], GOAL.z + GOAL.r[1] * pen.aim[0]).project(camera); $('#ring').style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px)`; $('#meter i').style.left = pen.charge(t) * 98 + '%'; }
}

// ---- walking
const me = { x: -38, z: -24, f: 100, yaw: 100, pitch: .12, v: 0, ph: 0, swim: 0, sw: 0, in: false, ride: null }, keys = new Set(), joy = { x: 0, y: 0, id: -1 }; let zoom = 1; me.eyes = (() => { try { return localStorage.eyes === 'own'; } catch { return false; } })(); const who = { ...SAMAD };
// Walking with one's own eyes or seen from behind; the choice is kept for the next visit.
function setEyes(own) { me.eyes = own; me.pitch = Math.max(own ? -1.1 : -.35, me.pitch); cam.r = undefined; try { localStorage.eyes = own ? 'own' : 'behind'; } catch {} }
if (import.meta.env.DEV) window.__walk = { me, camera, renderer, scene, world: () => world, get cycle() { return cycle; }, get mode() { return mode; }, get train() { return train; }, get town() { return town; }, get life() { return life; }, get campus() { return campus; }, controls, flyTo: (...a) => flyTo(...a) };
function startWalk() { wake(); setMode('walk'); setTime(pick ?? 'morning'); }
let lum = 1; function setTime(id) { timeNow = id; world.setMood(id); lum = renderer.toneMappingExposure; bed(BEDS[id]); if (mode === 'free') { U.hazeA.value.z *= .3; const b = BEDS[id]; bed(sing() ? Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v * .4])) : { ...b, tune: .2 }); } }
function walk(dt) {
  let ix = joy.x, iy = joy.y; if (keys.has('w') || keys.has('arrowup')) iy += 1; if (keys.has('s') || keys.has('arrowdown')) iy -= 1; if (keys.has('a') || keys.has('arrowleft')) ix -= 1; if (keys.has('d') || keys.has('arrowright')) ix += 1;
  const l = Math.min(1, Math.hypot(ix, iy)), fast = keys.has('shift') || Math.hypot(joy.x, joy.y) > .93; if (me.ride) return cycling(dt, l > .05 ? Math.atan2(ix, iy) / Math.PI * 180 : null, iy, l, fast); const wet = me.p ? 0 : world.wet(me.x, me.z), afloat = wet > .7, want = l * (afloat || me.swim > .5 ? (fast ? 1.9 : 1.15) : fast ? 5.4 : 2.1);
  if (afloat && !me.in) { me.in = true; play('splash', .6); hintWalk(); } else if (me.in && wet < .3) { me.in = false; hintWalk(); } me.swim += ((me.in ? 1 : 0) - me.swim) * Math.min(1, dt * 5); me.sw += dt * (2.2 + me.v * 2.2); if (me.swim > .3) rings.drop(me.x, me.y, me.z, clock, me.v > .3 ? .42 : 1.1); rings.step(dt); me.v += (want - me.v) * Math.min(1, dt * 8);
  if (l > .05 && want) { const f = me.yaw + Math.atan2(ix, iy) * 180 / Math.PI; let d = ((f - me.f + 540) % 360) - 180; me.f += d * Math.min(1, dt * 9); }
  { const a = me.f * Math.PI / 180, k = me.v > .03 ? me.v * dt : 0; if (me.p === undefined) me.p = null; if (!tread(me, roam, Math.sin(a) * k, -Math.cos(a) * k, dt)) me.v *= .5; const [ia, io] = inv(me.x, me.z); if (ia > -14 && ia < 40 && io > -14 && io < 16) furnish(scene, world.low); const l = theLong(); if (l && me.p) l.turn(clock); const w = dim(me.p); me.lit = (me.lit ?? w) + (w - (me.lit ?? w)) * Math.min(1, dt * 3); if (world.mood !== 'night') renderer.toneMappingExposure = lum * (1 + .95 * me.lit); }
  const here = me.ride || me.p || me.in ? null : pitchAt(me.x, me.z); if (here !== me.pitch0) { me.pitch0 = here; hintWalk(); }
  const run = Math.max(0, Math.min(1, (me.v - 1.9) / 1)); me.ph += me.v * dt / (.61 + .45 * run + .12 * Math.max(0, me.v - 3)) * Math.PI;
  if (me.swim > .02) { if (!me.eyes) swim(crowd, story.S, me, clock, me.swim); } else if (!me.eyes && !(cam.r < (me.p ? .85 : .65))) { const go = Math.min(1, me.v / .7); crowd.draw(story.S, go < 1 ? blend(stand(clock, .1), stride(me.ph, run), go) : stride(me.ph, run), me.x, me.y, me.z, me.f); }
  if (world.mood !== 'night') games.draw(clock);
  follow(dt);
}
function follow(dt) {
  const a = (me.yaw + (me.side || 0)) * Math.PI / 180, portrait = camera.aspect < 1, D = (portrait ? 4.2 : 3.5) * zoom, side = portrait || train.hit(me.x + Math.cos(a) * .45, me.z + Math.sin(a) * .45) ? 0 : .45, tx = me.x + Math.cos(a) * side, tz = me.z + Math.sin(a) * side, ty = me.y + 1.5 - .85 * me.swim + (me.ride ? .1 : 0); let r = me.ride ? D * 1.25 : D;
  if (me.eyes) { const y = me.y + 1.46 - 1.12 * me.swim + (me.ride ? .14 : 0) + (me.ride ? 0 : 1) * Math.abs(Math.sin(me.ph)) * .028 * Math.min(1, me.v / 3), c = Math.cos(me.pitch); return shootCam([me.x, y, me.z, me.x + Math.sin(a) * c, y - Math.sin(me.pitch), me.z - Math.cos(a) * c, 66]); }
  if (me.p) { r = back(me, -Math.sin(a), Math.cos(a), Math.min(D, 2.7)); if (me.p.o > -2.3 && me.p.lv) r = Math.min(r, 2.7); } else for (let d = .5; d <= r; d += .25) if (world.blocked(tx - Math.sin(a) * d * Math.cos(me.pitch), tz + Math.cos(a) * d * Math.cos(me.pitch)) && ty + Math.sin(me.pitch) * d < 3.2) { r = Math.max(.7, d - .3); break; }
  // Beside a train there may be no room behind the walker: then one looks through their eyes, never from inside a coach.
  if (!me.p) for (let d = .1; d <= Math.max(r, cam.r ?? 0); d += .1) if (train.hit(tx - Math.sin(a) * d * Math.cos(me.pitch), tz + Math.cos(a) * d * Math.cos(me.pitch))) { r = Math.max(.1, Math.min(r, d - .15)); cam.r = Math.min(cam.r ?? r, r); break; }
  cam.r = (cam.r ?? r) + (r - (cam.r ?? r)) * Math.min(1, dt * (r < cam.r ? 14 : 4)); shootCam([tx - Math.sin(a) * cam.r * Math.cos(me.pitch), Math.max(me.y + .3, ty + Math.sin(me.pitch) * cam.r), tz + Math.cos(a) * cam.r * Math.cos(me.pitch), tx, ty, tz, me.p ? 62 : 50]); { const h = train.roof(camera.position.x, camera.position.z); if (camera.position.y > h) { camera.position.y = h; camera.lookAt(look); } } if (me.p && camera.position.y > roof(me)) { camera.position.y = roof(me); camera.lookAt(look); }
}
const cam = {}, SIDE = [[0, 0], [.21, 0], [-.21, 0], [0, .21], [0, -.21]], inTree = (x, z) => SIDE.some(([a, b]) => world.trunk(x + a, z + b)), roam = { blocked: (x, z) => world.blocked(x, z) || me.ride && train.stair(x, z) || world.trunk(x, z) && !inTree(me.x, me.z), wet: (x, z) => world.wet(x, z), ground: (x, z) => world.ground(x, z) };
// ---- the bicycle: it comes to where one stands, and waits there after getting off
let cycle = null, lines = null; const rings = buildRings(scene); let looked = -9;
function hintWalk() { if (ui?.id === 'walk') ui.draw(); }
// Room to stand at (x, z), and nothing solid on the straight way there.
const room = (x, z) => !world.wet(x, z) && !SIDE.some(([a, b]) => world.blocked(x + a, z + b) || world.trunk(x + a, z + b)), clear = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .1); for (let i = 1; i < n; i++) if (world.blocked(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; };
function mount() {
  if (me.ride) { cycle.on = false; me.ride = null; me.v = 0; out: for (const r of [.75, 1.1, 1.6]) for (const t of [-90, 90, -135, 135, 180, 0]) { const a = (me.f + t) * Math.PI / 180, x = me.x + Math.sin(a) * r, z = me.z - Math.cos(a) * r; if (room(x, z) && clear(me.x, me.z, x, z)) { me.x = x; me.z = z; break out; } } sound?.quiet(); return hintWalk(); }
  if (me.p || me.in || world.wet(me.x, me.z) || train.aloft || train.stair(me.x, me.z)) return; cycle ??= buildCycle(world, scene); if (cycle.g.visible && Math.hypot(cycle.g.position.x - me.x, cycle.g.position.z - me.z) < 3 && clear(me.x, me.z, cycle.g.position.x, cycle.g.position.z)) { const p = cycle.g.position; me.x = p.x; me.z = p.z; me.f = -cycle.g.rotation.y * 180 / Math.PI; } else me.f = me.yaw;
  cycle.on = true; me.pitch0 = null; me.v = 0; me.ride = { steer: 0, lean: 0, roll: 0, turn: 1.2 }; play('ting', .5); hintWalk();
}
function cycling(dt, off, iy, l, fast) {
  const back = off !== null && iy < -.6 && me.v < .6, brake = off !== null && iy < -.6, R = me.ride, was = me.f; ride(me, roam, off === null || brake ? null : me.yaw + off, off === null || brake ? 0 : fast ? 2 : 1, back, dt); if (brake && me.v > 0) me.v = Math.max(0, me.v - dt * 7);
  if (!eye.on && clock - looked > .6) me.yaw += (((me.f - me.yaw + 540) % 360) - 180) * Math.min(1, dt * 1.5 * Math.min(1, Math.abs(me.v) / 2)); me.f += Math.round((me.yaw - me.f) / 360) * 360;
  cycle.place(me.x, me.y, me.z, me.f, R.lean, R.steer, R.roll, R.turn); if (!me.eyes && !(cam.r < 1)) cycle.rider(crowd, story.S, clock, Math.abs(me.v) < .25); if (world.mood !== 'night') { renderer.toneMappingExposure = lum; games.draw(clock); } rings.step(dt); follow(dt);
}
// ---- the area by itself, turned and zoomed like the model in Blender: no story, but the town going about its day in clear air
controls.mouseButtons.MIDDLE = THREE.MOUSE.ROTATE;
// In the view from above a drag slides the town like a map; the ball in the corner turns it, and so does the other mouse button.
function dragDoes(slide) { const { ROTATE: R, PAN: P } = THREE.MOUSE; Object.assign(controls.mouseButtons, { LEFT: slide ? P : R, RIGHT: slide ? R : P }); Object.assign(controls.touches, { ONE: slide ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }); }
function hintFree() { $('#freeHint').textContent = touch ? 'আঙুলে টেনে সরান, বল দিয়ে ঘোরান, দুই আঙুলে কাছে-দূরে করুন' : 'Mouse টেনে সরান, বল দিয়ে ঘোরান, চাকা ঘুরিয়ে কাছে-দূরে করুন'; $('#freeHint').classList.remove('off'); }
const tapRay = new THREE.Raycaster(), tapAt = new THREE.Vector2(); let tap = null;
canvas.addEventListener('pointerdown', e => { tap = mode === 'free' && !tap && e.button === 0 && e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
canvas.addEventListener('pointerup', e => { const p = tap; tap = null; if (!p || mode !== 'free' || performance.now() - p.t > 450 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7) return;
  const r = canvas.getBoundingClientRect(); tapAt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); tapRay.setFromCamera(tapAt, camera); if (tapRay.ray.direction.y > -.01) return;
  const h = tapRay.intersectObjects(world.root.children.filter(o => o.isMesh && !o.isInstancedMesh && o.visible && o.name !== 'shade'), false)[0], g = h?.point ?? tapRay.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); if (!g) return;
  const x = lim(g.x), z = lim(g.z), dx = camera.position.x - controls.target.x, dy = camera.position.y - controls.target.y, dz = camera.position.z - controls.target.z, d = Math.hypot(dx, dy, dz), k = Math.max(75, Math.min(190, d * .6)) / d; $('#freeHint').classList.add('off'); flyTo(x + dx * k, 3 + Math.max(dy * k, 22), z + dz * k, x, 3, z); });
const lim = v => Math.max(-4000, Math.min(4000, v));
let fly = null;
const flyTo = (x, y, z, tx, ty, tz) => { fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(x, y, z), t1: new THREE.Vector3(tx, ty, tz) }; };
const wide = () => camera.aspect < 1 ? [-190, 300, 470, -30, 0, 10] : [-150, 190, 330, -30, 0, 10];
const ball = buildBall({ camera, controls, begin() { fly = null; $('#freeHint').classList.add('off'); }, home() { flyTo(...wide()); },
  zoom(k) { const p = fly?.p1 ?? camera.position, t = fly?.t1 ?? controls.target, d = p.clone().sub(t), l = Math.max(8, Math.min(2500, d.length() * k)); d.setLength(l); flyTo(t.x + d.x, t.y + d.y, t.z + d.z, t.x, t.y, t.z); fly.s = .35; $('#freeHint').classList.add('off'); } });
function startFree() {
  wake(); setMode('free'); setTime(pick ?? 'morning');
  const w = wide(); fly = null; camera.position.set(w[0], w[1], w[2]); controls.target.set(w[3], w[4], w[5]); camera.fov = 42; camera.updateProjectionMatrix();
  Object.assign(controls, { enabled: true, maxDistance: 2600, minDistance: 6, zoomToCursor: true }); controls.update(); moved = 0;
  controls.screenSpacePanning = false; controls.panSpeed = 1.35; dragDoes(true); hintFree(); ball.stop();
}
function freeSpot(x, z, f) { $('#freeHint').classList.add('off'); ball.stop(); const a = f * Math.PI / 180, d = camera.aspect < 1 ? 92 : 68; flyTo(x - Math.sin(a) * d, 46, z + Math.cos(a) * d, x, 3, z); }
let moved = 0; controls.addEventListener('end', () => { if (mode === 'free' && ++moved > 1) $('#freeHint').classList.add('off'); });
controls.addEventListener('start', () => { fly = null; ball.stop(); });
canvas.addEventListener('wheel', () => { fly = null; ball.stop(); }, { passive: true });
function free(dt) { if (fly) { fly.t = Math.min(1, fly.t + dt / (fly.s ?? 1.5)); const k = fly.t * fly.t * (3 - 2 * fly.t); camera.position.lerpVectors(fly.p0, fly.p1, k); controls.target.lerpVectors(fly.t0, fly.t1, k); if (fly.t === 1) fly = null; } ball.step(dt); const t = controls.target, on = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0, ky = on('w', 'arrowup') - on('s', 'arrowdown'), kx = on('d', 'arrowright') - on('a', 'arrowleft');
  if (kx || ky) { fly = null; $('#freeHint').classList.add('off'); const f = Math.atan2(t.x - camera.position.x, -(t.z - camera.position.z)), v = Math.max(18, camera.position.distanceTo(t) * .55) * dt * (keys.has('shift') ? 2.2 : 1) / Math.hypot(kx, ky), mx = (Math.sin(f) * ky + Math.cos(f) * kx) * v, mz = (-Math.cos(f) * ky + Math.sin(f) * kx) * v; t.x += mx; t.z += mz; camera.position.x += mx; camera.position.z += mz; }
  const ox = lim(t.x) - t.x, oz = lim(t.z) - t.z; t.x += ox; t.z += oz; camera.position.x += ox; camera.position.z += oz; t.y = Math.max(0, Math.min(60, t.y)); controls.update(); if (camera.position.y < 1.2) camera.position.y = 1.2; ball.draw(); }
const tags = LABELS.map(([text, x, y, z, kind]) => { const el = document.createElement('span'); el.className = kind; el.textContent = text; if (kind === 'guess') { const s = document.createElement('small'); s.textContent = 'আনুমানিক'; el.append(s); } $('#labels').append(el); return { el, at: new THREE.Vector3(x, y, z) }; });
for (const [name, x, y, z, est] of [...CAMPUSES.map(c => [c[1], c[3], c[5], c[4], c[9]]), ...TOWN.map(t => [t[0], t[1], t[2], t[3], t[7] ? 3 : 2])]) { const el = document.createElement('span'); el.className = 'other'; el.textContent = name; if (est === 1 || est === 2) { const s = document.createElement('small'); s.textContent = 'আনুমানিক'; el.append(s); } $('#labels').append(el); tags.push({ el, at: new THREE.Vector3(x, y, z), far: est > 1 ? 14 : 45 }); }
let rects = [], rectAt = 0;
function placeTags() { if (++rectAt % 15 === 1) rects = [...document.querySelectorAll('#ui button, #ui .pill, #ui .plate, #ui .sheet, #ui .ball, #nav')].map(o => o.getBoundingClientRect()).filter(r => r.width && r.height); const used = []; for (const t of tags.sort((a, b) => a.at.distanceToSquared(camera.position) - b.at.distanceToSquared(camera.position))) { v3.copy(t.at).project(camera); t.w ??= t.el.offsetWidth; const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight, hw = t.w / 2 + 4, d = camera.position.distanceTo(t.at); const fwd = look.copy(t.at).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) > 0, ok = fwd && !(mode === 'walk' && me.x > 19 && me.x < 34 && me.z > 32 && me.z < 42) && x > hw && x < innerWidth - hw && y > 20 && y < innerHeight - 20 && d < (mode === 'free' ? t.far ? 2600 : 900 : t.far ? 380 : 260) && !(t.far && mode === 'walk' && d < t.far) && !rects.some(r => x + hw > r.left - 4 && x - hw < r.right + 4 && y + 16 > r.top && y - 16 < r.bottom) && !used.some(u => Math.abs(u[0] - x) < u[2] + hw && Math.abs(u[1] - y) < 28); t.el.style.visibility = ok ? 'visible' : 'hidden'; if (ok) { used.push([x, y, hw]); t.el.style.transform = `translate(${x - t.w / 2}px,${y - 14}px)`; } } }

// On a computer the start page is the school itself: each pin stands on the place it opens.
const wide2 = matchMedia('(min-width: 1001px), (min-width: 760px) and (min-height: 521px)'); wide2.addEventListener('change', () => ui?.draw());
function placePins() { for (const el of document.querySelectorAll('.pin')) { const [x, y, z] = el.dataset.at.split(','); v3.set(+x, +y, +z).project(camera); const w = el.offsetWidth / 2 + 8, X = (v3.x + 1) / 2 * innerWidth, Y = (1 - v3.y) / 2 * innerHeight; const at = Math.max(w, Math.min(innerWidth - w, X)); el.style.setProperty('--off', `${Math.max(-w + 14, Math.min(w - 14, X - at)).toFixed(1)}px`); el.style.transform = `translate(${at.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; el.style.visibility = 'visible'; } }
// The whole screen, and controls that step aside while the mouse rests.
const canFill = !!document.fullscreenEnabled, fill = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); p?.catch?.(() => ui.toast('এই browser পুরো screen দিচ্ছে না।')); };
document.addEventListener('fullscreenchange', () => ui?.draw()); let rest = 0; const stir = () => { body.classList.remove('idle'); clearTimeout(rest); rest = setTimeout(() => body.classList.add('idle'), 2600); }; for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, stir, { passive: true });

// ---- buttons, keys, pointers
let names = true; $('#labels').classList.add('on');
function setPaused(on) { paused = on; tape.play(!on && mode === 'story'); if (!on && waits) return; hush(on); if (sound) on ? sound.ctx.suspend() : sound.ctx.resume(); }
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let reel = null;   // the cinematic view that is running, if any
function goHome() { const was = reel; reel = null; if (paused) setPaused(false); if (was) { homeMood(); return; } if (mode === 'home' && !body.classList.contains('gate')) return; body.classList.remove('gate'); setMode('home'); homeMood(); }
function jump(d) { if (paused) setPaused(false); if (d > 0) return nextShot(), void (seekSong = mode === 'story'); let i = si - (st < 1.5 ? 1 : 0); while (i > 0 && flat[i].need) i--; startShot(Math.max(0, i)); }
let nowGame = null;
const app = {
  get flying() { return !!reel?.one; }, scenes: story.scenes, wake, home: goHome, fill, canFill, get filled() { return !!document.fullscreenElement; }, get wide() { return wide2.matches; }, jump, setSongs, setMuted, setPick(id) { chose = true; setPick(id); }, get site() { return siteNow; }, ball, setNames(on) { names = on; $('#labels').classList.toggle('on', on); }, setLight(on) { try { localStorage.light = on ? 'on' : 'off'; sessionStorage.quiet = 1; } catch {} location.reload(); },
  get scene() { return flat[si].c; }, get paused() { return paused; }, get songs() { return songsOn; }, get muted() { return muted; }, get names() { return names; }, get eyes() { return me.eyes; }, setEyes, get riding() { return !!me.ride; }, get pitch() { return me.pitch0 && { id: me.pitch0.id, ...me.pitch0.p }; }, get afloat() { return me.in; }, mount, get time() { return pick; }, light, get gameCount() { return PLAYS.filter(g => !siteNow.hide.includes(g.id)).length; },
  story(c) { upTo = -1; net.log('scene', story.scenes[c].name); if (paused) setPaused(false); setMode('story'); startShot(flat.findIndex(f => f.c === c)); }, pause() { setPaused(!paused); }, walk() { if (paused) setPaused(false); if (mode !== 'walk') startWalk(); }, air() { if (paused) setPaused(false); if (mode !== 'free') startFree(); },
  get view() { return reel?.v; }, skip() { if (reel?.one) { goHome(); ui.draw(); } }, cinema() { if (paused) setPaused(false); setMode('home'); body.classList.remove('gate'); runView(0); },
  gate() { setMode('home'); body.classList.add('gate'); homeMood(); },
  visit(i, t) { const [, , , x, z, , gx, gz, f] = t ? (([n, x, y, z, a, b, f]) => [, , , x, z, , a, b, f])(TOWN[i]) : CAMPUSES[i]; app.go(['', mode === 'free' ? x : gx, mode === 'free' ? z : gz, f]); }, go([, x, z, f, p]) { if (mode === 'free') return freeSpot(x, z, f); if (me.ride) mount(); me.in = false; me.swim = 0; Object.assign(me, { x, z, f, yaw: f, v: 0, pitch: .1, y: undefined, p: null }, p && enter(...p)); cam.r = undefined; hintWalk(); canvas.focus(); },
  // The board's own code comes only when it is asked for.
  async board(onCard) { const { BoardView } = await import('./boardview.js'); return board = new BoardView({ world, scene, camera, controls, canvas, crowd, onCard }); },
  enterBoard(v) { if (paused) setPaused(false); setMode('board'); setTime(pick ?? 'match'); dragDoes(false); fly = null; v.enter(); }, dim() {}, 
  room() { net.log('place', 'Class'); const p = plays.plays.find(p => p.id === 'class'); if (paused) setPaused(false); p.start(); }, get roomReady() { return plays.live; }, roomHtml: () => plays.plays.find(p => p.id === 'class').html.top(),
  scenery(g) { introPen = g.id === 'pen'; g.scenery ? g.scenery() : goHome(); }, play(g) { net.log('game', g.id); if (paused) setPaused(false); nowGame = g; g.start(); }, stop() { if (paused) setPaused(false); nowGame?.stop?.(); }, hold(on) { setPaused(on); },
};
plays = buildPlays({ world, scene, crowd, camera, story, keys, joy, touch, U, renderer, play, bed: b => bed(dark(b)), shootCam, cut: (...a) => sound?.cut(...a), hum: (...a) => sound?.hum(...a), record: (id, url) => { if (sound && !sound.said[id]) return sound.load({ [id]: fetch(url).then(r => r.arrayBuffer()) }).catch(() => {}); }, ui: () => ui, finish: o => desk.finish(o), log: t => net.log('game-end', t), enter() { wake(); if (paused) setPaused(false); setMode('game'); } });
const PLAYS = [...plays.plays.filter(p => !p.hidden), { id: 'pen', name: 'পেনাল্টি', role: 'ছাত্র', pic: 's25', line: 'দুই বারের যেকোনোটায় তিনটা শট', opts: [['east', 'কলেজের দিকের বার'], ['west', 'রাস্তার দিকের বার']], get opt() { return penAt.opt; }, choose(k) { penAt.opt = k; }, how: ['গোলের যেদিকে মারবেন সেদিকে নিশানা করুন।', 'চেপে ধরে রাখলে জোর বাড়ে, সবুজ ঘরে ছাড়ুন।', 'তিনটা শটে যত গোল।'], start: startSeries, html: { top: () => `<span class="pill">শট ${BN(Math.min(CUPS, (pen?.shots ?? 0) + (pen?.phase === 'aim' ? 1 : 0) || 1))}/${BN(CUPS)}</span><span class="pill">গোল ${BN(pen?.goals ?? 0)}</span>` } }];
ui = buildUi(app); const desk = addGames(ui, app, PLAYS); addScreens(ui, app); const club = addAlumni(ui, app);
// A Bangla keyboard gives Bangla letters; what counts is where the key is.
const keyOf = e => /^Key[A-Z]$/.test(e.code) && !/^[a-z]$/i.test(e.key) ? e.code[3].toLowerCase() : e.key.toLowerCase();
const eye = gaze(canvas, { want: () => paused ? null : mode === 'walk' ? (ui.id === 'walk' ? 'lock' : null) : mode === 'game' && ['play', 'room'].includes(ui.id) ? plays.gaze : null, turn: (x, y) => mode === 'walk' ? look2(x, y, .14) : plays.turn(x * .6, y * .6, true), show: on => body.classList.toggle('gazing', on) });
function look2(x, y, s) { looked = clock; me.yaw += x * s; me.pitch = Math.max(me.eyes ? -1.1 : -.35, Math.min(1.1, me.pitch + y * s * .015)); }
addEventListener('keydown', e => {
  const k = keyOf(e); if (document.querySelector('dialog[open]') || e.target.matches?.('input, textarea, select') ) return; const ctl = e.ctrlKey || e.metaKey || e.altKey; if (k === 'f' && canFill && !ctl && !e.repeat) return void fill(); if (body.classList.contains('full')) { if (k === 'escape') ui.back(); return; } if (e.target instanceof HTMLButtonElement && (k === ' ' || k === 'enter')) return; if (/^arrow| /.test(k)) e.preventDefault(); keys.add(k); if (e.repeat) return; if (k === 'escape' && eye.esc()) return; if (mode === 'walk' && ui.id === 'walk' && k === 'v' && !ctl) setEyes(!me.eyes); if (mode === 'walk' && ui.id === 'walk' && k === 'c' && !ctl) mount(); if (mode === 'game' && !paused) { if (/^arrow|^[wasd]$/.test(k)) plays.aim(null); plays.key(k); }
  if (k === ' ') { if (pen && series) { if (!paused) pen.hold(clock); } else if (ui.id === 'story') ui.actions.pause(); } if (k === 'escape' && ui.id === 'home') app.skip(); if (k === 'escape' && ui.id !== 'home') ui.id === 'play' ? ui.show('pause') : ui.back(); if (ui.id === 'story') { if (k === 'arrowright') jump(1); if (k === 'arrowleft') jump(-1); }
});
addEventListener('keyup', e => { keys.delete(keyOf(e)); if (e.key === ' ' && pen && series) pen.release(clock); }); addEventListener('blur', () => { keys.clear(); if (pen) pen.held = -1; });
const aimAt = e => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - (e.clientY - (e.pointerType === 'touch' ? 34 : 0)) / innerHeight * 2); const g = pointerToGoal(ndc, camera, ray); if (g) pen.aim = g; }; const drags = new Map(); let press0 = [0, 0];
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !paused && !pen) { if (eye.on) { if (mode === 'game') eye.loose ? plays.tap(e.clientX, e.clientY) : plays.tap(innerWidth / 2, innerHeight * .45); return; } if (mode === 'walk' && ui.id === 'walk' || mode === 'game' && plays.gaze === 'lock') return void eye.take(true); } try { canvas.setPointerCapture(e.pointerId); } catch {} if (pen && series) { if (pen.phase === 'aim' && !paused) { aimAt(e); pen.hold(clock); } return; } if ((mode !== 'walk' && mode !== 'game') || controls.enabled) return; if (mode === 'game') press0 = [e.clientX, e.clientY]; const r = $('#stick').getBoundingClientRect(); if (e.pointerType === 'touch' && joy.id < 0 && (mode === 'walk' || body.classList.contains('stick')) && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .45) { joy.id = e.pointerId; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; stick(e); } else drags.set(e.pointerId, [e.clientX, e.clientY]); });
function stick(e) { const dx = (e.clientX - joy.cx) / 48, dy = (joy.cy - e.clientY) / 48, l = Math.max(1, Math.hypot(dx, dy)); joy.x = dx / l; joy.y = dy / l; $('#stick i').style.transform = `translate(${joy.x * 36}px,${-joy.y * 36}px)`; }
canvas.addEventListener('pointermove', e => { if (eye.move(e)) return; if (mode === 'game' && e.pointerType === 'mouse' && plays.follows) return plays.aim(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); if (pen && series) { if (pen.phase === 'aim' && !paused && (e.pointerType !== 'touch' || pen.held >= 0)) aimAt(e); return; } if (e.pointerId === joy.id) return stick(e); const d = drags.get(e.pointerId); if (!d) return; if (mode === 'game') { plays.turn(e.clientX - d[0], e.clientY - d[1]); d[0] = e.clientX; d[1] = e.clientY; return; } look2(e.clientX - d[0], e.clientY - d[1], e.pointerType === 'touch' ? .32 : .22); d[0] = e.clientX; d[1] = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (mode === 'game' && drags.has(e.pointerId) && n === 'pointerup' && !paused && Math.hypot(e.clientX - press0[0], e.clientY - press0[1]) < 14) plays.tap(e.clientX, e.clientY); drags.delete(e.pointerId); if (e.pointerId === joy.id) { joy.id = -1; joy.x = joy.y = 0; $('#stick i').style.transform = ''; } if (pen && series) { if (n === 'pointerup') pen.release(clock); else pen.held = -1; } });
canvas.addEventListener('pointerleave', () => { if (mode === 'game') plays.away(); });
canvas.addEventListener('wheel', e => { if (mode === 'walk' && !controls.enabled) { e.preventDefault(); if (me.eyes) { if (e.deltaY > 0) { zoom = .7; setEyes(false); } } else if (zoom <= .6 && e.deltaY < 0) setEyes(true); else zoom = Math.max(.6, Math.min(3, zoom * (1 + e.deltaY * .001))); } }, { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---- the cinematic views: the first one opens the site, all five play from the page seen from above
function homeCam() { const T = calm.matches ? 0 : clock; if (wide2.matches) { const a = .05 * Math.sin(T * .11), dx = -86, dz = 78, c = Math.cos(a), k = Math.sin(a); return [14 + dx * c - dz * k, 46, -8 + dx * k + dz * c, 14, 0, -8, 44]; } const a = .48 * Math.sin(T * .042); /* swings to and fro over the dighi side: a full circle would run through the tall blocks */ return [10 + Math.cos(2.45 + a) * 118, 40, -4 + Math.sin(2.45 + a) * 118, camera.aspect < 1 ? 10 : -8, camera.aspect < 1 ? -14 : 2, -6, 36]; }
function runView(i, one) { const v = VIEWS[i]; reel = { v, i, t: 0, one, n: 0 }; world.setMood(v.mood); reel.haze = U.hazeA.value.z; bed(v.mood === 'dusk' || v.hours ? CINE.dusk : CINE.day); }
const CINE = { day: { birds: .3, tune: .4 }, dusk: { crickets: .2, tune: .4 } };
function cinema(dt) {
  const q = reel, v = q.v; q.t += dt; const k = Math.min(1, q.t / v.d); let c = v.cam(calm.matches ? .62 : k);
  if (v.hours) { const [m, lit] = between(MOODS, v.hours, calm.matches ? .5 : k); Object.defineProperty(MOODS, 'lapse', { value: m, configurable: true, enumerable: false }); world.setMood('lapse'); U.night.value = lit; } else if (v.haze) U.hazeA.value.z = q.haze * v.haze(k);
  if (v.samad) story.put({ ...SAMAD, bag: undefined }, stand(clock, .1), 27, -3, 235);
  if (q.one) { const u = Math.max(0, (k - .55) / .45), e = u * u * (3 - 2 * u), h = homeCam(); c = c.map((a, i) => a + (h[i] - a) * e); q.ease = e; if (q.t > .06) q.from ??= performance.now(); const s = performance.now() - q.from; if (s > 1000 && s < 2500) q.n++; else if (s >= 2500 && q.n < 14 && !q.ok) q.t = v.d; else if (s >= 2500) q.ok = true; }   // a machine that cannot keep up goes straight to the start page
  shootCam(c); if (q.t >= v.d && dt) { if (q.one) { if (ui.id === 'home') { goHome(); ui.draw(); } else ui.show('home'); } else if (q.i + 1 < VIEWS.length) { runView(q.i + 1); ui.draw(); } else ui.back(); }
}

// ---- the railway: seen and heard while looking round
function railway(dt) {
  const on = mode === 'home' || mode === 'walk' || mode === 'free'; if (!on) { train.hide(); sound?.rail(0, 0); return; }
  const near = () => 1 / (1 + (train.S.far / 70) ** 2); train.step(dt, k => { if (!film && mode !== 'home') play('horn', Math.min(.8, .1 + near() * 1.1)); }); train.draw(clock, camera.position); if (mode === 'walk' && !me.in) train.walker(me); if (!film) sound?.rail(train.S.v, train.S.on && train.S.v > .05 && mode !== 'home' && !paused ? .75 * near() : 0);
}

// ---- one frame
let ended = false; const aside = () => reel && ui.id !== 'home' ? reel.ease || 0 : 1;
function step(dt, draw = true) {
  if (tape.on && mode === 'story') { crowd.begin(); tellStory(0); crowd.end(); return; }   // the film is the picture
  eye.tick(dt); if (paused) dt = 0; clock += dt; U.time.value = clock; crowd.begin(); games.hide(); life.hide(); story.ambient(clock, mode !== 'pen' && mode !== 'free');
  let r = 45; shift(mode === 'story' ? (flat[si].title ? 0 : flat[si].play ? .06 : .085) : mode === 'pen' ? .05 : mode === 'home' && ui?.id !== 'intro' && wide2.matches && !body.classList.contains('gate') ? -.13 * aside() : 0, mode === 'home' && ui?.id !== 'intro' && wide2.matches && !body.classList.contains('gate') ? -Math.max(150, innerWidth * .11) * aside() : 0);   // the start page keeps the school clear of the card at the left
  if (mode !== 'home') reel = null;
  if (reel) { r = reel.v.r || 130; cinema(dt); }
  else if (mode === 'home' && body.classList.contains('gate')) { const k = .5 - .5 * Math.cos(clock * .1); shootCam([-58.4 + k, 1.75, -20.6, -47, 2.9, -24.2, 50]); story.put({ ...SAMAD, bag: undefined, face: 'grown', top: '#a9bfd4', bottom: '#2a2e36', long: true, h: 1.07 }, stand(clock, .1), -51.6, -23.4, 98); }
  // Before a penalty: the goal that was chosen, clear of the panel.
  else if (mode === 'home' && introPen && ui?.id === 'intro') { const g = GOALS[penAt.opt], w = wide2.matches || innerWidth > innerHeight, P = (d, s) => [g.x - g.n[0] * d + g.r[0] * s, g.z - g.n[1] * d + g.r[1] * s], a = P(17, .6 * Math.sin(clock * .3)), b = P(0, w ? 3.4 : 0); shootCam([a[0], 2.6, a[1], b[0], w ? 1.6 : -2.6, b[1], w ? 42 : 50]); r = 40; }
  else if (mode === 'home') { shootCam(homeCam()); r = wide2.matches ? 130 : 135; }
  else if (mode === 'story') { tellStory(paused ? 0 : dt); r = flat[si].r || 45; }
  else if (mode === 'pen') { shootFrame(dt); if (penAt.opt === 'east') story.extras(clock); else for (const [i, a, b] of [[1, -5.6, 7], [2, -6.4, 9.4], [3, 5.8, 8.2], [4, 6.6, 5.6], [5, 5.4, 11]]) { const [x, , z] = goalPt(a, 0, b); story.put({ ...story.boy(i), bag: undefined }, stand(clock, i * .23), x, z, Math.atan2(GOAL.x - x, z - GOAL.z) * 180 / Math.PI); } r = 32; if (!paused && pen.done(clock)) { $('#verdict').classList.remove('on'); if (pen.shots >= CUPS) { const n = pen.goals; body.classList.remove('shoot'); desk.finish({ title: `${BN(n)} গোল`, text: `${n ? `তিনটা শটে ${BN(n)}টা গোল।` : 'তিনটা শটের একটাও ঢোকেনি।'} ${n > 2 ? 'দারুণ!' : n > 1 ? 'ভালোই মেরেছেন।' : 'আরেকবার চেষ্টা করুন।'}` }); } else { pen.reset(clock); shootUi(); } } }
  else if (mode === 'walk') { walk(dt); r = body.classList.contains('above') ? 135 : 48; }
  else if (mode === 'free') free(dt);
  else if (mode === 'game') plays.frame(dt, clock);
  board?.step(dt, clock);
  if ((mode === 'home' || mode === 'free') && world.mood !== 'night' && U.night.value < .6) games.draw(clock); if (mode === 'walk' || mode === 'free') nana.draw(clock, camera.position, world.mood !== 'night'); if (mode === 'home' || mode === 'walk' || mode === 'free' || mode === 'board') { life.foot = mode === 'walk' && !me.in && !me.p && !train.aloft ? me : null; life.draw(clock, camera.position, camera, mode === 'home' && body.classList.contains('gate') ? 0 : -1, mode === 'walk' || mode === 'free' ? town : null); if (life.foot && dt) life.shove(me, dt, clock, room); } if (mode === 'story' && flat[si].town) life.draw(clock, camera.position, camera, flat[si].town === 2 ? 0 : -1); if (mode === 'story' && flat[si].games) games.draw(clock, flat[si].games);
  railway(dt); crowd.end(); games.end(); if (mode !== 'board') world.lampsNear(camera.position);
  const far = Math.min(r * .62, 60), dir = camera.getWorldDirection(v3); if (mode === 'game') plays.focus(); else if (mode === 'board') world.focus(15, -11, 40); else if (mode === 'free') world.focus(controls.target.x, controls.target.z, Math.max(50, Math.min(230, camera.position.distanceTo(controls.target) * .75))); else if (r >= 120) world.focus(12, 0, 135); else world.focus(camera.position.x + dir.x * far, camera.position.z + dir.z * far, r);
  if (!draw) return;
  if (!low || shadowTick++ % 2 === 0 || film) renderer.shadowMap.needsUpdate = true;
  if ((mode === 'walk' || mode === 'free') && $('#labels').classList.contains('on')) { $('#labels').hidden = mode === 'walk' && !!me.p; placeTags(); } if (ui?.id === 'home' && !reel) placePins(); 
  // High up nothing is near: moving the near plane out keeps enough depth steps, or thin things lying on the ground (water, roads, tracks) flicker in stripes.
  { const h = camera.position.y, near = mode === 'free' ? .12 + Math.max(0, h - 8) * .02 + Math.max(0, h - 75) * .25 : .12; if (Math.abs(near - camera.near) > near * .04) { camera.near = near; camera.updateProjectionMatrix(); } }
  { const on = mode === 'walk' || mode === 'free', w = mode === 'walk', t = controls.target, d = w ? 0 : camera.position.distanceTo(t); town.step(on, w ? me.x : t.x, w ? me.z : t.z, w ? low ? 700 : 1300 : Math.min(low ? 1700 : 4500, 900 + d * 2.5), w ? low ? 90 : 220 : d < 420 ? low ? 60 : 320 : -1); campus.step(on, w ? me.x : t.x, w ? me.z : t.z, w ? low ? 500 : 1100 : Math.min(low ? 1500 : 4500, 900 + d * 2.5)); life.outer.visible = !(on && town.full); }
  { const on = mode === 'walk' || mode === 'free'; if (on || lines) (lines ??= markPitches(world, scene)).visible = on; }
  world.mirror(camera); renderer.render(scene, camera);
}
// Resolves once the graphics card has finished what it was given.
const gl = renderer.getContext(), drained = async () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (const t = performance.now(); f && performance.now() - t < 6000;) { await new Promise(r => setTimeout(r, 12)); const k = gl.clientWaitSync(f, 0, 0); if (k !== gl.TIMEOUT_EXPIRED) break; } gl.deleteSync(f); };
// The pictures go to the graphics card one by one and the shaders of what the start page shows are prepared side by side; everything else follows once the page stands.
{ setMode('home'); homeMood(); step(0, false); body.dataset.mode = 'wait'; const L = []; scene.traverseVisible(o => { if (o.material) L.push(o); }); const ready = renderer.compileAsync({ traverse: f => (film ? scene.traverse(f) : L.forEach(f)), traverseVisible() {} }, camera, scene);
  let rest = performance.now(); for (const t of [...Object.values(world.maps), U.detail.value, people.skins, people.bumps]) { if (t?.image) renderer.initTexture(t); if (performance.now() - rest > 30) { await new Promise(r => setTimeout(r)); rest = performance.now(); } } await ready;
  // The first real pictures are drawn behind the still, a few things at a time, so that nothing stands still once the page moves.
  if (!film) { const now = L.filter(o => o.visible); const cull = now.map(o => o.frustumCulled); for (const o of now) { o.visible = false; o.frustumCulled = false; } renderer.shadowMap.needsUpdate = false; for (let i = 0; i < now.length;) { const t = performance.now(); for (const o of now.slice(i, i += 12)) o.visible = true; renderer.render(scene, camera); await new Promise(r => setTimeout(r, performance.now() - t > 40 ? 8 : 0)); } now.forEach((o, i) => { o.frustumCulled = cull[i]; }); for (let i = 0; i < 2; i++) { step(0); await drained(); } const t = performance.now(); while (window.__down && performance.now() - t < 1500) await new Promise(r => setTimeout(r, 20)); } }
// The opening plays on every load, except when the site reloaded itself to change the light mode.
// Then, while the start page stands: the other shaders, the reflection, the signs, and the streets and houses where a walk begins, a little per frame.
async function followUp() {
  const nap = () => new Promise(r => setTimeout(r, 12)), calmly = async g => { for (let t = performance.now(); !g.next().done;) if (performance.now() - t > 6) { await nap(); t = performance.now(); } };
  // Shaders a few at a time, each looked over once it is ready: a crowd of them would hold up the running picture.
  const known = new Set(), learn = async () => { await drained(); for (const p of [...renderer.info.programs]) if (!known.has(p)) { known.add(p); p.getUniforms(); p.getAttributes(); await nap(); } };
  const compile = async (from, to = scene) => { const seen = new Set(), L = []; from.traverse(o => { if (o.material && ![o.material].flat().every(m => seen.has(m.uuid + !!o.isInstancedMesh + !!o.instanceColor + !!o.receiveShadow))) { for (const m of [o.material].flat()) seen.add(m.uuid + !!o.isInstancedMesh + !!o.instanceColor + !!o.receiveShadow); L.push(o); } }); for (let i = 0; i < L.length; i += 3) { const few = L.slice(i, i + 3); await renderer.compileAsync({ traverse: f => few.forEach(f), traverseVisible() {} }, camera, to); await nap(); } await learn(); };
  world.fetchLate();   // the names over shops and gates come first: someone may go walking at once
  try { if (film) await renderer.compileAsync(scene, camera); else await compile(scene); await world.prepareMirror(film ? null : learn); } catch {} if (film) return;
  try { for (let i = 0; i < 1500 && !town.ready; i++) { town.ask(); await nap(); } if (!town.ready) return; await compile(town.group); await calmly(life.prepare(town, train, me)); for (let i = 0; i < 400 && mode === 'home' && town.prepare(me.x, me.z, low ? 500 : 900, low ? 90 : 220); i++) await nap(); await compile(town.group); } catch (e) { console.warn('ahead', e); }
}
const ownReload = () => { try { const was = sessionStorage.quiet; delete sessionStorage.quiet; return was; } catch { return false; } };
if (film) await closer(); if (!film) { $('#still')?.addEventListener('transitionend', e => e.currentTarget.remove()); if (ui.id !== 'mine') ui.show('home'); net.start((n, a) => ui.live(n, a), touch, setSite); net.log('open', `${(performance.now() / 1000).toFixed(1)}s ${innerWidth}x${innerHeight}${low ? ' low' : ''}`); } setMode('home'); homeMood(); if (!film && ui.id === 'home' && !ownReload() && !calm.matches && !window.__go) { runView(0, true); ui.draw(); } step(0); $('#still')?.classList.add('gone'); { const g = window.__go; if (g && ui.id === 'home') ui.show(g.to, { data: g }); } followUp(); if (!film) watchLink(g => siteNow.hide.includes(g) ? ui.toast('এই খেলাটা এখন বন্ধ আছে।') : ui.show('intro', { data: { game: g } }));
if (film) { $('#still')?.remove(); document.querySelector('.first')?.remove(); await world.prepareMirror(); world.fetchLate(); }
if (film) window.__film = { setMode, step, crowd, games, life, train, world, me, renderer, scene, camera, story, start(i = 0) { setMode('story'); ended = false; clock = 0; cues.length = 0; bedNow = null; startShot(i); }, get ended() { return ended; }, get shot() { return si; }, get pen() { return pen; }, get clock() { return clock; }, cues, flat, jump: startShot, set cut(list) { list.forEach(([i, d]) => { flat[i].d = d; }); }, setMode, startSeries, startWalk, setTime, me, Sound };
else {
  let last = performance.now(), slow = 0, n = 0, sum = 0;
  renderer.setAnimationLoop(now => {
    const ms = now - last; last = now; if (document.hidden) return; if (body.classList.contains('full')) { if (eye.on) eye.drop(); return; } if (blunt) { blunt = 0; resize(); } step(Math.max(0, Math.min(.05, ms / 1000))); sum += Math.min(ms, 200); if (++n === 40) { const a = sum / n; n = sum = 0; slow = a > 30 ? slow + 1 : 0; if (slow > 1 && ratio > .7) { ratio = Math.max(.7, ratio * .82); slow = 0; blunt = 1; } window.__ms = a; }         // eases off on slow machines
  });
  { const c = $('#credit'); c.addEventListener('click', e => { if (e.target === c) c.close(); }); }
  document.addEventListener('visibilitychange', () => { if (sound && !paused && !waits) document.hidden ? sound.ctx.suspend() : sound.ctx.resume(); if (!paused && !waits) hush(document.hidden); });
}
if (import.meta.env.DEV || Q.has('test')) window.__app = { begun, visit: (i, t) => app.visit(i, t), get sound() { return sound; }, Penalty, renderer, scene, camera, world, story, get mode() { return mode; }, get pen() { return pen; }, get shot() { return si; }, get st() { return st; }, me, flat, startShot, tape, controls, life, ui, app, club, plays, keysDown: keys, setMuted, get board() { return board; }, decks, get songNow() { return songNow; }, get ratio() { return ratio; } };
