/*
 * Mythara – Quest 03 „Der Säbel des Waldgottes“ (Nordwald, 25.11.2026): Einführung in die Berufe. Der Förster Hartwig schickt den Spieler
 * den Baum des Waldgottes fällen (Holzfällerei), den Waldstein abbauen (Bergbau), ihn an der Esse schmelzen und am Amboss mit dem Holz
 * zum Waldsäbel schmieden (Schmieden). Jeder Schritt gibt die XP seines Berufs; der Lohn ist der Säbel selbst (shared/gegenstaende.ts waldsaebel).
 * Nebenbei erzählt der Förster, was die Splitter sind: Scherben, die Wesen verändern und stärker machen – nicht besser.
 *
 * Seit 26.11.2026 eine Datei des Quest-Baukastens (shared/questbau.ts): nur Daten, kein eigener Code. Stand wie bisher „auftrag_N“
 * (Bit 1 Holz, 2 Erz, 4 Barren, 8 Säbel) – gespeicherte Stände gelten unverändert.
 */
import { questAblauf } from "./quest_ablauf";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, Folge } from "./questbau";

export const Q3 = "nordwald_waldsaebel";
const F = "Förster Hartwig";
const NEU: Bed = { phase: ["neu"] }, LAEUFT: Bed = { phase: ["laeuft"] }, FERTIG: Bed = { phase: ["fertig"] };

const { buch } = questInhalt(Q3);
export const QUEST3: QuestDef = {
  id: Q3, ...buch, geber: "foerster",
  punkte: 1,
  figuren: [{ id: "foerster", name: F, modell: "npc.foerster", x: 6362.5, y: 6452.5, blick: [0, 1] }],
  ...questAblauf(Q3),
  /* Baum und Waldstein (Sammeln) und Esse/Amboss (Schmieden): nur mit dem Auftrag, jeweils solange der Schritt noch offen ist */
  sperren: {
    sammeln: {
      waldgott: [{ wenn: FERTIG, text: "Der Baum hat dir gegeben, was du brauchtest. Die Adern unter der Rinde leuchten ruhig." },
        { wenn: NEU, text: "Ein uralter Baum, an dem kein Splitter haftet. Ohne Erlaubnis des Försters legst du hier kein Beil an – Förster Hartwig steht gleich südöstlich am Weg." },
        { wenn: { erledigt: ["holz"] }, text: "Du hast schon einen Ast vom Baum des Waldgottes – mehr braucht es nicht." },
        { wenn: { hat: "holz_waldgott" }, text: "Du hast schon einen Ast vom Baum des Waldgottes – mehr braucht es nicht." }],
      waldstein: [{ wenn: FERTIG, text: "Der Waldstein liegt still da. Du hast dein Stück schon bekommen." },
        { wenn: NEU, text: "Ein grünlicher Fels, an dem kein Splitter haftet. Förster Hartwig, gleich südwestlich am Weg, weiß mehr darüber." },
        { wenn: { erledigt: ["erz"] }, text: "Du hast schon ein Stück Waldstein – mehr braucht es nicht." },
        { wenn: { hat: "erz_waldstein" }, text: "Du hast schon ein Stück Waldstein – mehr braucht es nicht." }],
    },
    herstellen: {
      barren_waldstein: [{ wenn: { phase: ["neu", "fertig"] }, text: "Das kannst du nur im Auftrag von Förster Hartwig herstellen." }, { wenn: { erledigt: ["barren"] }, text: "Den Waldstein hast du schon geschmolzen." }],
      waldsaebel: [{ wenn: { phase: ["neu", "fertig"] }, text: "Das kannst du nur im Auftrag von Förster Hartwig herstellen." }, { wenn: { erledigt: ["saebel"] }, text: "Den Waldsäbel hast du schon geschmiedet." }],
    },
  },
};
