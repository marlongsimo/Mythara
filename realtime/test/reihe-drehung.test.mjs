/*
 * Riftmere – Zaun und Palisade: Optik und Kollision zeigen in dieselbe Richtung (Hotfix 10.12., Ortsmauern aus waelle.py).
 * Optik: client/src/welt3d/reihe.ts (three.js dreht um die Hochachse, lokale x-Achse → Welt (cos ry, -sin ry) in x|y). Kollision: shared/welt/bau.ts drehe().
 * Vorher wurde dreh von der Nachbar-Ausrichtung abgezogen: eine senkrechte Reihe mit dreh 90 stand quer. Aufruf (im Ordner realtime): node test/reihe-drehung.test.mjs
 */
import { build } from "esbuild"; import { writeFileSync, unlinkSync } from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const r = await build({ stdin: { contents: 'export { reiheDrehung } from "./client/src/welt3d/reihe"; export { drehe } from "./shared/welt/bau";', resolveDir: ".", loader: "ts" }, bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent" });
const datei = new URL("./reihe-drehung.gebaut.mjs", import.meta.url); writeFileSync(datei, r.outputFiles[0].text);
const { reiheDrehung, drehe } = await import(datei.href); unlinkSync(datei);
const achse = (ry) => [Math.cos(ry), -Math.sin(ry)]; /* lokale Längsachse (x) in Weltfeldern x|y */
const parallel = (a, b) => Math.abs(Math.abs(a[0] * b[0] + a[1] * b[1]) - 1) < 1e-6; /* ein Zaunstück ist vorn wie hinten gleich */
const senkrecht = [[0, 10, 10], [0, 10, 11], [0, 10, 12]], waagerecht = [[0, 10, 10], [0, 11, 10], [0, 12, 10]];
for (const dr of [90, 270]) { const o = achse(reiheDrehung(10, 11, dr, senkrecht)), k = drehe(1, 0, dr); check(parallel(o, k) && Math.abs(o[1]) > 0.99, `senkrechte Reihe, dreh ${dr}: Optik senkrecht wie die Kollision (${o.map((v) => v.toFixed(2))} · ${k})`); }
for (const dr of [0, 180]) { const o = achse(reiheDrehung(11, 10, dr, waagerecht)), k = drehe(1, 0, dr); check(parallel(o, k), `waagerechte Reihe, dreh ${dr}: Optik wie die Kollision`); }
{ const o = achse(reiheDrehung(10, 11, 0, senkrecht)); check(Math.abs(o[1]) > 0.99, "ohne dreh: weiter nach den Nachbarn ausgerichtet (alte Daten bleiben senkrecht)"); }
{ const o = achse(reiheDrehung(10, 11, 90, waagerecht)); check(Math.abs(o[1]) > 0.99, "dreh hat Vorrang vor den Nachbarn (Einzelstück quer zur Reihe)"); }
console.log(f ? `\nReihen-Drehung: ${f} FEHLER` : "\nReihen-Drehung: alles in Ordnung"); process.exit(f ? 1 : 0);
