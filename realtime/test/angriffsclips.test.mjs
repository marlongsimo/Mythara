import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";

// Testet die tatsächliche JSON-Datei beim Modulstart sowie eigene Regeln ohne Änderung der Spieldaten.
const lesen = endung => readFileSync(new URL("../shared/angriffsclips." + endung, import.meta.url), "utf8");
const { code } = transformSync(lesen("ts"), { loader: "ts", format: "cjs" });
const modul = {};
new Function("module", "require", code)(modul, () => JSON.parse(lesen("json")));
const { angriffsclips } = modul.exports;
const folge = { modus: "folge", clips: ["hieb1h", "stich"] };
const regeln = {
  waffen: { ritterschwert: folge },
  gegner: { rotmantel: { modus: "zufall", clips: ["eins", "zwei"] } },
  bossphasen: { rotmantel_2: { modus: "folge", clips: ["wut", "zorn"] } },
};
const zufall = [0.99, 0];
const { waehle, hatWaffe } = angriffsclips(regeln, () => zufall.shift());
const a = {}, b = {}, boss = {};
assert.ok(hatWaffe("ritterschwert"));
assert.equal(waehle(a, "ritterschwert"), "hieb1h");
assert.equal(waehle(b, "ritterschwert"), "hieb1h");
assert.equal(waehle(a, "ritterschwert"), "stich");
assert.equal(waehle(a, "ritterschwert"), "hieb1h");
assert.equal(waehle(boss, undefined, "rotmantel", 0), "zwei");
assert.equal(waehle(boss, undefined, "rotmantel", 1), "wut");
assert.equal(waehle(boss, undefined, "rotmantel", 1), "zorn");
assert.equal(waehle(boss, undefined, "rotmantel", 2), "eins");
assert.equal(waehle(a, "unbekannt"), undefined);
assert.equal(waehle(b, undefined, "wolf"), undefined);
assert.deepEqual(zufall, []);
for (const falsch of [null, {}, { ...regeln, extra: {} }, { ...regeln, bossphasen: { rotmantel_0: folge } },
  ...[{ modus: "falsch" }, { clips: [] }, { clips: [23] }, { clips: ["../Pfad"] }, { clips: Array(33).fill("a") },
    { typ: "x" }].map(patch => ({ ...regeln, waffen: { waffe: { ...folge, ...patch } } }))]) {
  assert.throws(() => angriffsclips(falsch), /angriffsclips\.json/);
}
console.log("Angriffsclips: eigene Folgen, Zufall, Phasen, Rückfall und Validierung ok");

// Echte Kampfwerte und Hieb-Ereignisse mit einer Testkonfiguration im Speicher.
const { build } = await import("esbuild");
const { createRequire } = await import("node:module");
const { fileURLToPath } = await import("node:url");
const bundle = await build({
  stdin: { contents: 'export { Sim } from "./sim"; export { kampfwerte, NULL_XP } from "./kampfwerte";',
    resolveDir: fileURLToPath(new URL("../shared/", import.meta.url)) },
  platform: "node", format: "cjs", bundle: true, write: false,
  plugins: [{ name: "testclips", setup(builder) {
    builder.onLoad({filter: /angriffsclips\.json$/}, () => ({contents: JSON.stringify(regeln), loader: "json"}));
  }}],
});
const spiel = { exports: {} };
new Function("module", "exports", "require", bundle.outputFiles[0].text)(spiel, spiel.exports, createRequire(import.meta.url));
const { Sim, kampfwerte, NULL_XP } = spiel.exports;
const sim = Object.create(Sim.prototype);
sim.ev = [];
const held = { id: 1, held: true, kw: kampfwerte(NULL_XP, {waffe: "ritterschwert"}, 0) };
const gegner = { id: 2, typ: "rotmantel", boss: {phase: 1} };
// Das Ziel ist bereits besiegt. Damit endet jeder Aufruf unmittelbar nach dem Hieb.
for (const wer of [held, gegner, held, gegner]) sim.ausloesen(wer, {tot: true});
assert.deepEqual(sim.ev.map(e => [e.a, e.id, e.b]), [
  ["hieb", 1, "hieb1h"], ["hieb", 2, "wut"], ["hieb", 1, "stich"], ["hieb", 2, "zorn"],
]);
