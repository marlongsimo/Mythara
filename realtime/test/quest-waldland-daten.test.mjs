// Nach node build.mjs ausführen. Die Schrittfolge liegt wegen gespeicherter Bitmasken weiterhin in TypeScript.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { QUEST_A1, QUEST_A2, QUEST_A3, GEGENSTAENDE } from "./sim.gebaut.mjs";

const daten = JSON.parse(readFileSync(new URL("../shared/quest_waldland.json", import.meta.url), "utf8"));
const quests = [QUEST_A1, QUEST_A2, QUEST_A3];
const felder = (obj, erwartet, pfad) => assert.deepEqual(Object.keys(obj).sort(), [...erwartet].sort(), pfad);
const positiv = (n, pfad) => assert.ok(Number.isSafeInteger(n) && n > 0, pfad);
const texte = (obj, ziel, namen, pfad) => {
  for (const k of namen) {
    assert.ok(typeof obj[k] === "string" && obj[k].trim(), pfad + "." + k);
    assert.equal(ziel[k], obj[k], pfad + "." + k);
  }
};

felder(daten, quests.map(q => q.id), "Waldland-Quest-IDs");
for (const q of quests) {
  const { buch, schritte } = daten[q.id];
  felder(daten[q.id], ["buch", "schritte"], q.id);
  const keys = ["titel", "ort", "start", "logNeu", "logAngeboten", "logAbgabe", "logFertig", "belohnungText"];
  felder(buch, [...keys, "belohnung"], q.id);
  texte(buch, q, keys, q.id);
  felder(schritte, q.schritte.map(s => s.id), q.id + ".schritte");
  for (const s of q.schritte) {
    const pfad = q.id + "." + s.id;
    felder(schritte[s.id], ["text", "log"], pfad);
    texte(schritte[s.id], s, ["text", "log"], pfad);
    assert.deepEqual(s.log.match(/\{[^}]*\}/g) || [], s.anzahl ? ["{n:" + s.id + "}"] : [], pfad);
  }
  const b = buch.belohnung;
  assert.deepEqual(q.belohnung, b, q.id);
  felder(b, b.gegenstaende ? ["xp", "splitter", "gegenstaende"] : ["xp", "splitter"], q.id);
  positiv(b.splitter, q.id + ".splitter");
  for (const [skill, n] of Object.entries(b.xp)) {
    assert.ok(["geschick", "staerke", "fernkampf", "magie", "lp", "defense"].includes(skill), skill);
    positiv(n, q.id + "." + skill);
  }
  for (const item of b.gegenstaende ?? []) {
    felder(item, ["g", "n"], q.id);
    assert.ok(Object.hasOwn(GEGENSTAENDE, item.g), item.g);
    positiv(item.n, q.id + "." + item.g);
  }
}
console.log("Waldland A1–A3: Questbuch, Schritttexte, Zähler und Belohnungen geprüft.");
