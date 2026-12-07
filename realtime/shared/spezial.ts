/*
 * Riftmere – Spezialangriff (Etappe 1, KANON „Skilling-Bosse – Beute im Detail“).
 * Energie 0–100 %, +10 % alle 30 s (wie OSRS: 50 Ticks à 0,6 s). Der Knopf markiert den nächsten regulären Angriff der Waffe;
 * der kostet dann 50 % Energie (und wie jeder Angriff mit geladener Waffe eine Ladung, auch bei Fehlschlag) und zählt mit Trefferwert × 1,15.
 * Nur Waffen mit `spezial` (gegenstaende.ts) und nur geladen (Aufladen am Bindestein ab Splitterbinden SPEZ_LADEN_AB).
 * Schalter: Etappe 1 je Welt (shared/etappen.ts); der Server setzt Sim.spezialAn je Zone.
 */
export type SpezialId = "ranken" | "bruch";
export interface SpezialDef { name: string; /** Animation am Helden (held4mann/held4frau, #236) */ anim: string;
  /** Schaden × (Waldgottstab: 0,75) */ schadenMal?: number; /** festhalten (s): kann nicht laufen, greift weiter an – auch Bosse */ fest?: number;
  /** alle Verteidigungen × (1 − senkung) für dauer s, ohne Stapeln (ein neuer Treffer frischt nur auf) */ senkung?: number; dauer?: number }
export const SPEZIAL: Record<SpezialId, SpezialDef> = {
  ranken: { name: "Rankengriff", anim: "spezial_stab", schadenMal: 0.75, fest: 4 },
  bruch: { name: "Steinbruch", anim: "spezial_bogen", senkung: 0.15, dauer: 10 },
};
/** Kosten je Spezialangriff, Zuwachs, Abstand des Zuwachses (s), Trefferwert-Faktor, Splitterbinden-Level zum Aufladen */
export const SPEZ_KOSTEN = 50, SPEZ_PLUS = 10, SPEZ_ALLE_S = 30, SPEZ_GENAU = 1.15, SPEZ_LADEN_AB = 60;
export const istSpezial = (v: unknown): v is SpezialId => v === "ranken" || v === "bruch";
