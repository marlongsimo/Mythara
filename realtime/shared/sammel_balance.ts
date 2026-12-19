import daten from "./sammel_balance.json";

// lo und hi sind Zähler von 256, fall ist ein Anteil und nachwachsen zählt Sekunden.
// Bei Wanderstellen (Fischen) ist nachwachsen = 0 beabsichtigt.
type Sammelwerte = { level: number; xp: number; lo: number; hi: number; fall: number; nachwachsen: number };
export function pruefeSammelBalance(werte: Record<string, Sammelwerte>): void {
  for (const [id, w] of Object.entries(werte)) {
    const fehler = (feld: string) => { throw new Error(`sammel_balance.json: ${id}.${feld} ungültig`); };
    if (!w || typeof w !== "object") fehler("Eintrag");
    for (const k of Object.keys(w)) if (!["level", "xp", "lo", "hi", "fall", "nachwachsen"].includes(k)) fehler(k);
    if (!Number.isInteger(w.level) || w.level < 1 || w.level > 99) fehler("level");
    if (!Number.isSafeInteger(w.xp) || w.xp < 0) fehler("xp");
    if (!Number.isInteger(w.lo) || w.lo < 0 || w.lo > 256) fehler("lo");
    if (!Number.isInteger(w.hi) || w.hi < w.lo || w.hi > 256) fehler("hi");
    if (!Number.isFinite(w.fall) || w.fall < 0 || w.fall > 1) fehler("fall");
    if (!Number.isSafeInteger(w.nachwachsen) || w.nachwachsen < 0) fehler("nachwachsen");
  }
}
pruefeSammelBalance(daten);
export const SAMMEL_BALANCE = daten;
