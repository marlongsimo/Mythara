import daten from "./kampfbalance.json";

/** Grenzen der editierbaren Kampfregeln. Unbekannte oder fehlende Werte sind Konfigurationsfehler. */
const grenzen = {
  heldenBonus: [0, 100],
  gegnerBonus: [0, 100],
  ausruestungsBasis: [1, 1000],
  schadensTeiler: [1, 10000],
  magieAbwehrProzent: [0, 100],
} as const;
type Kampfbalance = Record<keyof typeof grenzen, number>;

export function pruefeKampfbalance(eingabe: unknown): Readonly<Kampfbalance> {
  if (!eingabe || typeof eingabe !== "object" || Array.isArray(eingabe)) {
    throw new Error("kampfbalance.json: Objekt erwartet");
  }
  for (const key of Object.keys(eingabe)) {
    if (!Object.prototype.hasOwnProperty.call(grenzen, key)) throw new Error("kampfbalance.json: unbekanntes Feld " + key);
  }
  const daten = eingabe as Record<string, unknown>;
  for (const key of Object.keys(grenzen) as (keyof Kampfbalance)[]) {
    const [min, max] = grenzen[key], wert = daten[key];
    if (typeof wert !== "number" || !Number.isInteger(wert) || wert < min || wert > max) {
      throw new Error(`kampfbalance.json: ${key} muss ganzzahlig zwischen ${min} und ${max} liegen`);
    }
  }
  return Object.freeze(eingabe as Kampfbalance);
}

export const KAMPFBALANCE = pruefeKampfbalance(daten);
