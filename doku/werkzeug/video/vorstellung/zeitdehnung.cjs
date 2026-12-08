// Server-Uhr verlangsamen: virtuelle Zeit = R0 + (echt - R0) * K. Timer laufen entsprechend langsamer.
const K = +process.env.ZEIT_K || 1, R0 = +process.env.ZEIT_R0 || Date.now();
const echtNow = Date.now.bind(Date), RealDate = Date;
const v = () => R0 + (echtNow() - R0) * K;
class VDate extends RealDate { constructor(...a) { if (a.length === 0) super(v()); else super(...a); } static now() { return v(); } }
global.Date = VDate;
const st = global.setTimeout, si = global.setInterval;
global.setTimeout = (fn, d = 0, ...a) => st(fn, Math.max(0, +d || 0) / K, ...a);
global.setInterval = (fn, d = 0, ...a) => si(fn, Math.max(1, +d || 0) / K, ...a);
const { performance } = require('perf_hooks'); const pn = performance.now.bind(performance), p0 = pn();
try { performance.now = () => p0 + (pn() - p0) * K; } catch {}
