// Nach dem Build aus realtime/ starten. Der Validator wird zusätzlich mit ungültigen Varianten geprüft.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";
import { BOSSE } from "./sim.gebaut.mjs";
const daten = JSON.parse(readFileSync(new URL("../shared/bossangriffe.json", import.meta.url), "utf8"));
const quelle = readFileSync(new URL("../shared/bossangriffe.ts", import.meta.url), "utf8");
const { code } = transformSync(quelle, { loader: "ts", format: "cjs" });
const modul = {};
new Function("module", "require", code)(modul, () => daten);
const { pruefeBossangriffe } = modul.exports;
for (const [typ, boss] of Object.entries(BOSSE)) {
  boss.phasen.forEach((p, i) => assert.deepEqual(p.ansagen, daten[typ + "_" + (i + 1)], typ));
}
const basis = daten.rotmantel_1[0];
for (const fehler of [{ alle: 0 }, { sek: 1 }, { schaden: [7, 2] }, { felder: "falsch" }, { wirkung: { langsam: [2, 1] } },
  { vorlauf: -1 }, { ruf: { art: "bandit", n: 0 } }, { fx: 4 }, { bewegungg: "hieb" }]) {
  assert.throws(() => pruefeBossangriffe({ probe: [{ ...basis, ...fehler }] }), /probe/);
}
console.log("Bossangriffe geprüft", Object.keys(daten).length, "Phasen");
