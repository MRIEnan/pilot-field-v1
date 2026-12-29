// Runs one game at a time and gives it what it needs: the classroom or the field, the people, the camera, the buttons.
import * as THREE from 'three';
import { SKIN, POSE, stand, sit, blend } from '../people.js';
import { BN, act } from '../ui/ui.js';
import { LIST, load } from './list.js';
const rnd = s => { const x = Math.sin(s * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); }, D = Math.PI / 180;
export const NAMES = ['সামাদ', 'রাফি', 'আশফাক', 'নয়ন', 'তানভীর', 'সাইফ', 'নাঈম', 'সজীব', 'ওমর', 'রিয়াদ', 'ফাহিম', 'ইমরান', 'জাহিদ', 'মাসুদ', 'রাকিব', 'শাকিল', 'হাসান', 'আরিফ', 'তৌহিদ', 'সোহেল', 'মেহেদী', 'আবির', 'নাবিল', 'রায়হান', 'সাকিব', 'তারেক', 'জুবায়ের', 'ইফতি', 'শুভ', 'অপু', 'বাপ্পি', 'মিরাজ', 'কামাল', 'রনি', 'সুমন', 'লিমন', 'পলাশ', 'রাশেদ', 'আসিফ', 'ফয়সাল', 'তানজিম', 'সিয়াম', 'আদনান', 'মুন্না', 'নিলয়', 'শিহাব', 'ইকবাল', 'জিসান', 'রবিন', 'হৃদয়', 'মামুন', 'সাব্বির', 'নোমান', 'আলামিন', 'রাজিব', 'সালমান', 'অন্তর', 'ইশতিয়াক', 'মাহিন', 'তাসিন', 'রাহাত', 'সাজিদ', 'আনাস'];
export const P = {
  ears: (t, s = 0) => POSE({ aL: [1.33, 2.82, 2.28], aR: [1.33, 2.82, 2.28], lL: [0, .03, 0], lR: [0, .03, 0], nod: .24, arms: [1, 1], grip: [.8, .8], turn: .06 * Math.sin(t * .8 + s) }),
  // Bent double, the arms round behind the knees to the ears.
  cock: (t, s = 0) => POSE({ aL: [.35, .28, 1.5], aR: [.35, .28, 1.5], lL: [1.15, .2, 1.5], lR: [1.15, .2, 1.5], lean: 1.15, nod: .55, arms: [1, 1], grip: [.8, .8], lift: -.02 + .01 * Math.sin(t * 6 + s) }),
  up: (q, k) => ({ ...q, aR: q.aR.map((v, i) => v + ([2.72, .1, .12][i] - v) * k), arms: [q.arms[0], Math.max(q.arms[1], k)] }),
  chat: (t, s, side) => { const q = sit(t, s); q.turn = side * (.95 + .08 * Math.sin(t * 1.9 + s)); q.lean += .07; q.nod = .06 * Math.sin(t * 5.3 + s); q.aR = [.85 + .16 * Math.sin(t * 3.3 + s), .1, 1.45 + .3 * Math.sin(t * 4.1 + s)]; return q; },
};
export function buildPlays(c) {
  const { world, crowd, camera, story, keys, joy, U, renderer } = c, v = new THREE.Vector3(), held = new Set(), fingers = new Map(); let g = null, meta = null, room = null, over = false, live = false, opt = {}, at = 0, asked = 0, aim = null;
  const set = (id, text) => { const el = document.querySelector(`#ui [data-hud="${id}"]`); if (el && el.dataset.t !== text) { el.dataset.t = text; el.textContent = text; el.hidden = !text; } };
  let toned = null; const texts = {}, env = {
    tone: 0,
    THREE, world, crowd, camera, story, keys, joy, held, BN, act, P, NAMES, scene: c.scene, canvas: renderer.domElement, renderer, touch: c.touch, sound: c.play, cut: c.cut, hum: c.hum, record: c.record, bed: c.bed, shootCam: c.shootCam, view: { yaw: 0, pitch: 0 }, get room() { return room; }, get live() { return live && !over; },
    boy: i => boys[i] ??= { skin: SKIN[Math.floor(rnd(i + 300) * 5)], h: .85 + rnd(i + 300.5) * .13, seed: rnd(i + 300.2), ...(i < 4 ? { face: ['samad', 'rafi', 'tuhin', 'nayan'][i] } : {}) },
    // Text on the screen that changes while a finger may be on a button: the button itself is left alone.
    hud(id, text) { text = String(text ?? ''); if (texts[id] === text) return; texts[id] = text; set(id, text); }, pill: id => `<span class="pill" data-hud="${id}" data-t="${texts[id] ?? ''}" ${texts[id] ? '' : 'hidden'}>${texts[id] ?? ''}</span>`, say: (text, who = '') => { env.hud('who', who); env.hud('cap', text); }, tall: () => camera.aspect < 1, cap: () => `<p class="say"><b data-hud="who" ${texts.who ? '' : 'hidden'}>${texts.who ?? ''}</b><span data-hud="cap" ${texts.cap ? '' : 'hidden'}>${texts.cap ?? ''}</span></p>`,
    clock(s) { s = Math.ceil(Math.max(0, s)); return `${BN(Math.floor(s / 60))}:${BN(String(s % 60).padStart(2, '0'))}`; },
    redraw() { if (['play', 'room'].includes(c.ui().id)) c.ui().draw(); },
    // Where a point of the world falls on the screen, or null behind the camera.
    spot(x, y, z) { v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); if (v.z > -.2) return null; v.applyMatrix4(camera.projectionMatrix); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
    // Stick, arrows or WASD as one direction: right and forward.
    move() { let x = joy.x, y = joy.y; const k = (a, b) => keys.has(a) || keys.has(b); if (k('d', 'arrowright')) x++; if (k('a', 'arrowleft')) x--; if (k('w', 'arrowup')) y++; if (k('s', 'arrowdown')) y--; const l = Math.max(1, Math.hypot(x, y)); return [x / l, y / l]; },
    sitting(s, q, who, f = 0) { crowd.draw(who, q, s.x, 300, s.z, f); }, put(who, q, x, z, f, y = 0) { crowd.draw(who, q, x, 300 + y, z, f); },
    eye(x, y, z, yaw, pitch, fov) { const a = yaw * D; if (camera.aspect < 1) { pitch -= .17; y += .3; } c.shootCam([x, 300 + y, z, x + Math.sin(a) * Math.cos(pitch), 300 + y + Math.sin(pitch), z - Math.cos(a) * Math.cos(pitch), fov]); }, cam(a) { if (camera.aspect < 1) a[4] -= .16 * Math.hypot(a[3] - a[0], a[5] - a[2]); c.shootCam([a[0], a[1] + 300, a[2], a[3], a[4] + 300, a[5], a[6]]); },
    finish(o) { if (over) return; over = true; held.clear(); env.say(''); c.log(`${meta.id} ${o.title}`); c.finish(o); },
  }, boys = [];
  async function make(m, o) {
    const no = ++asked, mod = await load(m.id), kind = mod.place ?? 'room'; if (kind === 'room' && !room) room = (await import('./room.js')).buildRoom(c.scene, world.low); if (no !== asked) return null;
    for (const k in texts) texts[k] = ''; Object.assign(env.view, { yaw: 0, pitch: 0 }); meta = m; over = false; at = 0; aim = null; g?.leave?.(); g = mod.default(env, o); room?.show(kind === 'room'); (toned = () => { env.tone++; if (kind === 'room') { world.setMood('morning'); renderer.toneMappingExposure *= 2 ** 1.25; world.sun.intensity *= .9; world.hemi.color.lerp(new THREE.Color(.74, .74, .7), .75); U.hazeA.value.z = 0; room.sky(world.mood); c.bed({ fan: .32, birds: .2 }); } else { world.setMood(mod.mood ?? 'noon'); if (world.mood === 'night') renderer.toneMappingExposure *= 1.6; c.bed(mod.bed ?? { birds: .3 }); } })();
    document.body.classList.toggle('stick', !!g.stick); return g;
  }
  const failed = () => { c.ui().toast('খেলাটা আনা গেল না। Internet দেখে আবার চেষ্টা করুন।'); c.ui().show('games'); };
  const plays = LIST.map(m => { const p = { ...m, get how() { return Array.isArray(m.how) ? m.how : m.how[opt[m.id] ?? m.opts[0][0]]; }, opt: m.opts?.[0][0], choose(k) { opt[m.id] = p.opt = k; }, scenery() { live = false; c.enter(); make(p, p.opt).catch(failed); }, start() { live = false; c.enter(); make(p, p.opt).then(x => { if (!x) return; live = true; x.begin?.(); env.redraw(); }).catch(failed); }, stop() { live = false; held.clear(); }, hit: d => { if (env.live) g?.hit?.(d); }, html: { top: () => live && meta === p ? g?.top?.() ?? '' : '<span class="pill">আসছে…</span>', body: () => live && meta === p ? g?.body?.() ?? '' : '' } }; return p; });
  addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-hold]'); if (b && env.live) { fingers.set(e.pointerId, b.dataset.hold); held.add(b.dataset.hold); b.classList.add('down'); } }); // Lifting one finger lets go only of the button under that finger.
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, e => { if (n === 'blur') { if (e.target !== window) return; fingers.clear(); } else { const k = fingers.get(e.pointerId); if (!k) return; fingers.delete(e.pointerId); if (![...fingers.values()].includes(k)) held.delete(k); } if (!fingers.size) held.clear(); const on = [...fingers.values()]; document.querySelectorAll('.down').forEach(b => { if (!on.includes(b.dataset.hold)) b.classList.remove('down'); }); });
  return { plays, env, tone() { if (g) toned?.(); }, get live() { return live; },
    frame(dt, t) { if (!g) { c.shootCam([-70, 30, 60, 10, 0, -6, 40]); return; } at += dt; if (room?.root.visible) room.turn(t); if (live && !over && aim && dt && g.follow) g.follow(...aim, 1 - Math.exp(-dt * 6)); if (live) g.frame(dt, t); else (g.idle ?? g.frame)(0, t); },
    focus() { if (room?.root.visible) world.focus(0, 6, 9.5, 300); else { const f = g?.focus?.() ?? [10, -5, 45]; world.focus(...f); } },
    leave() { asked++; live = false; g?.leave?.(); g = null; room?.show(false); document.body.classList.remove('stick'); held.clear(); }, get looks() { return g?.look; },
    // A mouse turns the head by itself: freely where one walks ('lock'), towards the pointer where one sits or stands and presses things.
    get gaze() { return !live || over || !g?.gaze ? null : g.cursor ? 'wait' : 'lock'; }, get follows() { return live && !!g?.follow; }, aim(u, v) { aim = u === null ? null : [u, v]; }, away() { if (g?.home && aim) aim = [0, 0]; },
    turn(dx, dy, free) { g?.turn?.(dx, dy, free); }, tap(x, y) { if (env.live) g?.tap?.(x, y); }, key(k) { if (env.live) g?.key?.(k); }, get game() { return g; } };
}
