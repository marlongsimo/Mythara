/*
 * Riftmere – Jagdaufträge der Wacht (Etappe 1, 14.12.): Figuren und Texte an den drei Jagdtafeln. Nur Daten; Systeme liefert die Schnittstelle
 * (Tafel antippen → drei Aufträge zur Wahl → Abschluss oder Abbruch) und bindet diese Texte ein. Bis dahin liest sie niemand.
 * Lore: Seit die Wacht zerfallen ist, schützt niemand mehr die Wege. Was von ihr übrig ist, hängt Jagdaufträge für Wanderer aus.
 * Drei Tafeln, drei Jagdmeisterinnen (freigegeben, KANON 02.12.) – jede mit eigener Stimme:
 *  – Weidenhain (Einstieg): Runa Eschwald, jung, eifrig, glaubt noch an die Wacht.
 *  – Grauwacht (Mitte): Thora Brenner, alt, letzte Jägerin der Burgwacht, müde, aber nicht fertig.
 *  – Glutbrunn (spät): Kaja Hornfeld, Fährtenleserin in der Wüste, knapp und trocken.
 * Die Tafeln selbst (Stellen) stehen in Systemes shared/jagd.ts (JAGD_TAFELN); hier nur, was die Jagdmeisterinnen sagen.
 * Platzhalter (Systeme, Nachricht {t:"jagd", dialog, auftrag:{name, soll, ist}, kosten, …}): {gegner} = auftrag.name, {n} = ist, {m} = soll, {kosten} = kosten (z. B. „5 Jagdmarken“),
 * {lohn} = Lohn in Worten. Welches Feld gilt: schonAuftrag bei offenem Auftrag; zuWenigMarken bei genug=false und abbruchFrei=false;
 * kostenlosAbgegeben bei abbruchFrei=true; getauscht nach {t:"jagd", tat:"tauschen"}.
 * Vorgabe des Nutzers (02.12.): Wer schon einen Auftrag hat und die Tafel antippt, wird angesprochen – neuer Auftrag gegen Jagdmarken (mit Rückfrage),
 * weiter jagen, oder nach einer Stunde ohne genug Marken: Auftrag kostenlos abgeben. Kein XP-Bonus beim Abschluss, sondern 1,5-fache XP während der Jagd.
 */

import { etappeIrgendwo } from "./etappen";
import type { QuestDef, Bed, QuestFigur } from "./questbau";
import { Q1 } from "./quest01";
import { ETAPPE1_AN } from "./etappe1";

/** Was eine Jagdmeisterin sagt (je Liste eine Zeile zufällig oder der Reihe nach; Sprechblase oder Dialogfenster) */
export interface JagdTexte {
  /** beim Ansprechen, wenn kein Auftrag läuft */ gruss: string[];
  /** einmalig beim ersten Gespräch, dann über „Wie funktioniert das?“: die Bedienung in zwei, drei Sätzen */ erklaerung: string[];
  /** eine Zeile über die Wacht (Lore, über „Wer seid ihr?“) */ wacht: string[];
  /** wenn ein Auftrag dieser Tafel läuft */ laeuft: string[];
  /** beim Abgeben eines erfüllten Auftrags */ abschluss: string[];
  /** beim Abbrechen eines Auftrags */ abbruch: string[];
  /** wenn die Tafel gerade leer ist / alle Aufträge vergeben sind */ leer: string[];
  /** Tafel angetippt, obwohl schon ein Auftrag läuft: die Jagdmeisterin spricht an ({n}, {m}, {gegner}) */ schonAuftrag: string[];
  /** Antworten darauf (Knöpfe) */ antworten: { neu: string; weiter: string; kostenlos: string };
  /** Rückfrage vor dem Tausch gegen Marken ({kosten}) – danach die drei Angebote */ bestaetigen: string[];
  /** nach dem Bezahlen, bevor die drei Angebote erscheinen */ getauscht: string[];
  /** zu wenige Jagdmarken für einen neuen Auftrag (vor Ablauf der Stunde) */ zuWenigMarken: string[];
  /** nach einer Stunde, ohne genug Marken: kostenlos abgegeben */ kostenlosAbgegeben: string[];
}
export interface Jagdmeisterin { /** Kennung der Tafel (Systeme: shared/jagd.ts JAGD_TAFELN) */ tafel: string; ort: string; /** Questfigur der Jagdmeisterin; platz = Weltfeld neben der Tafel (Welt 02.12.) */ figur: { id: string; name: string; modell: string; platz: [number, number] }; texte: JagdTexte }

