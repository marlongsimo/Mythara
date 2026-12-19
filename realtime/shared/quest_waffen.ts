/*
 * Riftmere – zwei Waffen-Quests der mittleren Stufe (Ausgabe 1, App-Start), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Wunsch des Nutzers: Fernkampf und Magie bekommen, wie der Nahkampf mit dem Waldsäbel (Q3), je eine Quest-Waffe. Freigegeben 27.11. (Kurzfassung der Rolle Quests):
 * Stufe 30, je 2 Questpunkte, Waffe knapp unter episch (35), +15 % gegen eine Gegnerfamilie, nicht tauschbar.
 *  – „Hartwigs Eibenbogen“ (Fernkampf): Förster Hartwig · ein Eibenstamm vom Waldweg · eine Bogensehne an der Werkbank · QUER Mutter Hedda tauscht Rabenfedern gegen Moorglöckchen ·
 *    Hartwig baut den Bogen · drei Treffer an der Zielscheibe der Waldmark. Lohn-Waffe eibenbogen_hartwig (Fernkampf 30, fernAngriff 27, fernStaerke 29, +15 % gegen Wildtiere).
 *  – „Der Stab der Linde“ (Magie): Agnes an der Linde · den Zweig der Linde nehmen · drei Irrlichter im Rabenmoor (Splitterbinden 20) · QUER Mira Kräuterlieb bindet den Zweig mit einem Heiltrank ·
 *    am Bindestein weihen · drei Treffer mit Magie an der Zielscheibe. Lohn-Waffe lindenstab (Magie 30, genau 14, magieStaerke 158, +15 % gegen Untote und Rabenorden).
 * Die Waffe bekommt man vor den Probeschüssen (Folge.geben) – geschossen wird mit ihr; der Abschluss bucht XP, Splitter und Questpunkte.
 * Neu (Integration): Gegenstände eibenbogen_hartwig, lindenstab (Werte oben, Modelle Mondlangbogen bzw. Hirtenstab, Bild von Figuren); Gegnerfamilien „wild“ und „untot“ in config.ts (familie, wie „wald“).
 */
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed, QuestFigur, Voraussetzung, Option } from "./questbau";
import { A1 } from "./quest_a1";
/* Questprüfung 09.12.: Bogen und Stab enden mit Treffern an der Zielscheibe – die steht erst nach „Sehnen für den Wachturm“ */
const ZIELSCHEIBE: Voraussetzung = { text: "„Sehnen für den Wachturm“ abgeschlossen", wenn: { quest: { id: A1, phase: ["fertig"] } } };

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const tschuess = (zeile: string): Option => ({ id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: [zeile] } }] });
const HELD25: Voraussetzung = { text: "Heldenlevel 25", wenn: { heldenlevel: 25 } };

/* ───── Figuren (gleich wie in den anderen Quests) ───── */
const HARTWIG: QuestFigur = { id: "foerster", name: "Förster Hartwig", modell: "npc.foerster", x: 6362.5, y: 6452.5, blick: [0, 1] };   /* quest03.ts, S8 */
const HEDDA: QuestFigur = { id: "hedda", name: "Mutter Hedda", modell: "npc.hedda", x: 6289.4, y: 6677.4, blick: [1, 0] };            /* C2, H3 */
const AGNES: QuestFigur = { id: "agnes", name: "Agnes", modell: "npc.agnes", x: 6450.5, y: 6681.6, blick: [1, -1] };                 /* B1, S7 */
const MIRA: QuestFigur = { id: "mira", name: "Mira Kräuterlieb", modell: "npc.kraeuterfrau", x: 6456, y: 6441, blick: [0, -1] };      /* Mira, Einsiedler */

/* ───── Stellen ───── */
const EIBE: Feld = [6498.5, 6525.5];                 /* eibe_1 am Waldweg */
const SCHEIBEN: Feld = [6434.5, 6461];               /* Zielscheiben der Waldmark (A1) */
const LINDE_ZWEIG: Feld = [6451.5, 6677.5];          /* an der alten Linde in Weidenhain */
const BINDESTEIN: Feld = [6453.2, 6679.4];           /* Bindestein an der Linde (B1) */
const IRRLICHTER: Feld = [6372, 6669.5];             /* Irrlichter im Rabenmoor (irr_1–5) */

