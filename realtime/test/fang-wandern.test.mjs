/*
 * Riftmere – unregelmäßig wandernde Fangstellen (#180-Nachtrag, Entscheidung des Nutzers: gegen Bot-Angeln, Punkt 2):
 * jede aktiv gewordene Stelle würfelt ihre Weiterzieh-Chance (bei fall 0,12: 6–20 % je Fang), und mitten im Wurf (Versuch ohne Fang) zieht sie selten weiter.
 * Ohne Server-Prozess (nachgebildete Supabase), mit festem Zufall.
 * Aufruf (im Ordner realtime): node test/fang-wandern.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-fangwandern-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as I from "./server/src/inventar"; export * as F from "./server/src/fischen"; export { wuerfelSetzen } from "./server/src/sammeln"; export { wanderFaktor, WANDER_STREUUNG, MITTEN_CHANCE } from "./shared/sammeln"; export { FANGSTELLEN, FISCHE, fangstelle, ANGEL_WEIT } from "./shared/fischen"; export { xpFuer } from "./shared/kampfwerte";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { I, F, wuerfelSetzen, wanderFaktor, WANDER_STREUUNG, MITTEN_CHANCE, FANGSTELLEN, FISCHE, fangstelle, xpFuer } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
let ROW = []; const sb = async (p) => (p.includes("rpg_held?") ? ROW : null);
let z = 12345; wuerfelSetzen(() => { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; }); /* fester Zufall */

console.log("\nStreuung je Stelle");
check(Math.abs(wanderFaktor(0) - 0.5) < 1e-9 && Math.abs(wanderFaktor(1) - 1.67) < 1e-9, `Faktor ${WANDER_STREUUNG.min} … ${WANDER_STREUUNG.max} → bei fall 0,12: ${(0.12 * WANDER_STREUUNG.min * 100).toFixed(0)}–${(0.12 * WANDER_STREUUNG.max * 100).toFixed(0)} % je Fang`);
check(MITTEN_CHANCE > 0 && MITTEN_CHANCE <= 0.05, `mitten im Wurf: ${MITTEN_CHANCE * 100} % je Versuch ohne Fang`);

console.log("\nEin Nachmittag am Wasser (Simulation, fester Zufall)");
const NACHR = []; F.fischEinrichten({ sb, senden: (_s, m) => NACHR.push(m), alle: () => [] });
ROW = [{ waffe: "schwert", inventar: { angelegt: {}, rucksack: ["angelrute", { g: "wurm", n: 100000 }], v: 2, berufe: { fischen: 0 } } }]; await I.inventarLaden(sb, "anna"); /* Level 1: viele Würfe ohne Fang */
const grund = (id) => fangstelle(id).grund, G0 = grund(FANGSTELLEN.find((s) => FISCHE[s.art] && FISCHE[s.art].koeder === "wurm" && FISCHE[s.art].level <= 99).id);
const imGrund = FANGSTELLEN.filter((s) => grund(s.id) === G0);
const gruende = {}; let t = Date.now(), faenge = 0, wegNachFang = 0, wegMitten = 0, wegZeit = 0, starts = 0; const faktoren = new Set();
for (let runde = 0; runde < 600 && starts < 400; runde++) {
  const aktiv = imGrund.filter((s) => !F.fischRuhend().includes(s.id)); if (!aktiv.length) { t += 100_000; F.fischTakt(t); continue; }
  const S = aktiv[0], sp = { nutzer: "anna", gast: false, wx: S.x, wy: S.y + 1 }; NACHR.length = 0;
  const r = F.fischStart(sp, S.id); if (r) { t += 5000; F.fischTakt(t); continue; } starts++; faktoren.add(F.fischFaktor(S.id).toFixed(3));
  for (let k = 0; k < 400; k++) { t += 2600; const ab = NACHR.length; F.fischTakt(t); const tick = NACHR.slice(ab), stop = tick.find((m) => m.tat === "stop"); if (stop) {
      if (stop.grund === "weiter") { const davor = tick.slice(0, tick.indexOf(stop)); if (davor.some((m) => m.tat === "fang")) wegNachFang++; else if (davor.some((m) => m.tat === "hieb")) wegMitten++; else wegZeit++; } break; } }
  faenge += NACHR.filter((m) => m.tat === "fang").length; { const st = NACHR.find((m) => m.tat === "stop"); gruende[st ? st.grund : "-"] = (gruende[st ? st.grund : "-"] || 0) + 1; }
  for (const x of I.kompakt(I.inventarVon("anna").rucksack)) { const g = typeof x === "string" ? x : x.g; if (g.startsWith("fisch_") || g === "splitter") while (I.abgeben(sb, "anna", g)); } /* Rucksack leeren (Fische stapeln nicht) */ }
check(starts > 50, `${starts} Mal angesetzt, ${faenge} Fänge (Enden: ${JSON.stringify(gruende)})`);
check(faktoren.size >= Math.min(starts, 20), `jede aktiv gewordene Stelle hat ihren eigenen Faktor (${faktoren.size} verschiedene bei ${starts} Ansätzen)`);
check(wegMitten > 0, `die Fische ziehen auch mitten im Wurf weiter (${wegMitten} Mal; ${wegZeit} Mal nach der Zeit des Grunds)`);
{ const q = wegNachFang / Math.max(1, faenge); check(q > 0.06 && q < 0.2, `nach einem Fang ziehen sie im Mittel mit ${(q * 100).toFixed(1)} % weiter (6–20 % je Stelle)`); }
console.log(f ? `\nFang-Wandern: ${f} FEHLER` : "\nFang-Wandern: alles in Ordnung");
process.exit(f ? 1 : 0);
