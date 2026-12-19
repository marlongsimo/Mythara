// Aus realtime/: node test/handwerk-balance.test.mjs
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

function laden(datei) {
  const entry = fileURLToPath(new URL("../shared/" + datei, import.meta.url));
  const { outputFiles } = buildSync({ entryPoints: [entry], bundle: true, platform: "node", format: "cjs", write: false });
  const m = { exports: {} };
  new Function("module", "exports", "require", outputFiles[0].text)(m, m.exports, createRequire(entry));
  return m.exports;
}
const { HANDWERK_BALANCE: b, pruefeHandwerkBalance } = laden("handwerk_balance.ts");
for (const [feld, wert] of [
  ["erzJeBarren", [1]], ["garnJeStoff", [1, 2, 3, 0, 5, 6]], ["level", [1, 5, 5, 10, 30, 70]],
  ["schmelzAnteil", 1.1], ["verarbeitungsAnteil", "0.5"], ["garnXp", 1.5], ["sehneXp", undefined], ["garnXP", 4],
]) assert.throws(() => pruefeHandwerkBalance({ ...b, [feld]: wert }), new RegExp(feld));

const { REZEPTE } = laden("handwerk.ts");
for (const [gruppe, mengen, xp] of [
  ["Barren", b.erzJeBarren, b.erzXp.map((n, i) => {
    const wert = b.schmelzAnteil * n * b.erzJeBarren[i];
    return wert >= 20 ? 5 * Math.round(wert / 5) : Math.round(wert);
  })],
  ["Leder", b.haeuteJeLeder, b.lederXp], ["Stoff", b.garnJeStoff, b.stoffXp],
]) {
  const rezepte = REZEPTE.filter(r => r.gruppe === gruppe && r.id.startsWith(gruppe.toLowerCase() + "_"));
  assert.deepEqual(rezepte.map(r => r.level), b.level, gruppe);
  assert.deepEqual(rezepte.map(r => r.xp), xp, gruppe);
  assert.deepEqual(rezepte.map(r => r.zutaten[0].n), mengen, gruppe);
}
console.log("Handwerksbalance und Rezepte aller sechs Materialstufen geprüft.");

const { SAMMEL_BALANCE: sammeln, pruefeSammelBalance } = laden("sammel_balance.ts");
const { PRODUKTION_BALANCE: produzieren, pruefeProduktionBalance } = laden("produktion_balance.ts");
const quellen = {
  ...laden("holz.ts").BAEUME, ...laden("bergbau.ts").ADERN, ...laden("kraeuter.ts").KRAEUTER,
  ...laden("fischen.ts").FISCHE, wurmacker: laden("fischen.ts").WURMACKER_ART,
  ...laden("splitterbinden.ts").LICHTER, ...laden("handwerk.ts").PFLANZEN,
};
assert.deepEqual(Object.keys(quellen).sort(), Object.keys(sammeln).sort());
for (const [id, { level, xp, lo, hi, fall, nachwachsen }] of Object.entries(quellen)) {
  assert.deepEqual({ level, xp, lo, hi, fall, nachwachsen }, sammeln[id], id);
}
for (const [id, werte] of Object.entries(produzieren)) {
  const r = REZEPTE.find(r => r.id === id);
  assert.ok(r, id);
  assert.deepEqual({ level: r.level, xp: r.xp, ticks: r.ticks }, werte, id);
}
for (const [feld, wert] of [["level", 100], ["xp", -1], ["lo", 256], ["hi", 257], ["fall", 1.1], ["nachwachsen", -3], ["ertrag", 0]]) {
  assert.throws(() => pruefeSammelBalance({ eiche: { ...sammeln.eiche, [feld]: wert } }), /eiche/);
}
for (const [feld, wert] of [["level", 0], ["xp", -1], ["ticks", 0], ["ticks", 1.2], ["ergebnis", ""]]) {
  assert.throws(() => pruefeProduktionBalance({ brot_backen: { ...produzieren.brot_backen, [feld]: wert } }), /brot_backen/);
}
console.log("Alle Sammelarten und festen Rezeptwerte geprüft.");
