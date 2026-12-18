/*
 * Riftmere – großes Update schont GitHub Pages (Nutzer/Leitstelle 05.12.: Weltdaten-Update mit 6.700 geänderten Chunks darf höchstens ~50 Abrufe an Pages auslösen).
 * Zwei echte Dienste: „Seite“ (Pages) und „R2“ (CORS, mit Paketen). Erstbesuch, dann ändern sich alle Weltdaten-Chunks und ein paar Bilder.
 *  – Weltdaten (echtzeit/welt3d/…), Bilder und Pakete kommen von R2, an die Seite gehen nur Seite, Skripte und Versionsliste
 *  – das Update kommt gebündelt: wenige Abrufe auch bei R2 (Pakete ab einem Viertel geänderter Dateien)
 *  – danach liefert der Service Worker die neue Fassung aus dem Speicher
 * Aufruf: node test/update-r2.test.mjs   (nach node build.mjs) – N=<Zahl> für eine andere Zahl von Chunks
 */
import { createRequire } from "node:module"; import { createServer } from "node:http";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, existsSync, rmSync, cpSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, extname } from "node:path";
const PS = 8768, PR = 8769, R2_URL = `http://localhost:${PR}/`, N = Number(process.env.N || 6700);
process.env.PAKETE = "1"; process.env.ASSET_BASIS = R2_URL; process.env.DATEN_BASIS = R2_URL;
const { listeSchreiben } = await import("../werkzeug/download-liste.mjs");
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) fehler++; return ok; };
const W = mkdtempSync(join(tmpdir(), "rift-upd-")), R = mkdtempSync(join(tmpdir(), "rift-upd-r2-")), schreib = (p, inhalt) => { mkdirSync(join(W, p, ".."), { recursive: true }); writeFileSync(join(W, p), inhalt); };
const ECHT = new URL("../../echtzeit/", import.meta.url).pathname;
mkdirSync(join(W, "echtzeit"), { recursive: true }); copyFileSync(ECHT + "sw.js", join(W, "echtzeit/sw.js")); copyFileSync(ECHT + "download.js", join(W, "echtzeit/download.js"));
schreib("echtzeit/willkommen.html", `<!doctype html><meta charset="utf-8"><script src="download.js?v=1"></script><p>Willkommen</p>`); schreib("echtzeit/spiel.js", "/* spiel */");
const chunks = (v) => { for (let i = 0; i < N; i++) schreib(`echtzeit/welt3d/${200 + (i % 100)}_${100 + Math.floor(i / 100)}.json`, JSON.stringify({ v, i, dinge: "x".repeat(400 + (i % 300)) })); };
chunks(1); for (let i = 0; i < 20; i++) schreib(`img/welt/gross${i}.webp`, "G".repeat(80000 + i)); schreib("echtzeit/musik/lied.mp3", "M".repeat(90000));
const spiegeln = () => { rmSync(R, { recursive: true, force: true }); mkdirSync(R, { recursive: true }); cpSync(join(W, "img"), join(R, "img"), { recursive: true });
  for (const d of ["welt3d", "musik", "pakete"]) if (existsSync(join(W, "echtzeit", d))) cpSync(join(W, "echtzeit", d), join(R, "echtzeit", d), { recursive: true }); };
listeSchreiben(W, true); spiegeln();
const treffer = { seite: [], r2: [] };
const dienst = (wo, name) => (req, res) => { const u = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1); treffer[name].push(u); const f = join(wo, u), kors = name === "r2" ? { "access-control-allow-origin": "*" } : {};
  if (!f.startsWith(wo) || !existsSync(f)) { res.writeHead(404, kors); return res.end(); }
  res.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" }[extname(f)] || "application/octet-stream", "cache-control": "no-cache", ...kors });
  /* wie Cloudflare Web Analytics: bei echten Seitenaufrufen (Navigation) ein Skript in die HTML (App & Desktop 05.12.: live je Besuch ein „Update“) */
  const b = readFileSync(f); res.end(name === "seite" && req.headers["sec-fetch-mode"] === "navigate" && f.endsWith(".html") ? Buffer.concat([b, Buffer.from('<script src="https://static.example/beacon.js"></script>')]) : b); };
