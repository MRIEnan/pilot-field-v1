// Everyone on the site: realistic skinned bodies (blender/people/cast.py) drawn as instances from one texture of bone matrices.
// Walking, running, kicking and standing are captured movement; the other poses are set joint by joint and blended with it.
import { pub } from './pub.js';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { dress } from './world.js';

const D = Math.PI / 180;
export const SKIN = ['#8d5b3c', '#a06a47', '#7a4b31', '#b27a54', '#6a4029'], WHITE = '#e9e9e4';
// A pose: arms [forward, out, elbow], legs [forward, out, knee], left then right; lean, nod, turn (head), lift, twist, tilt (sideways), curl of the back.
// clips: [name, phase 0..1, weight]; what they leave of 1 goes to the joints above. arms: how far each arm follows the joints even so.
export const POSE = (o = {}) => ({ aL: [.05, .1, .15], aR: [.05, .1, .15], lL: [0, .03, 0], lR: [0, .03, 0], lean: 0, nod: 0, turn: 0, lift: 0, twist: 0, tilt: 0, pitch: 0, arms: [0, 0], clips: null, ...o });
export const stand = (t = 0, seed = 0) => POSE({ clips: [['idle', (t / (7.2 + seed) + seed * 7.3) % 1, 1]] });
export const atten = () => POSE({ aL: [0, .05, .06], aR: [0, .05, .06], lL: [0, .02, 0], lR: [0, .02, 0], nod: .03 });
export function stride(ph, k = 0) { const p = ((ph / (2 * Math.PI)) % 1 + 1) % 1; return POSE({ clips: k <= 0 ? [['walk', p, 1]] : k >= 1 ? [['run', p, 1]] : [['walk', p, 1 - k], ['run', p, k]] }); }
export const sit = (t = 0, seed = 0) => { const b = Math.sin(t * 1.3 + seed * 7); return POSE({ aL: [.62, .02, .95 + .03 * b], aR: [.68, .0, 1.0], lL: [1.48, .1, 1.5], lR: [1.48, .1, 1.5], lean: .15 + .02 * b, lift: -.41, nod: .08 + .06 * b, turn: .1 * Math.sin(t * .4 + seed * 3) }); };
export const cheer = (t, seed = 0) => { const j = Math.abs(Math.sin(t * 5.2 + seed * 4)); return POSE({ aL: [2.65, .25, .3 + .3 * j], aR: [2.6, .3, .35 + .3 * j], lL: [.25 * (1 - j), .1, .5 * (1 - j)], lR: [.25 * (1 - j), .1, .5 * (1 - j)], lift: -.05 + .26 * j, nod: -.15 }); };
export const talk = (t, seed = 0) => { const p = stand(t, seed), s = Math.sin(t * 3.1 + seed); p.aR = [.5 + .16 * s, .1, 1.25 + .28 * Math.sin(t * 2.3)]; p.arms = [0, .92]; p.nod = .05 * s; return p; };
export const eat = (t, seed = 0) => { const p = stand(t, seed), k = Math.max(0, Math.sin(t * 1.6 + seed * 6)); p.aL = [.42, -.02, 1.4]; p.aR = [.4 + .55 * k, .06, 1.35 + .85 * k]; p.arms = [.95, .95]; p.nod = .1 + .1 * k; return p; };
export const kick = k => { const e = Math.min(1, k / .16) * Math.min(1, (1 - k) / .22), w = Math.max(0, Math.min(1, e)); return POSE({ clips: [['kick', k < .5 ? (24 + 32 * k) / 63 : (40 + 38 * (k - .5)) / 63, w * w * (3 - 2 * w)], ['idle', .1, 1 - w * w * (3 - 2 * w)]] }); };
export const ready = t => { const b = Math.sin(t * 5); return POSE({ aL: [.5, .5, .75], aR: [.5, .5, .75], lL: [.62, .22, 1], lR: [.62, .22, 1], lean: .42, nod: -.34, lift: -.13 + .02 * b }); };
export const dive = (k, side) => POSE({ aL: [2.7, side < 0 ? .15 : .5, .1], aR: [2.7, side > 0 ? .15 : .5, .1], lL: [.2 + .4 * k, .2, .5], lR: [.1 + .3 * k, .2, .7], tilt: side * 1.38 * k, lean: .1, lift: -.1 * (1 - k), nod: -.2 });
const mix1 = (a, b, k) => a + (b - a) * k;
export function blend(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const q in a) if (q !== 'clips' && q !== 'ik') o[q] = Array.isArray(a[q]) ? a[q].map((v, i) => mix1(v, (b[q] ?? a[q])[i], k)) : mix1(a[q], b[q] ?? a[q], k);
  // the joints of a purely captured pose mean nothing: do not let them pull the other's
  const pa = 1 - (a.clips?.reduce((s, c) => s + c[2], 0) ?? 0), pb = 1 - (b.clips?.reduce((s, c) => s + c[2], 0) ?? 0), only = pa < .01 && pb > .99 ? b : pb < .01 && pa > .99 ? a : null; if (only) for (const q of ['aL', 'aR', 'lL', 'lR', 'lean', 'twist']) o[q] = only[q];
  if (a.ik || b.ik) o.ik = [...(a.ik ?? []).map(e => ({ ...e, w: (e.w ?? 1) * (1 - k) })), ...(b.ik ?? []).map(e => ({ ...e, w: (e.w ?? 1) * k }))];
  o.clips = [...(a.clips ?? []).map(c => [c[0], c[1], c[2] * (1 - k)]), ...(b.clips ?? []).map(c => [c[0], c[1], c[2] * k])]; return o;
}

