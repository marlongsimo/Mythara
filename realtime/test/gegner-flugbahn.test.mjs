/** Build 127: gegnerische Fernangriffe im Hieb-Ereignis. Keine Live-Verbindung. */
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const { outputFiles } = await build({
  stdin: { contents: `export { Sim } from "./shared/sim";
    export { kampfwerte, NULL_XP } from "./shared/kampfwerte";
    export { setzeKarte } from "./shared/karte";
    export { deltaVon, zdPacken, DeltaLeser } from "./shared/zdelta";`,
    resolveDir: fileURLToPath(new URL("..", import.meta.url)), loader: "ts" },
  platform: "node", format: "esm", bundle: true, write: false,
});
const { Sim, kampfwerte, NULL_XP, setzeKarte, deltaVon, zdPacken, DeltaLeser } =
  await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

setzeKarte({ zeilen: Array.from({ length: 30 }, () => ".".repeat(40)), start: [[1, 1]], lager: [] }, 1);
function angriff(typ, admin, trifft, spieler = false) {
  const s = new Sim("schildwaechter", 7);
  s.wechselgegnerAn = admin;
  const h = s.neu(true, "schildwaechter", 0, { x: 10, y: 10 }, false);
  h.kw = kampfwerte({ ...NULL_XP }, { waffe: "jagdbogen" });
  const w = s.neu(false, typ, 1, { x: 11, y: 10 }, true);
  const zufall = trifft ? [0.99999, 0, 0.99999] : [0, 0.99999];
  s.zf = () => zufall.shift() ?? 0;
  s.ev = [];
  if (spieler) s.ausloesen(h, w);
  else s.ausloesen(w, h);
  const stand = s.zustand();
  const hieb = stand.ev.find(e => e.a === "hieb");
  assert.equal(hieb.id, spieler ? h.id : w.id);
  if (!spieler) assert.equal(h.lp < h.max, trifft, typ);
  if (admin && !spieler && ["fern", "magie"].includes(s.waffe(w).art)) {
    assert.equal(hieb.ziel, h.id);
    const d = deltaVon(stand, null).d;
    const erhalten = new DeltaLeser().lesen(JSON.parse(JSON.stringify(zdPacken(d, new Map()))));
    assert.deepEqual(erhalten.ev.find(e => e.a === "hieb"), hieb);
  } else assert.equal(Object.hasOwn(hieb, "ziel"), false);
  const { ziel, ...rest } = hieb;
  return { rest, lp: h.lp, ereignisse: stand.ev.filter(e => e !== hieb) };
}
for (const typ of ["drakling", "splitterreiher", "heidewolf"]) {
  for (const trifft of [true, false]) assert.deepEqual(angriff(typ, true, trifft), angriff(typ, false, trifft));
}
angriff("feldhase", true, false);
angriff("moorrabe", true, true);
angriff("heidewolf", true, false, true);
console.log("Visuelle Flugbahnen geprüft: Ziel-ID bei Treffer und Fehlschlag, Delta, Nahkampf, Spieler und reguläre Welt");
