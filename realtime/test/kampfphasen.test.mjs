/* Nach node build.mjs aus realtime/. Die Spielwerte der Auslieferung bleiben unverändert. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";
import { Sim, MONSTER, HELDEN, K, SPEZIAL, setzeKarte } from "./sim.gebaut.mjs";

// Varianten vor dem Einsatz mit denselben Regeln wie beim Serverstart prüfen.
function laden(name) {
  const json = name.endsWith(".json");
  const quelle = readFileSync(new URL("../shared/" + name + (json ? "" : ".ts"), import.meta.url), "utf8");
  if (json) return JSON.parse(quelle);
  const modul = {};
  const { code } = transformSync(quelle, { loader: "ts", format: "cjs" });
  new Function("module", "require", code)(modul, laden);
  return modul.exports;
}
const { gegnerKiAnwenden } = laden("gegnerki");
const { pruefeSpezialangriffe } = laden("spezial");
const { pruefeFaehigkeiten } = laden("faehigkeiten");
const folge = [{ clip: "a" }, { clip: "b", schadenMal: 2, effekte: { langsam: { anteil: 0.3, dauer: 2 }, gift: { jeSek: 1, dauer: 4 } } }];
const phasen = [{ ab: 1, folge }, { ab: 0.5, folge: [{ clip: "c", art: "magie", hiebe: 2, ticks: 4 }, {}] }];
for (const falsch of [[], [{ ab: 0.9, folge }], [...phasen, { ab: 0.5, folge }], ...[
  { hiebe: 6 }, { art: "heil" }, { clip: "../pfad" }, { ticks: 0 }, { effekte: { stoss: -1 } },
  { effekte: { langsam: { anteil: 2, dauer: 1 } } }, { effekte: { unbekannt: true } },
].map(s => [{ ab: 1, folge: [s] }])]) {
  assert.throws(() => gegnerKiAnwenden(MONSTER, { heidewolf: { phasen: falsch } }), /heidewolf.phasen/);
}
gegnerKiAnwenden(MONSTER, { heidewolf: { phasen } });
setzeKarte({ zeilen: Array.from({ length: 30 }, () => ".".repeat(40)), start: [[1, 1]], lager: [] }, 1);
const sim = new Sim("schildwaechter", 7);
const held = sim.neu(true, "schildwaechter", 0, { x: 10, y: 10 }, false);
const wolf = () => sim.neu(false, "heidewolf", 1, { x: 11, y: 10 }, true);
const w = wolf(), anderer = wolf();
held.lp = held.max = 10000;
sim.aufTick = true;
K.TREFFERWURF = false;
sim.zf = () => 0;
function angriff(g) {
  const davor = sim.ev.length;
  sim.angriff(g, held);
  return sim.ev.slice(davor).filter(e => e.a === "hieb").map(e => e.b);
}
assert.deepEqual(angriff(w), ["a"]);
assert.deepEqual(angriff(anderer), ["a"]);
const vor = held.lp;
assert.deepEqual(angriff(w), ["b"]);
assert.equal(vor - held.lp, 2);
assert.equal(held.langsamF, 0.3);
assert.equal(held.dauer[0].art, "gift");
assert.deepEqual(angriff(w), ["a"]);
w.lp = w.max / 2;
assert.deepEqual(angriff(w), ["c", "c"]);
assert.equal(w.cdA, 2 - sim.dt / 2);
assert.equal(angriff(w).length, 1);
w.lp = w.max;
assert.deepEqual(angriff(w), ["a"]);

// Wirkungen erst bei gültigem Einsatz bzw. einem tatsächlichen Treffer.
const f = laden("faehigkeiten.json");
f.helden.schildwaechter.e.beiEinsatz = { schutz: { punkte: 12, dauer: 3 } };
Object.assign(HELDEN.schildwaechter.e, pruefeFaehigkeiten(f).helden.schildwaechter.e);
assert.equal(sim.faehigkeit(held, "e", held), true);
assert.equal(held.schutz, 12);
held.schutz = 0;
assert.equal(sim.faehigkeit(held, "e", held), false);
assert.equal(held.schutz, 0);
const s = laden("spezialangriffe.json");
s.rezepte.probe = { name: "Probe", anim: "stich", effekte: { heilung: 4, brand: { jeSek: 2, dauer: 3 } } };
SPEZIAL.probe = pruefeSpezialangriffe(s).rezepte.probe;
held.lp = 5000;
sim.treffen(held, w, { grund: 2, min: 2, art: "nah", spezial: "probe" });
assert.equal(held.lp, 5004);
assert.equal(w.dauer[0].art, "brand");
console.log("Kampfphasen, Angriffsfolgen und kombinierte Effekte geprüft");
