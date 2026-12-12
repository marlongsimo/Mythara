// Handy-Intro „Kein Download“: Adressleiste tippt riftmere.de, Fingertipp, Ladebalken, Weißblende. node phone.cjs <ausgabeordner> <hoch|quer>
// Bild für Bild (30 fps, 2,6 s): <out>/f00000.jpg …  Gestaltung: dunkles Browserfenster auf Handy-Verlauf, kein Markenname außer riftmere.de
(async () => {
const { chromium } = require('playwright'); const fs = require('fs'); const out = process.argv[2], fmt = process.argv[3] || 'hoch';
const [w, h] = fmt === 'hoch' ? [1080, 1920] : [1920, 1080]; fs.mkdirSync(out, { recursive: true });
const INT = 'data:font/woff2;base64,' + fs.readFileSync('/home/user/Mythara/fonts/inter-latin-600-normal.woff2').toString('base64');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: w, height: h } });
await p.setContent(`<html><head><style>@font-face{font-family:Inter;src:url(${INT});font-weight:600}
body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#2a2440,#0b0a14);font-family:Inter,sans-serif}
#bar{position:absolute;left:${w * .06}px;right:${w * .06}px;top:${h * .36}px;height:${h * .075}px;background:#f3f1f8;border-radius:${h * .04}px;box-shadow:0 12px 50px rgba(0,0,0,.6);display:flex;align-items:center;padding:0 ${w * .045}px;font-size:${h * .031}px;color:#1b1830}
#lock{width:${h * .03}px;height:${h * .03}px;border:3px solid #6a5acd;border-radius:6px;margin-right:${w * .03}px;opacity:.8}
#txt{white-space:nowrap}#cur{display:inline-block;width:3px;height:${h * .036}px;background:#6a5acd;vertical-align:middle;margin-left:3px}
#load{position:absolute;left:${w * .06}px;top:${h * .36 + h * .075 + 14}px;height:6px;width:0;background:linear-gradient(90deg,#6a5acd,#f4d48e);border-radius:3px}
#tap{position:absolute;width:${h * .06}px;height:${h * .06}px;border-radius:50%;background:rgba(255,255,255,.55);left:${w * .78}px;top:${h * .42}px;opacity:0;transform:scale(.6)}
#flash{position:absolute;inset:0;background:#fff;opacity:0}</style></head><body><div id=bar><div id=lock></div><div id=txt></div><span id=cur></span></div><div id=load></div><div id=tap></div><div id=flash></div></body></html>`);
await p.evaluate(() => document.fonts.ready);
const N = Math.round(2.6 * 30);
for (let i = 0; i < N; i++) { const t = i / 30; await p.evaluate((t) => {
  const s = 'riftmere.de', k = Math.max(0, Math.min(s.length, Math.floor((t - 0.2) / 0.085))); document.getElementById('txt').textContent = s.slice(0, k);
  document.getElementById('cur').style.opacity = Math.floor(t * 3) % 2 ? 0 : 1;
  const tap = document.getElementById('tap'), a = Math.max(0, Math.min(1, (t - 1.25) / 0.2)); tap.style.opacity = t > 1.25 && t < 1.7 ? a * 0.9 : 0; tap.style.transform = `scale(${0.6 + a * 0.6})`;
  document.getElementById('load').style.width = (t > 1.45 ? Math.min(1, (t - 1.45) / 0.8) : 0) * (innerWidth * .88) + 'px';
  document.getElementById('flash').style.opacity = t > 2.2 ? Math.min(1, (t - 2.2) / 0.3) : 0; }, t);
  await p.screenshot({ path: `${out}/f${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 }); }
await b.close(); })();
