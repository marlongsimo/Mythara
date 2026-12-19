// Alle Direktexporte prüfen, auch Entwürfe und je nach Etappe abgeschaltete Quests.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { buildSync } from "esbuild";

const dir = fileURLToPath(new URL("../shared/", import.meta.url));
const lesen = f => readFileSync(dir + f, "utf8");
const daten = { ...JSON.parse(lesen("quest_inhalte.json")), ...JSON.parse(lesen("quest_waldland.json")) };
const importe = [];
for (const f of readdirSync(dir).filter(f => /^quest.*\.ts$/.test(f))) {
  for (const [, name] of lesen(f).matchAll(/^export const (\w+): QuestDef = \{/gm))
    importe.push('export { ' + name + ' } from "./' + f + '";');
}
const modul = { exports: {} };
const bundle = buildSync({ stdin: { contents: importe.join("\n"), resolveDir: dir }, platform: "node", format: "cjs", bundle: true, write: false });
new Function("module", "exports", "require", bundle.outputFiles[0].text)(modul, modul.exports, createRequire(import.meta.url));
const quests = Object.values(modul.exports);
assert.deepEqual(quests.map(q => q.id).sort(), Object.keys(daten).sort());
const positiv = (n, pfad) => assert.ok(Number.isSafeInteger(n) && n > 0, pfad);
const text = (s, pfad) => assert.ok(typeof s === "string" && s.trim(), pfad);
for (const q of quests) {
  const { buch, schritte } = daten[q.id];
  const pflicht = ["titel", "ort", "start", "logNeu", "logAbgabe", "logFertig", "belohnungText"];
  for (const k of pflicht) text(buch[k], q.id + "." + k);
  for (const [k,v] of Object.entries(buch)) {
    assert.ok([...pflicht, "logAngeboten", "abschlussTitel", "glueckwunsch", "belohnung"].includes(k), k);
    if (k !== "belohnung") text(v, q.id + "." + k);
    assert.deepEqual(q[k], v, q.id + "." + k);
  }
  assert.deepEqual(Object.keys(schritte).sort(), q.schritte.map(s => s.id).sort(), q.id);
  for (const s of q.schritte) {
    const pfad = q.id + "." + s.id;
    text(s.text, pfad);
    text(s.log, pfad);
    assert.deepEqual(schritte[s.id], { text: s.text, log: s.log }, pfad);
    for (const [,id] of s.log.matchAll(/\{n:([^}]+)\}/g))
      assert.ok(q.schritte.some(x => x.id === id || x.gruppe === id), pfad + " Zähler " + id);
  }
  for (const [k,v] of Object.entries(buch.belohnung ?? {})) {
    const pfad = q.id + "." + k;
    if (["splitter", "jagdmarken"].includes(k)) positiv(v, pfad);
    else if (["xp", "berufe", "ladungen"].includes(k)) {
      for (const [art,n] of Object.entries(v)) {
        if (k === "xp") assert.ok(["geschick","staerke","fernkampf","magie","lp","defense"].includes(art), art);
        positiv(n, pfad + "." + art);
      }
    } else {
      assert.ok(["gegenstaende", "wahl"].includes(k) && Array.isArray(v) && v.length, pfad);
      for (const item of v.flatMap(w => [w, ...(w.mit || [])])) {
        text(item.g, pfad);
        if (item.n !== undefined) positiv(item.n, pfad);
      }
    }
  }
}
console.log(quests.length, "Questdefinitionen mit Texten, Schritten und Belohnungen geprüft.");