export const JAGD_MEISTERINNEN: Jagdmeisterin[] = [
  {
    tafel: "jagdtafel_weidenhain", ort: "Weidenhain",
    figur: { id: "jagdmeisterin_runa", name: "Jagdmeisterin Runa Eschwald", modell: "npc.runa", platz: [6458.5, 6690.5] /* Tafel 6460.5 | 6690.5 */ },
    texte: {
      gruss: ["Wanderer! Die Tafel ist frisch behängt. Such dir was aus – die Wege warten nicht.",
        "Schön, dass du da bist. Aus dem Rabenmoor kommt wieder allerhand herüber, und die Mühle braucht ruhige Wege.",
        "Na, Lust auf ehrliche Arbeit? Die Wacht zahlt. Nicht viel, aber pünktlich."],
      erklaerung: ["Ganz einfach: Tritt an die Tafel und wähl einen von drei Aufträgen. Was dranhängt, ist echt – jemand hat darum gebeten.",
        "Hast du alles erlegt, kommst du zu mir zurück, und ich zahl dich aus. Nur ein Auftrag auf einmal, sonst verliert man den Überblick.",
        "Gefällt dir einer nicht mehr, gib ihn ab. Kein Groll. Dann hängt ihn eben ein anderer.", "Und das Beste: Solange du für die Wacht jagst, lernst du anderthalbmal so schnell."],
      wacht: ["Früher ritt die Wacht jeden Morgen von Graufurt bis Weidenhain. Heute hängen wir Zettel an ein Brett neben der Mühle und hoffen, dass jemand wie du vorbeikommt. Es ist nicht dasselbe. Aber es ist etwas."],
      laeuft: ["{gegner}, {n} von {m} – noch nicht erledigt, oder? Dann los, ich halt dir den Platz frei.",
        "Ich seh's dir an: noch nicht fertig. Die Tafel läuft dir nicht weg."],
      abschluss: ["Geschafft! Der Weg ist wieder ein bisschen sicherer. Hier, {lohn} – von der Wacht, mit Dank.",
        "Ich trag's ins Buch ein: erledigt, von dir. Und das hier gehört dir: {lohn}."],
      abbruch: ["Schon gut. Nicht jede Jagd ist deine. Ich häng den Zettel wieder an.",
        "Abgegeben ist besser als vergessen. Such dir was anderes aus."],
      leer: ["Die Tafel ist leer – ausnahmsweise. Komm später wieder, dann hängt Neues dran."],
      schonAuftrag: ["Halt, du jagst doch schon: {n} von {m} {gegner}. Willst du wirklich was Neues?"],
      antworten: { neu: "Ich will einen neuen Auftrag ({kosten}).", weiter: "Ich jage weiter.", kostenlos: "Ich geb den Auftrag ab – kostenlos." },
      bestaetigen: ["Ein neuer Auftrag kostet {kosten}. Der alte verfällt dann, die erlegten zählen nicht mit. Sicher?"],
      getauscht: ["Abgemacht. Ich streich den alten Zettel. Hier, such dir einen von den dreien aus."],
      zuWenigMarken: ["Dafür fehlen dir die Marken. Jag den alten zu Ende – oder komm in einer Stunde wieder, dann nehm ich ihn dir so ab."],
      kostenlosAbgegeben: ["Schon gut, eine Stunde ist lang genug. Ich nehm ihn dir ab, kostet nichts. Und vergiss nicht: Während der Jagd lernst du anderthalb Mal so schnell – lohnt sich!"],
    },
  },
  {
    tafel: "jagdtafel_glutbrunn", ort: "Glutbrunn",
    figur: { id: "jagdmeisterin_kaja", name: "Jagdmeisterin Kaja Hornfeld", modell: "npc.kaja", platz: [7152.5, 6956.5] /* Tafel 7154.5 | 6956.5, Stadtmitte */ },
    texte: {
      gruss: ["Du riechst nach Sand. Gut. Dann bist du schon eine Weile hier draußen. Ich hab Arbeit.",
        "Drei Zettel, drei Fährten. Such dir eine aus, bevor ich's selbst mache.",
        "Der Sand ist ruhig heute. Das heißt nichts – unter ihm wartet immer was."],
      erklaerung: ["An die Tafel treten. Einen der drei Aufträge nehmen. Erlegen, was draufsteht. Zurück zu mir.",
        "Einer auf einmal. Wer zwei Fährten folgt, fängt keine.", "Auf der Jagd lernst du anderthalbmal so schnell. Das ist der Lohn, der zählt."],
      wacht: ["Die Wacht hatte hier unten mal einen Turm am Brunnen. Jetzt hat sie mich, ein Brett mit Nägeln und Fährten im Sand, die der Wind bis Mittag verweht. Wer die Wege schützt, entscheidest du, jedes Mal, wenn du einen Zettel abnimmst."],
      laeuft: ["{gegner}, {n} von {m}. Steht noch. Ich sehe keinen Sand in deinen Stiefeln, der nach Jagd aussieht.",
        "Zurück, bevor du fertig bist? Die Tiere zählen nicht mit dir."],
      abschluss: ["Sauber. Hier, {lohn}. Ich streich den Zettel durch.",
        "Hab deine Fährte im Sand gelesen. Ordentlich. {lohn}."],
      abbruch: ["Abgegeben. Kein Wort mehr drüber.",
        "Auch eine Entscheidung. Der Zettel hängt wieder."],
      leer: ["Nichts da. Bei der Mittagshitze jagt nicht mal der Skorpion. Morgen."],
      schonAuftrag: ["Du hast schon einen: {n} von {m} {gegner}. Und jetzt?"],
      antworten: { neu: "Einen neuen ({kosten}).", weiter: "Weiter jagen.", kostenlos: "Abgeben. Kostenlos." },
      bestaetigen: ["{kosten}. Der alte ist dann weg, mit allem, was du schon erlegt hast. Ja oder nein?"],
      getauscht: ["Bezahlt. Drei neue Fährten. Nimm eine."],
      zuWenigMarken: ["Zu wenig Marken. Jag fertig. Oder warte eine Stunde, dann reden wir."],
      kostenlosAbgegeben: ["Eine Stunde. Reicht. Gib her, kostet nichts. Merk dir: Auf der Jagd lernst du anderthalbmal so schnell. Nutz das."],
    },
  },
  {
    tafel: "jagdtafel_grauwacht", ort: "Grauwacht",
    figur: { id: "jagdmeisterin_thora", name: "Jagdmeisterin Thora Brenner", modell: "npc.thora", platz: [6710.5, 5754.5] /* Tafel 6712.5 | 5754.5, Markt am Brunnen */ },
    texte: {
      gruss: ["Setz dich nicht, wir haben keine Stühle mehr. Aber Aufträge, die haben wir.",
        "Noch einer, der nach Grauwacht findet. Gut. Die Heide braucht Leute.",
        "Ich war Jägerin der Burgwacht, als hier noch Fahnen hingen. Heute häng ich Zettel."],
      erklaerung: ["Die Tafel neben mir: hingehen, einen von drei Aufträgen wählen. Was draufsteht, jagst du. Dann kommst du zu mir, und die Wacht zahlt.",
        "Immer nur einer zur Zeit. Und wenn dir einer über den Kopf wächst: abgeben ist keine Schande. Sterben schon.", "Und solange du für die Wacht jagst, lernst du anderthalbmal so viel. Das war schon immer so."],
      wacht: ["Fünfhundert Mann hatte die Wacht, als ich jung war. Sie ritten bis ans Meer. Jetzt bin ich die Wacht, wenn's um Wölfe geht. Und du, wenn du den Zettel nimmst."],
      laeuft: ["{gegner}, {n} von {m}. Ich warte. Ich bin gut im Warten, das hab ich gelernt.",
        "Noch nicht fertig? Die Heide ist groß. Lass dir Zeit, aber nicht zu viel."],
      abschluss: ["Erledigt. So hat die Wacht das früher gemacht: einer nach dem anderen, bis die Wege frei sind. Hier, {lohn}.",
        "Gut gejagt. Die Abtei wird ruhiger schlafen. {lohn}, mit dem Dank einer alten Frau."],
      abbruch: ["Abgegeben. Lieber ein leerer Zettel als ein leeres Grab.",
        "Schon recht. Ich häng ihn zurück. Komm wieder, wenn du bereit bist."],
      leer: ["Heute nichts. Selbst die Heide hält manchmal still. Komm morgen wieder."],
      schonAuftrag: ["Langsam. Du trägst schon einen Zettel: {n} von {m} {gegner}. Was willst du?"],
      antworten: { neu: "Ich möchte einen neuen Auftrag ({kosten}).", weiter: "Ich jage weiter.", kostenlos: "Ich gebe den Auftrag ab, ohne Kosten." },
      bestaetigen: ["Ein neuer kostet {kosten}, und der alte ist verloren, samt der Beute, die du schon gezählt hast. Willst du das?"],
      getauscht: ["So sei es. Der alte Zettel brennt im Ofen. Hier sind drei neue."],
      zuWenigMarken: ["Die Wacht ist arm, aber nicht dumm: Ohne Marken kein neuer Zettel. Jag zu Ende, oder komm in einer Stunde wieder."],
      kostenlosAbgegeben: ["Eine Stunde gewartet – das ist Geduld, und Geduld bezahlt die Wacht. Ich nehm ihn dir ab. Und denk dran: Solange du jagst, lernst du anderthalbmal so viel wie sonst."],
    },
  },
];

