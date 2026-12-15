// Texttafel als durchsichtiges PNG: node tafel.cjs <szenen.html> <ziel.png> '<["Zeile1","Zeile2"]>' [unten|titel|mitte]
const { chromium } = require('playwright');
(async () => {
  const [html, ziel, zeilen, art] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + html); await p.addStyleTag({ content: 'html,body{background:transparent!important}' });
  await p.evaluate(() => window.bereit);
  await p.evaluate(([z, a]) => nurTafel(z, 1, a || 'unten'), [JSON.parse(zeilen), art]);
  await p.locator('#c').screenshot({ path: ziel, omitBackground: true });
  await b.close();
})();
