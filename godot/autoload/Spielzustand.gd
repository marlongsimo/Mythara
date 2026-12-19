extends Node
## Einzige Datenquelle der Godot-Fassung (siehe ARCHITEKTUR.md). Schreiben: nur Netz.gd (und der Lead für den Offline-Modus), Lesen: alle.
## Positionen sind Felder der Weltkoordinate minus 6400 (1 Feld = 1 m). Höhe (y) rechnet die Welt.

signal verbindung_geaendert(neu: String)
signal konto_geaendert()
signal held_geaendert()
signal helden_geaendert()
signal ladefortschritt_geaendert(wert: float)
signal spieler_geaendert(id)
signal spieler_entfernt(id)
signal gegner_geaendert(id)
signal gegner_entfernt(id)
signal npc_geaendert(id)
signal npc_entfernt(id)
signal inventar_geaendert()
signal chat_neu(zeile: Dictionary)
signal kampf_ereignis(e: Dictionary)
signal meldung_neu(m: Dictionary)
## Skilling (Netz füllt): eine Stelle wurde leer/kam wieder (beruf: holz, berg, kraut, fisch, wurm, licht, pflanze), Ereignis beim Sammeln
signal sammel_leer_geaendert(beruf: String)
signal sammel_ereignis(e: Dictionary)
## Handwerk/Kochen (Netz füllt): Ablauf an einer Station
signal herstell_ereignis(e: Dictionary)
## Angetippte Sammelstelle: {text: "Eiche fällen", id, beruf, name, pos: Vector2}; leer = keine (HUD zeigt den Text oben, wie live)
signal sammel_ziel_geaendert()
## Tätigkeitstext oben (Pille wie live #ez-tat): text wie die Stelle ihn nennt („Eiche fällen“, „Mit Hartwig sprechen“); das HUD formt ihn um („Fällen: Eiche“)
signal tat_gezeigt(text: String, lv_text: String, lv_farbe: Color)
## Gespräch mit einem NPC (Server {t:"dialog", npc, dialog?: {zeilen, antworten}, zeilen?, ende?}) – das HUD öffnet/füttert fenster_dialog.nachricht(m)
signal dialog_neu(m: Dictionary)
## „Sprechen“ ohne Antwort des Servers (kein Quest-Dialog): main.gd zeigt den Spruch der Figur (hud/npcrede.gd, Regel des Nutzers 16.12.)
signal npc_ersatz(id: String)
## Quest-Stände oder Questpunkte haben sich geändert
signal quests_geaendert()
## Etappen der Welt (Netz.etappe_an), Filmmodus (nur Admins)
signal etappen_geaendert()
signal film_geaendert()
## Nias Salon: Antwort auf Netz.salon_bitten (ok, Text von Nia bzw. der Grund, Preis in Splittern)
signal salon_ergebnis(ok: bool, text: String, preis: int)
## Serverweite Vorgabe „Leder-Look“ für die Rüstungen (Nachricht aussehen)
signal leder_look_geaendert()
## Antwort auf Netz.zu_freund(name): ok = der Held springt zum Freund, sonst text = Grund
signal zu_freund_ergebnis(name: String, ok: bool, text: String)
## Ein anderer Spieler hat dir live eine Freundschaftsanfrage geschickt (angenommen = false) oder deine angenommen (true)
signal freundanfrage_neu(von: String, angenommen: bool)
## Antwort des Servers auf die Boss-Wahl (Netz.boss_wahl)
signal boss_wahl_ergebnis(id: String, ok: bool, text: String)
## Spielerliste der Welt-Verbindung (Nachricht spieler/spielerd) geändert; welt_spieler = [{id, name, held, level, gast, aussehen, pet, arbeit, pos}], online = Spieler auf dem Server
signal welt_spieler_geaendert()
## Folgen eines Mitspielers: folgt = Name ("" = niemandem); kommt mit folgen_geaendert
signal folgen_geaendert(name: String)
## Herstell-Auswahl „Wie viele?“ (Mengenfenster): daten = {titel, ergebnisse: [{id, name, bild, zeile, hoechstens, zu}], los: Callable(id: String, n: int)} – das HUD öffnet hud.fenster_oeffnen("menge", daten)
signal menge_fragen(daten: Dictionary)
## Handel zwischen Spielern: Spielzustand.handel geändert ({} = kein Handel; {anfrage_von} = jemand fragt; sonst offener Handel)
signal handel_geaendert()
## Freunde: Liste, Anfragen oder Online-Stand geändert
signal freunde_geaendert()
## Gegenstände am Boden (fallen gelassen, Beute, Todeshaufen) – boden wurde komplett ersetzt
signal boden_geaendert()
## Fähre/Schiff: Ereignis {art: "faehre"|"schiff", tat: "ziele"|"ab"|"an"|"nein", …}
signal reise_ereignis(e: Dictionary)
## Geschosse der Kampfwelt (jedes Zustandspaket ersetzt sie ganz)
signal geschosse_geaendert()
## Wirkungen (Tränke, Essen) des eigenen Helden
signal wirkungen_geaendert()
## Update-Countdown (server/src/update.ts → Updateband im HUD); Netz füllt `update` mit der Servernachricht t:"update" und sendet das Signal
signal update_geaendert()
## Warum der Spieler aus dem Spiel kam (Netz setzt abmelde_grund = {grund: "ruhe" | "bereits" | "anderes", rest: Sekunden bis das Konto frei wird oder -1})
signal abmelde_grund_geaendert()
## Gebet hat geheilt: Heilung (Leben), Leben jetzt, Höchstleben
signal gebet(heilung: int, lp: int, max: int)
## Admin-Welt: Antwort des Servers auf Netz.admin_befehl (admin_stand = {ok, text, stand})
signal admin_stand_geaendert()
## Admin-Welt: Teleportziele da (admin_ziele = [{id, name, kategorie "stadt"|"region"|"splitterstein"|"boss", region, stufe?}])
signal admin_ziele_geaendert()
## Admin-Welt: Werkzeuge vom Server da (admin_aktionen = [{id, name, kategorie, text?}], Server & Systeme #662) – neue Werkzeuge ohne Build
signal admin_aktionen_geaendert()
## Pet gefunden (beim Sammeln) oder als Gründer-Pet beim Anmelden: id, wo („“ oder Fundort-Text)
signal pet_fund(id: String, wo: String)
## eigene Todeshaufen (Karte/Minikarte)
signal todeshaufen_geaendert()
## Tipp auf eine Werkstatt (Feuer, Herd, Werkbank …): das HUD zeigt das Rezeptfenster; stand = Standplatz für Netz.herstellen
signal werkstatt_gewaehlt(station: String, name: String, stand: Vector2)
## Handelskontor (Netz „markt“): Stand {kontor, auftraege, ablage, plaetze} und Orderbuch je Gegenstand {verkauf, kauf, richtpreis, verlauf}
signal markt_geaendert()
var markt: Dictionary = {}
var markt_buch: Dictionary = {}

