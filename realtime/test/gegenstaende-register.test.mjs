// Aus realtime/: node test/gegenstaende-register.test.mjs
// Testdaten nur im Speicher in das echte Register einsetzen, ohne neue Beute freizuschalten.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const klinge = {
  vorlage: "ritterschwert", name: "Testklinge", text: "Nur im Test", seltenheit: "mythisch",
  waffe: { ticks: 4, reich: 2, geschick: 34, staerke: 50, gegen: { wald: 0.15 } },
  anforderung: { skill: "geschick", level: 50 }, bewegung: "stich", passiv: { id: "nachhall", chance: 0.24 }, spezial: "wirbelwind",
};
const testdaten = {
  testklinge: klinge,
  testmaterial: { vorlage: "garn", name: "Testgarn", text: "Für Tests", stapel: 30, wert: 8 },
  leereklinge: { vorlage: "echoschneide", name: "Leere Klinge", text: "Ohne Passive", passiv: null },
};
const { outputFiles } = await build({
  stdin: { contents: 'export * from "./gegenstaende"; export * from "./gegenstaende_register"; export * from "./kampfwerte";',
    resolveDir: fileURLToPath(new URL("../shared/", import.meta.url)), loader: "ts" },
  plugins: [{ name: "testdaten", setup(b) {
    b.onLoad({ filter: /gegenstaende_neu\.json$/ }, () => ({ contents: JSON.stringify(testdaten), loader: "json" }));
  } }],
  bundle: true, write: false, platform: "node", format: "cjs",
});
const m = { exports: {} };
new Function("module", "exports", "require", outputFiles[0].text)(m, m.exports, createRequire(import.meta.url));
const { GEGENSTAENDE: G, neueGegenstaende, PASSIVE, SELTENHEITEN, kampfwerte, NULL_XP } = m.exports;
assert.equal(G.testmaterial.stapel, 30);
assert.equal(G.testmaterial.wert, 8);
assert.equal(G.leereklinge.passiv, undefined);
assert.equal(G.echoschneide.passiv.id, "nachhall");
assert.deepEqual(G.testklinge.ebenen, G.ritterschwert.ebenen);
assert.equal(G.testklinge.bild, G.ritterschwert.bild);
assert.notEqual(G.testklinge.waffe, G.ritterschwert.waffe);
assert.equal(G.ritterschwert.passiv, undefined);
const werte = geladen => kampfwerte(NULL_XP, { waffe: "testklinge" }, 1, {}, { geladen });
assert.equal(werte(false).passiv, undefined);
const voll = werte(true);
assert.deepEqual(voll.passiv, klinge.passiv);
assert.equal(voll.waffe.spezial, klinge.spezial);
assert.equal(voll.waffe.bewegung, klinge.bewegung);
assert.deepEqual(voll.waffe.gegen, klinge.waffe.gegen);

const pruefen = d => neueGegenstaende(d, G, PASSIVE, SELTENHEITEN);
for (const falsch of [
  { vorlage: "unbekannt" }, { vorlage: "garn" }, { vorlage: "constructor" }, { wert: -1 }, { stapel: 3 },
  { waffe: { ticks: 0 } }, { waffe: { genau: 3 } }, { waffe: { gegen: { wald: -1 } } }, { passiv: { id: "falsch" } },
  { passiv: { id: "seelenbrand", chance: 2 } }, { spezial: "falsch" }, { bewegung: "../foo" }, { unbekannt: true },
]) assert.throws(() => pruefen({ fehler: { ...klinge, ...falsch } }), /gegenstaende_neu.json: fehler/);
assert.throws(() => pruefen({ ritterschwert: klinge }), /belegte ID/);
assert.throws(() => pruefen({ prototyp: klinge, zweites: { ...klinge, vorlage: "prototyp" } }), /unbekannte Vorlage/);
console.log("Gegenstandsregister, Vorlagen, Kampfwerte und Fehlerfälle geprüft.");
