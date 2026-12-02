/*
 * Riftmere – Jagdaufträge der Wacht (Etappe 1, 14.12.): Figuren und Texte an den drei Jagdtafeln. Nur Daten; Systeme liefert die Schnittstelle
 * (Tafel antippen → drei Aufträge zur Wahl → Abschluss oder Abbruch) und bindet diese Texte ein. Bis dahin liest sie niemand.
 * Lore: Seit die Wacht zerfallen ist, schützt niemand mehr die Wege. Was von ihr übrig ist, hängt Jagdaufträge für Wanderer aus.
 * Drei Tafeln, drei Jagdmeisterinnen (Vorschlag Quests, 02.12.) – jede mit eigener Stimme:
 *  – Waldmark: Runa Eschwald, jung, eifrig, glaubt noch an die Wacht.
 *  – Graufurt: Kaja Hornfeld, Fährtenleserin, knapp, spöttisch, nennt jedes Tier beim Namen.
 *  – Grauwacht: Thora Brenner, alt, letzte Jägerin der Burgwacht, müde, aber nicht fertig.
 * Platzhalter in den Texten (setzt die Schnittstelle ein): {auftrag} = Name des Auftrags (z. B. „Fünf Wölfe am Kreuzwald“), {lohn} = Lohn in Worten,
 * {n} / {m} = erlegt / verlangt, {gegner} = Gegnerart in der Mehrzahl (z. B. „Wölfe“), {kosten} = Preis für einen neuen Auftrag (z. B. „5 Jagdmarken“).
 * Vorgabe des Nutzers (02.12.): Wer schon einen Auftrag hat und die Tafel antippt, wird angesprochen – neuer Auftrag gegen Jagdmarken (mit Rückfrage),
 * weiter jagen, oder nach einer Stunde ohne genug Marken: Auftrag kostenlos abgeben. Kein XP-Bonus beim Abschluss, sondern 1,5-fache XP während der Jagd.
 */

/** Was eine Jagdmeisterin sagt (je Liste eine Zeile zufällig oder der Reihe nach; Sprechblase oder Dialogfenster) */
export interface JagdTexte {
  /** beim Ansprechen, wenn kein Auftrag läuft */ gruss: string[];
  /** einmalig beim ersten Gespräch, dann über „Wie funktioniert das?“: die Bedienung in zwei, drei Sätzen */ erklaerung: string[];
  /** eine Zeile über die Wacht (Lore, über „Wer seid ihr?“) */ wacht: string[];
  /** wenn ein Auftrag dieser Tafel läuft */ laeuft: string[];
  /** beim Abgeben eines erfüllten Auftrags */ abschluss: string[];
  /** beim Abbrechen eines Auftrags */ abbruch: string[];
  /** wenn die Tafel gerade leer ist / alle Aufträge vergeben sind */ leer: string[];
  /** Tafel angetippt, obwohl schon ein Auftrag läuft: die Jagdmeisterin spricht an ({auftrag}, {n}, {m}, {gegner}) */ schonAuftrag: string[];
  /** Antworten darauf (Knöpfe) */ antworten: { neu: string; weiter: string; kostenlos: string };
  /** Rückfrage vor dem Tausch gegen Marken ({kosten}) – danach die drei Angebote */ bestaetigen: string[];
  /** nach dem Bezahlen, bevor die drei Angebote erscheinen */ getauscht: string[];
  /** zu wenige Jagdmarken für einen neuen Auftrag (vor Ablauf der Stunde) */ zuWenigMarken: string[];
  /** nach einer Stunde, ohne genug Marken: kostenlos abgegeben */ kostenlosAbgegeben: string[];
}
export interface JagdTafel { /** Kennung der Tafel (Systeme/Welt) */ id: string; ort: string; /** Questfigur der Jagdmeisterin */ figur: { id: string; name: string; modell: string }; texte: JagdTexte }

