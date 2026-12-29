// Who drives and rides on the street's motorbikes, CNGs and rickshaws: the story's own people near the eye, a plain rounded figure farther off.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress } from './world.js';
import { POSE, SKIN, sit } from './people.js';

const D = Math.PI / 180, C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), rnd = s => { const x = Math.sin(s * 57.3 + 1.7) * 24634.6345; return x - Math.floor(x); };
const tint = (g, col) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(col); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const limb = (a, b, r0, r1, col) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); return tint(new THREE.CylinderGeometry(r1, r0, l, 7, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), col); };
const blob = (p, r, col, sx = 1, sy = 1, sz = 1) => tint(new THREE.SphereGeometry(r, 9, 7).scale(sx, sy, sz).translate(...p), col);
// A sitting figure from its joints; s = 1 right, -1 left. Returns [shirt, the rest].
function man({ hip, neck, hand, knee, foot, legs = '#343944', bare = false }) {
  const mir = (p, s) => [p[0] * s, p[1], p[2]], skin = '#8d5b3c', shirt = [], rest = [], mid = hip.map((v, i) => v + (neck[i] - v) * .55), head = [neck[0], neck[1] + .17, neck[2] - .03];
  shirt.push(limb(hip, mid, .15, .165, '#fff').scale(1, 1, 1), limb(mid, neck, .165, .085, '#fff'), blob(hip, .155, '#fff', 1.08, .8, 1));
  rest.push(limb(neck, head, .055, .05, skin), blob(head, .1, skin, .92, 1.2, 1.05), blob([head[0], head[1] + .035, head[2] + .02], .108, '#15110f', .95, 1.08, 1.02));
  for (const s of [1, -1]) { const sh = [neck[0] + s * .17, neck[1] - .06, neck[2] + .01], h = mir(hand, s), el = [(sh[0] + h[0]) / 2 + s * .05, (sh[1] + h[1]) / 2 - .1, (sh[2] + h[2]) / 2 + .03], hp = [hip[0] + s * .09, hip[1], hip[2]], k = mir(knee, s), f = mir(foot, s);
    shirt.push(blob(sh, .068, '#fff'), limb(sh, el, .06, .05, '#fff'), blob(el, .048, '#fff')); rest.push(limb(el, h, .042, .032, skin), blob(h, .042, skin));
    rest.push(limb(hp, k, .088, .066, legs), blob(k, .066, legs), limb(k, f, .062, .045, bare ? skin : legs), blob([f[0], f[1], f[2] - .06], .055, bare ? skin : '#241c17', .85, .65, 1.9)); }
  return [mergeGeometries(shirt), mergeGeometries(rest)];
}
const FAR = {
  bike: { hip: [0, .9, .26], neck: [0, 1.38, .1], hand: [.33, 1.06, -.36], knee: [.2, .84, -.16], foot: [.18, .4, -.02] },
  cng: { hip: [0, .78, -.02], neck: [0, 1.27, -.1], hand: [.24, .98, -.52], knee: [.17, .9, -.38], foot: [.15, .52, -.36], legs: '#3a3b40' },
  rickshaw: { hip: [0, .98, -.06], neck: [0, 1.44, -.24], hand: [.23, 1.0, -.55], knee: [.12, .84, -.44], foot: [.12, .5, -.24], legs: '#4a4f5c', bare: true },
  guest: { hip: [0, .5, 0], neck: [0, .97, .02], hand: [.12, .6, -.3], knee: [.11, .54, -.42], foot: [.12, .1, -.44], legs: '#3a3440' },
};
// Where each kind's people sit: [figure, x, y, z].
const SEATS = { bike: [['bike', 0, 0, 0]], cng: [['cng', 0, 0, 0], ['guest', -.27, .33, .72], ['guest', .28, .33, .72]], rickshaw: [['rickshaw', 0, 0, 0], ['guest', 0, .44, .74]] };
const SHIRT = ['#e6e4dc', '#4d6d92', '#8d3b34', '#6f7f5a', '#b98a3e', '#39424f', '#7b5a7c', '#a9bfd4', '#c9b79a', '#2f5d57', '#9a5a3c', '#d8d3c4'], PANTS = ['#2b2f38', '#3a3f4a', '#4a4238', '#28324a', '#5a5348'], SHELL = ['#1b1c1f', '#a8231e', '#e6e5df', '#1f3f7a', '#3b3f44', '#c8791f', '#20222a', '#5a1f22'], FACE = ['grown', 'rafi', 'tuhin', 'nayan'];

