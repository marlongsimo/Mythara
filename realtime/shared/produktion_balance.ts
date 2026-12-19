import daten from "./produktion_balance.json";

// Feste Rezeptwerte. Materialstufen und daraus berechnete XP stehen in handwerk_balance.json.
// Godot übernimmt die aufgelösten Werte über godot/netz/werkzeug/handwerk.mjs.
type Rezeptwerte = { level: number; xp: number; ticks: number };
export function pruefeProduktionBalance(werte: Record<string, Rezeptwerte>): void {
  for (const [id, w] of Object.entries(werte)) {
    const fehler = (feld: string) => { throw new Error(`produktion_balance.json: ${id}.${feld} ungültig`); };
    if (!w || typeof w !== "object") fehler("Eintrag");
    for (const k of Object.keys(w)) if (!["level", "xp", "ticks"].includes(k)) fehler(k);
    if (!Number.isInteger(w.level) || w.level < 1 || w.level > 99) fehler("level");
    if (!Number.isSafeInteger(w.xp) || w.xp < 0) fehler("xp");
    if (!Number.isSafeInteger(w.ticks) || w.ticks < 1) fehler("ticks");
  }
}
pruefeProduktionBalance(daten);
export const PRODUKTION_BALANCE = daten;
type Teil<K, Muster extends string> = K extends `${Muster}_${infer ID}` ? ID : never;
export type Sud = Teil<keyof typeof daten, "brauen">;
type Fischname<K> = K extends `fisch_${infer ID}_gebraten` ? ID : never;
export type Bratfisch = Fischname<keyof typeof daten>;
