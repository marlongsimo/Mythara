/*
 * Riftmere – Beute am Boden: Schilder mehrerer Gegenstände auf einem Feld werden gestaffelt (client/src/welt3d/bodenstapel.ts, Fall F5).
 * Aufruf (im Ordner realtime): node test/bodenstapel.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-bodenstapel-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../client/src/welt3d/bodenstapel.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const { schildStaffel } = await import(datei);
const s = schildStaffel([{ i: 1, x: 6500.2, y: 6400.4 }, { i: 2, x: 6500.8, y: 6400.9 }, { i: 3, x: 6500.5, y: 6400.5 }, { i: 4, x: 6510.5, y: 6400.5 }]);
check(s.get(1) === 0, "der erste Gegenstand auf dem Feld bleibt auf der Grundhöhe");
check(Math.abs(s.get(2) - 0.3) < 1e-9 && Math.abs(s.get(3) - 0.6) < 1e-9, "weitere auf demselben Feld je 0,3 höher");
check(s.get(4) === 0, "ein Gegenstand auf einem anderen Feld wird nicht gestaffelt");
const h = schildStaffel([{ i: 1, x: 5.5, y: 5.5 }, { i: 2, x: 5.6, y: 5.6, h: 9 }, { i: 3, x: 5.7, y: 5.7, h: 9 }, { i: 4, x: 5.8, y: 5.8 }]);
check(h.get(2) === 0 && h.get(3) === 0, "Teile eines Todeshaufens tragen ein gemeinsames Schild: keine Staffelung");
check(Math.abs(h.get(4) - 0.3) < 1e-9, "Todeshaufen-Teile zählen für die Staffelung der übrigen nicht mit");
check(schildStaffel([]).size === 0, "leere Liste: nichts");
console.log(f ? `\n${f} fehlgeschlagen` : "\nalles grün"); process.exit(f ? 1 : 0);