## Etappe 1, Jagdaufträge (Netz „jagd“): Stand {auftrag: {typ, name, soll, ist, seit} | null, marken, abbruchFrei}
signal jagd_geaendert()
## Jagd-Fenster zeigen: {art: "angebote", angebote} | {art: "dialog", tafel, kosten, genug}
signal jagd_zeigen(daten: Dictionary)
## Server-Fenster (hud/fenster_server.gd): {t:"fenster", id, titel, teile…}; zu = true schließt es
signal server_fenster(daten: Dictionary)
var jagd: Dictionary = {}
## Etappe 2, Lichtergrotte (Netz „grotte“): {laeuft, welt, karte, stand, ende, info, kiste, fehler, meldung}
## karte: {ox, oy, b, h, laternen, steine, dauer, …} · stand: {s, held:{x,y,l,k}, lichter:[{i,a,x,y,r,g}], laternen:[{h,aus}], stein, vorlauf, wische:[{l}], punkte, xp, ev}
signal grotte_geaendert()
## Grotten-Fenster zeigen (Liam, Lichtkiste, Ende eines Durchgangs)
signal grotte_zeigen()
var grotte: Dictionary = {}

## "getrennt" | "verbindet" | "angemeldet" | "im_spiel"
var verbindung := "getrennt":
	set(v):
		verbindung = v
		verbindung_geaendert.emit(v)
## {id, email} oder null
var konto = null:
	set(v):
		konto = v
		konto_geaendert.emit()
## Eigene Figur: {id, name, pos: Vector2, blick: float, lp, lp_max, ep, ep_von, ep_bis, level, aussehen: Dictionary, anim: String}
## (ep_von/ep_bis: Erfahrung am Anfang und am Ende der aktuellen Stufe, für die EP-Leiste)
var held: Dictionary = {}
## Fortschritt des Ladebildschirms 0..1 (setzt der Lead beim Aufbau der Welt; HUD zeigt den Balken)
var ladefortschritt := 0.0:
	set(v):
		ladefortschritt = v
		ladefortschritt_geaendert.emit(v)
