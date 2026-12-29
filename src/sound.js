// Every sound is made here from sums of tones and noise; nothing is a recording.
import { claps, crows } from './claps.js';
const R = 32000; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, TAU = Math.PI * 2;
const make = (sec, f) => { const a = new Float32Array(Math.ceil(sec * R)); for (let i = 0; i < a.length; i++) a[i] = f(i / R, i); return a; };
const noise = () => rnd() * 2 - 1;
function band(a, lo, hi) { let l = 0, h = 0; const x = 1 - Math.exp(-TAU * hi / R), y = 1 - Math.exp(-TAU * lo / R); for (let i = 0; i < a.length; i++) { l += x * (a[i] - l); h += y * (l - h); a[i] = l - h; } return a; }
const loop = (a, s = .6) => { const n = Math.floor(s * R), o = a.slice(0, a.length - n); for (let i = 0; i < n; i++) { const k = i / n; o[i] = a[i] * Math.sqrt(k) + a[o.length + i] * Math.sqrt(1 - k); } return o; };
const norm = (a, p) => { let m = 1e-6; for (const v of a) m = Math.max(m, Math.abs(v)); for (let i = 0; i < a.length; i++) a[i] *= p / m; return a; };
const add = (a, b, at, g = 1) => { const o = Math.floor(at * R); for (let i = 0; i < b.length && o + i < a.length; i++) a[o + i] += b[i] * g; return a; };

