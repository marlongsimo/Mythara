import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const { outputFiles } = await build({
  stdin: { contents: 'export { MoorleichenBlick } from "../server/src/moorleiche"; export { deltaVon, zdPacken, DeltaLeser } from "../shared/zdelta";',
    resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm",
});
const { MoorleichenBlick, deltaVon, zdPacken, DeltaLeser } = await import("data:text/javascript;base64," +
  Buffer.from(outputFiles[0].contents).toString("base64"));
const blick = new MoorleichenBlick(), alt = new MoorleichenBlick();
const zeile = (id, typ) => Object.freeze([id,0,typ,0,1,1,0,100,100,0,0,0,0]);
const w = [zeile(7,"federmutter"),zeile(8,"turmmeister"),zeile(9,"ente")];
const hieb = {a:"hieb",id:9,ziel:42};
const ev = [{a:"stil",id:7,nr:1},hieb,...["neu_wurfbrocken","wurfstein_einschlag","glutkugel_einschlag","aufstehen","neu_anderer_effekt"].map(fx=>({a:"flackern",id:42,fx,t:1}))];
const z = {tick:1,ich:{id:42},w,g:[],ev};
const sim = {nach:id=>id===7 ? {stil:1,boss:{phase:2}} : {}};
const neu = blick.ausgabe(z,1,sim,true);
const vorher = alt.ausgabe(z,1,sim);
assert.equal(neu.w[0][2],"federmutter");
assert.equal(vorher.w[0][2],"federmutter_bogen");
assert.equal(vorher.w[2][2],neu.w[2][2]);
assert.equal(neu.w[2][2],"geroellspucker");
assert.equal(vorher.formen,undefined);
assert.equal(vorher.ev.length,7);
assert.equal(vorher.ev[1].ziel,undefined);
assert.deepEqual(neu.ev,[{...ev[0],fx:"wechsel_bogen"},hieb,ev[5],ev[6]]);
assert.deepEqual(neu.formen,{7:{stil:1,phase:2},8:{stil:0,phase:0}});
assert.equal(z.ev[1].ziel,42);
const reset = blick.ausgabe({...z,ev:[],tick:2},2,{nach:()=>({})},true);
assert.deepEqual(reset.formen[7],{stil:0,phase:0});
const weg = blick.ausgabe({...z,ev:[],tick:3,w:[]},3,sim,true);
assert.deepEqual(weg.formen,{});
for (const packen of [false,true]) {
  const leser = new DeltaLeser(), ty = new Map();
  let stand = null;
  for (const bild of [neu,neu,reset,weg]) {
    const r = deltaVon(bild,stand);
    stand = r.stand;
    const gelesen = leser.lesen(packen ? zdPacken(r.d,ty) : r.d);
    assert.deepEqual(gelesen.formen,bild.formen);
    assert.deepEqual(gelesen.ev,bild.ev);
  }
}
console.log("Bild 2: Admin-Formen, Einschläge, Ziele, Rücksetzung und beide Deltas geprüft.");
