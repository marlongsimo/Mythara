import daten from "./bossangriffe.json";
import type { Ansage } from "./boss";

// Schlüssel = Gegnerart und Phasennummer (ab 1). Die Phasen und ihre Freischaltung bleiben in bosse.ts.
const zahl = (x: unknown, min: number, max: number, ganz = true): x is number =>
  typeof x === "number" && x >= min && x <= max && (!ganz || Number.isInteger(x));
const text = (x: unknown) => typeof x === "string" && x.trim().length > 0;
const objekt = (x: unknown, erlaubt: string[]): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).every(k => erlaubt.includes(k));

function gueltig(a: unknown): a is Ansage {
  if (!objekt(a, ["name", "fx", "bewegung", "alle", "sek", "felder", "schaden", "art", "weite", "vorlauf", "deckung",
    "ansturm", "unterbrechen", "landen", "wirkung", "ruf"])) return false;
  if (!text(a.name) || ("fx" in a && !text(a.fx)) || ("bewegung" in a && !text(a.bewegung))) return false;
  if (("alle" in a) === ("sek" in a) || ("alle" in a ? !zahl(a.alle, 1, 1000) : !zahl(a.sek, 0.1, 3600, false))) return false;
  if (!["rundum", "ziel", "raum", "ring", "linie", "keine"].some(f => f === a.felder)) return false;
  if ("art" in a && !["nah", "fern", "magie"].some(art => art === a.art)) return false;
  if (!Array.isArray(a.schaden) || a.schaden.length !== 2 || !zahl(a.schaden[0], 0, 10000) || !zahl(a.schaden[1], a.schaden[0], 10000)) return false;
  if (("weite" in a && !zahl(a.weite, 0, 64)) || ("vorlauf" in a && !zahl(a.vorlauf, 0.1, 120, false)) ||
      ("unterbrechen" in a && !zahl(a.unterbrechen, 1, 10000)) || ("landen" in a && !zahl(a.landen, 0.1, 600, false))) return false;
  for (const k of ["deckung", "ansturm"]) if (k in a && typeof a[k] !== "boolean") return false;
  if ("wirkung" in a) {
    const w = a.wirkung;
    if (!objekt(w, ["langsam", "erstarren", "schieben"]) || ("schieben" in w && !zahl(w.schieben, 1, 64)) ||
        ("erstarren" in w && !zahl(w.erstarren, 0.1, 60, false))) return false;
    const l = w.langsam;
    if ("langsam" in w && (!Array.isArray(l) || l.length !== 2 || !zahl(l[0], 0, 1, false) || !zahl(l[1], 0.1, 600, false))) return false;
  }
  if ("ruf" in a) {
    const r = a.ruf;
    if (!objekt(r, ["art", "n", "weite", "text"]) || !text(r.art) || !zahl(r.n, 1, 50) ||
        ("weite" in r && !zahl(r.weite, 0, 64)) || ("text" in r && !text(r.text))) return false;
  }
  return true;
}

export function pruefeBossangriffe<T extends Record<string, unknown>>(werte: T): Record<keyof T, Ansage[]> {
  for (const [phase, liste] of Object.entries(werte)) {
    if (!Array.isArray(liste) || !liste.length) throw Error("bossangriffe.json: leere Phase " + phase);
    liste.forEach((a, i) => {
      if (!gueltig(a)) throw Error(`bossangriffe.json: ungültige Ansage ${phase}[${i}]`);
    });
  }
  return werte as Record<keyof T, Ansage[]>;
}

export const angriffe = pruefeBossangriffe(daten);
