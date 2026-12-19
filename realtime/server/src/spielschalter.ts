import { readFileSync, statSync } from "node:fs";

// Nur zusätzliche Sperren. Kein Schalter hebt Konto-, Welt- oder Etappenregeln auf.
const standard = Object.freeze({ handelsanfragen: true, marktauftraege: true });
type Schalter = Readonly<Record<keyof typeof standard, boolean>>;

export function spielschalterPruefen(roh: unknown): Schalter {
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) throw new Error("Objekt erwartet");
  const wert: Record<keyof Schalter, boolean> = { ...standard };
  for (const [k, v] of Object.entries(roh)) {
    if ((k !== "handelsanfragen" && k !== "marktauftraege") || typeof v !== "boolean")
      throw new Error("Unbekannter Schalter oder kein Wahrheitswert");
    wert[k] = v;
  }
  return Object.freeze(wert);
}

let cache: { datei: string; bis: number; wert: Schalter } | undefined;

/** Bei Fehlern den letzten gültigen Stand desselben Pfads behalten. Mit {} zurücksetzen. */
export function spielschalter(datei = process.env.SPIELSCHALTER_DATEI || "spielschalter.json", jetzt = Date.now()): Schalter {
  const alt = cache?.datei === datei ? cache : undefined;
  if (alt && jetzt < alt.bis) return alt.wert;
  let wert = alt?.wert ?? standard;
  try {
    const info = statSync(datei, { throwIfNoEntry: false });
    if (info) {
      if (!info.isFile() || info.size > 4096) throw new Error("Ungültige Datei");
      wert = spielschalterPruefen(JSON.parse(readFileSync(datei, "utf8")));
    }
  } catch {
    console.error("Spielschalter ungültig oder unlesbar. Bisherige Einstellungen bleiben aktiv.");
  }
  cache = { datei, bis: jetzt + 5000, wert };
  return wert;
}
