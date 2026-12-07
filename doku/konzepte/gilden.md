# Gilden statt Gruppen

Konzept-Entwurf, Stand 07.12.2026. **Nichts davon ist gebaut, nichts ist live.** Gebaut wird frühestens nach dem 14.12. (Pause laut Stand), und wie jede Etappe zuerst nur in der Admin-Welt zum Testen.

Grundlage: `doku/KANON.md`, `doku/STAND.md`, der heutige Gruppen- und Freundescode (siehe „Was es heute gibt“).

## Kurzfassung

Eine **Gilde** ist ein fester Zusammenschluss von Spielern mit eigenem Namen, Wappen, eigener Halle und eigenem Chat. Anders als eine Gruppe löst sie sich nicht auf, wenn man ausloggt. Sie ist der Ort, an dem man Leute findet, mit denen man regelmäßig spielt.

Der Nutzen ist **Gemeinschaft und Bequemlichkeit, keine Stärke.** Eine Gilde macht dich nicht stärker im Kampf. Sie macht das Spiel lebendiger: gemeinsamer Chat, gemeinsame Ziele, eine Halle mit Kiste und Teleport, Wochenaufträge, Ruhm in der Bestenliste. Das passt zu „nichts ist zu kaufen, nichts gibt einen Vorsprung“.

Gilden **ersetzen die Gruppe** als Einheit fürs gemeinsame Spielen. Wer zusammen in eine Instanz will, lädt aus der Gildenliste (oder der Freundesliste) ein. Es gibt keinen zweiten Begriff „Trupp“.

## Was es heute gibt

- **Gruppen** gibt es nur im Kampagnenmodus: ein Anführer gründet sie, andere treten mit einem Code aus sechs Buchstaben bei, höchstens 3 Personen, nur im Arbeitsspeicher des Servers (`realtime/server/src/index.ts`). In der offenen Welt gibt es keine echte Gruppe. Der Chatkanal „Gruppe“ hängt am Wartebereich dieser Kampagnen-Gruppe (`welt.ts`, Chat).
- **Freunde** gibt es dauerhaft in Supabase (`rpg_friendships`, Migrationen 003, 028, 047; Funktion `rpg_freunde_von`). Daran hängen Flüstern, Teleport zum Freund und Handel (Nähe: ein Feld).
- **Bosse** merken sich ihre Kopie je Raum und Konto, im Code steht „später: Gruppe“ (`bosse.ts`).
- Das Endgame-Konzept sieht **Gruppen-Instanzen (2–4)** und den Raid (fest 4 Spieler) vor, noch nicht gebaut.
- Das **Rote Banner** (Einzigartiges aus Rotmantel, 1/150) ist als Zierde markiert, „später Haus/Gildenhalle“ (`beute.md`).
- **Zunfthäuser** (Berufe, ab Stufe 60) und die Hauptstädte Steinhag und Kielmund gibt es bzw. sind freigegeben.
- **Wortfilter** (`wortfilter.ts`), **Gerätesperre** (ein Konto, ein Gerät), **Gäste** ohne Konto (kein Chat, keine Freunde), **Welten** (Riftmere 1, Riftmere Admin) mit eigenem Zustand je Welt.

Für Gilden ist die Freundes-Grundlage nützlich, die Kampagnen-Gruppe nicht. Sie bleibt im Kampagnenmodus, wie sie ist, und wird dort nicht angefasst.

## Name und Abgrenzung

- **Gilde** = Gemeinschaft von Spielern. **Zunft** bleibt der Name der Berufs-Zunfthäuser (Bergmannszunft, Fischerzunft …). Beides nicht vermischen. Eine Gilde kann ihre Mitglieder aus allen Zünften haben.
- In der Welt von Riftmere: Nach dem Zerfall der Wacht haben sich Freie, Händler und Wanderer **zu Gilden zusammengetan**, um Wege, Hallen und Vorräte zu teilen. So passt es zu den Fraktionen (Wacht, Grenzlandbund, Rabenorden, die Freien …), ohne sie zu ersetzen.

## Ablauf

