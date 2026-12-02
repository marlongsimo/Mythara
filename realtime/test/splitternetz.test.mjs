/*
 * Riftmere – Splitternetz (Etappe 1, ENTWURF, Schalter aus; shared/splitternetz.ts):
 *  – 13 Steine, keiner in der Waldmark; Quest-Steine wie heute (Weidenhain, Kielmund, Steinhag), die übrigen über Binden (250 Splitter, am Stein)
 *  – Übergang: Osthof → Nordsaum, Ostufer-Turm → Graufurt; Platzhalter ohne Stelle und „später“ (Sandwaage) sind gesperrt
 *  – bindenPruefen: Nähe, Preis, schon gebunden, Quest-Stein, später
 *  – steineFrei (shared/splitternetzfrei.ts): freie Steine aus Queststand und Merkern, für Server und Browser
 * Aufruf: node test/splitternetz.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const AUS = join(tmpdir(), `riftmere-splitternetz-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../shared/splitternetz.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const N = await import(AUS); unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const S = N.SPLITTERSTEINE, Z = (id) => N.splitterstein(id);
check(N.splitternetzAn() === N.SPLITTERNETZ_AN && N.splitternetzAn("an") === true && N.splitternetzAn("aus") === false, `Schalter: ohne Umgebung wie ETAPPE1_AN (jetzt ${N.SPLITTERNETZ_AN ? "an" : "aus"}); SPLITTERNETZ=an/aus schlägt ihn`);
check(S.length === 13 && new Set(S.map((z) => z.id)).size === 13 && !S.some((z) => /waldmark/.test(z.region)), `13 Steine, jeder einmal, keiner in der Waldmark (${S.map((z) => z.id).join(", ")})`);
check(["weidenhain_linde", "kielmund", "steinhag"].every((id) => Z(id).quest && N.steinGesetzt(Z(id))) && S.filter((z) => z.quest).length === 3, "drei Quest-Steine wie heute, mit Stelle");
check(Z("nordsaum").ersetzt === "osthof_muehle" && Z("graufurt").ersetzt === "ostufer_turm", "Übergang: Osthof → Nordsaum, Ostufer-Turm → Graufurt");
const keine = () => false, alle = () => true;
check(S.filter((z) => !z.spaeter).every((z) => N.steinGesetzt(z)) && Z("graufurt").x === 6613.5 && Z("graufurt").y === 6509.5 && Z("graufurt").region === "osthang" && Z("erlengrund").region === "fl_201_211", "alle Steine außer Sandwaage haben eine Stelle (Welt 02.12.: außerhalb der Orte)");
{ const ohne = { ...Z("graufurt"), x: undefined, y: undefined }; check(!N.steinFrei(ohne, keine, alle, alle), "ohne Stelle: gesperrt, auch mit Merker oder altem Ziel"); }
check(Boolean(Z("sandwaage").spaeter) && N.bindenPruefen(Z("sandwaage"), {}, false, 999) === Z("sandwaage").spaeter, "Sandwaage: kommt später (gesperrt, mit Hinweis)");
check(!N.steinFrei(Z("graufurt"), keine, keine, keine) && N.steinFrei(Z("graufurt"), keine, (m) => m === N.steinMerker("graufurt"), keine) && N.steinFrei(Z("graufurt"), keine, keine, (a) => a === "ostufer_turm"), "Graufurt: frei durch Binden (Merker) oder Übergang vom Ostufer-Turm");
check(N.steinFrei(Z("kielmund"), (id) => id === "kueste_die_suedstrasse", keine, keine) && !N.steinFrei(Z("kielmund"), keine, alle, alle), "Kielmund: nur über seine Quest");
const nah = { x: 6613.5, y: 6507.5 } /* am Stein (zwei Felder nördlich der Ankunft) */, weit = { x: 6650, y: 6509.5 };
check(N.bindenPruefen(Z("graufurt"), nah, false, 250) === null, "Binden: nah genug, 250 Splitter → geht");
check(/näher/.test(N.bindenPruefen(Z("graufurt"), weit, false, 999)) && /250 Splitter/.test(N.bindenPruefen(Z("graufurt"), nah, false, 249)) && /schon gebunden/.test(N.bindenPruefen(Z("graufurt"), nah, true, 999)), "Binden abgelehnt: zu weit, zu wenig Splitter, schon gebunden");
check(/Aufgabe/.test(N.bindenPruefen(Z("kielmund"), { x: 6420.5, y: 7373.5 }, false, 999)) && /gibt es nicht/.test(N.bindenPruefen(undefined, nah, false, 999)), "Quest-Stein bindet man nicht; unbekannter Stein");
/* shared/splitternetzfrei.ts: gleiche Prüfung für Server und Browser (Queststand + Merker) */
{ const AUS2 = join(tmpdir(), `riftmere-splitternetzfrei-${process.pid}.mjs`);
  await build({ entryPoints: [new URL("../shared/splitternetzfrei.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: AUS2, logLevel: "error" });
  const F = await import(AUS2); unlinkSync(AUS2); const nichts = () => "", fertig = () => "fertig";
  check(F.steineFrei(nichts, keine).length === 0, "neuer Held: kein Stein frei");
  check(F.steineFrei(nichts, (m) => m === N.steinMerker("erlengrund")).map((z) => z.id).join() === "erlengrund", "gebunden (Merker splitterstein_erlengrund): Erlengrund frei");
  const alleQ = F.steineFrei(fertig, keine).map((z) => z.id);
  check(["weidenhain_linde", "kielmund", "steinhag"].every((id) => alleQ.includes(id)) && !alleQ.includes("erlengrund") && !alleQ.includes("sandwaage"), `alle Quests fertig: Quest-Steine und Übergänge frei, gebundene nicht (${alleQ.join(", ")})`); }
console.log(f ? `\nSplitternetz: ${f} FEHLER` : "\nSplitternetz: alles in Ordnung"); process.exit(f ? 1 : 0);
