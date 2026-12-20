import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const { outputFiles } = await build({
  stdin: { contents: 'export { einschlaegeEinrichten, MoorleichenBlick } from "../server/src/moorleiche"; export { deltaVon, zdPacken, zdEntpacken } from "../shared/zdelta";',
    resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm",
});
const { einschlaegeEinrichten, MoorleichenBlick, deltaVon, zdPacken, zdEntpacken } = await import("data:text/javascript;base64," +
  Buffer.from(outputFiles[0].contents).toString("base64"));
import { readFileSync } from "node:fs";
const daten = JSON.parse(readFileSync(new URL("../shared/wechselgegner.json", import.meta.url)));
const sim = { ev: [] };
einschlaegeEinrichten(sim, false, "admin");
einschlaegeEinrichten(sim, true, "riftmere1");
assert.equal(sim.gegnerTrefferBild, undefined);
assert.equal(sim.wechselgegnerAn, undefined);
einschlaegeEinrichten(sim, true, "admin");
assert.equal(sim.wechselgegnerAn, true);
const blick = new MoorleichenBlick(), ty = new Map(), namen = [];
let stand = null, tick = 0;
for (const [alt, neu] of Object.entries(daten)) {
  sim.ev = [];
  sim.gegnerTrefferBild(alt, "nah", 7);
  assert.deepEqual(sim.ev, []);
  sim.gegnerTrefferBild(alt, neu.art, 42);
  const ziel = neu.geschoss ? [{a:"flackern", id:42, fx:"neu_"+neu.geschoss, t:0.35}] : [];
  assert.deepEqual(sim.ev, ziel);
  const gegner = Object.freeze([7,0,alt,1,1,2,0,80,100,0,0,0,0]);
  const held = Object.freeze([42,1,alt,0,2,2,0,80,100,0,0,0,0]);
  const z = {tick:++tick, w:Object.freeze([gegner,held]), ich:{id:42}, ev:sim.ev, g:[]};
  const sicht = blick.ausgabe(z, tick, sim);
  assert.equal(z.w[0][2], alt);
  assert.equal(sicht.w[0][2], neu.id);
  assert.equal(sicht.w[1], held);
  const r = deltaVon(sicht,stand);
  stand = r.stand;
  const paket = zdPacken(r.d,ty);
  assert.equal(paket.p,1);
  const d = zdEntpacken(paket,namen);
  assert.deepEqual(d.ev,ziel);
  assert.equal(d.w[0][2],neu.id);
  assert.deepEqual(deltaVon(sicht,stand).d.w,[]);
}
console.log("Admin-Wechselgegner geprüft:",Object.keys(daten).length);
