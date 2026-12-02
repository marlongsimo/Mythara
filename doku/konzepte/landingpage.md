# Startseite riftmere.de – neues Konzept

*Konzept-Chat, 2.12.2026. **Vom Nutzer abgesegnet (2.12.).*** Auftrag des Nutzers über die Leitstelle, oberste Priorität.

## Ziel
- Ein Besucher soll in **unter 10 Sekunden** verstehen, was Riftmere ist, und auf **„Jetzt kostenlos spielen“** tippen.
- Professioneller und einladender als heute, aber im bekannten Riftmere-Stil (Gold, Cinzel, HUD-Fenster mit abgeschrägten Ecken).
- **Mobil zuerst:** Die meisten kommen über das Handy (Teilen, Suche).

## Rahmen aus dem Kanon
- **Gespielt wird über die Apps** (iOS, Android als APK, Mac, Windows). Die Webseite verlinkt nicht ins Browser-Spiel.
- „Jetzt kostenlos spielen“ führt darum **zum passenden Download für das Gerät** (siehe unten).
- SEO-Texte sind freigegeben (1.12.) und bleiben.
- Lore-Kern: Seelenstern (Lore-Leitfaden, freigegeben 2.12.).

## Aufbau von oben nach unten

### 1. Hero (erster Bildschirm)
- **Hintergrund:** das fertige **Website-Video** als Schleife, **ohne Text im Video**, stumm. Darüber ein leichter dunkler Verlauf für die Lesbarkeit.
- **Kopfzeile:** Riftmere-Zeichen links; rechts kleine Links „Neuigkeiten“, „Wiki“, „Bestenliste“ (am Handy hinter einem Menü-Knopf). Dazu das vorhandene grüne Live-Zeichen „x Helden unterwegs“.
- **Titel:** „Riftmere“
- **Unterzeile:** „Die Splitterlande warten. Ein Fantasy-MMORPG – kostenlos auf iPhone, Android, Mac und Windows.“
- **Hauptknopf: „Jetzt kostenlos spielen“**, groß, gold, im Daumenbereich.
  - **iPhone/iPad:** öffnet direkt den App Store.
  - **Android:** springt zur Download-Seite, Abschnitt Android (APK mit kurzer Anleitung).
  - **Mac/Windows:** lädt die passende Datei bzw. springt zur Download-Seite, Abschnitt Desktop.
  - Unbekanntes Gerät: Download-Seite.
- **Darunter klein:** die Plattform-Zeichen (App Store, Android, Mac, Windows) als Links, „Alle Plattformen“.
- **Ganz unten am Rand:** ein dezenter Pfeil nach unten.

### 2. Vier Kernversprechen
Vier Kacheln mit Bild bzw. Symbol und je einem Satz:

| Titel | Text |
|---|---|
| **Eine Welt zum Entdecken** | Von der Waldmark bis zu den Hochlanden: offene Regionen voller Dörfer, Gegner und Geheimnisse. |
| **Acht Berufe** | Fällen, schürfen, schmieden, fischen, kochen, brauen, binden – alles, was du herstellst, zählt. |
| **Drei Wege zu kämpfen** | Schwert, Bogen oder Magie. Wechsle, wann du willst, und finde deinen Stil. |
| **Bosse mit Köpfchen** | Gefährliche Angriffe kündigen sich an. Wer ausweicht, gewinnt – nicht nur, wer viel aushält. |

### 3. Bildergalerie
- 6–9 **echte Spielbilder** (Orte, Kampf, Berufe, Städte) aus `img/startseite/`, zum Wischen am Handy, als Raster am Laptop. Antippen vergrößert.
- Bildunterschriften kurz, z. B. „Der Markt von Kielmund“, „Die Hüterin am Hochpass“.

### 4. Die Welt (kurz)
Ein Bild (z. B. Himmelsriss oder Splittermeer) und dieser Text:
> Über den Splitterlanden hing einst der Seelenstern. In ihm kamen die Seelen der Toten zur Ruhe. Vor gut dreißig Jahren riss der Himmel, und der Stern zerbrach. Seine Splitter liegen seither überall im Land – geronnene Seelenkraft, die stärker macht, aber nicht besser. Die alte Wacht ist zerfallen, der Rabenorden sammelt Seelen für einen neuen Stern. Und du stehst mittendrin.

