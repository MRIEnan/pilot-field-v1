// The old classroom, after the photographs: a low beamed ceiling, green fans, white barred windows, rows of long dark benches,
// a blackboard between dark panels with a clock over it, a tube light and a green plank door. It stands by itself, far above the town.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress } from '../world.js';
export const Y = 300, WX = 4.7, DZ = 12.6, TOP = 3.35, COLS = [-3.05, 0, 3.05], ROWS7 = Array.from({ length: 7 }, (_, i) => 3.7 + i * 1.24), SITS = [-.68, 0, .68];
// Every place on the benches: x, z, its row, its bench and its number from the front left.
const ALL = ROWS7.flatMap((z, r) => COLS.flatMap((c, k) => SITS.map((s, i) => ({ x: c + s, z, r, k, i, n: r * 9 + k * 3 + i }))));
export const SEATS = ALL;
const rnd = s => { const x = Math.sin(s * 71.3 + 2.9) * 43758.5453; return x - Math.floor(x); };
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const plaster = () => canvas(1024, 512, (g, w, h) => {
  g.fillStyle = '#dcdccf'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd(i) < .5 ? '120,118,100' : '250,250,240'},${.03 + .05 * rnd(i + 1)})`; g.beginPath(); g.ellipse(rnd(i + 2) * w, rnd(i + 3) * h, 6 + 60 * rnd(i + 4), 4 + 26 * rnd(i + 5), rnd(i) * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = rnd(i + 40) * w, y = h - rnd(i + 41) * h * .4; g.fillStyle = ['#cfcebf', '#d3d0be', '#c4c1b0'][i % 3]; g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k * .7) * (4 + 40 * rnd(i * 9 + k)), y + Math.sin(k * .7) * (2 + 9 * rnd(i * 7 + k))); g.fill(); }
  const l = g.createLinearGradient(0, h * .66, 0, h); l.addColorStop(0, 'rgba(110,104,84,0)'); l.addColorStop(1, 'rgba(96,90,70,.45)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
});
const NAMES = [['ব্যাচ ১০', '#9c2f2a'], ['রাজু', '#2d2d2f'], ['Pilot FC', '#2b4c86'], ['শাওন', '#9c2f2a'], ['বিপ্লব', '#2d2d2f'], ['রুম ৭', '#33664a'], ['তুষার + ক্রিকেট', '#2d2d2f'], ['জয়', '#9c2f2a']];
const names = () => canvas(1024, 256, (g, w, h) => { g.clearRect(0, 0, w, h); NAMES.forEach(([t, c], i) => { g.save(); g.translate(70 + (i % 4) * 250 + rnd(i) * 40, 80 + (i >> 2) * 110 + rnd(i + 5) * 20); g.rotate((rnd(i + 2) - .5) * .3); g.globalAlpha = .72; g.fillStyle = c; g.font = `${600} ${38 + rnd(i + 3) * 24}px "Anek Bangla Variable"`; g.fillText(t, 0, 0); g.restore(); }); });
const wood = () => canvas(512, 256, (g, w, h) => { g.fillStyle = '#5b3f2a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${rnd(i) < .6 ? '30,18,10' : '150,110,74'},${.05 + .12 * rnd(i + 1)})`; g.fillRect(rnd(i + 2) * w - 90, rnd(i + 3) * h, 60 + 300 * rnd(i + 4), 1 + 2 * rnd(i + 5)); } g.strokeStyle = 'rgba(20,12,8,.55)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); const x = rnd(i + 60) * w, y = rnd(i + 61) * h; g.moveTo(x, y); g.lineTo(x + 20 * rnd(i), y + 18 * (rnd(i + 1) - .5)); g.lineTo(x + 34 * rnd(i + 2), y); g.stroke(); } });
const floor = () => canvas(512, 512, (g, w, h) => { g.fillStyle = '#8b9294'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd(i) < .5 ? '60,64,66' : '190,192,186'},${.03 + .05 * rnd(i + 1)})`; g.beginPath(); g.ellipse(rnd(i + 2) * w, rnd(i + 3) * h, 3 + 40 * rnd(i + 4), 2 + 18 * rnd(i + 5), rnd(i) * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(50,52,54,.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); let x = rnd(i + 9) * w, y = rnd(i + 8) * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) g.lineTo(x += 30 * (rnd(i * 8 + k) - .3), y += 30 * (rnd(i * 5 + k) - .4)); g.stroke(); } });
const outside = () => canvas(512, 256, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#e4eef2'); s.addColorStop(.5, '#dfe6d6'); s.addColorStop(1, '#a9b77f'); g.fillStyle = s; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.fillStyle = ['rgba(84,122,58,.35)', 'rgba(126,160,82,.35)', 'rgba(56,92,46,.3)'][i % 3]; g.beginPath(); g.arc(rnd(i) * w, h * (.36 + .6 * rnd(i + 1)), 6 + 20 * rnd(i + 2), 0, 7); g.fill(); } });

// two: the long class of the administrative building, with both doors on the verandah side and six rows.
export function buildRoom(scene, low, two = false) {
  const ROWS = two ? ROWS7.slice(0, 6) : ROWS7, SEATS = two ? ALL.filter(s => s.r < 6) : ALL;
  const root = new THREE.Group(); root.position.y = Y; root.visible = false; scene.add(root);
  const parts = {}, put = (m, g) => (parts[m] ??= []).push(g);
  // A box from corner to corner; the picture on it is laid in metres so nothing stretches.
  const box = (m, x0, x1, y0, y1, z0, z1, per = 2) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)) > .5, b = Math.abs(n.getY(i)) > .5; u.setXY(i, (a ? p.getZ(i) : p.getX(i)) / per, (b ? p.getZ(i) : p.getY(i)) / (m === 'wall' ? TOP : per)); } put(m, g); return g; };
  const M = {
    wall: { map: plaster() }, wood: { map: wood() }, floor: { map: floor() }, lime: { color: '#d6d6cc' }, ceil: { color: '#d9d9d0', emissive: '#6d6c62' }, white: { color: '#e6e8e6' }, green: { color: '#2f6b4c' }, fan: { color: '#2f8a63' }, dark: { color: '#2a2f2c' }, iron: { color: '#565c60' }, khata: { color: '#ecebe2' }, books: { color: '#7c3b34' }, blue: { color: '#38577f' },
  };
  box('floor', -WX, WX, -.1, 0, 0, DZ, 3); box('ceil', -WX - .3, WX + .3, TOP, TOP + .2, -.4, DZ + .4);
  for (const z of [3.2, 6.4, 9.6]) box('lime', -WX, WX, TOP - .34, TOP, z - .14, z + .14);
  // Side walls with four barred windows each; the green door stands front right.
  const win = [2.5, 5.2, 7.9, 10.6], w = .78, lo = 1.02, hi = 2.42;
  for (const s of [-1, 1]) {
    const a = s < 0 ? -WX - .2 : WX, b = a + .2, W = two ? s < 0 ? [5.2, 7.9] : win : s > 0 ? win.slice(1) : win, cut = two && s < 0 ? [[.9, 1.95, 0, 2.2], ...W.map(z => [z - w, z + w, lo, hi]), [10.65, 11.7, 0, 2.2]] : !two && s > 0 ? [[.9, 1.95, 0, 2.2], ...W.map(z => [z - w, z + w, lo, hi])] : W.map(z => [z - w, z + w, lo, hi]); let z = -.3;
    for (const [z0, z1, y0, y1] of cut) { box('wall', a, b, 0, TOP, z, z0, 6); if (y0 > 0) box('wall', a, b, 0, y0, z0, z1, 6); box('wall', a, b, y1, TOP, z0, z1, 6); z = z1; } box('wall', a, b, 0, TOP, z, DZ + .3, 6);
    for (const q of W) { const x = (a + b) / 2; box('white', x - .05, x + .05, lo, lo + .05, q - w, q + w); box('white', x - .05, x + .05, hi - .05, hi, q - w, q + w); for (const e of [q - w, q - .025, q + w - .05]) box('white', x - .05, x + .05, lo, hi, e, e + .05); for (let i = 1; i < 9; i++) { const y = lo + (hi - lo) * i / 9; box('white', x - .012, x + .012, y - .008, y + .008, q - w, q + w); } box('lime', a - (s < 0 ? 0 : .06), b + (s < 0 ? .06 : 0), lo - .06, lo, q - w - .06, q + w + .06);
      for (const d of [-1, 1]) box('green', s * (WX + .22), s * (WX + .22) + .03, lo, hi, d < 0 ? q - w - .72 : q + w, d < 0 ? q - w : q + w + .72); }
  }
  if (two) for (const z0 of [1.98, 9.6]) { for (let i = 0; i < 7; i++) box('green', -WX + .02, -WX + .05, .02, 2.16, z0 + i * .148, z0 + i * .148 + .14); for (const y of [.4, 1.7]) box('green', -WX + .05, -WX + .08, y, y + .12, z0, z0 + 1.02); }
  else { for (let i = 0; i < 7; i++) box('green', WX - .02 - .03, WX - .02, .02, 2.16, 1.98 + i * .148, 1.98 + i * .148 + .14); for (const y of [.4, 1.7]) box('green', WX - .08, WX - .05, y, y + .12, 1.98, 3); }
  box('wall', -WX - .3, WX + .3, 0, TOP, -.3, 0, 6); box('wall', -WX - .3, WX + .3, 0, TOP, DZ, DZ + .3, 6);
  // Blackboard, the dark panels beside it, chalk ledge, clock, tube light, switch board.
  for (const s of [-1, 1]) box('dark', s < 0 ? -2.95 : 1.85, s < 0 ? -1.85 : 2.95, .95, 2.3, .01, .05); box('wood', -1.86, 1.86, .9, .95, .01, .13); box('wood', -1.86, 1.86, 2.3, 2.35, .01, .07);
  const tube = new THREE.Mesh(new THREE.BoxGeometry(1.2, .05, .05), new THREE.MeshBasicMaterial({ color: '#fbfdf4' })); tube.position.set(-2.4, 2.82, .1); root.add(tube); box('white', -3.05, -1.75, 2.85, 2.92, 0, .06); box('wood', 3.5, 3.85, 1.3, 1.62, 0, .05);
  // Teacher's table and chair.
  box('wood', 1.5, 2.95, .74, .79, 1.15, 1.85); for (const x of [1.55, 2.84]) for (const z of [1.2, 1.74]) box('wood', x, x + .06, 0, .74, z, z + .06); box('wood', 1.55, 2.9, .4, .74, 1.8, 1.83);
  box('wood', 2, 2.45, .43, .47, .45, .88); for (const x of [2, 2.4]) { box('wood', x, x + .05, 0, .98, .45, .5); box('wood', x, x + .05, 0, .43, .83, .88); } box('wood', 2, 2.45, .72, .94, .45, .48); box('books', 2.45, 2.72, .79, .85, 1.35, 1.7);
  // Long benches: the desk in front, the seat behind.
  for (const z of ROWS) for (const x of COLS) { box('wood', x - 1.05, x + 1.05, .7, .74, z - .74, z - .38, 1.3); box('wood', x - 1, x + 1, .4, .7, z - .73, z - .7, 1.3); box('wood', x - 1, x + 1, .5, .53, z - .68, z - .42, 1.3); box('wood', x - 1.05, x + 1.05, .38, .42, z - .1, z + .2, 1.3);
    for (const q of [-.95, .95]) { for (const [u, h] of [[-.7, .7], [-.43, .7], [-.06, .38], [.16, .38]]) box('wood', x + q - .03, x + q + .03, 0, h, z + u - .025, z + u + .025); box('wood', x + q - .03, x + q + .03, .08, .13, z - .7, z + .16); } }
  for (const s of SEATS) { const r = rnd(s.n); if (r > .2) { const g = new THREE.BoxGeometry(.19, .012, .25).rotateY((r - .5) * .7).translate(s.x + (r - .5) * .1, .748, s.z - .55); put(r > .82 ? 'blue' : 'khata', g); } }
  for (const [k, list] of Object.entries(parts)) { const m = new THREE.Mesh(mergeGeometries(list), dress(new THREE.MeshLambertMaterial(M[k]))); m.castShadow = m.receiveShadow = true; root.add(m); parts[k] = m; }
  // Outside the windows: morning trees, out of focus.
  const view = new THREE.MeshBasicMaterial({ map: (() => { const t = outside(); t.repeat.x = 3; return t; })(), side: THREE.DoubleSide }); for (const s of two ? [] : [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(80, 9), view); p.position.set(s * 9, 1.6, 6); p.rotation.y = Math.PI / 2; root.add(p); }
  const wn = names(); for (const [x, z, ry] of [[-WX + .012, 6.5, Math.PI / 2], [WX - .012, 7.6, -Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(8.6, .82), dress(new THREE.MeshLambertMaterial({ map: wn, transparent: true, depthWrite: false }))); p.position.set(x, 2.76, z); p.rotation.y = ry; root.add(p); }
  // Fans: three green blades on a rod.
  const fans = [[-2.2, 4.8], [2.2, 4.8], [-2.2, 9], [2.2, 9]].map(([x, z]) => { const g = [new THREE.CylinderGeometry(.13, .15, .13, 14), new THREE.CylinderGeometry(.014, .014, .5, 6).translate(0, .3, 0), ...[0, 1, 2].map(i => new THREE.BoxGeometry(.56, .012, .15).translate(.42, 0, 0).rotateX(.12).rotateY(i * 2.0944))], m = new THREE.Mesh(mergeGeometries(g), dress(new THREE.MeshLambertMaterial(M.fan))); m.position.set(x, TOP - .5, z); m.castShadow = true; root.add(m); return m; });
  // The board can be written on; the clock on the wall tells the game's time.
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 372; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 4;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.344), dress(new THREE.MeshLambertMaterial({ map: bt }))); board.position.set(0, 1.625, .03); board.receiveShadow = true; root.add(board);
  const cc = document.createElement('canvas'); cc.width = cc.height = 128; const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; const clock = new THREE.Mesh(new THREE.CircleGeometry(.19, 28), dress(new THREE.MeshLambertMaterial({ map: ct }))); clock.position.set(0, 2.72, .03); root.add(clock);
  let said = '', told = -1, kept = null; const room = {
    root, board, wood: parts.wood.material,
    // What the windows show at the chosen hour; at night the room is lit by its own tubes.
    sky(m) { view.color.set({ noon: '#ffffff', match: '#ffe6c0', dusk: '#b0664e', night: '#070a14' }[m] ?? '#ffffff'); },
    write(title, list = [], side = '', rows = 4) { const k = title + list.join() + side + rows; if (k === said) return; said = k; kept = null; const [gap, size] = rows > 4 ? [46, 50] : [63, 58]; const g = bc.getContext('2d'), w = 1024, h = 372; g.globalAlpha = 1; g.fillStyle = '#1d2422'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) { const x = rnd(i + 3) * w, y = rnd(i + 5) * h; g.strokeStyle = `rgba(226,232,226,${.012 + .03 * rnd(i)})`; g.lineWidth = 14 + 40 * rnd(i + 9); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 220 * (rnd(i + 7) - .3), y + 60 * (rnd(i + 8) - .5)); g.stroke(); }   // where the duster went over it
      const chalk = (t, x, y, f, al) => { g.font = f; g.textAlign = al; g.fillStyle = '#f0efe6'; g.globalAlpha = .93; g.fillText(t, x, y); g.globalAlpha = .28; g.fillText(t, x + 1.2, y + .8); g.globalAlpha = 1; };
      g.textBaseline = 'alphabetic'; chalk(title, w / 2, 82, '74px "Tiro Bangla"', 'center'); list.forEach((t, i) => chalk(t, 60 + 320 * Math.floor(i / rows), (rows > 4 ? 170 : 162) + gap * (i % rows), size + 'px "Tiro Bangla"', 'left')); chalk(side, w - 30, 40, '30px "Tiro Bangla"', 'right'); bt.needsUpdate = true; },
    // One name being written in place i of five rows: where the chalk runs, in metres on the wall, and how far along it is.
    trace(i, text) {
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), x0 = 60 + 320 * Math.floor(i / 5), y0 = 170 + 46 * (i % 5); c.width = 330; c.height = 90; g.font = '50px "Tiro Bangla"'; g.fillStyle = '#fff'; g.fillText(text, 4, 60); const w = Math.min(320, Math.ceil(g.measureText(text).width) + 6), d = g.getImageData(0, 0, 330, 90).data, pts = [];
      for (let x = 4, up = true; x < w; x += 5.5, up = !up) { let a = 99, b = -1; for (let y = 0; y < 90; y++) for (const q of [-2, 0, 2]) if (d[(y * 330 + Math.round(x) + q) * 4 + 3] > 90) { a = Math.min(a, y); b = Math.max(b, y); } if (b < 0) continue; pts.push([x0 + x - 4, y0 - 60 + (up ? a + 2 : b - 2)]); }
      if (!pts.length) pts.push([x0, y0]); return { i, text, w, x0, y0, pts, at: k => { const q = Math.min(.9999, Math.max(0, k)) * (pts.length - 1), n = Math.floor(q), f = q - n, e = f * f * (3 - 2 * f), a = pts[n], b = pts[Math.min(pts.length - 1, n + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * e]; } };
    },
    wall: ([x, y]) => [x / 1024 * 3.7 - 1.85, 1.625 + 1.344 / 2 - y / 372 * 1.344],
    ink(tr, k) { const g = bc.getContext('2d'); if (!kept) { kept = document.createElement('canvas'); kept.width = 1024; kept.height = 372; kept.getContext('2d').drawImage(bc, 0, 0); } g.globalAlpha = 1; g.drawImage(kept, 0, 0); g.save(); g.beginPath(); g.rect(tr.x0 - 10, tr.y0 - 62, 10 + (k >= 1 ? tr.w + 20 : tr.at(k)[0] - tr.x0 + 3), 92); g.clip(); g.font = '50px "Tiro Bangla"'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f0efe6'; g.globalAlpha = .93; g.fillText(tr.text, tr.x0, tr.y0); g.globalAlpha = .28; g.fillText(tr.text, tr.x0 + 1.2, tr.y0 + .8); g.restore(); bt.needsUpdate = true; said = ''; if (k >= 1) kept = null; },
    time(min) { min = Math.floor(min); if (min === told) return; told = min; const g = cc.getContext('2d'); g.fillStyle = '#23262a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f7f6ef'; g.beginPath(); g.arc(64, 64, 57, 0, 7); g.fill(); g.strokeStyle = '#23262a'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48); g.lineTo(64 + Math.sin(a) * 54, 64 - Math.cos(a) * 54); g.stroke(); } for (const [a, l, w] of [[min / 720 * 6.2832, 27, 6], [min / 60 * 6.2832, 42, 4]]) { g.lineWidth = w; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(a) * l, 64 - Math.cos(a) * l); g.stroke(); } ct.needsUpdate = true; },
    show(on) { root.visible = on; if (!on) room.books(true); }, books(on) { parts.khata.visible = parts.blue.visible = on; }, turn(t) { fans.forEach((f, i) => { f.rotation.y = t * 9 + i; }); },
    // Where one can stand: between the benches, the walls and the teacher's table.
    free(x, z, r = .2) { if (Math.abs(x) > WX - r || z < .3 + r || z > DZ - r) return false; if (x > 1.45 - r && x < 3 + r && z > .4 - r && z < 1.88 + r) return false; for (const q of ROWS) for (const c of COLS) if (Math.abs(x - c) < 1.05 + r && z > q - .74 - r * .6 && z < q + .22 + r * .6) return false; return true; },
  };
  room.write('আমার বিদ্যালয়', [], 'নবম শ্রেণি'); room.time(615); return room;
}
