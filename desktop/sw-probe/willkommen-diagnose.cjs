// Diagnose für Systeme: Warum lädt der SW beim zweiten Besuch echtzeit/willkommen.html als „Update“ nach?
// Erst-Download, dann zwei weitere Besuche; je Besuch: EZDownload.stand(), grund, Cache-Eintrag willkommen.html (x-rift-h), „pruefen“.
const { chromium } = require("playwright");
(async () => {
  const basis = process.argv[2] || "https://riftmere.de/";
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
  const swlog = []; c.on("serviceworker", (w) => w.on("console", (m) => swlog.push(m.text().slice(0, 200))));
  let ev = []; await p.exposeFunction("meld", (x) => ev.push(JSON.parse(x)));
  await p.addInitScript(() => { addEventListener("ez-download", (e) => window.meld(JSON.stringify(e.detail)));
    const j = Math.floor(Date.now() / 1000); localStorage.setItem("mr-rpg-auth", JSON.stringify({ access_token: "x.eyJzdWIiOiJ0In0.x", refresh_token: "r", token_type: "bearer", expires_in: 360000, expires_at: j + 360000, user: { id: "00000000-0000-0000-0000-000000000000", aud: "authenticated", role: "authenticated", email: "t@example.invalid", is_anonymous: false, app_metadata: {}, user_metadata: {} } }));
    localStorage.setItem("mr-merken", "1"); sessionStorage.setItem("mr-sitzung", "1"); });
  await c.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  const blick = (name) => p.evaluate(async () => {
    const o = { stand: window.EZDownload && window.EZDownload.stand && await window.EZDownload.stand(), grund: window.EZDownload && window.EZDownload.grund };
    const k = await caches.open("rift-dateien"); const e = await k.match(new URL("willkommen.html", location.href).href);
    o.eintrag = e ? { x_rift_h: e.headers.get("x-rift-h"), laenge: (await e.clone().arrayBuffer()).byteLength } : null;
    const meta = await caches.open("rift-meta"); const idx = await meta.match(new URL("../__meta/index", location.href).href);
    if (idx) { const j = await idx.json(); o.index_willkommen = j["echtzeit/willkommen.html"]; }
    return o; }).then((o) => console.log(name + " " + JSON.stringify({ ...o, ereignisse: ev.map((x) => ({ art: x.art, dateien: x.dateien, fertig: x.fertig })) })));
  await p.goto(basis + "echtzeit/willkommen.html?sw=1"); await p.waitForSelector("#lkstart", { state: "visible", timeout: 60000 }); await p.click("#lkstart");
  const t0 = Date.now(); while (!(ev.length && ev[ev.length - 1].fertig) && Date.now() - t0 < 600000) await p.waitForTimeout(2000);
  await blick("NACH-ERSTDOWNLOAD");
  for (const n of ["BESUCH-2", "BESUCH-3"]) {
    ev = []; await p.goto(basis + "echtzeit/willkommen.html?sw=1"); await p.waitForTimeout(8000); await blick(n);
    await p.evaluate(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.postMessage({ t: "pruefen" })); await p.waitForTimeout(5000); await blick(n + "-NACH-PRUEFEN");
  }
  console.log("SWLOG " + JSON.stringify(swlog.slice(0, 10)));
  await b.close();
})();
