/*
 * Riftmere – Erst-Download mit Service Worker (Auftrag 01.12.): echtzeit/sw.js und echtzeit/download.js an einer kleinen Testseite
 * (eigener Ordner mit wenigen Dateien und eigener Versionsliste, echter HTTP-Dienst – Service Worker gehen an Playwrights route() vorbei).
 *  – Erstbesuch: „ez-download“ mit art „erst“, wartet; gesamt = alle Dateien für dieses Gerät (Rechner: volle .glb, Handy: .mobil.glb)
 *  – starten(): Fortschritt bis fertig, danach kommen die Dateien aus dem Speicher (der Dienst sieht keine Anfrage mehr, auch mit ?v=…)
 *  – Erstbesuch über Pakete (echtzeit/pakete/*.rpk): kleine Dateien kommen gebündelt, nicht einzeln
 *  – in Abschnitten (?abschnitt=0: je Abschnitt eine Datei): weiter → nächstes „laden“, Fortschritt durchgehend (Chromium beendet ein Ereignis nach 5 Minuten)
 *  – Neuladen ohne Änderung: kein Ereignis, stand() null
 *  – Update: eine Datei geändert, eine entfernt → art „update“, klein: lädt ohne Nachfrage; die geänderte kommt neu, die entfernte wird aufgeräumt;
 *    schon vor dem Nachladen liefert der Service Worker die neue Fassung (kein Hängenbleiben auf altem Stand)
 *  – Update ab 20 MB wartet auf starten()
 *  – Notschalter „aus“ in download-stand.json: Service Worker meldet sich ab, Speicher leer
 *  – ausgeliefert wird er vorerst ausgeschaltet (Entscheidung des Nutzers 01.12.): ohne Einschalten steht „aus“ in der Liste, die Seite meldet nichts an
 * Aufruf: node test/download-sw.test.mjs   (nach node build.mjs)
 */
import { createRequire } from "node:module"; import { createServer } from "node:http";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, existsSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, extname } from "node:path";
process.env.PAKETE = "1"; /* Pakete für den Test an (im Spiel vorerst aus, Entscheidung des Nutzers offen) */
import { listeSchreiben, ERST_DOWNLOAD_AN } from "../werkzeug/download-liste.mjs";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) fehler++; return ok; };
const W = mkdtempSync(join(tmpdir(), "rift-sw-")), schreib = (p, inhalt) => { mkdirSync(join(W, p, ".."), { recursive: true }); writeFileSync(join(W, p), inhalt); };
const ECHT = new URL("../../echtzeit/", import.meta.url).pathname;
mkdirSync(join(W, "echtzeit"), { recursive: true }); copyFileSync(ECHT + "sw.js", join(W, "echtzeit/sw.js")); copyFileSync(ECHT + "download.js", join(W, "echtzeit/download.js"));
const SEITE = `<!doctype html><meta charset="utf-8"><title>Test</title><script>window.__ereignisse = []; window.__weiter = 0; addEventListener("ez-download", (e) => window.__ereignisse.push(e.detail)); if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.weiter) window.__weiter++; });</script><script src="download.js?v=1"></script><p>Willkommen</p>`;
schreib("echtzeit/willkommen.html", SEITE); schreib("echtzeit/spiel.js", "/* spiel */ window.SPIEL = 1;");
schreib("img/figuren-echt3d/held4mann.glb", "VOLL".repeat(5000)); schreib("img/figuren-echt3d/held4mann.mobil.glb", "MOBIL".repeat(1000)); schreib("img/figuren-echt3d/npc.b.glb", "B-alt".repeat(2000));
schreib("img/objekte3d/c.glb", "C".repeat(3000)); schreib("img/welt/d.webp", "D".repeat(100));
let kopf = listeSchreiben(W, true);
const treffer = []; let stoerung = "";
const web = createServer((req, res) => { const u = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1); treffer.push(u); const f = join(W, u);
  if (!f.startsWith(W) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" }[extname(f)] || "application/octet-stream", "cache-control": "no-cache" });
  res.end(stoerung && u === stoerung ? "kaputt" : readFileSync(f)); }).listen(8762);
