/*
 * Riftmere – Etappe-1-Weltobjekte an ETAPPE1_AN (Welt/Integration 07.12.): Scheinstadt „etappe1“ in den Stadtstufen.
 * Objekte mit ausbau „etappe1“ (Jagdtafeln, Splittersteine) sind nur da, wenn Etappe 1 an ist – für alle gleich, keine Quest schaltet sie frei.
 * Interaktionen erben beim Bau die Stufe ihres Objekts (der Browser bietet sie nur an, wenn das Objekt da ist).
 * Aufruf (im Ordner realtime): node test/etappe1-ausbau.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-etappe1-ausbau-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/stadtstufen"; export * from "./shared/welt/bau"; export { ETAPPE1_AN } from "./shared/etappe1"; export { SPLITTERSTEINE, steinMerker } from "./shared/splitternetz";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const ST = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const an = (...s) => (x) => s.includes(x), keiner = () => false;

console.log("\nScheinstadt etappe1");
const E = ST.STAEDTE.find((s) => s.id === "etappe1");
check(!!E && E.stufen[0].id === "etappe1_aus" && !E.stufen[0].schalter && E.stufen[1].id === "etappe1" && E.stufen[1].schalter === "etappe1_an", "etappe1_aus → etappe1 (Schalter etappe1_an)");
check(new Set(ST.STAEDTE.flatMap((s) => s.stufen.map((x) => x.id))).size === ST.STAEDTE.flatMap((s) => s.stufen).length, "keine Stufe doppelt");
check(typeof ST.ETAPPE1_AN === "boolean", "ETAPPE1_AN ist ein Schalter (an oder aus)");
ST.etappe1SichtSetzen(ST.ETAPPE1_AN); check(!ST.ETAPPE1_AN === !ST.ausbauDa("etappe1", undefined, keiner), "Sicht beim Laden folgt ETAPPE1_AN");
ST.etappe1SichtSetzen(false); /* ab hier Etappe 1 aus gesetzt: gleich, ob ETAPPE1_AN an oder aus */

console.log("\nSichtbarkeit folgt ETAPPE1_AN, nicht den Quests");
check(!ST.ausbauDa("etappe1", undefined, keiner) && !ST.markeDa("etappe1|", keiner), "aus: Jagdtafel/Splitterstein nicht da");
check(!ST.ausbauDa("etappe1", undefined, an("etappe1_an")), "ein Questschalter „etappe1_an“ schaltet nichts frei");
check(ST.ausbauDa(undefined, "etappe1", keiner), "ausbau_bis etappe1 (Altes, das mit Etappe 1 verschwindet): solange aus, da");
check(ST.stufenSchluessel(keiner).split(",").every((x) => x === "0"), "aus: überall die erste Stufe (kein Neubau beim Laden)");
ST.etappe1SichtSetzen(true);
check(ST.ausbauDa("etappe1", undefined, keiner) && ST.markeDa("etappe1|", keiner) && !ST.ausbauDa(undefined, "etappe1", keiner), "an: da (und ausbau_bis etappe1 weg)");
check(ST.ausbauDa("abtei", undefined, keiner) === false && ST.ausbauDa("abtei", undefined, an("grauwacht_abtei")), "die übrigen Städte bleiben unberührt");
ST.etappe1SichtSetzen(false);
check(!ST.ausbauDa("etappe1", undefined, keiner), "wieder aus");

