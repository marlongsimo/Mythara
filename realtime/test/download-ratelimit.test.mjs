/*
 * Riftmere – Erst-Download schont GitHub Pages (Hotfix 05.12.: Pages sperrte die IP des Nutzers, „Rate limit exceeded“), echter Service Worker, echter HTTP-Dienst:
 *  – an die Seite höchstens 6 Abrufe zugleich (vorher 32)
 *  – antwortet die Seite mit 429, pausiert der Download (20 s) und lädt danach alles fertig – ohne Fehler, die abgewiesenen Dateien zählen nicht als Fehlversuch
 *  – in der Pause geht keine Anfrage an die Seite
 * Aufruf: node test/download-ratelimit.test.mjs   (nach node build.mjs)
 */
import { createRequire } from "node:module"; import { createServer } from "node:http";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, existsSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, extname } from "node:path";
delete process.env.PAKETE; delete process.env.DATEN_BASIS;
const { listeSchreiben } = await import("../werkzeug/download-liste.mjs");
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) fehler++; return ok; };
const W = mkdtempSync(join(tmpdir(), "rift-rl-")), schreib = (p, inhalt) => { mkdirSync(join(W, p, ".."), { recursive: true }); writeFileSync(join(W, p), inhalt); };
const ECHT = new URL("../../echtzeit/", import.meta.url).pathname;
mkdirSync(join(W, "echtzeit"), { recursive: true }); copyFileSync(ECHT + "sw.js", join(W, "echtzeit/sw.js")); copyFileSync(ECHT + "download.js", join(W, "echtzeit/download.js"));
schreib("echtzeit/willkommen.html", `<!doctype html><meta charset="utf-8"><script>window.__pause = 0; if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.t === "rift-download-pause") window.__pause++; });</script><script src="download.js?v=1"></script><p>Willkommen</p>`);
for (let i = 0; i < 60; i++) schreib(`img/welt/bild${i}.webp`, "B".repeat(70000 + i)); /* über 64 KB: einzeln, nicht in Paketen */
listeSchreiben(W, true);
let jetzt = 0, hoechst = 0, abgewiesen = 0, inPause = 0, pauseBis = 0; const ABWEISEN = 4;
const web = createServer((req, res) => { const u = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1), f = join(W, u);
  if (!f.startsWith(W) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  if (u.startsWith("img/")) { if (pauseBis && Date.now() > pauseBis - 19000 && Date.now() < pauseBis - 1000) inPause++; /* ab 1 s nach der Abweisung (was schon unterwegs war, zählt nicht) */
    if (abgewiesen < ABWEISEN && u > "img/welt/bild2") { abgewiesen++; if (abgewiesen === 1) pauseBis = Date.now() + 20000; res.writeHead(429, { "content-type": "text/html" }); return res.end("Rate limit exceeded"); }
    jetzt++; hoechst = Math.max(hoechst, jetzt); setTimeout(() => { jetzt--; res.writeHead(200, { "content-type": "application/octet-stream", "cache-control": "no-cache" }); res.end(readFileSync(f)); }, 60); return; }
  res.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" }[extname(f)] || "application/octet-stream", "cache-control": "no-cache" }); res.end(readFileSync(f)); }).listen(8763);
const br = await chromium.launch();
try { const p = await br.newPage(); await p.goto("http://localhost:8763/echtzeit/willkommen.html?sw=1");
  await p.waitForFunction(() => window.EZDownload && window.EZDownload.stand(), null, { timeout: 20000 });
  const t0 = Date.now(); await p.evaluate(() => window.EZDownload.starten());
  const fertig = await p.waitForFunction(() => window.EZDownload.stand() && window.EZDownload.stand().fertig, null, { timeout: 90000 }).then(() => true).catch(() => false);
  const s = await p.evaluate(() => window.EZDownload.stand());
  check(fertig && !s.fehler && s.geladen === s.gesamt, `fertig ohne Fehler (${s.dateien.fertig}/${s.dateien.gesamt} Dateien, ${Math.round((Date.now() - t0) / 1000)} s)`);
  check(hoechst <= 6 && hoechst >= 3, `an die Seite höchstens 6 zugleich (gemessen ${hoechst})`);
  check(abgewiesen === ABWEISEN && Date.now() - t0 >= 19000, `429 abgewiesen (${abgewiesen}×): Pause, danach weiter`);
  check(inPause === 0, `während der Pause keine Anfrage an die Seite (${inPause})`);
  const np = await p.evaluate(() => window.__pause); check(np >= 1, `Pause der Seite gemeldet (${np}×)`);
} finally { await br.close(); web.close(); rmSync(W, { recursive: true, force: true }); }
console.log(fehler ? `\n${fehler} Fehler` : "\nAlles grün"); process.exit(fehler ? 1 : 0);