const URL0 = "http://localhost:8762/echtzeit/willkommen.html?sw=1&abschnitt=0"; /* abschnitt=0: jeder Abschnitt nur eine Datei – prüft das Laden in Abschnitten (5-Minuten-Grenze je Ereignis in Chromium) */
const br = await chromium.launch(), seiteFehler = [];
const warte = (p, f, a, ms = 20000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
try {
  const ctx = await br.newContext(), p = await ctx.newPage(); p.on("pageerror", (e) => seiteFehler.push(String(e)));
  await p.goto(URL0); await warte(p, () => window.EZDownload && window.EZDownload.stand());
  let s = await p.evaluate(() => window.EZDownload.stand()); const rechner = kopf.rechner;
  check(s && s.art === "erst" && s.wartet === true && s.geladen === 0 && !s.fertig, `Erstbesuch: art „erst“, wartet auf Bestätigung (${JSON.stringify(s)})`);
  check(s && s.gesamt === rechner && s.dateien.gesamt === kopf.dateien - 1, `Rechner: ${s && s.gesamt} Bytes, ${s && s.dateien.gesamt} Dateien (ohne die Handy-Fassung)`);
  check(await p.evaluate(() => window.__ereignisse.length >= 1 && window.__ereignisse[0].wartet === true), "„ez-download“ kam mit wartet: true");
  check(!treffer.some((t) => t.startsWith("img/")), "vor starten() wird nichts geladen");
  const vorStart = treffer.length;
  await p.evaluate(() => window.EZDownload.starten()); check(await warte(p, () => window.EZDownload.stand().fertig), "starten(): lädt bis fertig");
  { const neu = treffer.slice(vorStart), pk = neu.filter((t) => t.startsWith("echtzeit/pakete/")), einzeln = neu.filter((t) => t.startsWith("img/"));
    check(pk.length >= 1 && einzeln.length === 0, `Erstbesuch über Pakete: ${pk.length} Paket(e), ${einzeln.length} Einzelabrufe (Tempo, Leitstelle 02.12.)`); }
  s = await p.evaluate(() => window.EZDownload.stand()); check(s.geladen === s.gesamt && !s.fehler && s.dateien.fertig === s.dateien.gesamt, `Fortschritt am Ende vollständig (${s.geladen}/${s.gesamt}, ${s.dateien.fertig}/${s.dateien.gesamt})`);
  check(await p.evaluate(() => window.__ereignisse.filter((e) => e.fertig).length === 1), "genau ein Ereignis mit fertig: true");
  { const w = await p.evaluate(() => window.__weiter), fort = await p.evaluate(() => window.__ereignisse.filter((e) => !e.wartet).map((e) => e.geladen));
    check(w >= 3 && fort.every((g, k) => k === 0 || g >= fort[k - 1]), `in Abschnitten geladen (${w}× weiter), Fortschritt läuft durch und springt nicht zurück`); }
  /* neu laden: jetzt steuert der Service Worker die Seite */
  await p.reload(); await warte(p, () => navigator.serviceWorker.controller); await p.waitForTimeout(800);
  check(await p.evaluate(() => window.EZDownload.stand() === null && window.__ereignisse.length === 0), "Neuladen ohne Änderung: kein Ereignis, stand() null");
  treffer.length = 0; const inhalt = await p.evaluate(() => fetch("../img/figuren-echt3d/npc.b.glb?v=123").then((r) => r.text()));
  check(inhalt.startsWith("B-alt") && !treffer.some((t) => t.startsWith("img/")), "Dateien kommen aus dem Speicher – kein Abruf beim Dienst, auch mit ?v=…");
  { const c = await p.evaluate(async () => { const r = await fetch("../img/objekte3d/c.glb"); const t = await r.text(); return { n: t.length, ok: /^C+$/.test(t), art: r.headers.get("content-type") }; });
    const ps = await p.evaluate(async () => (await (await caches.open("rift-pakete")).keys()).length);
    check(c.n === 3000 && c.ok && c.art === "model/gltf-binary" && ps >= 1, `aus dem Paket herausgeschnitten: richtiger Inhalt (${c.n} Bytes) und Art (${c.art}); ${ps} Pakete ganz abgelegt (Plan B, Windows)`); }
  /* Update: b geändert, c entfernt */
  schreib("img/figuren-echt3d/npc.b.glb", "B-neu".repeat(2000)); schreib("img/welt/d.webp", "E".repeat(120)); /* d holt die Seite nicht selbst – bleibt also fürs Nachladen übrig */ rmSync(join(W, "img/objekte3d/c.glb")); kopf = listeSchreiben(W, true);
  treffer.length = 0; await p.reload(); const frisch = await p.evaluate(() => fetch("../img/figuren-echt3d/npc.b.glb").then((r) => r.text()));
  if (process.env.DEBUG) console.log("treffer", treffer, kopf.stand, frisch.slice(0, 10), await p.evaluate(() => fetch("download-stand.json").then((r) => r.text())));
  check(frisch.startsWith("B-neu"), "nach einem Update liefert der Service Worker sofort die neue Fassung (kein alter Stand)");
  check(await warte(p, () => window.__ereignisse.some((e) => e.art === "update")), "Update: „ez-download“ mit art „update“");
  check(await p.evaluate(() => window.__ereignisse.find((e) => e.art === "update").wartet === false), "kleines Update (< 20 MB): lädt ohne Nachfrage");
  check(await warte(p, () => window.EZDownload.stand() && window.EZDownload.stand().fertig), "Update fertig");
  await p.waitForTimeout(500);
  const imSpeicher = await p.evaluate(async () => { const c = await caches.open("rift-dateien"); return (await c.keys()).map((r) => new URL(r.url).pathname); });
  check(!imSpeicher.some((u) => u.endsWith("/c.glb")) && imSpeicher.some((u) => u.endsWith("/npc.b.glb")), "die entfernte Datei ist aufgeräumt, die geänderte liegt neu im Speicher");
  /* großes Update wartet */
  schreib("img/welt/gross.webp", Buffer.alloc(21 * 1024 * 1024, 7)); kopf = listeSchreiben(W, true);
  await p.reload(); check(await warte(p, () => window.EZDownload.stand() && window.EZDownload.stand().art === "update"), "großes Update gemeldet");
  s = await p.evaluate(() => window.EZDownload.stand()); check(s.wartet === true && s.gesamt >= 21 * 1024 * 1024, `ab 20 MB wartet es auf starten() (${Math.round(s.gesamt / 1048576)} MB)`);
  rmSync(join(W, "img/welt/gross.webp")); kopf = listeSchreiben(W, true);
  /* Handy: die mobile Fassung statt der vollen */
  { const h = await br.newContext({ ...devices["Pixel 7"] }), q = await h.newPage(); await q.goto(URL0); await warte(q, () => window.EZDownload && window.EZDownload.stand());
    const t = await q.evaluate(() => window.EZDownload.stand()); check(t && t.gesamt === kopf.handy && kopf.handy < kopf.rechner, `Handy: ${t && t.gesamt} Bytes (mobile Fassung statt der vollen)`); await h.close(); }
  /* Notschalter */
  writeFileSync(join(W, "echtzeit/download-stand.json"), JSON.stringify({ ...kopf, aus: true })); await p.reload(); await p.waitForTimeout(1500);
  const weg = await p.evaluate(async () => ({ reg: (await navigator.serviceWorker.getRegistrations()).length, speicher: (await caches.keys()).filter((k) => k.startsWith("rift-")).length }));
  check(weg.reg === 0 && weg.speicher === 0, `Notschalter „aus“: Service Worker abgemeldet, Speicher leer (${JSON.stringify(weg)})`);
  /* so, wie er ausgeliefert wird: der Schalter ERST_DOWNLOAD_AN (seit 02.12. an) bestimmt „aus“ in download-stand.json */
  { listeSchreiben(W); const st0 = JSON.parse(readFileSync(join(W, "echtzeit/download-stand.json"), "utf8")); check(Boolean(st0.aus) === !ERST_DOWNLOAD_AN, `ausgeliefert ${ERST_DOWNLOAD_AN ? "eingeschaltet" : "ausgeschaltet"}: download-stand.json ${ERST_DOWNLOAD_AN ? "ohne" : "trägt"} „aus“`);
    listeSchreiben(W, false); const st = JSON.parse(readFileSync(join(W, "echtzeit/download-stand.json"), "utf8")); check(st.aus === true, "Notschalter: ausgeschaltet trägt download-stand.json „aus“");
    const c = await br.newContext(), q = await c.newPage(); await q.goto(URL0); await q.waitForTimeout(1500);
    check(await q.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length === 0 && window.EZDownload.stand() === null && window.__ereignisse.length === 0 && /abgeschaltet/.test(window.EZDownload.grund)), "ausgeschaltet: kein Service Worker, kein Ereignis, stand() null, grund „abgeschaltet“"); await c.close(); }
} catch (e) { console.error(e); fehler++; }
finally { await br.close(); web.close(); rmSync(W, { recursive: true, force: true }); }
check(!seiteFehler.length, "Keine Fehler im Browser " + seiteFehler.slice(0, 3).join(" | "));
console.log(fehler ? `\nErst-Download (Service Worker): ${fehler} FEHLER` : "\nErst-Download (Service Worker): alles in Ordnung"); process.exit(fehler ? 1 : 0);
