/*
 * Riftmere – Quest G4 „Netze für die Möwenbucht“ (Phase 10), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-10.md. Fischerin Bente Möller in der Möwenbucht: Der Sturm hat die Netze zerrissen.
 * Ein Fischernetz aus Garn knüpfen (Werkbank, Schneiderei 20, Quest-Rezept), fünf Heringe fangen, drei in der Räucherhütte räuchern.
 * Die Räucherhütte ist frei (Schalter raeucherhuette_frei – während der Quest und danach).
 *
 * Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html): „Suppe für die Altstadt“ (kielmund_suppe_fuer_die_altstadt, #174) ist hier aufgegangen und ist der zweite Teil:
 * Bente nimmt die Räucherheringe (heringe_geben, früher die Abgabe von G4) und schickt dich zu Schwester Maren am Tempel in Kielmund, die am Festtag die Armen speist.
 * Das löst die versteckte Abhängigkeit: Die Suppe brauchte die Räucherhütte, die erst diese Quest freigibt.
 * Reihenfolge der Schritte: die alten G4-Schritte vorn, dann heringe_geben, dann die aus „Suppe“ (IDs dort heringe/raeuchern → kai_heringe/suppe_raeuchern, weil G4 sie schon hat).
 * Der Questmotor rechnet alte Stände nach Position um (shared/quest_umbau.ts, #307). Lohn und Questpunkte sind die Summe beider.
 * Wer „Suppe“ schon fertig hatte, schließt die Quest direkt bei Bente ab (Folge mit wenn: speisung erledigt).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Inhalte Phase 9/10, 9c0d16bd und e7f482af). Liste: doku/quests/g-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { G1 } from "./quest_g1";
import { MOEWENBUCHT } from "./quest_g_orte";
import { MAREN, WIEBKE_HERING, TEMPEL_PLATZ, KESSEL, RAEUCHER, KAI_FANG, tschuess } from "./quest_kielmund";

export const G4 = "kueste_netze_fuer_die_moewenbucht";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };

const { buch } = questInhalt(G4);
export const QUEST_G4: QuestDef = {
  id: G4, ...buch,
  geber: "bente", abgabe: "maren",
  figuren: [{ id: "bente", name: "Bente Möller", modell: "npcfrau3d", x: MOEWENBUCHT.fischerin[0], y: MOEWENBUCHT.fischerin[1], blick: [0, 1] }, MAREN, WIEBKE_HERING],
  ...questAblauf(G4),
  objekte: [
    { id: "ks_speisung", name: "Tische vor dem Tempel", x: TEMPEL_PLATZ[0], y: TEMPEL_PLATZ[1], modell: "stelle", tat: "benutzen", tatText: "Die Speisung bereiten", weit: 3,
      braucht: { wenn: { anzahl: { g: "fischsuppe", min: 2 } }, text: "Dafür brauchst du zwei Fischsuppen und fünf Räucherheringe." },
      nehmen: [{ g: "fischsuppe", n: 2 }, { g: "raeucherhering", n: 5 }],
      text: "Du stellst die Töpfe auf die Tische. Es dauert keine Minute, bis die ersten kommen – Kinder zuerst, dann die Alten, dann ein Matrose, der so tut, als wäre er nur zufällig da.",
      schon: "Die Tische sind gedeckt.", sonst: [{ wenn: NEU, text: "Leere Tische vor dem Tempel." }, { wenn: FERTIG, text: "Die Tische sind abgeräumt. Es riecht noch nach Rauch und Suppe." },
        { wenn: { offen: ["heringe_geben"] }, text: "Leere Tische vor dem Tempel." }] },
  ],
  sperren: { herstellen: { fischernetz: [{ wenn: { phase: ["neu", "fertig"] }, text: "Ein Fischernetz knüpfst du für Bente in der Möwenbucht." }, { wenn: { erledigt: ["netz_geben"] }, text: "Bente hat ihr Netz schon." }] } },
  schalter: { raeucherhuette_frei: [LAEUFT, FERTIG] },
  punkte: 2,
  /* Questprüfung 09.12. (#307): „kielmund_suppe_fuer_die_altstadt“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war */
  nimmtAuf: [{ id: "kielmund_suppe_fuer_die_altstadt", punkte: 1, schritte: [{ alt: "fischmarkt", neu: "fischmarkt" }, { alt: "heringe", neu: "kai_heringe", anzahl: 3 }, { alt: "bente", neu: "bente" }, { alt: "suppe", neu: "suppe", anzahl: 2 }, { alt: "raeuchern", neu: "suppe_raeuchern", anzahl: 5 }, { alt: "speisung", neu: "speisung" }] }],
  belohnungAlt: { berufe: { fischen: 1500, kochen: 1500, schneiderei: 800 }, splitter: 250 },
};
