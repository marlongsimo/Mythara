// Kleine Datenprobe im Speicher. Keine Änderung der Spieldateien oder des gespeicherten Spielstands.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const beispiel = {
  lager: [{id:"probe_wolf", art:"heidewolf", region:"nordwald", x:6334.5, y:6392.5, wandern:0}],
  ziele: [{id:"probe_reise", name:"Probe", region:"weidenhain", x:6450.5, y:6680.5,
    quest:"die_gesperrte_strasse", sperre:"Schließe die gesperrte Straße ab."}],
  interaktionen: [{quest:"osthof_der_stille_rain", objekt:"zaun1", region:"osthof", x:6550.5, y:6430.5, tatText:"Zaun ansehen"}]
};
async function lade(paket) {
  const bundle = await build({stdin:{contents:`
    export * from "./karten";
    export * from "./quests";
    export * from "./wegstein";
    export * from "./splitternetz";
    export * from "./welt_zusatz";
  `,resolveDir:fileURLToPath(new URL("../shared/",import.meta.url))},
  plugins:[{name:"weltprobe",setup(b) {
    b.onLoad({filter:/welt_zusatz\.json$/}, () => ({contents:JSON.stringify(paket),loader:"json"}));
  }}], bundle:true, platform:"node", format:"cjs", write:false});
  const m = {exports:{}};
  new Function("module","exports","require",bundle.outputFiles[0].text)(m,m.exports,createRequire(import.meta.url));
  return m.exports;
}
const basis = await lade({lager:[],ziele:[],interaktionen:[]});
const w = await lade(beispiel);
const lager = w.KARTEN.welt.lager;
assert.deepEqual(lager.slice(0,-1),basis.KARTEN.welt.lager);
const l = lager.at(-1);
assert.deepEqual([l.art,l.x*2+w.WELT_X0,l.y*2+w.WELT_Y0,l.wandern],["heidewolf",6334.5,6392.5,0]);
assert.ok(lager.slice(0,-1).every(a=>a.gruppe !== l.gruppe));
const z = w.wegZiel("probe_reise"), s = w.splitterstein("probe_reise");
assert.equal(w.wegzielFrei(() => "",z),false);
assert.equal(w.wegzielFrei(() => "fertig",z),true);
assert.equal(s.quest.id,z.quest);
assert.equal(w.steinFrei(s,()=>false,()=>true,()=>true),false);
assert.equal(w.steinFrei(s,()=>true,()=>false,()=>false),true);
const o = w.questDef("osthof_der_stille_rain").objekte.find(o=>o.id==="zaun1");
assert.deepEqual([o.x,o.y,o.tatText],[6550.5,6430.5,"Zaun ansehen"]);
function falsch(fn) {
  const p = structuredClone(beispiel);
  fn(p);
  assert.throws(()=>w.weltZusatz(p),/welt_zusatz/);
}
falsch(p=>p.ziele[0].quest="fehlt");
falsch(p=>p.lager[0].x=0);
falsch(p=>p.lager[0].wandern=-1);
falsch(p=>p.ziele.push(p.ziele[0]));
falsch(p=>p.interaktionen[0].script="nicht erlaubt");
assert.throws(()=>w.weitereLager([],{},0,0),/Gegner unbekannt/);
assert.throws(()=>w.weitereZiele([z]),/Ziel belegt/);
assert.throws(()=>w.interaktionenSetzen([]),/Questobjekt unbekannt/);
console.log("Weltzusatz: Spawn, beide Reisesysteme, Questobjekt und ungültige Daten geprüft.");
