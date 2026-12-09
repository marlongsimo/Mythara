(() => {
  let now = 0; const base = 1796126400000;
  performance.now = () => now;
  Date.now = () => base + now;
  let id = 1; const timers = new Map(); let raf = new Map();
  window.setTimeout = (fn, d = 0, ...a) => { const i = id++; timers.set(i, { t: now + Math.max(0, +d || 0), fn, a }); return i; };
  window.setInterval = (fn, d = 0, ...a) => { const iv = Math.max(1, +d || 0), i = id++; timers.set(i, { t: now + iv, fn, a, iv }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (fn) => { const i = id++; raf.set(i, fn); return i; };
  window.cancelAnimationFrame = (i) => { raf.delete(i); };
  const anims = () => { try { for (const a of document.getAnimations()) { if (a.__t0 === undefined) { a.__t0 = now; a.pause(); } a.currentTime = now - a.__t0; } } catch (e) {} };
  window.__step = (ms, malen = true) => {
    const end = now + ms;
    for (let k = 0; k < 5000; k++) {
      let best = null, bi; for (const [i, t] of timers) if (t.t <= end && (!best || t.t < best.t)) { best = t; bi = i; }
      if (!best) break;
      if (best.t > now) now = best.t;
      if (best.iv) best.t += best.iv; else timers.delete(bi);
      try { typeof best.fn === 'function' ? best.fn(...best.a) : (0, eval)(best.fn); } catch (e) { console.error(e); }
    }
    now = end;
    if (malen) { const q = raf; raf = new Map(); for (const fn of q.values()) { try { fn(now); } catch (e) { console.error(e); } } }
    anims();
    return now;
  };
})();
