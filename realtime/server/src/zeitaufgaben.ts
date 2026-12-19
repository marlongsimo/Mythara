/** Feste Plätze begrenzen die gespeicherten Daten. Tageswechsel immer 00:00 UTC. */
export type Tat = "sammeln" | "herstellen" | "besiegen";
export interface Zeitaufgabe {
  id: string; titel: string; tat: Tat; ziel: number; splitter: number; von: number; bis: number; tage: number;
}
export type Fortschritt = Record<string, [number, number, boolean]>; // Periodenbeginn, Zähler, bezahlt
const idOk = (id: string) => /^(tag|saison)[1-3]$/.test(id);
const tag = 86400000;
function datum(v: unknown): number {
  if (typeof v !== "string" || !/^20\d\d-\d\d-\d\d$/.test(v) || !Number.isFinite(Date.parse(v))
    || new Date(v).toISOString().slice(0, 10) !== v) throw new Error("UTC-Datum YYYY-MM-DD erwartet");
  return Date.parse(v);
}
export function aufgabenPruefen(v: unknown): Zeitaufgabe[] {
  if (!Array.isArray(v) || v.length > 6) throw new Error("Höchstens sechs Zeitaufgaben");
  const ids = new Set<string>();
  return v.map(a => {
    if (!a || typeof a !== "object" || Array.isArray(a)
      || Object.keys(a).some(k => !["id","titel","tat","ziel","splitter","von","bis","tage"].includes(k))
      || typeof a.id !== "string" || !idOk(a.id) || ids.has(a.id)
      || typeof a.titel !== "string" || !a.titel.trim() || a.titel.length > 60 || /[\x00-\x1f<>]/.test(a.titel)
      || !["sammeln","herstellen","besiegen"].includes(a.tat)
      || !Number.isInteger(a.ziel) || a.ziel < 1 || a.ziel > 10000
      || !Number.isInteger(a.splitter) || a.splitter < 1 || a.splitter > 500)
      throw new Error("Ungültige oder doppelte Zeitaufgabe");
    const von = datum(a.von), bis = datum(a.bis);
    const saison = a.id.startsWith("saison");
    if (von >= bis || (saison ? !Number.isInteger(a.tage) || a.tage < 7 || a.tage > 365 : a.tage !== undefined))
      throw new Error("Ungültiger Aufgabenzeitraum");
    ids.add(a.id);
    return { ...a, von, bis, tage: saison ? a.tage : 1 };
  });
}
export function periode(a: Zeitaufgabe, jetzt: number): number | undefined {
  if (jetzt < a.von || jetzt >= a.bis) return;
  return a.von + Math.floor((jetzt - a.von) / (tag * a.tage)) * tag * a.tage;
}
export function fortschrittLesen(v: unknown): Fortschritt {
  const aus: Fortschritt = {};
  if (v && typeof v === "object") for (const [id, wert] of Object.entries(v)) {
    if (idOk(id) && Array.isArray(wert) && Number.isSafeInteger(wert[0]) && wert[0] >= 0
      && Number.isInteger(wert[1]) && wert[1] >= 0 && wert[1] <= 10000 && typeof wert[2] === "boolean")
      aus[id] = [wert[0], wert[1], wert[2]];
  }
  return aus;
}
