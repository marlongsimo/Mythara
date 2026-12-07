/*
 * Riftmere – Spieldaten von R2 (Stufe B1, client/src/daten.ts, sw.ts, werkzeug/download-liste.mjs), mit zwei echten HTTP-Diensten: „Seite“ und „R2“ (CORS).
 *  – DATEN_MUSTER in daten.ts und download-liste.mjs gleich
 *  – datenUrl: nur Modelle/Figurendaten nach DATEN_MUSTER werden umgeschrieben, alles andere bleibt; ohne Basis nichts
 *  – datenPruefen: R2 da → Dateien von R2; R2 weg → für die Sitzung alles von der Seite
 *  – datenFetch: fehlt eine Datei auf R2 (404), kommt sie von der Seite, und diese Adresse künftig gleich von der Seite
 *  – Service Worker: Erstdownload holt die Daten-Dateien von R2 (nicht von der Seite), danach kommen sie aus dem Speicher – über die R2- wie über die Seiten-Adresse
 *  – Service Worker: R2 gestört → einzeln von der Seite
 * Aufruf: node test/daten.test.mjs   (nach node build.mjs)
 */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { build } from "esbuild";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, existsSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) fehler++; return ok; };
const PS = 8766, PR = 8767, SEITE_URL = `http://localhost:${PS}/`, R2_URL = `http://localhost:${PR}/`;
process.env.DATEN_BASIS = R2_URL;
const { listeSchreiben, DATEN_MUSTER: MUSTER_LISTE, DATEN_MUSTER_SW } = await import("../werkzeug/download-liste.mjs");
const W = mkdtempSync(join(tmpdir(), "rift-daten-")), R = mkdtempSync(join(tmpdir(), "rift-r2-"));
const schreib = (wo, p, inhalt) => { mkdirSync(join(wo, p, ".."), { recursive: true }); writeFileSync(join(wo, p), inhalt); };

console.log("\nMuster");
{ const ts = readFileSync(new URL("../client/src/daten.ts", import.meta.url), "utf8"), m = /export const DATEN_MUSTER = (\[.*\]);/.exec(ts);
  check(m && m[1] === "[" + MUSTER_LISTE.map(String).join(", ") + "]", "DATEN_MUSTER in daten.ts und download-liste.mjs gleich"); }

/* Testseite: daten.ts gebündelt, Basis über ?daten= (localhost nur für Tests) */
const bund = await build({ entryPoints: [new URL("../client/src/daten.ts", import.meta.url).pathname], bundle: true, format: "iife", globalName: "D", write: false, logLevel: "error" });
mkdirSync(join(W, "echtzeit"), { recursive: true }); writeFileSync(join(W, "echtzeit/daten.js"), bund.outputFiles[0].text);
const ECHT = new URL("../../echtzeit/", import.meta.url).pathname;
copyFileSync(ECHT + "sw.js", join(W, "echtzeit/sw.js")); copyFileSync(ECHT + "download.js", join(W, "echtzeit/download.js"));
schreib(W, "echtzeit/spiel.html", `<!doctype html><meta charset="utf-8"><script src="daten.js"></script><p>Spiel</p>`);
schreib(W, "echtzeit/willkommen.html", `<!doctype html><meta charset="utf-8"><script src="download.js?v=1"></script><p>Willkommen</p>`);
/* Dateien: auf der Seite und auf R2 (B1: beide); R2 mit eigenem Inhalt, damit man sieht, woher es kam */
for (const [p, inhalt] of [["img/figuren-echt3d/held4mann.glb", "GLB".repeat(2000)], ["img/figuren-echt3d/held4mann.json", '{"a":1}'], ["img/objekte3d/kueste/segelschiff.glb", "SCHIFF".repeat(500)],
  ["img/objekte3d/symbole/axt.webp", "SYMBOL"], ["img/welt/boden.webp", "BODEN"], ["img/figuren-echt3d/nur-seite.glb", "NUR".repeat(300)], ["echtzeit/welt3d/index.json", '{"stand":"s1"}'], ["echtzeit/welt/welt.json", '{"w":1}'], ["echtzeit/welt/nur-seite.json", '{"seite":1}']]) {
  schreib(W, p, inhalt); if (!p.includes("nur-seite")) schreib(R, p, inhalt); }