/* ══════════════ Einführungsquest „Für die Wacht“ (freigegeben, Leitstelle 02.12.) ══════════════
 * Runa Eschwald an der Jagdtafel in Weidenhain: einen Jagdauftrag annehmen, ihn erfüllen, zurück zu Runa. 1 QP, Jagdmarken.
 * Ereignisse jagd_angenommen / jagd_fertig meldet der Server (Systeme 3e96007a5); die Jagd hängt am Schalter der Etappe 1. */

/** Runas Platz an der Jagdtafel in Weidenhain (Vorschlag Quests; die Tafel stellt Integration daneben: JAGD_TAFELN jagdtafel_weidenhain) */
export const RUNA_PLATZ: [number, number] = [6458.5, 6690.5];
const RUNA: QuestFigur = { id: "jagdmeisterin_runa", name: "Jagdmeisterin Runa Eschwald", modell: "npc.wanderin", x: RUNA_PLATZ[0], y: RUNA_PLATZ[1], blick: [0, 1] };
const NEU_J: Bed = { phase: ["neu"] }, FERTIG_J: Bed = { phase: ["fertig"] }, LAEUFT_J: Bed = { phase: ["laeuft"] };
export const FUER_DIE_WACHT = "weidenhain_fuer_die_wacht";
/** Ist die Jagd an? Wie shared/jagd.ts jagdAn(): Schalter der Etappe 1, auf dem Server übersteuerbar mit JAGD=an/aus. Ohne Jagd gibt es keine Tafel –
 *  dann steht „Für die Wacht“ nur als Entwurf da und Runa bietet nichts an (Leitstelle 02.12.). */
