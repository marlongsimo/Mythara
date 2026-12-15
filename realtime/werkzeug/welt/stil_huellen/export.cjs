const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const [stil, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:8790/vorschau/huelle.html?' + process.argv[4], { timeout: 120000 });
  await p.waitForFunction(() => window.__fertig === true, null, { timeout: 500000 });
  const h = await p.evaluate(() => window.__huellen); const info = {};
  fs.mkdirSync(out, { recursive: true });
  for (const [id, v] of Object.entries(h)) { fs.writeFileSync(out + '/' + id + (stil ? '@' + stil : '') + '.glb', Buffer.from(v.glb, 'base64')); info[id] = v.dreiecke; }
  console.log(JSON.stringify(info)); await b.close();
})();