Knopf: „Mehr im Wiki“.

### 5. Gemeinschaft
Zwei Kacheln nebeneinander (am Handy untereinander):
- **Bestenliste:** „Wer ist der beste Schmied der Splitterlande?“ Vorschau: die besten 3 Gesamt-Level, Knopf „Zur Bestenliste“.
- **Wiki:** „Jeder Gegner, jeder Drop, jede Quest.“ Knopf „Zum Wiki“.
- **Discord:** eigene Kachel, **erst sichtbar, wenn es einen Discord gibt** (Link in der Konfiguration; leer = ausgeblendet).

### 6. Neuigkeiten und nächstes Update
- **Countdown** zum nächsten Update, z. B. „Bequemer reisen · Mo 14.12., 19:00 Uhr“ mit Tagen, Stunden, Minuten. Termine aus dem Fahrplan (14.12., 30.12., 18.1., 8.2., 15.3.). Steht der Teaser im Newsfeed, verlinkt der Countdown darauf.
- Darunter die **letzten 3 Neuigkeiten** (wie heute das HUD-Fenster) und „Alle Neuigkeiten“.

### 7. Letzter Aufruf
- Ein breites Band mit Spielbild: „Deine Reise beginnt auf Ankerholm.“ (ab dem großen Update, vorher: „… in der Waldmark.“) und noch einmal **„Jetzt kostenlos spielen“**.

### 8. Footer
- Links: Download, Neuigkeiten, Wiki, Bestenliste, Discord (wenn vorhanden), **Impressum**, **Datenschutz**.
- „© 2026 Riftmere“.

### Am Handy zusätzlich
- Sobald der Hero aus dem Bild gescrollt ist, erscheint unten eine **schmale feste Leiste** mit „Jetzt kostenlos spielen“.

## Ladezeit
- **Video nur bei schneller Verbindung:** Es lädt nur, wenn die Verbindung schnell ist (`navigator.connection.effectiveType` „4g“ und kein `saveData`), am Laptop/Desktop immer, und **nicht** bei „Bewegung reduzieren“. Sonst ein **Standbild** (erstes Bild des Videos).
- Das Standbild ist sofort da (klein, WebP, als `poster`), das Video kommt danach.
- Video stumm, `playsinline`, Schleife, höchstens etwa 8–10 MB, eine kleinere Fassung fürs Handy.
- Galerie-Bilder laden erst beim Scrollen (`loading="lazy"`), mit Platzhaltergröße, damit nichts springt.
- Schriften: nur Cinzel 600 und Inter 400/600 (wie heute).
- Ziel: erster Bildschirm am Handy in unter 2 s sichtbar.

## SEO (freigegeben 1.12.)
- **Titel:** „Riftmere – kostenloses Fantasy-MMORPG für Handy und PC“
- **Beschreibung:** „Erkunde kostenlos die Splitterlande: eine offene Welt, acht Berufe, drei Kampfstile und Bosse mit echten Mechaniken. Jetzt herunterladen.“
- Teilen-Vorschau (Open Graph) wie freigegeben. Der Text aus Abschnitt 4 ersetzt den bisherigen „Was ist Riftmere?“-Absatz.
- Strukturierte Daten: `VideoGame` mit Plattformen und „kostenlos“ (`offers` Preis 0).

## Wer was macht
| Rolle | Aufgabe |
|---|---|
| Oberfläche | Seite bauen (`realtime/client/startseite.html`), Geräteerkennung für den Knopf, Countdown, feste Leiste am Handy |
| Leitstelle | Video- und Bilddateien vom Nutzer bereitstellen, App-Store-Link, Discord-Link (sobald vorhanden) |
| Integration | Bestenliste-Vorschau (Top 3) als kleine Abfrage, Termine des nächsten Updates |

## Offen
- App-Store-Link (sobald genannt).
- Welche 6–9 Bilder in die Galerie?
