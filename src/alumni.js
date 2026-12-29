// Four alumni boards for the middle of the field, each holding a whole batch of 500 and more. Metres; x right, y up, z towards the reader.
import { pub } from './pub.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress } from './world.js';
import { school } from './schools.js';
// The school whose batch is up: its name and colour. Only Pilot's own crest is drawn; the others get an open book.
let WHO = school();
const badge = (g, x, y, h, ink, paper) => WHO.id === 'pilot' ? crest(g, x, y, h, ink, paper) : book(g, x, y, h, ink, paper);
export function book(g, x, y, h, ink = '#1a1a1a', paper = '#fff') { const w = h * .76, a = w / 2, b = h / 2; g.save(); g.translate(x + a, y + b); g.fillStyle = paper; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = ink; g.lineWidth = h * .02; g.stroke(); g.lineWidth = h * .008; g.beginPath(); g.ellipse(0, 0, a * .88, b * .9, 0, 0, Math.PI * 2); g.stroke(); g.lineWidth = h * .022; g.lineJoin = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, b * .3); g.quadraticCurveTo(s * a * .3, b * .1, s * a * .62, b * .22); g.lineTo(s * a * .62, -b * .28); g.quadraticCurveTo(s * a * .3, -b * .4, 0, -b * .2); g.closePath(); g.stroke(); for (const k of [.02, .16]) { g.beginPath(); g.moveTo(s * a * .12, -b * .1 + b * k); g.quadraticCurveTo(s * a * .3, -b * .22 + b * k, s * a * .5, -b * .14 + b * k); g.stroke(); } } g.restore(); }

const BN = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), TAU = Math.PI * 2;
export const MID = [15, -11], TURN = .18;   // square to the old red building
const seed = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const RISE = { value: 0 };

