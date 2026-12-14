# HUD-Parität Web ↔ Godot (Stand 14.12.2026, Rolle Godot-HUD)

Quelle Web: `realtime/client` (`rahmen.ts`, `hud.ts`, Fenster-Dateien), `doku/konzepte/hud.md`.
Stand: **fertig** = optisch 1:1 aus dem Original gebacken, Logik übernommen, per Foto geprüft (nicht auf dem Gerät) · **teilweise** · **fehlt**.
Aufwand: S = unter 1 Std., M = halber Tag, L = ein Tag oder mehr.

## Fenster
| Web | Godot-Datei | Stand | Aufwand / Anmerkung |
|---|---|---|---|
| Rucksack (Raster, Tauschen per Ziehen, Fallen lassen) | `fenster_inventar.gd` | fertig | – Wegstein „Reiben“/Reisekarte „Reisen“ neu |
| Ausrüstung + Werte | `fenster_ausruestung.gd` | fertig | – |
| Angriffsstile | `fenster_stil.gd`, `kampfart.gd` | fertig | – |
| Skills (+ Skillbuch per Halten) | `fenster_skills.gd`, `fenster_skillbuch.gd` | fertig | – |
| Quests (Liste) + Questblatt | `fenster_quests.gd` | teilweise | Detail „Erledigt“-Schritttexte fehlen (Export aus `shared/quest*.ts` nötig) · S–M |
| Sammelbuch | `fenster_sammelbuch.gd` | fertig | scrollt noch über Knöpfe (Wischen mit Finger ungeprüft) · S |
| Chat (Kanäle, Eingabe, Verlauf) | `chat.gd` | fertig | – |
| Dialog (NPC, Antworten) | `fenster_dialog.gd` | fertig | – |
| Aktionsmenü (Langdruck/Rechtsklick) | `fenster_aktionsmenue.gd` | fertig | – |
| Bank | `fenster_bank.gd` | fertig | – |
| Laden | `fenster_laden.gd`, `laden.gd` | fertig | – |
| Handwerk/Herstellen | `fenster_herstellen.gd` | fertig | – |
| Handel (Spieler-Handel) | `fenster_handel.gd` | fertig | Handelsanfrage im Chat (Wunsch Nutzer) hängt an Netz/Chat · S |
| Mengenfenster | `fenster_menge.gd` | fertig | – |
| Freunde | `fenster_spieler.gd` | fertig | – |
| Gruppe | `fenster_gruppe.gd` | teilweise | Knöpfe im Scrollbereich → Wischen unsicher · S |
| Teleport/Wegstein-Menü | `fenster_teleport.gd` | fertig | – |
| Weltkarte (Zoom, Marken) | `fenster_karte.gd`, `webkarte.gd` | fertig | – |
| Minikarte (+ Drehung/Nord) | `minikarte.gd` | teilweise | auf dem iPhone fehlte sie (Ursache unbestätigt, Diagnose-Log `user://hud_log.txt`) · S–M |
| Einstellungen (ohne Sprache/Konto löschen/Bilder prüfen) | `fenster_einstellungen.gd` | fertig | – |
| Welt wechseln (inkl. Admin-Welt) | `fenster_welt.gd`, `welten.gd` | fertig | Admin-Welt erscheint nur laut Server (`rpg_admins`) |
| Blockierte Spieler | `fenster_blockiert.gd` | fertig | – |
| Fehler melden | `fenster_fehler.gd` | fertig | – |
| Neuigkeiten-Artikel | `fenster_artikel.gd` | fertig | – |
| Anmelden / Registrieren | `anmeldung.gd` | fertig | Gast, „Passwort vergessen“, Fußzeile bewusst weggelassen (Nutzer) |
| Willkommen (Welten, Neuigkeiten) | `willkommen.gd` | fertig | Vorspann dahinter macht die Lead |
| Figurenwahl/Heldeneditor | `figurenwahl.gd` | teilweise | Salon (Spiegel, `salon.ts`) und Helden-Halle (`halle.ts`) fehlen · L |
| Einsteiger-Tipp-Kärtchen | `fenster_tipp.gd` | fertig | Auslöser (Welt/Netz) · S |
| Tooltips Gegenstand | `bhl.gd`/`gh_*` | teilweise | nur in Fenstern, nicht beim Halten in der Welt · S |

## HUD-Elemente
| Web | Godot | Stand | Aufwand |
|---|---|---|---|
| Leisten (Menü rechts/links, Rundknöpfe) | `hud.gd` + Theme | fertig | – |
| Leben-/Ausdauer-Röhren, Sprint-Ring | `hud.gd` | fertig | – |
| Tätigkeitsanzeige („Fällen: Eiche“) | `tatanzeige.gd` | fertig | – |
| Trefferzahlen, Lebensleisten über Köpfen | `ueberkopf.gd` | fertig | Name/Lv nur beim Ziel (Gefahr-API an Lead gemeldet) |
| XP-Drops | `xpdrops.gd` | fertig | – |
| Wirkungsschilder unter der Minikarte (`wirkanzeige.ts`) | – | **fehlt** | M (Daten: aktive Wirkungen mit Restzeit vom Netz) |
| Todeshaufen-Zeichen mit Restzeit auf Karten (`todesort.ts`) | `webkarte.gd` (Marken ja, Restzeit?) | teilweise | S |
| Update-Countdown-Band (`updateband.ts`) | – | **fehlt** | S (Server-Meldung nötig) |
| Quest-Abschlussfenster „Quest abgeschlossen!“ (`abschluss.ts`) | – | **fehlt** | M |
| Boss-Wahl „Öffentlich/Privat“ (`bosswahl.ts`) | – | **fehlt** | S–M |
| Splitternetz-Anzeige (`splitternetz.ts`, Etappe 1) | – | **fehlt** | M |
| Jagdaufträge (`jagd.ts`, Etappe 1) | – | **fehlt** | M |
| Arbeit für andere (`arbeit.ts`) | – | **fehlt** | M |
| Etappenbrowser (`etappenbrowser.ts`) | – | **fehlt** | S–M |
| „Benutzen“-Auswahl (`benutzen.ts`) | Rucksack-Aktionsmenü | teilweise | S |
| Admin-Menü (`adminmenue.ts`) | – | **fehlt** | M (nur Admins) |
| Download-/Ladebalken (`download.ts`, `ladezeit.ts`) | entfällt (App) | – | – |
| Film-/Kampagnenmodus, Freigabe-Schalter | entfällt/Welt | – | – |

## Nicht HUD / Lead
Vorspann, Welt-Interaktionen (Splitterstein antippen), Netzdaten-Felder, iOS-Build.

## Ungeprüft auf dem Gerät
Alles ist per Foto/Linux-Test geprüft, nichts auf dem iPhone: Wischen mit Finger, Minikarte, Ladezeiten, Ränder/Safe-Area.