const strike = f0 => make(2.6, t => [[1, 1, 1.6], [1.51, .6, 2.2], [2.32, .7, 2.6], [2.74, .45, 3.4], [3.76, .35, 5], [5.1, .2, 8]].reduce((s, [r, g, d]) => s + g * Math.sin(TAU * f0 * r * t) * Math.exp(-d * t), 0) * Math.min(1, t * 900));
const chirp = (f, d, n, sweep) => { const a = new Float32Array(Math.ceil((d + .05) * n * R)); for (let k = 0; k < n; k++) { let p = 0; add(a, make(d, t => { p += TAU * (f + sweep * Math.sin(Math.PI * t / d * 1.4)) / R; return Math.sin(p) * Math.sin(Math.PI * t / d) ** 2; }), k * (d + .045)); } return a; };
const flute = (f, d) => { let p = 0, n = 0; return make(d + .25, t => { const v = Math.min(1, Math.max(0, (t - .25) * 2)) * .012 * Math.sin(TAU * 5.1 * t), g = Math.min(1, t * 9) * (t > d ? Math.max(0, 1 - (t - d) / .25) : 1); p += TAU * f * (1 + v - .03 * Math.exp(-t * 22)) / R; n += .25 * (noise() - n); return g * (Math.sin(p) + .28 * Math.sin(2 * p) + .09 * Math.sin(3 * p) + n * .16); }); };
const pluck = f => { const N = Math.round(R / f), b = Array.from({ length: N }, noise); let k = 0; return make(2.4, () => { const j = (k + 1) % N, v = b[k]; b[k] = (b[k] + b[j]) * .4982; k = j; return v; }); };
function tune() {                                                                     // an air of its own for the story, in a pentatonic scale
  const beat = .62, N = [0, 2, 4, 7, 9, 12, 14, 16], base = 293.7, f = n => base * 2 ** (N[n] / 12), a = new Float32Array(Math.ceil(64 * beat * R));
  const mel = [[2, 3], [3, 1], [4, 2], [3, 1], [2, 1], [1, 3], [0, 1], [1, 4], [2, 2], [3, 1], [5, 1], [4, 3], [3, 1], [2, 4], [-1, 4], [3, 3], [4, 1], [5, 2], [6, 1], [5, 1], [4, 3], [3, 1], [2, 4], [1, 2], [2, 1], [3, 1], [1, 2], [0, 6], [-1, 4]]; let t = 0;
  for (const [n, d] of mel) { if (n >= 0) add(a, flute(f(n), d * beat * .94), t, .24); t += d * beat; }
  for (let b = 0; b < 32; b++) { const r = [0, 0, 7, 7, 9, 9, 7, 7][Math.floor(b / 2) % 8]; for (const [k, o] of [[0, 0], [.5, 7], [1, 12], [1.5, 16]]) add(a, pluck(base / 2 * 2 ** ((r + o - (r > 6 ? 12 : 0)) / 12)), (b * 2 + k) * beat, k ? .10 : .17); }
  const d = Math.floor(.31 * R); for (let i = d; i < a.length; i++) a[i] += a[i - d] * .27; return a;
}
function tread(sec, rate, feet, hard) { const a = new Float32Array(sec * R); for (let v = 0; v < feet; v++) for (let i = 0; i < Math.floor(sec * rate) - 1; i++) { const s = band(make(.11, t => noise() * Math.exp(-(30 + 14 * hard) * t) * Math.min(1, t * 300)), 120, 900 + 900 * hard); add(a, s, i / rate + v * .17 + .03 * rnd(), (v ? .5 : 1) * (.7 + .3 * rnd())); } return norm(a, .5); }
export const RECIPES = {
  bell: () => norm(strike(610), .8), bells: () => { const a = new Float32Array(5.2 * R), b = strike(610); for (let i = 0; i < 9; i++) add(a, b, i * .3, .6 + .3 * (i % 2)); return norm(a, .85); },
  ting: () => { const b = make(.5, t => (Math.sin(TAU * 2350 * t) + .6 * Math.sin(TAU * 3920 * t)) * Math.exp(-9 * t)), a = new Float32Array(.9 * R); [0, .11, .3, .41].forEach(q => add(a, b, q, .5)); return norm(a, .5); },
  whistle: () => norm(make(.75, t => (Math.sin(TAU * (2950 * t + 5 * Math.sin(TAU * 34 * t) / 6)) + .4 * noise()) * Math.min(1, t * 60) * Math.min(1, (.75 - t) * 14)), .5),
  kick: () => norm(make(.22, t => Math.sin(TAU * (130 * t - 160 * t * t)) * Math.exp(-22 * t) + .5 * noise() * Math.exp(-90 * t)), .9),
  net: () => norm(band(make(.5, t => noise() * Math.exp(-7 * t) * Math.min(1, t * 40)), 1500, 6000), .35), post: () => norm(make(.9, t => (Math.sin(TAU * 410 * t) + .7 * Math.sin(TAU * 1130 * t) + .4 * Math.sin(TAU * 2210 * t)) * Math.exp(-6 * t)), .7),
  // Hands clapping, no voices. The draws of chance are the ones the first version took, so the sounds made after it stay the same.
  cheer: () => { for (let p = 0; p < 22; p++) { const d = .19 + rnd() * .09; rnd(); const end = 1.6 + rnd() * 1.8; for (let t = rnd() * .3; t < end; t += d * (.9 + rnd() * .2)) for (let k = 0; k <= Math.ceil(.05 * R); k++) rnd(); } return claps(42, 6, .5); },
  ping: () => { const a = new Float32Array(.7 * R); [[880, 0], [1318, .11]].forEach(([f, q]) => add(a, make(.5, t => Math.sin(TAU * f * t) * Math.exp(-9 * t) * Math.min(1, t * 200)), q, .5)); return norm(a, .5); },
  splash: () => norm(band(make(.9, t => noise() * (Math.exp(-9 * t) + .35 * Math.exp(-4 * Math.abs(t - .25) * 3)) * Math.min(1, t * 60)), 350, 3200), .5),
  steps: () => tread(4, 2.1, 2, .5), runs: () => tread(4, 2.9, 3, .8),               // shoes on road and grass, walking and running
  ride: () => { const n = 4 * R, a = band(make(4, noise), 90, 420); for (let i = 0; i < n; i++) a[i] *= .5 + .2 * Math.sin(TAU * i / R * 1.5); const tick = band(make(.018, t => noise() * Math.exp(-260 * t)), 1800, 6500); for (let i = 0; i < 44; i++) add(a, tick, i * .0909, .35 + .2 * rnd()); const creak = make(.16, t => Math.sin(TAU * (820 * t + 500 * t * t)) * Math.sin(Math.PI * t / .16) ** 2); for (const q of [.4, 1.73, 3.07]) add(a, creak, q, .05); return loop(norm(a, .5), .3); },
  chalk: () => { const a = new Float32Array(1.6 * R), s = band(make(.13, t => noise() * Math.sin(Math.PI * t / .13)), 2200, 7000); for (let i = 0; i < 8; i++) add(a, s, i * .2 + rnd() * .04, .6 + rnd() * .4); return norm(a, .3); },
  birds: () => { const a = new Float32Array(16 * R); for (let i = 0; i < 26; i++) add(a, rnd() < .6 ? chirp(2600 + rnd() * 1700, .06 + rnd() * .05, 2 + Math.floor(rnd() * 4), 500 * (rnd() - .4)) : chirp(1500 + rnd() * 500, .16, 2, 260), rnd() * 14.4, .12 + rnd() * .3); const at = []; for (let i = 0; i < 4; i++) { for (let k = 0; k < .34 * R; k++) rnd(); at.push(1 + rnd() * 13); } return loop(add(norm(a, .5), crows(a.length, at.sort((x, y) => x - y)), 0)); },
  street: () => { const a = band(make(9, noise), 40, 330); for (let i = 0; i < a.length; i++) a[i] *= .75 + .25 * Math.sin(TAU * i / R / 4.2); return loop(norm(a, .35)); },
  fan: () => loop(norm(make(4, t => (Math.sin(TAU * 50 * t) * .4 + noise() * .16) * (.8 + .2 * Math.sin(TAU * 4.5 * t))), .25)),
  crickets: () => loop(norm(make(6, t => Math.sin(TAU * 4300 * t) * Math.max(0, Math.sin(TAU * 26 * t)) * Math.max(0, Math.sin(TAU * 1.33 * t)) ** .5 + .5 * Math.sin(TAU * 3650 * t) * Math.max(0, Math.sin(TAU * 21 * t)) * Math.max(0, Math.sin(TAU * .9 * t + 1)) ** .5), .25)),
  tune: () => norm(tune(), .7),
  // A diesel engine's horn, and four pairs of wheels going over a rail joint. Last here, so the draws of chance above stay as they were.
  horn: () => norm(band(make(2.1, t => { const e = Math.min(1, t * 14) * Math.min(1, (2.1 - t) * 5); let a = 0; for (const f of [277, 349, 415]) for (let k = 1; k < 7; k++) a += Math.sin(TAU * f * k * t + k) / k; return a * e; }), 180, 2600), .6),
  rails: () => { const a = band(make(3.6, noise), 45, 300); for (let i = 0; i < a.length; i++) a[i] *= .55; const c = band(make(.09, t => noise() * Math.exp(-55 * t) + .8 * Math.sin(TAU * 92 * t) * Math.exp(-40 * t)), 60, 2200); for (let i = 0; i < 3; i++) [0, .14, .52, .66].forEach(q => add(a, c, i * 1.0 + q + .05, 1.5)); return norm(loop(a), .6); },
};
const LOOPS = new Set(['birds', 'street', 'fan', 'crickets', 'tune', 'steps', 'runs', 'ride']);

