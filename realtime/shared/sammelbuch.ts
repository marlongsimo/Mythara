/*
 * Riftmere – Sammelbuch (Entscheidungen des Nutzers 02.12.): wie ein Collection Log.
 *  – Drops zählen ab dem FALL (nicht erst beim Aufheben), nur für den Besitzer der Beute.
 *  – Leere Plätze sind sichtbar (Name und Bild, grau), wie in OSRS.
 *  – Altbestand zählt: was schon im Rucksack, angelegt oder in der Bank liegt, wird einmal beim Anmelden eingetragen (ohne Datum).
 *  – Nur das eigene Buch.
 * Die Plätze stehen hier (aus den Beutetabellen errechnet), die Datenbank (Migration 058) kennt nur das Gesammelte.
 * Ein Platz ist eine besondere Beute: Ausrüstung, Zierde oder Fokus der Seltenheit „Set“ oder besser aus einer festen Beutetabelle.
 * Rohstoffe, Questgegenstände und Siegel zählen nicht; Pets haben eine eigene Seite. Zufalls-Ausrüstung („@selten:Bogen“) zählt,
 * wenn das gefallene Stück irgendwo im Buch einen Platz hat.
 */
import { MONSTER } from "./config";
import { GEGENSTAENDE, type Seltenheit } from "./gegenstaende";
import { PETS, petAusGegenstand } from "./pets";

export const SAMMEL_SELTENHEITEN: Seltenheit[] = ["set", "selten", "episch", "legendaer", "mythisch"];
const ARTEN_OHNE_PLATZ = new Set(["Rohstoff", "Questgegenstand", "Splitterbinden", "Begleiter"]);

/** Etappe 2: die Abwehrschuhe (1 : 200) sind trotz „gewöhnlich“ ein begehrter Drop und stehen im Buch (nur sichtbar, wo ein Gegner sie fallen lässt) */
const SAMMEL_AUSNAHMEN = new Set(["fuesse_abwehr"]);

/** Zählt dieser Gegenstand als Platz im Sammelbuch? */
export function sammelwuerdig(g: string): boolean {
  const G = GEGENSTAENDE[g]; if (!G || petAusGegenstand(g)) return false;
  if (SAMMEL_AUSNAHMEN.has(g)) return true;
  return SAMMEL_SELTENHEITEN.includes(G.seltenheit) && !ARTEN_OHNE_PLATZ.has(G.art) && !!(G.platz || G.art === "Zierde" || G.art === "Fokus");
}

export interface SammelSeite { /** Gegner-Typ (MONSTER) */ id: string; name: string; stufe: number; boss: boolean; /** die Plätze in der Reihenfolge der Beutetabelle */ plaetze: string[] }

function seitenBauen(): SammelSeite[] {
  const L: SammelSeite[] = [];
  for (const [id, m] of Object.entries(MONSTER)) {
    const p: string[] = [];
    for (const d of m.drops || []) for (const w of d.wurf) if (sammelwuerdig(w.g) && !p.includes(w.g)) p.push(w.g);
    if (p.length) L.push({ id, name: m.name, stufe: m.stufe ?? m.planStufe ?? 0, boss: !!m.boss, plaetze: p });
  }
  return L.sort((a, b) => a.stufe - b.stufe || a.name.localeCompare(b.name, "de"));
}
/** Die Seiten des Sammelbuchs: je Gegner mit besonderer Beute eine Seite (nach Stufe) */
export const SAMMEL_SEITEN: SammelSeite[] = seitenBauen();
/** Alle Drop-Plätze (ein Gegenstand kann auf mehreren Seiten stehen, zählt aber einmal) */
export const SAMMEL_DROPS: ReadonlySet<string> = new Set(SAMMEL_SEITEN.flatMap((s) => s.plaetze));
/** Die Pet-Seite */
export const SAMMEL_PETS: string[] = Object.keys(PETS); /* mit Gründer-Pet (Leitstelle 03.12.: Eintrag im Sammelbuch; Neue sehen den Platz leer) */

/** Zählt diese gefallene Beute im Sammelbuch? */
export const dropZaehlt = (g: string): boolean => SAMMEL_DROPS.has(g);

/** Was das Buch eines Spielers enthält (Antwort von rpg_sammelbuch(), Migration 058) */
export interface SammelbuchDaten {
  drops: { g: string; am: string | null; anzahl: number }[];
  pets: { id: string; am: string | null }[];
  bosse: { boss: string; siege: number; bestzeit: number | null; am: string }[];
  quests: { quest: string; am: string | null }[];
}
/** Fortschritt: gesammelt / Plätze je Seite und gesamt (Drops und Pets) */
export function sammelFortschritt(d: Pick<SammelbuchDaten, "drops" | "pets">): { gesamt: [number, number]; seiten: Record<string, [number, number]>; pets: [number, number] } {
  const hat = new Set(d.drops.map((x) => x.g)), seiten: Record<string, [number, number]> = {};
  for (const s of SAMMEL_SEITEN) seiten[s.id] = [s.plaetze.filter((g) => hat.has(g)).length, s.plaetze.length];
  const dropsHat = [...SAMMEL_DROPS].filter((g) => hat.has(g)).length, petsHat = SAMMEL_PETS.filter((p) => d.pets.some((x) => x.id === p)).length;
  return { gesamt: [dropsHat + petsHat, SAMMEL_DROPS.size + SAMMEL_PETS.length], seiten, pets: [petsHat, SAMMEL_PETS.length] };
}
/** Chat-Zeile beim ersten Fund */
export const sammelAnsage = (name: string): string => `Neu im Sammelbuch: ${name}`;
