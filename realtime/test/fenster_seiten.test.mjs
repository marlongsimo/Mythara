import { build } from "esbuild";
import assert from "node:assert/strict";
const { outputFiles } = await build({ entryPoints: [new URL("../server/src/fenster.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", write: false });
const { fensterEinrichten, fensterPruefen } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
const nachrichten = [], wahlen = [], s = {};
const h = fensterEinrichten({ senden: (_, m) => nachrichten.push(m) });
const f = { id: "reise", titel: "Reise", teile: [{art:"eingabe", id:"menge", zahl:true, min:1, max:5}],
  seiten: [[{art:"knopf", id:"buchen", text:"Buchen", zu:true}]] };
assert.equal(h.zeigen(s, f, {beiWahl: w => wahlen.push(w)}), null);
assert.equal(nachrichten[0].seiten, undefined);
assert.equal(nachrichten[0].teile[0].fortschritt, 0.5);
const klick = (knopf, werte) => h.antwort(s, {id:f.id, knopf, werte});
klick("buchen", {});
klick("seite:0:weiter", {menge:100});
klick("seite:0:weiter", {menge:2});
assert.equal(nachrichten.length, 2);
assert.equal(wahlen.length, 0);
klick("seite:1:zurueck", {});
assert.equal(nachrichten.at(-1).teile[1].wert, 5);
klick("seite:0:weiter", {menge:3});
klick("buchen", {menge:4, fremd:1});
assert.deepEqual(wahlen, [{knopf:"buchen", werte:{menge:3}}]);
assert.equal(h.offen(s, f.id), false);
for (const seiten of [[f.teile], Array(12).fill(f.teile), [[{art:"knopf",id:"seite:0:weiter"}]], [[]]]) {
  assert.equal(typeof fensterPruefen({...f, seiten}), "string");
}
console.log("FENSTER_SEITEN: ok");
