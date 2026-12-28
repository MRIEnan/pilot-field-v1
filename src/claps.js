// Hands clapping and crows calling, each with its own run of chance so the other sounds stay as they were.
const R = 32000, TAU = Math.PI * 2; let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = () => rnd() * 2 - 1, g = () => (rnd() + rnd() + rnd() - 1.5) / .75;
const add = (a, b, at, k = 1, wrap) => { const o = Math.floor(at * R); for (let i = 0; i < b.length; i++) { const j = o + i; if (j < a.length) a[j] += b[i] * k; else if (wrap) a[j % a.length] += b[i] * k; } return a; };
const peak = a => { let m = 1e-9; for (const v of a) m = Math.max(m, Math.abs(v)); return m; }, norm = (a, p) => { const k = p / peak(a); return a.map(v => v * k); };
const ring = (x, f, bw) => { const r = Math.exp(-Math.PI * bw / R), c = 2 * r * Math.cos(TAU * f / R), k = (1 - r * r) * .5, y = new Float32Array(x.length); let a = 0, b = 0, p = 0, q = 0; for (let i = 0; i < x.length; i++) { const v = k * (x[i] - q) + c * a - r * r * b; q = p; p = x[i]; b = a; a = v; y[i] = v; } return y; };
const low = (x, f) => { const k = 1 - Math.exp(-TAU * f / R); let l = 0; return x.map(v => l += k * (v - l)); };
const air = (x, size, wet, sec = .7) => { const y = new Float32Array(x.length), T = []; for (let i = 0; i < 90; i++) { const t = size * (.25 + rnd()) + sec * rnd() ** 2 * .8; T.push([Math.floor(t * R), (rnd() < .5 ? -1 : 1) * Math.exp(-5 * t / sec)]); } const d = low(x, 2600); for (const [o, k] of T) for (let i = o; i < y.length; i++) y[i] += d[i - o] * k; const m = Math.sqrt(T.reduce((s, t) => s + t[1] ** 2, 0)); return x.map((v, i) => v + y[i] / m * wet); };
// One pair of hands: a sharp slap, then the hollow of the palms ringing for a hundredth of a second.
const hands = () => { const f = 750 + rnd() * 1050, dull = rnd(); return () => { const n = Math.floor(.075 * R), x = new Float32Array(n), late = .0008 + rnd() * .0022; for (let i = 0; i < n; i++) { const t = i / R; x[i] = noise() * (Math.exp(-t / .0011) + (t > late ? .7 * Math.exp(-(t - late) / .0035) : 0) + .06 * Math.exp(-t / .016)); } const f1 = f * (1 + .05 * g()), a = ring(x, f1, 260 + 200 * dull), b = ring(x, f1 * 2.3, 900), c = ring(x, 4300, 3000); return a.map((v, i) => v * 1.5 + b[i] * .8 + c[i] * (.55 - .4 * dull)); }; };
export function claps(people, near, wet) {
  seed = 670727255; const a = new Float32Array(3.6 * R);
  for (let p = 0; p < people; p++) { const clap = hands(), far = p < near ? .15 * rnd() : .35 + .65 * rnd(), gain = 1 / (1 + 4.2 * far), one = new Float32Array(a.length), every = .2 + rnd() * .13, stop = 1.7 + 1.35 * rnd() ** .8; let t = .02 + .42 * rnd() ** 1.6 + far * .05, k = 0;
    while (t < stop) { const fade = Math.min(1, .55 + k * .15) * (t > stop - .7 ? .45 + .55 * (stop - t) / .7 : 1); add(one, clap(), t, fade * (.75 + .5 * rnd())); t += every * (1 + .1 * g()) * (t > stop - .7 ? 1.18 : 1); k++; }
    add(a, low(one, 9000 - 6200 * far), 0, gain); }
  const y = air(a, .03, wet), n = y.length, e = Math.floor(.35 * R); for (let i = 0; i < e; i++) y[n - 1 - i] *= i / e; let s = 0; for (const v of y) s += v * v; const k = .055 / Math.sqrt(s / n); return y.map(v => .7 * Math.tanh(v * k / .7));   // as loud as the old one
}
// A house crow: a rough, uneven voice at about 450 Hz shaped by an opening beak ("kaa").
function caw(d, f0, rough) {
  const n = Math.floor((d + .04) * R), x = new Float32Array(n); let p = 0, jit = 1, amp = 1, odd = 0, hiss = 0, drift = 0;
  for (let i = 0; i < n; i++) { const u = i / R / d; if (u > 1) break; drift += .0009 * (noise() - drift * .4); const f = f0 * (.84 + .24 * Math.sin(Math.PI * Math.min(1, u * 1.15 + .08)) - .10 * u) * (1 + drift) * jit; p += f / R; if (p >= 1) { p -= 1; odd ^= 1; jit = 1 + rough * .055 * g(); amp = (1 - rough * .32 * odd) * (1 + rough * .2 * g()); } const pulse = Math.exp(-p * 9) - .11; hiss = noise(); x[i] = amp * (pulse + rough * .5 * hiss * Math.exp(-p * 4)); }
  const seg = [[0, .8], [.35, 1.08], [1, .9]], F = [[1080, 210, 1], [1720, 260, .85], [2750, 420, .5], [4100, 800, .16]], y = new Float32Array(n), H = 5; // the beak opens and closes: five short filters faded into each other
  for (let s = 0; s < H; s++) { const u = s / (H - 1), j = u < .35 ? 0 : 1, m = seg[j][1] + (seg[j + 1][1] - seg[j][1]) * (u - seg[j][0]) / (seg[j + 1][0] - seg[j][0]); const parts = F.map(([f, b, k]) => [ring(x, f * m, b), k]); for (let i = 0; i < n; i++) { const w = Math.max(0, 1 - Math.abs(i / R / d * (H - 1) - s)); if (w) for (const [q, k] of parts) y[i] += q[i] * k * w; } }
  for (let i = n - 1; i > 0; i--) y[i] -= .93 * y[i - 1];                               // a beak throws the high part of the voice forward
  for (let i = 0; i < n; i++) { const t = i / R; y[i] *= Math.min(1, t / .018) * Math.min(1, Math.max(0, d - t) / .075) ** 1.3 * (1 - .25 * t / d); } return norm(y, 1);
}
// One rough call at each of the given moments, in a stretch of so many samples.
export function crows(n, starts) {
  seed = 1303415114; const a = new Float32Array(n);
  starts.forEach((t, i) => { const f = 445 + 30 * g(), d = .35 + .06 * rnd(); add(a, low(caw(d, f, .75 + .3 * rnd()), 5820), t, i % 3 ? .85 : 1); rnd(); }); return air(a, .05, .45, .9).map(v => v * .345);
}