// ---- pictures
export function portrait(g, x, y, w, h, p) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (p.img) { const k = Math.max(w / p.img.width, h / p.img.height); g.drawImage(p.img, x + (w - p.img.width * k) / 2, y + (h - p.img.height * k) / 2, p.img.width * k, p.img.height * k); g.restore(); return; }
  // Someone of another school without a photograph: a plain outline in that school's colour, not Pilot's uniform.
  const from = school(p.school || WHO.id); if (from.id !== 'pilot') { g.fillStyle = '#e9e2d2'; g.fillRect(x, y, w, h); g.globalAlpha = .2; g.fillStyle = from.ink; g.fillRect(x, y, w, h); g.globalAlpha = .62; const s = Math.min(w, h) / 200, X = x + w / 2, Y = y + h; g.beginPath(); g.ellipse(X, Y - 118 * s, 37 * s, 44 * s, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(X, Y + 8 * s, 80 * s, 72 * s, 0, 0, TAU); g.fill(); g.restore(); return; }
  const bg = g.createLinearGradient(x, y, x, y + h); bg.addColorStop(0, ['#8fb0c4', '#c9b48c', '#a9bb96', '#c79a86'][p.i % 4]); bg.addColorStop(1, '#e9e1cf'); g.fillStyle = bg; g.fillRect(x, y, w, h);
  const s = Math.min(w, h * .92) / 200, X = x + w / 2, Y = y + h - 205 * s, el = (a, b, c, d, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(X + a * s, Y + b * s, c * s, d * s, 0, 0, TAU); g.fill(); }, skin = ['#a06a47', '#8d5b3c', '#b27a54', '#7a4b31'][p.i * 3 % 4];
  g.fillStyle = '#f4f3ee'; g.beginPath(); g.moveTo(X - 92 * s, y + h); g.quadraticCurveTo(X - 90 * s, Y + 146 * s, X - 34 * s, Y + 134 * s); g.lineTo(X + 34 * s, Y + 134 * s); g.quadraticCurveTo(X + 90 * s, Y + 146 * s, X + 92 * s, y + h); g.fill();
  g.fillStyle = '#7d2230'; for (const k of [-1, 1]) { g.save(); g.translate(X + k * 62 * s, Y + 150 * s); g.rotate(k * .3); g.fillRect(-24 * s, -7 * s, 48 * s, 15 * s); g.fillStyle = '#f4f3ee'; g.fillRect(-24 * s, -2 * s, 48 * s, 2.5 * s); g.fillStyle = '#7d2230'; g.restore(); }
  g.fillStyle = skin; g.fillRect(X - 17 * s, Y + 100 * s, 34 * s, 40 * s); g.fillStyle = 'rgba(40,15,5,.22)'; g.fillRect(X - 17 * s, Y + 112 * s, 34 * s, 12 * s);
  g.fillStyle = '#dedcd4'; g.beginPath(); g.moveTo(X - 26 * s, Y + 130 * s); g.lineTo(X, Y + 160 * s); g.lineTo(X + 26 * s, Y + 130 * s); g.lineTo(X + 34 * s, Y + 148 * s); g.lineTo(X, Y + 176 * s); g.lineTo(X - 34 * s, Y + 148 * s); g.fill();
  el(0, 62, 47, 54, '#17110d'); el(-43, 78, 7, 12, skin); el(43, 78, 7, 12, skin); el(0, 76, 41, 48, skin);
  g.fillStyle = '#17110d'; g.beginPath(); g.moveTo(X - 45 * s, Y + 66 * s); g.quadraticCurveTo(X - 46 * s, Y + 8 * s, X, Y + 8 * s); g.quadraticCurveTo(X + 48 * s, Y + 8 * s, X + 45 * s, Y + 66 * s); g.quadraticCurveTo(X + 34 * s, Y + (p.i % 2 ? 38 : 46) * s, X + 6 * s, Y + 44 * s); g.quadraticCurveTo(X - 30 * s, Y + (p.i % 2 ? 48 : 36) * s, X - 45 * s, Y + 66 * s); g.fill();
  for (const k of [-16, 16]) { el(k, 78, 5.5, 3.6, '#f6efe6'); el(k, 78, 3.2, 3.4, '#1c120c'); g.fillStyle = '#17110d'; g.fillRect(X + (k - 9) * s, Y + 66 * s, 18 * s, 3.6 * s); }
  g.strokeStyle = 'rgba(60,20,10,.6)'; g.lineWidth = 2.6 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y + 82 * s); g.lineTo(X + 4 * s, Y + 93 * s); g.lineTo(X - 2 * s, Y + 94 * s); g.stroke(); g.beginPath(); g.arc(X, Y + 98 * s, 13 * s, .5, 2.64); g.stroke();
  g.restore();
}
function fit(g, text, w, size, font, weight = 400) { do g.font = `${weight} ${size}px ${font}`; while (g.measureText(text).width > w && --size > 14); return size; }
function lines(g, text, w, max) { const out = ['']; for (const word of String(text).split(/\s+/)) { const t = (out.at(-1) + ' ' + word).trim(); if (g.measureText(t).width > w && out.at(-1)) { if (out.length === max) { out[max - 1] += '…'; break; } out.push(word); } else out[out.length - 1] = t; } return out; }
const HEAD = '"Tiro Bangla", serif', TEXT = '"Anek Bangla Variable", "Nirmala UI", sans-serif';
// One picture for each person in one sheet. Few people: large cards with the note and the crest; many: small ones.
export const MOST = 580, ASP = 1.256, GRID = { value: new THREE.Vector4(1, 1, 1, 1) };
const seg = l => [...new Intl.Segmenter('bn', { granularity: 'grapheme' }).segment(l)].map(s => s.segment);
function sheet(list, q) {
  const n = Math.max(1, list.length), cols = Math.min(26, Math.ceil(Math.sqrt(n * 1.25))), rows = Math.ceil(n / cols), w = Math.min(560, Math.floor(4056 / cols * q)), h = Math.round(w * ASP), c = document.createElement('canvas'); c.width = cols * w; c.height = rows * h; GRID.value.set(1 / cols, 1 / rows, cols, rows);
  const g = c.getContext('2d'); g.textAlign = 'center'; const rich = n <= 60, m = w * .04;
  list.forEach((p, i) => { const x = i % cols * w, y = Math.floor(i / cols) * h; g.fillStyle = p.me ? '#ffe9a8' : '#f7f0df'; g.fillRect(x, y, w, h); const ph = rich ? h * .6 : h * .64; portrait(g, x + m, y + m, w - m * 2, ph, p); g.fillStyle = '#0c0a09';
    if (rich) { let f = fit(g, p.name, w - m * 3, Math.round(w * .125), TEXT, 750); g.fillText(p.name, x + w / 2, y + h * .755); g.fillStyle = '#4a3a30'; g.font = `600 ${Math.round(w * .06)}px ${TEXT}`; if (n <= 24) lines(g, p.note, w - m * 3, 1).forEach(l => g.fillText(l, x + w / 2, y + h * .83)); g.fillStyle = WHO.ink; g.fillRect(x, y + h * .885, w, h * .115 + 1); g.fillStyle = '#fff'; g.font = `600 ${Math.round(w * .085)}px ${TEXT}`; g.fillText('ব্যাচ ' + BN(p.batch), x + w / 2, y + h * .967); if (n <= 24) { const k = w * .17; badge(g, x + m * 1.8, y + m * 1.8, k * 1.25); } }
    else { const [u, ...v] = p.name.split(' '), F = Math.round(w * .16); [u, v.join(' ')].filter(Boolean).forEach((l, k, A) => { fit(g, l, w - m * 2, F, TEXT, 700); if (g.measureText(l).width > w - m * 2) { const S = seg(l); while (S.length > 1 && g.measureText(S.join('') + '…').width > w - m * 2) S.pop(); l = S.join('').trim() + '…'; } g.fillText(l, x + w / 2, y + (A.length > 1 ? h * (.81 + k * .14) : h * .87)); }); } });
  return tex(c);
}
// The school's crest, drawn after the picture the user gave: oval, motto, flame, open book, FGPHS, 1886.
export function crest(g, x, y, h, ink = '#1a1a1a', paper = '#fff') {
  const w = h * .76, a = w / 2, b = h / 2; g.save(); g.translate(x + a, y + b); g.fillStyle = paper; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, TAU); g.fill(); g.strokeStyle = ink; g.lineWidth = h * .014; g.stroke(); g.lineWidth = h * .009; const A = a * .72, B = b * .75; g.beginPath(); g.ellipse(0, 0, A, B, 0, 0, TAU); g.stroke();
  const T = 'ENTER TO LEARN GO FORTH TO SERVE'; g.fillStyle = ink; g.font = `800 ${h * .078}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const e = a * .86, f = b * .875, pts = []; let L = 0; for (let i = 0; i <= 400; i++) { const t = Math.PI * (1.08 - 1.16 * 1) - 0, u = -Math.PI * 1.16 + i / 400 * Math.PI * 1.32; const X = Math.cos(u) * e, Y = Math.sin(u) * f; if (i) L += Math.hypot(X - pts[i - 1][0], Y - pts[i - 1][1]); pts.push([X, Y, L, u]); }
  [...T].forEach((ch, i) => { const at = L * (i + .5) / T.length, p = pts.find(q => q[2] >= at); g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(f * Math.cos(p[3]), -e * Math.sin(p[3]))); g.fillText(ch, 0, 0); g.restore(); });
  g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(0, -B * .86); g.bezierCurveTo(A * .34, -B * .5, A * .2, -B * .2, 0, -B * .2); g.bezierCurveTo(-A * .2, -B * .2, -A * .34, -B * .5, 0, -B * .86); g.fill(); g.fillStyle = '#ffd9b0'; g.beginPath(); g.ellipse(0, -B * .34, A * .07, B * .1, 0, 0, TAU); g.fill();
  g.strokeStyle = '#2e7d5b'; g.lineWidth = h * .012; for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const o = k * B * .075; g.beginPath(); g.moveTo(0, B * .06 - o); g.lineTo(s * A * .74, -B * .16 - o); g.stroke(); } for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * A * .74, -B * .16); g.lineTo(s * A * .74, -B * .46); g.stroke(); }
  g.fillStyle = '#d9682b'; g.font = `800 ${h * .125}px Arial, sans-serif`; g.fillText('FGPHS', 0, B * .22); g.fillStyle = ink; g.fillRect(-A * .8, B * .37, A * 1.6, h * .008); g.font = `800 ${h * .135}px Arial, sans-serif`; g.fillText('1886', 0, B * .58); g.restore();
}
export function plate(p) { const w = 480, h = 620, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#f5eedd'; g.fillRect(0, 0, w, h); g.fillStyle = WHO.ink; g.fillRect(0, h - 84, w, 84); portrait(g, 24, 24, w - 48, h * .54, p); g.textAlign = 'center'; g.fillStyle = '#0c0a09'; fit(g, p.name, w - 30, 62, TEXT, 750); g.fillText(p.name, w / 2, h * .54 + 88); g.fillStyle = '#3f3027'; g.font = `600 30px ${TEXT}`; lines(g, p.note, w - 40, 2).forEach((l, i) => g.fillText(l, w / 2, h * .54 + 134 + i * 36)); g.fillStyle = '#fff'; g.font = `600 46px ${TEXT}`; g.fillText('ব্যাচ ' + BN(p.batch), w / 2, h - 27); return c; }
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
// A painted sign that can be written again when the batch changes.
function sign(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = tex(c); t.userData = { write(b) { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h, b); t.needsUpdate = true; } }; return t; }

// ---- materials: the campus's own walls and weather
const file = n => { const t = new THREE.TextureLoader().load(pub(`tex/${n}.webp`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const fixed = m => { const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = s => { f(s); s.uniforms.rise = RISE; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float rise;').replaceAll('- vW.y )', '- vW.y + rise )'); }; m.customProgramCacheKey = () => 'rise' + k; return m; };   // the pattern travels up with the wall
const lit = [], face = (map, o = {}) => { const m = dress(new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0, ...o })); lit.push(m); return m; };
// Every card in one draw: each instance shows its own corner of the sheet.
function cardMat() {
  const m = face(new THREE.Texture()), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.uniforms.uGrid = GRID; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell;\nuniform vec4 uGrid;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = vEmissiveMapUv = ( aCell + vec2( uv.x, uv.y ) ) * uGrid.xy;`); }; m.customProgramCacheKey = () => 'cards2'; return m;
}

