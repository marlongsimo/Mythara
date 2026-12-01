/*
 * Riftmere – „Fehler melden“ (Wunsch des Nutzers, 30.11.): Fenster, Prüfung der Länge, Senden über rpg_feedback_send (p_art „bug“) mit Kontext
 * (Ort, Stelle, Plattform, Bildschirm, Build, Grafik, letzte Konsolenfehler – kein Chat, unter 4 KB), Dank im Chat, Fehlertext vom Server in der Statuszeile.
 * Das Modul wird mit esbuild gebündelt; konto.ts ist durch eine Attrappe ersetzt, die die Aufrufe mitschreibt. Aufruf (im Ordner realtime): node test/fehler-melden-ui.test.mjs
 */
import { createRequire } from "node:module"; import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { readFileSync, unlinkSync } from "node:fs";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const DATEI = join(tmpdir(), `riftmere-fehlermelden-${process.pid}.js`);
const ECHT = new URL("../client/src/konto.ts", import.meta.url).pathname;
const attrappe = { name: "konto-attrappe", setup(b) { b.onResolve({ filter: /\/konto$/ }, (a) => (a.importer === "attrappe" ? null : { path: "konto", namespace: "attrappe" }));
  b.onLoad({ filter: /.*/, namespace: "attrappe" }, () => ({ contents: `export * from ${JSON.stringify(ECHT)};
    export function kontoRpc(fn, a) { (window.__rpc = window.__rpc || []).push([fn, a]); return window.__antwort ? Promise.reject(new Error(window.__antwort)) : Promise.resolve({ ok: true }); }`, loader: "js", resolveDir: "/" })); } };
await build({ stdin: { contents: `import { fehlerMeldenFenster, fehlerKontext } from "./client/src/fehlermelden"; window.FM = { fehlerMeldenFenster, fehlerKontext };`, resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" },
  bundle: true, format: "iife", outfile: DATEI, plugins: [attrappe], logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
const js = readFileSync(DATEI, "utf8"); unlinkSync(DATEI);
const br = await chromium.launch();
try {
  for (const [nm, w, h] of [["Handy quer", 844, 390], ["PC", 1280, 720]]) {
    const p = await (await br.newContext({ viewport: { width: w, height: h } })).newPage(), seitenfehler = []; p.on("pageerror", (e) => seitenfehler.push(String(e)));
    await p.route("http://localhost:8792/**", (r) => r.fulfill(r.request().url().endsWith("/") ? { contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><body><div id="ez-konto" hidden></div><script src="spiel.js?v=test123"></script></body>` } : { contentType: "text/javascript", body: "" }));
    await p.goto("http://localhost:8792/");
    await p.addScriptTag({ content: js }); if (process.env.DEBUG) console.log("seitenfehler:", seitenfehler); await p.evaluate(() => console.error("Testfehler: Bild fehlt"));
    await p.evaluate(() => window.FM.fehlerMeldenFenster()); await p.waitForTimeout(200);
    check(await p.evaluate(() => !!document.querySelector("#ez-konto .tafel.fehlermelden textarea")), `${nm}: Fenster mit Textfeld`);
    await p.fill(".tafel.fehlermelden textarea", "kurz"); await p.evaluate(() => document.querySelector('.tafel.fehlermelden button[type="submit"]').click()); await p.waitForTimeout(100);
    check(await p.evaluate(() => !window.__rpc && /mindestens 5 Zeichen/.test(document.querySelector(".tafel.fehlermelden .status").textContent)), `${nm}: unter 5 Zeichen wird nicht gesendet`);
    await p.evaluate(() => { window.__antwort = "Du hast gerade schon mehrere Nachrichten geschickt. Bitte versuch es später noch einmal."; });
    await p.fill(".tafel.fehlermelden textarea", "Die Bank in Weidenhain bleibt leer."); await p.evaluate(() => document.querySelector('.tafel.fehlermelden button[type="submit"]').click()); await p.waitForTimeout(200);
    check(await p.evaluate(() => /später noch einmal/.test(document.querySelector(".tafel.fehlermelden .status").textContent) && !document.querySelector('.tafel.fehlermelden button[type="submit"]').disabled), `${nm}: Fehler vom Server in der Statuszeile, Senden wieder möglich`);
    await p.evaluate(() => { window.__antwort = ""; window.__rpc = []; }); await p.evaluate(() => document.querySelector('.tafel.fehlermelden button[type="submit"]').click()); await p.waitForTimeout(200);
    const r = await p.evaluate(() => (window.__rpc || [])[0]);
    check(r && r[0] === "rpg_feedback_send" && r[1].p_art === "bug" && r[1].p_text === "Die Bank in Weidenhain bleibt leer.", `${nm}: rpg_feedback_send mit p_art „bug“`);
    const k = r && r[1].p_kontext;
    check(k && k.fehlermeldung && k.plattform === "Browser" && /×/.test(k.bildschirm) && k.build === "test123" && k.fehler.some((x) => /Testfehler/.test(x)) && !("chat" in k) && JSON.stringify(k).length < 4000,
      `${nm}: Kontext (Plattform, Bildschirm, Build, Konsolenfehler, kein Chat, < 4 KB): ${JSON.stringify(k).slice(0, 160)}`);
    check(await p.evaluate(() => document.getElementById("ez-konto").hidden), `${nm}: Fenster nach dem Senden zu`);
    check(!seitenfehler.length, `${nm}: keine Fehler im Browser ${seitenfehler.join(" | ")}`); }
} catch (e) { console.log("✗ Abbruch:", e.message); f++; }
await br.close(); console.log(f ? `${f} Fehler` : "Fehler melden: alles in Ordnung"); process.exit(f ? 1 : 0);