## Helden des Kontos für die Figurenwahl: Array von {id, name, klasse, level}
var helden: Array = []
## id -> {name, pos: Vector2, blick, aussehen, anim, lp}
var spieler: Dictionary = {}
## id -> {art, pos: Vector2, blick, lp, lp_max, ziel_id, anim}
var gegner: Dictionary = {}
## id -> {art, name, pos: Vector2, blick, anim}
var npcs: Dictionary = {}
## {"plaetze": Array von {id, anzahl, platz}, "ausgeruestet": Dictionary}
var inventar: Dictionary = {"plaetze": [], "ausgeruestet": {}}
## letzte 100 Zeilen: {von, text, zeit, kanal}
var chat: Array = []
## {ziel_id, aktiv, ereignisse: Array}; ein Ereignis (kampf_ereignis): {ziel_id, art: "schaden"|"heilung"|"verfehlt"|"kritisch", wert}
var kampf: Dictionary = {"ziel_id": "", "aktiv": false, "ereignisse": []}
## Kampfzone des Ortes: "einzel" | "mehr" (Mehrkampf) | "sicher" (Sicherheitszone); Netz füllt (live: mehrkampf(ort) -> "mehr")
var kampfart := "einzel"
## Skilling: leere Stellen je Beruf: beruf -> {stellen_id: bis (Time.get_ticks_msec, 0 = ruht/zieht weiter)}; gefällte Bäume, abgebaute Adern …
var sammel_leer: Dictionary = {}
## Skilling: was der Held gerade sammelt: {beruf, id, aktiv: bool, moment_bis: ms} (leer = nichts)
var sammeln: Dictionary = {}:
	set(v):
		if v.is_empty() and not sammeln.is_empty() and not sammel_ziel.is_empty():
			sammel_ziel = {}   # Sammeln beendet: Tätigkeitstext oben weg
		sammeln = v
## Handwerk/Kochen: was der Held gerade herstellt: {rezept, station, menge, rest, aktiv: bool, ms (je Stück), glut_bis: ms} (leer = nichts)
var herstellen: Dictionary = {}
var sammel_ziel: Dictionary = {}:
	set(v):
		sammel_ziel = v
		sammel_ziel_geaendert.emit()
## Laufendes Gespräch (letzte Server-Nachricht, siehe dialog_neu); {} = keins
var dialog: Dictionary = {}
## Quest-Stände: id -> Stand des Servers ("" neu, "angeboten", "aktiv" …, "abholbereit", "fertig"); verfolgte aktive Quest: "verfolgt"
var quests: Dictionary = {}
var questpunkte := 0
## Handel (Format wie hud/fenster_handel.gd): {mit, stufe, ich: {posten: [[g, n]], splitter, ok}, er: {…}, freiIch, freiEr} | {anfrage_von} | {}
var handel: Dictionary = {}
## Freunde (Format wie hud/fenster_spieler.gd): [{n, online, ort, kampf, zuletzt}], Anfragen an mich und von mir (Namen)
var freunde: Array = []
var freunde_anfragen: Array = []
var freunde_gesendet: Array = []
var freunde_geladen := false
## Gegenstände am Boden: id (int) -> {g, n, pos: Vector2 (Godot-Felder), haufen: bool (Todeshaufen)}; Netz ersetzt es bei jeder Server-Nachricht „boden“
var boden: Dictionary = {}
## Laufende Überfahrt: {art, von, nach, dauer, bis (ms)} – {} = keine
var reise: Dictionary = {}
## Geschosse: id -> {art, pos: Vector2 (Godot-Felder)}
var geschosse: Dictionary = {}
## Wirkungen: [{id, name, symbol, text (z. B. „Defense +2“), bis (Time.get_ticks_msec)}]
var wirkungen: Array = []
var abmelde_grund: Dictionary = {}
var update: Dictionary = {}   # {stufe, um (Unix-ms), versatz (Serveruhr − Geräteuhr, ms), text, sperre, minuten} – leer = kein Update angekündigt
var admin_stand: Dictionary = {}   # Admin-Welt: letzte Antwort {ok, text, stand}
var admin_ziele: Array = []   # Admin-Welt: Teleportziele (Server-Liste)
var admin_aktionen: Array = []   # Admin-Welt: Werkzeuge (Server-Liste)
## Todeshaufen: id -> {pos: Vector2 (Godot-Felder), region, offen_ab (ms), bis (ms), n} – Zeiten in Time.get_ticks_msec
var todeshaufen: Dictionary = {}
## Quest-Stände unverändert vom Server (auch „auftrag_N…“): id -> Stand
var quests_roh: Dictionary = {}
var etappen: Array = []
var etappen_empfangen := false   # der Server hat die Etappen dieser Welt gemeldet (auch leer)
var film: Dictionary = {"erlaubt": false, "studio": false}
var leder_look := true
var boss_wahl: Dictionary = {}
var welt_spieler: Array = []
var online := 0
var folgt := ""
## Quest-Details je begonnener Quest: {quest_id: {titel, phase (neu|laeuft|fertig …), schritte: [{id, erledigt, moeglich}]}} – ändert sich mit quests_geaendert
var quest_details: Dictionary = {}
## letzte Systemmeldung: {text, art}
var meldung: Dictionary = {}

