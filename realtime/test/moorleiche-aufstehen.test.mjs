// Aus realtime/: node test/moorleiche-aufstehen.test.mjs
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const { outputFiles } = await build({
  stdin: { contents: 'export { MoorleichenBlick } from "../server/src/moorleiche"; export { deltaVon, zdPacken } from "../shared/zdelta";',
    resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm",
});
const { MoorleichenBlick, deltaVon, zdPacken } = await import("data:text/javascript;base64," +
  Buffer.from(outputFiles[0].contents).toString("base64"));
const w = (id, art = "moorleiche", tot = 0, held = 0) => [id, held, art, 1, 2, 3, 0, 22, 22, 0, tot, 0, 0];
const original = { a: "heil", id: 8, n: 1 };
const held = w(99, "held", 0, 1);
for (const art of ["moorleiche", "wiedergaenger"]) {
  const sicht = Object.freeze({ ich: {id: 99}, w: [held, w(1, art), w(2, "wolf"), w(3, art, 1), w(4, art, 0, 1)], ev: Object.freeze([original]), g: [] });
  const leer = { ich: {id: 99}, w: [], ev: [] };
  const impuls = { a: "flackern", id: 1, fx: "aufstehen", b: "Rise", t: 2.67 };
  const anna = new MoorleichenBlick(), ben = new MoorleichenBlick();
  assert.equal(anna.ausgabe(sicht, 0), sicht);
  assert.equal(anna.ausgabe(sicht, 499), sicht);
  assert.equal(ben.ausgabe(sicht, 499), sicht);
  const aus = anna.ausgabe(sicht, 500);
  assert.deepEqual(aus.ev, [original, impuls]);
  assert.deepEqual(sicht.ev, [original]);
  assert.equal(aus.w, sicht.w);
  assert.deepEqual(zdPacken(deltaVon(aus, null).d, new Map()).e.at(-1), impuls);
  assert.equal(anna.ausgabe(sicht, 1000), sicht);
  assert.deepEqual(ben.ausgabe(sicht, 1000).ev, [original, impuls]);
  const fern = {...sicht, w: [held, w(5, art)]};
  fern.w[1][4] += 15;
  ben.ausgabe(fern, 1000);
  assert.equal(ben.ausgabe(fern, 2000), fern);
  const erhebt = {...sicht, ev:[{a:"aufstehen",id:1,x:2,y:3}]};
  assert.deepEqual(anna.ausgabe(erhebt, 1400).ev, [...erhebt.ev, impuls]);
  anna.ausgabe(leer, 1500);
  anna.schritt([{ a: "aufstehen", id: 1, x: 2, y: 3 }]);
  assert.equal(anna.ausgabe(sicht, 2000), sicht);
  assert.equal(anna.ausgabe(sicht, 2500), sicht);
  anna.schritt([{ a: "tot", id: 1 }]);
  assert.equal(anna.ausgabe(sicht, 3000), sicht);
  anna.ausgabe(leer, 3200);
  assert.equal(anna.ausgabe(sicht, 4000), sicht);
  assert.deepEqual(anna.ausgabe(sicht, 4500).ev, [original, impuls]);
  assert.equal(ben.ausgabe(sicht, 4500), sicht);
}
const beide = { ich: {id: 99}, w: [held, w(1), w(2, "wiedergaenger")], ev: [] };
const blick = new MoorleichenBlick();
blick.ausgabe(beide, 0);
assert.deepEqual(blick.ausgabe(beide, 500).ev.map(e => e.id), [1, 2]);
blick.schritt([{ a: "tot", id: 2 }]);
blick.ausgabe(beide, 1000);
assert.deepEqual(blick.ausgabe(beide, 1500).ev.map(e => e.id), [2]);
console.log("Moorleiche und Wiedergänger: Rise je Spawn, Wiederbelebung und Empfänger geprüft, auch als Delta.");

for (const [art, namen] of Object.entries({
  federmutter: ["wechsel_stab", "wechsel_bogen", "wechsel_speer"],
  turmmeister: ["schutzmagie", "schutzfernkampf", "schutznahkampf"],
  wolf: [undefined, undefined, undefined],
})) {
  const blick = new MoorleichenBlick();
  for (const [nr, fx] of namen.entries()) {
    const wechsel = Object.freeze({a:"stil", id:42, nr, text:"Test"});
    const sicht = {ich:{id:99}, w:[held,w(42,art)], ev:[wechsel]};
    const aus = blick.ausgabe(sicht, 1000);
    assert.deepEqual(aus.ev, [fx ? {...wechsel,fx} : wechsel]);
    assert.equal(sicht.ev[0].fx, undefined);
  }
}
