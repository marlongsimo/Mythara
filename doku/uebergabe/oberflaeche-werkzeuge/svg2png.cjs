const { chromium } = require("playwright"); const fs = require("fs");
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 160, height: 160 } });
  const svg = fs.readFileSync(process.argv[2], "utf8").replace('width="640" height="640"', 'width="160" height="160"');
  await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`); await p.screenshot({ path: process.argv[3], omitBackground: true, clip: { x: 0, y: 0, width: 160, height: 160 } }); await b.close(); })();
