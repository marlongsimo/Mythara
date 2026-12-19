import daten from "./handwerk_balance.json";

// Ein Eintrag je Materialstufe, von Kupfer/Eiche bis Ureisen/Weltenbaum.
// Holz-, Erz- und Pflückwerte dienen nur der Rezeptberechnung, nicht dem Sammeln.
// Für Godot nach Änderungen in godot/ "node netz/werkzeug/handwerk.mjs" ausführen.
const reihen = ["level", "holzXp", "erzXp", "erzJeBarren", "haeuteJeLeder", "lederXp", "garnJeStoff", "stoffXp"] as const;
const einzelwerte = ["pflueckWert", "garnXp", "sehneXp"] as const;
const anteile = ["schmelzAnteil", "verarbeitungsAnteil"] as const;
type Balance = Record<typeof reihen[number], number[]> & Record<typeof einzelwerte[number] | typeof anteile[number], number>;

export function pruefeHandwerkBalance(b: Balance): Balance {
  const fehler = (feld: string, grund: string): never => { throw new Error(`handwerk_balance.json: ${feld} – ${grund}`); };
  const positiv = (n: number) => Number.isSafeInteger(n) && n > 0;
  const felder = new Set<string>([...reihen, ...einzelwerte, ...anteile]);
  for (const k of Object.keys(b)) if (!felder.has(k)) fehler(k, "unbekanntes Feld");
  for (const k of reihen) {
    if (!Array.isArray(b[k]) || b[k].length !== 6 || !b[k].every(positiv)) fehler(k, "sechs positive ganze Zahlen erwartet");
  }
  if (b.level[0] !== 1 || b.level.some((n, i) => n > 99 || (i > 0 && n <= b.level[i - 1]))) {
    fehler("level", "ab Level 1 streng aufsteigend bis höchstens 99");
  }
  for (const k of einzelwerte) if (!positiv(b[k])) fehler(k, "positive ganze Zahl erwartet");
  for (const k of anteile) if (!Number.isFinite(b[k]) || b[k] <= 0 || b[k] > 1) fehler(k, "Anteil über 0 bis 1 erwartet");
  return b;
}

export const HANDWERK_BALANCE = pruefeHandwerkBalance(daten);
