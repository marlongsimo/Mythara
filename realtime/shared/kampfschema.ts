/** Kleine Prüfung der Kampfrezepte beim Laden. Fehler nennen den Pfad im Datenpaket. */
export type Regel = (wert: unknown, pfad: string) => void;
export function pruefe(ok: boolean, pfad: string): asserts ok {
  if (!ok) throw Error("Ungültiges Kampfdatum: " + pfad);
}
export const zahl = (min: number, max: number, ganz = false): Regel => (v, p) =>
  pruefe(typeof v === "number" && v >= min && v <= max && (!ganz || Number.isInteger(v)), p);
export const text: Regel = (v, p) => pruefe(typeof v === "string" && !!v.trim() && v.length <= 512, p);
export const id: Regel = (v, p) => pruefe(typeof v === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(v), p);
export const bool: Regel = (v, p) => pruefe(typeof v === "boolean", p);
export const liste = (regel: Regel): Regel => (v, p) => {
  pruefe(Array.isArray(v) && v.length > 0 && v.length <= 64, p);
  v.forEach((eintrag, i) => regel(eintrag, p + "." + i));
};
export function objekt(v: unknown, p: string): asserts v is Record<string, unknown> {
  pruefe(!!v && typeof v === "object" && !Array.isArray(v), p);
}
export const felder = (pflicht: Record<string, Regel>, optional: Record<string, Regel> = {}): Regel => (v, p) => {
  objekt(v, p);
  for (const [k, regel] of Object.entries(pflicht)) regel(v[k], p + "." + k);
  for (const k of Object.keys(v)) {
    if (Object.prototype.hasOwnProperty.call(pflicht, k)) continue;
    pruefe(Object.prototype.hasOwnProperty.call(optional, k), p + "." + k);
    optional[k](v[k], p + "." + k);
  }
};