/* ══════════════ „Hartwigs Eibenbogen“ ══════════════ */
export const WAFFE_BOGEN = "nordwald_hartwigs_eibenbogen";
const quest_eibenbogenDaten = questInhalt(WAFFE_BOGEN);
export const QUEST_EIBENBOGEN: QuestDef = {
  id: WAFFE_BOGEN, ...quest_eibenbogenDaten.buch,
  geber: "foerster",
  figuren: [HARTWIG, HEDDA],
  voraussetzungen: [HELD25, ZIELSCHEIBE, { text: "Fernkampf 30", wenn: { skill: { k: "fernkampf", min: 30 } } }],
  schritte: [
    { id: "eibe", ...quest_eibenbogenDaten.schritte["eibe"], ereignis: { art: "sammeln", ziel: "eibe" }, wo: EIBE },
    { id: "sehne", ...quest_eibenbogenDaten.schritte["sehne"], ereignis: { art: "herstellen", rezept: "bogensehne" }, wo: "werkbank" },
    { id: "federn", ...quest_eibenbogenDaten.schritte["federn"], ereignis: { art: "antwort" }, bei: "hedda" },
    { id: "bauen", ...quest_eibenbogenDaten.schritte["bauen"], ereignis: { art: "antwort" }, nach: ["eibe", "sehne", "federn"], bei: "foerster" },
    { id: "schiessen", ...quest_eibenbogenDaten.schritte["schiessen"], ereignis: { art: "treffen", ziel: "zielscheibe", waffe: "fern" }, anzahl: 3, nach: ["bauen"], wo: SCHEIBEN },
  ],
  /* Hartwig: Förster, ruhig, spricht über den Wald wie über einen alten Freund. Hedda: tauscht nie umsonst. */
  dialoge: {
    foerster: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Dreißig Jahre hat er gehalten. Gestern ist die Sehne gerissen, und das Holz gleich mit.",
          "Ich bin zu alt, um einen neuen zu schnitzen und ihn auch noch zu schießen. Aber du – du hast die Hand dafür."], antworten: ["annehmen", "spaeter"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Drei Treffer? Ich hab's gehört. Der Wald hört so etwas."], antworten: ["fertig"] },
        { wenn: { ...LAEUFT, erledigt: ["bauen"] }, zeilen: ["Jetzt schieß. Drüben bei den Scheiben in der Waldmark. Dreimal ins Holz, dann gehört er dir."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["eibe", "sehne", "federn"], offen: ["bauen"] }, zeilen: ["Eibe, Sehne und Federn. …Gib her."], antworten: ["bauen", "tschuess"] },
        { wenn: LAEUFT, zeilen: ["Eibe vom Waldweg, eine Sehne aus Flachs, Rabenfedern von Hedda. Dann bau ich ihn."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Er liegt dir gut in der Hand. Pass auf ihn auf – er war mein bester Freund im Wald."], antworten: ["tschuess"] },
        { zeilen: ["Der Wald ist ruhig heute. Ruhig ist gut."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich helfe dir, einen neuen zu bauen. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Eibe brauche ich – am Waldweg steht eine, gerade gewachsen.",
          "Eine Sehne aus Flachs, an der Werkbank gedreht. Und Federn. Rabenfedern, die besten hat Mutter Hedda im Rabenmoor. Sie will dafür Moorglöckchen, wenn ich sie kenne."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Der Bogen wartet. Er hat Zeit. Ich auch."] } }] },
        { id: "bauen", text: "Eibe, Sehne und Rabenfedern.", wenn: { hat: "stamm_eibe" }, folge: [{ f: { erledige: ["bauen"], nehmen: [{ g: "stamm_eibe" }, { g: "bogensehne" }, { g: "rabenfedern" }],
          geben: [{ g: "eibenbogen_hartwig", name: "Hartwigs Eibenbogen" }],
          zeilen: ["Hartwig setzt sich auf den Baumstumpf vor seiner Hütte. Er schnitzt, biegt, wärmt das Holz über dem Feuer. Die Sonne wandert, er merkt es nicht.",
          "Dann spannt er die Sehne. Der Bogen singt, als er ihn loslässt.", "Hier. Er gehört dir – wenn du triffst. Drüben in der Waldmark stehen die Scheiben."] } }] },
        { id: "fertig", text: "Drei Treffer. Er schießt, wohin ich ziele.", folge: [{ f: { abschluss: true, zeilen: ["Hartwig nickt langsam und lächelt in seinen Bart.",
          "Dann ist er deiner. Nimm ihn mit, wo das Wild wohnt. Wölfe, Bären, Hyänen – sie werden ihn fürchten lernen."] } }] },
        tschuess("Der Wald hört dich."),
      ],
    },
    hedda: {
      reden: [
        { wenn: { ...LAEUFT, offen: ["federn"], anzahl: { g: "moorgloeckchen", min: 2 } }, zeilen: ["Kind. Du riechst nach Moorglöckchen. Was willst du dafür?"], antworten: ["federn_tauschen", "tschuess"] },
        { wenn: { ...LAEUFT, offen: ["federn"] }, zeilen: ["Rabenfedern? Für Hartwig? …Zwei Moorglöckchen. Sonst nichts."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["federn"] }, zeilen: ["Grüß den alten Förster. Und sag ihm, er schuldet mir noch einen Hasen."], antworten: ["tschuess"] },
        { zeilen: ["Kind. Setz dich nicht auf den Kessel."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "federn_tauschen", text: "Zwei Moorglöckchen gegen Rabenfedern – für Hartwigs Bogen.", wenn: { anzahl: { g: "moorgloeckchen", min: 2 } }, folge: [{ f: { erledige: ["federn"],
          nehmen: [{ g: "moorgloeckchen", n: 2 }], geben: [{ g: "rabenfedern", name: "Rabenfedern" }],
          zeilen: ["Hedda zieht aus einem Sack ein Bündel schwarzer Federn. „Von den Akoluthen. Die brauchen sie nicht mehr.“", "„Für Hartwig. Der Alte schießt noch besser als er redet.“"] } }] },
        tschuess("Geh, Kind."),
      ],
    },
  },
  punkte: 2,
};

/* ══════════════ „Der Stab der Linde“ ══════════════ */
export const WAFFE_STAB = "weidenhain_der_stab_der_linde";
const quest_lindenstabDaten = questInhalt(WAFFE_STAB);
export const QUEST_LINDENSTAB: QuestDef = {
  id: WAFFE_STAB, ...quest_lindenstabDaten.buch,
  geber: "agnes",
  figuren: [AGNES, MIRA],
  voraussetzungen: [HELD25, ZIELSCHEIBE, { text: "Magie 30", wenn: { skill: { k: "magie", min: 30 } } }, { text: "Splitterbinden 20", wenn: { skill: { k: "splitterbinden", min: 20 } } }],
  schritte: [
    { id: "zweig", ...quest_lindenstabDaten.schritte["zweig"], ereignis: { art: "objekt", id: "ws_zweig" }, wo: LINDE_ZWEIG },
    { id: "lichter", ...quest_lindenstabDaten.schritte["lichter"], ereignis: { art: "sammeln", ziel: "irrlicht" }, anzahl: 3, wo: IRRLICHTER },
    { id: "mira", ...quest_lindenstabDaten.schritte["mira"], ereignis: { art: "antwort" }, nach: ["zweig"], bei: "mira" },
    { id: "weihen", ...quest_lindenstabDaten.schritte["weihen"], ereignis: { art: "objekt", id: "ws_bindestein" }, nach: ["lichter", "mira"], wo: BINDESTEIN },
    { id: "zaubern", ...quest_lindenstabDaten.schritte["zaubern"], ereignis: { art: "treffen", ziel: "zielscheibe", waffe: "magie" }, anzahl: 3, nach: ["weihen"], wo: SCHEIBEN },
  ],
  objekte: [
    { id: "ws_zweig", name: "Leuchtender Zweig", x: LINDE_ZWEIG[0], y: LINDE_ZWEIG[1], modell: "stelle", tat: "benutzen", tatText: "Den Zweig nehmen", weit: 2.5,
      text: "Der Zweig löst sich ohne einen Laut, als hätte er gewartet. In deiner Hand leuchtet er weiter – schwach, wie eine Kerze im Wind.", schon: "Den Zweig hast du.",
      sonst: [{ wenn: NEU, text: "Ein Zweig, der leise leuchtet. Agnes sieht dich an. Lieber nicht." }, { wenn: FERTIG, text: "Wo der Zweig war, treibt die Linde schon neu aus." }] },
    { id: "ws_bindestein", name: "Bindestein an der Linde", x: BINDESTEIN[0], y: BINDESTEIN[1], modell: "stelle", tat: "benutzen", tatText: "Den Stab weihen", weit: 3,
      braucht: { wenn: { anzahl: { g: "seelenlicht", min: 3 } }, text: "Der Zweig braucht Licht – drei Seelenlichter, eingefangen aus den Irrlichtern." },
      nehmen: [{ g: "seelenlicht", n: 3 }], geben: [{ g: "lindenstab" }],
      text: "Du legst den Zweig auf den Stein und lässt die Lichter frei. Sie kreisen, sinken, verschwinden im Holz. Als du den Stab aufhebst, ist er warm – und schwerer, als er aussieht.",
      schon: "Der Stab ist geweiht.", sonst: [{ wenn: NEU, text: "Der Bindestein an der Linde." }, { wenn: FERTIG, text: "Der Bindestein an der Linde." }, { wenn: { offen: ["mira"] }, text: "Der Zweig ist noch nicht gebunden. Er würde brechen." }] },
  ],
  /* Agnes: Hüterin der Linde, ernst, spricht leise. Mira: herzlich, praktisch. */
  dialoge: {
    agnes: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Siehst du den Zweig? Er leuchtet, seit der Bindestein wieder brennt.",
          "Wer Splitter binden kann, kann ihn tragen. Aber er muss gebunden werden, geweiht und gefüttert. Willst du?"], antworten: ["annehmen", "spaeter"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Ich habe es gespürt. Dreimal. Wie Wellen auf dem Wasser."], antworten: ["fertig"] },
        { wenn: { ...LAEUFT, erledigt: ["weihen"] }, zeilen: ["Jetzt zeig, was er kann. An den Scheiben in der Waldmark. Dreimal."], antworten: ["tschuess"] },
        { wenn: LAEUFT, zeilen: ["Den Zweig, drei Irrlichter aus dem Moor, Miras Sud. Dann der Stein."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Die Linde treibt neu aus. Sie hat dir den Zweig gern gegeben."], antworten: ["tschuess"] },
        { zeilen: ["Die Linde hört zu. Sprich leise."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich trage den Stab. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Nimm den Zweig – vorsichtig.",
          "Er braucht Licht: drei Irrlichter aus dem Rabenmoor. Und Mira in der Waldmark muss ihn binden, sonst bricht er.", "Dann leg alles auf den Bindestein hier. Er weiß, was zu tun ist."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Der Zweig wartet. Die Linde hat Geduld."] } }] },
        { id: "fertig", text: "Dreimal getroffen. Der Stab gehorcht.", folge: [{ f: { abschluss: true, zeilen: ["Agnes legt die Hand auf den Stab, dann auf die Linde.",
          "Dann gehört er dir. Was nicht leben sollte – Wiedergänger, die Raben des Ordens –, wird ihn spüren. Trag ihn gut."] } }] },
        tschuess("Die Linde hört dich."),
      ],
    },
    mira: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["zweig"], offen: ["mira"], hat: "heiltrank" }, zeilen: ["Oh! Ein Zweig von der Linde? Der leuchtet ja! Gib her, bevor er bricht."], antworten: ["binden", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["zweig"], offen: ["mira"] }, zeilen: ["Zum Binden brauch ich einen Heiltrank. Den koch ich zum Sud ein. Hast du einen?"], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["mira"] }, zeilen: ["Der hält jetzt. Und riecht nach Ringelblume. Das macht nichts."], antworten: ["tschuess"] },
        { zeilen: ["Na, brauchst du was aus dem Kessel?"], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "binden", text: "Agnes sagt, du kannst ihn binden. Hier ist ein Heiltrank für den Sud.", wenn: { hat: "heiltrank" }, folge: [{ f: { erledige: ["mira"], nehmen: [{ g: "heiltrank" }],
          zeilen: ["Mira kocht den Trank ein, bis er zäh wird wie Honig. Dann streicht sie ihn auf den Zweig und wickelt ihn mit Bast.", "So. Der bricht nicht mehr. Bring ihn Agnes zum Stein."] } }] },
        tschuess("Pass auf dich auf, ja?"),
      ],
    },
  },
  punkte: 2,
};
