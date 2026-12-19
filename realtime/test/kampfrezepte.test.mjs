/* Nach node build.mjs aus realtime/ ausführen. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";
import { Sim, MONSTER, HELDEN, K, SPEZIAL } from "./sim.gebaut.mjs";

const lesen = name => readFileSync(new URL("../shared/" + name, import.meta.url), "utf8");
const daten = name => JSON.parse(lesen(name + ".json"));
// Prüfer isoliert laden, damit absichtlich ungültige Daten nie die laufende Simulation ersetzen.
function lade(name) {
  if (name.endsWith(".json")) return JSON.parse(lesen(name));
  const modul = {};
  const { code } = transformSync(lesen(name + ".ts"), { loader: "ts", format: "cjs" });
  new Function("module", "require", code)(modul, lade);
  return modul.exports;
}
const { pruefeFaehigkeiten } = lade("faehigkeiten");
const { pruefeSpezialangriffe } = lade("spezial");
const { gegnerKiAnwenden } = lade("gegnerki");
const f = daten("faehigkeiten");
for (const [k, werte] of Object.entries(f.werte)) assert.deepEqual(K[k], werte);
for (const [typ, tasten] of Object.entries(f.helden)) {
  for (const [taste, aktion] of Object.entries(tasten)) assert.deepEqual(HELDEN[typ][taste], aktion);
}
const falsch = structuredClone(f);
falsch.helden.elementarist.e.aktion = "UNBEKANNT";
assert.throws(() => pruefeFaehigkeiten(falsch), /elementarist.e.aktion/);
f.werte.FROST.langsam = 2;
assert.throws(() => pruefeFaehigkeiten(f), /FROST.langsam/);

const s = daten("spezialangriffe");
assert.deepEqual(SPEZIAL, s.rezepte);
s.rezepte.probe = { name: "Probe", anim: "stich", magieSenkung: 0.3, magieDauer: 4, senkung: 0.1, dauer: 2, abwehrDauer: 6 };
SPEZIAL.probe = pruefeSpezialangriffe(s).rezepte.probe;
const von = {}, ziel = {};
Sim.prototype.spezialWirkung.call({ ev: [] }, von, ziel, "probe", 12, 12);
assert.equal(ziel.senkung, 0.1);
assert.equal(ziel.magieSenkung, 0.3);
assert.equal(ziel.mrSenkT, 4);
assert.equal(von.abwehrPlus, 12);
delete SPEZIAL.probe;
delete s.rezepte.probe.dauer;
assert.throws(() => pruefeSpezialangriffe(s), /probe.dauer/);

const ki = daten("gegnerki");
for (const [typ, verhalten] of Object.entries(ki)) {
  for (const [k, wert] of Object.entries(verhalten)) assert.deepEqual(MONSTER[typ][k], wert, typ + "." + k);
}
const monster = { wolf: {}, rabe: {} };
const profil = { wolf: { fliehen: 0.4 }, rabe: { heiler: { alle: 2, anteil: 0.1, radius: 5, nur: "wolf", unter: 0.6 } } };
for (const fehler of [{ fliehen: -1 }, { flackern: { alle: 1, dauer: 2 } }, { stile: [] }, { heiler: { ...profil.rabe.heiler, nur: "fehlt" } }]) {
  assert.throws(() => gegnerKiAnwenden(monster, { ...profil, rabe: fehler }), /gegnerki.json.rabe/);
  assert.deepEqual(monster.wolf, {});
}
gegnerKiAnwenden(monster, profil);
assert.deepEqual(monster, profil);
console.log("Kampfrezepte geprüft: Fähigkeiten, kombinierte Spezialeffekte, KI und Fehlerfälle");
