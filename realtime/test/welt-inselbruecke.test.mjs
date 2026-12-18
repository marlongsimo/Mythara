/* Inselbrücke (Nutzer 09.12.): Bibliothekseinträge mit vorhandenen Modellen, Objekte im Gebiet, Lore-Haken auf begehbarem Boden außerhalb der Brückenkopf-Kollision. */
import { readFileSync, existsSync } from "node:fs";
let ok = 0, bad = 0; const check = (c, m) => { if (c) { ok++; console.log("  ✓ " + m); } else { bad++; console.log("  ✗ " + m); } };
const lies = (p) => JSON.parse(readFileSync(new URL("../" + p, import.meta.url), "utf8"));
const BIB = Object.fromEntries(lies("welt/bibliothek/objekte.json").objekte.map((o) => [o.id, o]));
const R = "welt/regionen/fl_231_211/", X0 = 7392, Y0 = 6752, OBJ = lies(R + "objekte.json").filter((o) => o.id.startsWith("ib_")), SP = lies(R + "spiel.json");
check(OBJ.length === 5, `5 Brückenteile im Gebiet (${OBJ.length})`);
for (const o of OBJ) { const b = BIB[o.objekt]; check(b && b.modell3d && existsSync(new URL("../../" + b.modell3d.url, import.meta.url)), `${o.id}: Modell ${b?.modell3d?.url} vorhanden`); }
const kopf = OBJ.find((o) => o.id === "ib_kopf"), h = SP.interaktionen.find((i) => i.id === "insel_bruecke_lesen");
check(!!h && /Brücke der Wacht/.test(h.daten.text) && h.radius === 2.5, "Lore-Haken „untersuchen“ mit dem Text der Quests, Radius 2,5");
const G = readFileSync(new URL("../" + R + "gelaende.txt", import.meta.url), "utf8").split("\n");
const zeichen = G[Math.floor(h.y)]?.[Math.floor(h.x)], ARTEN = Object.fromEntries(lies("welt/bibliothek/gelaende.json").arten.map((a) => [a.zeichen, a]));
check(ARTEN[zeichen]?.begehbar !== false, `Lore-Haken steht auf begehbarem Boden („${zeichen}“)`);
const k = BIB.insel_bruecke_kopf.kollision;
check(!(h.x >= kopf.x + k.x && h.x <= kopf.x + k.x + k.b && h.y >= kopf.y + k.y && h.y <= kopf.y + k.y + k.h), "Lore-Haken liegt nicht im Brückenkopf (erreichbar)");
console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
