// Schnelle Bild-für-Bild-Aufnahme mehrerer Shots: node rec.cjs <jobs.json>
// jobs.json: [{szene, shot, format, ui, fps, sek, out, ab?, vor?}]  (vor = Sekunden Vorlauf, die nicht gespeichert werden)
(async () => {
const { chromium } = require('playwright');
const fs = require('fs');
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const zeit = fs.readFileSync(__dirname + '/zeit.js', 'utf8');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
for (const j of jobs) {
  const done = j.out + '/FERTIG';
  if (fs.existsSync(done)) { console.error('übersprungen', j.out); continue; }
  const [w, h] = j.format === "hoch" ? [1080, 1920] : [1920, 1080]; const AUF = j.auf || 0.8;
  fs.mkdirSync(j.out, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const fehler = [];
  page.on('pageerror', e => fehler.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
  await page.addInitScript(zeit);
  const url = `http://localhost:8811/schau/${j.szene}.html?auto=1&format=${j.format}&shot=${j.shot}&ui=${j.ui}&saat=1&aufloesung=${AUF}${j.ab != null ? '&ab=' + j.ab : ''}${j.extra ? '&' + j.extra : ''}`;
  const t0 = Date.now();
  try {
    await page.goto(url);
    while (!(await page.evaluate(() => !!window.SZENE_LAEUFT))) {
      await page.evaluate(() => window.__step(100));
      await page.waitForTimeout(20);
      if (Date.now() - t0 > 300000) throw new Error('Ladezeit überschritten');
    }
    const tl = (Date.now() - t0) / 1000;
    const cdp = await ctx.newCDPSession(page);
    const dt = 1000 / j.fps, N = Math.round(j.sek * j.fps), V = Math.round((j.vor || 0) * j.fps), t1 = Date.now();
    for (let n = -V; n < N; n++) {
      await page.evaluate((d) => window.__step(d), dt);
      if (n < 0) continue;
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true });
      fs.writeFileSync(`${j.out}/f${String(n).padStart(5, '0')}.jpg`, Buffer.from(r.data, 'base64'));
    }
    const te = (Date.now() - t1) / 1000;
    console.error(`${j.szene}/${j.shot}/${j.format} ui${j.ui} ${j.fps}fps: Laden ${tl.toFixed(0)}s, ${N} Bilder in ${te.toFixed(0)}s (${(te / N).toFixed(2)} s/Bild)` + (fehler.length ? ' FEHLER: ' + fehler.slice(0, 3).join(' | ') : ''));
    fs.writeFileSync(done, JSON.stringify({ url, fehler, tl, te }));
  } catch (e) { console.error('ABBRUCH', url, String(e), fehler.slice(0, 3)); }
  await ctx.close();
}
await browser.close();
})();
