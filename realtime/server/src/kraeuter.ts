/*
 * Riftmere Echtzeit – Kräuter pflücken (Kräuterkunde, Phase 5c #133; shared/kraeuter.ts). Gemeinsamer Sammel-Kern (sammeln.ts):
 *   · Fundstelle antippen, mit der Hand (A5, KANON „Kräuter mit der Hand“: ohne Sichel), alle 3 Ticks ein Griff; Erfolg → ein Kraut und XP, mit 25 % dazu 5–15 Splitter.
 *   · Tau: manchmal (12 %) glitzern die Blätter; wer binnen 1,5 s antippt, bekommt zwei Kräuter und 50 % mehr XP.
 *   · Danach ist die Stelle mit der Chance „fall“ abgeerntet (für alle), bis das Kraut nachwächst.
 * Jedes Kraut meldet der Quest { art: "sammeln", ziel: <Kraut> } (z. B. „wegerich“ für „Miras Rezeptbuch“).
 */
import { HANDWERK_QUEST } from "./handwerk";
import { KRAEUTER, KRAUTSTELLEN, krautstelle, krautSchalter, BERUF_KRAEUTER, KRAUT_TAKT_MS, KRAUT_WEIT, TAU_CHANCE, TAU_MS } from "../../shared/kraeuter";
import { sammelBeruf } from "./sammeln";

const K = sammelBeruf({
  beruf: BERUF_KRAEUTER, t: "kraut", liste: "kraeuter", arten: KRAEUTER, ziel: krautstelle, werkzeuge: [], env: "KRAUT", ohneWerkzeug: true, /* A5: mit der Hand */
  erlaubt: (nutzer, z) => { const S = krautSchalter(z.id); return S && !HANDWERK_QUEST.schalter(nutzer, S.schalter) ? S.text : null; }, /* Kräuterhof: erst mit kraeuterhof_beete */
  taktMs: KRAUT_TAKT_MS, weit: KRAUT_WEIT, momentChance: TAU_CHANCE, momentMs: TAU_MS, tatErtrag: "ernte", tatMoment: "tau", grundLeer: "leer",
  texte: { gast: "Kräuter sammeln geht mit Konto (Menü → Anmelden).", unbekannt: "Hier wächst nichts.", nah: "Geh näher an die Pflanze.", ohneWerkzeug: "",
    werkzeugLevel: () => "", weg: (a) => `Hier ist schon aller ${a.name} gepflückt. Er wächst bald nach.`,
    level: (a) => `Für ${a.name} brauchst du Kräuterkunde ${a.level}.` },
});
export const krautEinrichten = K.einrichten, krautStart = K.start, krautStop = K.stop, krautTau = K.moment, krautTakt = K.takt, krautWeg = K.weg, abgeschnittene = K.erschoepfte, krautZuruecksetzen = K.zuruecksetzen;
export { KRAUTSTELLEN };
