/*
 * Riftmere – Quest C3 „Der Oberste Rabenpriester“ (Phase 6, Raben-Trilogie Teil 3), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/3-raben-trilogie.pdf (Seite 7–8), doku/konzepte/phase-6.md. Mutter Hedda gibt den Auftrag, Bertold Krähe den Lohn.
 * QUER: Heddas Moorwasser muss erst am Bindestein an der Linde in Weidenhain geweiht werden (Wegstein), sonst trübt es das Becken nicht.
 * Abstieg durch die Gruft, Federgänge, Kerkerschlüssel vom Kerkermeister, die vier Käfige (Liske und die anderen folgen bis zur Treppe), Heddas Moorwasser
 * ins Splitterbecken (dann heilt sich der Oberste nicht), der Oberste Rabenpriester im Thronsaal (Instanz), Liske bei Hedda, Fest im Langhaus.
 * Lohn: Rabenpanzer (Set komplett), je 1.000 XP Geschick, Stärke, Defense, 1.000 Splitter, 2 Questpunkte.
 * Boss-Regel (#116): Im Thronsaal kämpfst du in der Quest allein gegen eine schwächere Fassung (Schalter rabenpriester_thronsaal, Eintritt mit einem Federsiegel –
 * Hedda gibt eines mit), danach die stärkere öffentlich oder als eigene Instanz (rabenpriester_danach). Das Becken trübt der Schalter becken_getruebt.
 * Danach: Wegstein-Ziel „Aschenwerth“, Bindestein am gereinigten Becken (Schalter bindestein_becken).
 *
 * Im Spiel (shared/quests.ts) seit 27.11. (Kerkermeister, Moorwasser 364c6523). Stellen: rabengrund (Ursprung 10560 | 9600), rabengrund_thronsaal (10752 | 9600).
 * Liste: doku/quests/c-bausteine.md.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";
import { C2 } from "./quest_c2";

export const C3 = "rabengrund_der_oberste";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const HEDDA: [number, number] = [6289.4, 6677.4], LISKE: [number, number] = [6291.5, 6679.5], BERTOLD: [number, number] = [6320, 6697], GRUFT: [number, number] = [6188, 6726.6];
/** Rabengrund: Kerker 85 | 16, Splitterbecken 92 | 67,2, Tor zum Thronsaal 115 | 62 · Thronsaal Mitte 16 | 16 */
const LINDE: [number, number] = [6453.2, 6679.4], KERKER: [number, number] = [10645, 9616], BECKEN: [number, number] = [10652, 9667.2], THRON: [number, number] = [10768, 9616];

const { buch } = questInhalt(C3);
export const QUEST_C3: QuestDef = {
  id: C3, ...buch,
  geber: "hedda", abgabe: "bertold",
  figuren: [
    { id: "hedda", name: "Mutter Hedda", modell: "npc.hedda", x: HEDDA[0], y: HEDDA[1], blick: [1, 0] },
    { id: "liske", name: "Liske", modell: "npc.liske", x: LISKE[0], y: LISKE[1], blick: [-1, 0] },
    { id: "bertold", name: "Bertold Krähe", modell: "npc.bertold", x: BERTOLD[0], y: BERTOLD[1], blick: [0, 1] },
  ],
  ...questAblauf(C3),
  objekte: [
    { id: "c3_linde", name: "Bindestein an der Linde", x: LINDE[0], y: LINDE[1], modell: "stelle", tat: "benutzen", tatText: "Das Moorwasser weihen", weit: 3,
      braucht: { wenn: { hat: "moorwasser" }, text: "Der Bindestein zwischen den Wurzeln der Linde. Hedda hat gesagt, du sollst ihr Moorwasser hierher bringen." },
      nehmen: [{ g: "moorwasser" }], geben: [{ g: "moorwasser_geweiht" }],
      text: "Du hältst die Phiole an den Stein. Das braune Wasser wird klar, dann golden, als hätte die Linde hineingeatmet. Agnes nickt dir von ihrer Bank aus zu.",
      schon: "Dein Moorwasser ist geweiht.", sonst: [{ wenn: NEU, text: "Der Bindestein zwischen den Wurzeln der Linde." }, { wenn: FERTIG, text: "Der Bindestein zwischen den Wurzeln der Linde." }] },
    { id: "c3_kaefige", name: "Käfige", x: KERKER[0], y: KERKER[1], modell: "stelle", tat: "benutzen", tatText: "Die Käfige aufschließen", weit: 3,
      braucht: { wenn: { hat: "kerkerschluessel" }, text: "Vier Käfige, schwere Schlösser. Ohne den Schlüssel des Kerkermeisters geht keiner auf." }, nehmen: [{ g: "kerkerschluessel" }],
      text: "Ein Schloss nach dem anderen. Ebbos Bruder, zwei Fremde, die nicht wissen, welcher Tag ist – und ein Mädchen mit Ivos Augen. „Liske?“ Sie nickt. Sie folgen dir zur Treppe.",
      schon: "Die Käfige stehen offen und leer.", sonst: [{ wenn: NEU, text: "Vier Käfige an der Wand." }, { wenn: FERTIG, text: "Die Käfige stehen offen und leer." }] },
    { id: "c3_becken", name: "Splitterbecken", x: BECKEN[0], y: BECKEN[1], modell: "stelle", tat: "benutzen", tatText: "Das Moorwasser hineingießen", weit: 3,
      braucht: { wenn: { hat: "moorwasser_geweiht" }, text: "Das Becken ist voll von etwas, das wie Wasser aussieht und wie Splitter leuchtet. Ohne geweihtes Moorwasser trübst du es nicht." },
      nehmen: [{ g: "moorwasser_geweiht" }],
      text: "Das braune Moorwasser zieht in Schlieren durch das Leuchten. Das Becken wird trüb, das Licht matt. Irgendwo hinter dem Tor schreit etwas.",
      schon: "Das Becken ist trüb.", sonst: [{ wenn: NEU, text: "Das Becken ist voll von etwas, das wie Wasser aussieht und wie Splitter leuchtet." }, { wenn: FERTIG, text: "Das Becken ist klar. Darüber schwebt ein stilles Licht." }] },
  ],
  /* Kerkerschlüssel: vom Kerkermeister, solange er fehlt (Rolle Spiel: chance 100) */
  beute: { c3_kerkerschluessel: { erledigt: ["abstieg"], offen: ["schluessel"] } },
  /* Thronsaal (shared/bosse.ts): in der Quest allein und schwächer, sobald Käfige und Becken erledigt sind; danach öffentlich oder eigene Instanz */
  schalter: { rabenpriester_thronsaal: { phase: ["laeuft"], erledigt: ["kaefige", "becken"], offen: ["oberster"] }, becken_getruebt: [{ erledigt: ["becken"] }, FERTIG],
    bindestein_becken: FERTIG, rabenpriester_danach: FERTIG },
  punkte: 2,
};
