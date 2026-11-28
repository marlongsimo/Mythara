/*
 * Riftmere – Schmieden ab Stufe 1 (A3, KANON 28.11.): Trainingsschwert und Trainingsschild am Amboss aus je einem Kupferbarren, Schmieden 1, kleine XP.
 * Aufruf (im Ordner realtime): node test/schmieden-start.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-schmiedenstart-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { REZEPTE, rezept, rezeptBeruf, rezepteAn } from "./shared/handwerk"; export { GEGENSTAENDE } from "./shared/gegenstaende";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { rezept, rezeptBeruf, rezepteAn, GEGENSTAENDE: G } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };

console.log("\nSchmieden ab Stufe 1 (Amboss, Kupferbarren)");
for (const [id, name] of [["ritterschwert", "Trainingsschwert"], ["rundschild", "Trainingsschild"]]) { const r = rezept(id);
  check(r && r.station === "amboss" && rezeptBeruf(r) === "schmieden" && r.level === 1 && !r.quest && r.ergebnis === id && r.zutaten.length === 1 && r.zutaten[0].g.join() === "barren_kupfer" && r.zutaten[0].n === 1 && r.xp > 0 && r.xp <= 20,
    `${name}: Amboss, Schmieden 1, genau 1 Kupferbarren, ${r ? r.xp : "?"} XP`);
  check(G[id] && G[id].name === name && !G[id].untauschbar && G[id].seltenheit === "anfaenger", `${name} bleibt, wie er ist (Anfänger, tauschbar)`); }
check(rezepteAn("amboss").filter((r) => r.level === 1 && !r.quest).length >= 2, "am Amboss gibt es auf Stufe 1 jetzt etwas außer Quest-Teilen");
check(!rezept("spitzhacke_training") && !rezept("holzbeil_training"), "Trainings-Spitzhacke und -Holzbeil bleiben ohne Rezept (Präzisierung des Nutzers)");

console.log(f ? `\n${f} FEHLER` : "\nSchmieden ab Stufe 1: alles in Ordnung");
process.exit(f ? 1 : 0);
