/*
 * Riftmere – Quest H3 „Tiefer als erlaubt“ (Phase 11, Hochlande), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Grundlage: doku/konzepte/phase-11.md (Block H, #161). Steiger Wendel am Erzberg: Drei Bergleute haben tiefer gegraben, als die Vögte erlaubten.
 * Dann gab der Stollen nach. Unten im Bergwerk (Unterwelt hochlande_bergwerk) drei morsche Stempel durch neue Grubenstempel ersetzen (Holzkunst 45, Werkbank),
 * das Geröll vor dem tiefen Stollen wegräumen (Bergbau 50), die drei Verschütteten mit Heiltränken versorgen; an der Bruchstelle eine Erzprobe, die leuchtet.
 * QUER: Mutter Hedda im Rabenmoor erkennt Splitterlicht in der Probe – das, was unten geweckt wurde (Haken für H4 und später die Rissgrube).
 * Lohn: Bergbau 3.000, Holzkunst 2.000 XP, 600 Splitter, 2 Questpunkte; Schalter urkammer_offen (die Tür zur Urkammer mit dem Ureisen, shared/bosse.ts TUEREN).
 * Bausteine (Systeme 8f50070c, shared/hochlande.ts): Grubenstempel (Rezept an der Werkbank, Holzkunst 45, 1 Kernbaumstamm), leuchtende Erzprobe.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Option, Rede } from "./questbau";
import { WENDEL, HEDDA, BERGWERK } from "./quest_h_orte";
import { H_QUESTS, H_SCHALTER } from "./hochlande";
import { H1 } from "./quest_h1";

export const H3 = H_QUESTS.h3;
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const STEMPEL = ["stempel_1", "stempel_2", "stempel_3"];
const LEUTE_FIG: QuestFigur[] = [
  { id: "jost", name: "Hauer Tilo", modell: "npc.bergmann2", x: BERGWERK.verschuettet[0][0], y: BERGWERK.verschuettet[0][1], blick: [0, -1], sichtbar: { phase: ["laeuft"], offen: ["jost"] } },
  { id: "marthe", name: "Hauerin Marthe", modell: "npc.bergfrau", x: BERGWERK.verschuettet[1][0], y: BERGWERK.verschuettet[1][1], blick: [-1, 0], sichtbar: { phase: ["laeuft"], offen: ["marthe"] } },
  { id: "pit", name: "Lehrhauer Pit", modell: "npc.bergmann", x: BERGWERK.verschuettet[2][0], y: BERGWERK.verschuettet[2][1], blick: [0, -1], sichtbar: { phase: ["laeuft"], offen: ["pit"] } },
];

const { buch } = questInhalt(H3);
export const QUEST_H3: QuestDef = {
  id: H3, ...buch,
  geber: "wendel",
  figuren: [WENDEL, HEDDA, ...LEUTE_FIG],
  ...questAblauf(H3),
  objekte: [
    ...STEMPEL.map((id, i) => ({ id: "h3_" + id, name: "Morscher Stempel", x: BERGWERK.stempel[i][0], y: BERGWERK.stempel[i][1], modell: "stelle", tat: "benutzen" as const, tatText: "Den Stempel ersetzen", weit: 2.5,
      braucht: { wenn: { hat: "grubenstempel" }, text: "Der Stempel knackt, wenn du ihn ansiehst. Ohne einen neuen Grubenstempel fasst du ihn besser nicht an." },
      nehmen: [{ g: "grubenstempel" }],
      text: "Du keilst den neuen Stempel unter die Kappe und schlägst den alten heraus. Staub rieselt. Dann ist es still ({n:stempel}).",
      schon: "Der neue Stempel trägt.", sonst: [{ wenn: NEU, text: "Ein Stempel, grau und weich wie Brot. Er trägt noch. Fragt sich, wie lange." }, { wenn: FERTIG, text: "Der neue Stempel trägt." }] })),
    { id: "h3_geroell", name: "Geröll vor dem tiefen Stollen", x: BERGWERK.geroell[0], y: BERGWERK.geroell[1], modell: "stelle", tat: "benutzen", tatText: "Das Geröll wegräumen", weit: 3,
      braucht: { wenn: { skill: { k: "bergbau", min: 50 } }, text: "Wer hier falsch hackt, holt den Rest der Decke herunter. Das braucht einen erfahrenen Bergmann (Bergbau 50)." },
      text: "Stein für Stein, Brocken für Brocken. Dann ein Loch, durch das ein Mensch passt. Von drinnen ruft jemand: „Licht! Da ist Licht!“",
      schon: "Der tiefe Stollen ist frei.", sonst: [{ wenn: NEU, text: "Geröll, bis an die Decke. Dahinter geht es tiefer." }, { wenn: FERTIG, text: "Der tiefe Stollen ist frei." },
        { wenn: { offen: STEMPEL }, text: "Erst die Stempel. Wenn hier die Decke nachgibt, bist du der Nächste, den man ausgräbt." }] },
    { id: "h3_ader", name: "Bruchstelle", x: BERGWERK.ader[0], y: BERGWERK.ader[1], modell: "stelle", tat: "untersuchen", tatText: "Eine Probe nehmen", weit: 2.5,
      geben: [{ g: "erzprobe_leuchtend" }],
      text: "Das Gestein ist warm. Du schlägst ein Stück heraus; es leuchtet in deiner Hand weiter, grün und still wie ein Glühwurm.",
      schon: "Die Probe hast du.", sonst: [{ wenn: NEU, text: "Grünes Licht im Gestein. Hier hat jemand zu tief gegraben." }, { wenn: FERTIG, text: "Das Leuchten ist schwächer geworden. Oder du hast dich daran gewöhnt." },
        { wenn: { offen: ["geroell"] }, text: "Dahinter liegt Geröll." }] },
  ],
  sperren: { herstellen: {
    grubenstempel: [{ wenn: NEU, text: "Grubenstempel macht man nur für den Stollen. Frag den Steiger am Erzberg." }, { wenn: { ...LAEUFT, erledigt: STEMPEL }, text: "Die Stempel stehen alle." }],
  } },
  /* der eingestürzte Stollen vor der Urkammer: Tür bergwerk_stollen (shared/bosse.ts) und Sperre der Welt – beide Schalter, bis #162 sich auf einen geeinigt hat */
  schalter: { [H_SCHALTER.stollen]: FERTIG, bergwerk_stollen_frei: FERTIG },
  punkte: 2,
};