// ---- small quaternion kit on flat arrays [x y z w]
const mul = (o, a, b) => { const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
const X = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], Yq = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], Z = a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)], M = (...q) => q.reduce((a, b) => mul([0, 0, 0, 1], a, b));
const lerpQ = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, o = [0, 1, 2, 3].map(i => a[i] * (1 - k) + b[i] * s), l = Math.hypot(...o) || 1; return o.map(v => v / l); };
const inv = a => [-a[0], -a[1], -a[2], a[3]], turnV = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const arc = (a, b) => { a = unit(a); b = unit(b); const c = cross(a, b), w = 1 + dot3(a, b); return w < 1e-5 ? [0, 1, 0, 0] : unit([...c, w]); };                 // the shortest turn from one way to another
const frameQ = (t, n) => { t = unit(t); n = unit(add3(n, t, -dot3(n, t))); const l = cross(t, n), m = [t[0], n[0], l[0], t[1], n[1], l[1], t[2], n[2], l[2]], T = m[0] + m[4] + m[8]; let q; if (T > 0) { const k = Math.sqrt(T + 1) * 2; q = [(m[7] - m[5]) / k, (m[2] - m[6]) / k, (m[3] - m[1]) / k, k / 4]; } else if (m[0] > m[4] && m[0] > m[8]) { const k = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [k / 4, (m[1] + m[3]) / k, (m[2] + m[6]) / k, (m[7] - m[5]) / k]; } else if (m[4] > m[8]) { const k = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / k, k / 4, (m[5] + m[7]) / k, (m[2] - m[6]) / k]; } else { const k = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / k, (m[5] + m[7]) / k, k / 4, (m[3] - m[1]) / k]; } return unit(q); };
const handOff = (fr, part) => part === 'wrist' ? [0, 0, 0] : part === 'grip' ? fr.c : [0, 1, 2].map(j => part === 'pinch' ? fr.t[j] * fr.r / .17 * .74 + fr.n[j] * (fr.h0 + .02) : part === 'tip' ? fr.t[j] * fr.r / .17 * .96 + fr.n[j] * fr.h0 * .6 : fr.t[j] * fr.d0 + fr.n[j] * fr.h0);
const PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 0, 10, 11, 12, 3, 14, 15, 16, 0, 18, 19, 20], NB = 22, W = 74, FACES = { uniform: ['boy1', 'boy2', 'tuhin', 'rafi', 'nayan', 'samad'], kit: ['boy1', 'boy2', 'tuhin', 'nayan', 'rafi', 'samad'], tee: ['boy1', 'boy2', 'tuhin', 'nayan'], long: ['seller', 'grown', 'sir', 'rafi', 'tuhin', 'nayan'], lungi: ['seller'] };

const VERT = `attribute vec4 aJ, aW, aK, aG, aGn; attribute float iRow; uniform highp sampler2D bones; varying vec4 vK; varying vec2 vU; varying float vY; varying vec3 vTop, vBot, vSkin, vHair, vShoe, vSock;
  mat4 boneAt( float j ) { int y = int( iRow + .5 ), x = int( j + .5 ) * 3; vec4 a = texelFetch( bones, ivec2( x, y ), 0 ), b = texelFetch( bones, ivec2( x + 1, y ), 0 ), c = texelFetch( bones, ivec2( x + 2, y ), 0 ); return mat4( a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1. ); }
  varying vec4 vMud; mat4 skinM() { return boneAt( aJ.x ) * aW.x + boneAt( aJ.y ) * aW.y + boneAt( aJ.z ) * aW.z + boneAt( aJ.w ) * aW.w; }
  float fist() { return texelFetch( bones, ivec2( position.x < 0. ? 66 : 67, int( iRow + .5 ) ), 0 ).a * aG.w; }                 // how far this hand is closed
  vec3 handAt() { return mix( position, aG.xyz, fist() ); } vec3 handN() { return mix( normal, aGn.xyz, fist() ); }`;
const PASS = `vK = aK; vU = uv; vY = position.y * 2.048; { int y = int( iRow + .5 ); vTop = texelFetch( bones, ivec2( 66, y ), 0 ).rgb; vBot = texelFetch( bones, ivec2( 67, y ), 0 ).rgb; vSkin = texelFetch( bones, ivec2( 68, y ), 0 ).rgb; vHair = texelFetch( bones, ivec2( 69, y ), 0 ).rgb; vShoe = texelFetch( bones, ivec2( 70, y ), 0 ).rgb; vSock = texelFetch( bones, ivec2( 71, y ), 0 ).rgb; vMud = vec4( position * 2.048, texelFetch( bones, ivec2( 68, y ), 0 ).a ); }`;
const FRAG = `precision highp sampler2DArray; uniform sampler2DArray skins, bumps; varying vec4 vK; varying vec2 vU; varying float vY; varying vec3 vTop, vBot, vSkin, vHair, vShoe, vSock; float kind; varying vec4 vMud;
  float mudH( vec3 q ) { return fract( sin( dot( q, vec3( 12.9, 78.2, 37.7 ) ) ) * 43758.5 ); } float mudN( vec3 q ) { vec3 i = floor( q ), f = fract( q ); f = f * f * ( 3. - 2. * f ); vec2 e = vec2( 0., 1. ); return mix( mix( mix( mudH( i ), mudH( i + e.yxx ), f.x ), mix( mudH( i + e.xyx ), mudH( i + e.yyx ), f.x ), f.y ), mix( mix( mudH( i + e.xxy ), mudH( i + e.yxy ), f.x ), mix( mudH( i + e.xyy ), mudH( i + e.yyy ), f.x ), f.y ), f.z ); }`;

