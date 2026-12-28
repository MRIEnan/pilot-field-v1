// Looking about with a mouse without holding a button: one click gives the mouse to the head, Esc gives the pointer back.
// want() answers 'lock' where one looks about freely, 'wait' while buttons need the pointer for a moment, null elsewhere.
const AGAIN = 1400; // a browser refuses to take the pointer again this soon after Esc
export function gaze(canvas, { want, turn, show }) {
  let on = false, loose = false, parked = false, left = -9999, edge = 0;
  const held = () => document.pointerLockElement === canvas, tell = () => show(on && !parked);
  const drop = () => { on = loose = parked = false; edge = 0; if (held()) document.exitPointerLock(); tell(); };
  async function take(click) {
    on = true; loose = parked = false; edge = 0; tell();
    const ask = async () => { try { await canvas.requestPointerLock(); return true; } catch { return false; } };
    let ok = await ask(); if (!ok && on && performance.now() - left < AGAIN) { await new Promise(r => setTimeout(r, AGAIN)); ok = on && await ask(); }
    if (ok || !on) return; if (click) loose = true; else drop(); // some browsers never hide the pointer: then it turns the head as it moves, and goes on turning at the edges
  }
  document.addEventListener('pointerlockchange', () => { if (held()) { if (!on || parked) document.exitPointerLock(); } else if (on && !loose && !parked) { left = performance.now(); drop(); } });
  canvas.addEventListener('pointerleave', () => { edge = 0; }); addEventListener('blur', () => { if (on) drop(); });
  return {
    get on() { return on && !parked; }, get loose() { return loose; }, take, drop,
    move(e) { if (!on || parked || e.pointerType !== 'mouse') return false; const c = v => Math.max(-160, Math.min(160, v)); if (loose || held()) turn(c(e.movementX), c(e.movementY)); if (loose) { const u = e.clientX / innerWidth * 2 - 1; edge = Math.abs(u) > .84 ? Math.sign(u) * (Math.abs(u) - .84) * 3200 : 0; } return true; },
    // True when Esc was meant for the pointer and not for the page.
    esc() { if (on && parked) { drop(); return false; } if (on) { left = performance.now(); drop(); return true; } return performance.now() - left < 350; },
    tick(dt) { if (!on) return; const w = want(); if (!w) return drop(); if (w === 'wait' && !parked) { parked = true; edge = 0; if (held()) document.exitPointerLock(); tell(); } else if (w === 'lock' && parked) { if (loose) { parked = false; tell(); } else take(false); } if (edge && !parked) turn(edge * dt, 0); },
  };
}
