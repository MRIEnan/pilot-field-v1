// The campus: loads what blender/export_web.py wrote and lights it. Metres: x east, y up, z south.
import { pub } from './pub.js';
import * as THREE from 'three';
import { rickshaw } from './rickshaw.js';

const chunk = THREE.ShaderChunk;
chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );',
  'color = agxDefaultContrastApprox( color ); color = pow( max( color, 0. ), vec3( 1.22 ) ) * 1.06; color = max( mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.16 ), 0. );');

// sun: bearing, height | the same skies as blender/mood.py, plus the hour of the match.
export const MOODS = {
  morning: { name: 'সকাল', sun: [124, 15, [1, .74, .48], 4.6], sky: [[.30, .44, .60], [.80, .74, .64], [1, .72, .40], .9, .85], haze: [[.80, .73, .62], 18, 430, .86, .38, 14], fill: 2.1, exposure: .1 },
  noon: { name: 'দুপুর', sun: [186, 44, [1, .95, .86], 4.6], sky: [[.20, .42, .78], [.66, .78, .88], [1, .97, .9], .25, 1.2], haze: [[.68, .78, .87], 60, 1500, .6, .8, 60], fill: 2.3, exposure: -.62 },
  match: { name: 'বিকেল', sun: [232, 24, [1, .80, .54], 5], sky: [[.24, .40, .66], [.86, .76, .62], [1, .78, .48], .7, 1.0], haze: [[.82, .74, .62], 50, 1100, .6, .7, 40], fill: 1.8, exposure: -.12 },
  dusk: { name: 'সন্ধ্যা', sun: [243, 8, [1, .46, .20], 5], sky: [[.20, .22, .42], [.92, .48, .28], [1, .50, .18], 1.1, .7], haze: [[.70, .42, .32], 40, 1300, .7, .6, 30], fill: 1.9, exposure: .3 },
  night: { name: 'রাত', sun: [130, 48, [.48, .60, 1], .3], sky: [[.006, .010, .028], [.030, .040, .075], [.2, .3, .5], .2, 1], haze: [[.022, .028, .05], 30, 700, .7, .6, 25], fill: 2.6, exposure: 1.4 },
};
const LAMPS = [[-49.3, 12], [-46.2, -6.5], [-43.2, -25], [-57.8, 6], [-53.6, -18], [-49, -42], [43, 42], [-20, 29.5], [10, 35.5], [30, 40], [68, 50], [22, -27], [76, 12], [-82, 30], [-90, 0], [-76, -40]].map(([e, n]) => new THREE.Vector3(e, 5.2, -n));
const CUT = new Set(['net', 'stain', 'moss', 'ring', 'leaf', 'lattice', 'bars', 'xrail', 'leaves', 'leaves2', 'frond', 'parch']);
const PANES = new Set(['town', 'town2', 'town3', 'town4', 'garden', 'zwin']);

export const U = { hazeC: { value: new THREE.Color() }, hazeA: { value: new THREE.Vector4() }, hazeH: { value: 1 }, time: { value: 0 }, night: { value: 0 }, lamps: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
  detail: { value: null }, env: { value: null }, sunD: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() } };
// Which photograph lies on which paint: [layer of detail.webp, metres a tile covers, brightness, relief]; 'w_' maps are laid over the walls in metres.
const LAY = { plaster: [0, 2.4, 0, .55], old: [1, 3.2, 0, 1], brick: [2, 1.1, 0, .85], r_conc: [3, 2.6, 0, .8], ground: [6, 2, 1, .9], townground: [6, 2, 1, .9], field: [5, 1.7, 1, .9], farm: [5, 2.2, 1, .8], tin: [3, 2.2, .5, .4], roofs: [3, 2.4, .8, .7], town: [0, 2.4, .8, .5], town2: [0, 2.4, .8, .5], town3: [0, 2.4, .8, .5], town4: [0, 2.4, .8, .5], '': [0, 1.4, .45, .3] };
const WALL = { plaster: ['w_plaster', 2.4], old: ['w_old', 3.2], brick: ['w_brick', 1.1], r_conc: ['w_conc', 2.6] };