// For each hand: the same vertices with the fingers rolled round a stick across the palm, kept beside the open hand.
function grips(man, joints) {
  const f = [9, 17].map((b, k) => {
    const g = man.lod[0].geometry, P = g.attributes.position, J = g.attributes.aJ, Wt = g.attributes.aW, w = joints[b], e = joints[b - 1], L = [], own = i => { let s = 0; for (let j = 0; j < 4; j++) if (J.getComponent(i, j) === b) s += Wt.getComponent(i, j); return s; };
    for (let i = 0; i < P.count; i++) if (own(i) > .7) L.push([P.getX(i) * 2.048, P.getY(i) * 2.048, P.getZ(i) * 2.048]);
    const c = [0, 1, 2].map(j => L.reduce((s, v) => s + v[j], 0) / L.length), power = (seed, out) => { let v = seed; for (let n = 0; n < 40; n++) { let o = [0, 0, 0]; for (const p of L) { const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; if (out) { const h = d[0] * out[0] + d[1] * out[1] + d[2] * out[2]; for (let j = 0; j < 3; j++) d[j] -= h * out[j]; } const h = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; for (let j = 0; j < 3; j++) o[j] += d[j] * h; } const m = Math.hypot(...o) || 1; v = o.map(x => x / m); } return v; };
    const t = power([w[0] - e[0], w[1] - e[1], w[2] - e[2]]), l = power([0, .5, -.6], t); let n = [t[1] * l[2] - t[2] * l[1], t[2] * l[0] - t[0] * l[2], t[0] * l[1] - t[1] * l[0]]; if (n[0] * (k ? -1 : 1) < 0) n = n.map(x => -x);
    const dot = (p, a) => (p[0] - w[0]) * a[0] + (p[1] - w[1]) * a[1] + (p[2] - w[2]) * a[2], len = Math.max(...L.map(p => dot(p, t))), d0 = len * .52, near = L.filter(p => Math.abs(dot(p, t) - d0) < .02), h0 = near.reduce((s, p) => s + dot(p, n), 0) / near.length, r = len * .17;
    return { b, w, t, l, n, d0, h0, r, own, c: [0, 1, 2].map(j => t[j] * d0 + n[j] * (h0 + r)) };
  });
  for (const o of man.lod) if (o) {
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, J = g.attributes.aJ, Wt = g.attributes.aW, G = new Int16Array(P.count * 4), H = new Int8Array(P.count * 4);
    for (let i = 0; i < P.count; i++) for (const { b, w, t, l, n, d0, h0, r } of f) {
      let s = 0; for (let j = 0; j < 4; j++) if (J.getComponent(i, j) === b) s += Wt.getComponent(i, j); if (s < .5) continue; const p = [P.getX(i) * 2.048 - w[0], P.getY(i) * 2.048 - w[1], P.getZ(i) * 2.048 - w[2]], u = [N.getX(i), N.getY(i), N.getZ(i)], D3 = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
      const a = D3(p, t), h = D3(p, n) - h0, x = D3(p, l), q = Math.max(0, a - d0) / r, R1 = Math.max(r * .2, r - h), A = q > 0 ? d0 + R1 * Math.sin(q) : a, B = q > 0 ? h0 + r - R1 * Math.cos(q) : h + h0, na = D3(u, t), nh = D3(u, n), nl = D3(u, l), c = Math.cos(q), z = Math.sin(q), Na = na * c - nh * z, Nh = na * z + nh * c;
      for (let j = 0; j < 3; j++) { G[i * 4 + j] = Math.round((w[j] + t[j] * A + n[j] * B + l[j] * x) / 2.048 * 32767); H[i * 4 + j] = Math.round((t[j] * Na + n[j] * Nh + l[j] * nl) * 127); } G[i * 4 + 3] = 32767;
    }
    g.setAttribute('aG', new THREE.BufferAttribute(G, 4, true)); g.setAttribute('aGn', new THREE.BufferAttribute(H, 4, true));
  }
  return f;
}

// Under long trousers the leg is drawn thinner, so that no knee comes through the cloth when one sits.
function under(k, g) { if (!/_(uniform|long)$/.test(k)) return; const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.aK; for (let i = 0; i < P.count; i++) { const y = P.getY(i) * 2.048; if (K.getX(i) > .5 || y > .92 || y < .14 || Math.abs(P.getX(i) * 2.048) > .27) continue; P.setXYZ(i, P.getX(i) - N.getX(i) * .017, P.getY(i), P.getZ(i) - N.getZ(i) * .017); } }

