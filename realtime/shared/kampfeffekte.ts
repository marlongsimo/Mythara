import { felder, id, liste, pruefe, zahl, type Regel } from "./kampfschema";
import type { Schadensart } from "./config";

/** Selbstwirkungen beim erfolgreichen Einsatz einer Fähigkeit. */
export interface Eigenwirkung {
  heilung?: number;
  schutz?: { punkte: number; dauer: number };
}
/** Zusätzliche Wirkungen nach tatsächlichem Schaden. Dauerwerte in Sekunden. */
export interface Trefferwirkung extends Eigenwirkung {
  raub?: number;
  langsam?: { anteil: number; dauer: number };
  stoss?: number;
  gift?: Schaden;
  brand?: Schaden;
  blut?: Schaden;
}
interface Schaden { jeSek: number; dauer: number }

export interface Kombischritt {
  clip?: string;
  art?: Schadensart;
  ticks?: number;
  hiebe?: number;
  schadenMal?: number;
  effekte?: Trefferwirkung;
}
export interface Angriffsphase { ab: number; folge: Kombischritt[] }

const dauer = zahl(0.1, 120), anteil = zahl(0.01, 1), punkte = zahl(1, 10000, true);
const eigen = { heilung: punkte, schutz: felder({ punkte, dauer }) };
const schaden = felder({ jeSek: zahl(0.1, 1000), dauer });
export const eigenwirkung = felder({}, eigen);
export const trefferwirkung = felder({}, {
  ...eigen, raub: anteil, langsam: felder({ anteil, dauer }), stoss: zahl(0.1, 8),
  gift: schaden, brand: schaden, blut: schaden,
});
const schritt = felder({}, {
  clip: id, art: (v, p) => pruefe(v === "nah" || v === "fern" || v === "magie", p),
  ticks: zahl(1, 120, true), hiebe: zahl(1, 5, true), schadenMal: zahl(0.01, 10), effekte: trefferwirkung,
});

/** Phasen beginnen bei voller Gesundheit. Ein leerer Schritt {} führt den Grundangriff aus. */
export const angriffsphasen: Regel = (v, p) => {
  liste(felder({ ab: zahl(0.001, 1), folge: liste(schritt) }))(v, p);
  const phasen = v as Angriffsphase[];
  phasen.forEach((phase, i) => pruefe(i === 0 ? phase.ab === 1 : phase.ab < phasen[i - 1].ab, p + "." + i + ".ab"));
};
