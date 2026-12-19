// Kein Schreiben ins Repository. Die Testquest wird wie ein zusätzlicher JSON-Eintrag eingelesen.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const modul = { exports: {} };
const bundle = buildSync({ stdin: {
  contents: 'export { zusatzQuests } from "./quest_ablauf"; export { QUEST_A1 } from "./quest_a1"; export { QUESTS } from "./quests"; export * as QB from "./questbau";',
  resolveDir: fileURLToPath(new URL("../shared/", import.meta.url))
}, platform: "node", format: "cjs", bundle: true, write: false });
new Function("module", "exports", "require", bundle.outputFiles[0].text)(modul, modul.exports, createRequire(import.meta.url));
const { zusatzQuests, QUEST_A1, QUESTS, QB } = modul.exports;
const register = name => JSON.parse(readFileSync(new URL("../shared/quest_" + name + ".json", import.meta.url), "utf8"));
const ids = Object.keys(register("ablaeufe"));
assert.deepEqual(ids.sort(), [...Object.keys(register("inhalte")), ...Object.keys(register("waldland"))].sort());
assert.deepEqual(Object.keys(register("stand")).sort(), [...ids, ...register("zusatz").map(q => q.id)].sort());
const neu = JSON.parse(JSON.stringify(QUEST_A1));
neu.id = "probe_datenquest";
neu.titel = "Die Prüfung";
const layout = { [neu.id]: neu.schritte.map(s => s.id + (s.anzahl ? ":" + s.anzahl : "")) };
const lade = q => zusatzQuests([], [q], layout)[0];
assert.deepEqual(zusatzQuests(QUESTS, []), []);
assert.deepEqual(lade(neu), neu);
assert.ok(QUESTS.includes(QUEST_A1));
const start = neu.dialoge[neu.geber].optionen.flatMap(o => o.folge).find(x => x.f.start).f;
assert.equal(QB.lage(neu, QB.nachFolge(neu, "", start)).phase, "laeuft");
assert.equal(QB.gueltig(neu, "fertig"), "fertig");
function ungueltig(aendern, muster) {
  const q = structuredClone(neu);
  aendern(q);
  assert.throws(() => lade(q), muster);
}
ungueltig(q => q.schritte.reverse(), /Spielstand/);
ungueltig(q => q.schritte[0].anzahl++, /Spielstand/);
ungueltig(q => q.schritte[0].nach = [q.schritte[0].id], /Zyklus/);
ungueltig(q => q.schritte[0].ereignis.art = "unbekannt", /Format/);
ungueltig(q => q.dialoge[q.geber].optionen[0].folge[0].f.script = "unbekannt", /Format/);
ungueltig(q => q.dialoge[q.geber].reden[0].antworten.push("unbekannt"), /Antwort/);
ungueltig(q => q.dialoge[q.geber].reden[0].wenn = {offen:["unbekannt"]}, /Bedingung/);
ungueltig(q => q.id = QUEST_A1.id, /reservierte/);
ungueltig(q => q.belohnung.splitter = -1, /Menge/);
assert.throws(() => zusatzQuests(QUESTS, [neu], layout), /Figur doppelt/);
console.log("JSON-Quest, Start, Spielstandschutz, Bedingungen, Dialoge und Aktionen geprüft.");