schreib(R, "daten-probe.json", "{}");
const kopf = listeSchreiben(W, true);
const listeJson = JSON.parse(readFileSync(join(W, "echtzeit/download-liste.json"), "utf8"));
check(listeJson.datenBasis === R2_URL && listeJson.datenMuster.length === DATEN_MUSTER_SW.length && ["img/welt/boden.webp", "echtzeit/welt3d/1_2.json", "echtzeit/musik/a.mp3"].every((p) => listeJson.datenMuster.some((m) => new RegExp(m).test(p))) && !listeJson.datenMuster.some((m) => new RegExp(m).test("echtzeit/spiel.js")), `Versionsliste: datenBasis ${listeJson.datenBasis}, ${listeJson.datenMuster.length} Muster`);
{ const alt = process.env.DATEN_BASIS; process.env.DATEN_BASIS = ""; const k0 = listeSchreiben(W, true); process.env.DATEN_BASIS = alt; listeSchreiben(W, true);
  check(k0.stand !== kopf.stand, "andere Quelle = anderer Stand (Service Worker holt die neue Liste)"); }

const treffer = { seite: [], r2: [] }; let r2Weg = false, r2Kaputt = "";
const dienst = (wo, name) => (req, res) => { const u = decodeURIComponent(new URL(req.url, "http://x").pathname).slice(1); treffer[name].push(u); const f = join(wo, u);
  const kors = name === "r2" ? { "access-control-allow-origin": "*" } : {};
  if (name === "r2" && r2Weg) { req.socket.destroy(); return; }
  if (!f.startsWith(wo) || !existsSync(f) || (name === "r2" && r2Kaputt && u === r2Kaputt)) { res.writeHead(404, kors); return res.end(); }
  res.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" }[extname(f)] || "application/octet-stream", "cache-control": "no-cache", ...kors });
  res.end(req.method === "HEAD" ? undefined : readFileSync(f)); };