# ── Schreibzugriffe (nur Netz.gd / Offline-Modus): lösen die Signale aus ──
func helden_setzen(liste: Array) -> void:
	helden = liste
	helden_geaendert.emit()

func held_setzen(d: Dictionary) -> void:
	held = d
	held_geaendert.emit()

func spieler_setzen(id, d: Dictionary) -> void:
	spieler[id] = d
	spieler_geaendert.emit(id)

func spieler_entfernen(id) -> void:
	if spieler.erase(id):
		spieler_entfernt.emit(id)

func gegner_setzen(id, d: Dictionary) -> void:
	gegner[id] = d
	gegner_geaendert.emit(id)

func gegner_entfernen(id) -> void:
	if gegner.erase(id):
		gegner_entfernt.emit(id)

func npc_setzen(id, d: Dictionary) -> void:
	npcs[id] = d
	npc_geaendert.emit(id)

func npc_entfernen(id) -> void:
	if npcs.erase(id):
		npc_entfernt.emit(id)

func inventar_setzen(d: Dictionary) -> void:
	inventar = d
	inventar_geaendert.emit()

func chat_hinzufuegen(zeile: Dictionary) -> void:
	chat.append(zeile)
	if chat.size() > 100:
		chat.pop_front()
	chat_neu.emit(zeile)

func kampf_melden(e: Dictionary) -> void:
	kampf["ereignisse"].append(e)
	kampf_ereignis.emit(e)

func sammel_leer_setzen(beruf: String, stellen: Dictionary) -> void:
	sammel_leer[beruf] = stellen
	sammel_leer_geaendert.emit(beruf)

func sammel_melden(e: Dictionary) -> void:
	sammel_ereignis.emit(e)

func tat_zeigen(text: String, lv_text := "", lv_farbe := Color.WHITE) -> void:
	tat_gezeigt.emit(text, lv_text, lv_farbe)

func herstell_melden(e: Dictionary) -> void:
	herstell_ereignis.emit(e)

func dialog_setzen(m: Dictionary) -> void:
	dialog = {} if m.get("ende", false) else m
	dialog_neu.emit(m)

func boden_setzen(b: Dictionary) -> void:
	boden = b
	boden_geaendert.emit()

func reise_melden(e: Dictionary) -> void:
	if e.get("tat") == "ab": reise = e
	elif e.get("tat") in ["an", "nein"]: reise = {}
	reise_ereignis.emit(e)

func handel_setzen(h: Dictionary) -> void:
	handel = h
	handel_geaendert.emit()

func freunde_setzen(liste: Array, an_mich: Array, von_mir: Array) -> void:
	freunde = liste
	freunde_anfragen = an_mich
	freunde_gesendet = von_mir
	freunde_geladen = true
	freunde_geaendert.emit()

func quests_setzen(stand: Dictionary, punkte: int) -> void:
	quests = stand
	questpunkte = punkte
	quests_geaendert.emit()

func melden(text: String, art := "info") -> void:
	meldung = {"text": text, "art": art}
	meldung_neu.emit(meldung)

func zuruecksetzen() -> void:
	grotte = {}
	sammel_ziel = {}
	admin_stand = {}
	admin_ziele = []
	admin_aktionen = []
	markt = {}
	markt_buch = {}
	jagd = {}
	boss_wahl = {}
	etappen = []
	etappen_empfangen = false
	film = {"erlaubt": false, "studio": false}
	welt_spieler = []
	sammel_leer = {}
	sammeln = {}
	herstellen = {}
	dialog = {}
	quests = {}
	questpunkte = 0
	handel = {}
	freunde = []
	freunde_anfragen = []
	freunde_gesendet = []
	freunde_geladen = false
	boden = {}
	reise = {}
	geschosse = {}
	wirkungen = []
	todeshaufen = {}
	quests_roh = {}
	held = {}
	helden = []
	spieler.clear()
	gegner.clear()
	npcs.clear()
	inventar = {"plaetze": [], "ausgeruestet": {}}
	chat.clear()
	kampf = {"ziel_id": "", "aktiv": false, "ereignisse": []}
