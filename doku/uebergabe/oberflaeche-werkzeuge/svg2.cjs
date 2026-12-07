const { chromium } = require("playwright"); const fs = require("fs");
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 143, height: 160 } });
  for (const f of process.argv.slice(2)) { await p.setContent(`<body style="margin:0;background:transparent">${fs.readFileSync(f, "utf8")}</body>`); await p.screenshot({ path: f.replace(".svg", ".png"), omitBackground: true, clip: { x: 0, y: 0, width: 143, height: 160 } }); } await b.close(); })();
