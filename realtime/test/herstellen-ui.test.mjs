/*
 * Riftmere – Herstell-Auswahl „Was willst du herstellen?“ (#221): Kasten über dem Chat, mehrere Ergebnisse (gesperrte ausgegraut),
 * Menge 1/5/10/X/Alle (gemerkt), Ergebnis antippen startet; bei nur einem möglichen Ergebnis startet schon der Mengenknopf; Esc schließt.
 * Das Modul wird mit esbuild gebündelt. Aufruf (im Ordner realtime): node test/herstellen-ui.test.mjs
 */
import { createRequire } from "node:module"; import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { readFileSync, unlinkSync } from "node:fs";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const DATEI = join(tmpdir(), `riftmere-herstellen-${process.pid}.js`);
await build({ stdin: { contents: `import { mengenFenster } from "./client/src/mengenfenster"; window.MF = mengenFenster;`, resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "iife", outfile: DATEI, logLevel: "error" });
const js = readFileSync(DATEI, "utf8"); unlinkSync(DATEI);
const DREI = `[{ id: "kurz", name: "Kurzbogen (u)", hoechstens: 7 }, { id: "lang", name: "Langbogen (u)", hoechstens: 4, zu: "Level 4" }, { id: "schaft", name: "Armbrustschaft", hoechstens: 3 }]`;
const br = await chromium.launch();
try {
  for (const [nm, w, h] of [["Handy quer", 844, 390], ["PC", 1280, 720]]) {
    const p = await (await br.newContext({ viewport: { width: w, height: h } })).newPage(), fehler = []; p.on("pageerror", (e) => fehler.push(String(e)));
    await p.route("http://localhost:8793/**", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><body style="margin:0"><div class="ez-chat" style="position:fixed;left:10px;top:10px;width:400px;height:120px"></div></body>` }));
    await p.goto("http://localhost:8793/");
    await p.addScriptTag({ content: js });
    await p.evaluate((d) => { localStorage.clear(); window.__los = []; window.MF({ ergebnisse: eval(d), los: (id, n) => window.__los.push([id, n]) }); }, DREI);
    const lage = await p.evaluate(() => { const r = document.getElementById("ez-herstellen").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; });
    check(lage[0] === 10 && lage[1] === 10, `${nm}: Kasten liegt über dem Chat (${lage})`);
    check(await p.evaluate(() => document.querySelectorAll("#ez-herstellen .hding").length === 3 && document.querySelector('.hding[data-id="lang"]').disabled && /Level 4/.test(document.querySelector('.hding[data-id="lang"]').textContent)), `${nm}: drei Ergebnisse, gesperrtes ausgegraut mit Level`);
    await p.click('.hmenge[data-m="5"]'); check(await p.evaluate(() => !!document.getElementById("ez-herstellen") && !window.__los.length), `${nm}: bei mehreren Ergebnissen startet die Menge allein nichts`);
    await p.click('.hding[data-id="kurz"]'); check(await p.evaluate(() => JSON.stringify(window.__los) === '[["kurz",5]]' && !document.getElementById("ez-herstellen")), `${nm}: Kurzbogen × 5 gestartet, Kasten zu`);
    await p.evaluate((d) => { window.__los = []; window.MF({ ergebnisse: eval(d), los: (id, n) => window.__los.push([id, n]) }); }, DREI);
    check(await p.evaluate(() => document.querySelector(".hmenge.an").dataset.m === "5"), `${nm}: Menge gemerkt`);
    await p.click('.hmenge[data-m="alle"]'); await p.click('.hding[data-id="schaft"]'); check(await p.evaluate(() => JSON.stringify(window.__los) === '[["schaft",3]]'), `${nm}: Alle = so viele, wie die Zutaten hergeben`);
    await p.evaluate(() => { window.__los = []; window.MF({ ergebnisse: [{ id: "spannen", name: "Kurzbogen", hoechstens: 9 }], los: (id, n) => window.__los.push([id, n]) }); });
    await p.click('.hmenge[data-m="x"]'); await p.fill("#ez-herstellen form.hx input", "6"); await p.press("#ez-herstellen form.hx input", "Enter");
    check(await p.evaluate(() => JSON.stringify(window.__los) === '[["spannen",6]]'), `${nm}: ein Ergebnis – X 6 startet gleich`);
    await p.evaluate(() => window.MF({ ergebnisse: [{ id: "a", name: "A", hoechstens: 2 }], los: () => {} })); await p.keyboard.press("Escape");
    check(await p.evaluate(() => !document.getElementById("ez-herstellen")), `${nm}: Esc schließt`);
    check(!fehler.length, `${nm}: keine Fehler im Browser ${fehler.join(" | ")}`); }
} catch (e) { console.log("✗ Abbruch:", e.message); f++; }
await br.close(); console.log(f ? `${f} Fehler` : "Herstell-Auswahl: alles in Ordnung"); process.exit(f ? 1 : 0);
