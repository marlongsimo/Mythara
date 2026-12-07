const { chromium, devices } = require("playwright");
(async () => { const b = await chromium.launch(); const S = process.argv[2];
 for (const [n, o] of [["handy", { ...devices["iPhone 13"], reducedMotion: "reduce" }], ["pc", { viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" }]]) {
  const c = await b.newContext(o); const p = await c.newPage(); await p.goto("http://localhost:8899/", { waitUntil: "networkidle" }).catch(()=>{});
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelectorAll("details").forEach((d, i) => { if (i < 3) d.open = true; }); });
  for (const [k, sel] of [["gruende", "#gruende-titel"], ["welt", "#welt-titel"], ["faq", "#faq-titel"]]) { await p.evaluate((s) => document.querySelector(s).scrollIntoView(), sel); await p.waitForTimeout(500); await p.screenshot({ path: `${S}/seo2-${k}-${n}.png` }); }
  await c.close(); } await b.close(); })();
