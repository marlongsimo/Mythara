import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const { outputFiles } = await build({
  stdin: { contents: 'export { MoorleichenBlick } from "../server/src/moorleiche"; export { deltaVon, zdPacken, zdEntpacken } from "../shared/zdelta";',
    resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm",
});
const { MoorleichenBlick, deltaVon, zdPacken, zdEntpacken } = await import("data:text/javascript;base64," +
  Buffer.from(outputFiles[0].contents).toString("base64"));
const blick = new MoorleichenBlick(), ty = new Map(), namen = [];
const zeile = Object.freeze([7,0,"federmutter",0,1,1,0,100,100,0,0,0,0]);
let stand = null;
function bild(t, stil, wechsel = false, tot = false) {
  const w = [...zeile]; w[10] = Number(tot);
  const ev = wechsel ? [Object.freeze({a:"stil",id:7,nr:stil})] : [];
  const z = blick.ausgabe({tick:t, ich:{id:42}, w:[Object.freeze(w)], ev, g:[]}, t,
    {nach:id => {assert.equal(id,7); return {stil};}});
  const r = deltaVon(z,stand);
  stand = r.stand;
  return zdEntpacken(zdPacken(r.d,ty),namen);
}
assert.equal(bild(0,0).w[0][2],"federmutter");
for (const [t,nr,typ,fx] of [[100,1,"federmutter_bogen","wechsel_bogen"],[2000,2,"federmutter_speer","wechsel_speer"],[4000,0,"federmutter","wechsel_stab"]]) {
  const d = bild(t,nr,true);
  assert.deepEqual(d.w,[]);
  assert.equal(d.ev[0].fx,fx);
  assert.deepEqual(bild(t+1166,nr).w,[]);
  const voll = bild(t+1167,nr).w[0];
  assert.equal(voll[2],typ+"_wechsel");
  assert.equal(voll[6],6.28);
  assert.equal(bild(t+1200,nr).w[0][3],0);
  assert.equal(bild(t+1347,nr).w[0][2],typ);
  assert.equal(bild(t+1400,nr).w[0][3],0);
}
bild(6000,1,true);
assert.equal(bild(6010,1,false,true).w[0][2],"federmutter_bogen");
assert.equal(bild(6020,2).w[0][2],"federmutter_speer");
blick.ausgabe({ich:{id:42},w:[],ev:[]},6030,{});
assert.equal(bild(6040,1,true).w[0][2],"federmutter_bogen");
console.log("Ravena: Wechsel, Delta, Tod und erneuter Sichtkontakt geprüft.");
for (const [von,stil,clip,spezial] of [[0,1,"bogen","zauber_bogen"],[1,2,"stich2h","zauber_speer"],[2,0,"zauber_stab","zauber_stab"]]) {
  const verbindung = new MoorleichenBlick();
  const basis = {ich:{id:42},w:[zeile],ev:[]};
  const sim = {nach:()=>({stil})};
  verbindung.ausgabe(basis,0,{nach:()=>({stil:von})});
  verbindung.ausgabe({...basis,ev:[{a:"stil",id:7,nr:stil}]},100,sim);
  const ev = [{a:"hieb",id:7},{a:"hieb",id:8},{a:"ansage",id:7,b:"zauber"}];
  const aktuell = verbindung.ausgabe({...basis,ev},600,sim);
  assert.deepEqual(aktuell.ev.map(e=>e.b),[clip,undefined,spezial]);
  assert.equal(ev[0].b,undefined);
}
