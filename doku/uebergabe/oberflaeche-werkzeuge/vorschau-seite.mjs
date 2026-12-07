import { createRequire } from "node:module"; const require = createRequire("/home/user/Mythara/realtime/package.json"); const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), W = process.argv[2], OUT = process.argv[3];
const TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".mp4": "video/mp4" };
const br = await chromium.launch();
for (const [nm, w, h] of [["handy", 844, 390], ["klein", 667, 375], ["pc", 1440, 900], ["hoch", 390, 844]]) {
  const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), p = await ctx.newPage();
  await ctx.route("http://seite.test/**", (r) => { let u = new URL(r.request().url()).pathname; if (u.endsWith("/")) u += "index.html"; const f = path.join(W, decodeURIComponent(u)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYP[path.extname(f)] || "application/octet-stream" }); });
  await ctx.route("https://mythara-echtzeit.onrender.com/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ welten: [{ id: "riftmere1", online: 37 }] }) }));
  await p.goto("http://seite.test/"); await p.waitForTimeout(2500);
  await p.screenshot({ path: OUT + "/seite-" + nm + ".png", fullPage: nm === "hoch" });
  await ctx.close(); }
await br.close();
