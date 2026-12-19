/* Nach node build.mjs aus realtime/ starten. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pruefeKampfbalance, maxHit, maxHitMagie, wurfWert, gegnerWerte, kampfwerte, NULL_XP } from "./sim.gebaut.mjs";

const regeln = JSON.parse(readFileSync(new URL("../shared/kampfbalance.json", import.meta.url), "utf8"));
assert.ok(Object.isFrozen(pruefeKampfbalance(regeln)));
for (const falsch of [null, [], {}, { ...regeln, heldenBonuss: 8 }, { ...regeln, heldenBonus: -1 },
  { ...regeln, gegnerBonus: 1.5 }, { ...regeln, ausruestungsBasis: "64" }, { ...regeln, schadensTeiler: 0 },
  { ...regeln, magieAbwehrProzent: 101 }, { ...regeln, magieAbwehrProzent: NaN }]) {
  assert.throws(() => pruefeKampfbalance(falsch), /kampfbalance\.json/);
}

// Die Konfiguration darf sich ändern. Rundung und Magie-Ausnahme bleiben Vertrag.
const { heldenBonus, gegnerBonus, ausruestungsBasis, schadensTeiler, magieAbwehrProzent } = regeln;
for (const level of [1, 10, 50, 99, 100]) {
  for (const bonus of [-65, -64, 0, 114, 150]) {
    assert.equal(wurfWert(level, bonus), level * Math.max(0, bonus + ausruestungsBasis));
    const schaden = (grund) => Math.max(1, Math.floor(0.5 + (level + grund) * (bonus + ausruestungsBasis) / schadensTeiler));
    assert.equal(maxHit(level, 3, bonus), schaden(3 + heldenBonus));
    assert.equal(maxHitMagie(level, 3, bonus), schaden(3));
    const v = { staerke: level, geschick: level, fernkampf: level, magie: level, defense: level, ticks: 2,
      angriffBonus: bonus, staerkeBonus: bonus, abwehr: { nah: bonus, fern: bonus, magie: bonus } };
    for (const art of ["nah", "fern", "magie"]) {
      const gegner = gegnerWerte(v, art);
      assert.equal(gegner.treffer, (level + gegnerBonus) * Math.max(0, bonus + ausruestungsBasis));
      assert.equal(gegner.abwehr[art], gegner.treffer);
      assert.equal(gegner.maxHit, schaden(art === "magie" ? 0 : gegnerBonus));
    }
  }
}
const held = kampfwerte(NULL_XP, {}, 0, { magie: 9, defense: 1 });
assert.equal(held.abwehr.magie, (Math.floor(magieAbwehrProzent / 100 * 10) +
  Math.floor((100 - magieAbwehrProzent) / 100 * (2 + heldenBonus))) * ausruestungsBasis);
console.log("Kampfbalance geprüft: Konfiguration, Helden- und Gegnerformeln");