### Gründen
- Gründer sind Spieler mit **Konto** (Gäste nicht), ab einer Mindeststufe (Vorschlag: Heldenlevel 20) und gegen eine **Gründungsgebühr in Splitter** (Vorschlag: 2.000, Balance prüft).
- Dazu eine kurze **Gründungs-Quest**: Man holt in Steinhag oder Kielmund bei der Gildenmeisterin eine Urkunde, braucht dafür zwei Unterschriften von anderen Spielern (damit keine Einmann-Gilden für nichts entstehen). Vorschlag, kein Muss.
- Gewählt werden: **Name** (3–20 Zeichen, Wortfilter, in der Welt einmalig), **Kürzel** (3 Buchstaben, erscheint in eckigen Klammern am Spielernamen), **Wappen** aus Bausteinen (Form, Farbe, Zeichen), kein freies Bild hochladen.
- Gleiche Schreibweisen und Verwechslungen (große/kleine Buchstaben, Leerzeichen) zählen als derselbe Name.

### Beitreten
- **Einladung** durch einen Offizier oder Anführer an einen Spieler in der Nähe oder per Namen. Der Eingeladene bekommt die Anfrage im Chat (wie bei Handel), antippen öffnet die Frage.
- **Bewerbung** an einer Gildentafel in der Halle oder per Namen. Offiziere nehmen an.
- Pro Konto und Welt **höchstens eine Gilde**. Beitritt und Austritt sind jederzeit frei. Nach dem Austritt **24 Stunden Wartezeit** für den nächsten Beitritt (gegen Gilden-Hopping).

### Ränge
Drei Ränge reichen: **Anführer**, **Offizier**, **Mitglied**. Anführer kann Ränge vergeben, Offiziere einladen und entlassen, Mitglieder nutzen alles andere. Wer 30 Tage nicht online war und Anführer ist, gibt die Führung automatisch an den ältesten Offizier ab (kein Gilden-Leichenfeld).

### Größe
Start **bis 20 Mitglieder**, mit Gildenstufe bis **50**. Bei höchstens 150 Spielern je Welt (heutige Grenze) ist das groß genug, ohne dass eine Gilde die Welt dominiert.

### Auflösen
Der Anführer kann auflösen, oder die Gilde verfällt nach 60 Tagen ohne Mitglied online. Der Gildeninhalt (Kiste) geht vorher zurück an den Anführer per Hinweis in der Bank, nichts geht stillschweigend verloren.

## Nutzen und Zweck

Warum sollte man in eine Gilde? Vier Gründe, alle ohne Werte-Bonus:

1. **Leute finden und beisammen bleiben.** Gildenchat, Online-Liste (wer ist wo), Teleport zum Mitglied (nutzt die vorhandene Freunde-Teleport-Regel mit zufälliger Ankunft).
2. **Gemeinsam etwas erreichen.** Die Gilde sammelt **Ruhm** (aus Aufträgen und Bossen), davon steigt die Gildenstufe, und mit der Stufe wächst die Halle.
3. **Erleichtern, was sonst lästig ist.** Gildenkiste zum Tauschen untereinander, eine eigene Bank-Truhe in der Halle (ohne Wege durch halb Riftmere), Teleport zur Halle.
4. **Zeigen, wer man ist.** Wappen, Kürzel, Banner, Ruhmeswand, Platz in der Gilden-Bestenliste.

**Bewusst nicht dabei:** Kampfwerte-Boni, schnelleres Leveln, exklusive Ausrüstung. Wer allein spielt, verliert nichts. Das hält das Spiel fair und die Balance einfach.

## Elemente, die Gilden ins Spiel bringen

### 1. Gildenhalle (Herzstück)
Ein eigener Innenraum, betreten über das **Gildentor** in Steinhag oder Kielmund (später weitere Städte). Beim Gründen ist die Halle klein (ein Raum), mit der Gildenstufe kommen Räume hinzu.
- **Gildentafel** (Aufträge, Bewerbungen, Ankündigung)
- **Gildenkiste** (gemeinsam, mit Verlauf, wer was genommen hat)
- **Gildenbank-Schalter** (eigene Bank des Spielers, wie überall, nur nah)
- **Banner:** das **Rote Banner** aus Rotmantel wird hier erstmals gebraucht: ein Prestige-Stück für die Wand, erscheint nur für die Halle, keine Kampfwerte.
- **Ruhmeswand:** wer will, trägt seine Meister-Zeichen (Skill 100) ein. Freiwillig.
- Mögliche Stufen: Kellerlager, Trophäenraum, Werkraum (Schmiede/Küche/Werkbank, ersetzt aber nicht die Zunfthäuser ab Stufe 60).

