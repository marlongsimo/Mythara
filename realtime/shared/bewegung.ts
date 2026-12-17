/*
 * Riftmere – Bewegungsname des Hiebs (Auftrag des Nutzers 17.12., „Server statt App-Code“, Teil 3): der Server schickt im Ereignis „hieb“ den Clip-Namen
 * des Heldenmodells (v5) mit – neue Waffen brauchen dann keinen App-Build. Namen von Godot-Spiel 17.12.; eigene Angabe am Gegenstand (bewegung) geht vor.
 */
export const HIEB_BEWEGUNG: Record<string, string> = {
  einhandschwert: "hieb1h", zweihandschwert: "hieb2h", sense: "hieb2h", dolch: "stich", speer: "stich2h", streitkolben: "hieb_kolben",
  bogen: "bogen", kurzbogen: "bogen", langbogen: "bogen", schildbogen: "bogen", armbrust: "armbrust1h", stab: "zauber_stab", zauberbuch: "zauber_buch",
  holzbeil: "angriff", spitzhacke: "angriff", hammer: "angriff",
};
/** Rückfall, wenn die Waffenart unbekannt ist */
export const HIEB_RUECKFALL = "stich";
export function hiebBewegung(G: { art?: string; bewegung?: string } | undefined): string | undefined {
  if (!G) return undefined; if (G.bewegung) return G.bewegung;
  return HIEB_BEWEGUNG[(G.art || "").toLowerCase()] || HIEB_RUECKFALL; }
