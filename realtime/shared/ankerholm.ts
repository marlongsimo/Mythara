/*
 * Riftmere – Einsteiger-Insel Ankerholm (#190, doku/konzepte/einsteiger-insel.md, Quest „Gestrandet auf Ankerholm“ von Quests: shared/quest_ankerholm.ts).
 * Systeme: der Schalter, der Start neuer Figuren auf der Insel, Ort der Insel und des Feuers. Was hier steht:
 *  – an: der Schalter. Bis die Ausgabe mit Ankerholm live geht, bleibt er AUS (Leitstelle 28.11.); der Server lässt sich zum Testen mit ANKERHOLM=1 einschalten.
 *  – Neue Figuren (erstes Inventar, solange der Schalter an ist) bekommen den Merker „ankerholm“ und starten ohne Waffe (Hauke leiht die Übungswaffen,
 *    die eigene Ausrüstung wählt man im Abschlussfenster bei Telse). Bestehende Figuren haben den Merker nicht – die Quest verlangt ihn (Bed.merker).
 *  – Solange die Quest läuft: beim Anmelden (auch nach dem Tod) steht man am Feuer der Mannschaft; Teleport, Wegstein und „zu Freund“ gehen nicht.
 *  – Nach dem Abholen des Lohns versetzt QuestDef.ankunft (Bildwechsel) an den festen Punkt in der Waldmark (Nutzer, #191: kein Steg, keine Begrüßung).
 * Die Stellen sind Platzhalter, bis Welt die Insel gebaut hat (Welt/Quests setzen die echten ein; der Test ankerholm prüft nur die Form).
 */
export const ANKERHOLM = {
  /** der Schalter (bis zur Ausgabe mit Ankerholm AUS) */ an: false,
  /** Kennung der Quest (shared/quest_ankerholm.ts) */ quest: "ankerholm_gestrandet",
  /** Merker neuer Figuren im Inventar */ merker: "ankerholm",
  /** die Insel (Weltfelder: x0, y0, x1, y1) – Platzhalter */ insel: [8000, 8000, 8120, 8090] as [number, number, number, number],
  /** Region der Insel – Platzhalter */ region: "ankerholm",
  /** Feuer der Mannschaft: Start und Wiedererwachen (Weltfelder) – Platzhalter */ feuer: [8066, 8080] as [number, number],
};
/** Liegt die Stelle auf der Insel? */
export const aufAnkerholm = (x: number, y: number): boolean => { const [x0, y0, x1, y1] = ANKERHOLM.insel; return x >= x0 && x <= x1 && y >= y0 && y <= y1; };
