/*
 * Riftmere – Was beim Tod passiert (A3; doku/konzepte/tod.md, vom Nutzer abgesegnet 28.11.).
 *  – Man wacht in der Waldmark auf und behält die 5 wertvollsten Plätze (angelegt und Rucksack zusammen; ein Stapel zählt als ein Platz mit seinem Gesamtwert)
 *    und alles Nicht-Handelbare (Quest, gebunden). Splitter fallen immer ab. Die Ladung der „(s)“-Waffen geht verloren, die Waffe bleibt.
 *  – Der Rest liegt auf einem Todeshaufen am Todesort: 30 min nur für den Besitzer, dann 30 min für alle, dann weg (Boden-Regeln, server/src/inventar.ts).
 *  – Sichere Bosse (BossDef.tod / InstanzDef.tod „sicher“, Quest-Fassungen immer): nichts verloren. Gefährliche: alles außer dem Nicht-Handelbaren.
 *  – Tod in einer Instanz: der Haufen liegt vor dem Eingang (InstanzDef.vor).
 * Die Bank ist immer sicher. Schalter AUS bis A3; der Server lässt sich zum Testen mit TOD=1 einschalten.
 */
import { GEGENSTAENDE, type Daten } from "./gegenstaende";
import { grundwert } from "./laeden";

export const TOD = {
  /** der Schalter: AN seit A3 (Tod-Konzept; Tests schalten mit TOD=0 aus) */ an: true,
  /** so viele Plätze behält man */ behalten: 5,
  /** Todeshaufen: so lange nur für den Besitzer, dann so lange für alle (ms) */ zeiten: { privat: 30 * 60_000, offen: 30 * 60_000 },
  /** fällt immer ab */ waehrung: "splitter",
};
export type TodArt = "normal" | "sicher" | "gefaehrlich";
/** Wert eines Stücks für den Tod: GegenstandDef.todWert (intern, für Rohstoffe ohne Ladenwert; trägt Integration ein), sonst der Grundwert (höchster Ladenpreis bzw. wert), sonst 0 */
export function todWert(g: string): number { const G = GEGENSTAENDE[g]; if (!G) return 0; if (G.todWert !== undefined) return G.todWert; return grundwert(g) || 0; }
/** Ein Platz im Inventar: angelegt (platz) oder im Rucksack (i) */
export interface TodPlatz { g: string; n: number; d?: Daten; angelegt?: string; i?: number }
/** Behält man das immer (nicht handelbar)? Quest/untauschbar oder gebunden – die Ladung ist dabei schon geleert */
export const nichtHandelbar = (p: TodPlatz): boolean => Boolean(GEGENSTAENDE[p.g] && GEGENSTAENDE[p.g].untauschbar) || Boolean(p.d && p.d.gebunden);
/** Aufteilen: was bleibt, was fällt. Die Reihenfolge der Eingabe bleibt in beiden Listen erhalten */
export function todAufteilen(plaetze: TodPlatz[], art: TodArt, behalten = TOD.behalten): { bleibt: TodPlatz[]; faellt: TodPlatz[] } {
  if (art === "sicher") return { bleibt: [...plaetze], faellt: [] };
  const fest = new Set<TodPlatz>(plaetze.filter((p) => p.g !== TOD.waehrung && nichtHandelbar(p)));
  if (art === "normal") { const kandidaten = plaetze.filter((p) => p.g !== TOD.waehrung && !fest.has(p))
      .map((p, k) => ({ p, w: todWert(p.g) * p.n, an: p.angelegt ? 1 : 0, k })).sort((a, b) => b.w - a.w || b.an - a.an || a.k - b.k);
    for (const x of kandidaten.slice(0, behalten)) fest.add(x.p); }
  return { bleibt: plaetze.filter((p) => fest.has(p)), faellt: plaetze.filter((p) => !fest.has(p)) }; }
