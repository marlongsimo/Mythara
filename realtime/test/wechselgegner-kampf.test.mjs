/** Nur lokale Simulationen. Kein Serverprozess und keine Schreibzugriffe auf gemeinsame Bundles. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const daten = JSON.parse(readFileSync(new URL("../shared/wechselgegner.json", import.meta.url)));
const { outputFiles } = await build({
  stdin: { contents: `export { Sim } from "./shared/sim";
    export { MONSTER } from "./shared/config";
    export { setzeKarte } from "./shared/karte";
    export { kampfwerte, NULL_XP } from "./shared/kampfwerte";
    export { einschlaegeEinrichten } from "./server/src/moorleiche";`,
    resolveDir: fileURLToPath(new URL("..", import.meta.url)), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm",
});
const { Sim, MONSTER, setzeKarte, kampfwerte, NULL_XP, einschlaegeEinrichten } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
assert.equal(Object.keys(daten).length, 13);
const vorher = structuredClone(MONSTER);
setzeKarte({ zeilen: Array.from({ length: 30 }, () => ".".repeat(40)), start: [[1, 1]], lager: [] }, 1);

function spiel(admin, welt) {
  const s = new Sim("schildwaechter", 7);
  einschlaegeEinrichten(s, admin, welt);
  s.aufTick = true;
  return s;
}
const admin = spiel(true, "admin"), normal = spiel(false, "riftmere1");
for (const s of [normal, spiel(true, "riftmere1"), spiel(false, "admin")]) assert.equal(s.wechselgegnerAn, false);
assert.equal(admin.wechselgegnerAn, true);

function angriff(s, typ, abstand) {
  const h = s.neu(true, "schildwaechter", 0, { x: 10, y: 10 }, false);
  h.kw = kampfwerte({ ...NULL_XP }, {}, 0);
  h.lp = h.max = 10000;
  const w = s.neu(false, typ, 1, { x: 10 + abstand, y: 10 }, true);
  let bild;
  s.gegnerTrefferBild = (gegner, art, id) => { bild = { gegner, art, id }; };
  // Angriffswurf maximal, Verteidigungswurf null, Schaden maximal.
  const zufall = [0.999999, 0, 0.999999];
  s.zf = () => zufall.shift() ?? 0;
  s.angriff(w, h);
  if (bild) assert.equal(bild.id, h.id);
  return { art: bild?.art, schaden: h.max - h.lp, takt: w.cdA, lp: w.lp, v2: s.v2Von(w) };
}
for (const [typ, neu] of Object.entries(daten)) {
  const figur = { typ, held: false };
  const basis = normal.waffe(figur), a = admin.waffe(figur);
  assert.equal(a.art, neu.art, typ);
  assert.deepEqual(basis, vorher[typ].angriff);
  assert.deepEqual(a.schaden, basis.schaden);
  const alt = angriff(normal, typ, 1), aktuell = angriff(admin, typ, 1);
  assert.equal(alt.art, basis.art, typ);
  assert.equal(aktuell.art, neu.art, typ);
  assert.deepEqual(aktuell, { ...alt, art: neu.art }, typ);
  if (neu.art !== basis.art) {
    assert.equal(angriff(normal, typ, 4).schaden, 0, typ);
    assert.equal(angriff(admin, typ, 4).schaden, alt.schaden, typ);
  }
}
for (const [typ, d] of Object.entries(MONSTER)) {
  if (!Object.hasOwn(daten, typ) || d.zielscheibe) assert.equal(admin.waffe({ typ }), d.angriff, typ);
}
assert.deepEqual(MONSTER, vorher);
console.log("13 Wechselgegner geprüft: Angriff, Reichweite, v2-Maximalschaden, Takt, Training und Welttrennung");
