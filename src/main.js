import '@fontsource/tiro-bangla';
import '@fontsource-variable/anek-bangla';
import './style.css';
import * as THREE from 'three';
import { buildGames } from './games.js';
import { buildLife } from './life.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadWorld, MOODS, U } from './world.js';
import { Crowd, loadCast, stand, stride, blend, mover } from './people.js';
import { buildStory, SAMAD } from './story.js';
import { Penalty, penaltyCam, pointerToGoal } from './penalty.js';
import { GOAL, SX, SZ } from './pitch.js';
import { Sound } from './sound.js';
import { LABELS, SPOTS } from './places.js';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), film = Q.has('film'), touch = matchMedia('(pointer: coarse)').matches, low = !film && (Q.has('low') || touch || (navigator.deviceMemory || 8) < 4);
const body = document.body, canvas = $('#scene'), BN = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
body.classList.toggle('touch', touch); body.classList.toggle('film', film);
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', reversedDepthBuffer: !Q.has('norev'), preserveDrawingBuffer: film }); }
catch { $('#wait').textContent = 'এই browser-এ 3D চলছে না। Chrome, Edge বা Safari-র নতুন version দিয়ে খুলুন।'; throw new Error('no WebGL'); }
renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .12, 3200), look = new THREE.Vector3(), controls = new OrbitControls(camera, canvas); Object.assign(controls, { enabled: false, enableDamping: true, minDistance: 8, maxDistance: 320, maxPolarAngle: 1.5 });
let ratio = Math.min(devicePixelRatio, low ? 1.4 : 1.6); if (film) ratio = +(Q.get('ratio') || 1);
function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let world, story, crowd, people;
try {
  [world, people] = await Promise.all([loadWorld(renderer, scene, low, k => { $('#wait b').style.width = k * 100 + '%'; }), loadCast(low), document.fonts.load('40px "Tiro Bangla"', 'ফেনী'), document.fonts.load('16px "Anek Bangla Variable"', 'মাঠ')]);
} catch (e) { $('#wait').innerHTML = '<p>মাঠটা আনা গেল না। Internet দেখে আবার চেষ্টা করুন।</p><button type="button" onclick="location.reload()">আবার চেষ্টা</button>'; throw e; }
crowd = new Crowd(people, scene, 256, camera); story = buildStory(world, crowd, scene); const games = buildGames(crowd, world, scene, story.go), life = await buildLife(world, crowd, scene, low);

// ---- sound: starts with the first press, as browsers require
let sound, muted = false; const spoken = Object.fromEntries(Object.entries(import.meta.glob('/voice/lines/*.mp3', { eager: true, query: '?url', import: 'default' })).map(([k, u]) => [+k.match(/(\d+)\.mp3/)[1], fetch(u).then(r => r.arrayBuffer()).catch(() => new ArrayBuffer(0))])), begun = new Set();
function wake() { if (film) return; if (!sound) { sound = new Sound(new AudioContext({ sampleRate: 44100 })); sound.out.gain.value = muted ? 0 : 1; sound.load(spoken); sound.build(['ting', 'kick', 'net', 'whistle', 'chalk', 'birds', 'street', 'tune', 'cheer', 'groan', 'post', 'crowd', 'bells', 'fan', 'laugh', 'hum', 'crickets', 'ping', 'steps', 'runs', 'ride']).then(() => { bedNow = null; }); } sound.ctx.resume(); }
let bedNow = null; const cues = [];
const bed = b => { if (film) { if (bedNow !== b) { bedNow = b; cues.push([clock, 'bed', b]); } } else if (sound && bedNow !== b) { bedNow = b; sound.bed(b); } }, play = (n, g = 1) => { if (film) cues.push([clock, n, g]); else sound?.play(n, g); };
$('#mute').onclick = () => { muted = !muted; $('#mute').setAttribute('aria-pressed', muted); $('#mute').textContent = muted ? 'শব্দ চালু' : 'শব্দ বন্ধ'; wake(); if (sound) sound.out.gain.value = muted ? 0 : 1; song.muted = muted; };
// Songs the user puts in /music play one after another, low, while the area is being looked round.
const songs = Object.entries(import.meta.glob('/music/*.{mp3,m4a,aac,ogg,wav,flac}', { eager: true, query: '?url', import: 'default' })).sort().map(e => e[1]), song = new Audio(); let songAt = 0; song.volume = .16; song.preload = 'none';
const music = on => { if (film || !songs.length) return; if (on) { song.muted = muted; if (!song.src) song.src = songs[0]; song.play().catch(() => {}); } else song.pause(); };
song.onended = () => { songAt = (songAt + 1) % songs.length; song.src = songs[songAt]; song.play().catch(() => {}); };
const BEDS = { home: { birds: .3, tune: .3 }, morning: { birds: .5, street: .15 }, noon: { birds: .3, crowd: .25, street: .15 }, match: { birds: .25, crowd: .3 }, dusk: { crickets: .2, birds: .12, street: .12 }, night: { crickets: .5, street: .05 }, pen: { crowd: .45 } };