console.log("\nInteraktionen erben die Stufe ihres Objekts");
{ const d = { region: { id: "testort", name: "Test", ursprung: [0, 0], chunks: [1, 1], biom: "wald" }, gelaende: Array.from({ length: 32 }, () => ".".repeat(32)),
    objekte: [{ id: "tafel1", objekt: "kiste", x: 5.5, y: 5.5, ausbau: "etappe1" }, { id: "fass", objekt: "kiste", x: 9.5, y: 5.5 }],
    spiel: { kollision: { sperren: [], freigeben: [] }, figuren: [], start: [], spawnzonen: [], ausgaenge: [], interaktionen: [
      { id: "jagdtafel_test", art: "lesen", x: 5.5, y: 6.5, radius: 1.5, objekt: "tafel1", abgleich: "keiner" },
      { id: "fass_lesen", art: "lesen", x: 9.5, y: 6.5, radius: 1.5, objekt: "fass", abgleich: "keiner" },
      { id: "eigen", art: "lesen", x: 12.5, y: 6.5, radius: 1.5, objekt: "tafel1", ausbau_bis: "burg", abgleich: "keiner" }] } };
  const gel = { arten: [{ id: "gras", name: "Gras", zeichen: ".", begehbar: true, wasser: false }] }, obj = { objekte: [{ id: "kiste", name: "Kiste", kategorie: "kleinteil", kollision: { art: "rechteck", x: -0.5, y: -0.5, b: 1, h: 1 } }] };
  const I = ST.chunksBauen(d, gel, obj).chunks[0].interaktionen, by = (id) => I.find((a) => a.id === id);
  check(by("jagdtafel_test").ausbau === "etappe1" && !by("jagdtafel_test").ausbau_bis, "Lesestelle an der Jagdtafel bekommt ausbau etappe1");
  check(!("ausbau" in by("fass_lesen")) && !("ausbau_bis" in by("fass_lesen")), "Interaktion an gewöhnlichem Objekt: unverändert");
  check(by("eigen").ausbau_bis === "burg" && !by("eigen").ausbau, "eigene Stufe der Interaktion geht vor");
  check(!ST.ausbauDa(by("jagdtafel_test").ausbau, by("jagdtafel_test").ausbau_bis, keiner), "Browser-Prüfung: solange Etappe 1 aus, nichts anzubieten"); }

console.log("\nStufen je Splitterstein (Welt: ausbau / ausbau_bis splitterstein_<id>)");
{ const ids = ST.SPLITTERSTEINE.map((z) => z.id), K = (id) => ST.steinMerker(id);
  check(ids.length >= 13 && ids.every((id) => { const S = ST.STAEDTE.find((s) => s.id === "stein_" + id); return S && S.stufen[1].id === K(id) && S.stufen[1].schalter === K(id); }), `je Stein eine Scheinstadt (${ids.length} Steine), Stufe und Schalter splitterstein_<id>`);
  check(new Set(ST.STAEDTE.flatMap((s) => s.stufen.map((x) => x.id))).size === ST.STAEDTE.flatMap((s) => s.stufen).length, "keine Stufe doppelt (mit den Steinen)");
  const id = ids.find((x) => x === "kielmund") || ids[0], gebunden = an(K(id));
  check(ST.ausbauDa(undefined, K(id), keiner) && !ST.ausbauDa(K(id), undefined, keiner), `${id} nicht frei: altes Modell da, gebundenes weg`);
  check(!ST.ausbauDa(undefined, K(id), gebunden) && ST.ausbauDa(K(id), undefined, gebunden), `${id} frei: altes Modell weg, gebundenes da`);
  check(ST.ausbauDa(undefined, K(ids[1]), gebunden), "ein gebundener Stein ändert die anderen nicht");
  check(!ST.ausbauDa("etappe1", K(id), keiner), "Etappe 1 aus: der Splitterstein (ausbau etappe1, ausbau_bis splitterstein_<id>) fehlt in jedem Fall");
  check(ST.stufenSchluessel(keiner) !== ST.stufenSchluessel(gebunden), "Binden ändert den Stufenschlüssel (der Browser baut neu)");
  const neuerStein = `etappe1|${K(id)}`; /* Welt: <id>_splitter – ausbau etappe1, ausbau_bis splitterstein_<id> */
  check(!ST.markeDa(neuerStein, keiner) && !ST.markeDa(neuerStein, gebunden), "gebackene Marke „etappe1|splitterstein_<id>“: solange Etappe 1 aus, nie da (beide Hälften zählen)");
  ST.etappe1SichtSetzen(true); check(ST.markeDa(neuerStein, keiner) && !ST.markeDa(neuerStein, gebunden), "Etappe 1 an: ungebunden da, gebunden weg"); ST.etappe1SichtSetzen(false);
  check(ST.stufenSchluessel(keiner).split(",").every((x) => x === "0"), "ohne Schalter überall die erste Stufe"); }

console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
