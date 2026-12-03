/*
 * Riftmere – Ladefenster für den Erst-Download auf der Willkommensseite (Wunsch des Nutzers, 01.12.; Daten: Ereignis „ez-download“ und window.EZDownload von Systeme).
 * Erst bestätigen („Download starten“ → EZDownload.starten(), „Später“ schließt), dann Balken mit MB und Restzeit; „Ins Spiel“ öffnet die Karte wieder, solange nichts geladen ist;
 * Updates mit Bestätigung (wartet) als Karte, sonst schmales Band; fertig: alles weg; ohne Ereignis kein Fenster. Aufruf (im Ordner realtime): node test/download-willkommen-ui.test.mjs (nach node build.mjs)
 */
import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const WURZEL = new URL("../..", import.meta.url).pathname, TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const br = await chromium.launch(), G = 87 * 1048576;
try {
  for (const [nm, w, h, touch] of [["Handy quer", 844, 390, true], ["PC", 1280, 720, false]]) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: touch, userAgent: touch ? "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" : undefined }), p = await ctx.newPage(), fehler = []; p.on("pageerror", (e) => fehler.push(String(e)));
    await ctx.route("http://localhost:8790/**", (r) => { const d = join(WURZEL, decodeURIComponent(new URL(r.request().url()).pathname)); if (!existsSync(d)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: readFileSync(d), headers: { "content-type": TYP[extname(d)] || "application/octet-stream" } }); });
    await ctx.route("https://**", (r) => r.abort());
    await p.addInitScript(() => { try { sessionStorage.setItem("mr-gast", "1"); } catch (e) { /* egal */ } window.EZDownload = { stand: () => null, starten: () => { window.__gestartet = (window.__gestartet || 0) + 1; } }; });
    await p.goto("http://localhost:8790/echtzeit/willkommen.html"); await p.waitForTimeout(1200);
    /* das echte download.js (Systeme) setzt EZDownload selbst – für den Test wieder die Attrappe */
    await p.evaluate(() => { window.EZDownload = { stand: () => null, starten: () => { window.__gestartet = (window.__gestartet || 0) + 1; } }; });
    const send = (d) => p.evaluate((d) => dispatchEvent(new CustomEvent("ez-download", { detail: d })), d), sicht = (s) => p.evaluate((s) => { const e = document.querySelector(s); return Boolean(e && !e.hidden && e.offsetParent !== null); }, s);
    check(!(await sicht("#ladekarte")) && !(await sicht("#ladeband")), `${nm}: ohne Ereignis kein Ladefenster`);
    await send({ art: "erst", gesamt: G, geladen: 0, wartet: true }); await p.waitForTimeout(150);
    const frage = await p.evaluate(() => ({ text: document.getElementById("lktext").textContent, wlan: !document.querySelector(".lkwlan").hidden, lauf: !document.querySelector(".lklauf").hidden }));
    check(await sicht("#ladekarte") && /einmalig die Spieldaten laden \(ca\. 87 MB\)/.test(frage.text) && frage.wlan === touch && !frage.lauf, `${nm}: Hinweis vor dem Download, WLAN-Hinweis nur am Handy (${JSON.stringify(frage)})`);
    await p.click("#lkspaeter"); check(!(await sicht("#ladekarte")), `${nm}: „Später“ schließt die Karte`);
    await p.evaluate(() => document.getElementById("insspiel").click()); await p.waitForTimeout(150);
    check(await sicht("#ladekarte") && /willkommen/.test(p.url()), `${nm}: „Ins Spiel“ öffnet die Karte wieder, statt ohne Daten zu starten`);
    await p.click("#lkstart"); check((await p.evaluate(() => window.__gestartet)) === 1, `${nm}: „Download starten“ ruft EZDownload.starten()`);
    await send({ art: "erst", gesamt: G, geladen: Math.round(G * 0.36) }); await p.waitForTimeout(2000); await send({ art: "erst", gesamt: G, geladen: Math.round(G * 0.39) }); await p.waitForTimeout(150);
    const lauf = await p.evaluate(() => ({ mb: document.querySelector("#ladekarte .lmb").textContent, zeit: document.querySelector("#ladekarte .lzeit").textContent, breite: document.querySelector("#ladekarte .ladebalken i").style.width }));
    check(lauf.mb === "33,9 / 87,0 MB" && /^noch etwa/.test(lauf.zeit) && parseFloat(lauf.breite) === 39, `${nm}: Balken, MB und Restzeit (${JSON.stringify(lauf)})`);
    await send({ art: "erst", gesamt: G, geladen: G, fertig: true }); await p.waitForTimeout(100); check(!(await sicht("#ladekarte")), `${nm}: fertig – Karte weg`);
    await send({ art: "update", gesamt: 8 * 1048576, geladen: 2 * 1048576 }); await p.waitForTimeout(100);
    check(await sicht("#ladeband") && !(await sicht("#ladekarte")), `${nm}: kleines Update ohne Nachfrage im schmalen Band`);
    await send({ art: "update", gesamt: 8 * 1048576, geladen: 8 * 1048576, fertig: true }); await send({ art: "update", gesamt: 26 * 1048576, geladen: 0, wartet: true }); await p.waitForTimeout(100);
    check(await sicht("#ladekarte") && /Update ist ca\. 26 MB/.test(await p.evaluate(() => document.getElementById("lktext").textContent)), `${nm}: großes Update (ab 20 MB) mit Nachfrage`);
    await send({ art: "update", gesamt: 26 * 1048576, geladen: 3 * 1048576, fertig: true, fehler: "Nicht genug Speicherplatz: 12 MB frei, 26 MB nötig" }); await p.waitForTimeout(100);
    check(await sicht("#ladekarte") && /Nicht genug Speicherplatz/.test(await p.evaluate(() => document.querySelector("#ladekarte").textContent)), `${nm}: Fehler (fertig + fehler) bleibt sichtbar`);
    check(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${nm}: kein seitliches Scrollen`);
    check(!fehler.length, `${nm}: keine Fehler im Browser ${fehler.join(" | ")}`); await ctx.close(); }
} catch (e) { console.log("✗ Abbruch:", e.message); f++; }
await br.close(); console.log(f ? `${f} Fehler` : "Ladefenster Erst-Download: alles in Ordnung"); process.exit(f ? 1 : 0);
