// "আমার ব্যাচ কার্ড": one picture, 1080 x 1350, drawn on the reader's own device.
import { pub } from './pub.js';
import { portrait } from './alumni.js';
import { school } from './schools.js';
const shot = id => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = pub(`ui/campus/${id}.webp`); });
const BN = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), HEAD = '"Tiro Bangla", serif', TEXT = '"Anek Bangla Variable", "Nirmala UI", sans-serif';
export async function batchCard(p) {
  const who = school(p.school), own = who.id === 'pilot', view = own ? null : await shot(who.id);
  await Promise.all([document.fonts.load(`700 80px ${TEXT}`, p.name + 'ব্যাচ'), document.fonts.load(`400 80px ${HEAD}`, 'ফেনী')]).catch(() => {});
  const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const fit = (t, w, s, f, k) => { do g.font = `${k} ${s}px ${f}`; while (g.measureText(t).width > w && --s > 20); };
  // The old red building's arch, brick by brick, with the person standing in it.
  g.fillStyle = '#8a3427'; g.fillRect(0, 0, W, H); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let y = 0; y < H; y += 27) for (let x = -(y / 27 % 2) * 40; x < W; x += 80) { g.fillStyle = `hsl(${8 + rnd() * 7} ${50 + rnd() * 12}% ${29 + rnd() * 9}%)`; g.fillRect(x + 1.5, y + 1.5, 77, 24); }
  // Another school's card: its own gate or building behind, and its own colour.
  if (!own) { g.fillStyle = who.ink; g.fillRect(0, 0, W, H); if (view) { const h = 900, k = Math.max(W / view.width, 1030 / view.height); g.drawImage(view, (W - view.width * k) / 2, -130, view.width * k, view.height * k); const f = g.createLinearGradient(0, 430, 0, h); f.addColorStop(0, who.ink + '00'); f.addColorStop(1, who.ink); g.fillStyle = f; g.fillRect(0, 430, W, H - 430); } }
  const arch = (x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };
  g.fillStyle = '#efe7d6'; if (own) { arch(150, 150, 780, 740); g.fill(); g.save(); arch(182, 182, 716, 708); g.clip(); portrait(g, 182, 182, 716, 708, p); g.restore(); g.fillStyle = '#efe7d6'; g.fillRect(505, 112, 70, 92); }
  else { arch(320, 390, 440, 500); g.fill(); g.save(); arch(342, 412, 396, 478); g.clip(); portrait(g, 342, 412, 396, 478, p); g.restore(); }
  g.fillStyle = '#f5eedd'; g.fillRect(60, 850, W - 120, 420); g.strokeStyle = '#1d1a18'; g.lineWidth = 6; g.strokeRect(60, 850, W - 120, 420); g.textAlign = 'center'; g.fillStyle = '#0c0a09'; fit(p.name, W - 200, 96, TEXT, 750); g.fillText(p.name, W / 2, 960);
  g.fillStyle = who.ink; fit('ব্যাচ ' + BN(p.batch), W - 200, 78, HEAD, 400); g.fillText('ব্যাচ ' + BN(p.batch), W / 2, 1056); if (p.note) { g.fillStyle = '#3f3027'; fit(`“${p.note}”`, W - 190, 42, TEXT, 500); g.fillText(`“${p.note}”`, W / 2, 1130); }
  g.fillStyle = '#1d1a18'; fit(who.name, W - 200, 46, HEAD, 400); g.fillText(who.name, W / 2, 1226); g.fillStyle = '#fff'; g.font = `600 34px ${TEXT}`; g.fillText('পাইলট মাঠ', W / 2, 1322);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', .9));
}