### 2. Gildenchat und Anzeige
- Eigener Chatkanal „Gilde“ (heute gibt es „öffentlich“, „Gruppe“, Flüstern).
- Kürzel am Namen, Wappen in der Spielerliste.
- Meldungen: „X ist beigetreten“, „Y hat Rotmantel besiegt“ (nur wenn der Spieler es zulässt, siehe Datenschutz).

### 3. Gildenaufträge und Ruhm
- **Wochenauftrag** der Gilde: ein gemeinsames Ziel, z. B. 200 Fische, 50 Erz, 10 Wegelagerer, ein Boss. Jeder trägt bei, der Fortschritt steht an der Tafel.
- Belohnung: **Ruhm** und eine kleine Beute, die jeder Mitwirkende bekommt (Splitter, Material, Zierde). Keine Wertesteigerung.
- Aufträge nutzen die bestehenden Zähler (Jagd, Sammeln, Berufe, Bosszähler aus Migration 050). Das ist der günstigste Ausbau, weil die Daten schon da sind.
- Nach 5–10 Wochen eine **Gildenreise**: Sonderquest über mehrere Regionen (passt zu „Quests über Regionsgrenzen“).

### 4. Gemeinsame Bosse und Instanzen
- Einladung in eine Instanz aus der **Gildenliste**: bis 4 Spieler (passt zum Endgame-Konzept 2–4 und fest 4 im Raid).
- Der Boss-Schlüssel (`bosse.ts`, „Konto, später: Gruppe“) bekommt statt der Gruppe den **Trupp der Einladung**. Die Gilde ist die Quelle der Einladungen, nicht der Schlüssel selbst.
- Die **Gilden-Ruhm-Bosse** (ein, zwei Gruppen-Bosse mit Mechanik „nur gemeinsam zu schaffen“, aus `boss-regeln.md`) sind Zusatz für später.
- Ohne Gilde geht es trotzdem: Freunde kann man ebenfalls einladen (siehe offene Fragen).

### 5. Gildenhandel und Teilen
- In der Halle: **Tausch mit Gildenmitglied** ohne Weg zum Handelskontor, aber nur Dinge, die handelbar sind (geladene Waffen bleiben nicht handelbar).
- **Keine** Gebühren, **keine** Kaufgrenze, so wie im Kontor. Der Verlauf in der Gildenkiste verhindert Streit.

### 6. Bestenliste der Gilden
- Neben Skill-Bestenlisten (je Skill die besten 50) eine Liste der **Gilden nach Ruhm**. Opt-out gilt wie bei der Bestenliste: wer nicht erscheinen will, erscheint nicht (nur der Gildenname, keine Spielernamen).

### 7. Gildenzeichen und Look
- Kürzel, Wappen, Gildenfarbe. Am Helden als **Banner über der Schulter** oder Umhangstickerei (optional, rein Zierde, kann je Spieler ausgeblendet werden, spart auch Rechenzeit am Handy).

## Einbindung in bestehende Systeme