export function buildAlumni(world, scene) {
  const plain = (color, o) => dress(new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }));
  const M = {
    brick: fixed(dress(new THREE.MeshLambertMaterial({ map: file('w_brick'), color: '#a5402b', flatShading: true }), { lay: [2, 1.1, 0, .85], wall: 1.1 })),
    white: fixed(dress(new THREE.MeshLambertMaterial({ color: '#e6dfcf', flatShading: true }), { lay: [0, 2.4, .5, .4] })),
    stone: fixed(dress(new THREE.MeshLambertMaterial({ color: '#b9b1a2', flatShading: true }), { lay: [3, 2.6, .9, .8] })),
    green: plain('#24453a'), maroon: plain('#7f2c20'), wood: plain('#6b3d20'), pale: plain('#f3f0e4'), pink: plain('#e7a6a0'), string: plain('#d9cba6'), petal: plain('#d63a20', { side: THREE.DoubleSide }), bulb: plain('#ffe6b0', { emissive: '#ffc766', emissiveIntensity: 0 }),
  };
  const root = new THREE.Group(), cards = cardMat(), signs = [], all = [], Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0); root.position.set(MID[0], .1, MID[1]); root.rotation.y = TURN; scene.add(root);
  const written = (w, h, draw) => { const t = sign(w, h, draw); signs.push(t); return t; };
  const head = (line, ink, bg) => written(2048, 256, (g, w, h, b) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = WHO.ink; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, h - 24); } g.textAlign = 'center'; g.fillStyle = ink; const t = `${typeof line === 'function' ? line() : line}, ব্যাচ ${BN(b.year)}`; if (bg) for (const k of [90, w - 250]) badge(g, k, 24, 208); fit(g, t, w - (bg ? 560 : 90), 128, HEAD); g.fillText(t, w / 2, 138); g.fillStyle = bg ? WHO.ink : '#f2d777'; g.font = `600 62px ${TEXT}`; g.fillText(`${BN(b.total ?? b.list.length)} জন`, w / 2, 218); });

  // The best grid for n cards in a space: the largest card that still fits, the last row centred.
  const best = (n, w, h, cap = 9, gap = .075) => { let o = { s: 0 }; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(w / (c + (c - 1) * gap), h / (r * ASP + (r - 1) * gap), cap); if (s > o.s + 1e-6) o = { s, c, r }; } return o; };
  const grid = (n, { s, c, r }, gap = .075) => Array.from({ length: n }, (_, i) => { const q = Math.floor(i / c), m = q === r - 1 ? n - q * c : c; return [(i % c - (m - 1) / 2) * s * (1 + gap), ((r - 1) / 2 - q) * s * (ASP + gap)]; });
  const share = (n, k) => { const a = Array(k).fill(Math.floor(n / k)); for (let i = 0; i < n % k; i++) a[i]++; return a; };
  // The number of bays whose arches come out fullest.
  const snug = (n, lo, hi) => { let o = [0, lo]; for (let b = lo; b <= hi; b++) { const m = Math.ceil(n / b / 2), G = best(m, 2.36, 3.72, 2.3), q = n / b / 2 * G.s * G.s * ASP / (2.36 * 3.72); if (q > o[0]) o = [q, b]; } return o[1]; };
  // How large each design is for n people.
  const PLAN = {
    arch: n => n <= 5 ? { bays: n < 4 ? 3 : 5, floors: 1 } : n <= 12 ? { bays: Math.ceil(n / 2), floors: 2 } : { bays: snug(n, ...(n <= 30 ? [4, 6] : n <= 60 ? [5, 7] : n <= 150 ? [6, 8] : n <= 300 ? [8, 9] : [10, 10])), floors: 2 },
    chalk: n => { const k = Math.min(1, Math.log(Math.max(1, n)) / Math.log(500)); return { W: 9 + 13.6 * k, H: 6 + 5.7 * k }; },
    ring: n => ({ k: n <= 3 ? 3 : n <= 11 ? n : n <= 60 ? 5 : n <= 150 ? 7 : n <= 300 ? 9 : 11 }),
    tree: n => ({ size: n <= 2 ? 2.4 : n <= 6 ? 2 : n <= 16 ? 1.4 : n <= 45 ? 1 : n <= 110 ? .8 : n <= 260 ? .62 : .5 }),
  }, BUILD = {}, built = {};
  // One crest panel for a place that stays free.
  const free = () => written(420, 640, (g, w, h) => { g.fillStyle = '#24453a'; g.fillRect(0, 0, w, h); badge(g, w / 2 - 137, 40, 360, '#14251d', '#f5eedd'); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f5eedd'; g.font = `600 44px ${TEXT}`; g.fillText('আপনার জায়গা', w / 2, 480); g.fillText('এখানে', w / 2, 536); });
  function design(id, depth, build) { all.push({ id }); BUILD[id] = (n, year) => {
    signs.length = 0; const g = new THREE.Group(), pile = new Map(), cells = []; root.add(g);
    const add = (geo, mat, x = 0, y = 0, z = 0, turn = 0, at = null) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(A.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, turn), S.set(1, 1, 1))); if (at) geo.applyMatrix4(at); pile.set(mat, [...(pile.get(mat) || []), geo]); };
    const box = (w, h, d, mat, x, y, z, turn, at) => add(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, turn, at);
    const show = (w, h, map, x, y, z, turn = 0, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face(map, o)); m.position.set(x, y, z); m.rotation.y = turn; m.receiveShadow = true; g.add(m); return m; };
    const d = { id, g, cells, depth, n, size: .5, tick: null }; build({ g, add, box, show, d, n, plan: PLAN[id](n), cell: (...c) => cells.push(c) }); d.h = d.size * ASP;
    for (const [mat, L] of pile) { const m = new THREE.Mesh(mergeGeometries(L.map(q => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; })), mat); m.castShadow = mat !== M.string && mat !== M.bulb && mat !== M.petal; m.receiveShadow = true; g.add(m); }
    const geo = new THREE.PlaneGeometry(1, ASP); geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2));
    const m = d.mesh = new THREE.InstancedMesh(geo, cards, MOST); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3).fill(1), 3); m.receiveShadow = true; m.castShadow = id === 'tree'; m.frustumCulled = false; g.add(m); d.signs = signs.slice(); return d;
  }; }

  // 1. The old red building: as many bays and floors as the batch needs, the cards of an arch as large as the arch lets them.
  design('arch', 13, ({ add, box, show, cell, d, n, plan }) => {
    const { bays, floors } = plan, step = 3.3, r = 1.3, F = 4.95, W = bays * step + 1, H = floors * F + .2, k = bays * floors, wall = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]].map(q => new THREE.Vector2(...q)));
    // Few people: some arches keep the crest, spread evenly; many: everyone shared out equally.
    let each = share(n, k); if (n <= 5) each = { 0: [0, 0, 0], 1: [0, 1, 0], 2: [1, 0, 1], 3: [1, 1, 1], 4: [1, 1, 0, 1, 1], 5: [1, 1, 1, 1, 1] }[n]; const most = Math.max(1, ...each), G = best(most, 2.36, most < 3 ? 3.05 : 3.72, 2.3); d.size = G.s;
    for (let q = 0; q < k; q++) { const f = floors - 1 - Math.floor(q / bays), i = q % bays, x = (i - (bays - 1) / 2) * step, y0 = .5 + f * F, sp = y0 + 3.1, h = new THREE.Path(); h.moveTo(x - r, y0); h.lineTo(x - r, sp); h.absarc(x, sp, r, Math.PI, 0, true); h.lineTo(x + r, y0); h.closePath(); wall.holes.push(h);
      const ring = new THREE.Shape(); ring.absarc(0, 0, r + .22, Math.PI, 0, true); ring.lineTo(r, 0); ring.absarc(0, 0, r, 0, Math.PI, false); ring.closePath(); add(new THREE.ExtrudeGeometry(ring, { depth: 1.12, bevelEnabled: false, curveSegments: 12 }), M.white, x, sp, -.56); box(.3, .42, 1.22, M.white, x, sp + r - .1, 0); for (const s of [-1, 1]) box(.38, .14, 1.2, M.white, x + s * (r + .1), sp - .14, 0);
      box(r * 2 + .1, 3.1 + r - .1, .12, M.green, x, y0 - .02, .1); const m = each[q], cy = y0 + (most < 3 ? 1.72 : 2.02);
      if (!m) show(1.86, 2.83, free(), x, y0 + 1.75, .2); else for (const [u, v] of grid(m, m === most ? G : { ...best(m, 2.36, most < 3 ? 3.05 : 3.72, G.s) })) cell(x + u, cy + v, .2, 0); }
    add(new THREE.ExtrudeGeometry(wall, { depth: 1, bevelEnabled: false, curveSegments: 12 }), M.brick, 0, 0, -.5);
    box(W + 1.6, .22, 4.6, M.stone, 0, 0, .8); box(W + .4, .5, 1.3, M.stone, 0, 0, 0); if (floors > 1) box(W + .3, .24, 1.3, M.white, 0, F + .12, 0); box(W + .5, .28, 1.45, M.white, 0, H, 0); box(W + .1, .45, .9, M.brick, 0, H + .28, 0); box(W + .4, .14, 1.15, M.white, 0, H + .73, 0);
    for (const s of [-1, 1]) for (let y = .5, j = 0; y < H - .4; y += .7, j++) box(j % 2 ? .44 : .62, .35, 1.12, M.white, s * (W / 2 - (j % 2 ? .16 : .25)), y, 0);
    const sw = Math.min(14.1, W * .86), sh = sw / 8; box(sw + .3, sh + .2, .3, M.white, 0, H + .87, 0); show(sw, sh, head(() => WHO.id === 'pilot' ? 'পাইলটিয়ান' : WHO.name, '#0c0a09', '#f5eedd'), 0, H + .97 + sh / 2, .16); d.span = [W + 1.4, H + 1.1 + sh];
  });

  // 2. The blackboard: the frame grows with the batch, and what stays free is chalk drawing.
  design('chalk', 15, ({ add, box, show, cell, d, n, plan }) => {
    const { W, H } = plan, y0 = 1.15, r = seed(9), px = 100, few = n <= 2, side = few ? W * .27 : 0; box(W, H, .16, M.green, 0, y0, -.1);
    const G = best(Math.max(1, n), W - 1 - side * 2, H - 2.25, 2.35); d.size = G.s;
    show(W, H, written(Math.round(W * px), Math.round(H * px), (g, w, h) => { const r = seed(5); g.fillStyle = '#213a31'; g.fillRect(0, 0, w, h); for (let i = 0; i < w / 15; i++) { g.strokeStyle = `rgba(222,232,220,${.012 + r() * .03})`; g.lineWidth = 30 + r() * 90; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 150, y - 60 + r() * 120, x + 260 + r() * 320, y - 40 + r() * 80); g.stroke(); }
      const c = '#dfe7dc'; g.strokeStyle = c; g.fillStyle = c; g.lineCap = 'round'; g.lineWidth = 4;
      if (few) { badge(g, w * .055, h * .36, h * .42, '#dfe7dc', '#213a31'); const X = w * .77, Y = h * .74, k = w * .2; g.strokeRect(X, Y - k * .5, k, k * .5); g.lineWidth = 1.5; for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(X + k * i / 9, Y - k * .5); g.lineTo(X + k * i / 9, Y); g.stroke(); if (i < 5) { g.beginPath(); g.moveTo(X, Y - k * .5 * i / 5); g.lineTo(X + k, Y - k * .5 * i / 5); g.stroke(); } } g.lineWidth = 4; g.beginPath(); g.arc(X + k * .2, Y + 34, 22, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(X - 20, Y + 60); g.lineTo(X + k + 10, Y + 60); g.stroke(); g.textAlign = 'center'; g.font = `400 ${Math.round(w * .036)}px ${HEAD}`; g.fillText('বাকিরা কোথায়?', X + k / 2, Y - k * .5 - 34); } }), 0, y0 + H / 2, 0);
    const tw = Math.min(11.6, W * .74); show(tw, tw / 8, head(() => WHO.id === 'pilot' ? 'আজ উপস্থিত' : WHO.name, '#f3f1e6', null), 0, y0 + H - .25 - tw / 16, .02, 0, { transparent: true, depthWrite: false });
    const f = W * .36; for (const s of [-1, 1]) { box(.34, H + .6, .36, M.wood, s * (W / 2 + .17), y0 - .3, 0); box(.4, y0 + .3, .4, M.wood, s * f, 0, 0); box(.6, .2, 4, M.wood, s * f, 0, -1.2); const leg = new THREE.BoxGeometry(.36, H * .63, .34); leg.rotateX(.42); add(leg, M.wood, s * f, H * .29, -1.75); }
    box(W + .68, .34, .36, M.wood, 0, y0 + H, 0); box(W + .68, .3, .36, M.wood, 0, y0 - .3, 0); box(W - 1, .1, .7, M.wood, 0, y0 - .08, .35); for (let i = 0; i < 8; i++) { const c = new THREE.CylinderGeometry(.06, .06, .5, 8); c.rotateZ(Math.PI / 2); add(c, i % 4 ? M.pale : M.pink, (r() - .5) * W * .6, y0 + .08, .42 + r() * .14, r() * 3); } box(1.1, .24, .4, M.wood, f, y0 + .02, .42);
    const cy = y0 + .28 + (H - 2.0) / 2; for (const [u, v] of grid(n, G)) cell(u, cy + v, .03, 0); d.span = [W + 1, H + 1.7];
  });

  // 3. A half ring of pillars: three for the first ones, eleven for five hundred.
  design('ring', 10, ({ add, box, show, cell, d, n, plan }) => {
    const K = plan.k, R = 11.8, disc = (r, h, m) => add(new THREE.CylinderGeometry(r, r, h, 72), m, 0, h / 2, 2); disc(12.7, .12, M.stone); disc(9.4, .14, M.maroon); disc(9.1, .16, M.stone); disc(2.6, .18, M.maroon); disc(2.4, .2, M.white); let from = 0;
    const each = n === 1 ? [0, 1, 0] : n === 2 ? [1, 0, 1] : share(n, K), most = Math.max(1, ...each), G = best(most, 3.06, most < 2 ? 3.5 : 5.1, 2.7), top = most < 2 ? 3.9 : 5.4; d.size = G.s;
    for (let i = 0; i < K; i++) {
      const a = (i - (K - 1) / 2) * .308, at = new THREE.Matrix4().makeRotationY(-a).setPosition(Math.sin(a) * R, .1, 2 - Math.cos(a) * R), slab = (w, h, d, m, y, z) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, Math.PI, false); s.closePath(); add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 }), m, 0, y, z, 0, at); };
      slab(1.74, top, .5, M.brick, .3, -.25); slab(1.6, top - .1, .07, M.white, .4, .25); box(3.7, .34, 1.1, M.stone, 0, 0, 0, 0, at); add(new THREE.SphereGeometry(.14, 10, 8), M.bulb, 0, top + 2.2, 0, 0, at);
      const nx = -Math.sin(a), nz = Math.cos(a), b0 = Math.sin(a) * R, b1 = 2 - Math.cos(a) * R, i0 = from, m = each[i]; from += m;
      show(2.1, 1.05, written(480, 240, (g, w, h, b) => { const L = b.list.slice(i0, i0 + m), k = p => seg(p.name)[0]; g.fillStyle = '#e6dfcf'; g.fillRect(0, 0, w, h); if (most < 2) { badge(g, w / 2 - 91, 0, 240); return; } g.textAlign = 'center'; g.fillStyle = WHO.ink; g.font = `400 112px ${HEAD}`; const x = k(L[0]), y = k(L.at(-1)); g.fillText(x === y ? x : x + ' – ' + y, w / 2, 120); g.fillStyle = '#3f3027'; g.font = `600 44px ${TEXT}`; g.fillText(`${BN(m)} জন`, w / 2, 196); }), b0 + nx * .34, top + .8, b1 + nz * .34, -a);
      const cy = .45 + top / 2 + .05; if (!m) show(2.3, 3.5, free(), b0 + nx * .34, cy, b1 + nz * .34, -a); else for (const [u, v] of grid(m, m === most ? G : best(m, 3.06, most < 2 ? 3.5 : 5.1, G.s))) cell(b0 + nx * .35 + Math.cos(a) * u, cy + v, b1 + nz * .35 + Math.sin(a) * u, -a);
    }
    d.span = [Math.max(11, 2 * R * Math.sin(Math.min(1.5, K * .154)) + 2), top + 2.6]; d.back2 = 6; d.arc = K * .154;
  });

  // 4. The krishnachura: large frames on the near boughs for a few, a whole crown of strings for all.
  design('tree', 24, ({ g, add, d, cell, n, plan }) => {
    const kids = world.root.children, li = kids.findIndex(o => o.isInstancedMesh && o.geometry.attributes.position.count === 1248), leaf = kids[li], k = 1.95, wide = 1.22, tall = .84;
    for (const [o, turn, s] of [[kids[li - 1], 0, 1], [leaf, 0, 1], [leaf, 2.2, .97], [leaf, 4.1, .93]]) { const w = o === kids[li - 1] ? 1 : wide, m = new THREE.InstancedMesh(o.geometry, o.material, 1); m.setMatrixAt(0, new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(k * s * w, k * s * tall, k * s * w))); m.castShadow = turn === 0; m.frustumCulled = false; m.userData.keep = 1; g.add(m); }
    const pos = leaf.geometry.attributes.position, r = seed(77), N = world.low ? 4200 : 9000, F = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.085, 0), plain('#ffffff'), N), m4 = new THREE.Matrix4(), c = new THREE.Color(); let top = 0, low = 99; for (let i = 0; i < pos.count; i++) { top = Math.max(top, pos.getY(i)); low = Math.min(low, pos.getY(i)); }
    for (let i = 0; i < N; i++) { let j; do j = Math.floor(r() * pos.count); while (pos.getY(j) < low + (top - low) * (.1 + r() * .35)); const s = .6 + r() * 1.3; m4.makeRotationFromEuler(new THREE.Euler(r() * 6, r() * 6, 0)).scale(new THREE.Vector3(s * 1.5, s * .7, s * 1.5)).setPosition(pos.getX(j) * k * wide * 1.02 + (r() - .5) * .3, pos.getY(j) * k * tall * 1.015 + r() * .12, pos.getZ(j) * k * wide * 1.02 + (r() - .5) * .3); F.setMatrixAt(i, m4); F.setColorAt(i, c.set(['#d8301c', '#e8491f', '#c4221a', '#f06a2a'][Math.floor(r() * 4)])); } F.castShadow = false; F.frustumCulled = false; g.add(F);
    add(new THREE.CylinderGeometry(2.7, 2.8, .62, 40), M.brick, 0, .31, 0); add(new THREE.CylinderGeometry(2.92, 2.92, .13, 40), M.white, 0, .68, 0); add(new THREE.CylinderGeometry(9.4, 9.4, .1, 64), M.stone, 0, .05, 0);
    for (let i = 0; i < 160; i++) { const a = r() * TAU, q = 3.1 + r() * 9, b = new THREE.PlaneGeometry(.17, .17); b.rotateX(-1.4); add(b, M.petal, Math.sin(a) * q, .13, Math.cos(a) * q, r() * 6); }
    const { size } = plan, gap = size * .16, drop = size * ASP + gap, per = Math.max(1, Math.min(5, Math.floor(4.2 / drop))), need = Math.ceil(n / per), front = a => Math.abs(Math.atan2(Math.sin(a + .3), Math.cos(a + .3))); d.size = size;
    // Rings from the outside in; for a few people only the near side of the outermost.
    let S = [], room = 0; for (const R of [8.7, 7.3, 5.9, 4.5]) { const m = Math.max(3, Math.floor(TAU * R / (size * 1.36))); for (let i = 0; i < m; i++) S.push([R, -.3 + ((i + (m % 2 ? 0 : .5)) - Math.floor(m / 2)) / m * TAU]); room += m; if (n > 60 ? room >= need * 1.0 : room >= need) break; }
    if (need < S.length) S.sort((a, b) => front(a[1]) - front(b[1])), S = S.slice(0, need); S.sort((a, b) => b[0] - a[0] || a[1] - b[1]); const each = share(n, S.length);
    // An even few would sit off centre: turn them so that their middle faces you.
    if (n <= 45) { const mid = S.reduce((q, [, a]) => q + Math.atan2(Math.sin(a + .3), Math.cos(a + .3)), 0) / S.length; S.forEach(q => q[1] -= mid); }
    S.forEach(([R, a], i) => { const x = Math.sin(a) * R, z = Math.cos(a) * R, len = each[i] * drop, y = (size > .9 ? 1.5 + ((i * 2) % 3) * .28 : 1.55 + ((i * 5) % 9) / 9 * .9), t0 = y + len; add(new THREE.BoxGeometry(.016 + size * .012, 9.4 - y, .016), M.string, x, (9.4 + y) / 2, z); add(new THREE.SphereGeometry(.07 + size * .03, 6, 5), M.bulb, x, t0 + .12, z); for (let j = 0; j < each[i]; j++) cell(x + Math.sin(a) * .02, t0 - drop / 2 - j * drop, z + Math.cos(a) * .02, a + (((i * 7 + j * 3) % 5) - 2) * (size > .9 ? .05 : .09)); });
    const back = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, ASP), M.string, MOST); back.frustumCulled = false; g.add(back); d.back = back; const flip = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -.012); d.after = (i, m) => back.setMatrixAt(i, m4.multiplyMatrices(m, flip)); d.sway = true; d.span = n <= 2 ? [9, 6.6] : n <= 6 ? [13, 7.6] : [21, 13]; const far = Math.max(...S.map(q => front(q[1]))); d.arc = n <= 2 ? .3 : far > 2.6 ? 2.6 : Math.max(.3, far * .55); d.back2 = -8; d.yaw = -.3;
  });

  // ---- the cards of the batch that is up
  let now = null, k = 0, want = null, batch = null, next = null, turn = 1, held = -1, dirty = true; const still = matchMedia('(prefers-reduced-motion: reduce)').matches, m = new THREE.Matrix4(), big = new THREE.Mesh(new THREE.PlaneGeometry(.96, 1.24), face(new THREE.Texture(), { transparent: false })); big.castShadow = false; big.visible = false; root.add(big);
  const pop = q => q <= 0 ? .001 : q >= 1 ? 1 : Math.max(.001, 1 + 1.9 * (q - 1) ** 3 + .9 * (q - 1) ** 2);
  // While one card is open, whatever hangs between it and the reader steps aside.
  const aside = c => { if (held < 0) return false; const h = now.cells[held], x = Math.sin(h[3]), z = Math.cos(h[3]), a = c[0] - h[0], b = c[2] - h[2], f = a * x + b * z; return c !== h && f > .12 && f < 4.5 && Math.abs(a * z - b * x) < 1.9 && Math.abs(c[1] - h[1]) < 1.9; };
  function lay(t) { const d = now, n = batch.list.length, up = still ? 1 : (k - .5) / .5; d.mesh.count = n; if (d.back) d.back.count = n; for (let i = 0; i < n; i++) { const c = d.cells[i], f = i / n; let s = pop(Math.min((up - f * .55) / .4, turn < .5 ? 1 - (turn * 2 - f * .5) / .5 : ((turn - .5) * 2 - f * .5) / .5)); Q.setFromAxisAngle(UP, c[3] + (d.sway && !still && held < 0 ? .16 * Math.sin(t * .9 + c[0] * 2 + c[1]) : 0)); if (aside(c)) s = .001; m.compose(V.set(c[0], c[1], c[2]), Q, S.setScalar(s * d.size)); d.mesh.setMatrixAt(i, m); d.after?.(i, m); } d.mesh.instanceMatrix.needsUpdate = true; d.mesh.boundingSphere = null; if (d.back) d.back.instanceMatrix.needsUpdate = true; }
  const drop = d => { root.remove(d.g); d.g.traverse(o => { if (!o.geometry || o.userData.keep) return; o.geometry.dispose(); if (o.material !== cards && !Object.values(M).includes(o.material)) { o.material.map?.dispose(); o.material.dispose(); const i = lit.indexOf(o.material); if (i >= 0) lit.splice(i, 1); } }); };
  // A batch and the building made for it.
  function put(b) { batch = b; WHO = school(b.school); const own = WHO.id === 'pilot'; M.brick.color.set(own ? '#a5402b' : WHO.ink).multiplyScalar(own ? 1 : 1.5); M.maroon.color.set(own ? '#7f2c20' : WHO.ink); cards.map.dispose(); cards.map = cards.emissiveMap = sheet(b.list, world.low ? .6 : 1); cards.needsUpdate = true; }
  function make(id) { const d = BUILD[id](batch.list.length), at = d.mesh.geometry.attributes.aCell, { z, w } = GRID.value; for (let i = 0; i < batch.list.length; i++) at.setXY(i, i % z, w - 1 - Math.floor(i / z)); for (const s of d.signs) s.userData.write(batch); api.mood(tone); return d; }
  let tone = 'match';
  const api = {
    root, all, PLAN, get now() { return now; }, get up() { return !!want; }, get k() { return k; }, get batch() { return next || batch; }, get still() { return !next && turn >= 1 && k >= 1; },
    show(id) { want = all.find(d => d.id === id) || null; }, hide() { want = null; },
    fill(b) { if (!batch || !now) { next = null; put(b); } else next = b; },
    // The same people again, now with their photographs: only the sheet of cards is drawn anew.
    paint(b) { if (next) { next = b; return; } if (!batch || b.list.length !== batch.list.length) return api.fill(b); put(b); },
    // Leaves the found names bright and dims the rest.
    find(set) { for (const d of now ? [now] : []) { const c = d.mesh.instanceColor; for (let i = 0; i < MOST; i++) { const v = !set || set.has(i) ? 1 : .16; c.setXYZ(i, v, v, v); } c.needsUpdate = true; } },
    // The open card is lit a little, to be readable in the shade of the tower too.
    hold(i) { held = i; dirty = true; if (now?.id === 'tree') now.g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && (o.material === M.string || o.material === M.bulb)) o.visible = i < 0; }); if (i < 0) { big.visible = false; return null; } const c = now.cells[i], n = [Math.sin(c[3]), Math.cos(c[3])]; big.material.map?.dispose(); big.material.map = big.material.emissiveMap = tex(plate(batch.list[i])); big.material.needsUpdate = true; big.material.emissiveIntensity = Math.max(now.id === 'tree' ? .42 : .34, big.material.emissiveIntensity); const f = now.id === 'arch' ? .7 : .3; big.scale.setScalar(Math.max(1, now.size * 1.12)); big.position.set(c[0] + n[0] * f, c[1], c[2] + n[1] * f); big.rotation.y = c[3]; const ry = now.g.rotation.y; if (ry) { big.position.applyAxisAngle(UP, ry); big.rotation.y += ry; } big.visible = true; return big; },
    mood(id) { tone = id; const v = { night: .2, dusk: .12 }[id] ?? 0; for (const m of lit) m.emissiveIntensity = v; M.bulb.emissiveIntensity = id === 'night' ? 3 : id === 'dusk' ? 1.6 : 0; },
    // The board that is up goes down before the next one comes; a new batch folds the old cards away first.
    step(dt, t) {
      const k0 = k, t0 = turn; if (now && (next || now.id !== want?.id)) { k -= dt / (still ? .01 : .6); if (k <= 0) { k = 0; drop(now); now = null; if (next) { put(next); next = null; } } } else if (!now && want && batch) { now = make(want.id); k = 0; dirty = true; } else if (now && k < 1) k = Math.min(1, k + dt / (still ? .01 : 2.2));
      if (!now) return;
      const e = 1 - (1 - Math.min(1, k * 1.7)) ** 3, y = -(1 - e) * now.depth; now.g.position.y = y; RISE.value = y; if (dirty || k !== k0 || turn !== t0 || now.sway) { dirty = false; lay(t); }
    },
  };
  return api;
}
