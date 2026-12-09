/*
 * Riftmere – Herkunftszählung für Werbelinks (server/src/herkunft.ts, Auftrag 09.12.): Besuche und Klicks auf „Spielen“ je Kennung und Plattform –
 * nur Summen, ohne Speicher auf dem Gerät (kein Cookie, kein sessionStorage/localStorage). Startseite im Browser mit nachgebildetem Beacon.
 * Aufruf (im Ordner realtime): node test/herkunft.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const datei = join(tmpdir(), `riftmere-herkunft-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/herkunft"; export { statStand } from "./server/src/statistik";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const H = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const T0 = Date.parse("2026-12-14T12:00:00+01:00");
const zaehler = () => H.statStand(T0).tag.filter((z) => z.art.startsWith("herkunft_"));
const summe = (art, s) => zaehler().filter((z) => z.art === art && (s === undefined || z.schluessel === s)).reduce((a, z) => a + z.anzahl, 0);

console.log("\n1 · Server: Besuche und Klicks");
check(H.kennungAus("TikTok1") === "tiktok1" && H.kennungAus("a b") === null && H.kennungAus("x".repeat(25)) === null && H.kennungAus("<s>") === null, "Kennung: klein, nur a–z 0–9 _ -, höchstens 24 Zeichen");
check(H.herkunftMelden({ q: "tiktok1" }, "1.2.3.4", T0) && !H.herkunftMelden({ q: "??" }, "1.2.3.4", T0), "Besuch mit gültiger Kennung zählt, ungültige nicht");
H.herkunftMelden({ q: "tiktok1", klick: "ios" }, "1.2.3.4", T0); H.herkunftMelden({ q: "tiktok1", klick: "unsinn" }, "1.2.3.4", T0);
check(summe("herkunft_klick", "tiktok1|ios") === 1 && summe("herkunft_klick", "tiktok1|andere") === 1, "Klick je Plattform; Unbekanntes zählt als „andere“");
for (let i = 0; i < 30; i++) H.herkunftMelden({ q: "tiktok1" }, "5.6.7.8", T0);
check(summe("herkunft_besuch", "tiktok1") === 21, `Bremse: höchstens 20 Meldungen je Adresse und 10 Minuten (Besuche ${summe("herkunft_besuch", "tiktok1")} = 1 + 20)`);
check(zaehler().every((z) => !/\d+\.\d+\.\d+\.\d+/.test(z.schluessel)), "keine Adresse in den Zählern");
const z = H.herkunftTabelle(zaehler()).find((x) => x.kennung === "tiktok1");
check(z && z.besuche === 21 && z.klicks === 2 && z.je.ios === 1 && z.je.andere === 1 && Object.keys(z).sort().join() === "besuche,je,kennung,klicks", "Tabelle für die Wache: nur Summen je Kennung");

console.log("\n2 · Startseite im Browser");
const html = readFileSync(new URL("../client/startseite.html", import.meta.url), "utf8");
check(!/sessionStorage|localStorage|document\.cookie/.test(html.slice(0, html.indexOf("</head>"))) && !/RIFT_Q[^\n]*Storage/.test(html), "kein Cookie und kein Web-Speicher für die Kennung");
const br = await chromium.launch();
for (const [nm, ua] of [["iphone", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"], ["rechner", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"]]) {
  const p = await (await br.newContext({ userAgent: ua })).newPage(); const fehler = []; p.on("pageerror", (e) => fehler.push(e.message));
  await p.addInitScript(() => { window.__b = []; Object.defineProperty(navigator, "sendBeacon", { value: (u, d) => { window.__b.push([u, JSON.parse(d)]); return true; } }); });
  await p.route("http://x.test/**", (r) => r.request().url().split("?")[0] === "http://x.test/" ? r.fulfill({ contentType: "text/html", body: html.replaceAll("__V__", "1") }) : r.fulfill({ status: 404, body: "" }));
  await p.goto("http://x.test/?q=TikTok1"); await p.waitForTimeout(300);
  const s = await p.evaluate(() => ({ url: location.href, b: window.__b, speicher: sessionStorage.length + localStorage.length, cookie: document.cookie }));
  check(s.url === "http://x.test/" && s.b.length === 1 && /\/r1\/herkunft$/.test(s.b[0][0]) && s.b[0][1].q === "tiktok1" && !s.b[0][1].klick, `${nm}: Besuch gemeldet, ?q aus der Adresse, auf der Startseite geblieben`);
  check(s.speicher === 0 && s.cookie === "", `${nm}: nichts im Web-Speicher, kein Cookie`);
  await p.evaluate(() => { const a = document.querySelector("[data-spielen]"); a.addEventListener("click", (e) => e.preventDefault()); a.click(); });
  const k = await p.evaluate(() => window.__b.slice(1));
  check(k.length === 1 && k[0][1].q === "tiktok1" && k[0][1].klick === (nm === "iphone" ? "ios" : "windows"), `${nm}: Klick auf „Jetzt kostenlos spielen“ gemeldet (${k[0] && k[0][1].klick})`);
  check(fehler.length === 0, `${nm}: keine Fehler auf der Seite${fehler.length ? " – " + fehler[0] : ""}`);
  if (nm === "rechner") { await p.goto("http://x.test/?start"); await p.waitForTimeout(200); check((await p.evaluate(() => window.__b.length)) === 0, "ohne ?q: nichts gemeldet"); } }
await br.close();

console.log(f ? `\n✗ ${f} Prüfung(en) fehlgeschlagen` : "\nHerkunft: alles in Ordnung"); process.exit(f ? 1 : 0);