export class Crowd {
  constructor(cast, scene, max, camera) {
    const { meta, buf, skins, bumps } = cast; this.men = {}; this.clips = {}; this.max = max; this.camera = camera; this.cols = new Map(); this.meta = meta; this.list = [];
    this.data = new Float32Array(W * max * 4); this.tex = new THREE.DataTexture(this.data, W, max, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    const uni = { bones: { value: this.tex }, skins: { value: skins }, bumps: { value: bumps } }, vs = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT); };
    const mat = dress(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9, metalness: 0, alphaToCoverage: true })), base = mat.onBeforeCompile;
    mat.onBeforeCompile = s => { base(s); vs(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 sm = skinM(); vec3 objectNormal = normalize( mat3( sm ) * handN() ); ' + PASS).replace('#include <begin_vertex>', 'vec3 transformed = ( sm * vec4( handAt() * 2.048, 1. ) ).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', `kind = floor( vK.x + .5 ); vec4 tx = texture( skins, vec3( vU, floor( vK.y + .5 ) ) ); float cut = tx.a; vec3 dye = vec3( 1. );
          if ( kind < .5 ) { dye = vSkin; if ( vK.w > .5 && vY < .34 ) { tx.rgb = vec3( .72 + .1 * step( .5, fract( vY * 160. ) ) ); dye = vSock; } cut = 1.; }
          else if ( kind < 1.5 ) { dye = tx.a > .875 ? vTop : tx.a > .62 ? vBot : vec3( 1. ); cut = 1.; }
          else if ( kind < 2.5 ) { dye = vShoe; if ( vK.w > .5 && vY > .115 ) { tx.rgb = vec3( .75 ); dye = vSock; } } else if ( kind < 3.5 ) { dye = vHair; tx.rgb = min( tx.rgb, vec3( .085 ) ); cut = clamp( ( cut - .4 ) / max( fwidth( cut ) * 1.6, .12 ) + .5, 0., 1. ); }
          else if ( kind < 5.5 ) cut = smoothstep( .3, .75, cut );
          else if ( kind > 7.5 ) { tx.rgb = vec3( .8 ); dye = vTop; cut = 1.; }
          if ( kind > 2.5 && kind < 3.5 ) cut = step( .5, cut ); if ( cut < .06 ) discard; diffuseColor = vec4( tx.rgb * dye, cut ); if ( vMud.w > .001 ) { float m = mudN( vMud.xyz * 5.5 ) * .6 + mudN( vMud.xyz * 17. ) * .28 + mudN( vMud.xyz * 48. ) * .12; float e = 1. - vMud.w * ( kind > 2.5 ? .55 : 1. ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .125, .082, .045 ) * ( .75 + .6 * mudN( vMud.xyz * 30. ) ), .92 * smoothstep( e - .03, e + .05, m ) ); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kind < .5 ? mix( .62, .46, smoothstep( .1, .3, tx.r ) ) : kind < 1.5 ? .93 : kind < 2.5 ? .7 : kind < 3.5 ? .66 : kind > 5.5 && kind < 6.5 ? .06 : .88;')
        .replace('#include <normal_fragment_maps>', `if ( vK.z > .5 ) { vec3 mn = texture( bumps, vec3( vU, floor( vK.z - .5 ) ) ).xyz * 2. - 1.; mn.xy *= kind < 2.5 ? 1.05 : .8; vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( vU ), s1 = dFdy( vU ); s0.y = - s0.y; s1.y = - s1.y; vec3 q1p = cross( q1, normal ), q0p = cross( normal, q0 ), T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float dt = max( dot( T, T ), dot( B, B ) ); if ( dt > 0. ) normal = normalize( mat3( T * inversesqrt( dt ), B * inversesqrt( dt ), normal ) * mn ); }`)
        .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
          if ( kind < .5 && ! ( vK.w > .5 && vY < .34 ) ) { float nl = dot( normal, directionalLights[0].direction ); outgoingLight += diffuseColor.rgb * vec3( 1., .32, .2 ) * directionalLights[0].color * .055 * smoothstep( -.4, .05, nl ) * ( 1. - smoothstep( .05, .5, nl ) ); }
          #endif
          #include <opaque_fragment>`); };
    mat.customProgramCacheKey = () => 'cast'; this.mat = mat;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = s => { vs(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = ( skinM() * vec4( handAt() * 2.048, 1. ) ).xyz;'); s.vertexShader = s.vertexShader.replace('varying vec4 vK; varying vec2 vU; varying float vY; varying vec3 vTop, vBot, vSkin, vHair, vShoe, vSock;', ''); };
    const T = { p: [Int16Array, 4, 1], nr: [Int8Array, 4, 1], u: [Uint16Array, 2, 1], j: [Uint8Array, 4, 0], w: [Uint8Array, 4, 1], k: [Uint8Array, 4, 0] }, NM = { p: 'position', nr: 'normal', u: 'uv', j: 'aJ', w: 'aW', k: 'aK' };
    const build = (m, buf) => { const g = new THREE.InstancedBufferGeometry(), raw = ([o, l]) => new Uint8Array(buf, o, l); for (const k in T) { const [A, n, norm] = T[k], a = new A(m.n * n); MeshoptDecoder.decodeVertexBuffer(new Uint8Array(a.buffer), m.n, n * A.BYTES_PER_ELEMENT, raw(m[k])); if (k === 'p') for (let i = 0; i < a.length; i++) a[i] = Math.min(32767, a[i] * 8); else if (k === 'nr') for (let i = 0; i < a.length; i++) a[i] *= 5; else if (k === 'u') for (let i = 0; i < a.length; i++) a[i] = a[i] * 32 + 16; g.setAttribute(NM[k], new THREE.BufferAttribute(a, n, !!norm)); }
      const ix = new Uint16Array(m.i[2]), wide = new Uint8Array(m.i[2] * 4); MeshoptDecoder.decodeIndexBuffer(wide, m.i[2], 4, raw(m.i)); ix.set(new Uint32Array(wide.buffer)); g.setIndex(new THREE.BufferAttribute(ix, 1)); const r = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); r.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iRow', r); g.instanceCount = 0;
      const o = new THREE.Mesh(g, mat); o.customDepthMaterial = depth; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; scene.add(o); this.list.push(o); return o; };
    for (const [k, m] of Object.entries(meta.men)) { const J = m.joints.map(([x, y, z]) => [x, y - m.floor, z]), toe = m.toe.map(([x, y, z]) => [x, 0, z - .03]); const fr = grips(this.men[k] = { lod: [1, 1, 2].map((l, i) => i === 1 ? null : build(m.lod[l], buf)) }, m.joints); this.men[k].lod.forEach(o => o && under(k, o.geometry)); this.men[k].lod[1] = this.men[k].lod[0]; this.men[k] = { ...this.men[k], fr, J, floor: m.floor, h: m.h, toe, leg: (J[10][1] - J[12][1]) / meta.leg }; }
    this.bag = build(meta.bag, buf);
    // The close-up shapes come in their own file, later: until then the middle ones stand in.
    this.refine = async fine => { for (const [k, m] of Object.entries(meta.men)) { const L = build(m.lod[0], fine), M = this.men[k]; M.fr = grips({ lod: [L] }, m.joints); under(k, L.geometry); M.lod[0] = L; await new Promise(r => setTimeout(r)); } };
    for (const [k, c] of Object.entries(meta.clips)) this.clips[k] = { n: c.n, q: new Int16Array(buf, c.q[0], c.q[1]), o: c.o };
    // how the arms and legs hang when at ease: the mean of the standing clip, measured from the chest and the hips
    const I = this.clips.idle; this.ease = [...Array(NB)].map((_, b) => { let s = [0, 0, 0, 0]; for (let f = 0; f < I.n; f++) { const g = i => [0, 1, 2, 3].map(j => I.q[(f * NB + i) * 4 + j] / 32767), q = M(inv(g(b >= 6 && (b < 10 || (b > 13 && b < 18)) ? 3 : 0)), g(b)), e = s[0] * q[0] + s[1] * q[1] + s[2] * q[2] + s[3] * q[3] < 0 ? -1 : 1; s = s.map((v, j) => v + e * q[j]); } const l = Math.hypot(...s); return s.map(v => v / l); });
    this.ref = meta.skin; this.n = 0; this.near = 0;
  }
  color(h) { let c = this.cols.get(h); if (!c) { const k = new THREE.Color(h); this.cols.set(h, c = [k.r, k.g, k.b]); } return c; }
  begin() { this.n = 0; this.near = 0; for (const o of this.list) o.geometry.instanceCount = 0; }
  end() { for (const o of this.list) { o.visible = o.geometry.instanceCount > 0; if (o.visible) o.geometry.attributes.iRow.needsUpdate = true; } if (this.n) this.tex.needsUpdate = true; }
  model(who) { return who._m ??= (() => { const fit = who.lungi ? 'lungi' : who.shorts ? 'kit' : who.long ? 'long' : who.top ? ((who.h ?? .95) > .985 && ((who.seed ?? 0) * 7) % 1 < .75 ? 'long' : 'tee') : 'uniform', L = FACES[fit], pick = who.face && this.men[who.face + '_' + fit] ? who.face : L[Math.floor(((who.seed ?? 0) * 13.7) % 1 * L.length)]; return Object.assign(this.men[pick + '_' + fit], { fit }); })(); }
  clip(R, name, ph, w, off, first) {              // adds one frame of captured movement, weighted, into R
    const c = this.clips[name], loop = name !== 'kick', x = (loop ? ((ph % 1) + 1) % 1 * c.n : Math.min(.9999, Math.max(0, ph)) * (c.n - 1)), a = Math.floor(x) % c.n, b = loop ? (a + 1) % c.n : Math.min(c.n - 1, a + 1), k = x - Math.floor(x);
    for (let i = 0; i < NB; i++) { const r = R[i], p = (a * NB + i) * 4, q = (b * NB + i) * 4, A = c.q; let s = A[p] * A[q] + A[p + 1] * A[q + 1] + A[p + 2] * A[q + 2] + A[p + 3] * A[q + 3] < 0 ? -1 : 1, x0 = (A[p] * (1 - k) + s * A[q] * k) / 32767, y0 = (A[p + 1] * (1 - k) + s * A[q + 1] * k) / 32767, z0 = (A[p + 2] * (1 - k) + s * A[q + 2] * k) / 32767, w0 = (A[p + 3] * (1 - k) + s * A[q + 3] * k) / 32767; s = first ? w : r[0] * x0 + r[1] * y0 + r[2] * z0 + r[3] * w0 < 0 ? -w : w; if (first) { r[0] = r[1] = r[2] = r[3] = 0; } r[0] += x0 * s; r[1] += y0 * s; r[2] += z0 * s; r[3] += w0 * s; }
    const f = name === 'kick' ? 0 : 1; off[0] += w * f * mix1(c.o[a][0], c.o[b][0], k); off[1] += w * mix1(c.o[a][1], c.o[b][1], k); off[2] += w * f * mix1(c.o[a][2], c.o[b][2], k);
  }
  arm(q, s, T, out) {                               // one arm from its joints, hanging from the chest's turn T
    const E = this.ease, A = s < 0 ? q.aL : q.aR, i = s < 0 ? 6 : 14, up = Math.max(0, Math.min(1, (Math.max(A[0], A[1]) - 1) / 1.6)), U = M(T, X(A[0] - .05), Z(s * (A[1] - .1))), F = M(U, X(A[2] - .15)), sup = Math.max(0, Math.min(1, (A[2] - .55) / .8)) * (q.sup ?? .9);
    out[i] = M(T, Z(s * .38 * up), E[i]); out[i + 1] = M(U, E[i + 1]); out[i + 2] = M(F, Yq(-s * sup * .55), E[i + 2]); out[i + 3] = M(F, Yq(-s * sup), X(.1), E[i + 3]);
  }
  joints(q, out) {
    const E = this.ease, P = M(Yq(q.twist * -.5), X(-q.pitch)), T = M(P, Yq(q.twist * 1.5), X(-q.lean)), H = M(T, Yq(-q.turn), X(q.lean * .7 - q.nod)); out[0] = P; out[1] = lerpQ(P, T, .3); out[2] = lerpQ(P, T, .65); out[3] = T; out[4] = lerpQ(T, H, .5); out[5] = H;
    for (const s of [-1, 1]) { this.arm(q, s, T, out); const L = s < 0 ? q.lL : q.lR, i = s < 0 ? 10 : 18, U = M(P, X(L[0]), Z(s * (L[1] - .03))), C = M(U, X(-L[2])), f = Math.max(-.7, Math.min(.5, (L[2] - L[0]) * .8 - (q.lift > .08 ? .6 : 0))), F = M(C, X(f)); out[i] = M(U, E[i]); out[i + 1] = M(C, E[i + 1]); out[i + 2] = M(F, E[i + 2]); out[i + 3] = M(F, E[i + 3]); }
    return out;
  }
  // Where a joint of the figure drawn last is.
  // Takes the right arm of the last one drawn away, where a real one is put in its place.
  armless() { const st = this.data.length / this.max, o = (this.n - 1) * st, p = this.joint(15); for (const b of [15, 16, 17]) for (let r = 0; r < 3; r++) { const k = o + b * 12 + r * 4; this.data[k] = this.data[k + 1] = this.data[k + 2] = 0; this.data[k + 3] = p[r]; } }
  joint(i) { const { p, dy, sc, x, y, z, face, q } = this.last, v = turnV(M(Yq(-face * D), Z(-q.tilt)), [p[i][0], p[i][1] + dy, p[i][2]]); return [x + sc * v[0], y + sc * v[1], z + sc * v[2]]; }
  // Where a point fixed to a bone is on the figure posed last: off is measured from the joint, on the body at rest.
  spot(i, off) { const { sc, face, q } = this.last, v = turnV(M(Yq(-face * D), Z(-q.tilt), this.R[i]), off); return this.joint(i).map((a, j) => a + sc * v[j]); }
  // Middle of the closed hand of the figure drawn last (0 left, 1 right): the point, then the ways a held stick, the fingers and the palm point.
  hold(k) { const { sc, face, q, m, hand } = this.last, w = m.fr[k], Q = M(Yq(-face * D), Z(-q.tilt), hand[k]), j = this.joint(k ? 17 : 9), c = turnV(Q, w.c); return { at: j.map((v, i) => v + sc * c[i]), l: turnV(Q, w.l), t: turnV(Q, w.t), n: turnV(Q, w.n) }; }
  // Bends the right arm of a figure until its hand is at a point: aR of q is changed little by little, a few times a frame.
  reach(who, q, x, y, z, face, to, tip = [0, 0, 0]) {
    const at = () => { this.draw(who, q, x, y, z, face); return this.hold(1).at.map((v, i) => v + tip[i] - to[i]); }, A = q.aR, n = this.n; this.dry = true;
    for (let r = 0; r < 4; r++) {
      const e = at(), J = [0, 1, 2].map(j => { A[j] += .01; const d = at().map((v, i) => (v - e[i]) / .01); A[j] -= .01; return d; }), G = [0, 1, 2].map(a => [0, 1, 2].map(b => J[a][0] * J[b][0] + J[a][1] * J[b][1] + J[a][2] * J[b][2] + (a === b ? .0015 : 0))), h = J.map(v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]));
      const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D0 = det(G) || 1e-9;
      for (let j = 0; j < 3; j++) A[j] += Math.max(-.35, Math.min(.35, det(G.map((row, i) => row.map((v, k) => k === j ? h[i] : v))) / D0)); A[0] = Math.max(-.4, Math.min(2.9, A[0])); A[1] = Math.max(-.9, Math.min(1.5, A[1])); A[2] = Math.max(.05, Math.min(2.4, A[2]));
    }
    const off = Math.hypot(...at()); this.dry = false; this.n = n; return off;
  }
  // Where a part of a hand really is on the figure drawn last (0 left, 1 right), named as in limb().
  touch(k, part = 'palm') { const { sc, face, q, m, hand } = this.last, v = turnV(M(Yq(-face * D), Z(-q.tilt), hand[k]), handOff(m.fr[k], part)); return this.joint(k ? 17 : 9).map((a, i) => a + sc * v[i]); }
  // Puts a hand or a foot exactly at a place, after everything else has been posed. e: b = first bone of the limb (7, 15 arms; 10, 18 legs), to = the place in the world,
  // w = how much, part = 'palm' | 'grip' | 'tip' | 'wrist' of the hand, or the middle of the foot; t, n = the ways the fingers and the palm are to point; pole = the way the elbow or knee is to point.
  limb(e, m, R, p, dy, sc, x, y, z, root) {
    const w = e.w ?? 1; if (w <= .001) return; const i = e.b, back = inv(root), leg = i === 10 || i === 18, W0 = v => turnV(back, v), H = i + 2, J = m.J, A = p[i], fr = leg ? null : m.fr[i === 15 ? 1 : 0], T0 = W0([(e.to[0] - x) / sc, (e.to[1] - y) / sc, (e.to[2] - z) / sc]); T0[1] -= dy;
    const l1 = Math.hypot(...sub(J[i + 1], J[i])), l2 = Math.hypot(...sub(J[H], J[i + 1])), was = R[H].slice(); let hand = null;
    if (!leg && (e.t || e.n)) { const t = e.t ? W0(e.t) : turnV(R[H], fr.t), n = e.n ? W0(e.n) : turnV(R[H], fr.n), q = e.t || !e.n ? frameQ(t, n) : (() => { const nn = unit(n); return frameQ(add3(t, nn, -dot3(t, nn)), nn); })(); hand = lerpQ(was, M(q, inv(frameQ(fr.t, fr.n))), w); }
    const part = e.part ?? 'palm', off = leg ? (part === 'ankle' ? [0, 0, 0] : sub(J[H + 1], J[H]).map(v => v * .5)) : handOff(fr, part);
    for (let n = 0; n < (hand ? 1 : 3); n++) {                    // the hand turns with the forearm unless told how to lie: a few rounds settle it
      const Q = hand ?? R[H], o = turnV(Q, off), now = add3(p[H], turnV(R[H], off)), goal = n ? T0 : now.map((v, j) => v + (T0[j] - v) * w); if (!n) this.goal = goal; const to = sub(this.goal, o), d0 = sub(to, A), len = Math.hypot(...d0), d = Math.min(l1 + l2 - .002, Math.max(Math.abs(l1 - l2) + .01, len)), u = unit(d0);
      let k = sub(p[i + 1], A); if (e.pole) k = add3(unit(k).map(v => v * (1 - w)), unit(W0(e.pole)), w); k = add3(k, u, -dot3(k, u)); k = Math.hypot(...k) < 1e-4 ? [0, 0, leg ? -1 : 1] : unit(k);
      const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c)), B = [0, 1, 2].map(j => A[j] + l1 * (u[j] * c + k[j] * s)), C = add3(A, u, d), q1 = arc(sub(p[i + 1], A), sub(B, A)), q2 = M(arc(turnV(q1, sub(p[H], p[i + 1])), sub(C, B)), q1);
      R[i] = M(q1, R[i]); R[i + 1] = M(q2, R[i + 1]); if (!hand && !e.flat) R[H] = M(q2, R[H]); p[i + 1] = B; p[H] = C; if (leg) { const a = J[H + 1], v = turnV(R[H], sub(a, J[H])); if (!e.flat) R[H + 1] = M(q2, R[H + 1]); p[H + 1] = add3(C, v); }
    }
    if (hand) { const ax = unit(sub(p[H], p[i + 1])), rel = M(hand, inv(M(R[i + 1], inv(this.ease[i + 1]), this.ease[H]))), a = 2 * Math.atan2(rel[0] * ax[0] + rel[1] * ax[1] + rel[2] * ax[2], rel[3]), b = (a + 3 * Math.PI) % (2 * Math.PI) - Math.PI, h = Math.max(-1.1, Math.min(1.1, b * .5)); R[i + 1] = M([ax[0] * Math.sin(h / 2), ax[1] * Math.sin(h / 2), ax[2] * Math.sin(h / 2), Math.cos(h / 2)], R[i + 1]); R[H] = hand; }
  }
  // who: looks; q: pose; face: compass bearing in degrees.
  draw(who, q, x, y, z, face) {
    if (this.n >= this.max) return; const m = this.model(who), sc = (who.h ?? .95) * 1.694 / m.h, J = m.J, off = [0, 0, 0]; let R = this.R ??= [...Array(NB)].map(() => [0, 0, 0, 1]), wc = 0;
    if (q.clips) for (const c of q.clips) if (c[2] > .004) { this.clip(R, c[0], c[1], c[2], off, !wc); wc += c[2]; }
    const own = Math.max(0, 1 - wc);
    if (own > .004) { const P = this.joints(q, this.P ??= []); if (!wc) for (let i = 0; i < NB; i++) R[i] = P[i].slice(); else for (let i = 0; i < NB; i++) { const r = R[i], p = P[i], s = r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + r[3] * p[3] < 0 ? -own : own; for (let j = 0; j < 4; j++) r[j] += p[j] * s; } }
    for (const r of R) { const l = Math.hypot(r[0], r[1], r[2], r[3]) || 1; r[0] /= l; r[1] /= l; r[2] /= l; r[3] /= l; }
    if (wc > .004) {
      if (q.turn || q.nod) { const T = R[3], d = k => M(T, Yq(-q.turn * wc * k), X(-q.nod * wc * k), inv(T)); R[4] = M(d(.5), R[4]); R[5] = M(d(1), R[5]); }
      for (const [k, s] of [[0, -1], [1, 1]]) { const w = q.arms[k] * Math.min(1, wc * 1.0); if (w > .01) { const A = this.A ??= []; this.arm(q, s, R[3], A); const i = s < 0 ? 6 : 14; for (let j = i; j < i + 4; j++) R[j] = lerpQ(R[j], A[j], w); } }
    }
    // joints from the hips outwards
    const p = this.p ??= [...Array(NB)].map(() => [0, 0, 0]), lk = m.leg; p[0] = [J[0][0] + off[0] * lk, J[0][1] + off[1] * lk + own * q.lift * J[0][1] / .875, J[0][2] + off[2] * lk];
    for (let i = 1; i < NB; i++) { const a = PAR[i], v = turnV(R[a], [J[i][0] - J[a][0], J[i][1] - J[a][1], J[i][2] - J[a][2]]); p[i] = [p[a][0] + v[0], p[a][1] + v[1], p[a][2] + v[2]]; }
    let low = 9, dy = 0; for (const [f, t] of [[12, 0], [20, 1]]) { const a = J[f]; for (const [bx, bz] of [[a[0], a[2] + .06], [m.toe[t][0], m.toe[t][2]]]) low = Math.min(low, p[f][1] + turnV(R[f], [bx - a[0], -a[1], bz - a[2]])[1]); }
    const upright = own > .99 && !q.pitch && q.lift <= 0 && q.lift > -.3, still = wc > .5 && q.clips.every(c => c[2] < .01 || c[0] === 'idle' || c[0] === 'kick'); if (Math.abs(q.tilt) < .4 && (low < 0 || upright || still)) dy = -low; if (q.seat) dy = q.seat - p[0][1];
    if (q.ik) { const root = M(Yq(-face * D), Z(-q.tilt)); for (const e of q.ik) this.limb(e, m, R, p, dy, sc, x, y, z, root); }
    this.last = { p, dy, sc, x, y, z, face, q, m, hand: [R[9].slice(), R[17].slice()] };
    if (this.dry) return;
    // colours and matrices
    const row = this.n++, d = this.data; let o = row * W * 4; const root = M(Yq(-face * D), Z(-q.tilt)), fl = m.floor;
    for (let i = 0; i < NB; i++) {
      const G = mul([0, 0, 0, 1], root, R[i]), [a, b, c, w] = G, r0 = 1 - 2 * (b * b + c * c), r1 = 2 * (a * b - c * w), r2 = 2 * (a * c + b * w), r3 = 2 * (a * b + c * w), r4 = 1 - 2 * (a * a + c * c), r5 = 2 * (b * c - a * w), r6 = 2 * (a * c - b * w), r7 = 2 * (b * c + a * w), r8 = 1 - 2 * (a * a + b * b), jx = J[i][0], jy = J[i][1] + fl, jz = J[i][2], v = turnV(root, [p[i][0], p[i][1] + dy, p[i][2]]);
      d[o++] = r0 * sc; d[o++] = r1 * sc; d[o++] = r2 * sc; d[o++] = x + sc * (v[0] - (r0 * jx + r1 * jy + r2 * jz)); d[o++] = r3 * sc; d[o++] = r4 * sc; d[o++] = r5 * sc; d[o++] = y + sc * (v[1] - (r3 * jx + r4 * jy + r5 * jz)); d[o++] = r6 * sc; d[o++] = r7 * sc; d[o++] = r8 * sc; d[o++] = z + sc * (v[2] - (r6 * jx + r7 * jy + r8 * jz));
    }
    const put = c => { d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = 1; }, sk = this.color(who.skin ?? SKIN[0]), hr = this.color(who.hair ?? '#15110f'); put(this.color(who.top ?? WHITE)); d[o - 1] = q.grip?.[0] ?? 0; put(this.color(who.bottom ?? WHITE)); d[o - 1] = q.grip?.[1] ?? 0; put(sk.map((v, i) => mix1(1, Math.min(1.8, v / this.ref[i]), .85))); d[o - 1] = who.mud ?? 0; put(hr.map(v => v * 11)); put(this.color(who.shoe ?? (m.fit === 'uniform' ? '#e4e4e0' : m.fit === 'kit' ? '#2a2c30' : '#33271f'))); put(this.color(who.sock ?? '#ddd'));
    const cam = this.camera, dist = Math.hypot(x - cam.position.x, y + .8 - cam.position.y, z - cam.position.z) * Math.tan(cam.fov * D / 2) / .36, lod = dist < 8.5 && this.near < 14 ? (this.near++, 0) : dist < 30 ? 1 : 2, add = (g, r) => { g.attributes.iRow.array[g.instanceCount++] = r; }; add(m.lod[lod].geometry, row);
    if (who.bag && this.n < this.max) { const r2 = this.n++, a = row * W * 4, b = r2 * W * 4; d.copyWithin(b, a, a + W * 4); const c = this.color(who.bag); d[b + 264] = c[0]; d[b + 265] = c[1]; d[b + 266] = c[2]; d[b + 267] = d[b + 271] = 0; add(this.bag.geometry, r2); }
  }
}