export function buildRiders(world, crowd, scene, low, room) {
  const P = world.props, take = k => { const o = P[k]; scene.remove(o); const g = toCreasedNormals(o.geometry.clone(), .75); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: g.attributes.color.count * 3 }, (_, i) => new THREE.Color().setRGB(g.attributes.color.getX(i / 3 | 0), g.attributes.color.getY(i / 3 | 0), g.attributes.color.getZ(i / 3 | 0), THREE.SRGBColorSpace).toArray()[i % 3]), 3)); return g; };
  const lay = (geo, n, mat) => { const o = new THREE.InstancedMesh(geo, mat, n); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); return o; };
  const shiny = (rough, metal, gloss) => dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, side: THREE.DoubleSide }), { gloss }), cloth = () => dress(new THREE.MeshLambertMaterial({ vertexColors: true }), { gloss: 1 });
  const N = room.bike ?? 1, bike = [lay(take('mb_paint'), N, shiny(.3, .1, .3)), lay(take('mb_rest'), N, shiny(.55, .12, .8))], wheel = lay(take('mb_wheel'), N * 2, shiny(.8, 0, 1)), shell = lay(take('mb_helmet'), N, shiny(.25, .05, .3));
  const seats = {}; for (const k in SEATS) for (const [f] of SEATS[k]) seats[f] = (seats[f] || 0) + (room[k] || 0); const men = {}; for (const f in seats) if (seats[f]) men[f] = man(FAR[f]).map(g => lay(g, seats[f], cloth()));
  const all = [...bike, wheel, shell, ...Object.values(men).flat()], m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), ax = [0, 1, 2].map(() => new THREE.Vector3()); let near = 0;
  const cap = low ? 14 : 44, REACH = low ? 26 : 48, put = (o, M, col) => { const n = o.count++; o.setMatrixAt(n, M); if (col) o.setColorAt(n, C.set(col)); };
  const crew = c => c.men ??= SEATS[c.kind].map(([f], i) => { const s = (c.s + c.lane * 7.7) * .37 + i * 3.1, r = k => rnd(s + k), lungi = f === 'rickshaw' || f === 'cng' && r(.3) < .3; return { face: lungi ? 'seller' : FACE[Math.floor(r(.1) * 4)], long: !lungi, lungi, skin: SKIN[Math.floor(r(.2) * 5)], top: SHIRT[Math.floor(r(.4) * SHIRT.length)], bottom: PANTS[Math.floor(r(.5) * PANTS.length)], h: .97 + .07 * r(.6), seed: r(.7), hair: '#15110f', cap: SHELL[Math.floor(r(.8) * SHELL.length)] }; });
  return {
    all, bike, near: () => near,
    begin() { near = 0; for (const o of all) o.count = 0; },
    end() { for (const o of all) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; } },
    // One vehicle: x, y, z on the ground, f the way it faces, run the metres it has gone. away is measured as at a view of 50 degrees.
    draw(c, x, y, z, f, away, t, run) {
      const kind = c.kind, sf = Math.sin(f), cf = Math.cos(f), W = (a, b, d) => [x + a * cf - d * sf, y + b, z + a * sf + d * cf], way = (a, b, d) => [a * cf - d * sf, b, a * sf + d * cf], close = away < REACH, base = m.compose(v.set(x, y, z), q.setFromAxisAngle(UP, -f), one);
      if (kind === 'bike') for (const d of [-.66, .60]) put(wheel, m2.makeRotationX(-run / .31).setPosition(0, .31, d).premultiply(base));
      SEATS[kind].forEach(([fig, a, b, d], i) => {
        const who = crew(c)[i];
        if (!close || near >= cap || fig === 'guest' && away > REACH * .6) {
          m2.makeTranslation(a, b, d).premultiply(base); put(men[fig][0], m2, who.top); put(men[fig][1], m2, null); men[fig][1].setColorAt(men[fig][1].count - 1, C.set('#fff')); if (kind === 'bike') put(shell, m2.makeTranslation(0, 1.555, .07).premultiply(base), who.cap); return;
        }
        near++; const deg = f / D, side = s => ({ b: s > 0 ? 15 : 7 }), foot = s => ({ b: s > 0 ? 18 : 10 });
        if (fig === 'guest') { const o = W(a, b, d); crowd.draw(who, sit(t, who.seed), ...o, deg); return; }
        if (fig === 'rickshaw') { const p = run / .95 * 1.5, o = W(0, .14, -.05); crowd.draw(who, POSE({ aL: [1.05, .16, .35], aR: [1.05, .16, .35], lL: [.75 + .4 * Math.sin(p), .04, 1.15 + .4 * Math.cos(p)], lR: [.75 - .4 * Math.sin(p), .04, 1.15 - .4 * Math.cos(p)], lean: .28, grip: [1, 1], seat: .8, ik: [1, -1].map(s => ({ ...side(s), to: W(s * .2275, .985, -.565), part: 'grip', t: way(s * -.15, -.5, -.85), n: way(s * -.05, -.85, .5), pole: way(s * .75, -.6, .3) })) }), ...o, deg); return; }
        const B = kind === 'bike', hip = W(0, 0, B ? .27 : -.01), g = B ? [.345, 1.03, -.362] : [.22, .97, -.5], ft = B ? [.19, .37, -.02] : [.14, .52, -.36];
        crowd.draw(who, POSE({ aL: [.9, .16, .4], aR: [.9, .16, .4], lL: [1.2, .12, 1.3], lR: [1.2, .12, 1.3], lean: B ? .4 : .06, nod: B ? -.26 : 0, turn: .12 * Math.sin(t * .5 + who.seed * 9), grip: [1, 1], seat: (B ? .9 : .77) / (who.h * 1.694 / 1.76), ik: [1, -1].flatMap(s => [{ ...side(s), to: W(s * g[0], g[1], g[2]), part: 'grip', t: way(s * -.2, -.5, -.85), n: way(s * -.05, -.85, .5), pole: way(s * .8, -.55, .25) }, { ...foot(s), to: W(s * ft[0], ft[1], ft[2]), pole: way(s * .3, .5, -1) }]) }), hip[0], y, hip[2], deg);
        if (B) { const o = crowd.spot(5, [0, .072, -.016]), u = crowd.spot(5, [0, 1.072, -.016]), b2 = crowd.spot(5, [0, .072, .984]); ax[1].set(u[0] - o[0], u[1] - o[1], u[2] - o[2]).normalize(); ax[2].set(b2[0] - o[0], b2[1] - o[1], b2[2] - o[2]).normalize(); ax[0].crossVectors(ax[1], ax[2]); put(shell, m2.makeBasis(...ax).scale(v.set(.95, .95, .95)).setPosition(...o), who.cap); }
      });
    },
  };
}
