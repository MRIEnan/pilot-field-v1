// Sir on his Honda after the one who runs away: where he comes from, how he rides, what he calls, and the camera that keeps both in the picture.
import { POSE, stand } from '../people.js';
import { D, cl, turnTo, bear, route } from './run.js';
import { sirOnHonda } from './sir.js'; import { honda } from './honda.js';
import CLIP from './chase.json'; import VOICES from '/voice/chase.mp3?url';
const rnd = (a, b) => a + Math.random() * (b - a), GATE = [-47.6, -23.7]; let before = 0;
// The paved road from the door, past the flag, along the old red building to the main gate.
const ROAD = [[69.2, -54], [65.5, -49.6], [54, -47.6], [43.5, -45.2], [-3, -34.6], [-40, -26.6], GATE, [-54, -23.6]], AT = [0]; for (let i = 1; i < ROAD.length; i++) AT.push(AT[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]));
const onRoad = (x, z) => { let b = [0, 1e9]; for (let i = 1; i < ROAD.length; i++) { const [ax, az] = ROAD[i - 1], dx = ROAD[i][0] - ax, dz = ROAD[i][1] - az, k = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(ax + dx * k - x, az + dz * k - z); if (d < b[1]) b = [AT[i - 1] + (AT[i] - AT[i - 1]) * k, d]; } return b; };
const roadAt = s => { let i = 1; while (i < ROAD.length - 1 && AT[i] < s) i++; const k = cl((s - AT[i - 1]) / (AT[i] - AT[i - 1])); return [ROAD[i - 1][0] + (ROAD[i][0] - ROAD[i - 1][0]) * k, ROAD[i - 1][1] + (ROAD[i][1] - ROAD[i - 1][1]) * k]; };
// Beside the flag, before the building, by the mosque, from behind it, along the field; and for the way round the back also from the college side.
const STARTS = [[62, -47.8], [64.5, -52.4], [66.5, -27], [67, -39], [75.5, -54.6]], BEHIND = [[62, -47.8], [64.5, -52.4], [67, -39], [46, -40], [52, -47.5]];
// What he calls, in the order of the recording.
export const CALLS = { first: ['ওই! দাঁড়াও!', 'এই ছেলে, কোথায় যাচ্ছ?'], run: ['পালাবে না! দাঁড়াও বলছি!', 'ক্লাস ফেলে পালাচ্ছ? থামো!', 'তোমাকে আমি চিনে ফেলেছি!', 'থামো! ভালো হবে না কিন্তু!', 'কাল কিন্তু বাসায় নোটিশ যাবে!'], near: ['ধরে ফেললাম কিন্তু!', 'থামো, থামো বলছি!'], field: ['মাঠে নেমে লাভ নাই, দাঁড়াও!'], pass: ['এদিক-ওদিক করে কতক্ষণ?'], gate: ['Gate পার হবে না, ফিরে এসো!'], got: ['এবার কোথায় যাবে? কান ধরো!'], lost: ['কাল স্কুলে এসো, তখন দেখব!'] }, ORDER = Object.values(CALLS).flat();
const RIDE = POSE({ aL: [1.02, .2, .3], aR: [1.02, .2, .3], lL: [1.2, .2, 1.35], lR: [1.2, .2, 1.35], lean: .3, nod: -.08, grip: [1, 1], seat: .84 });
const POINT = '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 4 38 34 22 27 6 34Z" stroke="#1d1a18" stroke-width="2.5" stroke-linejoin="round"/></svg>';