const s1 = createServer(dienst(W, "seite")).listen(PS), s2 = createServer(dienst(R, "r2")).listen(PR);
const br = await chromium.launch(), seiteFehler = [];
const warte = (p, f, ms = 120000) => p.waitForFunction(f, null, { timeout: ms, polling: 250 }).then(() => true).catch(() => false);
const img = (l) => l.filter((x) => !/^echtzeit\/[^/]+\.(html|js|json)$/.test(x) && !/^echtzeit\/download-/.test(x));
try { const p = await br.newPage(); p.on("pageerror", (e) => seiteFehler.push(String(e)));
  await p.goto(`http://localhost:${PS}/echtzeit/willkommen.html?sw=1`); await warte(p, () => window.EZDownload && window.EZDownload.stand());
  await p.evaluate(() => window.EZDownload.starten()); check(await warte(p, () => window.EZDownload.stand() && window.EZDownload.stand().fertig), "Erstbesuch fertig");
  console.log(`  Erstbesuch: an die Seite ${treffer.seite.length} Abrufe (davon Daten ${img(treffer.seite).length}), an R2 ${treffer.r2.length}`);
  check(img(treffer.seite).length === 0, "Erstbesuch: keine Daten von der Seite");
  /* Besuch ohne Änderung (App & Desktop 05.12.: live lud jeder Besuch willkommen.html als „Update“ nach) */
  for (let b = 2; b <= 3; b++) { await p.evaluate(() => { window.__ev = []; }); await p.reload(); await p.waitForTimeout(3000);
    const e = await p.evaluate(() => window.EZDownload.stand()); check(!e, `Besuch ${b} ohne Änderung: kein Update (${e ? JSON.stringify({ art: e.art, d: e.dateien, g: e.gesamt }) : "keins"})`); }
  /* das Update: alle Chunks und ein paar Bilder ändern sich */
  chunks(2); for (let i = 0; i < 5; i++) schreib(`img/welt/gross${i}.webp`, "H".repeat(80000 + i)); listeSchreiben(W, true); spiegeln();
  treffer.seite.length = 0; treffer.r2.length = 0; const t0 = Date.now();
  await p.reload(); await warte(p, () => navigator.serviceWorker.controller);
  const da = await warte(p, () => { const s = window.EZDownload && window.EZDownload.stand(); if (s && s.wartet) window.EZDownload.starten(); return s && s.fertig; });
  const ms = Date.now() - t0, s = await p.evaluate(() => window.EZDownload.stand());
  console.log(`  Update (${N} Chunks + 5 Bilder): an die Seite ${treffer.seite.length} Abrufe (${[...new Set(treffer.seite)].join(", ")}), an R2 ${treffer.r2.length} (davon Pakete ${treffer.r2.filter((x) => x.startsWith("echtzeit/pakete/")).length}), ${(ms / 1000).toFixed(1)} s`);
  check(da && s && !s.fehler, `Update fertig ohne Fehler (${s && s.dateien.fertig}/${s && s.dateien.gesamt} Dateien)`);
  check(treffer.seite.length <= 50 && img(treffer.seite).length === 0, `an die Seite höchstens 50 Abrufe (${treffer.seite.length}), keine Daten`);
  check(treffer.r2.length <= 100, `auch an R2 gebündelt: ${treffer.r2.length} Abrufe für ${N + 5} Dateien`);
  treffer.seite.length = 0; treffer.r2.length = 0;
  const t = await p.evaluate(() => fetch("../echtzeit/welt3d/200_100.json").then((r) => r.json()));
  check(t.v === 2 && !treffer.seite.length && !treffer.r2.length, "danach die neue Fassung aus dem Speicher, ohne Abruf");
  check(!seiteFehler.length, "keine Seitenfehler " + seiteFehler.slice(0, 2).join(" | "));
} finally { await br.close(); s1.close(); s2.close(); rmSync(W, { recursive: true, force: true }); rmSync(R, { recursive: true, force: true }); }
console.log(fehler ? `\n${fehler} Fehler` : "\nAlles grün"); process.exit(fehler ? 1 : 0);
