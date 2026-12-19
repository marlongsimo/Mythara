import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ordner = mkdtempSync(join(tmpdir(),"riftmere-inhalte-"));
const skript = fileURLToPath(new URL("../werkzeug/inhalte_pruefen.mjs", import.meta.url));
const p = k => "realtime/shared/" + k + ".json";
const lesen = k => readFileSync(new URL("../../"+p(k),import.meta.url),"utf8");
const ausgang = lesen("gegenstaende_neu");
function pruefen(daten, fehler) {
  const datei = join(ordner,"entwurf.json");
  writeFileSync(datei,JSON.stringify(daten));
  const lauf = spawnSync(process.execPath,[skript,datei],{cwd:ordner,encoding:"utf8",timeout:30000});
  assert.equal(lauf.status,fehler ? 1 : 0,lauf.stdout+lauf.stderr);
  const antwort = JSON.parse(lauf.stdout);
  assert.equal(antwort.ok,!fehler);
  if (fehler) assert.match(antwort.fehler,fehler);
}
try {
  const clip = {modus:"folge",clips:["stich"]};
  const entwurf = {
    [p("gegenstaende_neu")]: { pruefklinge:{archetyp:"klinge",name:"Prüfklinge",text:"Nur im Entwurf"} },
    [p("gegenstaende_angebote")]: {waffen:[{g:"pruefklinge",preis:250}]},
    [p("angriffsclips")]: {waffen:{pruefklinge:clip},gegner:{},bossphasen:{}},
  };
  pruefen(entwurf);
  assert.equal(lesen("gegenstaende_neu"),ausgang);
  pruefen({[p("gegenstaende_angebote")]:entwurf[p("gegenstaende_angebote")]},/handelbare Ware/);
  pruefen({[p("angriffsclips")]:entwurf[p("angriffsclips")]},/unbekannte Waffe/);
  pruefen({[p("welt_zusatz")]:{lager:[],ziele:[],interaktionen:[{}]}},/welt_zusatz/);
  pruefen({[p("kampfbalance")]:{}},/kampfbalance/);
  pruefen({"realtime/server/spielschalter.beispiel.json":{aufgaben:[{}]}},/Zeitaufgabe/);
  const buch = JSON.parse(lesen("quest_inhalte"));
  Object.values(buch)[0].buch.belohnung = {gegenstaende:[{g:"fehlender_gegenstand"}]};
  pruefen({[p("quest_inhalte")]:buch},/fehlender_gegenstand/);
  pruefen({[p("quest_stand")]:{}},/Schrittfolge/);
  pruefen({"realtime/shared/../shared/gegenstaende_neu.json":{}},/Nicht unterstützte Tabelle/);
  console.log("Entwürfe mit gemeinsamen Referenzen, ungültigen Tabellen und Pfaden geprüft.");
} finally { rmSync(ordner,{recursive:true,force:true}); }
