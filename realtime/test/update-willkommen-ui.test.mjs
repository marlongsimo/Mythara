/*
 * Riftmere – Willkommensseite nach einem Update (#209): ?grund=update zeigt die Karte „Riftmere wird aktualisiert“ mit „Neu: …“;
 * solange der alte Server noch läuft (GET /update: stand.stufe „laeuft“), ist „Ins Spiel“ gesperrt; danach „Riftmere ist aktualisiert“ und frei.
 * Die Seite kommt aus echtzeit/ (nach node build.mjs), /update ist nachgebildet. Aufruf (im Ordner realtime): node test/update-willkommen-ui.test.mjs
 */
import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const WURZEL = new URL("../..", import.meta.url).pathname, TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const br = await chromium.launch(); let laeuft = true;
try {
  for (const [nm, w, h] of [["Handy quer", 844, 390], ["PC", 1280, 720]]) { laeuft = true;
    const ctx = await br.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(), fehler = []; p.on("pageerror", (e) => fehler.push(String(e)));
    await ctx.route("http://localhost:8790/**", (r) => { const u = new URL(r.request().url()).pathname, d = join(WURZEL, decodeURIComponent(u)); if (!existsSync(d)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: readFileSync(d), headers: { "content-type": TYP[extname(d)] || "application/octet-stream" } }); });
    await ctx.route("https://**", (r) => r.abort());
    await ctx.route("http://localhost:8791/update", (r) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(laeuft ? { plan: { text: "Nias Salon" }, stand: { stufe: "laeuft" } } : { plan: null }) }));
    await p.addInitScript(() => { try { sessionStorage.setItem("mr-gast", "1"); } catch (e) { /* egal */ } });
    await p.goto("http://localhost:8790/echtzeit/willkommen.html?grund=update&server=ws://localhost:8791"); await p.waitForTimeout(2000);
    const a = await p.evaluate(() => ({ da: !document.getElementById("updatekarte").hidden, h: document.querySelector("#updatekarte h2").textContent, neu: document.getElementById("ukneu").textContent, zu: document.getElementById("ukspiel").disabled }));
    check(a.da && a.h === "Riftmere wird aktualisiert" && a.neu === "Neu: Nias Salon" && a.zu, `${nm}: Karte während des Aufspielens, „Ins Spiel“ gesperrt (${JSON.stringify(a)})`);
    laeuft = false; await p.waitForFunction(() => !document.getElementById("ukspiel").disabled, null, { timeout: 15000 }).catch(() => {});
    const b = await p.evaluate(() => ({ h: document.querySelector("#updatekarte h2").textContent, zu: document.getElementById("ukspiel").disabled, quer: document.documentElement.scrollWidth > innerWidth }));
    check(b.h === "Riftmere ist aktualisiert" && !b.zu && !b.quer, `${nm}: neuer Stand läuft – „Ins Spiel“ frei, kein seitliches Scrollen (${JSON.stringify(b)})`);
    await p.click("#ukzu"); check(await p.evaluate(() => document.getElementById("updatekarte").hidden), `${nm}: „Neuigkeiten lesen“ schließt die Karte`);
    check(!fehler.length, `${nm}: keine Fehler im Browser ${fehler.join(" | ")}`); await ctx.close(); }
  { const ctx = await br.newContext(), p = await ctx.newPage(); await ctx.route("http://localhost:8790/**", (r) => { const d = join(WURZEL, new URL(r.request().url()).pathname); r.fulfill({ body: existsSync(d) ? readFileSync(d) : "", headers: { "content-type": TYP[extname(d)] || "text/plain" } }); }); await ctx.route("https://**", (r) => r.abort());
    await p.addInitScript(() => { try { sessionStorage.setItem("mr-gast", "1"); } catch (e) { /* egal */ } }); await p.goto("http://localhost:8790/echtzeit/willkommen.html"); await p.waitForTimeout(1500); check(await p.evaluate(() => document.getElementById("updatekarte").hidden), "Ohne ?grund=update keine Karte"); await ctx.close(); }
} catch (e) { console.log("✗ Abbruch:", e.message); f++; }
await br.close(); console.log(f ? `${f} Fehler` : "Willkommensseite nach dem Update: alles in Ordnung"); process.exit(f ? 1 : 0);