const LINEAR = 'vColor.rgb = vColor.rgb * ( vColor.rgb * ( vColor.rgb * .305306 + .682171 ) + .012523 );';
export function dress(mat, { srgb = false, sway = 0, panes = false, soft = false, lay = null, wall = 0, ground = false, water = false, gloss = 0 } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float time;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n' + (srgb ? LINEAR : ''))
      .replace('#include <project_vertex>', `${sway ? 'float sw = max( transformed.y - 2., 0. ) * ' + sway.toFixed(3) + '; vec2 so = instanceMatrix[3].xz * .3 + transformed.xz; transformed.xz += sw * vec2( sin( time * 1.3 + so.x ), cos( time * 1.1 + so.y ) );' : ''}
        #include <project_vertex>
        vec4 wp4 = vec4( transformed, 1. );
        #ifdef USE_INSTANCING
          wp4 = instanceMatrix * wp4;
        #endif
        vW = ( modelMatrix * wp4 ).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform vec3 hazeC; uniform vec4 hazeA; uniform float hazeH, night; uniform vec3 lamps[6], sunD, sunC; uniform float time; uniform samplerCube env; ${lay ? 'uniform highp sampler2DArray detail; vec2 dq, dqb; vec3 fN; vec4 dt; float gk;' : ''}
      float hash3( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }`)
      .replace('#include <opaque_fragment>', `
        if ( night > 0. ) { vec3 n = inverseTransformDirection( normal, viewMatrix ); float g = 0.;
          for ( int i = 0; i < 6; i ++ ) { vec3 d = lamps[i] - vW; float r = dot( d, d ); g += ( .25 + .75 * max( dot( n, d ) / sqrt( r ), 0. ) ) / ( 3. + r ) * smoothstep( 900., 300., r ); }
          outgoingLight += diffuseColor.rgb * vec3( 1., .66, .36 ) * g * night * 7.;
          ${panes ? `vec3 fn = abs( n ); if ( fn.y < .5 && dot( diffuseColor.rgb, vec3( .333 ) ) < .16 ) { vec3 c = vec3( floor( vMapUv * vec2( ${panes === 4 ? '4.' : '1.'}, 1. ) ), floor( vW.y / 3.3 ) + floor( dot( vW.xz, n.xz ) * .5 ) ); float h = hash3( c ); if ( h > .66 ) outgoingLight += mix( vec3( 1., .56, .22 ), vec3( 1., .86, .62 ), fract( h * 37. ) ) * .5 * night; }` : ''} }
        #include <opaque_fragment>
        { float d = length( vW - cameraPosition ); float f = ( 1. - exp( - max( d - hazeA.x, 0. ) * 3. / hazeA.y ) ) * mix( exp( - max( vW.y, 0. ) / hazeH ), 1., hazeA.w ) * hazeA.z; gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeC, f ); }`);
    if (lay || wall) {
      const [ly, size, amp, bump] = lay ?? [0, 2, 0, 0], f = v => (+v).toFixed(3);
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
        { vec3 fx = dFdx( vW ), fy = dFdy( vW ); fN = normalize( cross( fx, fy ) ); vec3 an = abs( fN ); if ( an.y > .75 ) { dq = vW.xz; dqb = vec2( 1., -1. ); } else if ( an.x > an.z ) dq = vec2( vW.z, - vW.y ); else dq = vec2( vW.x, - vW.y ); }
        ${wall ? `{ vec3 wt = texture2D( map, dq / ${f(wall)} ).rgb * 2.2; ${ly === 2 ? 'float wm = texture2D( map, dq / 7.3 ).g * 2.2; vec3 pc = diffuseColor.rgb; pc = mix( vec3( dot( pc, vec3( .3, .6, .1 ) ) ), pc, .72 ) * vec3( .82, 1.1, 1.1 ); diffuseColor.rgb = pc * wt * mix( 1., wm, .3 );' : `wt = mix( wt, vec3( texture2D( map, dq.yx / ${f(wall * 4.7)} ).g * 2.2 ), .35 ); diffuseColor.rgb *= wt * 1.02;`} }` : '#include <map_fragment>'}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float ly = ${f(ly)}, sz = ${f(size)}; vec3 c = diffuseColor.rgb; gk = 0.;
          ${ground ? `float hi = max( c.r, max( c.g, c.b ) ), lo = min( c.r, min( c.g, c.b ) ), sat = ( hi - lo ) / max( hi, .001 ); if ( fN.y * fN.y > .5 ) { if ( c.g > c.r * 1.04 && sat > .3 ) { ly = 5.; sz = 1.7; gk = 1.; } else if ( sat < .22 && hi < .2 ) { ly = 4.; sz = 2.6; } else if ( sat > .28 ) { ly = 6.; sz = 2.; } else { ly = 3.; sz = 2.4; } }` : ''}
          ${!ground && ly === 0 && amp < .5 ? 'bool bush = c.r > c.g * .22 && c.g > c.r * 1.25 && c.g > c.b * 1.5 && abs( fN.y ) < .97; if ( bush ) { ly = 5.; sz = .7; }' : ''}
          dt = texture( detail, vec3( dq / sz, ly ) ); float far = texture( detail, vec3( dq.yx / ( sz * 5.3 ), ly ) ).r * 2.; float near = 1. - smoothstep( 30., 160., length( vW - cameraPosition ) );
          diffuseColor.rgb *= mix( 1., mix( 1., dt.r * 2., .35 + .65 * near ) * mix( 1., far, .6 ), ${!ground && ly === 0 && amp < .5 ? `( bush ? 1.6 : ${f(amp)} )` : f(amp)} );
          ${ly === 0 && amp < .5 ? '' : `if ( abs( fN.y ) < .5 ) { float h = vW.y; float st = texture( detail, vec3( vec2( dq.x / 3.1, h / 23. ), 1. ) ).r * 2.; diffuseColor.rgb *= mix( 1., st, .22 ) * mix( vec3( .74, .70, .62 ), vec3( 1. ), smoothstep( .05, 1.1, h + ( st - 1. ) * .8 ) ); }`} }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 b = ( dt.gb * 2. - 1. ) * ${f(bump)} * ( 1. - smoothstep( 25., 90., length( vW - cameraPosition ) ) ); vec3 an = abs( fN ), t = an.y > .75 ? vec3( b.x, 0., - b.y ) : an.x > an.z ? vec3( 0., b.y, b.x ) : vec3( b.x, b.y, 0. ); normal = normalize( normal + mat3( viewMatrix ) * t ); }`);
    }
    if (!soft && !water) s.fragmentShader = s.fragmentShader.replace('        if ( night > 0. )', `        #ifdef FLAT_SHADED
          { vec3 wn = inverseTransformDirection( normal, viewMatrix ), ev = normalize( vW - cameraPosition ); if ( wn.y < .5 ) outgoingLight *= mix( .66, 1., smoothstep( .0, 1.5, vW.y ) );
          ${gloss ? `if ( env_on > .5 ) { float fr = .035 + .5 * pow( 1. - abs( dot( ev, wn ) ), 4. ); vec3 rr = reflect( ev, wn ); outgoingLight = mix( outgoingLight, textureLod( env, rr * vec3( -1., 1., 1. ), 2. ).rgb, fr * ${gloss.toFixed(2)} ) + sunC * pow( max( dot( rr, sunD ), 0. ), 40. ) * .25; }`.replace('if ( env_on > .5 )', '') : ''}
          ${panes ? `if ( abs( wn.y ) < .4 && dot( diffuseColor.rgb, vec3( .333 ) ) < .13 ) { vec3 rn = normalize( wn + .02 * sin( vW.yzx * 2.3 ) ); float fr = .10 + .7 * pow( 1. - abs( dot( ev, rn ) ), 4. ); outgoingLight = mix( outgoingLight, textureLod( env, reflect( ev, rn ) * vec3( -1., 1., 1. ), 1. ).rgb, fr ); }` : ''} }
        #endif
        if ( night > 0. )`);
    if (soft) s.fragmentShader = s.fragmentShader.replace('        if ( night > 0. )', `        { vec3 wn = inverseTransformDirection( normal, viewMatrix ), ev = normalize( vW - cameraPosition ); outgoingLight *= mix( .72, 1.12, smoothstep( -.7, .6, wn.y ) ); ${soft === 2 ? 'outgoingLight += diffuseColor.rgb * hazeC * vec3( .30, .36, .22 ) * ( 1. - night );' : ''}
          ${sway >= 0 && soft === 2 ? 'float thru = pow( max( dot( ev, sunD ), 0. ), 3. ) * .5 + .12 * max( dot( - wn, sunD ), 0. ); outgoingLight += diffuseColor.rgb * vec3( 1.1, 1.15, .45 ) * sunC * thru * .7;' : ''} }
        if ( night > 0. )`);
    if (water) s.fragmentShader = s.fragmentShader.replace('( p.x + p.y ) * p.z ); }', `( p.x + p.y ) * p.z ); }
        float wn2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( hash3( i.xyx ), hash3( ( i + vec2( 1, 0 ) ).xyx ), f.x ), mix( hash3( ( i + vec2( 0, 1 ) ).xyx ), hash3( ( i + vec2( 1, 1 ) ).xyx ), f.x ), f.y ); }
        float wave( vec2 p ) { return wn2( p * .45 + time * .16 ) * .5 + wn2( p * 1.3 - time * .3 ) * .22 + wn2( p * 3.4 + vec2( time * .55, 0. ) ) * .09 + wn2( p * 8.1 - vec2( 0., time * .8 ) ) * .035; }`)
      .replace('        if ( night > 0. )', `        { vec3 ev = vW - cameraPosition; float dist = length( ev ); ev /= dist; float e = .12 + dist * .004, h0 = wave( vW.xz ), k = .16 / ( 1. + dist * .012 ); vec3 wn = normalize( vec3( ( h0 - wave( vW.xz + vec2( e, 0. ) ) ) / e * k, 1., ( h0 - wave( vW.xz + vec2( 0., e ) ) ) / e * k ) );
          vec3 rd = reflect( ev, wn ); rd.y = abs( rd.y ); vec3 o = vW - vec3( -165., 1.6, 23. ), q = rd; if ( dot( o.xz, o.xz ) < 32000. ) { float b = dot( o, rd ), c = dot( o, o ) - 150. * 150.; q = o + rd * ( - b + sqrt( max( b * b - c, 0. ) ) ); }
          float fr = .03 + .97 * pow( 1. - max( dot( - ev, wn ), 0. ), 5. ); vec3 deep = outgoingLight * mix( .5, .8, wn2( vW.xz * .03 ) );
          outgoingLight = mix( deep, textureLod( env, q * vec3( -1., 1., 1. ), 1. ).rgb * .92, clamp( fr * 1.12, 0., 1. ) ) + sunC * pow( max( dot( reflect( ev, wn ), sunD ), 0. ), 420. ) * 2.5 / ( 1. + dist * .012 ); }
        if ( night > 0. )`);
    if (soft) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;');
  };
  mat.customProgramCacheKey = () => [srgb, sway, panes, soft, lay, wall, ground, water, gloss].join();
  return mat;
}

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  uniforms: { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() }, size: { value: 1 }, k: { value: 1 }, cloud: { value: .5 }, time: U.time },
  vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); p.z = 0.; gl_Position = p; }',
  fragmentShader: `varying vec3 d; uniform vec3 zen, hor, glow, dir; uniform float size, k, cloud, time;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
    float f5(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 6; i++) { a += w * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; w *= .5; } return a * 1.02; }
    void main(){ vec3 v = normalize(d); vec3 c = mix(hor, zen, smoothstep(0., .55, v.y)); float s = dot(v, dir);
      c = mix(c, glow, smoothstep(cos(size), 1., s) * .85) * k;
      if (v.y > .005 && cloud > 0.) { vec2 q = v.xz / (v.y + .14) * 1.15 + time * vec2(.006, .003); q += .35 * vec2(n(q * 1.7 + 9.), n(q * 1.7 + 31.));
        float m = f5(q), a = smoothstep(.50, .74, m) * smoothstep(.02, .22, v.y) * cloud, th = smoothstep(.50, .95, m), toward = f5(q + normalize(dir.xz + 1e-4) * .16);
        float lit = clamp(.62 + (m - toward) * 3.2, 0., 1.); vec3 shade = mix(hor, zen, .45) * .78, top = mix(vec3(dot(hor, vec3(.333))), glow, .5) * 1.5; vec3 cl = mix(shade, top, lit * (1. - .45 * th)) + glow * pow(max(s, 0.), 12.) * (1. - th) * .5;
        c = mix(c, cl * k, a * .92); }
      c += glow * k * smoothstep(.9993, .9997, s) * 6.;
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment> }`,
});

// Pictures a phone takes at half size.
const SMALL = new Set('detail w_old w_brick w_conc w_plaster townground field moss stain leaves leaves2 s_campus fenimap old roofs jali'.split(' ')), tex = (t, low) => pub(`tex/${low && SMALL.has(t) ? 'small/' : ''}${t}.webp`);
// The file holds every column of numbers as steps from the one before, low bytes first (tools/shrink.mjs); this lays the full buffer out again.
async function unpack(raw, { size, pack }) {
  const buf = new ArrayBuffer(size), all = new Uint8Array(buf); let o = 0, rest = performance.now();
  for (const [at, n, st, type, q] of pack) {
    if (!st) { all.set(raw.subarray(o, o + n), at); o += n; continue; }
    const out = new [Uint8Array, Int16Array, Uint32Array, Float32Array][type](buf, at, n), m = n / st;
    for (let c = 0; c < st; c++) { const b = raw[o++], a = o, a1 = o + m, a2 = a1 + m, a3 = a2 + m; let p = 0; for (let i = 0, j = c; i < m; i++, j += st) { const z = b === 0 ? 0 : b === 1 ? raw[a + i] : b === 2 ? raw[a + i] | raw[a1 + i] << 8 : b === 3 ? raw[a + i] | raw[a1 + i] << 8 | raw[a2 + i] << 16 : raw[a + i] | raw[a1 + i] << 8 | raw[a2 + i] << 16 | raw[a3 + i] << 24; p += (z >>> 1) ^ -(z & 1); out[j] = q === 1 ? p : p / q; } o += b * m; }
    if (performance.now() - rest > 40) { await new Promise(r => setTimeout(r)); rest = performance.now(); }
  }
  return buf;
}

export async function loadWorld(renderer, scene, low, progress) {
  const dat = fetch(pub('campus.dat')); dat.catch(() => {}); const meta = await fetch(pub('campus.json')).then(r => r.json());
  let hang = Promise.resolve(), fed = 0;   // the name boards go to the graphics card a few at a time
  const blank = document.createElement('canvas'), late = []; blank.width = blank.height = 4; { const g = blank.getContext('2d'); g.fillStyle = '#cfcabd'; g.fillRect(0, 0, 4, 4); }
  const loader = new THREE.TextureLoader(), maps = {}, waits = [], aniso = low ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const map = t => maps[t] ??= (() => { let done; waits.push(new Promise(r => done = r)); const later = t.startsWith('s_') || t === 'fenimap', m = later ? new THREE.Texture(blank) : loader.load(tex(t, low), done, undefined, done);
    if (later) { done(); m.needsUpdate = true; late.push(() => { const got = new THREE.ImageLoader().loadAsync(tex(t, low)).then(async im => { await im.decode?.().catch(() => {}); return im; }); got.catch(() => {}); hang = hang.then(() => got).then(im => { m.dispose(); m.image = im; m.needsUpdate = true; renderer.initTexture(m); if (performance.now() - fed > 10) return new Promise(r => setTimeout(r, 12)).then(() => { fed = performance.now(); }); }).catch(() => {}); }); }   // shop signs and name boards come after the first picture
    m.wrapS = m.wrapT = THREE.RepeatWrapping; m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = aniso; return m; })();
  waits.push(fetch(tex('detail', low)).then(q => q.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(im => { const n = im.width, c = new OffscreenCanvas(n, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, n, im.height).data.buffer), n, n, im.height / n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; U.detail.value = t; }));
  // The pictures are asked for beside the big file, not after it.
  for (const g of meta.groups) { const wall = !g.ground && WALL[g.tex]; if (wall) map(wall[0]); else if (g.tex && !(g.ground && ['old', 'plaster', 'r_conc', 'tin'].includes(g.tex))) map(g.tex); } for (const L of Object.values(meta.kinds)) for (const p of L) if (p.tex) map(p.tex);
  const res = await dat; let got = 0;
  const total = meta.zip, rd = res.body.getReader();
  const src = new ReadableStream({ async pull(c) { const { done, value } = await rd.read(); if (done) return c.close(); got += value.length; progress?.(Math.min(1, got / total)); c.enqueue(value); } });
  const buf = await unpack(new Uint8Array(await new Response(src.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), meta);
  const F = ([o, n]) => new Float32Array(buf, o, n), I16 = ([o, n]) => new Int16Array(buf, o, n), U8 = ([o, n]) => new Uint8Array(buf, o, n), U32 = ([o, n]) => new Uint32Array(buf, o, n), I8 = ([o, n]) => new Int8Array(buf, o, n);
  const root = new THREE.Group(), shade = [], pools = []; scene.add(root);
  for (const g of meta.groups) {
    const geo = new THREE.BufferGeometry(), near = g.where === 'near'; let ix = U32(g.idx);
    if (near && g.ground && !g.tex) { const c = U8(g.col), wet = [], dry = []; for (let i = 0; i < ix.length; i += 3) { const k = ix[i] * 4; (c[k + 1] > c[k] + 15 && c[k + 2] > c[k] + 8 ? wet : dry).push(ix[i], ix[i + 1], ix[i + 2]); } ix = new Uint32Array(dry); const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(F(g.pos), 3)); w.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); w.setIndex(wet);
      const m = new THREE.Mesh(w, dress(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), { srgb: true, water: true })); m.receiveShadow = true; m.frustumCulled = false; root.add(m); pools.push(m); }
    if (near && !g.ground && !g.tex) { const P = F(g.pos), C = U8(g.col), keep = []; for (let i = 0; i < ix.length; i += 3) { const a = ix[i], y = P[a * 3 + 1], x = P[a * 3], z = P[a * 3 + 2]; if (y < .4 && Math.max(P[ix[i + 1] * 3 + 1], P[ix[i + 2] * 3 + 1]) < .4 && C[a * 4 + 1] > C[a * 4] * 1.15 && C[a * 4 + 1] > C[a * 4 + 2] * 1.4 && x > -47 && x < 81 && z > -38 && z < 46) continue; keep.push(a, ix[i + 1], ix[i + 2]); } ix = new Uint32Array(keep); }   // the drawn tufts give way to real grass
    geo.setAttribute('position', near ? new THREE.BufferAttribute(F(g.pos), 3) : new THREE.BufferAttribute(I16(g.pos), 4, true));
    geo.setAttribute('uv', new THREE.BufferAttribute(F(g.uv), 2)); geo.setAttribute('color', new THREE.BufferAttribute(U8(g.col), 4, true)); geo.setIndex(new THREE.BufferAttribute(ix, 1));
    const wall = !g.ground && WALL[g.tex], plain = g.ground && ['old', 'plaster', 'r_conc', 'tin'].includes(g.tex), cut = CUT.has(g.tex), mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, map: wall ? map(wall[0]) : g.tex && !plain ? map(g.tex) : null, alphaTest: g.tex === 'net' ? .14 : g.tex === 'stain' || g.tex === 'moss' ? .02 : cut ? .42 : 0 });
    if (g.tex === 'stain' || g.tex === 'moss') { mat.transparent = true; mat.depthWrite = false; mat.polygonOffset = true; mat.polygonOffsetFactor = mat.polygonOffsetUnits = -1; }
    dress(mat, { srgb: true, panes: PANES.has(g.tex) && (g.tex === 'garden' ? 4 : 1), lay: cut ? null : plain || (g.ground && !g.tex) ? [3, 2.4, 1, .9] : LAY[g.tex] ?? null, wall: wall ? wall[1] : 0, ground: !!g.ground || g.tex === 'field' || g.tex === 'ground' });
    const m = new THREE.Mesh(geo, mat); m.position.set(...g.mid); m.scale.setScalar(g.s); m.castShadow = false; if (near && !g.ground && !['net', 'bars', 'lattice', 'stain', 'moss', 'xrail'].includes(g.tex)) shade.push([F(g.pos), U32(g.idx), g.tex === 'leaf' || g.tex === 'ring']); m.receiveShadow = near; m.frustumCulled = false; m.updateMatrixWorld(); m.matrixAutoUpdate = false; root.add(m);
  }
  { // One plain copy of everything big enough to matter throws the buildings' shadows: far cheaper than the painted meshes.
    const out = []; for (const [p, ix, open] of shade) if (!open) for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * nx + ny * ny + nz * nz < .02) continue; if (Math.max(p[a + 1], p[b + 1], p[c + 1]) < .5) continue; out.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]); }
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(out, 3)), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false; m.name = 'shade'; m.renderOrder = 99; root.add(m);
  }
  // Trees: full crowns near the field, light ones in the town.
  const inst = {}, R1 = low ? 60 : 125;
  for (const [k, L] of Object.entries(meta.trees)) for (let i = 0; i < L.length; i += 6) {
    const [x, y, z, r, s, sy] = L.slice(i, i + 6), d = Math.hypot(x - 12, z); if (low && d > 420) continue;
    const kind = /\d$/.test(k) && k !== 'slim' ? k.slice(0, -1) + (d < R1 ? 1 : 0) : k, near = d < 135;
    (inst[kind + (near ? '+' : '-')] ??= []).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(s, sy, s)));
  }
  for (const [key, L] of Object.entries(inst)) for (const p of meta.kinds[key.slice(0, -1)] || []) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(F(p.pos), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(F(p.uv), 2)); geo.setAttribute('normal', new THREE.BufferAttribute(I8(p.nrm).slice(), 3, true)); geo.setAttribute('color', new THREE.BufferAttribute(U8(p.col), 4, true));
    const near = key.endsWith('+'), mat = dress(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: p.tex ? map(p.tex) : null, alphaTest: p.tex ? .42 : 0 }), { srgb: true, soft: p.tex ? 2 : 1, sway: p.tex && near ? .012 : 0, lay: p.tex ? null : [8, .9, 1, 0] });
    const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = near; m.receiveShadow = false; m.frustumCulled = false; root.add(m);
    if (near && /1\+$/.test(key) && p.tex.startsWith('leaves') && !low) { const t = new THREE.InstancedMesh(geo, mat, L.length), e = new THREE.Matrix4().makeRotationY(2.2).scale(new THREE.Vector3(.95, .985, .95)); L.forEach((q, i) => t.setMatrixAt(i, q.clone().multiply(e))); t.castShadow = false; t.frustumCulled = false; root.add(t); }   // a second, turned set of sprays fills the crown
  }
  const props = {};
  for (const [k, p] of Object.entries(meta.props)) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(F(p.pos), 3)); geo.setAttribute('color', new THREE.BufferAttribute(U8(p.col), 4, true)); geo.setIndex(new THREE.BufferAttribute(U32(p.idx), 1));
    const m = new THREE.Mesh(geo, dress(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), { srgb: true })); m.castShadow = m.receiveShadow = true; m.position.set(...p.at); m.userData.home = m.position.clone(); scene.add(m); props[k] = m;
  }
  { const old = props.rickshaw, m = rickshaw(low); scene.remove(old); m.castShadow = m.receiveShadow = true; m.position.copy(old.position); m.userData.home = old.userData.home; scene.add(m); props.rickshaw = m; }
  await Promise.all(waits);
  const grass = turf(map('field'), low); await Promise.all(waits); scene.add(grass);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const sun = new THREE.DirectionalLight('#fff', 4), hemi = new THREE.HemisphereLight('#fff', '#888', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1536 : 3072); sun.shadow.bias = -.0005; sun.shadow.normalBias = .05; sun.shadow.radius = 2; scene.add(sun, sun.target, hemi);
  const cube = new THREE.WebGLCubeRenderTarget(low ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(.5, 1500, cube); eye.position.set(-165, 1.6, 23); scene.add(eye); const flat = c => { const q = new THREE.CubeTexture([...Array(6)].map(() => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; })); q.needsUpdate = true; return q; }, day = flat([176, 190, 200, 255]), dark = flat([3, 4, 8, 255]), plain = () => U.night.value > .9 ? dark : day; U.env.value = day; let clear = false;
  const dir = new THREE.Vector3(); let mood = '', stale = true, turn = 6, full = false; const whole = new URLSearchParams(location.search).has('film');
  let trunks = null; const ponds = meta.ponds.map(q => { const X = q.filter((_, i) => i % 2 === 0), Z = q.filter((_, i) => i % 2); return { q, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; });
  const { cell, n: N, mid } = meta.walk, bits = U8(meta.walk.bits), hts = U8(meta.height);
  const at = (x, z) => { const i = Math.floor((x - mid[0]) / cell + N / 2), j = Math.floor((z - mid[1]) / cell + N / 2); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  const kits = {}, world = {
    props, root, sun, hemi, low,
    // The same paints and trees, for what is built in the page (town.js).
    paint(t, { ground = false } = {}) { const wall = !ground && WALL[t]; return dress(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, map: wall ? map(wall[0]) : t ? map(t) : null }), { srgb: true, panes: PANES.has(t) && 1, lay: LAY[t] ?? (ground ? t ? LAY.townground : [3, 2.4, 1, .9] : null), wall: wall ? wall[1] : 0, ground }); },
    waterPaint: () => dress(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), { srgb: true, water: true }), leafPaint: () => dress(new THREE.MeshLambertMaterial({ vertexColors: true }), { srgb: true, soft: 1, lay: [5, 1.3, 1, 0] }),
    treeKit(k) { return kits[k] ??= (meta.kinds[k] || []).map(p => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(F(p.pos), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(F(p.uv), 2)); geo.setAttribute('normal', new THREE.BufferAttribute(I8(p.nrm).slice(), 3, true)); geo.setAttribute('color', new THREE.BufferAttribute(U8(p.col), 4, true)); if (p.idx) geo.setIndex(new THREE.BufferAttribute(U32(p.idx), 1)); return [geo, dress(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: p.tex ? map(p.tex) : null, alphaTest: p.tex ? .42 : 0 }), { srgb: true, soft: p.tex ? 2 : 1, lay: p.tex ? null : [8, .9, 1, 0] })]; }); },
    // What the ponds and window panes mirror: the town and sky seen from the middle of the dighi, taken again when the light changes.
    maps, fetchLate() { late.splice(0).forEach(f => f()); late.push = f => { f(); return 0; }; },
    // The reflection needs shaders of its own: they are prepared beside the running picture, and until then the water shows plain sky.
    async prepareMirror(learn) { const all = []; for (const o of [root, sky]) o.traverse(q => { if (q.material && !pools.includes(q)) all.push(q); }); for (let i = 0; i < all.length; i += learn ? 6 : 1e9) { const few = all.slice(i, learn ? i + 6 : undefined), was = renderer.getRenderTarget(); renderer.setRenderTarget(cube, 0); const p = renderer.compileAsync({ traverse: f => few.forEach(f), traverseVisible() {} }, eye.children[0], scene); renderer.setRenderTarget(was); await p; } await learn?.(); clear = true; },
    mirror(cam) { if (stale && clear) { if (turn === 6) turn = 0; const was = scene.children.filter(o => o !== root && o !== sky && o !== eye && !o.isLight && o.visible); for (const o of [...was, ...pools]) o.visible = false; U.env.value = plain(); const sh = renderer.shadowMap.enabled; eye.updateMatrixWorld(); if (eye.coordinateSystem !== renderer.coordinateSystem) { eye.coordinateSystem = renderer.coordinateSystem; eye.updateCoordinateSystem(); }
      // One side a frame, so that no frame is long; all six at once where every frame is filmed.
      const back = renderer.getRenderTarget(), auto = cube.texture.mipmapsAutoUpdate; do { cube.texture.mipmapsAutoUpdate = turn === 5; renderer.setRenderTarget(cube, turn); renderer.render(scene, eye.children[turn]); } while (++turn < 6 && whole); cube.texture.mipmapsAutoUpdate = auto; renderer.setRenderTarget(back); if (turn === 6) { stale = false; full = true; } U.env.value = full ? cube.texture : plain(); for (const o of [...was, ...pools]) o.visible = true; } grass.userData.at.value.copy(cam.position); grass.visible = cam.position.y < 14 && Math.hypot(cam.position.x - 17, cam.position.z - 4) < 95; },
    get mood() { return mood; },
    // Tree trunks, for whoever roams freely.
    trunk(x, z) { if (!trunks) { trunks = new Map(); for (const [k, L] of Object.entries(meta.trees)) for (let i = 0; i < L.length; i += 6) if (Math.hypot(L[i] - 12, L[i + 2]) < 305) { const r = (/palm|slim|banana/.test(k) ? .17 : .3) * L[i + 4], id = Math.floor(L[i] / 4) + ',' + Math.floor(L[i + 2] / 4); trunks.get(id)?.push([L[i], L[i + 2], r]) ?? trunks.set(id, [[L[i], L[i + 2], r]]); } } const a = Math.floor(x / 4), b = Math.floor(z / 4); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of trunks.get((a + i) + ',' + (b + j)) ?? []) if (Math.hypot(x - t[0], z - t[1]) < t[2] + .24) return true; return false; },
    // How far inside a pond a place is, in metres; 0 on dry land.
    wet(x, z) { for (const p of ponds) { if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue; let ins = false, d = 1e9; for (let i = 0, j = p.q.length - 2; i < p.q.length; j = i, i += 2) { const ax = p.q[j], az = p.q[j + 1], bx = p.q[i], bz = p.q[i + 1]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) ins = !ins; const u = bx - ax, v = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - ax - u * k, z - az - v * k)); } if (ins) return d; } return 0; },
    ground(x, z) { const k = at(x, z); return k < 0 ? .1 : Math.max(hts[k] / 100 + .007, .02); },
    blocked(x, z) {
      { const u = x - 54.1, v = z + 53.4, a = .9865 * u - .1638 * v, o = .1638 * u + .9865 * v; if (a < -10.5 && a > -19.6 && o > 3.6 && o < 4.5 - .3 * (a + 10.5) && o < 6.3) return true; } // the wedge between the red wall and the planters, a dead end
      { const u = x - 43, v = z + 71; if (Math.abs(.9985 * u - .0572 * v) < 3.75 && Math.abs(.0572 * u + .9985 * v) < 5.25) return true; }           // the yellow shed with arches behind the school
      for (const [a, b] of [[0, 0], [.28, 0], [-.28, 0], [0, .28], [0, -.28]]) { const k = at(x + a, z + b); if (k < 0 || bits[k >> 3] >> (k & 7) & 1) return true; } return false;
    },
    setMood(id) { if (mood !== id) { stale = true; turn = 6; } mood = id; const m = MOODS[id], [az, el, c, p] = m.sun, a = az * Math.PI / 180, e = el * Math.PI / 180, [zen, hor, glow, size, k] = m.sky, u = skyMat.uniforms, [hc, start, depth, most, left, height] = m.haze;
      dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); sun.color.setRGB(...c); sun.intensity = p * 1.15; U.sunD.value.copy(dir); U.sunC.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
      u.zen.value.setRGB(...zen); u.hor.value.setRGB(...hor); u.glow.value.setRGB(...glow); u.size.value = size; u.k.value = k; u.dir.value.copy(dir); u.cloud.value = id === 'night' ? .15 : id === 'morning' ? .35 : .7;
      hemi.color.setRGB(...zen).lerp(new THREE.Color(...hor), .45).multiplyScalar(k); hemi.intensity = m.fill * 1.25; hemi.groundColor.setRGB(...hor).multiply(new THREE.Color(.46, .42, .3)).multiplyScalar(k);
      U.hazeC.value.setRGB(...hc).multiplyScalar(k); U.hazeA.value.set(start, depth, most, left); U.hazeH.value = height; U.night.value = id === 'night' ? 1 : id === 'dusk' ? .35 : 0; if (!full) U.env.value = plain(); renderer.toneMappingExposure = 2 ** m.exposure;
    },
    // Shadows cover a circle round what is being looked at; the grid step stops them crawling.
    focus(x, z, r, y = 0) {
      const c = sun.shadow.camera, st = 2 * r / sun.shadow.mapSize.x * 8; x = Math.round(x / st) * st; z = Math.round(z / st) * st; sun.target.position.set(x, y, z); sun.position.copy(dir).multiplyScalar(260).add(sun.target.position);
      if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 20; c.far = 460; c.updateProjectionMatrix(); sun.shadow.normalBias = r / 900; }
    },
    lampsNear(p) { if (!U.night.value) return; LAMPS.slice().sort((a, b) => a.distanceToSquared(p) - b.distanceToSquared(p)).slice(0, 6).forEach((l, i) => U.lamps.value[i].copy(l)); },
  };
  return world;
}

// The Assembly Hall's own axes: x along the front from its east end, o outward (towards the field).
export const hall = (x, o, y = .37) => [44 - .98498 * x - .17274 * o, y, 28.4 + .17274 * x - .98498 * o];

// Grass on the field: tufts that follow the camera, standing only where the field is green.
function turf(field, low) {
  const R = low ? 9 : 15, n = low ? 9000 : 42000, g = new THREE.InstancedBufferGeometry(), P = [], N = []; for (let b = 0; b < 5; b++) { const a = b * 2.4, x = Math.cos(a * 1.7) * .035 * (b ? 1 : 0), z = Math.sin(a * 1.7) * .035 * (b ? 1 : 0), w = .006, c = Math.cos(a), s = Math.sin(a), l = .35 + .2 * (b % 3), h = .7 + .3 * ((b * 7) % 5) / 4; P.push(x - c * w, 0, z - s * w, x + c * w, 0, z + s * w, x - s * l * .06, h, z + c * l * .06); for (let i = 0; i < 3; i++) N.push(0, 1, 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const q = new Float32Array(n * 4); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < q.length; i += 4) { q[i] = rnd() * 2 * R; q[i + 1] = rnd() * 2 * R; q[i + 2] = rnd(); q[i + 3] = rnd() * 6.283; } g.setAttribute('aT', new THREE.InstancedBufferAttribute(q, 4)); g.instanceCount = n;
  const at = { value: new THREE.Vector3() }, m = dress(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), base = m.onBeforeCompile;
  m.onBeforeCompile = s => { base(s); s.uniforms.camAt = at; s.uniforms.field = { value: field };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT; uniform vec3 camAt; uniform sampler2D field; varying vec3 vG;').replace('#include <begin_vertex>', `
      vec2 pw = aT.xy + floor( ( camAt.xz - aT.xy ) / ${(2 * R).toFixed(1)} + .5 ) * ${(2 * R).toFixed(1)}; vec2 fu = vec2( .0079388 * pw.x + .3651, .4511 - .0121977 * pw.y ); vec3 fc = textureLod( field, fu, 1. ).rgb;
      float gr = smoothstep( 1.12, 1.5, fc.g / max( fc.r, .01 ) ) * step( .012, fu.x ) * step( fu.x, .988 ) * step( .012, fu.y ) * step( fu.y, .988 ), away = distance( pw, camAt.xz ) / ${R.toFixed(1)}; float tall = ( .034 + .075 * aT.z * aT.z ) * mix( .25, 1., gr ) * step( .08 + .5 * aT.z * ( 1. - gr ), gr + .06 ) * ( 1. - smoothstep( .62, 1., away ) );
      float ca = cos( aT.w ), sa = sin( aT.w ); vec3 bp = position; bp.xz = mat2( ca, sa, - sa, ca ) * bp.xz * ( .7 + .6 * aT.z ) * ( 1. + .8 * away ); float hh = bp.y; bp.y *= tall; bp.xz += hh * hh * tall * .35 * vec2( sin( time * 1.6 + pw.x * .7 ), cos( time * 1.2 + pw.y * .6 ) ) * .5; if ( tall < .004 ) bp *= 0.;
      vec3 transformed = bp + vec3( pw.x, .1, pw.y ); vG = fc * mix( vec3( .62 ), vec3( 1.25, 1.3, .95 ), hh ) * ( .8 + .4 * aT.z );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb = vG;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;'); };
  m.customProgramCacheKey = () => 'turf'; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.userData.at = at; return o;
}
