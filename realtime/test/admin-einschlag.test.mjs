import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const { outputFiles } = await build({
  stdin: { contents: `
    export { MoorleichenBlick, einschlaegeEinrichten } from "../server/src/moorleiche";
    export { Sim } from "../shared/sim";
    export { deltaVon, zdPacken } from "../shared/zdelta";
  `, resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm",
});
const { MoorleichenBlick, einschlaegeEinrichten, Sim, deltaVon, zdPacken } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

const feuer = "glutkugel_einschlag", stein = "wurfstein_einschlag";
function probe(admin, welt) {
  const sim = new Sim();
  einschlaegeEinrichten(sim, admin, welt);
  sim.ev = [];
  const ziel = sim.ich;
  ziel.lp = ziel.max = 1000;
  // Nur die Würfel festlegen. Reichweite, Schaden und Zielprüfung rechnet die Simulation.
  let wurf = [0.99, 0, 0.5];
  const angriff = (id, typ) => {
    const gegner = sim.neu(false, typ, 1, {x: ziel.x, y: ziel.y}, true);
    gegner.id = id;
    let i = 0;
    sim.zf = () => wurf[i++] ?? 0.5;
    sim.ausloesen(gegner, ziel);
  };
  ziel.id = 700;
  angriff(21, "glutgeist");
  ziel.id = 701;
  angriff(27, "felsbrocken_waechter");
  angriff(22, "wegelagerer_schleuder");
  angriff(23, "bandit_dolch");
  const lp = ziel.lp;
  assert.ok(lp < 1000);
  wurf = [0, 0.99];
  angriff(24, "glutgeist");
  ziel.tot = true;
  angriff(25, "felsbrocken_waechter");
  assert.equal(ziel.lp, lp);
  assert.equal(sim.geschosse.length, 0);
  return sim.ev;
}
const aktiv = probe(true, "admin");
// Vergleich der tatsächlich versendeten Ereignisse. Nur Bild 2 erhält die Ziel-ID.
const blick = new MoorleichenBlick();
const sicht = {ev: aktiv, w: [], g: []};
const alt = blick.ausgabe(sicht, 1).ev;
const neu = blick.ausgabe(sicht, 1, undefined, true).ev;
assert.deepEqual(neu, aktiv.filter(e => e.a !== "flackern"));
assert.deepEqual(neu.filter(e => e.a === "hieb").map(e => e.ziel), [700, 701, 701, undefined, 701, 701]);
assert.ok(alt.every(e => !("ziel" in e)));
const ohne = alt.filter(e => e.a !== "flackern");
for (const [prozess, welt] of [[false, ""], [true, ""], [false, "admin"], [false, "riftmere1"]])
  assert.deepEqual(probe(prozess, welt), ohne);
const bilder = alt.filter(e => e.a === "flackern");
assert.deepEqual(bilder.map(({ id, fx }) => [id, fx]), [[700, feuer], [701, stein], [701, stein]]);
const gepackt = zdPacken(deltaVon({ ev: bilder, w: [], g: [] }, null).d, new Map());
assert.deepEqual(gepackt.e, bilder);
console.log("Admin-Einschläge: drei Gegnertypen, Zielzuordnung, Fehlschläge, Weltgrenze und Deltas geprüft.");