// ---- state
let mode = 'home', clock = 0, si = 0, st = 0, paused = false, pen = null, series = false, shadowTick = 0; const flat = story.scenes.flatMap((s, c) => s.shots.map(shot => ({ ...shot, c, mood: s.mood })));
function setMode(m) {
  mode = body.dataset.mode = m; body.classList.remove('shoot', 'above'); sound?.quiet(); $('#cap').classList.remove('on'); $('#verdict').classList.remove('on'); $('#title').style.opacity = 0; controls.enabled = false; music(m === 'free'); world.sun.shadow.needsUpdate = true; story.reset(); $('#above').setAttribute('aria-pressed', false); pen = null; canvas.focus({ preventScroll: true });
}
const fovFor = f => { const a = camera.aspect, want = 1.6; if (a >= want) return f; const h = Math.tan(f * Math.PI / 360), k = a < 1 ? .62 + .38 * a : 1; return Math.min(78, Math.atan(h * Math.min(1.75, (want / a) ** .62 * k)) * 360 / Math.PI); };
// The picture sits a little high so the captions below cover ground, not people.
let shifted = -1; function shift(k) { const w = innerWidth, h = innerHeight, id = k * 1e8 + w * 1e4 + h; if (id === shifted) return; shifted = id; k ? camera.setViewOffset(w, h, 0, h * k, w, h) : camera.clearViewOffset(); }
function shootCam(c) { camera.position.set(c[0], c[1], c[2]); look.set(c[3], c[4], c[5]); camera.lookAt(look); const f = fovFor(c[6]); if (Math.abs(f - camera.fov) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } }

