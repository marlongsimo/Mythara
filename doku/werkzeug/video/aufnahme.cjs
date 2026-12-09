// Bild-für-Bild-Aufnahme einer Schau-Szene: node aufnahme.mjs <szene> <format quer|hoch> <fps> <scale> <ausgabeordner> [maxSek] [extraQuery]
(async () => {
const { chromium } = require('playwright');
const fs = require('fs');
const [szene, format = 'quer', fpsS = '30', scaleS = '1', aus, maxS = '40', extra = ''] = process.argv.slice(2);
const fps = +fpsS, scale = +scaleS, maxSek = +maxS;
const [w, h] = format === 'hoch' ? [1080, 1920] : [1920, 1080];
fs.mkdirSync(aus, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
const page = await ctx.newPage();
const fehler = [];
page.on('pageerror', e => fehler.push(String(e)));
page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
await page.clock.install({ time: new Date('2026-12-01T12:00:00Z') });
const url = `http://localhost:8811/schau/${szene}.html?auto=1&format=${format}${extra}`;
await page.goto(url);
// Laden: Uhr in kleinen Schritten laufen lassen, bis die Szene läuft
let t0 = Date.now();
while (!(await page.evaluate(() => !!(window.__b && window.__b.laeuft)))) {
  await page.clock.runFor(100); await page.waitForTimeout(50);
  if (Date.now() - t0 > 240000) { console.error('Ladezeit überschritten'); break; }
}
console.error('läuft nach', ((Date.now() - t0) / 1000).toFixed(1), 's echt');
const dt = 1000 / fps; let n = 0; const start = Date.now();
while (n < maxSek * fps) {
  await page.clock.runFor(dt);
  await page.screenshot({ path: `${aus}/f${String(n).padStart(5, '0')}.png` });
  n++;
  if (n % fps === 0) {
    const fertig = await page.evaluate(() => !!window.SZENE_FERTIG);
    console.error(`${n / fps}s Szene, ${((Date.now() - start) / 1000).toFixed(0)}s echt`);
    if (fertig) break;
  }
}
if (fehler.length) console.error('FEHLER:', fehler.slice(0, 5).join('\n'));
await browser.close();
})();