export const JAGD_JETZT: boolean = (() => { const e = typeof process !== "undefined" && process.env ? process.env.JAGD : undefined; return e === "an" ? true : e === "aus" ? false : etappeIrgendwo(1); })(); /* Etappen je Welt: in irgendeiner Welt an → die Quest ist da (Server); gestartet wird sie nur an der Tafel, und die gibt es nur, wo die Jagd an ist. Browser: questsFuerEtappen() */
export const QUEST_FUER_DIE_WACHT: QuestDef = {
  id: FUER_DIE_WACHT, titel: "Für die Wacht", ort: "Weidenhain · Jagdtafel", start: "Sprich mit Jagdmeisterin Runa Eschwald an der Jagdtafel in Weidenhain.",
  logNeu: "An der Jagdtafel in Weidenhain hängen Zettel der Wacht. Eine junge Jägerin wartet daneben.",
  logAngeboten: "Runa Eschwald in Weidenhain sucht Wanderer, die für die Wacht jagen.",
  logAbgabe: "Dein erster Jagdauftrag ist erfüllt. Sag es Runa Eschwald in Weidenhain.",
  logFertig: "Du jagst jetzt für die Wacht. An den Tafeln in Weidenhain, Grauwacht und Glutbrunn hängen immer neue Aufträge.",
  geber: "jagdmeisterin_runa",
  figuren: [RUNA],
  voraussetzungen: [{ text: "„Die gesperrte Straße“ abgeschlossen", wenn: { quest: { id: Q1, phase: ["fertig"] } } }],
  schritte: [
    { id: "annehmen", text: "An der Jagdtafel einen Auftrag annehmen", ereignis: { art: "jagd_angenommen" }, wo: RUNA_PLATZ,
      log: "Geh an die Jagdtafel neben Runa und wähl einen der drei Aufträge." },
    { id: "jagen", text: "Den Jagdauftrag erfüllen", ereignis: { art: "jagd_fertig" }, nach: ["annehmen"],
      log: "Erlege, was auf deinem Zettel steht. Solange du für die Wacht jagst, lernst du anderthalbmal so schnell." },
  ],
  dialoge: {
    jagdmeisterin_runa: {
      reden: [
        { wenn: { ...NEU_J, voraussetzungen: true }, zeilen: ["Runa winkt dich heran. „Du siehst aus, als könntest du mit einer Waffe umgehen. Hast du einen Moment?“",
          "Seit die Wacht zerfallen ist, schützt niemand mehr die Wege. Was von uns übrig ist, hängt Zettel an diese Tafel – Wölfe hier, Banditen da. Und Wanderer wie du nehmen sie ab."],
          antworten: ["annehmen", "spaeter"] },
        { wenn: NEU_J, zeilen: ["Die Tafel ist für Leute, die schon ein bisschen herumgekommen sind. Komm wieder, wenn die Straße nach Weidenhain frei ist."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT_J, alle: true }, zeilen: ["Geschafft? Lass sehen!"], antworten: ["fertig"] },
        { wenn: { ...LAEUFT_J, erledigt: ["annehmen"] }, zeilen: ["Du hast einen Zettel, gut. Jetzt los – und komm wieder, wenn alles erlegt ist."], antworten: ["tschuess"] },
        { wenn: LAEUFT_J, zeilen: ["Die Tafel steht gleich neben mir. Tritt hin und such dir einen von drei Aufträgen aus."], antworten: ["tschuess"] },
        { wenn: FERTIG_J, zeilen: ["Die Tafel ist frisch behängt. Such dir was aus – die Wege warten nicht."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich jage für die Wacht. (Quest annehmen)", folge: [{ f: { start: true,
          zeilen: ["Wunderbar! Ganz einfach: Tritt an die Tafel und wähl einen von drei Aufträgen. Nur einer auf einmal.",
            "Erleg, was draufsteht, dann zahlt die Wacht – in Splittern und Jagdmarken. Und solange du jagst, lernst du anderthalbmal so schnell."] } }] },
        { id: "spaeter", text: "Vielleicht später.", folge: [{ f: { anbieten: true, zeilen: ["Die Tafel läuft nicht weg. Die Wölfe leider auch nicht."] } }] },
        { id: "fertig", text: "Der Auftrag ist erfüllt.", folge: [{ f: { abschluss: true,
          zeilen: ["Runa trägt deinen Namen ins Buch der Wacht ein, in sauberer, großer Schrift.", "Damit bist du einer von uns. Nicht in Rüstung, nicht mit Fahne – aber einer von uns.",
            "In Grauwacht steht Thora, in Glutbrunn Kaja. Sag ihnen, Runa schickt dich."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Augen auf am Wegrand!"] } }] },
      ],
    },
  },
  glueckwunsch: "Willkommen bei der Wacht! Die Wege sind ein bisschen sicherer – wegen dir.",
  belohnungText: "Belohnung: 10 Jagdmarken, 100 Splitter",
  belohnung: { jagdmarken: 10, splitter: 100 },
  punkte: 1,
};