export async function loadCast(low) {
  const B = 'people/', pic = u => fetch(pub(B + (low ? 'small/' : '') + u)).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })), S = low ? 512 : 1024;
  const stack = async (names, srgb) => { const im = await Promise.all(names.map(pic)), c = new OffscreenCanvas(S, S), g = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(S * S * 4 * im.length); im.forEach((m, i) => { g.clearRect(0, 0, S, S); g.globalCompositeOperation = 'copy'; g.drawImage(m, 0, 0, S, S); d.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); }); const t = new THREE.DataArrayTexture(d, S, S, im.length); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const open = u => fetch(pub(u)).then(r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), [meta, buf, , skins, bumps] = await Promise.all([fetch(pub(B + 'cast.json')).then(r => r.json()), open(B + 'cast.bin'), MeshoptDecoder.ready, stack([...Array(11)].map((_, i) => i + '.webp'), 1), stack([...Array(6)].map((_, i) => `n${i}.webp`), 0)]);
  return { meta, buf, skins, bumps, fine: () => open(B + 'fine.bin') };
}

// Walks or runs along pos(t) -> [x, z]; the pose follows from the speed.
export function mover(crowd, world, who, pos, t, rest, look) {
  const e = .12, [x, z] = pos(t), [x0, z0] = pos(t - e), [x1, z1] = pos(t + e), dx = x1 - x0, dz = z1 - z0, v = Math.hypot(dx, dz) / (2 * e), go = Math.min(1, v / .7);
  const run = Math.max(0, Math.min(1, (v - 1.8) / 1.1)), seed = who.seed ?? 0; who.ph ??= seed * 6; if (t !== who.lt) { who.ph += v * Math.max(0, Math.min(.1, t - (who.lt ?? t))) / ((.63 + .45 * run + .12 * Math.max(0, v - 3)) * (who.h ?? .95) / .95) * Math.PI; who.lt = t; }
  let q = stride(who.ph, run);
  const face = v > .25 ? Math.atan2(dx, -dz) / D : typeof look === 'function' ? look(x, z) : look ?? 0; if (go < 1) q = blend(rest ?? stand(t, seed), q, go);
  const sx = Math.sin(face * D) * .24, sz = -Math.cos(face * D) * .24; crowd.draw(who, q, x, Math.max(world.ground(x, z), world.ground(x + sx, z + sz), world.ground(x - sx, z - sz)), z, face); return [x, z, face];   // on a step both feet clear the edge
}
export const bearing = (x, z, tx, tz) => Math.atan2(tx - x, -(tz - z)) / D;
