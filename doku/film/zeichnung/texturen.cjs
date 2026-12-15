// Erzeugt 3d/karte.png und 3d/wappen.png aus texturen.html
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2048, height: 1536 } });
  await p.goto('file://' + path.join(__dirname, 'texturen.html')); await p.evaluate(() => window.bereit);
  for (const n of ['karte', 'wappen']) {
    await p.evaluate(n => window[n](), n);
    await p.locator('#c').screenshot({ path: path.join(__dirname, '..', '3d', n + '.png') /* karte danach mit ffmpeg nach karte.jpg */, omitBackground: true });
  }
  await b.close();
})();
