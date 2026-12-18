/*
 * Riftmere – Sprachwahl „DE | EN“ auf Anmelde- und Willkommensseite (vor dem Spiel): die Wahl wirkt sofort, bleibt beim Wechsel zwischen beiden Seiten erhalten
 * und ist die Sprache, die das Spiel danach nutzt (localStorage „ez_sprache“). Aufruf (nach node build.mjs): node test/sprache-startseiten-ui.test.mjs
 */
import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const WURZEL = new URL("../..", import.meta.url).pathname, TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const br = await chromium.launch();
try {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 720 }, locale: "de-DE" }), p = await ctx.newPage(), fehler = []; p.on("pageerror", (e) => fehler.push(String(e)));
  await ctx.route("http://localhost:8790/**", (r) => { const u = new URL(r.request().url()).pathname, d = join(WURZEL, decodeURIComponent(u)); if (!existsSync(d)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: readFileSync(d), headers: { "content-type": TYP[extname(d)] || "application/octet-stream" } }); });
  await ctx.route("https://**", (r) => r.abort());
  const stand = () => p.evaluate(() => ({ s: localStorage.getItem("ez_sprache"), an: [...document.querySelectorAll("#sprachwahl button.an")].map((b) => b.dataset.s).join(), lang: document.documentElement.lang, h: (document.querySelector("h1,h2,.kopf h1") || {}).textContent || "", text: document.body.innerText }));
  await p.goto("http://localhost:8790/echtzeit/anmelden.html"); await p.waitForTimeout(1500);
  let a = await stand(); check(a.an === "de" && /Einloggen/i.test(a.text), `Anmelden: Standard Deutsch (Gerätesprache de) – ${a.an}`);
  await p.click('#sprachwahl button[data-s="en"]'); await p.waitForTimeout(500);
  a = await stand(); check(a.s === "en" && a.an === "en" && /Log in/i.test(a.text) && !/Einloggen/i.test(a.text), `Anmelden: Klick auf EN wirkt sofort (gespeichert: ${a.s})`);
  await p.addInitScript(() => { try { sessionStorage.setItem("mr-gast", "1"); } catch (e) { /* egal */ } });
  await p.goto("http://localhost:8790/echtzeit/willkommen.html"); await p.waitForTimeout(2000);
  let b = await stand(); check(b.s === "en" && b.an === "en" && /Welcome/i.test(b.text) && !/Willkommen,/.test(b.text), `Willkommen: die Wahl EN bleibt erhalten (${b.an}, lang=${b.lang}) ${(b.text.match(/.{0,30}Willkommen.{0,30}/) || [""])[0].replace(/\n/g, " ")}`);
  check(/Enter the game|Choose a world/i.test(b.text), "Willkommen: Texte auf Englisch („Enter the game“ / „Choose a world“)");
  await p.click('#sprachwahl button[data-s="de"]'); await p.waitForTimeout(500);
  b = await stand(); check(b.s === "de" && b.an === "de" && /Willkommen/.test(b.text), `Willkommen: Wechsel zurück auf DE wirkt (${b.an})`);
  await p.goto("http://localhost:8790/echtzeit/anmelden.html"); await p.waitForTimeout(1200);
  a = await stand(); check(a.s === "de" && a.an === "de" && /Einloggen/i.test(a.text), `Anmelden: DE bleibt nach dem Wechsel erhalten (${a.an})`);
  await p.click('#sprachwahl button[data-s="en"]'); await p.waitForTimeout(300);
  await p.goto("http://localhost:8790/echtzeit/index.html?welt3d=1"); await p.waitForTimeout(500);
  check(await p.evaluate(() => localStorage.getItem("ez_sprache")) === "en", "Spiel (index.html) liest dieselbe Wahl: ez_sprache = en");
  check(!fehler.length, `keine Fehler im Browser ${fehler.join(" | ")}`); await ctx.close();
} finally { await br.close(); }
console.log(f ? `${f} Fehler` : "alles ok"); process.exit(f ? 1 : 0);