export class Sound {
  constructor(ctx) {
    this.ctx = ctx; this.buf = {}; this.beds = {}; this.out = ctx.createGain(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 5; this.out.connect(c).connect(ctx.destination); this.back = ctx.createGain(); this.back.connect(this.out); this.lines = []; this.said = {};
  }
  keep(n, a) { const b = this.ctx.createBuffer(1, a.length, R); b.copyToChannel(a, 0); this.buf[n] = b; }
  async build(names = Object.keys(RECIPES)) {
    names = names.filter(n => !this.buf[n]);
    try { const w = new Worker(new URL('./sound-worker.js', import.meta.url), { type: 'module' }); await new Promise((ok, no) => { w.onerror = no; w.onmessage = e => e.data ? this.keep(...e.data) : ok(); w.postMessage(names); }).finally(() => w.terminate()); }
    catch { for (const n of names) if (!this.buf[n]) { this.keep(n, RECIPES[n]()); await new Promise(r => setTimeout(r)); } }          // no worker: make them here
  }
  play(n, g = 1, when = 0) { if (!this.buf[n]) return; const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.buf[n]; v.gain.value = g; s.connect(v).connect(this.out); s.start(when); }
  // Recorded lines: { id: bytes }. Speaking lowers the background and shot cues stay as they are.
  async load(bytes) { await Promise.all(Object.entries(bytes).map(async ([id, b]) => { try { this.said[id] = await this.ctx.decodeAudioData((await b).slice(0)); } catch {} })); }
  say(id, late = 0, when = this.ctx.currentTime) {
    const b = this.said[id]; if (!b) return false; if (late >= b.duration) return true; const s = this.ctx.createBufferSource(), v = this.ctx.createGain(), g = this.back.gain, end = when + b.duration - late; s.buffer = b; v.gain.value = 1.3; s.connect(v).connect(this.out); s.start(when, late); this.lines.push({ s, v });
    g.cancelScheduledValues(when); g.setTargetAtTime(.2, Math.max(0, when - .1), .12); g.setTargetAtTime(1, end + .15, .4); s.onended = () => { this.lines = this.lines.filter(l => l.s !== s); }; return true;
  }
  // A piece of one longer recording: where it starts, how long it is, which side it comes from, a little higher or lower.
  cut(id, [from, len], pan = 0, rate = 1, g = 1) { const b = this.said[id]; if (!b) return false; const c = this.ctx, s = c.createBufferSource(), v = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; p.pan.value = pan; s.connect(v).connect(p).connect(this.out); s.start(0, from, len); this.lines.push({ s, v }); s.onended = () => { this.lines = this.lines.filter(l => l.s !== s); }; return true; }
  // A song from a file joins the backgrounds, so speech lowers it too. It is fetched only when first wanted.
  song(el, g, slow = .35) { el.via ??= (() => { const v = this.ctx.createGain(); v.gain.value = 0; this.ctx.createMediaElementSource(el).connect(v).connect(this.back); return v; })(); el.via.gain.setTargetAtTime(g, this.ctx.currentTime, slow); }
  // The engine of a motorbike: v is its speed in metres a second, g how loud. Silent when g is 0.
  hum(v, g) {
    if (!this.engine) { if (!g) return; const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), l = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(), b = c.createGain(); o.type = 'sawtooth'; o2.type = l.type = 'square'; f.type = 'lowpass'; a.gain.value = b.gain.value = 0; o.connect(f); o2.connect(f); f.connect(a).connect(this.out); l.connect(b).connect(a.gain); for (const q of [o, o2, l]) q.start(); this.engine = { o, o2, l, f, a, b }; }
    const { o, o2, l, f, a, b } = this.engine, t = this.ctx.currentTime, q = 38 + v * 9; o.frequency.setTargetAtTime(q, t, .12); o2.frequency.setTargetAtTime(q / 2, t, .12); l.frequency.setTargetAtTime(11 + v * 2.2, t, .1); f.frequency.setTargetAtTime(260 + v * 70, t, .1); a.gain.setTargetAtTime(g, t, .1); b.gain.setTargetAtTime(g * .45, t, .1);
  }
  // The train: wheels over the joints, faster with its speed v (metres a second); g how loud. Silent when g is 0.
  rail(v, g) {
    if (!this.track) { if (!g || !this.buf.rails) return; const s = this.ctx.createBufferSource(), a = this.ctx.createGain(); s.buffer = this.buf.rails; s.loop = true; a.gain.value = 0; s.connect(a).connect(this.back); s.start(); this.track = { s, a }; }
    const t = this.ctx.currentTime; this.track.s.playbackRate.setTargetAtTime(Math.max(.12, v / 17), t, .2); this.track.a.gain.setTargetAtTime(g * Math.min(1, .12 + v / 9), t, .25);
  }
  quiet() { const t = this.ctx.currentTime; for (const { s, v } of this.lines) { v.gain.setTargetAtTime(0, t, .04); s.stop(t + .2); } if (this.lines.length) { this.back.gain.cancelScheduledValues(t); this.back.gain.setTargetAtTime(1, t, .3); } this.lines = []; }
  // Which backgrounds should be heard, and how loud: { birds: .5, tune: .3 }
  bed(want, when = this.ctx.currentTime, fade = 1.1) {
    for (const n of LOOPS) { const g = want[n] || 0; let b = this.beds[n]; if (!b) { if (!g || !this.buf[n]) continue; const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.buf[n]; s.loop = true; v.gain.setValueAtTime(0, when); s.connect(v).connect(this.back); s.start(when); b = this.beds[n] = { v, g: 0 }; }
      if (b.g !== g) { b.v.gain.cancelScheduledValues(when); b.v.gain.setValueAtTime(b.g, when); b.v.gain.linearRampToValueAtTime(g, when + fade); b.g = g; } }
  }
}
