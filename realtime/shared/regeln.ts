/*
 * Riftmere – Spielregel-Zahlen, die die Werkstatt ohne Build anpassen kann (Anpassungs-Schicht, shared/anpassung/regeln.json; 19.12.).
 * Je Bereich ein Objekt; erlaubte Felder und Rahmen stehen in shared/anpassung.ts (ANPASSUNG_FELDER.regeln).
 */
import { anpassungAnwenden, type AnpassungsMeldung } from "./anpassung";
import ANP_REGELN from "./anpassung/regeln.json";

export const REGELN = {
  /** Jagdaufträge (server/src/jagd.ts): Neuwürfeln der Angebote an der Tafel kostet so viele Jagdmarken (Wunsch des Nutzers 19.12., Startwert vorläufig) */
  jagd: { neuKosten: 2 },
};
/** Werkstatt-Anpassungen der Regeln – Meldungen fürs Server-Log */
export const ANPASSUNG_MELDUNGEN_REGELN: AnpassungsMeldung[] = anpassungAnwenden("regeln", ANP_REGELN, REGELN as unknown as Record<string, unknown>);
