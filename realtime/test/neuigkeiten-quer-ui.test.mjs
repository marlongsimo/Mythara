/*
 * Riftmere – Neuigkeiten auf der Willkommensseite im Querformat am Handy (#262): Der neueste Eintrag (Bild, Titel, Text) passt ganz in die Liste.
 * Die Änderung gehört in die Quelle realtime/client/willkommen.html – echtzeit/willkommen.html wird gebaut (#262 hatte nur die gebaute Datei geändert, der nächste Bau überschrieb sie).
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/neuigkeiten-quer-ui.test.mjs
 */
import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const WURZEL = new URL("../..", import.meta.url).pathname, TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const br = await chromium.launch();
try {
  for (const [w, h] of [[844, 390], [932, 430], [667, 375]]) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" }), p = await ctx.newPage(), fehler = []; p.on("pageerror", (e) => fehler.push(String(e)));
    await ctx.route("http://localhost:8791/**", (r) => { const d = join(WURZEL, decodeURIComponent(new URL(r.request().url()).pathname)); if (!existsSync(d)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: readFileSync(d), headers: { "content-type": TYP[extname(d)] || "application/octet-stream" } }); });
    await ctx.route("https://**", (r) => r.abort());
    await p.addInitScript(() => { try { sessionStorage.setItem("mr-gast", "1"); } catch (e) { /* egal */ } window.EZDownload = { stand: () => null, starten: () => {} }; });
    await p.goto("http://localhost:8791/echtzeit/willkommen.html"); await p.waitForFunction(() => document.querySelector("#neuigkeiten .neu"), null, { timeout: 8000 }).catch(() => {});
    await p.evaluate(() => document.documentElement.classList.add("quer")); await p.waitForTimeout(300); /* quer.js setzt die Klasse am echten Gerät */
    const m = await p.evaluate(() => { const l = document.querySelector("#neuigkeiten"), e = l && l.querySelector(".neu"); if (!e) return null; const a = l.getBoundingClientRect(), b = e.getBoundingClientRect(), t = e.querySelector("p"); return { liste: Math.round(a.height), eintrag: Math.round(b.height), unten: Math.round(b.bottom - a.bottom), text: t ? Math.round(t.getBoundingClientRect().bottom - a.bottom) : -1 }; });
    check(m && m.unten <= 1 && m.text <= 1, `${w}×${h} quer: Der neueste Eintrag passt ganz in die Liste (${JSON.stringify(m)})`);
    check(fehler.length === 0, `${w}×${h}: keine Fehler ${fehler[0] || ""}`); await ctx.close();
  }
} catch (e) { check(false, "Unerwarteter Fehler: " + e); }
await br.close(); console.log(f ? `\nNeuigkeiten quer: ${f} FEHLER` : "\nNeuigkeiten quer: alles in Ordnung"); process.exit(f ? 1 : 0);