| System | Wie Gilden andocken |
|---|---|
| **Konto** | Spieler mit Konto, keine Gäste. Gerätesperre bleibt: ein Konto spielt auf einem Gerät, die Gilde sieht „online“ je Konto. |
| **Freunde** | Bleiben bestehen und sind unabhängig. Gildenmitglied zu sein macht nicht automatisch zum Freund (Sicht, Teleport, Flüstern bleiben Sache der Freundschaft). Einladung in die Gilde darf nur an Spieler gehen, die nicht blockiert haben. |
| **Chat** | Neuer Kanal „Gilde“ in `welt.ts`. Der bestehende Kanal „Gruppe“ bleibt für die Kampagnen-Gruppe. |
| **Welten** | Gilde gehört **zu einer Welt** (siehe unten). |
| **Bank, Handel, Rucksack** | Gildenkiste ist eine eigene Truhe mit Verlauf, nutzt dieselben Gegenstandsregeln (gebundene und geladene Dinge nicht ablegbar). |
| **Bosse und Instanzen** | Einladungen für Instanzen aus der Gildenliste. Der Schlüssel „Raum, Konto“ wird um die Trupp-Kennung ergänzt. |
| **Quests** | Gründungs-Quest und Gildenreise als normale Quests über den Quest-Baukasten. Wochenaufträge sind eine eigene kleine Liste, kein Quest. |
| **Bestenliste, Statistik** | Gilden-Bestenliste, anonym je Gilde, mit Opt-out. Statistik bleibt ohne Spielernamen. |
| **Wortfilter** | Name, Kürzel, Ankündigung und Auftragstexte laufen durch `wortfilter.ts`. |
| **Etappen-Schalter** | Gilden als eigene Etappe mit `ETAPPE<n>_WELTEN` (zuerst `admin`, dann alle). Der Code kann vorher live gehen, solange er hinter dem Schalter steckt. |
| **Rotes Banner, Meister-Zeichen** | Zierde der Halle, schon vorgesehen bzw. vorhanden. |
| **Teleport** | Halle als Ziel: Gildentor wie ein Wegstein-Ziel, Ankunft zufällig (Botschutz) wie bei allen Teleports. |

## Welten getrennt

- Jede Welt hat ihren **eigenen Spielstand** und ihren eigenen Zustand. Folgerichtig: **eine Gilde gehört einer Welt** (Schlüssel: Welt plus Gilde). Dieselbe Gilde gibt es nicht in zwei Welten, gleiche Namen sind in anderen Welten erlaubt.
- **Riftmere Admin** (zum Filmen und Testen): keine echten Gilden, nur eine Test-Gilde zum Ausprobieren, solange Etappe-Schalter `admin` ist.
- Vor einer **zweiten Welt auf eigenem Server** gilt wie schon notiert: kontoweite Gerätesperre (Migration, Okay des Nutzers). Gilden-Daten wären dann je Server getrennt.

## Supabase (nur Hinweis, keine Migration)

Es wird **nichts** eingespielt. Wenn gebaut wird, ist grob nötig (Vorschlag, ohne Nummer):

- **Tabelle Gilden:** Kennung, Welt, Name, Kürzel, Wappen, Stufe, Ruhm, Anführer, Gründung, Ankündigung.
- **Tabelle Mitglieder:** Gilde, Konto, Rang, beigetreten, zuletzt online, Opt-out für Meldungen. Je Konto und Welt höchstens ein Eintrag.
- **Tabelle Kiste und Verlauf:** Gegenstand, Anzahl, wer, wann (Verlauf klein halten, nur die letzten 200 Einträge).
- **Tabelle Wochenauftrag:** Auftrag, Fortschritt, Beiträge je Mitglied.
- **Funktionen** (nur Server): gründen, einladen, annehmen, austreten, Rang ändern, auflösen, Ruhm gutschreiben, Kiste legen und nehmen, mit Prüfungen und Rate-Limit (z. B. höchstens 20 Einladungen je Tag, wie bei Freunden).
- Zugriff über Server-Rechte wie bei den Freunden (Migration 003 und 047 als Muster). **Einspielen nur mit Okay des Nutzers**, zuerst mit Rückbau-Datei und Test.

Der Spielstand der Gilden liegt in der Datenbank, der Server hält nur die Online-Daten im Speicher.

## Datenschutz und Missbrauch

- Das Repository ist öffentlich: **keine Spielernamen, keine Konten** in Doku, Tests und Fehlerberichten.
- Gildenname und Wappen sind das Einzige, was öffentlich sichtbar wird (Bestenliste). Mitgliederlisten sieht nur, wer in der Gilde ist.
- Namen-Filter, Meldefunktion für Namen („Gildenname melden“), Admin kann Namen umbenennen oder sperren.
- Gegen Missbrauch: Wartezeit nach Austritt, Begrenzung der Einladungen, Kistenverlauf, Blockierte können nicht eingeladen werden, Anführer-Wechsel bei Inaktivität.
- Keine Gebühr, die man mit echtem Geld abkürzen kann. Alles in Splittern oder Spielzeit.

