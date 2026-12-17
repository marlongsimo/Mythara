/*
 * Riftmere – Bewegungsname im „hieb“ und Effekt-Rezept (fx) in Ansage und Spezial (Auftrag des Nutzers 17.12., „Server statt App-Code“, Teile 3 und 4).
 * Namen von Godot-Spiel. Aufruf (im Ordner realtime): node test/bewegung-fx.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import fs from "node:fs";
const datei = join(tmpdir(), `riftmere-bewegung-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/karte"; export * from "./shared/kampfwerte"; export * from "./shared/bewegung"; export { SPEZIAL } from "./shared/spezial"; export { GEGENSTAENDE } from "./shared/gegenstaende"; export { SERVER_KANN } from "./server/src/auftrag";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); fs.unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const bw = (w) => M.kampfwerte({ ...M.NULL_XP }, { waffe: w }, 1).waffe.bewegung;
console.log("\nBewegung je Waffe (Teil 3)");
const soll = { ritterschwert: "hieb1h", eidzweihaender: "hieb2h", mondsichel: "hieb2h", eiddolch: "stich", sterndorn: "stich2h", sternbrecher: "hieb_kolben", jagdbogen: "bogen", mondlangbogen: "bogen", eisenwacht_schildbogen: "bogen", sternarmbrust: "armbrust1h", hirtenstab: "zauber_stab", arkanum: "zauber_buch", holzbeil_einfach: "angriff", wuestenwind: "stich2h" };
const falsch = Object.entries(soll).filter(([w, b]) => bw(w) !== b).map(([w, b]) => `${w}: ${bw(w)} statt ${b}`);
check(!falsch.length, `Waffenarten → Clip-Namen von Godot-Spiel${falsch.length ? " – " + falsch.join(", ") : ""}`);
check(Object.values(M.GEGENSTAENDE).filter((G) => G.waffe).every((G) => typeof bw(G.id) === "string"), "jede Waffe hat einen Bewegungsnamen (Rückfall „stich“)");
check(M.hiebBewegung({ art: "Neuartig" }) === M.HIEB_RUECKFALL && M.hiebBewegung({ art: "Dolch", bewegung: "eigen" }) === "eigen", "unbekannte Art → Rückfall, eigene Angabe am Gegenstand geht vor");
console.log("\nIm Kampf");
M.setzeKarte({ zeilen: Array.from({ length: 30 }, () => ".".repeat(40)), start: [[1, 1]], lager: [] }, 1);
{ const s = M.Sim.welt(3, 999, true); s.wesen = s.wesen.filter((w) => w.held); s["karte"].MEHRKAMPF = [[0, 0, 1e5, 1e5]]; s.spezialAn = true;
  const kw = M.kampfwerte({ ...M.NULL_XP, geschick: M.xpFuer(50), staerke: M.xpFuer(50) }, { waffe: "wuestenwind" }, 1); kw.geladen = true;
  const id = s.beitreten("schildwaechter", 0, { x: 15, y: 15.5 }, kw), h = s.nach(id); h.max = h.lp = 1e6;
  const z = s["neu"](false, "heidewolf", 1, { x: 16.4, y: 15.5 }, true, 7); z.lp = z.max = 1e9; z.wach = true; z.zielId = id; z.tempo = 0;
  s.eingabe({ t: "ziel", id: z.id }, id); s.eingabe({ t: "spezial", an: true }, id); const ev = [];
  for (let i = 0; i < Math.round(8 / s.dt); i++) { z.x = 16.4; z.y = 15.5; s.schritt(); ev.push(...s.zustand().ev); }
  const hh = ev.filter((e) => e.a === "hieb" && e.id === id), hz = ev.filter((e) => e.a === "hieb" && e.id === z.id), sp = ev.find((e) => e.a === "spezial");
  check(hh.length && hh.every((e) => e.b === "stich2h"), `Held mit Wüstenwind: „hieb“ mit b = stich2h (${hh.length}×)`);
  check(hz.length && hz.every((e) => e.b === undefined), "Gegner ohne eigenen Namen: kein b (App nimmt „angriff“)");
  check(sp && sp.fx === "wirbelwind" && sp.anim === "spezial_speer", "Spezial: fx = wirbelwind (anim wie bisher)"); }
console.log("\nAnsage und Merkmal (Teil 4)");
{ const src = fs.readFileSync(new URL("../shared/sim.ts", import.meta.url), "utf8");
  check(/a: "ansage", id: w\.id, name: A\.name, felder, t, fx: A\.fx \|\| A\.name/.test(src), "Ansage: fx = eigenes Rezept oder der Name");
  check(Object.values(M.SPEZIAL).every((S) => !S.fx || typeof S.fx === "string") && ["auftrag", "hieb_b", "fx"].every((k) => M.SERVER_KANN.includes(k)), "hallo: kann enthält auftrag, hieb_b, fx"); }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
