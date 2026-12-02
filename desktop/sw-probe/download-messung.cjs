// Misst den echten Erst-Download gegen riftmere.de: Testsitzung nur im Browser (nichts in der Datenbank), „Download starten“,
// Zeit bis ez-download fertig. Aufruf: node download-messung.cjs [max-Minuten]. Ausgabe: eine Zeile „ERGEBNIS …“.
const { chromium } = require("playwright");
(async () => {
  const maxMin = Number(process.argv[2] || 20);
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
  let letzt = null, start = 0; const t0 = Date.now();
  await p.exposeFunction("meld", (x) => { letzt = JSON.parse(x); });
  await p.addInitScript(() => {
    addEventListener("ez-download", (e) => window.meld(JSON.stringify(e.detail)));
    const jetzt = Math.floor(Date.now() / 1000);
    const sitz = { access_token: "x.eyJzdWIiOiJ0ZXN0In0.x", refresh_token: "r", token_type: "bearer", expires_in: 360000, expires_at: jetzt + 360000,
      user: { id: "00000000-0000-0000-0000-000000000000", aud: "authenticated", role: "authenticated", email: "test@example.invalid", is_anonymous: false, app_metadata: {}, user_metadata: {} } };
    try { localStorage.setItem("mr-rpg-auth", JSON.stringify(sitz)); localStorage.setItem("mr-merken", "1"); sessionStorage.setItem("mr-sitzung", "1"); } catch (e) {}
  });
  await c.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await p.goto("https://riftmere.de/echtzeit/willkommen.html?sw=1");
  await p.waitForSelector("#lkstart", { state: "visible", timeout: 60000 });
  console.log("Angebot:", JSON.stringify(letzt));
  start = Date.now(); await p.click("#lkstart");
  let zuletzt = 0;
  while (Date.now() - start < maxMin * 60000) {
    await p.waitForTimeout(5000);
    if (letzt && Date.now() - zuletzt > 30000) { zuletzt = Date.now(); console.log(Math.round((Date.now() - start) / 1000) + " s:", Math.round((letzt.geladen || 0) / 1048576) + " MB,", JSON.stringify(letzt.dateien)); }
    if (letzt && letzt.fertig) break;
  }
  const s = ((Date.now() - start) / 1000).toFixed(0);
  const usage = await p.evaluate(async () => { try { return Math.round((await navigator.storage.estimate()).usage / 1048576); } catch (e) { return -1; } });
  console.log(`ERGEBNIS plattform=${process.platform} fertig=${!!(letzt && letzt.fertig)} sekunden=${s} MB=${Math.round(((letzt && letzt.gesamt) || 0) / 1048576)} dateien=${JSON.stringify(letzt && letzt.dateien)} fehler=${(letzt && letzt.fehler) || "-"} belegtMB=${usage}`);
  await b.close();
})().catch((e) => { console.log("ERGEBNIS fehler=" + e.message); process.exit(1); });
