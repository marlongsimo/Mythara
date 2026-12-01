/*
 * Riftmere – Einsteiger-Insel Ankerholm (#190, doku/konzepte/einsteiger-insel.md, Quest „Gestrandet auf Ankerholm“ von Quests: shared/quest_ankerholm.ts).
 * Systeme: der Schalter, der Start neuer Figuren auf der Insel, Ort der Insel und des Feuers. Was hier steht:
 *  – an: der Schalter. Bis die Ausgabe mit Ankerholm live geht, bleibt er AUS (Leitstelle 28.11.); der Server lässt sich zum Testen mit ANKERHOLM=1 einschalten.
 *  – Neue Figuren (erstes Inventar, solange der Schalter an ist) bekommen den Merker „ankerholm“ und starten ohne Waffe (Hauke leiht die Übungswaffen,
 *    die eigene Ausrüstung wählt man im Abschlussfenster bei Telse). Bestehende Figuren haben den Merker nicht – die Quest verlangt ihn (Bed.merker).
 *  – Solange die Quest läuft: beim Anmelden (auch nach dem Tod) steht man am Feuer der Mannschaft; Teleport, Wegstein und „zu Freund“ gehen nicht.
 *  – Nach dem Abholen des Lohns versetzt QuestDef.ankunft (Bildwechsel) an den festen Punkt in der Waldmark (Nutzer, #191: kein Steg, keine Begrüßung).
 * Die Stellen stammen aus Welts gebauter Insel (welt/ankerholm_orte.json, Welt 0b38c32d); der Test ankerholm prüft die Form.
 */
export const ANKERHOLM = {
  /** der Schalter: AN seit A3 (KANON: Ankerholm Pflicht für neue Figuren; Tests schalten mit ANKERHOLM=0 aus) */ an: true,
  /** Kennung der Quest (shared/quest_ankerholm.ts) */ quest: "ankerholm_gestrandet",
  /** Merker neuer Figuren im Inventar */ merker: "ankerholm",
  /** die Insel (Weltfelder: x0, y0, x1, y1; Welt 0b38c32d, welt/ankerholm_orte.json) */ insel: [12160, 9600, 12319, 9727] as [number, number, number, number],
  /** Region der Insel */ region: "ankerholm",
  /** Feuer der Mannschaft: Start und Wiedererwachen (Weltfelder; Welt: feuer) */ feuer: [12240, 9702.5] as [number, number],
};
/** Liegt die Stelle auf der Insel? */
export const aufAnkerholm = (x: number, y: number): boolean => { const [x0, y0, x1, y1] = ANKERHOLM.insel; return x >= x0 && x <= x1 && y >= y0 && y <= y1; };
