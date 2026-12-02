/*
 * Riftmere – Splitternetz (Etappe 1): welche Steine ein Spieler nutzen kann – für Server und Browser gleich.
 * stand: Queststand je Quest-Kennung (Server: questStand, Browser: Queststand aus dem Spielstand), merker: Merker im Inventar (inv.merker).
 * Frei ist ein Stein über seine Quest, gebunden (Merker splitterstein_<id>) oder als Übergang vom alten Wegstein-Ziel (Osthof → Nordsaum, Ostufer-Turm → Graufurt).
 */
import { SPLITTERSTEINE, steinFrei, type Splitterstein } from "./splitternetz";
import { wegzielFrei } from "./quests";
import { wegZiel } from "./wegstein";

/** Ist der Stein für den Spieler frei? */
export function steinFreiStand(st: Splitterstein, stand: (id: string) => string, merker: (m: string) => boolean): boolean {
  return steinFrei(st, (id, wenn) => wegzielFrei(stand, { id: st.id, name: st.name, x: 0, y: 0, region: st.region, quest: id, wenn, sperre: "" }), merker,
    (alt) => { const a = wegZiel(alt); return Boolean(a && wegzielFrei(stand, a)); }); }
/** Alle freien Steine (für das Wegstein-Menü), in der Reihenfolge von SPLITTERSTEINE */
export const steineFrei = (stand: (id: string) => string, merker: (m: string) => boolean): Splitterstein[] => SPLITTERSTEINE.filter((z) => steinFreiStand(z, stand, merker));
