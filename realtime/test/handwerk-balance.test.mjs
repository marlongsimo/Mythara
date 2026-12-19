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