export function hunter(e, st, back) {
  const { world, crowd } = e, H = honda(), SIR = sirOnHonda(crowd, e.scene), v = new e.THREE.Vector3(), here = new e.THREE.Vector3(), aim = new e.THREE.Vector3(); st.root.add(H.root); H.root.visible = false; e.renderer.compileAsync?.(H.root, e.camera, e.scene).then(() => {}, () => {}); e.record?.('chase', VOICES);
  // Both hands on the grips: the arms are bent little by little until they are there.
  const pose = { ...RIDE, aL: [...RIDE.aL], aR: [...RIDE.aR] }; for (const k of [0, 1]) { const A = k ? pose.aR : pose.aL, to = [k ? .31 : -.31, 1.05, -.385], err = () => { crowd.dry = true; crowd.draw(SIR, pose, 0, 0, .28, 0); crowd.dry = false; const p = crowd.hold(k).at; return Math.hypot(p[0] - to[0], p[1] - to[1], p[2] - to[2]); }; let d = .2, e0 = err(); while (d > .002) { let better = false; for (let j = 0; j < 3; j++) for (const g of [d, -d]) { A[j] += g; const e1 = A[2] < .05 ? 9 : err(); if (e1 < e0 - 1e-5) { e0 = e1; better = true; } else A[j] -= g; } if (!better) d /= 2; } }
  const box = document.createElement('div'); box.id = 'chase'; box.innerHTML = `<div class="shout" hidden>${POINT}<span></span></div><div class="arrow" hidden>${POINT}</div>`; document.body.append(box); const [shoutEl, arrowEl] = box.children;
  const h = { on: false, x: 0, z: 0, f: 0, v: 0, roll: 0, spin: 0, free: 0, tired: 0, set: 0, near: rnd(3.6, 5.4), top: rnd(6.7, 7.6), was: 99, back: 0, side: 1, gap: 99, passes: 0 }; let clock = 0, shout = '', till = 0, next = 0, last = '', cam = null, spot = null, warm = 0, boy = null;
  const wide = (x, z) => x < -44.6 || world.blocked(x, z) || world.blocked(x + .45, z) || world.blocked(x - .45, z) || world.blocked(x, z + .45) || world.blocked(x, z - .45);
  const open = (f, l) => { for (let d = .8; d <= l; d += .7) if (wide(h.x + Math.sin(f * D) * d, h.z - Math.cos(f * D) * d)) return d; return l + 1; };
  // Room for the whole Honda on the straight line there.
  const room = (x, z) => { const d = Math.hypot(x - h.x, z - h.z), n = Math.ceil(d / .4); for (let i = 1; i < n; i++) if (wide(h.x + (x - h.x) * i / n, h.z + (z - h.z) * i / n)) return false; return true; };
  const free = (x, z) => { const d = Math.hypot(x - h.x, z - h.z), n = Math.ceil(d / .5); for (let i = 1; i < n; i++) if (world.blocked(h.x + (x - h.x) * i / n, h.z + (z - h.z) * i / n)) return false; return true; };
  const yell = (k, me) => { const L = CALLS[k].filter(s => s !== last); if (!L.length) return; shout = last = L[Math.floor(Math.random() * L.length)]; const c = CLIP[ORDER.indexOf(shout)], d = Math.hypot(me.x - h.x, me.z - h.z), side = Math.sin((bear(me.x, me.z, h.x, h.z) - me.yaw) * D); e.cut?.('chase', c, side * .6 * cl(d / 4), 1, cl(1.35 / (1 + d * d / 260), .4, 1.3)); till = clock + c[1] + .4; next = till + rnd(.7, 1.9); };
  // He comes from a place that is not in the picture just now, another one every time.
  function come(me) {
    const L = (back ? BEHIND : STARTS).map(([x, z]) => ({ x, z, d: Math.hypot(x - me.x, z - me.z), o: Math.abs(turnTo(me.yaw, bear(me.x, me.z, x, z))), r: Math.abs(turnTo(me.f, bear(me.x, me.z, x, z))) })).filter(s => s.d > 8 && !wide(s.x, s.z)), out = L.filter(s => s.o > 62 && s.r > 62), aft = L.filter(s => s.r > 62), S = (out.length ? out : aft.length ? aft : L.sort((a, b) => b.d - a.d).slice(0, 2)), other = S.filter(s => s.x !== before), q = (other.length ? other : S)[Math.floor(Math.random() * (other.length || S.length))]; before = q.x;
    Object.assign(h, { on: true, x: q.x, z: q.z, f: bear(q.x, q.z, me.x, me.z) + rnd(-20, 20), v: 3 }); yell('first', me);
  }
  // Where he makes for: along the road when the boy keeps to it, straight at him when nothing is in between, else along the way round.
  function target(me, dt, gap, my) {
    const his = onRoad(h.x, h.z), lead = Math.min(1.1, gap / 9), a = me.f * D; if (!back && my[1] < 3.4 && gap > 7.5 && my[0] > his[0] + 3 && his[1] < 9) return roadAt(Math.min(my[0], his[0] + 6));
    if (back ? gap < 3 || room(me.x, me.z) : gap < 6 || free(me.x, me.z)) { h.way = null; return [me.x + Math.sin(a) * me.v * lead * .7, me.z - Math.cos(a) * me.v * lead * .7]; }
    if (!h.way || (h.old -= dt) < 0) { h.way = route(world, h.x, h.z, me.x, me.z) || h.way; h.old = .7; } const w = h.way; if (!w) return [me.x, me.z]; for (let i = Math.min(w.length - 1, 14); i > 0; i--) if ((back ? room : free)(...w[i])) return w[i]; return w[Math.min(1, w.length - 1)];
  }
  function ride(me, dt) {
    const gap = Math.hypot(me.x - h.x, me.z - h.z), my = onRoad(me.x, me.z), grass = !back && my[1] > 6, [tx, tz] = target(me, dt, gap, my), to = bear(h.x, h.z, tx, tz), off = turnTo(h.f, to), dead = Math.abs(turnTo(h.f, bear(h.x, h.z, me.x, me.z)));
    // Having shot past he must turn round first: coming from in front he is slow and wide, so that one can run by him.
    const front = me.v > 1 && Math.abs(turnTo(me.f, h.f)) > 105;
    // Close behind he has made up his mind: he cannot bend his way any more, and shoots past whoever steps aside. On grass he slides further.
    // In the lanes behind the school only on a straight stretch, with somewhere to step aside.
    const ready = !back || h.tired < 3.5 && dead < 16 && Math.abs(turnTo(me.f, h.f)) < 20 && [80, -80].every(o => { const a = (h.f + o) * D; for (let s = .5; s <= 2; s += .5) if (wide(me.x + Math.sin(a) * s, me.z - Math.cos(a) * s)) return false; return true; });
    if (h.free <= 0 && !h.set && !front && gap < h.near + (back ? .7 : 0) && dead < 40 && ready) h.set = back ? 2.6 : 1.5; if (h.set) h.set = Math.max(0, h.set - dt);
    if (h.set && gap > h.was + .01 && dead > 75) { h.set = 0; h.free = rnd(1.1, 1.8) + (grass ? .7 : back ? 1 : 0); h.tired = grass ? 7.5 : back ? 8 : 5; h.near = rnd(3.6, 5.4); if (h.was < 3.4) { h.passes++; h.word = ['পাশ কেটে গেছেন!', 'বাঁচলেন!', 'হুন্ডা সামনে চলে গেছে!'][h.passes % 3]; if (clock > till) yell('pass', me); } } h.was = gap; if (h.free > 0) h.free -= dt; if (h.tired > 0) h.tired -= dt;
    const pace = h.top * (grass ? .94 : 1); let want = h.set || h.free > 0 ? 0 : off, cap = h.set ? 0 : 78, top = h.set || h.free > 0 ? pace + (back ? 1.6 : 2.2) : Math.abs(off) > 55 ? 3 : gap > 13 ? 14 : gap > 9 ? 10.5 : h.tired > 0 ? 6.1 : pace; if (h.set) { want = off; cap = grass ? 8 : back ? 12 : 13; } else if (front && gap < 12) { top = Math.min(top, grass ? 2.8 : 3.6); if (gap < 6) cap = grass ? 34 : 46; } else if (grass && gap < 13 && me.v > 1 && Math.abs(turnTo(me.f, h.f)) > 45) top = Math.min(top, 5.6);   // from the side over the grass: no quicker than the boy
    // Held up behind a building, out of sight: he comes out on the way behind the boy again.
    if (h.held === undefined || Math.hypot(h.x - h.hx, h.z - h.hz) > 1.5) { h.held = 0; h.hx = h.x; h.hz = h.z; } else if ((h.held += dt) > 1.8 && gap > 9 && !free(me.x, me.z)) { const w = back ? route(world, h.x, h.z, me.x, me.z) : null; for (const d of [9, 12, 15, 7]) { const s = Math.max(0, my[0] - d), p = back ? w?.[Math.max(0, w.length - 1 - d)] : roadAt(s), n = back ? w?.[Math.max(0, w.length - d + 1)] : roadAt(s + 2); if (p && n && !wide(...p) && Math.hypot(p[0] - me.x, p[1] - me.z) > 8.5 && Math.abs(turnTo(me.yaw, bear(me.x, me.z, ...p))) > 60) { h.x = p[0]; h.z = p[1]; h.f = bear(p[0], p[1], n[0], n[1]); h.held = undefined; h.back = 0; h.way = null; break; } } }
    // Round whatever stands in the way.
    const see = 1.6 + h.v * .55, f1 = h.f + cl(want, -30, 30); const lane = back && !h.set && h.free <= 0 && room(tx, tz); if (lane) { cap = 170; want = off; top = Math.abs(off) > 60 ? 3.6 : Math.abs(off) > 30 ? Math.min(top, 6.4) : top; if (gap < 4.2) top = Math.min(top, me.v + (gap - 3.2)); }
    // Shot past in a lane: he brakes and stands there until the boy has run by.
    else if (back && (h.set || h.free > 0)) { if (h.free > 0) { want = 0; top = 2; } const see = h.set ? .9 : 1 + h.v * .3; if (open(h.f, see) <= see) { top = 0; h.v *= 1 - Math.min(1, dt * 7); } } else if (open(f1, see) <= see) { let b = null; for (const g of [0, 18, -18, 36, -36, 58, -58, 84, -84, 115, -115]) { const d = open(h.f + g, see + 2), k = Math.min(d, see + 2) * 9 - Math.abs(turnTo(h.f + g, to)) * .25; if (!b || k > b[0]) b = [k, g, d]; } want = b[1] || want; cap = 125; top = Math.min(top, b[2] < 2 ? 1.6 : 4.4); }
    if (h.back > 0) { h.back -= dt; h.f += h.side * 95 * dt; const x = h.x - Math.sin(h.f * D) * 1.3 * dt, z = h.z + Math.cos(h.f * D) * 1.3 * dt; if (!wide(x, z)) { h.x = x; h.z = z; } h.v = 1; return gap; }
    h.v += (top - h.v) * Math.min(1, dt * (top < h.v ? 2.6 : h.set ? 3 : gap > 9 ? 2.2 : 1.3)); const turn = cl(want * 3.2, -cap, cap) * Math.min(1, .25 + h.v / 5); h.f += turn * dt; h.roll += (cl(-turn * h.v * .0011, -.42, .42) - h.roll) * Math.min(1, dt * 6);
    if (!roll(dt)) { h.v = 0; h.stuck = (h.stuck || 0) + dt; if (h.stuck > .15) { h.back = .9; h.side = Math.sign(turnTo(h.f, to)) || 1; h.stuck = 0; h.set = 0; } } else h.stuck = 0; return gap;
  }
  const roll = dt => { const x = h.x + Math.sin(h.f * D) * h.v * dt, z = h.z - Math.cos(h.f * D) * h.v * dt; if (wide(x, z)) return false; h.x = x; h.z = z; h.spin += h.v * dt / .31; return true; };
  const behind = me => bear(me.x, me.z, h.x, h.z);
  return { h, come, yell,
    // One step of the hunt. True when he has caught the boy.
    step(me, dt) { clock += dt; h.word = ''; h.gap = ride(me, dt); if (clock > next && clock > till) yell(!back && me.x < -26 && Math.random() < .6 ? 'gate' : h.gap < 5.5 ? 'near' : !back && onRoad(me.x, me.z)[1] > 6 && Math.random() < .5 ? 'field' : 'run', me); if (back && h.free > 0) return false; return h.gap < (Math.abs(turnTo(me.f, h.f)) > 105 && me.v > 1 ? 1 : onRoad(me.x, me.z)[1] > 6 && !back ? 1.2 : back ? 1.25 : 1.35) && Math.abs(turnTo(h.f, bear(h.x, h.z, me.x, me.z))) < 62 || h.gap < .8; },
    over(me, held) { h.v = held ? 0 : h.v; h.roll = 0; h.set = h.free = 0; e.hum?.(0, 0); till = 0; last = ''; yell(held ? 'got' : 'lost', me); till = clock + 3; },
    coast(dt, held) { clock += dt; if (held) return; h.v *= 1 - Math.min(1, dt * 2.2); if (!roll(dt)) h.v = 0; },
    hush() { e.hum?.(0, 0); till = 0; }, gone() { Object.assign(h, { on: false, set: 0, free: 0, tired: 0, back: 0, was: 99, gap: 99, v: 0, held: undefined, way: null }); till = 0; e.hum?.(0, 0); },
    danger: () => h.set > 0 && h.gap < 5,
    // Drawn a few times below the floor at the start, so that his first appearance does not halt the picture.
    draw(me, t, on) { H.root.visible = h.on || warm < 4; if (!h.on) { if (warm++ < 4) { const c = e.camera.position; H.root.position.set(c.x, c.y - 9, c.z); for (const d of [7, 25, 60]) crowd.draw(SIR, pose, c.x, c.y - d, c.z, 0); } return; } const y = world.ground(h.x, h.z), f = h.f * D; H.root.position.set(h.x, y, h.z); H.root.rotation.set(0, -f, 0); H.root.rotateZ(h.roll); H.wheels.forEach(w => { w.rotation.x = -h.spin; }); crowd.draw(SIR, pose, h.x - Math.sin(f) * .28, y, h.z + Math.cos(f) * .28, h.f); if (on) e.hum?.(h.v, .16 / (1 + h.gap * h.gap / 70)); },
    // Behind the boy; with the Honda after him it goes back and up until both are in the picture.
    shoot(me, dt, caught) {
      const tall = e.camera.aspect < 1, y = world.ground(me.x, me.z); let p, q, fov = tall ? 66 : 56;
      if (caught) { const mx = (me.x + h.x) / 2, mz = (me.z + h.z) / 2; if (!spot) { const b = bear(h.x, h.z, me.x, me.z), R = tall ? 5 : 4.2; for (const o of [66, -66, 95, -95, 40, -40, 125, -125, 180, 0]) { let r = 0; const a = (b + o) * D; while (r < R && !world.blocked(mx + Math.sin(a) * (r + .5), mz - Math.cos(a) * (r + .5))) r += .25; if (!spot || r > spot[1] + .5) spot = [a, r]; if (r >= R) break; } } p = [mx + Math.sin(spot[0]) * spot[1], y + 1.9, mz - Math.cos(spot[0]) * spot[1]]; q = [mx, y + (tall ? .7 : 1), mz]; fov = tall ? 62 : 46; }
      else {
        const a = me.yaw * D, to = turnTo(me.yaw + 180, behind(me)), rear = Math.abs(to), gap = Math.hypot(me.x - h.x, me.z - h.z), k = h.on && rear < 75 ? cl((17 - gap) / 5) * cl((75 - rear) / 25) : 0, far = 4.7 + k * Math.max(0, Math.min(back ? 2.4 : 8.2, gap * Math.cos(rear * D) + 3.6 - 4.7)) + (tall ? 1 : 0), c = cam ??= {}; c.r = (c.r ?? far) + (far - (c.r ?? far)) * Math.min(1, dt * 3.4);
        // How far back there is room at a turn of so many degrees. Half a metre is kept from the wall.
        const clear = o => { const b = a + o * D; for (let s = .6; s <= c.r + .5; s += .25) if (world.blocked(me.x - Math.sin(b) * s, me.z + Math.cos(b) * s)) return Math.max(.5, s - .5); return c.r; };
        // A little to one side, so that Sir does not hide the boy; a wall close behind sends it further to the open side.
        const side = c.side ??= 1, shift = 7 * k; let want = -side * shift, room = clear(want); if (room < Math.min(c.r, 3.4)) for (const o of [0, -7, 7, -16, 16, -28, 28, -42, 42]) { const q = clear(o); if (q > room + (Math.abs(o - (c.turn ?? 0)) < 8 ? .2 : .7)) { room = q; want = o; if (q >= Math.min(c.r, 3.4)) break; } }
        if (shift > 3 && want * side > 0) c.side = -side; c.turn = (c.turn ?? 0) + cl((want - (c.turn ?? 0)) * Math.min(1, dt * 5), -80 * dt, 80 * dt); let d = Math.max(1.6, clear(c.turn)); c.d = (c.d ?? d) + (d - (c.d ?? d)) * Math.min(1, dt * (d < c.d ? 8 : 2.2)); d = c.d;
        // Where there is hardly room it rises over him instead.
        const A = a + c.turn * D, up = cl((2.6 - d) / 1), on = 2.6 * (1 - up * .8) * (1 - cl(Math.abs(c.turn) / 90)); p = [me.x - Math.sin(A) * d, y + 1.75 + d * .16 + up * .7 - cl(me.pitch, -.6, .15) * 2.4, me.z + Math.cos(A) * d]; q = [me.x + Math.sin(a) * on, y + (tall ? .75 : 1.05), me.z - Math.cos(a) * on];
      }
      // Eased as seen from the boy, so that running does not make it lag into something.
      cam ??= {}; const w = caught ? 'c' : 'r', s = cam.at === w ? Math.min(1, dt * 14) : 1, o = [me.x, y, me.z]; cam.at = w; here.lerp(v.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]), s); aim.lerp(v.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]), s); e.shootCam([o[0] + here.x, o[1] + here.y, o[2] + here.z, o[0] + aim.x, o[1] + aim.y, o[2] + aim.z, fov]);
    }, fresh() { cam = null; },
    // His words over him, or at the edge of the picture with a pointer to where he is.
    marks(on, me) { boy = me; e.camera.updateMatrixWorld(); const y = h.on ? world.ground(h.x, h.z) : 0, cry = h.on && clock < till; if (cry) { const b = shoutEl.lastElementChild; if (b.textContent !== shout) b.textContent = shout; } mark(shoutEl, y + 2.45, cry, false); mark(arrowEl, y + 1.6, on && h.on && !cry, true); arrowEl.classList.toggle('near', h.gap < 6); },
    hide() { shoutEl.hidden = arrowEl.hidden = true; }, end() { box.remove(); e.hum?.(0, 0); } };
  function mark(el, y, on, only) {
    if (!on) { el.hidden = true; return; } const w = innerWidth, H_ = innerHeight; v.set(h.x, y, h.z).applyMatrix4(e.camera.matrixWorldInverse); const back = v.z > -.3, dx = v.x, dz = v.z; v.applyMatrix4(e.camera.projectionMatrix); let a = v.x, b = v.y; const inside = !back && Math.abs(a) < .94 && b > -.9; if (only && inside) { el.hidden = true; return; } el.hidden = false; let turn = 0;
    if (!inside && !back && b < -.9 && Math.abs(a) < 1) { b = -.5; turn = Math.PI; } else if (!inside) { const k = Math.atan2(dx, -dz); turn = k; a = cl(Math.sin(k) * 1.6, -1, 1); b = Math.abs(k) > 2 ? -.3 : 0; if (Math.abs(k) > 2.6) { b = -.5; a = Math.sin(k); } }
    // In the picture his words stand beside him, on the side away from the boy.
    let px = (a + 1) / 2 * w; if (inside && !only && boy) { v.set(boy.x, y - 1, boy.z).project(e.camera); px += (v.x > a ? -1 : 1) * (el.offsetWidth / 2 + cl(300 / Math.max(3, -dz), 16, 70)); }
    // From outside the picture on a narrow screen: above the boy's head, never over him.
    if (!inside && !only && w < 700 && H_ > w) b = Math.max(b, .36);
    const m = Math.max(44, el.offsetWidth / 2 + 8); el.style.transform = `translate(${cl(px, m, w - m)}px,${cl((1 - b) / 2 * H_, Math.min(130, H_ * .3), H_ - 90)}px) translate(-50%,-50%)`; el.firstElementChild.style.transform = inside ? '' : `rotate(${turn}rad)`; el.classList.toggle('in', inside);
  }
}
