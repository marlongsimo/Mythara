import { build } from "esbuild";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "riftmere-aufgaben-"));
const uhr = Date.now;
try {
  const outfile = join(dir, "test.mjs");
  const von = "2030-01-01", bis = "2030-02-01";
  const tag = { id:"tag1", tat:"sammeln", titel:"Sammeln", ziel:3, splitter:10, von, bis };
  const saison = { ...tag, id:"saison2", tat:"besiegen", ziel:1, splitter:50, tage:7 };
  process.env.SPIELSCHALTER_DATEI = join(dir,"plan.json");
  writeFileSync(process.env.SPIELSCHALTER_DATEI, JSON.stringify({ aufgaben:[tag,saison] }));
  await build({ stdin: { contents: `
    export * as I from "../server/src/inventar";
    export { spielschalterPruefen } from "../server/src/spielschalter";
    export { RUCKSACK_PLAETZE } from "../shared/gegenstaende";
  `, resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader:"ts" },
  bundle:true, platform:"node", format:"esm", outfile });
  const { I, spielschalterPruefen: pruefen, RUCKSACK_PLAETZE } = await import(pathToFileURL(outfile));
  pruefen(JSON.parse(readFileSync(new URL("../server/spielschalter.beispiel.json", import.meta.url))));
  for (const bad of [[tag,tag], [{...tag,tat:"chat"}], [{...tag,splitter:501}], [{...tag,ziel:0}],
    [{...tag,bis:von}], [{...tag,bis:"2030-02-30"}], [{...saison,tage:6}], [{...tag,id:"__proto__"}],
    [{...tag,extra:true}], [{...tag,splitter:2.5}]]) assert.throws(() => pruefen({aufgaben:bad}));
  let zeit = Date.parse(von) - 1;
  Date.now = () => zeit;
  const inventare = new Map(), meldungen = [];
  I.aufgabenMeldung((u,text) => meldungen.push([u,text]));
  const db = async (pfad, init) => {
    if (init) {
      const {p_user,p_inventar} = JSON.parse(init.body);
      inventare.set(p_user,p_inventar);
      return true;
    }
    const u = /user_id=eq\.([^&]+)/.exec(pfad)[1];
    return [{waffe:"schwert",inventar:inventare.get(u) || {angelegt:{},rucksack:[],v:3}}];
  };
  const tat = (art,n=1) => I.zeitaufgaben(db,"a",art,n);
  const geld = () => I.anzahlVon("a","splitter");
  await I.inventarLaden(db,"a");
  tat("sammeln",4);
  assert.equal(geld(),0);
  zeit++;
  tat("sammeln",2);
  tat("herstellen",7);
  tat();
  assert.equal(geld(),0);
  await I.inventarFrisch(db,"a");
  await I.inventarLaden(db,"a");
  tat("sammeln"); tat("sammeln",3); tat();
  assert.equal(geld(),10);
  tat("besiegen"); tat("besiegen");
  assert.equal(geld(),60);
  await I.inventarFrisch(db,"a");
  assert.equal(inventare.get("a").zeitaufgaben.tag1[2],true);
  await I.inventarLaden(db,"a");
  tat("sammeln",3); tat("besiegen"); tat();
  assert.equal(geld(),60);
  zeit += 86400000;
  tat("sammeln",3); tat("besiegen");
  assert.equal(geld(),70);
  zeit += 6 * 86400000;
  tat("besiegen");
  assert.equal(geld(),120);
  zeit -= 86400000;
  tat("besiegen");
  assert.equal(geld(),120);
  inventare.set("b",{angelegt:{},rucksack:Array(RUCKSACK_PLAETZE).fill("erz_eisen"),v:3});
  await I.inventarLaden(db,"b");
  I.zeitaufgaben(db,"b","sammeln",3);
  assert.equal(I.anzahlVon("b","splitter"),0);
  assert.match(meldungen.at(-1)[1],/Rucksack voll/);
  I.abgeben(db,"b","erz_eisen");
  I.zeitaufgaben(db,"b"); I.zeitaufgaben(db,"b");
  assert.equal(I.anzahlVon("b","splitter"),10);
  zeit = Date.parse(bis);
  tat("sammeln",3); tat("besiegen");
  assert.equal(geld(),120);
  await I.inventareAlleSichern(db);
  console.log("Zeitaufgaben: Validierung, Wechsel, Persistenz, volle Tasche und Einmalzahlung geprüft.");
} finally {
  Date.now = uhr;
  rmSync(dir,{recursive:true,force:true});
}