## Grober Aufwand

Schätzung für die Entwicklung, jeweils in sich nutzbar:

| Stufe | Inhalt | Aufwand |
|---|---|---|
| **1 Kern** | Gründen, Einladen, Ränge, Gildenchat, Kürzel am Namen, Mitgliederliste, Tabellen und Funktionen | etwa 1½ Wochen |
| **2 Halle** | Gildentor, Innenraum, Gildentafel, Gildenkiste mit Verlauf, Banner, Teleport | etwa 2 Wochen (plus ein Raummodell von Figuren/Welt) |
| **3 Ziele** | Wochenaufträge, Ruhm, Gildenstufe, Gilden-Bestenliste, Gründungs-Quest | etwa 1½ Wochen |
| **4 Gemeinsam kämpfen** | Einladung aus der Gilde in Gruppen-Instanzen und -Bosse | hängt am Endgame-Konzept, nicht jetzt |
| **5 Feinschliff** | Wappenbausteine, Schulterbanner, Handy-Leistung, Wiki, Newsfeed | etwa 1 Woche |

Stufe 1 allein ist schon ein vollwertiges, spielbares Feature. Modelle und Bilder (Halle, Tor, Wappen) stehen noch aus und sind eine eigene Arbeit der Figuren-/Welt-Stränge.

## Offene Fragen (mit Empfehlung)

1. **Gruppe ganz abschaffen?** Empfehlung: Ja für die offene Welt (es gibt dort keine). Die Kampagnen-Gruppe bleibt in ihrem Modus unangetastet, bis der Modus selbst entschieden wird.
2. **Dürfen Freunde ohne Gilde in Instanzen mit?** Empfehlung: Ja, Einladung geht an Gildenmitglieder und an Freunde. Sonst zwingt man Leute in eine Gilde, nur um gemeinsam zu spielen.
3. **Gründungsgebühr und Mindeststufe?** Empfehlung: Heldenlevel 20 und 2.000 Splitter. Die Splitter dienen als Senke, die Stufe hält Einsteiger aus dem Gründen heraus.
4. **Gilde gegen Gilde (Duell, Belagerung)?** Empfehlung: Nicht in dieser Fassung. Die Welt hat PvP nur als eigene Modi (Rissgefecht, Wettlauf zum Siegel); die Verbindung wäre eine eigene Entscheidung später.
5. **Gildenhalle als Raum oder als Gebäude auf der Karte?** Empfehlung: Raum (Innenraum über ein Tor in der Hauptstadt). Billiger, ohne Welt-Umbau, und die Karte bleibt schlank.
6. **Max. Mitglieder?** Empfehlung: Start 20, mit Stufe bis 50.
7. **Darf jeder Mitglied die Kiste leeren?** Empfehlung: Mitglieder legen ein und nehmen begrenzt (z. B. 10 Dinge pro Tag), Offiziere unbegrenzt, Verlauf für alle sichtbar. Sonst Streit.
8. **Sichtbarkeit von Ruhmeswand und Bossmeldungen?** Empfehlung: Standardmäßig aus, jeder schaltet sie selbst ein (Datenschutz).
9. **Name „Gilde“ oder anderes Wort (Bund, Haus, Bruderschaft)?** Empfehlung: „Gilde“ bleiben, klar und gewohnt. „Zunft“ nur für die Berufshäuser.
10. **Wann bauen?** Empfehlung: Nach dem 14.12. und dem Gesamttest. Stufe 1 und 2 als eine Etappe, zuerst in der Admin-Welt, dann auf Wort des Nutzers für alle.

## Berührungspunkt zu anderen Konzepten

Das Konzept „Trickserei“ (Beklauen, Truhen, Abkürzungen) ist eine eigene Arbeit. Mögliche Berührung später: Gildenaufträge, die Trickserei-Taten zählen. Das ist hier **nicht** vorgesehen und bleibt Sache dieses anderen Konzepts.
