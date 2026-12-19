import { eigenwirkung } from "./kampfeffekte";
import daten from "./faehigkeiten.json";
import { felder, pruefe, text, zahl, type Regel } from "./kampfschema";

const anteil = zahl(0, 1), abstand = zahl(0.1, 100), zeit = zahl(0.1, 600), punkte = zahl(0, 10000);
const werte = felder({
  BOLLWERK: felder({ dauer: zeit, plus: anteil, hinter: anteil }),
  FESTNAGELN: felder({ langsam: anteil, dauer: zeit, sperre: zeit }),
  STOSS: felder({ weite: abstand, schaden: punkte, zurueck: abstand }),
  SCHILD_GRAUWACHT: felder({ radius: abstand, schutz: punkte, schutzDauer: zeit, spott: zeit }),
  FROST: felder({ reich: abstand, radius: abstand, schaden: punkte, langsam: anteil, dauer: zeit }),
  DONNER: felder({ reich: abstand, radius: abstand, schaden: punkte, zurueck: abstand }),
  GLUT: felder({ reich: abstand, radius: abstand, schaden: punkte, brand: punkte, dauer: zeit, flug: zeit }),
  WORT: felder({ reich: abstand, heilung: punkte }),
  SCHUTZKREIS: felder({ radius: abstand, schutz: punkte, magie: punkte, dauer: zeit }),
  GOETTLICH: felder({ radius: abstand, anteil: anteil, heilig: punkte }),
  BEISTAND: felder({ radius: abstand, magie: punkte }),
  STICH: felder({ weite: abstand, schaden: punkte, hinten: anteil }),
  GIFT: felder({ hiebe: zahl(1, 100, true), jeSek: punkte, dauer: zeit }),
  HINRICHTUNG: felder({ reich: abstand, schaden: punkte, unter: anteil, plus: anteil }),
  NACHBLUTEN: felder({ jeSek: punkte, dauer: zeit }),
  MAL: felder({ reich: abstand, dauer: zeit, plus: anteil }),
  BOLZEN: felder({ schaden: punkte, langsam: anteil, dauer: zeit }),
  ERLEGEN: felder({ schaden: punkte, mal: anteil, unter: anteil, plus: anteil }),
  DURCHBRECHEN: felder({ abwehr: punkte, dauer: zeit, sperre: zeit }),
});
const aktiv = new Set(["STOSS", "BOLLWERK", "SCHILD_GRAUWACHT", "FROST", "DONNER", "GLUT", "WORT", "SCHUTZKREIS", "GOETTLICH",
  "STICH", "GIFT", "HINRICHTUNG", "MAL", "BOLZEN", "ERLEGEN"]);
const aktion: Regel = (v, p) => pruefe(typeof v === "string" && aktiv.has(v), p);
const taste = felder({ name: text, text, zeit, aktion }, { beiEinsatz: eigenwirkung });
const held = felder({ q: taste, e: taste, r: taste });
const helden = felder({ schildwaechter: held, elementarist: held, lichtbringer: held, assassine: held, kopfgeldjaeger: held });
export function pruefeFaehigkeiten(v: unknown) {
  felder({ werte, helden })(v, "faehigkeiten.json");
  return v as typeof daten;
}
export const FAEHIGKEITEN = pruefeFaehigkeiten(daten);
