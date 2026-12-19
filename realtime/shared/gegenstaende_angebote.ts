import type { Gegenstand } from "./gegenstaende";
import type { Laden, Ware } from "./laeden";

// Ausschließlich neue Gegenstände. Preise gelten wie alle Ladenpreise in Splittern.
// Erst nach vollständiger Prüfung anwenden, damit keine Teilliste entsteht.
export function angeboteErgaenzen(daten: unknown, laeden: Record<string, Laden>, neu: Record<string, Gegenstand>): void {
  if (!daten || typeof daten !== "object" || Array.isArray(daten)) throw Error("gegenstaende_angebote.json: Objekt erwartet");
  const ergaenzungen = new Map<Laden, Ware[]>();
  for (const [id, liste] of Object.entries(daten)) {
    const ort = "gegenstaende_angebote.json: " + id;
    const laden = Object.prototype.hasOwnProperty.call(laeden, id) ? laeden[id] : undefined;
    if (!laden || laden.troedler || laden.nurReden) throw Error(ort + ": kein Verkaufsladen");
    if (!Array.isArray(liste)) throw Error(ort + ": Warenliste erwartet");
    const belegt = new Set(laden.waren.map(w => w.g));
    const waren: Ware[] = [];
    for (const [i, w] of liste.entries()) {
      if (!w || typeof w !== "object" || Object.keys(w).some(k => k !== "g" && k !== "preis") ||
          typeof w.g !== "string" || !Object.prototype.hasOwnProperty.call(neu, w.g) || neu[w.g].untauschbar)
        throw Error(ort + "[" + i + "]: neue handelbare Ware erwartet");
      if (belegt.has(w.g)) throw Error(ort + ": doppelte Ware " + w.g);
      if (!Number.isSafeInteger(w.preis) || w.preis < 1) throw Error(ort + ": ungültiger Preis für " + w.g);
      belegt.add(w.g);
      waren.push({ g: w.g, preis: w.preis });
    }
    ergaenzungen.set(laden, waren);
  }
  for (const [laden, waren] of ergaenzungen) laden.waren = [...laden.waren, ...waren];
}
