import { angriffsphasen, type Angriffsphase } from "./kampfeffekte";
import daten from "./gegnerki.json";
import type { MonsterDef } from "./config";
import { bool, felder, id, liste, objekt, pruefe, text, zahl, type Regel } from "./kampfschema";

declare module "./config" {
  interface MonsterDef { phasen?: Angriffsphase[] }
}

const zeit = zahl(0.1, 3600), distanz = zahl(0.1, 100), anteil = zahl(0, 1), bonus = zahl(-1000, 1000, true);
const art: Regel = (v, p) => pruefe(v === "nah" || v === "fern" || v === "magie", p);
const schaden: Regel = (v, p) => {
  pruefe(Array.isArray(v) && v.length === 2, p);
  zahl(0, 10000, true)(v[0], p);
  zahl(v[0], 10000, true)(v[1], p);
};
const stil = felder({ sek: zeit }, {
  name: text, text,
  angriff: felder({ name: text, art, schaden, takt: zeit, reich: distanz, aushol: zahl(0, 60) }),
  v2: felder({}, { ticks: zahl(1, 120, true), abwehr: felder({ nah: bonus, fern: bonus, magie: bonus }) }),
});
const verhalten = felder({}, {
  aggressiv: bool, aggroReich: zahl(0, 100), aggroBisLevel: zahl(0, 1000, true),
  aggressivNach: felder({ schalter: id, weit: distanz }), friedlichBei: id, friedlichMit: liste(id),
  heiler: felder({ alle: zeit, anteil, radius: distanz }, { nur: id, unter: anteil }),
  gift: felder({ chance: anteil, jeSek: zahl(0, 1000), dauer: zeit }),
  flackern: felder({ alle: zeit, dauer: zeit }), aufstehen: anteil, fliehen: anteil,
  eingegraben: felder({ weit: distanz, schaden }, { vorlauf: zeit, name: text }),
  spezial: felder({ name: text, reich: distanz, laden: zeit, alle: zeit, radius: distanz, schaden, art }),
  stile: liste(stil), phasen: angriffsphasen,
});

/** KI vor den optionalen Anpassungen der Werkstatt einsetzen. Erst das gesamte Paket prüfen. */
export function gegnerKiAnwenden(monster: Record<string, MonsterDef>, eingabe: unknown = daten): void {
  objekt(eingabe, "gegnerki.json");
  for (const [typ, rezept] of Object.entries(eingabe)) {
    const p = "gegnerki.json." + typ;
    pruefe(Object.prototype.hasOwnProperty.call(monster, typ), p);
    verhalten(rezept, p);
    const ki = rezept as Partial<MonsterDef>;
    if (ki.heiler?.nur) pruefe(Object.prototype.hasOwnProperty.call(monster, ki.heiler.nur), p + ".heiler.nur");
    if (ki.flackern) pruefe(ki.flackern.dauer < ki.flackern.alle, p + ".flackern.dauer");
    if (ki.aggressivNach) pruefe(ki.aggressiv === false, p + ".aggressivNach erfordert aggressiv=false");
  }
  for (const [typ, rezept] of Object.entries(eingabe)) Object.assign(monster[typ], rezept);
}
