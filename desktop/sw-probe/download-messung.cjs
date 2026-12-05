// Misst den echten Erst-Download gegen riftmere.de: Testsitzung nur im Browser (nichts in der Datenbank), „Download starten“,
// Zeit bis ez-download fertig, danach 300 kleine Dateien über den Service Worker abrufen (Geschwindigkeit beim Spielen).
// Aufruf: node download-messung.cjs [max-Minuten] [Basis, z. B. http://localhost:8765/]. Ausgabe: Zeilen „ERGEBNIS …“ und „ABRUF …“.
const { chromium } = require("playwright");
(async () => {
  const maxMin = Number(process.argv[2] || 20), basis = process.argv[3] || "https://riftmere.de/";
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
  await p.goto(basis + "echtzeit/willkommen.html?sw=1");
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
  const speicher = await p.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).length; return o; }).catch(() => ({}));
  console.log("SPEICHER " + JSON.stringify(speicher));
  console.log(`ERGEBNIS plattform=${process.platform} fertig=${!!(letzt && letzt.fertig)} sekunden=${s} MB=${Math.round(((letzt && letzt.gesamt) || 0) / 1048576)} dateien=${JSON.stringify(letzt && letzt.dateien)} fehler=${(letzt && letzt.fehler) || "-"} belegtMB=${usage}`);
  // Abruf beim Spielen: 300 kleine Dateien (unter 64 KB) aus der Liste, nacheinander über die vom SW gesteuerte Seite
  const abruf = await p.evaluate(async () => {
    const l = await (await fetch("download-liste.json", { cache: "no-store" })).json();
    const klein = l.liste.filter((e) => e[1] < 65536 && e[3] !== 1 && /^img\//.test(e[0])).slice(0, 300);
    const t0 = performance.now(); let ok = 0, bytes = 0;
    for (const e of klein) { const r = await fetch("../" + e[0]); if (r.ok) { ok++; bytes += (await r.arrayBuffer()).byteLength; } }
    const t1 = performance.now(); let erneut = 0; for (const e of klein.slice(0, 100)) { const r = await fetch("../" + e[0]); if (r.ok) erneut++; }
    return { anzahl: klein.length, ok, kb: Math.round(bytes / 1024), ms: Math.round(t1 - t0), msJe: ((t1 - t0) / Math.max(1, klein.length)).toFixed(2), ms100: Math.round(performance.now() - t1), pakete: !!l.pakete };
  }).catch((e) => ({ fehler: e.message }));
  console.log("ABRUF " + JSON.stringify(abruf));
  // Zweiter Besuch (wie nach einem Neustart): es darf nichts mehr zu laden sein (Grundlage für Updates: nur Geändertes)
  letzt = null; const t2 = Date.now();
  await p.goto(basis + "echtzeit/willkommen.html?sw=1"); await p.waitForTimeout(10000);
  const zweit = await p.evaluate(() => ({ stand: window.EZDownload && window.EZDownload.stand && window.EZDownload.stand(), grund: window.EZDownload && window.EZDownload.grund, karte: !!(document.querySelector(".lkfrage") && !document.querySelector(".lkfrage").hidden) })).catch((e) => ({ fehler: e.message }));
  console.log("ZWEITER-BESUCH " + JSON.stringify({ ...zweit, ereignis: letzt, ms: Date.now() - t2 }));
  await b.close();
})().catch((e) => { console.log("ERGEBNIS fehler=" + e.message); process.exit(1); });