export const JAGD_TAFELN: JagdTafel[] = [
  {
    id: "jagdtafel_waldmark", ort: "Waldmark",
    figur: { id: "jagdmeisterin_runa", name: "Jagdmeisterin Runa Eschwald", modell: "npc.wanderin" },
    texte: {
      gruss: ["Wanderer! Die Tafel ist frisch behängt. Such dir was aus – die Wege warten nicht.",
        "Schön, dass du da bist. Die Wölfe am Kreuzwald sind wieder frech geworden.",
        "Na, Lust auf ehrliche Arbeit? Die Wacht zahlt. Nicht viel, aber pünktlich."],
      erklaerung: ["Ganz einfach: Tipp die Tafel an, wähl einen von drei Aufträgen. Was dranhängt, ist echt – jemand hat darum gebeten.",
        "Hast du alles erlegt, kommst du zu mir zurück, und ich zahl dich aus. Nur ein Auftrag auf einmal, sonst verliert man den Überblick.",
        "Gefällt dir einer nicht mehr, gib ihn ab. Kein Groll. Dann hängt ihn eben ein anderer.", "Und das Beste: Solange du für die Wacht jagst, lernst du anderthalbmal so schnell."],
      wacht: ["Früher ritt die Wacht jeden Morgen die Straßen ab. Heute hängen wir Zettel an ein Brett und hoffen, dass jemand wie du vorbeikommt. Es ist nicht dasselbe. Aber es ist etwas."],
      laeuft: ["„{auftrag}“ – noch nicht erledigt, oder? Dann los, ich halt dir den Platz frei.",
        "Ich seh's dir an: noch nicht fertig. Die Tafel läuft dir nicht weg."],
      abschluss: ["Geschafft! Der Weg ist wieder ein bisschen sicherer. Hier, {lohn} – von der Wacht, mit Dank.",
        "Ich trag's ins Buch ein: erledigt, von dir. Und das hier gehört dir: {lohn}."],
      abbruch: ["Schon gut. Nicht jede Jagd ist deine. Ich häng den Zettel wieder an.",
        "Abgegeben ist besser als vergessen. Such dir was anderes aus."],
      leer: ["Die Tafel ist leer – ausnahmsweise. Komm später wieder, dann hängt Neues dran."],
      schonAuftrag: ["Halt, du jagst doch schon: „{auftrag}“ – {n} von {m} {gegner}. Willst du wirklich was Neues?"],
      antworten: { neu: "Ich will einen neuen Auftrag ({kosten}).", weiter: "Ich jage weiter.", kostenlos: "Ich geb den Auftrag ab – kostenlos." },
      bestaetigen: ["Ein neuer Auftrag kostet {kosten}. Der alte verfällt dann, die erlegten zählen nicht mit. Sicher?"],
      getauscht: ["Abgemacht. Ich streich den alten Zettel. Hier, such dir einen von den dreien aus."],
      zuWenigMarken: ["Dafür fehlen dir die Marken. Jag den alten zu Ende – oder komm in einer Stunde wieder, dann nehm ich ihn dir so ab."],
      kostenlosAbgegeben: ["Schon gut, eine Stunde ist lang genug. Ich nehm ihn dir ab, kostet nichts. Und vergiss nicht: Während der Jagd lernst du anderthalb Mal so schnell – lohnt sich!"],
    },
  },
  {
    id: "jagdtafel_graufurt", ort: "Graufurt",
    figur: { id: "jagdmeisterin_kaja", name: "Jagdmeisterin Kaja Hornfeld", modell: "npc.sennerin" },
    texte: {
      gruss: ["Du riechst nach Straße. Gut. Ich hab Arbeit.",
        "Drei Zettel, drei Fährten. Such dir eine aus, bevor ich's selbst mache.",
        "Die Furt ist ruhig heute. Das heißt nichts."],
      erklaerung: ["Tafel antippen. Einen der drei Aufträge nehmen. Erlegen, was draufsteht. Zurück zu mir.",
        "Einer auf einmal. Wer zwei Fährten folgt, fängt keine.", "Auf der Jagd lernst du anderthalbmal so schnell. Das ist der Lohn, der zählt."],
      wacht: ["Die Wacht? Die Wacht sind jetzt ich, die Hauptfrau und ein Brett mit Nägeln. Wer die Wege schützt, entscheidest du, jedes Mal, wenn du einen Zettel abnimmst."],
      laeuft: ["„{auftrag}“. Steht noch. Ich sehe keine Spuren an deinen Stiefeln.",
        "Zurück, bevor du fertig bist? Die Tiere zählen nicht mit dir."],
      abschluss: ["Sauber. Hier, {lohn}. Ich streich den Zettel durch.",
        "Hab die Spuren gesehen, die du hinterlassen hast. Ordentlich. {lohn}."],
      abbruch: ["Abgegeben. Kein Wort mehr drüber.",
        "Auch eine Entscheidung. Der Zettel hängt wieder."],
      leer: ["Nichts da. Die Tiere sind auch mal müde. Morgen."],
      schonAuftrag: ["Du hast schon einen: „{auftrag}“. {n} von {m} {gegner}. Und jetzt?"],
      antworten: { neu: "Einen neuen ({kosten}).", weiter: "Weiter jagen.", kostenlos: "Abgeben. Kostenlos." },
      bestaetigen: ["{kosten}. Der alte ist dann weg, mit allem, was du schon erlegt hast. Ja oder nein?"],
      getauscht: ["Bezahlt. Drei neue Fährten. Nimm eine."],
      zuWenigMarken: ["Zu wenig Marken. Jag fertig. Oder warte eine Stunde, dann reden wir."],
      kostenlosAbgegeben: ["Eine Stunde. Reicht. Gib her, kostet nichts. Merk dir: Auf der Jagd lernst du anderthalbmal so schnell. Nutz das."],
    },
  },
  {
    id: "jagdtafel_grauwacht", ort: "Grauwacht",
    figur: { id: "jagdmeisterin_thora", name: "Jagdmeisterin Thora Brenner", modell: "npc.bergfrau" },
    texte: {
      gruss: ["Setz dich nicht, wir haben keine Stühle mehr. Aber Aufträge, die haben wir.",
        "Noch einer, der nach Grauwacht findet. Gut. Die Heide braucht Leute.",
        "Ich war Jägerin der Burgwacht, als hier noch Fahnen hingen. Heute häng ich Zettel."],
      erklaerung: ["Die Tafel neben mir: antippen, einen von drei Aufträgen wählen. Was draufsteht, jagst du. Dann kommst du zu mir, und die Wacht zahlt.",
        "Immer nur einer zur Zeit. Und wenn dir einer über den Kopf wächst: abgeben ist keine Schande. Sterben schon.", "Und solange du für die Wacht jagst, lernst du anderthalbmal so viel. Das war schon immer so."],
      wacht: ["Fünfhundert Mann hatte die Wacht, als ich jung war. Sie ritten bis ans Meer. Jetzt bin ich die Wacht, wenn's um Wölfe geht. Und du, wenn du den Zettel nimmst."],
      laeuft: ["„{auftrag}“. Ich warte. Ich bin gut im Warten, das hab ich gelernt.",
        "Noch nicht fertig? Die Heide ist groß. Lass dir Zeit, aber nicht zu viel."],
      abschluss: ["Erledigt. So hat die Wacht das früher gemacht: einer nach dem anderen, bis die Wege frei sind. Hier, {lohn}.",
        "Gut gejagt. Die Abtei wird ruhiger schlafen. {lohn}, mit dem Dank einer alten Frau."],
      abbruch: ["Abgegeben. Lieber ein leerer Zettel als ein leeres Grab.",
        "Schon recht. Ich häng ihn zurück. Komm wieder, wenn du bereit bist."],
      leer: ["Heute nichts. Selbst die Heide hält manchmal still. Komm morgen wieder."],
      schonAuftrag: ["Langsam. Du trägst schon einen Zettel: „{auftrag}“, {n} von {m} {gegner}. Was willst du?"],
      antworten: { neu: "Ich möchte einen neuen Auftrag ({kosten}).", weiter: "Ich jage weiter.", kostenlos: "Ich gebe den Auftrag ab, ohne Kosten." },
      bestaetigen: ["Ein neuer kostet {kosten}, und der alte ist verloren, samt der Beute, die du schon gezählt hast. Willst du das?"],
      getauscht: ["So sei es. Der alte Zettel brennt im Ofen. Hier sind drei neue."],
      zuWenigMarken: ["Die Wacht ist arm, aber nicht dumm: Ohne Marken kein neuer Zettel. Jag zu Ende, oder komm in einer Stunde wieder."],
      kostenlosAbgegeben: ["Eine Stunde gewartet – das ist Geduld, und Geduld bezahlt die Wacht. Ich nehm ihn dir ab. Und denk dran: Solange du jagst, lernst du anderthalbmal so viel wie sonst."],
    },
  },
];
