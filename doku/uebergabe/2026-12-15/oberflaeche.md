# Übergabe Oberfläche (15.12.2026)

Rolle Oberfläche entfällt, das Web ist eingefroren. Stand der PRs am 15.12. (laut GitHub):

## Gemergt
- **#337** Leder-Look: der Server bestimmt für alle (`LEDER=an|aus`, Nachricht `{ t: "aussehen", leder }` → Ereignis `ez-aussehen`, Standard an); `?leder=1/0` nur als Sitzungs-Test.
- **#346** Test `chat-schutz-ui` kennt die Leder-Farbe.
- **#386** Alte Angriffs-Knöpfe (`#ez-tasten`, `#ez-modus`) samt Tasten 1–4/Q/E/R/Leertaste/F/Tab entfernt; angegriffen wird nur durch Antippen. Tests greifen per `antippen()` an.
- **#392** Rucksack/Ausrüstung ohne Titel: Anzahl (18 / 24) und Abwurf-Knopf bzw. „i“ links oben gegenüber dem roten X, Raster bekommt den Platz.

## Offen (nicht gemergt)
- **#385** Hintergrundbilder Anmeldung (Waldmark) und Willkommen (Taverne), WebP 960/1672 unter `img/landing/`, Nutzer „richtig gut“. Quelle nur 1672×941: auf Retina-Handys hochkant weich, eine größere Fassung wäre besser.
- **#388** „Mythara“ und „Splitterlande“ überall raus, wo Spieler es sehen (DE+EN), Logo-Bild statt Text-Logo, Würfelspiel-Hinweise raus. Nicht mit dem älteren Zweig `claude/riftmere-name` (Lore Paket A) zusammen mergen, #388 ist das Superset. Quest-Texte (`quest01.ts`, `quest_ankerholm.ts`, 7 Stellen + `en/q1.json`) gehören der Rolle Quests und sind noch nicht umgestellt.
- **#393** (NPC-Gesichtsbild) gehört nicht zu Oberfläche.

## Verworfen / nicht umgesetzt
Abmelde-Sperre 10 → 15 s (`kampfzeit.ts`, `wechselWarten`; nur noch beim Weltwechsel in `hud.ts` genutzt): Nutzer hat gestoppt.

## Für die Godot-App relevant
- Name: überall **Riftmere**, kein „Mythara“/„Splitterlande“ (Entscheidung des Nutzers, KANON 12.12.).
- Kein Aktionsknopf-Feld mehr: angegriffen wird nur durch Antippen des Gegners; Spezialangriff, Autoangriff und Kampfstil blieben.
- Leder-Look als Stilvorlage (Leder, Naht, Messing, durchsichtiger Chat); die freigestellten Leistensymbole liegen unter `img/echtzeit/leiste-frei/`.
- Rucksack-Fenster: kein Titel, Kopfzeile = Anzahl + Abwurf links, X rechts; die 24 Felder sollen ohne Scrollen passen.
- Anmeldung/Willkommen: Bilder aus #385, Logo oben im freien Himmel.
