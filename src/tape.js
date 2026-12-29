// The story's pictures as a film, so that no phone or computer has to draw them; voices, songs, sounds and captions stay apart and follow its clock.
import { pub } from './pub.js';
import wide from './tape-wide.js'; import tall from './tape-tall.js';
const TAPES = { wide, tall }, PATIENCE = 14000;
// lost(): the film cannot be played, the story is drawn as before. wait(on): the network has to catch up.
export function buildTape({ lost, wait }) {
  const v = document.createElement('video'); Object.assign(v, { id: 'tape', muted: true, playsInline: true, preload: 'none', disablePictureInPicture: true, disableRemotePlayback: true }); v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; document.querySelector('#scene').after(v);
  let on = false, kind = '', want = false, held = false, since = 0, at = null, off = false;
  const T = () => TAPES[kind], from = i => (T().shots[i]?.[0] ?? 0) / T().fps, long = i => (T().shots[i]?.[1] ?? 0) / T().fps, shape = () => innerWidth / innerHeight < .9 ? 'tall' : 'wide';
  const lose = () => { if (off) return; off = true; const was = on; tape.stop(); lost(was); };
  const go = () => { if (want && on && !document.hidden) v.play().catch(e => { if (e.name === 'NotAllowedError' || e.name === 'NotSupportedError') lose(); }); };
  const load = () => { const k = shape(); if (k === kind && v.src) return; kind = k; v.src = pub(`story-${k}.mp4`); v.preload = 'auto'; v.load(); };
  const seek = () => { if (at !== null && v.readyState > 0) { v.currentTime = at; at = null; } };
  v.addEventListener('loadedmetadata', () => { seek(); go(); }); v.addEventListener('error', () => { if (v.src && on) lose(); });
  // The film shows itself with its first right picture; until then the last drawn one stays.
  const show = () => { if (on && at === null && v.readyState > 1 && !v.seeking) document.body.classList.add('taped'); }; for (const n of ['seeked', 'playing', 'timeupdate']) v.addEventListener(n, show);
  document.addEventListener('visibilitychange', () => { if (!on) return; document.hidden ? v.pause() : go(); });
  const tape = {
    video: v, get ok() { const a = innerWidth / innerHeight; return !off && !!TAPES[shape()].frames && (a < .66 || a > 1.3); }   // a nearly square window would see too little of either film
   , get on() { return on; }, long,
    // Where a jump lands; a hair inside the shot, so that the picture before it never flashes up.
    cue(i, t = 0) { on = true; load(); at = from(i) + t + .004; since = performance.now(); seek(); go(); },
    play(yes) { want = yes; yes ? go() : v.pause(); },
    stop() { on = want = false; at = null; if (held) { held = false; wait(false); } v.pause(); document.body.classList.remove('taped'); },
    // Seconds into shot i, or null while the picture is not there yet.
    time(i) {
      if (shape() !== kind) { const t = Math.max(0, v.currentTime - from(i)); tape.cue(i, t); }
      const there = at === null && !v.seeking && v.readyState > 2, now = performance.now(); if (there) since = now;
      const late = now - since > (held ? 0 : 260); if (late !== held) { held = late; wait(held); } if (now - since > PATIENCE && want) { lose(); return null; }
      const t = v.currentTime - from(i); if (there && t < -.5) { tape.cue(i, 0); return null; }   // a browser that lost the place is sent back to it
      return there ? t : null;
    },
  };
  return tape;
}
