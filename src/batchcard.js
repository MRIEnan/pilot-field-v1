// "আমার ব্যাচ কার্ড": one picture, 1080 x 1350, drawn on the reader's own device.
import { portrait } from './alumni.js';
const BN = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), HEAD = '"Tiro Bangla", serif', TEXT = '"Anek Bangla Variable", "Nirmala UI", sans-serif';
export async function batchCard(p) {
  await Promise.all([document.fonts.load(`700 80px ${TEXT}`, p.name + 'ব্যাচ'), document.fonts.load(`400 80px ${HEAD}`, 'ফেনী')]).catch(() => {});
  const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const fit = (t, w, s, f, k) => { do g.font = `${k} ${s}px ${f}`; while (g.measureText(t).width > w && --s > 20); };
  // The old red building's arch, brick by brick, with the person standing in it.
  g.fillStyle = '#8a3427'; g.fillRect(0, 0, W, H); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let y = 0; y < H; y += 27) for (let x = -(y / 27 % 2) * 40; x < W; x += 80) { g.fillStyle = `hsl(${8 + rnd() * 7} ${50 + rnd() * 12}% ${29 + rnd() * 9}%)`; g.fillRect(x + 1.5, y + 1.5, 77, 24); }
  const arch = (x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };
  g.fillStyle = '#efe7d6'; arch(150, 150, 780, 740); g.fill(); g.save(); arch(182, 182, 716, 708); g.clip(); portrait(g, 182, 182, 716, 708, p); g.restore(); g.fillStyle = '#efe7d6'; g.fillRect(505, 112, 70, 92);
  g.fillStyle = '#f5eedd'; g.fillRect(60, 850, W - 120, 420); g.strokeStyle = '#1d1a18'; g.lineWidth = 6; g.strokeRect(60, 850, W - 120, 420); g.textAlign = 'center'; g.fillStyle = '#0c0a09'; fit(p.name, W - 200, 96, TEXT, 750); g.fillText(p.name, W / 2, 960);
  g.fillStyle = '#8a3427'; fit('ব্যাচ ' + BN(p.batch), W - 200, 78, HEAD, 400); g.fillText('ব্যাচ ' + BN(p.batch), W / 2, 1056); if (p.note) { g.fillStyle = '#3f3027'; fit(`“${p.note}”`, W - 190, 42, TEXT, 500); g.fillText(`“${p.note}”`, W / 2, 1130); }
  g.fillStyle = '#1d1a18'; fit('ফেনী সরকারি পাইলট উচ্চ বিদ্যালয়', W - 200, 46, HEAD, 400); g.fillText('ফেনী সরকারি পাইলট উচ্চ বিদ্যালয়', W / 2, 1226); g.fillStyle = '#fff'; g.font = `600 34px ${TEXT}`; g.fillText('পাইলট মাঠ', W / 2, 1322);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', .9));
}