const s1 = createServer(dienst(W, "seite")).listen(PS), s2 = createServer(dienst(R, "r2")).listen(PR);
const br = await chromium.launch(), seiteFehler = [];
const warte = (p, f, a, ms = 20000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
try {
  console.log("\nSeite: datenUrl, Prüfen, Rückfall");
  { const ctx = await br.newContext({ serviceWorkers: "block" }), p = await ctx.newPage(); p.on("pageerror", (e) => seiteFehler.push(String(e)));
    await p.goto(SEITE_URL + "echtzeit/spiel.html?daten=" + encodeURIComponent(R2_URL));
    const u = await p.evaluate(() => [D.datenUrl("../img/figuren-echt3d/held4mann.glb"), D.datenUrl("../img/figuren-echt3d/held4mann.json?v=2"), D.datenUrl("/img/objekte3d/kueste/segelschiff.glb"),
      D.datenUrl("../img/objekte3d/symbole/axt.webp"), D.datenUrl("../img/welt/boden.webp"), D.datenUrl("welt3d/index.json"), D.datenUrl("https://anders.example/img/figuren-echt3d/x.glb")]);
    check(u[0] === R2_URL + "img/figuren-echt3d/held4mann.glb" && u[1] === R2_URL + "img/figuren-echt3d/held4mann.json?v=2" && u[2] === R2_URL + "img/objekte3d/kueste/segelschiff.glb",
      `Modelle und Figurendaten → R2 (${u[0]})`);
    check(u[3] === "../img/objekte3d/symbole/axt.webp" && u[4] === "../img/welt/boden.webp" && u[5].endsWith("echtzeit/welt3d/index.json") && u[6].startsWith("https://anders"), "Symbole, Weltbilder, fremde Adressen: unverändert (Weltdaten seit 05.12. von R2)");
    check(await p.evaluate(() => D.datenPruefen()), "datenPruefen: R2 antwortet");
    treffer.seite.length = 0; treffer.r2.length = 0;
    const t = await p.evaluate(() => D.datenFetch("../img/figuren-echt3d/held4mann.json").then((r) => r.text()));
    check(t === '{"a":1}' && treffer.r2.includes("img/figuren-echt3d/held4mann.json") && !treffer.seite.some((x) => x.startsWith("img/")), "datenFetch: von R2, nicht von der Seite");
    treffer.seite.length = 0;
    const n = await p.evaluate(() => D.datenFetch("../img/figuren-echt3d/nur-seite.glb").then((r) => r.ok && r.text()));
    check(n && n.startsWith("NUR") && treffer.seite.includes("img/figuren-echt3d/nur-seite.glb"), "fehlt auf R2 (404): von der Seite");
    check(await p.evaluate(() => D.datenUrl("../img/figuren-echt3d/nur-seite.glb") === "../img/figuren-echt3d/nur-seite.glb"), "… und diese Adresse künftig gleich von der Seite");
    /* Weltdaten (Leitstelle 05.12., Umzug zu Cloudflare Pages): auch ohne Service Worker von R2, mit Rückfall */
    { const w = await p.evaluate(() => [D.datenUrl("welt3d/index.json?t=5"), D.datenOrdner("echtzeit/welt/", "welt/"), D.datenUrl("../echtzeit/spiel.js")]);
      check(w[0] === R2_URL + "echtzeit/welt3d/index.json?t=5" && w[1] === R2_URL + "echtzeit/welt/" && w[2] === "../echtzeit/spiel.js", `Weltdaten → R2 (${w[0]}), Skripte nicht`);
      treffer.seite.length = 0; treffer.r2.length = 0;
      const ix = await p.evaluate(() => D.datenFetch("welt3d/index.json?t=5").then((r) => r.json()));
      check(ix.stand === "s1" && treffer.r2.includes("echtzeit/welt3d/index.json") && !treffer.seite.length, "welt3d/index.json von R2");
      const wj = await p.evaluate(() => D.datenFetch(D.datenOrdner("echtzeit/welt/", "welt/") + "welt.json").then((r) => r.json()));
      check(wj.w === 1 && treffer.r2.includes("echtzeit/welt/welt.json"), "R2-Adresse (WELT.daten) direkt geholt");
      const ns = await p.evaluate(() => D.datenFetch(D.datenOrdner("echtzeit/welt/", "welt/") + "nur-seite.json").then((r) => r.json()));
      check(ns.seite === 1 && treffer.seite.includes("echtzeit/welt/nur-seite.json"), "fehlt auf R2: dieselbe Datei von der eigenen Seite (datenZurueck)"); }
    /* R2 fällt aus: neue Sitzung */
    r2Weg = true; await p.goto(SEITE_URL + "echtzeit/spiel.html?daten=" + encodeURIComponent(R2_URL));
    check(!(await p.evaluate(() => D.datenPruefen(1500))) && (await p.evaluate(() => D.datenBasis())) === "", "R2 weg: datenPruefen schaltet für die Sitzung auf die Seite");
    treffer.seite.length = 0;
    check((await p.evaluate(() => fetch(D.datenUrl("../img/figuren-echt3d/held4mann.glb")).then((r) => r.text()))).startsWith("GLB") && treffer.seite.includes("img/figuren-echt3d/held4mann.glb"), "… Modelle kommen dann von der Seite");
    check((await p.evaluate(() => D.datenOrdner("echtzeit/welt/", "welt/"))) === "welt/", "… und die Weltdaten-Ordner wieder lokal");
    r2Weg = false;
    await p.goto(SEITE_URL + "echtzeit/spiel.html?daten=pages");
    check((await p.evaluate(() => D.datenBasis())) === "" && (await p.evaluate(() => D.datenUrl("../img/figuren-echt3d/held4mann.glb"))) === "../img/figuren-echt3d/held4mann.glb", "?daten=pages: alles von der Seite");
    await p.goto(SEITE_URL + "echtzeit/spiel.html");
    check((await p.evaluate(() => D.datenBasis())) === "", "ohne Bau-Vorgabe (DATEN_BASIS leer): alles wie bisher von der Seite");
    await ctx.close(); }

  console.log("\nService Worker");
  { const ctx = await br.newContext(), p = await ctx.newPage(); p.on("pageerror", (e) => seiteFehler.push(String(e)));
    treffer.seite.length = 0; treffer.r2.length = 0; r2Kaputt = "img/objekte3d/kueste/segelschiff.glb";
    await p.goto(SEITE_URL + "echtzeit/willkommen.html?sw=1"); await warte(p, () => window.EZDownload && window.EZDownload.stand());
    await p.evaluate(() => window.EZDownload.starten()); check(await warte(p, () => window.EZDownload.stand() && window.EZDownload.stand().fertig), "Erstdownload fertig");
    const s = await p.evaluate(() => window.EZDownload.stand());
    check(!s.fehler && s.geladen === s.gesamt, `vollständig (${s.geladen}/${s.gesamt})`);
    check(treffer.r2.includes("img/figuren-echt3d/held4mann.glb") && treffer.r2.includes("img/figuren-echt3d/held4mann.json") && !treffer.seite.includes("img/figuren-echt3d/held4mann.glb"),
      "Daten-Dateien von R2, nicht von der Seite");
    check(treffer.seite.includes("img/objekte3d/kueste/segelschiff.glb"), "R2 gestört (404) für eine Datei: diese von der Seite");
    check(treffer.r2.includes("img/welt/boden.webp") && treffer.r2.includes("img/objekte3d/symbole/axt.webp") && !treffer.seite.includes("img/welt/boden.webp"), "05.12.: auch alle übrigen Bilder von R2 (Seite schonen)");
    check(!treffer.r2.some((x) => x.startsWith("echtzeit/") && /\.(js|html)$/.test(x)), "Seiten und Skripte weiter von der Seite");
    r2Kaputt = "";
    await p.reload(); await warte(p, () => navigator.serviceWorker.controller); await p.waitForTimeout(500);
    treffer.seite.length = 0; treffer.r2.length = 0;
    const a = await p.evaluate((r2) => fetch(r2 + "img/figuren-echt3d/held4mann.glb", { mode: "cors" }).then((r) => r.text()), R2_URL);
    const b = await p.evaluate(() => fetch("../img/figuren-echt3d/held4mann.glb").then((r) => r.text()));
    check(a.startsWith("GLB") && b.startsWith("GLB") && !treffer.r2.some((x) => x.startsWith("img/")) && !treffer.seite.some((x) => x.startsWith("img/")),
      "danach aus dem Speicher – über die R2- wie über die Seiten-Adresse, kein Abruf");
    const c = await p.evaluate((r2) => fetch(r2 + "daten-probe.json", { method: "HEAD" }).then((r) => r.ok), R2_URL);
    check(c && treffer.r2.includes("daten-probe.json"), "Probe geht am Speicher vorbei zu R2");
    await ctx.close(); }
  check(!seiteFehler.length, `keine Seitenfehler ${seiteFehler.join(" | ")}`);
} finally { await br.close(); s1.close(); s2.close(); rmSync(W, { recursive: true, force: true }); rmSync(R, { recursive: true, force: true }); }
console.log(fehler ? `\n${fehler} Fehler` : "\nAlles grün"); process.exit(fehler ? 1 : 0);