// ---- story
function startShot(i, t = 0) {
  sound?.quiet(); begun.clear();
  $('#title').style.opacity = 0;
  si = i; st = t; const s = flat[i]; story.reset(); world.setMood(s.mood); if (s.lift) { renderer.toneMappingExposure *= 2 ** s.lift; world.sun.intensity *= .8; world.hemi.color.lerp(new THREE.Color(.72, .70, .64), .75); } bed(Object.fromEntries(Object.entries(s.bed || {}).map(([k, v]) => [k, v * .75]))); $('#cap').classList.remove('on'); $('#verdict').classList.remove('on'); body.classList.remove('shoot'); pen = null;
  if (s.play) { pen = new Penalty(); pen.reset(clock); series = false; shootUi(); }
  document.querySelectorAll('#chapters [data-c]').forEach(b => { const on = +b.dataset.c === s.c; b.setAttribute('aria-pressed', on); if (on) { const p = b.parentElement; p.scrollTo({ left: b.offsetLeft - p.offsetLeft - (p.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); } });
}
let result = 'goal';
function nextShot() { let i = si + 1; while (flat[i]?.need && flat[i].need !== (result === 'goal' ? 'goal' : 'miss')) i++; if (i >= flat.length) { if (film) { ended = true; return; } return goHome(); } startShot(i); }
function tellStory(dt) {
  const s = flat[si], a = st; if (!paused) st += dt;
  if (s.play) { shootFrame(dt); s.draw(clock); if (pen.done(clock)) { result = pen.result; nextShot(); } return; }
  for (const [at, n, g] of s.snd || []) if (at >= a && at < st) play(n, g);
  for (const [at, id] of s.say || []) if (st > at && !begun.has(id)) { if (film) { begun.add(id); cues.push([clock, 'say', id]); } else if (sound?.say(id, st - at > .12 ? st - at : 0)) begun.add(id); }   // a line that loads late joins in where it should be by now
  const t = Math.min(st, s.d), k = t / s.d; s.draw(t, k);
  shootCam(typeof s.cam === 'function' ? s.cam(t) : s.cam[0].map((v, i) => v + (s.cam[1][i] - v) * k));
  if (camera.aspect < .9 && (s.pan || s.wide)) { if (s.pan) camera.rotateY(s.pan); if (s.wide) { camera.fov = Math.min(84, camera.fov * s.wide); camera.updateProjectionMatrix(); } }
  if (s.title) $('#title').style.opacity = Math.max(0, Math.min(1, (t - .8) / 1.2, (s.d - .3 - t) / .9));
  const c = (s.cap || []).find(c => t >= c[0] && t < c[1]), el = $('#cap'); if (c && el.dataset.k !== si + c[3]) { el.dataset.k = si + c[3]; el.children[0].textContent = c[2]; el.children[1].textContent = c[3]; } el.classList.toggle('on', !!c); if (!c) el.dataset.k = '';
  if (st >= s.d) nextShot();
}

// ---- penalty
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v3 = new THREE.Vector3(), SAY = { goal: 'গোল!', save: 'আটকে দিল!', post: 'বারে!', miss: 'বাইরে!' };
function shootUi() { body.classList.add('shoot'); $('#hint').textContent = touch ? 'গোলে আঙুল চেপে ধরুন, ছাড়লেই শট' : 'Mouse দিয়ে নিশানা, চেপে ধরে জোর বাড়ান, ছেড়ে দিলে শট'; $('#score').textContent = series ? `গোল ${BN(pen.goals)} / শট ${BN(pen.shots)}` : ''; }
function startSeries() { wake(); setMode('pen'); world.setMood('match'); series = true; pen = new Penalty(); pen.reset(clock); shootUi(); bed(BEDS.pen); }
let pt0 = 0;
function shootFrame() {
  const t = clock; shootCam(penaltyCam(camera.aspect)); story.ball(...pen.draw(crowd, t));
  for (const e of pen.events(pt0, t)) { if (e === 'kick') play('kick', 1); else { play({ goal: 'net', post: 'post', save: 'kick', miss: 'net' }[e], e === 'miss' ? 0 : .8); play(e === 'goal' ? 'cheer' : 'groan', e === 'goal' ? 1 : .7); $('#verdict').textContent = SAY[e]; $('#verdict').classList.add('on'); $('#score').textContent = series ? `গোল ${BN(pen.goals)} / শট ${BN(pen.shots)}` : ''; } } pt0 = t;
  const aiming = pen.phase === 'aim'; $('#ring').style.display = $('#hint').style.display = $('#meter').style.display = aiming ? 'block' : 'none';
  if (aiming) { for (const [k, x, y] of [['arrowleft', -1, 0], ['arrowright', 1, 0], ['arrowup', 0, 1], ['arrowdown', 0, -1], ['a', -1, 0], ['d', 1, 0], ['w', 0, 1], ['s', 0, -1]]) if (keys.has(k)) { pen.aim[0] = Math.max(-3.9, Math.min(3.9, pen.aim[0] + x * .055)); pen.aim[1] = Math.max(.15, Math.min(2.7, pen.aim[1] + y * .035)); }
    v3.set(GOAL.x + GOAL.r[0] * pen.aim[0], GOAL.y + pen.aim[1], GOAL.z + GOAL.r[1] * pen.aim[0]).project(camera); $('#ring').style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px)`; $('#meter i').style.left = pen.charge(t) * 98 + '%'; }
}

// ---- walking
const me = { x: -38, z: -24, f: 100, yaw: 100, pitch: .12, v: 0, ph: 0 }, keys = new Set(), joy = { x: 0, y: 0, id: -1 }; let zoom = 1; const who = { ...SAMAD };
function startWalk() { wake(); setMode('walk'); if (!MOODS[$('#times [aria-pressed=true]')?.dataset.id]) setTime('morning'); else setTime($('#times [aria-pressed=true]').dataset.id); $('#labels').classList.toggle('on', $('#names').getAttribute('aria-pressed') === 'true'); }
function setTime(id) { world.setMood(id); bed(BEDS[id]); if (mode === 'free') { freeTime = id; U.hazeA.value.z *= .3; const b = BEDS[id]; bed(songs.length ? Object.fromEntries(Object.entries(b).filter(e => e[0] !== 'crowd').map(([k, v]) => [k, v * .4])) : { ...b, crowd: 0, tune: .2 }); } document.querySelectorAll('#times button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); }
function walk(dt) {
  let ix = joy.x, iy = joy.y; if (keys.has('w') || keys.has('arrowup')) iy += 1; if (keys.has('s') || keys.has('arrowdown')) iy -= 1; if (keys.has('a') || keys.has('arrowleft')) ix -= 1; if (keys.has('d') || keys.has('arrowright')) ix += 1;
  const l = Math.min(1, Math.hypot(ix, iy)), fast = keys.has('shift') || Math.hypot(joy.x, joy.y) > .93, want = body.classList.contains('above') ? 0 : l * (fast ? 5.4 : 2.1); me.v += (want - me.v) * Math.min(1, dt * 8);
  if (l > .05 && want) { const f = me.yaw + Math.atan2(ix, iy) * 180 / Math.PI; let d = ((f - me.f + 540) % 360) - 180; me.f += d * Math.min(1, dt * 9); }
  if (me.v > .03) { const a = me.f * Math.PI / 180, nx = me.x + Math.sin(a) * me.v * dt, nz = me.z - Math.cos(a) * me.v * dt; if (!world.blocked(nx, nz)) { me.x = nx; me.z = nz; } else if (!world.blocked(nx, me.z)) me.x = nx; else if (!world.blocked(me.x, nz)) me.z = nz; else me.v *= .5; }
  const run = Math.max(0, Math.min(1, (me.v - 1.9) / 1)); me.ph += me.v * dt / (.61 + .45 * run + .12 * Math.max(0, me.v - 3)) * Math.PI; const y = world.ground(me.x, me.z); me.y = (me.y ?? y) + (y - (me.y ?? y)) * Math.min(1, dt * 10);
  { const go = Math.min(1, me.v / .7); crowd.draw(story.S, go < 1 ? blend(stand(clock, .1), stride(me.ph, run), go) : stride(me.ph, run), me.x, me.y, me.z, me.f); }
  if (world.mood !== 'night') games.draw(clock);
  if (body.classList.contains('above')) { controls.update(); return; }
  const a = me.yaw * Math.PI / 180, portrait = camera.aspect < 1, D = (portrait ? 4.2 : 3.5) * zoom, tx = me.x + Math.cos(a) * (portrait ? 0 : .45), tz = me.z + Math.sin(a) * (portrait ? 0 : .45), ty = me.y + 1.5; let r = D;
  for (let d = .5; d <= D; d += .25) if (world.blocked(tx - Math.sin(a) * d * Math.cos(me.pitch), tz + Math.cos(a) * d * Math.cos(me.pitch)) && ty + Math.sin(me.pitch) * d < 3.2) { r = Math.max(.7, d - .3); break; }
  cam.r = (cam.r ?? r) + (r - (cam.r ?? r)) * Math.min(1, dt * (r < cam.r ? 14 : 4)); shootCam([tx - Math.sin(a) * cam.r * Math.cos(me.pitch), Math.max(me.y + .3, ty + Math.sin(me.pitch) * cam.r), tz + Math.cos(a) * cam.r * Math.cos(me.pitch), tx, ty, tz, 50]);
}
const cam = {};
// ---- the area by itself, turned and zoomed like the model in Blender: no story, but the town going about its day in clear air
controls.mouseButtons.MIDDLE = THREE.MOUSE.ROTATE;
// In the area view a drag slides the town like a map and the other button turns it; the button at the top swaps the two.
let turning = false;
function dragDoes(slide) { const { ROTATE: R, PAN: P } = THREE.MOUSE; Object.assign(controls.mouseButtons, { LEFT: slide ? P : R, RIGHT: slide ? R : P }); Object.assign(controls.touches, { ONE: slide ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: slide ? THREE.TOUCH.DOLLY_ROTATE : THREE.TOUCH.DOLLY_PAN }); }
function setTurning(on) { turning = on; $('#turn').setAttribute('aria-pressed', on); dragDoes(!on); hintFree(); }
function hintFree() { $('#freeHint').textContent = touch ? (turning ? 'এক আঙুলে ঘোরান, দুই আঙুলে সরান আর কাছে-দূরে করুন' : 'আঙুলে টেনে সরান, কোনো জায়গায় চাপ দিলে সেখানে যাবে, দুই আঙুলে ঘোরান আর কাছে-দূরে করুন') : (turning ? 'Mouse টেনে ঘোরান, ডান বোতাম চেপে সরান' : 'Mouse টেনে সরান, কোনো জায়গায় click করলে সেখানে যাবে, ডান বোতাম চেপে ঘোরান'); $('#freeHint').classList.remove('off'); }
const tapRay = new THREE.Raycaster(), tapAt = new THREE.Vector2(); let tap = null;
canvas.addEventListener('pointerdown', e => { tap = mode === 'free' && !tap && e.button === 0 && e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
canvas.addEventListener('pointerup', e => { const p = tap; tap = null; if (!p || mode !== 'free' || performance.now() - p.t > 450 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7) return;
  const r = canvas.getBoundingClientRect(); tapAt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); tapRay.setFromCamera(tapAt, camera); if (tapRay.ray.direction.y > -.01) return;
  const h = tapRay.intersectObjects(world.root.children.filter(o => o.isMesh && !o.isInstancedMesh && o.visible && o.name !== 'shade'), false)[0], g = h?.point ?? tapRay.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); if (!g) return;
  const x = lim(g.x), z = lim(g.z), dx = camera.position.x - controls.target.x, dy = camera.position.y - controls.target.y, dz = camera.position.z - controls.target.z, d = Math.hypot(dx, dy, dz), k = Math.max(75, Math.min(190, d * .6)) / d; $('#freeHint').classList.add('off'); flyTo(x + dx * k, 3 + Math.max(dy * k, 22), z + dz * k, x, 3, z); });
const EDGE = 900, lim = v => Math.max(-EDGE, Math.min(EDGE, v));
let freeTime = 'noon', fly = null;
const flyTo = (x, y, z, tx, ty, tz) => { fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(x, y, z), t1: new THREE.Vector3(tx, ty, tz) }; };
const wide = () => camera.aspect < 1 ? [-190, 300, 470, -30, 0, 10] : [-150, 190, 330, -30, 0, 10], topAt = (x, z) => [x, camera.aspect < 1 ? 330 : 230, z + 2, x, 0, z];
const freeAbove = on => { body.classList.toggle('above', on); $('#above').setAttribute('aria-pressed', on); };
function startFree() {
  wake(); setMode('free'); setTime(freeTime); $('#labels').classList.toggle('on', $('#names').getAttribute('aria-pressed') === 'true');
  const w = wide(); fly = null; camera.position.set(w[0], w[1], w[2]); controls.target.set(w[3], w[4], w[5]); camera.fov = 42; camera.updateProjectionMatrix();
  Object.assign(controls, { enabled: true, maxDistance: 950, minDistance: 6, zoomToCursor: true }); controls.update(); moved = 0;
  controls.screenSpacePanning = false; controls.panSpeed = 1.35; setTurning(false);
}
function freeSpot(x, z, f) { $('#freeHint').classList.add('off'); freeAbove(false); const a = f * Math.PI / 180, d = camera.aspect < 1 ? 92 : 68; flyTo(x - Math.sin(a) * d, 46, z + Math.cos(a) * d, x, 3, z); }
let moved = 0; controls.addEventListener('end', () => { if (mode === 'free' && ++moved > 1) $('#freeHint').classList.add('off'); });
controls.addEventListener('start', () => { fly = null; if (mode === 'free') freeAbove(false); });
canvas.addEventListener('wheel', () => { fly = null; }, { passive: true });
function free(dt) { if (fly) { fly.t = Math.min(1, fly.t + dt / 1.5); const k = fly.t * fly.t * (3 - 2 * fly.t); camera.position.lerpVectors(fly.p0, fly.p1, k); controls.target.lerpVectors(fly.t0, fly.t1, k); if (fly.t === 1) fly = null; } const t = controls.target, on = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0, ky = on('w', 'arrowup') - on('s', 'arrowdown'), kx = on('d', 'arrowright') - on('a', 'arrowleft');
  if (kx || ky) { fly = null; $('#freeHint').classList.add('off'); const f = Math.atan2(t.x - camera.position.x, -(t.z - camera.position.z)), v = Math.max(18, camera.position.distanceTo(t) * .55) * dt * (keys.has('shift') ? 2.2 : 1) / Math.hypot(kx, ky), mx = (Math.sin(f) * ky + Math.cos(f) * kx) * v, mz = (-Math.cos(f) * ky + Math.sin(f) * kx) * v; t.x += mx; t.z += mz; camera.position.x += mx; camera.position.z += mz; }
  const ox = lim(t.x) - t.x, oz = lim(t.z) - t.z; t.x += ox; t.z += oz; camera.position.x += ox; camera.position.z += oz; t.y = Math.max(0, Math.min(60, t.y)); controls.update(); if (camera.position.y < 1.2) camera.position.y = 1.2; }
$('#turn').onclick = () => setTurning(!turning);
$('#above').onclick = () => { if (mode !== 'free') dragDoes(false); if (mode === 'free') { const on = !body.classList.contains('above'), t = controls.target; freeAbove(on); flyTo(...(on ? topAt(t.x, t.z) : wide())); return; } const on = body.classList.toggle('above'); $('#above').setAttribute('aria-pressed', on); Object.assign(controls, { enabled: on, maxDistance: 320, minDistance: 8, zoomToCursor: false }); if (on) { camera.position.set(me.x - 45, 58, me.z + 78); controls.target.set(me.x, 0, me.z); camera.fov = fovFor(42); camera.updateProjectionMatrix(); } };
$('#names').onclick = () => { const on = $('#labels').classList.toggle('on'); $('#names').setAttribute('aria-pressed', on); };
const tags = LABELS.map(([text, x, y, z, kind]) => { const el = document.createElement('span'); el.className = kind; el.textContent = text; if (kind === 'guess') { const s = document.createElement('small'); s.textContent = 'আনুমানিক'; el.append(s); } $('#labels').append(el); return { el, at: new THREE.Vector3(x, y, z) }; });
function placeTags() { const used = []; for (const t of tags.sort((a, b) => a.at.distanceToSquared(camera.position) - b.at.distanceToSquared(camera.position))) { v3.copy(t.at).project(camera); t.w ??= t.el.offsetWidth; const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight, hw = t.w / 2 + 4, d = camera.position.distanceTo(t.at); const fwd = look.copy(t.at).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) > 0, ok = fwd && x > hw && x < innerWidth - hw && y > 64 && y < innerHeight - 140 && d < (mode === 'free' ? 900 : 260) && !used.some(u => Math.abs(u[0] - x) < u[2] + hw && Math.abs(u[1] - y) < 28); t.el.style.visibility = ok ? 'visible' : 'hidden'; if (ok) { used.push([x, y, hw]); t.el.style.transform = `translate(${x - t.w / 2}px,${y - 14}px)`; } } }

// ---- buttons, keys, pointers
const button = (p, id, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.dataset.id = id; b.onclick = fn; $(p).append(b); return b; };
for (const id in MOODS) button('#times', id, MOODS[id].name, () => { wake(); setTime(id); }).setAttribute('aria-pressed', id === 'morning');
for (const [name, x, z, f] of SPOTS) button('#places', name, name, () => { if (mode === 'free') return freeSpot(x, z, f); Object.assign(me, { x, z, f, yaw: f, v: 0, pitch: .1, y: undefined }); cam.r = undefined; if (body.classList.contains('above')) $('#above').click(); canvas.focus(); });
story.scenes.forEach((s, c) => { button('#chapters', s.id, s.name, () => { startShot(flat.findIndex(f => f.c === c)); }).dataset.c = c; });
$('#pause').onclick = () => { paused = !paused; $('#pause').textContent = paused ? 'চালান' : 'থামান'; if (sound) paused ? sound.ctx.suspend() : sound.ctx.resume(); };
function goHome() { setMode('home'); world.setMood('morning'); U.hazeA.value.z *= .42; bed(BEDS.home); if (paused) $('#pause').click(); }
$('#home1').onclick = goHome; $('#toStory').onclick = () => { wake(); setMode('story'); if (paused) $('#pause').click(); startShot(0); }; $('#toWalk').onclick = startWalk; $('#toFree').onclick = startFree; $('#toPen').onclick = startSeries;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (e.target instanceof HTMLButtonElement && (k === ' ' || k === 'enter')) return; if (/^arrow| /.test(k)) e.preventDefault(); keys.add(k); if (e.repeat) return;
  if (k === ' ') { if (pen) pen.hold(clock); else if (mode === 'story') $('#pause').click(); } if (k === 'escape' && mode !== 'home') goHome(); if (mode === 'story' && !pen) { if (k === 'arrowright') nextShot(); if (k === 'arrowleft') startShot(Math.max(0, si - (st < 1.5 ? 1 : 0))); }
});
addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); if (e.key === ' ' && pen) pen.release(clock); }); addEventListener('blur', () => { keys.clear(); if (pen) pen.held = -1; });
const aimAt = e => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - (e.clientY - (e.pointerType === 'touch' ? 34 : 0)) / innerHeight * 2); const g = pointerToGoal(ndc, camera, ray); if (g) pen.aim = g; }; const drags = new Map();
canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch {} if (pen) { if (pen.phase === 'aim') { aimAt(e); pen.hold(clock); } return; } if (mode !== 'walk' || controls.enabled) return; const r = $('#stick').getBoundingClientRect(); if (e.pointerType === 'touch' && joy.id < 0 && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .45) { joy.id = e.pointerId; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; stick(e); } else drags.set(e.pointerId, [e.clientX, e.clientY]); });
function stick(e) { const dx = (e.clientX - joy.cx) / 48, dy = (joy.cy - e.clientY) / 48, l = Math.max(1, Math.hypot(dx, dy)); joy.x = dx / l; joy.y = dy / l; $('#stick i').style.transform = `translate(${joy.x * 36}px,${-joy.y * 36}px)`; }
canvas.addEventListener('pointermove', e => { if (pen) { if (pen.phase === 'aim' && (e.pointerType !== 'touch' || pen.held >= 0)) aimAt(e); return; } if (e.pointerId === joy.id) return stick(e); const d = drags.get(e.pointerId); if (!d) return; const s = e.pointerType === 'touch' ? .32 : .22; me.yaw += (e.clientX - d[0]) * s; me.pitch = Math.max(-.35, Math.min(1.1, me.pitch + (e.clientY - d[1]) * s * .015)); d[0] = e.clientX; d[1] = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { drags.delete(e.pointerId); if (e.pointerId === joy.id) { joy.id = -1; joy.x = joy.y = 0; $('#stick i').style.transform = ''; } if (pen) { if (n === 'pointerup') pen.release(clock); else pen.held = -1; } });
canvas.addEventListener('wheel', e => { if (mode === 'walk' && !controls.enabled) { e.preventDefault(); zoom = Math.max(.6, Math.min(3, zoom * (1 + e.deltaY * .001))); } }, { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---- one frame
let ended = false;
function step(dt, draw = true) {
  if (!(mode === 'story' && paused)) clock += dt; U.time.value = clock; crowd.begin(); games.hide(); life.hide(); story.ambient(clock, mode !== 'pen' && mode !== 'free');
  let r = 45; shift(mode === 'story' ? (flat[si].title ? 0 : flat[si].play ? .06 : .085) : mode === 'pen' ? .05 : 0);
  if (mode === 'home') { const a = .48 * Math.sin(clock * .042); /* swings to and fro over the dighi side: a full circle would run through the tall blocks */ shootCam([10 + Math.cos(2.45 + a) * 118, 40, -4 + Math.sin(2.45 + a) * 118, camera.aspect < 1 ? 10 : -8, camera.aspect < 1 ? -14 : 2, -6, 36]); r = 135; }
  else if (mode === 'story') { tellStory(paused ? 0 : dt); r = flat[si].r || 45; }
  else if (mode === 'pen') { shootFrame(dt); story.extras(clock); r = 32; if (pen.done(clock)) { $('#verdict').classList.remove('on'); pen.reset(clock); shootUi(); } }
  else if (mode === 'walk') { walk(dt); r = body.classList.contains('above') ? 135 : 48; }
  else if (mode === 'free') free(dt);
  if (mode === 'home' || (mode === 'free' && world.mood !== 'night')) games.draw(clock); if (mode === 'home' || mode === 'walk' || mode === 'free') life.draw(clock, camera.position, camera); if (mode === 'story' && flat[si].town) life.draw(clock, camera.position, camera, flat[si].town === 2 ? 0 : -1); if (mode === 'story' && flat[si].games) games.draw(clock, flat[si].games);
  crowd.end(); games.end(); world.lampsNear(camera.position);
  const far = Math.min(r * .62, 60), dir = camera.getWorldDirection(v3); if (mode === 'free') world.focus(controls.target.x, controls.target.z, Math.max(50, Math.min(230, camera.position.distanceTo(controls.target) * .75))); else if (r >= 120) world.focus(12, 0, 135); else world.focus(camera.position.x + dir.x * far, camera.position.z + dir.z * far, r);
  if (!draw) return;
  if (!low || shadowTick++ % 2 === 0 || film) renderer.shadowMap.needsUpdate = true;
  if ((mode === 'walk' || mode === 'free') && $('#labels').classList.contains('on')) placeTags(); world.mirror(camera); renderer.render(scene, camera);
}
// Everything is shown once so the graphics card prepares it side by side, before the first picture and not in the middle of a scene.
{ const off = []; scene.traverse(o => { if (!o.visible) { o.visible = true; off.push(o); } }); const ready = renderer.compileAsync(scene, camera); off.forEach(o => { o.visible = false; }); await ready; }
goHome(); step(0);
if (film) window.__film = { setMode, step, crowd, games, life, world, me, renderer, scene, camera, story, start(i = 0) { setMode('story'); ended = false; clock = 0; cues.length = 0; bedNow = null; startShot(i); }, get ended() { return ended; }, get shot() { return si; }, get pen() { return pen; }, get clock() { return clock; }, cues, flat, jump: startShot, set cut(list) { list.forEach(([i, d]) => { flat[i].d = d; }); }, setMode, startSeries, startWalk, setTime, me, Sound };
else {
  let last = performance.now(), slow = 0, n = 0, sum = 0;
  renderer.setAnimationLoop(now => {
    const ms = now - last; last = now; if (document.hidden) return; step(Math.max(0, Math.min(.05, ms / 1000))); sum += Math.min(ms, 200); if (++n === 40) { const a = sum / n; n = sum = 0; slow = a > 30 ? slow + 1 : 0; if (slow > 1 && ratio > .7) { ratio = Math.max(.7, ratio * .82); slow = 0; resize(); } window.__ms = a; }         // eases off on slow machines
  });
  { const c = $('#credit'); $('#toCredit').addEventListener('click', () => c.showModal()); c.addEventListener('click', e => { if (e.target === c) c.close(); }); }
  document.addEventListener('visibilitychange', () => { if (sound && !paused) document.hidden ? sound.ctx.suspend() : sound.ctx.resume(); if (mode === 'free') music(!document.hidden); });
}
if (import.meta.env.DEV) window.__app = { begun, get sound() { return sound; }, Penalty, renderer, scene, camera, world, story, get mode() { return mode; }, get pen() { return pen; }, get shot() { return si; }, get st() { return st; }, me, flat, startShot, controls, life, song, songs, get ratio() { return ratio; } };
