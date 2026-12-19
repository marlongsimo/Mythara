/*
 * Riftmere – Quest B4 „Das rote Banner“ (Phase 4, erster Boss), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/quests/2-hinter-der-sperre.pdf (Seite 7–8), doku/konzepte/phase-4.md. Othmar Rehn (Weidenhain), Gesa Brandt (wartet an der Hütte).
 * Einstieg und Wachstube (Schläger, Armbrustschützen), Schlüsselbund (bedingte Beute), Kartentisch (Angriffsplan auf Weidenhain), Truhe im Beutelager
 * (Silberleuchter aus B3), Versammlungshalle (zwei Wellen), Kammer des Anführers als Instanz: Hauptmann Rotmantel, Brief mit Rabensiegel, das rote Banner.
 * Lohn: je 1.000 XP Stärke, Geschick, Defense, 500 LP-XP, 500 Splitter, eine seltene Waffe nach Wahl (Schwert, Zweihänder, Kurzbogen, Stab), 1 Questpunkt.
 * Die Wahl: heute vier Abschluss-Antworten, jede gibt eine andere Waffe (geben beim Abschluss). Nach der Regel „Belohnung zur Auswahl“ (Kanon 27.11.) soll die Wahl ins
 * Abschlussfenster (Bild, Werte, Rückfrage) – sobald der Baukasten ein Wahl-Feld hat (Issue). Die nicht gewählten Waffen verkauft Othmar danach für 1.000 Splitter. Das rote Banner nimmt man in der Kammer selbst mit.
 *
 * Im Spiel (shared/quests.ts). Als Entwurf wartete die Quest auf Issue #16 (Boss-Baukasten, Instanz, Tür mit Schlüssel, Ereignis für die Wellen, Gegenstände)
 * Othmar spricht in Quest 1, B3 und B4 (Figur in mehreren Quests, questbau.figurQuest, #48). Liste: doku/quests/b3-b4-bausteine.md.
 * Rotmantel (Kanon 27.11.): In der Quest kämpfst du immer allein, gegen eine schwächere, gut machbare Fassung (Instanz). Nach der Quest gibt es die stärkere Fassung öffentlich oder als eigene Instanz.
 * Orte: Issue #21 (Welt, 81778e67): Unterschlupf (Ursprung 10240 | 9600), Kammer rotmantel_kammer (Ursprung 10432 | 9600).
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, Folge } from "./questbau";
import { B3 } from "./quest_b3";

export const B4 = "westmark_das_rote_banner";
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const HUETTE: [number, number] = [6299.5, 6586.5], KARTE: [number, number] = [10273, 9631.5], TRUHE: [number, number] = [10273, 9658.6];
const HALLE: [number, number] = [10302, 9632], KAMMER: [number, number] = [10448, 9615.5], BANNER: [number, number] = [10450.5, 9606.5];

const { buch } = questInhalt(B4);
export const QUEST_B4: QuestDef = {
  id: B4, ...buch,
  geber: "othmar",
  figuren: [
    { id: "othmar", name: "Othmar Rehn", modell: "npc.alter_bauer", x: 6451.5, y: 6688.5, blick: [0, -1] },
    { id: "gesa_huette", name: "Gesa Brandt", modell: "stadtwache3d", x: HUETTE[0], y: HUETTE[1], blick: [1, 0] },
  ],
  ...questAblauf(B4),
  objekte: [
    { id: "b4_karte", name: "Kartentisch", x: KARTE[0], y: KARTE[1], modell: "stelle", tat: "untersuchen", weit: 2.5,
      text: "Eine Karte der Westmark, der Steinweg rot markiert. Daneben Weidenhain, dick rot angekreuzt. Darunter in krakeliger Schrift: „In drei Tagen. Alles, was trägt.“",
      schon: "Weidenhain, rot angekreuzt. In drei Tagen.", sonst: [{ wenn: NEU, text: "Auf dem Tisch liegt eine Karte der Westmark." }, { wenn: FERTIG, text: "Die Karte ist nutzlos geworden. Das Kreuz bei Weidenhain bleibt ein Kreuz auf Papier." }] },
    { id: "b4_truhe", name: "Truhe im Beutelager", x: TRUHE[0], y: TRUHE[1], modell: "stelle", tat: "benutzen", tatText: "Die Truhe öffnen", weit: 2.5,
      geben: [{ g: "silberleuchter" }],
      text: "Münzen, Stoffballen aus Graufurt – und zwei silberne Kerzenleuchter, eingewickelt in Sackleinen. Die aus Gisberts Karrenbrief. Othmar wird sie zurückhaben wollen.",
      schon: "Die Truhe ist leer bis auf Stoff und Staub.", sonst: [{ wenn: NEU, text: "Eine Truhe voller Beute. Sie gehört nicht dir." }, { wenn: FERTIG, text: "Die Truhe ist leer." }] },
    { id: "b4_banner", name: "Das rote Banner", x: BANNER[0], y: BANNER[1], modell: "stelle", tat: "aufheben", tatText: "Das Banner abnehmen", weit: 3,
      geben: [{ g: "rotes_banner" }],
      text: "Du reißt das Banner von der Wand. Schwerer roter Stoff, an den Rändern verbrannt. Darunter, in die Wand geritzt: ein Rabe.",
      schon: "Das Banner hast du schon.", sonst: [{ wenn: NEU, text: "Ein rotes Banner hängt hinter dem Thron." }, { wenn: { offen: ["rotmantel"] }, text: "Erst Rotmantel. Das Banner läuft nicht weg." }] },
  ],
  /* Schlüsselbund und Rabenbrief nur, solange sie fehlen (Rolle Spiel: Schlüsselbund vom Wachstubenführer, Rabenbrief garantiert von Rotmantel in der Quest-Instanz) */
  beute: { b4_schluessel: { erledigt: ["gesa"], offen: ["schluessel"] }, b4_rabenbrief: { erledigt: ["halle"], offen: ["brief"] } },
  /* Die Tür zum Beutelager ist je Spieler offen mit dem Schlüssel (oder danach); die Kammer ist für die Quest eine Instanz, danach Rotmantel öffentlich */
  schalter: { beutelager_offen: [FERTIG, { erledigt: ["schluessel"] }], rotmantel_instanz: LAEUFT, rotmantel_oeffentlich: FERTIG, rotmantel_kammer_offen: [FERTIG, { erledigt: ["halle"] }],
    /* die Halle ist für die Quest eine eigene Kopie mit zwei Wellen (shared/bosse.ts), solange der Schritt offen ist */ unterschlupf_halle: { phase: ["laeuft"], erledigt: ["schluessel"], offen: ["halle"] } },
  punkte: 1,
};
