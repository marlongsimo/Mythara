extends Node
## Verbindung zum Spielserver (Besitzer: Godot-Netz, Zweig claude/godot-netz). Siehe ARCHITEKTUR.md.
## Gleiche Nachrichten wie der Web-Client:
##  1. WebSocket <server>?welt=1&ort=<region>  →  {t:"anmeldung", token, …}  ←  {t:"ich", id, name, held, stufe, ort}
##  2. Kampfwelt der Region als Kanal über dieselbe Verbindung (server/src/kanal.ts): "K!"+{t:"auf", q} und "K"+{t:"anmeldung", token}
##     ←  "K"+{t:"hallo", tick}  dann im Spieltakt (0,5 s) "K"+{t:"zd", z} (Änderungen, netz/delta_leser.gd)
##  3. Laufen: "K"+{t:"lauf", x, y} – Weg (Gehraster) und Stelle rechnet nur der Server. Der Client gleitet zwischen zwei Ticks (netz/gleiten.gd).
## Positionen in Spielzustand: Felder der Weltkoordinate minus 6400 (Waldmark-Ursprung = 0).
## Jeder Eintrag (held, spieler, gegner) trägt zusätzlich: von (Vector2, gezeigte Stelle beim Eintreffen), t0 (ms), typ, tot.
## Die Welt zeigt eine Figur bei Netz.darstell_pos(eintrag) und lässt sie laufen, solange Netz.laeuft(eintrag).

const Leser := preload("res://netz/delta_leser.gd")
const Messung := preload("res://netz/messung.gd")

## Spielserver (Startargument --server=ws://… zum Testen)
const SPIEL_SERVER := "wss://welt.riftmere.de/r1"
const ADMIN_SERVER := "wss://welt.riftmere.de/admin"
var server_url := SPIEL_SERVER
var admin_server_url := ""
var _verbindungswelt := ""
var _generation := 0
var _admin_frist := -1
const ADMIN_HINWEIS := "Kontoänderungen sind nur in Riftmere 1 möglich. | Account changes are only available in Riftmere 1."
## Darstellungs-Puffer (KANON 476, Leitstelle 11.12.): Start 0,15 s über einen Tick hinaus, umschaltbar 0,3 / 0,5; < 0 = wie das Web (1,25 Ticks)
var darstell_puffer := 0.15
## gemessener Abstand der Zustände (ms, gleitend wie kampf.ts zTakt)
var takt_ms := 500.0
var messung := Messung.new()

## Die EINE Kampfwelt der offenen Welt (wie shared/karten.ts WELTZONE, Zonen Stufe 2) und die Rechtecke der Regionen
## (netz/zonen.json, erzeugt aus realtime/shared/weltzonen.ts). Über Regionsgrenzen bleibt man in derselben Simulation;
## der Welt-Verbindung wird nur die Region gemeldet ({t:"ort"}), wie welt.ts.
var REGIONEN := {}
const URSPRUNG := 6400.0
## Skilling (server/src/sammeln.ts, ein Ablauf für alle Berufe): Nachricht t, Liste der leeren Stellen, Ertrag-, Moment- und Leer-Kennung
const BERUFE := {
	"holz": {"liste": "baeume", "ertrag": "stamm", "moment": "kern", "leer": "gefallen", "name": "Holzfällerei", "name_en": "Woodcutting"},
	"berg": {"liste": "adern", "ertrag": "erz", "moment": "riss", "leer": "leer", "name": "Bergbau", "name_en": "Mining"},
	"kraut": {"liste": "kraeuter", "ertrag": "ernte", "moment": "tau", "leer": "leer", "name": "Kräuterkunde", "name_en": "Herbalism"},
	"fisch": {"liste": "fanggruende", "ertrag": "fang", "moment": "stroemung", "leer": "weiter", "name": "Fischen", "name_en": "Fishing"},
	"wurm": {"liste": "wurmacker", "ertrag": "grab", "moment": "", "leer": "weiter", "name": "Fischen", "name_en": "Fishing"},
	"licht": {"liste": "lichter", "ertrag": "fang", "moment": "", "leer": "leer", "name": "Splitterbinden", "name_en": "Shardbinding"},
	"pflanze": {"liste": "pflanzen", "ertrag": "ernte", "moment": "", "leer": "leer", "name": "Handwerk", "name_en": "Crafting"},
}

var _ws: WebSocketPeer = null
var _offen := false
var _region := "waldmark"
## Eintrittsstelle in die Kampfwelt (Godot-Felder) oder INF = Startplatz/gemerkte Stelle (Server)
var _eintritt := Vector2.INF
var _zone := {"karte": "welt", "x0": 5952, "y0": 4960}
var _leser = null
var _kanal_offen := false
var _held_id := -1
var _namen := {}        # id -> {name, stufe}
var _letzte_z := -1.0
var _ich := {}          # Antwort "ich" der Welt-Verbindung
var _wunsch_held := "schildwaechter"
var _pos_gesendet := {"x": INF, "y": INF, "t": -1e9, "l": -1}
var _anzeige: Node = null
var _bild_vorher := Vector2.INF
var _gegenstaende := {}
## nur zum Testen (--jitter=ms): eingehende Nachrichten zufällig bis so viele ms verzögern (Reihenfolge bleibt)
var _jitter_ms := 0.0
# Wachhund und Neuverbinden (wie client/src/welt.ts und welt/kampf.ts): iOS trennt im Hintergrund, Netze brechen weg
var _soll_verbunden := false     # der Spieler will in der Welt sein (beitreten bis abmelden)
var _wieder_versuch := 0
var _wieder_ab := -1             # ms: dann neu verbinden
var _verloren_seit := -1         # ms: seit wann ohne Verbindung (aufgeben nach WIEDER_FRIST)
var _letzte_nachricht := 0
var _puls_offen := 0
var _puls_takt := 0.0
var _puls_vor := -1              # Vordergrund: Puls gesendet um …
var _hintergrund_seit := -1
var _aktiv_zuletzt := 0          # letzte Eingabe des Spielers (für „da“ gegen die Inaktivität)
var _da_takt := 0.0
var _token_neu_versucht := false
var _sammel_wartet := {}
var _herstell_wartet := {}       # {rezept, menge, stand}
var _handwerk := {}              # netz/handwerk.json
var _ankunft := {}               # {stand, tun: Callable, seit}: hingehen, dann tun (Laden, Bank, Gespräch)
var _quest_roh := {}             # Stände vom Server
var _verfolgt := ""
var _freund_status: Array = []   # vom Spielserver ({t:"freunde"})
var _freund_meine := {}          # aus rpg_my_friends
var _freunde_takt := 0.0              # verfolgte Quest (wie ez_quest_verfolgt im Web, nur auf dem Gerät)         # {beruf, id, stand}: erst hinlaufen, dann beginnen
const WIEDER_FRIST := 60000
var _verzoegert: Array = []

func _ready() -> void:
	Spielzustand.inventar_geaendert.connect(_kampfeinstellungen_pruefen)   # andere Waffe = andere Kampfart = anderer Stil
	Spielzustand.meldung_neu.connect(func(m: Dictionary): if String(m.get("art", "")) == "fehler": _fehler_log.append(String(m.get("text", ""))))   # für fehler_melden
	var f := FileAccess.open("res://netz/zonen.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			_zone = d.welt
			REGIONEN = d.regionen
	for a in OS.get_cmdline_user_args() + OS.get_cmdline_args():
		if a.begins_with("--server="):
			server_url = a.substr(9)
		elif a.begins_with("--admin-server="):
			admin_server_url = a.trim_prefix("--admin-server=")
		elif a.begins_with("--puffer="):
			darstell_puffer = float(a.substr(9))
		elif a.begins_with("--region="):
			_region = a.substr(9)
		elif a.begins_with("--bei="):   # Eintrittsstelle in Godot-Feldern, z. B. --bei=136,183
			var t := a.substr(6).split(",")
			_eintritt = Vector2(float(t[0]), float(t[1]))
		elif a.begins_with("--jitter="):
			_jitter_ms = float(a.substr(9))

# ───────────── Schnittstelle (ARCHITEKTUR.md 2.) ─────────────

func anmelden(email: String, passwort: String) -> void:
	if await Konto.anmelden(email, passwort):
		Spielzustand.verbindung = "angemeldet"

## email: Benutzername (wie im Web; die Anmeldeadresse vergibt der Server)
func registrieren(email: String, passwort: String) -> void:
	if await Konto.registrieren(email, passwort):
		Spielzustand.verbindung = "angemeldet"

func abmelden() -> void:
	Konto.abmelden()   # trennt auch die Verbindung (Konto ruft _abgemeldet)

## von Konto.abmelden: Verbindung zu, Zustand leer
func _abgemeldet() -> void:
	_soll_verbunden = false
	_wieder_ab = -1
	_trennen(1000, "abmelden")
	Spielzustand.zuruecksetzen()
	_helden_setzen([])
	Spielzustand.verbindung = "getrennt"

## Welt verlassen (Weltwechsel): Verbindung trennen, angemeldet bleiben, Spielzustand.verbindung = "angemeldet" (das HUD geht zur Willkommensseite).
## Die Helden-Liste bleibt; alles aus der Welt (Figuren, Rucksack, Chat, Quests …) wird geleert. Danach beitreten() – die Welt steht in get_meta("welt_id") ("beta" | "admin").
func verlassen() -> void:
	if _ws != null and _offen:
		_kanal({"t": "abreise", "tp": false})
	_soll_verbunden = false
	_wieder_ab = -1
	_wieder_versuch = 0
	_verloren_seit = -1
	_trennen(1000, "abmelden")   # nur mit diesem Grund gibt der Server das Konto frei (sitz.ts, „ein Konto, ein Gerät“)
	var helden := Spielzustand.helden.duplicate(true)
	Spielzustand.zuruecksetzen()
	Spielzustand.helden = helden
	Spielzustand.helden_geaendert.emit()
	_held_id = -1
	_namen = {}
	_letzte_z = -1.0
	_pos_gesendet = {"x": INF, "y": INF, "t": -1e9, "l": -1}
	_bild_vorher = Vector2.INF
	_sammel_wartet = {}
	_herstell_wartet = {}
	_ankunft = {}
	_quest_roh = {}
	_freund_meine = {}
	_puls_offen = 0
	Spielzustand.verbindung = "angemeldet" if Konto.angemeldet() else "getrennt"

## Passwort zur Bestätigung wie im Web (willkommen.html)
func konto_loeschen(passwort := "") -> void:
	if not _konto_erlaubt():
		return
	var http := server_url.replace("wss://", "https://").replace("ws://", "http://")
	# wie willkommen.html: <Serveradresse ohne Schrägstrich am Ende>/konto/loeschen (…/r1/konto/loeschen)
	if await Konto.konto_loeschen(passwort, http):
		var m := Spielzustand.meldung.duplicate()
		_abgemeldet()   # Verbindung zu, Zustand leer, verbindung = „getrennt“ → Anmeldebildschirm
		if not m.is_empty():
			Spielzustand.melden(m.text, m.art)

## Je Konto gibt es genau einen Helden (Server: rpg_held, Migration 040). Spielzustand.helden: [] = noch keiner → Figurenerstellung,
## sonst [{id, name, level, aussehen: {g, frisur, bart, haar, haut}, waffe}]. Der Server nimmt Aussehen und Startwaffe beim Betreten aus dem Konto.
func held_waehlen(_id) -> void:
	pass

## Helden des Kontos laden (nach dem Anmelden automatisch)
func helden_laden() -> void:
	var h = await Konto._rpc("rpg_held_lesen", {})
	if h is Dictionary and h.get("aussehen") is Dictionary and h.has("waffe"):
		var k = Spielzustand.konto if Spielzustand.konto is Dictionary else {}
		_helden_setzen([{"id": k.get("id", ""), "name": k.get("name", ""), "level": int(h.get("level", h.get("stufe", 1))), "aussehen": h.aussehen, "waffe": String(h.waffe),
			"klasse": {"schwert": "schildwaechter", "bogen": "kopfgeldjaeger", "stab": "elementarist"}.get(String(h.waffe), "schildwaechter")}])
	else:
		_helden_setzen([])

## Neuen Helden anlegen: {aussehen: {g, frisur, bart, haar, haut}, waffe: "schwert"|"bogen"|"stab"} – wie der Heldeneditor (rpg_held_speichern), danach in die Welt
func held_erstellen(daten: Dictionary) -> void:
	if not _konto_erlaubt():
		return
	var r = await Konto._rpc("rpg_held_speichern", {"p_aussehen": daten.get("aussehen", {}), "p_waffe": String(daten.get("waffe", "schwert"))})
	if r is Dictionary and r.has("message"):
		Spielzustand.melden(String(r.message), "fehler"); return
	await helden_laden()
	if Spielzustand.get("helden") is Array and not Spielzustand.get("helden").is_empty():
		beitreten()
	else:
		Spielzustand.melden("Der Held konnte nicht gespeichert werden. | The hero could not be saved.", "fehler")

func _helden_setzen(a: Array) -> void:
	Spielzustand.helden_setzen(a)

func _welt_url(welt: String) -> String:
	if welt == "beta":
		return server_url
	if welt != "admin":
		return ""
	if admin_server_url != "":
		return admin_server_url
	if server_url.trim_suffix("/") == SPIEL_SERVER:
		return ADMIN_SERVER
	# Lokale Testserver können beide Welten über denselben Port anbieten.
	if server_url.begins_with("ws://127.0.0.1:") or server_url.begins_with("ws://localhost:"):
		return server_url
	return ""

func _welt_parameter() -> String:
	return "&weltid=admin" if _verbindungswelt == "admin" else ""

func _konto_erlaubt() -> bool:
	if _verbindungswelt != "admin" and get_meta("welt_id", "beta") == "beta":
		return true
	Spielzustand.melden(ADMIN_HINWEIS, "fehler")
	return false

func ist_verbunden_oder_verbindet() -> bool:
	return _soll_verbunden or _ws != null

func beitreten() -> void:
	if ist_verbunden_oder_verbindet():
		return
	_verbindungswelt = str(get_meta("welt_id", "beta"))
	if _welt_url(_verbindungswelt).is_empty():
		Spielzustand.melden("Kein Server für diese Welt. | No server for this world.", "fehler")
		return
	if not Spielzustand.helden.is_empty():
		_wunsch_held = String(Spielzustand.helden[0].get("klasse", _wunsch_held))   # Satz aus der Startwaffe (shared/aussehen.ts STARTWAFFEN)
	_soll_verbunden = true
	_wieder_versuch = 0
	_verloren_seit = -1
	_aktiv_zuletzt = Time.get_ticks_msec()
	_verbinden()

func _admin_health_ok(res: Array) -> bool:
	if res.size() != 4 or res[0] != HTTPRequest.RESULT_SUCCESS or res[1] != 200:
		return false
	var d = JSON.parse_string((res[3] as PackedByteArray).get_string_from_utf8())
	return d is Dictionary and d.get("ok") is bool and d.ok and d.get("admin_isoliert") is bool and d.admin_isoliert

func _admin_isoliert(basis: String) -> bool:
	# Explizite lokale Testserver haben gegebenenfalls keine Statusroute.
	if basis.begins_with("ws://127.0.0.1:") or basis.begins_with("ws://localhost:"):
		return true
	if not basis.begins_with("wss://"):
		return false
	var http := HTTPRequest.new()
	http.timeout = 6.0
	http.max_redirects = 0
	http.body_size_limit = 16384
	add_child(http)
	var url := basis.replace("wss://", "https://").trim_suffix("/") + "/"
	var ok := false
	if http.request(url, ["Cache-Control: no-cache"]) == OK:
		ok = _admin_health_ok(await http.request_completed)
	http.queue_free()
	return ok

func _verbinden() -> void:
	if _ws != null:
		return
	_kann = {}   # neue Verbindung: Merkmale kommen mit der Begrüßung neu
	var generation := _generation
	var basis := _welt_url(_verbindungswelt)
	if _verbindungswelt == "admin":
		var isoliert := await _admin_isoliert(basis)
		if generation != _generation or not _soll_verbunden:
			return
		if not isoliert:
			Spielzustand.melden("Admin-Welt nicht verfügbar. Trennung der Spielstände nicht bestätigt. | Admin world unavailable. Save isolation not confirmed.", "fehler")
			verlassen()
			return
	var t := await Konto.token()
	if generation != _generation or not _soll_verbunden:
		return
	if t == "":
		if Konto.angemeldet():
			_verloren(-3, "kein token")   # Netz weg beim Auffrischen: später noch einmal
		else:
			_soll_verbunden = false
			if not "abgelaufen" in String(Spielzustand.meldung.get("text", "")):   # Konto.token meldet den Ablauf schon selbst
				Spielzustand.melden("Bitte neu anmelden. | Please sign in again.", "fehler")
			Spielzustand.verbindung = "getrennt"
		return
	if _ws != null or not _soll_verbunden:
		return
	_ws = WebSocketPeer.new()
	_ws.handshake_headers = PackedStringArray(["Origin: " + Konto.HERKUNFT])   # der Server lässt nur eigene Seiten zu
	_ws.inbound_buffer_size = 1 << 20
	_ws.max_queued_packets = 4096
	var url := basis + ("&" if "?" in basis else "?") + "welt=1&sd=1&ort=" + _region.uri_encode() + _welt_parameter()
	if basis.is_empty() or _ws.connect_to_url(url) != OK:
		_ws = null
		Spielzustand.melden("Keine Verbindung zum Server. | No connection to the server.", "fehler")
		verlassen()
		return
	_offen = false
	_letzte_nachricht = Time.get_ticks_msec()
	_puls_offen = 0
	Spielzustand.verbindung = "verbindet"

## Ziel in Feldern (Weltkoordinate minus 6400). Weg und Stelle rechnet der Server.
func gehe_zu(pos: Vector2) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	if not _folge.is_empty() and not _folge_geht:
		folgen_ende("selbst")   # eigene Eingabe beendet das Folgen
	_sammel_wartet = {}
	_herstell_wartet = {}
	_ankunft = {}
	if Spielzustand.sammeln.get("aktiv", false):
		sammeln_stop()
	if Spielzustand.herstellen.get("aktiv", false):
		herstellen_stop()
	_kanal({"t": "lauf", "x": snappedf(pos.x - (_zone.x0 - URSPRUNG), 0.01), "y": snappedf(pos.y - (_zone.y0 - URSPRUNG), 0.01)})

## Skilling wie im Web (sammeln3d.ts): Stelle antippen → hinlaufen → sammeln. beruf: holz, berg, kraut, fisch, wurm, licht, pflanze;
## id: Kennung der Stelle (wie in shared/holz.ts HOLZBAEUME usw.); stand: Standplatz in Godot-Feldern, den die Welt wählt
## (Holz/Bergbau: eines der vier Nachbarfelder N/O/S/W, frei, dem Helden am nächsten; sonst ≤ 1,8 Felder an der Stelle). INF = gleich beginnen.
## Der Server prüft Nähe, Level, Werkzeug, Platz im Rucksack; Ablauf und Ertrag kommen als Spielzustand.sammel_ereignis.
## ziel (optional): Position der Stelle in Godot-Feldern – damit andere Spieler den Helden zum Baum/zur Ader gedreht sehen (Arbeit melden).
func sammeln(beruf: String, id: String, stand := Vector2.INF, ziel := Vector2.INF) -> void:
	if not BERUFE.has(beruf):
		return
	_arbeit_ziel = ziel
	_aktiv_zuletzt = Time.get_ticks_msec()
	if stand != Vector2.INF and Spielzustand.held.has("pos") and Spielzustand.held.pos.distance_to(stand) > 0.3:
		_kanal({"t": "lauf", "x": snappedf(stand.x - (float(_zone.x0) - URSPRUNG), 0.01), "y": snappedf(stand.y - (float(_zone.y0) - URSPRUNG), 0.01)})
		_sammel_wartet = {"beruf": beruf, "id": id, "stand": stand, "seit": Time.get_ticks_msec()}
		return
	_sammel_beginnen(beruf, id)

## Den Moment nutzen (Kernschlag, Riss, Tau, Strömung): die Stelle im Fenster noch einmal antippen
func sammeln_moment() -> void:
	var b := String(Spielzustand.sammeln.get("beruf", ""))
	if b != "" and BERUFE[b].moment != "":
		_senden({"t": b, "tat": BERUFE[b].moment})
		Spielzustand.sammeln["moment_bis"] = 0

func sammeln_stop() -> void:
	_sammel_wartet = {}
	var b := String(Spielzustand.sammeln.get("beruf", ""))
	if b != "":
		_senden({"t": b, "tat": "stop"})

func _sammel_beginnen(beruf: String, id: String) -> void:
	_sammel_wartet = {}
	_pos_melden(true)   # wie stelleMelden im Web: die Stelle sofort, ungedrosselt
	Spielzustand.sammeln = {"beruf": beruf, "id": id, "aktiv": false, "moment_bis": 0}
	_senden({"t": beruf, "tat": "start", "id": id})

## Nachricht eines Berufs: start, hieb, <Ertrag>, <Moment>, stop, nein
func _sammel_nachricht(beruf: String, m: Dictionary) -> void:
	var B: Dictionary = BERUFE[beruf]
	var tat := String(m.get("tat", ""))
	var e := m.duplicate()
	e["beruf"] = beruf
	var z := Spielzustand.sammeln
	if tat == "start":
		Spielzustand.sammeln = {"beruf": beruf, "id": String(m.get("id", "")), "aktiv": true, "moment_bis": 0, "werkzeug": m.get("werkzeug", "")}
	elif tat == B.ertrag:
		var n := int(m.get("n", 1))
		var t := "Du bekommst %s%s%s" % ["%d × " % n if n > 1 else "", String(m.get("name", "")), "."]
		var te := "You get %s%s." % ["%d × " % n if n > 1 else "", String(m.get("name", ""))]
		if int(m.get("splitter", 0)) > 0:
			t += " Dazu %d Splitter." % int(m.splitter); te += " Plus %d shards." % int(m.splitter)
		_system(t + " | " + te)
		if int(m.get("aufstieg", 0)) > 0:
			_system("Glückwunsch! %s ist jetzt Level %d. | Congratulations! %s is now level %d." % [B.name, int(m.aufstieg), B.name_en, int(m.aufstieg)])
	elif B.moment != "" and tat == B.moment:
		z["moment_bis"] = Time.get_ticks_msec() + int(m.get("ms", 1500))
	elif tat == "stop":
		Spielzustand.sammeln = {}
		match String(m.get("grund", "")):
			"voll": _system("Dein Rucksack ist voll. | Your backpack is full.")
			"koeder": _system("Deine Würmer sind alle. Neue gräbst du auf dem Acker im Osthof. | You are out of worms. Dig new ones on the field in Osthof.")
	elif tat == "nein":
		Spielzustand.sammeln = {}
		_system(String(m.get("text", "Das geht hier nicht.")))
	Spielzustand.sammel_melden(e)

## Leere Stellen eines Berufs ({t: <liste>, weg: [[id, Sekunden bis nachgewachsen], …]}; 0 = ruht/zieht weiter)
func _sammel_liste(beruf: String, weg: Array) -> void:
	var j := Time.get_ticks_msec()
	var d := {}
	for w in weg:
		if w is Array and w.size() >= 2:
			d[String(w[0])] = 0 if float(w[1]) <= 0.0 else j + int(float(w[1]) * 1000.0)
	Spielzustand.sammel_leer_setzen(beruf, d)

func _system(text: String) -> void:
	Spielzustand.chat_hinzufuegen({"von": "", "text": text, "zeit": Time.get_unix_time_from_system() * 1000.0, "kanal": "system", "id": -1})

## ───── Handwerk und Kochen (server/src/handwerk.ts, handwerk3d.ts) ─────
## Daten: Netz.handwerk() = {weit, stationen: {id: {name, tun}}, werkstaetten: [{id, station, name, x, y, ort, beruf?}],
## rezepte: [{id, station, ergebnis, name, menge, level, xp, ticks, gruppe, beruf, zutaten: [{g: [Sorten], n, name}], quest?, warten?}]}
func handwerk() -> Dictionary:
	if _handwerk.is_empty():
		var f := FileAccess.open("res://netz/handwerk.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary:
				_handwerk = d
	return _handwerk

## Rezepte einer Station (esse, amboss, werkbank, schneidertisch, bindestein, feuer, backofen, herd, kessel, brunnen, raeucherhuette),
## je mit „hat“ = wie viele Stück die Zutaten im Rucksack reichen (0 = fehlt etwas). Level prüft der Server.
func rezepte_fuer(station: String) -> Array:
	var aus: Array = []
	for rz in handwerk().get("rezepte", []):
		if rz.station == station:
			var e: Dictionary = rz.duplicate()
			e["hat"] = _reicht_fuer(rz)
			aus.append(e)
	return aus

func _reicht_fuer(rz: Dictionary) -> int:
	var n := 1 << 20
	for z in rz.zutaten:
		var da := 0
		for p in Spielzustand.inventar.get("plaetze", []):
			if String(p.id) in z.g:
				da += int(p.anzahl)
		n = mini(n, da / maxi(1, int(z.n)))
	return n if rz.zutaten.size() else 0

## Ein Rezept herstellen (menge Stück). stand: Standplatz an der Werkstatt (≤ 2,6 Felder, nicht durch die Wand), den die Welt wählt; INF = gleich beginnen.
## Ablauf als Spielzustand.herstell_ereignis: start, schlag (je Arbeitsgang), glut (Moment, auch Garpunkt beim Kochen), fertig (je Stück),
## warten/abgeholt (Räucherhütte), stop (grund: fertig, zutaten, voll, werkzeug, ""), nein (text), wahl (Benutzen auf …).
func herstellen(rezept: String, menge := 1, stand := Vector2.INF) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_sammel_wartet = {}
	if stand != Vector2.INF and Spielzustand.held.has("pos") and Spielzustand.held.pos.distance_to(stand) > 0.3:
		_kanal({"t": "lauf", "x": snappedf(stand.x - (float(_zone.x0) - URSPRUNG), 0.01), "y": snappedf(stand.y - (float(_zone.y0) - URSPRUNG), 0.01)})
		_herstell_wartet = {"rezept": rezept, "menge": menge, "stand": stand, "seit": Time.get_ticks_msec()}
		return
	_herstell_beginnen(rezept, menge)

## Herstellen mit „Wie viele?“: ein einzelnes Rezept (Station-Fenster) – kann man nur eins herstellen, geht es gleich los, sonst fragt Spielzustand.menge_fragen
func herstellen_fragen(rezept: String, stand := Vector2.INF) -> void:
	var rz := {}
	for r in handwerk().get("rezepte", []):
		if String(r.id) == rezept: rz = r; break
	if rz.is_empty():
		return
	var max_n := maxi(1, _reicht_fuer(rz))
	if max_n <= 1:
		herstellen(rezept, 1, stand); return
	var G := gegenstand(String(rz.ergebnis))
	Spielzustand.menge_fragen.emit({"titel": "Was willst du herstellen? | What do you want to make?", "ergebnisse": [{"id": rezept, "name": String(rz.get("name", G.get("name", rezept))),
		"bild": String(G.get("bild", "")), "zeile": "%d XP · %d Ticks" % [int(rz.get("xp", 0)), int(rz.get("ticks", 1))], "hoechstens": max_n, "zu": ""}],
		"los": func(id: String, n: int): herstellen(id, n, stand)})

## „Benutzen auf“: der Server antwortet mit tat „wahl“ (passende Rezepte) → Mengenfenster; nur ein Rezept, das nur einmal geht: gleich los
func _menge_aus_wahl(m: Dictionary) -> void:
	var erg: Array = []
	for r in (m.get("rezepte", []) if m.get("rezepte") is Array else []):
		var G := gegenstand(String(r.get("ergebnis", "")))
		erg.append({"id": String(r.id), "name": String(r.get("name", G.get("name", ""))), "bild": String(G.get("bild", "")),
			"zeile": "%d XP · %d Ticks" % [int(r.get("xp", 0)), int(r.get("ticks", 1))], "hoechstens": maxi(1, int(r.get("max", 1))),
			"zu": "" if r.get("kann", true) else "Level %d" % int(r.get("level", 1))})
	if erg.is_empty():
		return
	if erg.size() == 1 and erg[0].zu == "" and erg[0].hoechstens <= 1:
		herstellen(erg[0].id, 1); return
	Spielzustand.menge_fragen.emit({"titel": "Was willst du herstellen? | What do you want to make?", "ergebnisse": erg, "los": func(id: String, n: int): herstellen(id, n)})

## Glut bzw. Garpunkt im Fenster antippen (Spielzustand.herstellen.glut_bis > Time.get_ticks_msec())
func herstellen_glut() -> void:
	_senden({"t": "handwerk", "tat": "glut"})
	if not Spielzustand.herstellen.is_empty():
		Spielzustand.herstellen["glut_bis"] = 0

func herstellen_stop() -> void:
	_herstell_wartet = {}
	_senden({"t": "handwerk", "tat": "stop"})

## „Benutzen auf“ im Rucksack (z. B. Sehne auf ungespannten Bogen; b = "": ein Gegenstand allein): der Server antwortet mit tat „wahl“ (rezepte) oder „nein“
func benutzen_auf(a: String, b := "") -> void:
	_senden({"t": "handwerk", "tat": "benutzen", "a": a, "b": b})

func _herstell_beginnen(rezept: String, menge: int) -> void:
	_herstell_wartet = {}
	_pos_melden(true)
	_senden({"t": "handwerk", "tat": "start", "rezept": rezept, "menge": maxi(1, menge)})

func _handwerk_nachricht(m: Dictionary) -> void:
	var tat := String(m.get("tat", ""))
	var h := Spielzustand.herstellen
	match tat:
		"start":
			Spielzustand.herstellen = {"rezept": String(m.get("rezept", "")), "station": String(m.get("station", "")), "menge": int(m.get("menge", 1)),
				"rest": int(m.get("menge", 1)), "aktiv": true, "ms": int(m.get("ms", 0)), "glut_bis": 0}
		"glut":
			h["glut_bis"] = Time.get_ticks_msec() + int(m.get("ms", 1500))
		"fertig":
			h["rest"] = int(m.get("rest", 0))
			var name := String(m.get("name", ""))
			var n := int(m.get("stueck", 1))
			if m.get("verbrannt", false):
				_system("%s ist angebrannt. | %s got burnt." % [name, name])
			else:
				_system("Du stellst %s%s her.%s | You make %s%s." % ["%d × " % n if n > 1 else "", name, " Glut genutzt." if m.get("glut", false) else "", "%d × " % n if n > 1 else "", name])
			if int(m.get("aufstieg", 0)) > 0:
				_system("Glückwunsch! %s ist jetzt Level %d. | Congratulations! Level %d." % [String(m.get("beruf", "")).capitalize(), int(m.aufstieg), int(m.aufstieg)])
		"wahl":
			_menge_aus_wahl(m)
		"stop":
			Spielzustand.herstellen = {}
			match String(m.get("grund", "")):
				"zutaten": _system("Dir sind die Zutaten ausgegangen. | You ran out of ingredients.")
				"voll": _system("Dein Rucksack ist voll. | Your backpack is full.")
				"werkzeug": _system("Dir fehlt das Werkzeug dafür. | You are missing the tool for this.")
		"nein":
			Spielzustand.herstellen = {}
			_system(String(m.get("text", "Das geht hier nicht.")))
	Spielzustand.herstell_melden(m)

## ───── Auftrag an den Server (Server & Systeme #672, Grundsatz „Server statt App-Code“, nach Build 119) ─────
## Die App schickt nur die Absicht {t:"auftrag", ziel:{art, id | x,y}, dann:{…}}. Der Server läuft hin, wählt den Standplatz und führt „dann“ aus.
## Antworten: {t:"auftrag", phase:"unterwegs"|"da"|"ab", text?}. bei_da: der App-Teil bei Ankunft (z. B. ein Fenster öffnen).
## Kann der Server das nicht (Merkmal „auftrag“ im hallo bzw. nachladbar server.kann), gilt der alte Weg hingehen() als Rückfall.
var _kann := {}
var _auftrag_da: Callable
## server.aus (nachladbar): Merkmale, die die App trotz Meldung des Servers NICHT nutzt (Notschalter ohne Build, z. B. bei einem Serverfehler)
func kann(merkmal: String) -> bool:
	if merkmal in Werte.liste("server.aus", []):
		return false
	return _kann.has(merkmal) or merkmal in Werte.liste("server.kann", [])

func auftrag(ziel: Dictionary, dann, bei_da: Callable, stand := Vector2.INF, ziel_pos := Vector2.INF, weit := 0.0) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	# ohne „dann“ (Laden, Kontor: nur ein Fenster öffnen) lehnt der Server ab („Das geht so nicht.“, Gesamttest 17.12.) → alter Weg,
	# bis der Server „auftrag_ohne_dann“ meldet
	if kann("auftrag") and (dann is Dictionary or kann("auftrag_ohne_dann")):
		_ankunft = {}
		_auftrag_da = bei_da
		var m := {"t": "auftrag", "ziel": ziel}
		if dann is Dictionary:
			m["dann"] = dann
		_senden(m)
		return
	hingehen(stand, func():
		if dann is Dictionary:
			_senden(dann)
		if bei_da.is_valid():
			bei_da.call(), ziel_pos, weit)

func _auftrag_antwort(m: Dictionary) -> void:
	match String(m.get("phase", "")):
		"da":
			var f := _auftrag_da
			_auftrag_da = Callable()
			if f.is_valid():
				f.call()
		"ab":
			_auftrag_da = Callable()
			if String(m.get("text", "")) != "":
				Spielzustand.melden(String(m["text"]), "fehler")

## ───── Aktionsmenü vom Server (Grundsatz „Server statt App-Code“, Merkmal „aktionen“) ─────
## App: {t:"aktionen", ziel:{art,id}} → Server: {t:"aktionen", ziel, kopf?, liste:[{id, text, sym?, haupt?}]}. Wahl: {t:"aktion", ziel, id}.
## aktionen_fragen wartet höchstens aktionen.warten Sekunden (nachladbar) auf alle Antworten; was fehlt, bleibt beim eigenen Menü (Rückfall).
var _aktionen_offen := {}   ## Schlüssel "art:id" → Antwort oder null
var _aktionen_fertig: Callable
func aktionen_fragen(ziele: Array, fertig: Callable) -> void:
	if not kann("aktionen") or ziele.is_empty():
		fertig.call({})
		return
	_aktionen_offen = {}
	_aktionen_fertig = fertig
	for z in ziele:
		_aktionen_offen["%s:%s" % [z.get("art", ""), z.get("id", "")]] = null
		_senden({"t": "aktionen", "ziel": z})
	get_tree().create_timer(Werte.zahl("aktionen.warten", 0.6)).timeout.connect(_aktionen_schluss)

func _aktionen_antwort(m: Dictionary) -> void:
	var z: Dictionary = m.get("ziel", {}) if m.get("ziel") is Dictionary else {}
	var k := "%s:%s" % [z.get("art", ""), z.get("id", "")]
	if not _aktionen_offen.has(k) or not _aktionen_fertig.is_valid():
		return
	_aktionen_offen[k] = m
	if not _aktionen_offen.values().has(null):
		_aktionen_schluss()

func _aktionen_schluss() -> void:
	if not _aktionen_fertig.is_valid():
		return
	var f := _aktionen_fertig
	_aktionen_fertig = Callable()
	var aus := {}
	for k in _aktionen_offen:
		if _aktionen_offen[k] is Dictionary:
			aus[k] = _aktionen_offen[k]
	f.call(aus)

func aktion(ziel: Dictionary, id: String) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_senden({"t": "aktion", "ziel": ziel, "id": id})

## ───── Hingehen, dann etwas tun (Laden, Bank, Gespräch – der Server prüft jeweils die Nähe) ─────
## stand: Standplatz in Godot-Feldern (die Welt wählt ihn); INF = gleich
## ziel/weit (optional): Stelle der Figur und Reichweite des Servers (Gespräch: questbau REDE_WEIT 3,5). Dann zählt „angekommen“ erst
## in Reichweite der Figur; bleibt der Held vorher stehen (Figur im Weg), läuft er einmal direkt zur Figur nach. Vorher (Build 114, Wenzel neben Odo):
## Held blieb bis 2,5 vor dem Stehplatz stehen, der schon 2 neben der Figur lag → Server: „Geh näher …“.
func hingehen(stand: Vector2, tun: Callable, ziel := Vector2.INF, weit := 0.0) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	var nah: bool = ziel == Vector2.INF or not Spielzustand.held.has("pos") or Spielzustand.held.pos.distance_to(ziel) <= weit - 0.5
	if stand != Vector2.INF and Spielzustand.held.has("pos") and (Spielzustand.held.pos.distance_to(stand) > 0.6 and not (ziel != Vector2.INF and nah)):
		_lauf_nach(stand)
		_ankunft = {"stand": stand, "tun": tun, "seit": Time.get_ticks_msec(), "ziel": ziel, "weit": weit}
		return
	_ankunft = {}
	_pos_melden(true)
	tun.call()

# ───── Boden: aufheben (inventar.ts bodenAufheben: nur was man sieht und auf dessen Feld man steht) ─────
## ids: Kennungen aus Spielzustand.boden (mehrere = „Alles aufheben“); stand: Feld zum Hinlaufen (INF = gleich).
## Fehlertexte des Servers („Dein Rucksack ist voll.“, „Stell dich auf das Feld …“) kommen als Systemzeile in den Chat.
func aufheben(ids: Array, stand := Vector2.INF) -> void:
	var liste: Array = ids.map(func(x): return int(x)).slice(0, 50)
	if liste.is_empty():
		return
	hingehen(stand, func():
		var p: Vector2 = Spielzustand.held.get("pos", Vector2.ZERO)
		var m := {"t": "aufheben", "x": snappedf(p.x + URSPRUNG, 0.01), "y": snappedf(p.y + URSPRUNG, 0.01)}
		if liste.size() == 1: m["id"] = liste[0]
		else: m["ids"] = liste
		_senden(m))

func _boden(liste: Array) -> void:
	var d := {}
	for b in liste:
		if b is Dictionary and b.has("i"):
			d[int(b.i)] = {"g": String(b.get("g", "")), "n": int(b.get("n", 1)), "pos": Vector2(float(b.get("x", 0)) - URSPRUNG, float(b.get("y", 0)) - URSPRUNG), "haufen": b.has("h") and b.h != null}
	Spielzustand.boden_setzen(d)

# ───── Fähre und Schiffe (server/src/faehre.ts, schiffe.ts; Daten: Netz.reisen()) ─────
var _reisen := {}
## {faehren: [{id, dauer, a: {name, region, x, y, ankunft}, b: {…}}], haefen: [{id, name, region, kapitaen: {name, x, y, blick}, schiff: {x, y, dreh}}], faehre_nah, kapitaen_nah}
func reisen() -> Dictionary:
	if _reisen.is_empty():
		var f := FileAccess.open("res://netz/reisen.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _reisen = d
	return _reisen

## Fähre: am Anleger (stand ≤ 3 Felder) übersetzen; Ablauf als Spielzustand.reise_ereignis (ab → nach dauer s: an; nein mit text)
func faehre(id: String, stand := Vector2.INF) -> void:
	hingehen(stand, func(): _senden({"t": "faehre", "id": id}))

## Schiff: am Kapitän die Ziele erfragen (reise_ereignis tat „ziele“: ziele [{id, name, preis}], neu = Hafen eben entdeckt)
func schiff_ziele(stand := Vector2.INF) -> void:
	hingehen(stand, func(): _senden({"t": "schiff", "tat": "ziele"}))

## … und hinfahren (kostet Splitter; reise_ereignis ab → an)
func schiff_fahren(nach: String) -> void:
	_pos_melden(true)
	_senden({"t": "schiff", "tat": "fahren", "nach": nach})

## Überfahrt: erst „ab“ (die Oberfläche blendet ab / zeigt die Fahrt), nach der Dauer versetzen und „an“
func _ueberfahrt(art: String, m: Dictionary, dauer: float) -> void:
	var e := {"art": art, "tat": "ab", "von": m.get("von", ""), "nach": m.get("nach", ""), "name": m.get("name", m.get("nach", "")), "dauer": dauer,
		"bis": Time.get_ticks_msec() + int(dauer * 1000.0), "preis": m.get("preis", 0)}
	Spielzustand.reise_melden(e)
	await get_tree().create_timer(dauer).timeout
	_versetzen(float(m.x), float(m.y))
	var an := e.duplicate()
	an["tat"] = "an"
	Spielzustand.reise_melden(an)

# ───── Laden (shared/laeden.ts; Nähe zum Händler prüft der Server: KAUF_WEIT) ─────
func laden_kaufen(laden_id: String, gegenstand_id: String) -> void:
	_pos_melden(true)
	_senden({"t": "kaufen", "laden": laden_id, "g": gegenstand_id})

## Rucksackfach platz verkaufen (menge Stück; Händler nehmen, was sie führen, der Trödler alles Handelbare)
func laden_verkaufen(laden_id: String, platz: int, menge := 1) -> void:
	_pos_melden(true)
	_senden({"t": "verkaufen", "laden": laden_id, "fach": platz, "n": maxi(1, menge)})

# ───── Bank (nah an einem Schalter oder Bankmitarbeiter) ─────
## m: {tat:"ein"|"ab", g, menge (0 = alle), tab?, fach?} · {tat:"alles", was:"rucksack"|"ausruestung"} · {tat:"platzhalter", platzhalter} · {tat:"tab", g, tab} · {tat:"tauschen", a, b}
## Den Stand der Bank liefert das Inventar (Spielzustand.inventar.roh.bank / tabs / platzhalter).
# ───── Etappe 1: Jagdaufträge (server/src/jagd.ts, shared/jagd.ts; Web: client/src/jagd.ts) ─────
## m ohne t: {tat:"tafel", id} · {tat:"tauschen", id} · {tat:"waehlen", nr} · {tat:"abbrechen"} · {tat:"stand"}
func jagd_senden(m: Dictionary) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	var n := m.duplicate()
	n["t"] = "jagd"
	if String(n.get("tat", "")) == "tafel" or String(n.get("tat", "")) == "tauschen":
		_pos_melden(true)
	_senden(n)

func _jagd(m: Dictionary) -> void:
	if m.has("fehler"):
		_system(String(m.fehler))
		return
	if String(m.get("dialog", "")) == "schonAuftrag" and m.get("auftrag") is Dictionary:
		_jagd_stand(m)
		Spielzustand.jagd_zeigen.emit({"art": "dialog", "tafel": String(m.get("tafel", "")), "kosten": int(m.get("kosten", 5)), "genug": bool(m.get("genug", false))})
		return
	if m.get("laden") is Dictionary:   # Jagdmarken-Laden (Nutzer 16.12., Server #600): {tafel, waren:[{id, name, preis}], marken}
		var L: Dictionary = m.laden
		Spielzustand.jagd["marken"] = int(L.get("marken", Spielzustand.jagd.get("marken", 0)))
		Spielzustand.jagd_zeigen.emit({"art": "laden", "tafel": String(L.get("tafel", "")), "waren": L.get("waren", []), "marken": int(L.get("marken", 0))})
		return
	if m.get("gekauft") is Dictionary:   # danach kommt der Stand; das offene Laden-Fenster bekommt die neuen Marken
		var gk: Dictionary = m.gekauft
		Spielzustand.jagd["marken"] = int(m.get("marken", Spielzustand.jagd.get("marken", 0)))
		_system("Gekauft: %s (−%d Jagdmarken) | Bought: %s (−%d hunt marks)" % [String(gk.get("name", "")), int(gk.get("preis", 0)), String(gk.get("name", "")), int(gk.get("preis", 0))])
		Spielzustand.jagd_geaendert.emit()
		return
	if m.get("angebote") is Array:
		if (m.angebote as Array).is_empty():
			_system("Gerade hat die Jagdmeisterin nichts Passendes für dich. | The huntmaster has nothing suitable for you right now.")
		else:
			Spielzustand.jagd_zeigen.emit({"art": "angebote", "angebote": m.angebote})
		return
	if m.get("abschuss") is Dictionary:
		var a: Dictionary = m.abschuss
		var A = Spielzustand.jagd.get("auftrag")
		if A is Dictionary and String(A.get("typ", "")) == String(a.get("typ", "")):
			A["ist"] = int(a.get("ist", 0))
			Spielzustand.jagd_geaendert.emit()
		var name := String(A.get("name", a.get("typ", ""))) if A is Dictionary else String(a.get("typ", ""))
		if int(a.get("ist", 0)) < int(a.get("soll", 0)):
			_system("Jagdauftrag: %d/%d %s | Hunt: %d/%d %s" % [int(a.ist), int(a.soll), name, int(a.ist), int(a.soll), name])
		return
	if m.get("fertig") is Dictionary:
		var f: Dictionary = m.fertig
		var l: Dictionary = f.get("lohn", {}) if f.get("lohn") is Dictionary else {}
		Spielzustand.melden("Jagdauftrag erfüllt! %d × %s · +%d Splitter · +%d Jagdmarken | Hunt complete! %d × %s · +%d shards · +%d hunt marks" % [int(f.get("n", 0)), String(f.get("name", "")), int(l.get("splitter", 0)), int(l.get("marken", 0)), int(f.get("n", 0)), String(f.get("name", "")), int(l.get("splitter", 0)), int(l.get("marken", 0))], "erfolg")
		return
	if m.has("abgebrochen"):
		var k := int(m.get("kosten", 0))
		_system(("Auftrag abgebrochen (−%d Jagdmarken). | Hunt cancelled (−%d hunt marks)." % [k, k]) if k > 0 else "Auftrag abgebrochen. | Hunt cancelled.")
		return
	if m.has("auftrag"):
		_jagd_stand(m)

func _jagd_stand(m: Dictionary) -> void:
	Spielzustand.jagd = {"auftrag": m.get("auftrag") if m.get("auftrag") is Dictionary else null, "marken": int(m.get("marken", Spielzustand.jagd.get("marken", 0))), "abbruchFrei": bool(m.get("abbruchFrei", false))}
	Spielzustand.jagd_geaendert.emit()

func jagd_an() -> bool:
	return etappe_an(1)

# ───── Etappe 2: Lichtergrotte (server/src/grotte.ts, shared/lichtergrotte*.ts; Web: client/src/grotte.ts, welt3d/grotteimraum.ts) ─────
## m ohne t: {tat:"start", welt:true} (am Grottenmund) · {tat:"tippe", i} (Irrwisch) · {tat:"ende"} · {tat:"info"} · {tat:"kiste", bank?:true} · {tat:"kaufen", id}
func grotte_senden(m: Dictionary) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	var n := m.duplicate()
	n["t"] = "grotte"
	if String(n.get("tat", "")) == "start":
		_pos_melden(true)   # der Server prüft die Nähe zum Grottenmund an der Server-Stelle
	_senden(n)

func grotte_an() -> bool:
	return etappe_an(2)

## Läuft gerade ein Durchgang in der Grotte (Raum in der Welt)?
func grotte_laeuft() -> bool:
	return bool(Spielzustand.grotte.get("laeuft", false))

func _grotte(m: Dictionary) -> void:
	var g: Dictionary = Spielzustand.grotte
	match String(m.get("tat", "")):
		"start":
			g["karte"] = m.get("karte", {}) if m.get("karte") is Dictionary else {}
			g["welt"] = bool(g["karte"].get("welt", false))
			g["laeuft"] = true
			g["stand"] = {}
			g["ende"] = {}
			g["fehler"] = ""
			_system("Lichtergrotte: der erste Durchgang ist frei. | Glimmer Grotto: your first run is free." if bool(m.get("erster", false)) else "Lichtergrotte: Eintritt bezahlt. | Glimmer Grotto: entry paid.")
		"stand":
			g["stand"] = m
			var ev: Array = m.get("ev", []) if m.get("ev") is Array else []
			if "laterne_aus" in ev:
				_system("Eine Laterne ist erloschen. Bring ihr drei Kristalle. | A lantern has gone out. Bring it three crystals.")
		"ende":
			g["laeuft"] = false
			g["stand"] = {}
			g["ende"] = m
			g["kiste"] = {}
			grotte_senden({"tat": "info"})   # Marken und Funken nach dem Durchgang
			Spielzustand.grotte = g
			Spielzustand.grotte_geaendert.emit()
			Spielzustand.grotte_zeigen.emit()
			return
		"info":
			g["info"] = m
		"kiste":
			g["kiste"] = m
		"nein":
			g["fehler"] = String(m.get("text", ""))
			_system(String(m.get("text", "")))
		"text":
			g["meldung"] = String(m.get("text", ""))
			_system(String(m.get("text", "")))
	Spielzustand.grotte = g
	Spielzustand.grotte_geaendert.emit()

## Etappe 1, Lagerscheine: sind sie in dieser Welt an? (Etappen-Schalter wie shared/lagerschein.ts lagerscheinAn = teilAn(1))
func lagerschein_an() -> bool:
	return etappe_an(1)

## Lagerschein einlösen – NUR an der Bank (Regel des Nutzers 30.11., Server #575): {t:"bank", tat:"einloesen", fach, menge (0 = alle)}.
## Der Server prüft Nähe, Weg und Sicht wie bei allen Bank-Taten (Schalter, Bankier oder Kiste).
func schein_einloesen(fach: int, menge: int) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	bank_bitten({"tat": "einloesen", "fach": fach, "menge": menge})

## „Benutzen auf“: Schein gewählt, wartet auf einen Bankschalter/Bankier/eine Bankkiste (orte.gd); verfällt nach SCHEIN_WARTEN_MS
const SCHEIN_WARTEN_MS := 30000
var _schein_wartet := {}
func schein_waehlen(fach: int) -> void:
	_schein_wartet = {"fach": fach, "seit": Time.get_ticks_msec()}

## Gewählter Schein (Fach) oder -1; nimmt ihn dabei heraus
func schein_nehmen() -> int:
	if _schein_wartet.is_empty() or Time.get_ticks_msec() - int(_schein_wartet.seit) > SCHEIN_WARTEN_MS:
		_schein_wartet = {}
		return -1
	var f := int(_schein_wartet.fach)
	_schein_wartet = {}
	return f

func schein_gewaehlt() -> bool:
	return not _schein_wartet.is_empty() and Time.get_ticks_msec() - int(_schein_wartet.seit) <= SCHEIN_WARTEN_MS

## Etappe 1, Reise-Schmuck (shared/schmuck.ts → netz/schmuck.json): {g: {ladungen, ziele: [{id, name}]}}
var _schmuck := {}
func reise_schmuck() -> Dictionary:
	if _schmuck.is_empty():
		var f := FileAccess.open("res://netz/schmuck.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _schmuck = d
	return _schmuck

## Übrige Ladungen eines Reise-Schmucks (Daten.reise; fehlt = voll), -1 für anderen Schmuck (wie shared/schmuck.ts reiseRest)
func reise_rest(g: String, d) -> int:
	var R: Dictionary = reise_schmuck().get(g, {})
	if R.is_empty():
		return -1
	var voll := int(R.get("ladungen", 0))
	# Seit 16.12.: ohne „reise“ ist das Stück LEER (frisch gekauft/erbeutet, am Bindestein aufladen); „frei“ = Altbestand, voll
	if d is Dictionary and d.get("reise") != null:
		return clampi(int(d["reise"]), 0, voll)
	if d is Dictionary and d.get("frei", false):
		return voll
	return 0

## Daten eines Rucksack-Fachs (Spielzustand.inventar.roh.faecher[i].d) oder null
func fach_daten(i: int):
	var roh = Spielzustand.inventar.get("roh", {})
	if roh is Dictionary and roh.get("faecher") is Array and i >= 0 and i < (roh["faecher"] as Array).size():
		var f = roh["faecher"][i]
		if f is Dictionary:
			return f.get("d")
	return null

## Reise-Schmuck reiben: angelegt (wo = {"platz": "hals"}) oder aus dem Rucksack (wo = {"fach": i}); ziel = id aus reise_schmuck()
func schmuck_reiben(ziel: String, wo: Dictionary) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_pos_melden(true)
	var m := {"t": "schmuck", "ziel": ziel}
	m.merge(wo)
	_senden(m)

## Handelskontor: {tat: "stand"} · {tat:"buch", g} · {tat:"einstellen", art, g, menge, preis} · {tat:"zurueck", id} · {tat:"abholen", g, n?, ziel} – nur am Kontor
func markt_senden(m: Dictionary) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_pos_melden(true)
	var n := m.duplicate()
	n["t"] = "markt"
	_senden(n)

## Handelskontor an? (Teil des großen Updates, Etappe 1 je Welt wie shared/kontor.ts marktAn)
func markt_an() -> bool:
	return etappe_an(1)

## Kontore (netz/kontore.json aus stationen_orte.json „kontore“): {weit, kontore: [{id, name, x, y}]} in Godot-Feldern
var _kontore = null
func kontore() -> Dictionary:
	if _kontore == null:
		_kontore = {"weit": 3.5, "kontore": []}
		if FileAccess.file_exists("res://netz/kontore.json"):
			var d = JSON.parse_string(FileAccess.get_file_as_string("res://netz/kontore.json"))
			if d is Dictionary:
				_kontore = d
	return _kontore

func bank_bitten(m: Dictionary) -> void:
	_pos_melden(true)
	var n := m.duplicate()
	n["t"] = "bank"
	_senden(n)

# ───── Gespräche und Quests (server: rede/antwort → dialog) ─────
## Einen NPC ansprechen (id wie in Spielzustand.npcs, z. B. „jori“); mit stand erst hingehen
## Gesprächswunsch an den Server. Antwortet er nicht mit einem Gespräch („Hier ist niemand.“ = gerade kein Quest-Dialog) oder gar nicht (REDE_WARTEN),
## sagt die Figur ihren eigenen Spruch (Spielzustand.npc_ersatz → hud/npcrede.gd). Regel des Nutzers 16.12.: „Sprechen“ bringt immer etwas.
const REDE_WARTEN := 2.5
var _rede_npc := ""
var _rede_nr := 0
func npc_ansprechen(npc: String, stand := Vector2.INF) -> void:
	var warten := func():   # kommt keine Antwort, sagt die Figur ihren eigenen Spruch
		_rede_npc = npc
		_rede_nr += 1
		var nr := _rede_nr
		get_tree().create_timer(Werte.zahl("npc.rede_warten", REDE_WARTEN)).timeout.connect(func():
			if _rede_nr == nr and _rede_npc == npc:   # keine Antwort gekommen
				_rede_npc = ""
				Spielzustand.npc_ersatz.emit(npc))
	auftrag({"art": "npc", "id": npc}, {"t": "rede", "npc": npc}, warten, stand,
		Spielzustand.npcs.get(npc, {}).get("pos", Vector2.INF) if Spielzustand.npcs.get(npc, {}).get("pos") is Vector2 else Vector2.INF,
		Werte.zahl("npc.rede_weit", 3.5))   # Reichweite wie questbau.ts REDE_WEIT

## Antwort des Servers auf „rede“: ohne Gespräch („Hier ist niemand.“) spricht die Figur ihren Spruch; true = ersetzt (kein Dialogfenster)
func _rede_ersatz(m: Dictionary) -> bool:
	var npc := _rede_npc
	_rede_npc = ""
	if npc == "" or m.get("dialog") is Dictionary or m.get("zeilen") is Array or not m.has("fehler"):
		return false
	var f := String(m.get("fehler", ""))
	if f == "Hier ist niemand." or f == "Einen Moment …" or f.begins_with("Aufträge gibt es mit Konto"):
		Spielzustand.npc_ersatz.emit(npc)
	else:
		_system(f)   # z. B. „Geh näher an … heran.“
	return true

func dialog_antwort(npc: String, id: String) -> void:
	_pos_melden(true)
	_senden({"t": "antwort", "npc": npc, "a": id})

func dialog_zu() -> void:
	_senden({"t": "dialogzu"})
	Spielzustand.dialog_setzen({"npc": String(Spielzustand.dialog.get("npc", "")), "ende": true})

## Quest verfolgen (nur auf dem Gerät, wie im Web): eine aktive Quest steht dann als „verfolgt“ in Spielzustand.quests
func quest_verfolgen(id: String, an := true) -> void:
	_verfolgt = id if an else ("" if _verfolgt == id else _verfolgt)
	var cf := ConfigFile.new()
	cf.load("user://netz.cfg")
	cf.set_value("quest", "verfolgt", _verfolgt)
	cf.save("user://netz.cfg")
	_quests_melden()

# ───── Questmarker und Questobjekte (netz/questlogik.gd, wie questbau.ts) ─────
var _quests_daten: Array = []
func quests_daten() -> Array:
	if _quests_daten.is_empty():
		var f := FileAccess.open("res://netz/quests.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Array: _quests_daten = d
	return _quests_daten

func _stand(id: String) -> String:
	return String(_quest_roh.get(id, ""))

## Zeigt die Quest Marker? Wie quest3d.ts: die verfolgte Quest, Einsteiger-Quests und die Einführung, solange sie noch neu ist
func _zaehlt(q: Dictionary) -> bool:
	return q.id == _verfolgt or q.einsteiger or (q.einfuehrung and NetzQuestlogik.lage(q, _stand(q.id)).phase == "neu")

## Marker über einer Figur (id wie in Spielzustand.npcs): "!" (Auftrag/nächster Schritt), "?" (abgeben), "" (nichts). Neu rechnen bei quests_geaendert.
func quest_marker(npc: String) -> String:
	return NetzQuestlogik.zeichen_alle(quests_daten(), _stand, npc, _zaehlt)

## Questobjekte, die gerade in der Welt stehen: [{quest, id, name, pos (Godot-Felder), modell (zaun|ruten|stelle…), tat (untersuchen|aufheben|benutzen),
## tat_text, weit, weg (schon aufgehoben – nicht zeigen), heil (repariert zeigen), leuchtet (jetzt dran: Leuchtring)}]. Neu holen bei quests_geaendert.
func quest_objekte() -> Array:
	var aus: Array = []
	for q in quests_daten():
		var s := _stand(q.id)
		var ph: String = NetzQuestlogik.lage(q, s).phase
		for O in q.objekte:
			var L: Dictionary = NetzQuestlogik.objekt_lage(q, s, O)
			aus.append({"quest": q.id, "id": O.id, "name": O.name, "pos": Vector2(O.x, O.y), "modell": O.modell, "tat": O.tat, "tat_text": O.tatText,
				"weit": O.weit, "weg": L.weg, "heil": L.heil, "leuchtet": L.leuchtet, "laeuft": ph == "laeuft"})
	return aus

## Questobjekt antippen (untersuchen, aufheben, benutzen): hingehen, dann fragt der Server (Antworttext als Systemzeile, neue Stände über quests_geaendert)
func quest_ding(id: String, stand := Vector2.INF) -> void:
	hingehen(stand, func():
		var p: Vector2 = Spielzustand.held.get("pos", Vector2.ZERO)
		_senden({"t": "qding", "id": id, "x": snappedf(p.x + URSPRUNG, 0.01), "y": snappedf(p.y + URSPRUNG, 0.01)}))

## Lohn einer abholbereiten Quest abholen („Okay“ im Abschlussfenster; wahl: gewählter Gegenstand bei Auswahl-Lohn)
func quest_abholen(id: String, wahl := "") -> void:
	_senden({"t": "abholen", "id": id, "wahl": wahl})

## Quest-Details für das Questfenster: zu jeder Quest, die der Spieler begonnen hat, die Phase und je Schritt erledigt/möglich (wie questbau.ts erledigt/moeglich)
func _quest_details() -> Dictionary:
	var d := {}
	for q in quests_daten():
		var s := _stand(q.id)
		if s == "":
			continue
		var schritte: Array = []
		for st in q.schritte:
			schritte.append({"id": String(st.id), "erledigt": NetzQuestlogik.erledigt(q, s, st.id), "moeglich": NetzQuestlogik.moeglich(q, s, st.id)})
		d[q.id] = {"titel": String(q.titel), "phase": String(NetzQuestlogik.lage(q, s).phase), "schritte": schritte}
	return d

func _quests_melden() -> void:
	if _verfolgt == "":
		var cf := ConfigFile.new()
		if cf.load("user://netz.cfg") == OK:
			_verfolgt = String(cf.get_value("quest", "verfolgt", ""))
	var d := {}
	for id in _quest_roh:
		d[id] = "verfolgt" if id == _verfolgt and String(_quest_roh[id]) not in ["", "fertig"] else _quest_roh[id]
	Spielzustand.quests_roh = _quest_roh.duplicate()
	Spielzustand.quest_details = _quest_details()
	Spielzustand.quests_setzen(d, int(Spielzustand.questpunkte))

# ───── Kampfstil und Autoangriff (Kampfwelt) ─────
## Spezialangriff für den nächsten Angriff markieren (an = true) oder die Markierung zurücknehmen (wie der Knopf im Web, ez-spezial).
## Stand: Spielzustand.held.spezial = {energie 0–100, markiert, kann}; „kann“ heißt: die Waffe hat einen Spezialangriff und ist geladen.
func spezial(an: bool) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_kanal({"t": "spezial", "an": an})

## Stehen bleiben (Laufziel verwerfen; der Server hält den Helden an). Wie der Web-Client beim Verlassen des Kampfs.
func halt() -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_ankunft = {}
	_kanal({"t": "halt"})

## Laufrichtung (Stick/Tasten, x und y von −1 bis 1; (0, 0) = stehen). Im Web heute ungenutzt (Laufen nur per Tippen), für einen Stick im HUD.
var _richtung_gesendet := {"x": 0.0, "y": 0.0, "t": -1e9}
func richtung(x: float, y: float) -> void:
	x = clampf(x, -1.0, 1.0); y = clampf(y, -1.0, 1.0)
	var j := Time.get_ticks_msec()
	var g := _richtung_gesendet
	if (x == g.x and y == g.y) or (j - g.t < 60 and Vector2(x, y).distance_to(Vector2(g.x, g.y)) < 0.4 and (x != 0.0 or y != 0.0)):
		return   # gleich oder zu dicht hintereinander (wie kampf.ts)
	_richtung_gesendet = {"x": x, "y": y, "t": j}
	_aktiv_zuletzt = j
	_kanal({"t": "richtung", "x": snappedf(x, 0.01), "y": snappedf(y, 0.01)})

## i: Index des Stils der Kampfart (1 = Standard, wie STILE in shared/kampfwerte.ts); art nur zur Anzeige
func stil_setzen(art: String, i: int) -> void:
	_stil_art = art
	_kanal({"t": "stil", "stil": i})

## an: wer mich angreift, bekommt sofort Antwort; aus: nur angetippte Gegner
func autoangriff_setzen(an: bool) -> void:
	_kanal({"t": "auto", "an": an})

## Gespeicherte Kampfeinstellungen dem Server geben. Der Server kennt sie nur je Verbindung (Standard: Stil 1 „ausgewogen“, Autoangriff an) und
## fragt nicht nach – ohne dieses Senden zeigt die Anzeige nach dem Anmelden den gespeicherten Stil, der Server rechnet aber mit dem Standard.
## Wie das Web (kampf.ts: bei jedem Beitritt und bei jeder Waffenänderung „auto“ + „stil“). Die Datei gehört dem HUD (hud/fenster_stil.gd: user://hud_kampf.cfg, [stil] <art>, [kampf] auto).
const KAMPF_DATEI := "user://hud_kampf.cfg"
var _stil_art := ""
func kampfart_jetzt() -> String:
	var inv: Dictionary = Spielzustand.inventar
	var wid := ""
	if inv.get("ausgeruestet") is Dictionary:
		wid = String((inv["ausgeruestet"] as Dictionary).get("waffe", ""))
	if wid == "":
		return "nah"
	var art := String(gegenstand(wid).get("art", ""))
	if art in ["Bogen", "Kurzbogen", "Schildbogen", "Armbrust"]:
		return "fern"
	if art in ["Stab", "Zauberbuch"]:
		return "magie"
	return "nah"

## Gespeicherter Stil-Index der Kampfart (1 = Standard); die Server-Prüfung (stilPruefen) fängt Ungültiges ab
func stil_gespeichert(art: String) -> int:
	var cf := ConfigFile.new()
	if cf.load(KAMPF_DATEI) == OK:
		return clampi(int(cf.get_value("stil", art, 1)), 0, 3)
	return 1

func autoangriff_gespeichert() -> bool:
	var cf := ConfigFile.new()
	if cf.load(KAMPF_DATEI) == OK:
		return bool(cf.get_value("kampf", "auto", true))
	return true

func kampfeinstellungen_senden() -> void:
	_stil_art = kampfart_jetzt()
	_kanal({"t": "auto", "an": autoangriff_gespeichert()})
	_kanal({"t": "stil", "stil": stil_gespeichert(_stil_art)})

func _kampfeinstellungen_pruefen() -> void:
	if _kanal_offen and kampfart_jetzt() != _stil_art:
		kampfeinstellungen_senden()

# ───── Heimteleport (Knopf „Teleport“, Taste T; wie welt/anschluss.ts teleport + welt.ts teleportFragen) ─────
const HEIM := Vector2(6448.0, 6437.5)   # shared/wegstein.ts HEIM (Waldmark)
func heimteleport() -> void:
	if _region == "waldmark":
		_system("Du bist schon in der Waldmark – der Teleport bringt dich von überall hierher zurück. | You are already in Waldmark – the teleport brings you back here from anywhere.")
		return
	_senden({"t": "teleport"})   # der Server prüft die Pause (5 Minuten je Konto) und antwortet {t:"teleport", ok, rest, x, y}

func _heimteleport_antwort(m: Dictionary) -> void:
	if m.get("ok", false):
		_versetzen(float(m.get("x", HEIM.x)), float(m.get("y", HEIM.y)))   # gestreute Ankunft vom Server, sonst HEIM
	elif m.has("text") and String(m.get("text", "")) != "":
		_system(String(m.text))
	elif bool(m.get("kampf", false)):   # #590: erst 15 s nach dem Kampf ({ok:false, rest, kampf:true}); der Server schickt den Text meist mit
		var s := maxi(1, int(float(m.get("rest", 0)) / 1000.0 + 0.999))
		_system("Du bist noch im Kampf – in %d s geht es. | You are still in combat – you can teleport in %d s." % [s, s])
	else:
		var rest := int(float(m.get("rest", 0)) / 1000.0 + 0.999)
		var zeit := ("%d:%02d Minuten" % [rest / 60, rest % 60]) if rest >= 60 else ("%d Sekunden" % maxi(1, rest))
		_system("Der Teleport sammelt noch Kraft – noch %s. | The teleport is still gathering strength – %s left." % [zeit, zeit])

# ───── Wegstein (server: wegstein → Stelle; der Held wird versetzt) ─────
func wegstein_reiben(ziel: String) -> void:
	_senden({"t": "wegstein", "ziel": ziel})

# ───── Etappe 1: Splitternetz (shared/splitternetz.ts → netz/splitternetz.json) ─────
var _netz := {}
func splitternetz() -> Dictionary:
	if _netz.is_empty():
		var f := FileAccess.open("res://netz/splitternetz.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _netz = d
	return _netz

func splitternetz_an() -> bool:
	return etappe_an(1)

func _merker_hat(m: String) -> bool:
	var roh = Spielzustand.inventar.get("roh", {})
	return roh is Dictionary and roh.get("merker") is Array and m in roh["merker"]

func _quest_gilt(qid: String, wenn) -> bool:
	for q in quests_daten():
		if String(q.get("id", "")) == qid:
			return NetzQuestlogik.gilt(q, _stand(qid), wenn)
	return false

## Ist der Stein frei? Wie shared/splitternetz.ts steinFrei: gesetzt UND (Quest | gebunden (Merker splitterstein_<id>) | altes Wegstein-Ziel war frei)
func stein_frei(st: Dictionary) -> bool:
	if not st.has("x") or st.has("spaeter"):
		return false
	if st.get("quest") is Dictionary:
		return _quest_gilt(String(st.quest.id), st.quest.get("wenn"))
	if _merker_hat("splitterstein_" + String(st.id)):
		return true
	var alt := String(st.get("ersetzt", ""))
	if alt != "":
		for z in splitternetz().get("alt", []):
			if String(z.id) == alt:
				return _quest_gilt(String(z.quest), z.get("wenn"))
	return false

## Ziele des Wegsteins: mit Splitternetz die freien Steine, sonst die freien alten Ziele (shared/wegstein.ts wegzieleFrei) – [{id, name}]
func wegziele() -> Array:
	var aus: Array = []
	if splitternetz_an():
		for st in splitternetz().get("steine", []):
			if stein_frei(st):
				aus.append({"id": String(st.id), "name": String(st.name)})
	else:
		for z in splitternetz().get("alt", []):
			if _quest_gilt(String(z.quest), z.get("wenn")):
				aus.append({"id": String(z.id), "name": String(z.name)})
	return aus

## Splitterstein zum Interaktionsnamen „splitterstein_<id>“ (Weltdaten), {} wenn unbekannt
func splitterstein(id: String) -> Dictionary:
	for st in splitternetz().get("steine", []):
		if String(st.id) == id:
			return st
	return {}

## Am Stein binden (250 Splitter, der Server prüft Nähe, Preis, Quest) → Antwort „splitterstein“ als Systemzeile
func stein_binden(id: String) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_pos_melden(true)
	_senden({"t": "splitterstein", "id": id})

## Held an eine neue Stelle (Weltfelder) setzen: Kampfwelt verlassen und dort neu betreten (wie kampfVersetzt im Web)
## tor = true: Tür, Treppe, Ausgang in der Welt (wie kampfVersetzt im Web: abreise tp false); sonst Teleport (Wegstein, Fähre …)
func _versetzen(wx: float, wy: float, tor := false) -> void:
	Ton.effekt("teleport")   # Wegstein, Heimteleport, Zurück: Versetzen = Teleportklang
	_kanal({"t": "abreise", "tp": not tor})
	if _ws != null and _kanal_offen:
		_ws.send_text("K!" + JSON.stringify({"t": "zu", "code": 1000, "grund": ""}))
	_kanal_offen = false
	_eintritt = Vector2(wx - URSPRUNG, wy - URSPRUNG)
	Spielzustand.held_setzen({})
	for id in Spielzustand.gegner.keys(): Spielzustand.gegner_entfernen(id)
	for id in Spielzustand.spieler.keys(): Spielzustand.spieler_entfernen(id)
	_kanal_auf()

# ───── Handel zwischen Spielern (server/src/handel.ts; nur nah, ein Feld – erst hingehen) ─────
func handel_fragen(name: String) -> void:
	_pos_melden(true)
	_senden({"t": "handel", "tat": "anfrage", "an": name})

func handel_anfrage_annehmen(von: String) -> void:
	_pos_melden(true)
	_senden({"t": "handel", "tat": "annehmen_anfrage", "von": von})

## posten: [[gegenstand_id, anzahl], …] (oder [{g, n}]) – ersetzt das eigene Angebot
func handel_angebot(posten: Array, splitter: int) -> void:
	var p: Array = []
	for x in posten:
		p.append({"g": x[0], "n": int(x[1])} if x is Array else x)
	_senden({"t": "handel", "tat": "angebot", "posten": p, "splitter": maxi(0, splitter)})

func handel_annehmen() -> void:
	_senden({"t": "handel", "tat": "annehmen"})

func handel_ablehnen() -> void:
	var von := String(Spielzustand.handel.get("anfrage_von", ""))
	_senden({"t": "handel", "tat": "ablehnen", "von": von} if von != "" else {"t": "handel", "tat": "ablehnen"})
	if von != "":
		Spielzustand.handel_setzen({})

func _handel_nachricht(m: Dictionary) -> void:
	match String(m.get("tat", "")):
		"anfrage":
			if m.has("von"):
				Spielzustand.handel_setzen({"anfrage_von": String(m.von)})
				_system("%s möchte mit dir handeln. | %s wants to trade with you." % [m.von, m.von])
		"offen":
			var h := m.duplicate()
			for k in ["ich", "er"]:
				if h.get(k) is Dictionary:
					var seite: Dictionary = h[k].duplicate()
					seite["posten"] = (seite.get("posten", []) as Array).map(func(x): return [x.get("g", ""), int(x.get("n", 1))] if x is Dictionary else x)
					h[k] = seite
			Spielzustand.handel_setzen(h)
		"zu", "fertig", "nein":
			if String(m.get("tat")) == "fertig":
				_system("Handel abgeschlossen. | Trade completed.")
			Spielzustand.handel_setzen({})

# ───── Freunde (Supabase rpg_my_friends / rpg_request_friend / rpg_answer_friend, Online-Stand vom Spielserver) ─────
func freunde_laden() -> void:
	if _verbindungswelt == "admin":
		Spielzustand.freunde_setzen([], [], [])
		return
	_senden({"t": "freunde"})
	var generation := _generation
	var m = await Konto._rpc("rpg_my_friends", {})
	if generation != _generation: return
	if m is Dictionary and m.has("freunde"):
		_freund_meine = m
	_freunde_melden()

func freund_anfragen(name: String) -> void:
	if not _konto_erlaubt():
		return
	var generation := _generation
	var r = await Konto._rpc("rpg_request_friend", {"p_handle": name.strip_edges()})
	if generation != _generation: return
	if r is Dictionary and r.has("message"):
		_system(String(r.message))
	else:
		_system("Anfrage an %s gesendet. | Request sent to %s." % [name, name])
		freund_melden(name.strip_edges())   # der andere erfährt es sofort, wenn er online ist
	freunde_laden()

func freund_antworten(name: String, ja: bool) -> void:
	if not _konto_erlaubt():
		return
	var generation := _generation
	var r = await Konto._rpc("rpg_answer_friend", {"p_handle": name, "p_accept": ja})
	if generation != _generation: return
	if r is Dictionary and r.has("message"):
		_system(String(r.message))
	elif ja:
		_system("Du und %s seid jetzt Freunde. | You and %s are now friends." % [name, name])
		freund_melden(name, true)
	freunde_laden()

## Dem anderen live Bescheid sagen (Server leitet an den Spieler weiter, wenn er online ist): neue Anfrage oder „angenommen“. Wird von freund_anfragen/freund_antworten schon gerufen.
func freund_melden(name: String, angenommen := false) -> void:
	if not _konto_erlaubt():
		return
	_senden({"t": "freundanfrage", "n": name, "angenommen": angenommen})

## Zum Freund teleportieren (nur Freunde, die online sind, nicht im Kampf, im freigeschalteten Gebiet; der Server prüft und setzt den Helden). Antwort: bei Erfolg springt der Held (Signal verbindung/held),
## sonst eine Systemzeile mit dem Grund; beides auch als Signal Spielzustand.zu_freund_ergebnis(name, ok, text).
func zu_freund(name: String) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_senden({"t": "zufreund", "n": name})

## Namen wie im Freunde-Fenster
func freund_anfrage(name: String) -> void:
	freund_anfragen(name)

func freund_antwort(name: String, ja: bool) -> void:
	freund_antworten(name, ja)

func _freunde_melden() -> void:
	var liste: Array = _freund_status.duplicate()
	var da := {}
	for f in liste: da[String(f.get("n", ""))] = true
	for p in _freund_meine.get("freunde", []):
		if not da.has(String(p.handle)):
			liste.append({"n": String(p.handle), "online": false, "ort": "", "kampf": false, "zuletzt": null})
	Spielzustand.freunde_setzen(liste, (_freund_meine.get("an_mich", []) as Array).map(func(p): return String(p.handle)),
		(_freund_meine.get("von_mir", []) as Array).map(func(p): return String(p.handle)))

## Flüstern: mit text gleich senden; ohne text nur das Ziel merken – das nächste chat_senden geht dann an diesen Spieler (Ziel leeren: fluestern(""))
var fluester_ziel := ""
func fluestern(name: String, text := "") -> void:
	if text.strip_edges() != "":
		_senden({"t": "chat", "kanal": "fluestern", "anName": name, "text": text.strip_edges().substr(0, 160)})
	else:
		fluester_ziel = name

## Rennen an/aus (Laufenergie wie heute: einschalten ab 3 %; Stand in held.ausdauer / ausdauer_max, held.rennt)
func rennen(an: bool) -> void:
	if an and float(Spielzustand.held.get("ausdauer", 100.0)) < 3.0:
		Spielzustand.melden("Zu erschöpft zum Rennen. | Too exhausted to run.", "info"); return
	_kanal({"t": "sprint", "an": an})

## Etappe 2, Skilling-Bosse: ein Schlag für die Berufsphase (beruf: holzfaellerei | bergbau); Werkzeug und Level prüft der Server
func arbeiten(beruf: String) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_kanal({"t": "arbeit", "beruf": beruf})

func angreifen(ziel_id) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_kanal({"t": "ziel", "id": int(ziel_id)})
	Spielzustand.kampf["ziel_id"] = ziel_id
	Spielzustand.kampf["aktiv"] = int(ziel_id) != 0

## Kanal für chat_senden ohne Angabe: "oeffentlich" oder "gruppe" (wie die Auswahl im Chat des Web-Clients; Flüstern über fluestern())
var chat_kanal := "oeffentlich"

## Chat senden. kanal: "" = gewählter chat_kanal (und „@Name Text“ bzw. Flüsterziel wie bisher), "oeffentlich" | "gruppe" = genau dieser Kanal
func chat_senden(text: String, kanal := "") -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	text = text.strip_edges()
	if text == "":
		return
	if kanal == "":
		if text.begins_with("@") and " " in text:   # „@Name Text“ = flüstern
			fluestern(text.substr(1, text.find(" ") - 1), text.substr(text.find(" ") + 1)); return
		if fluester_ziel != "":
			fluestern(fluester_ziel, text); return
		kanal = chat_kanal
	if kanal not in ["oeffentlich", "gruppe"]:
		kanal = "oeffentlich"
	_senden({"t": "chat", "kanal": kanal, "text": text.substr(0, 160)})

func chat_kanal_setzen(kanal: String) -> void:
	chat_kanal = "gruppe" if kanal == "gruppe" else "oeffentlich"

# ───── Folgen, Gegner untersuchen, Bankorte (Aktionsmenü) ─────
## Folgen (wie spielwelt.ts folgen(), shared/folgen.ts): einem Mitspieler mit 1,5 Feldern Abstand hinterherlaufen. Endet bei eigener Eingabe (gehe_zu von außen), Kampf
## (eigenes Ziel oder Leben fällt), Gebietswechsel (er verschwindet aus der Spielerliste), Teleport des anderen (Sprung > 12 Felder), zu weit (> 40), ohne Weg oder wenn er weg ist.
## Zustand: Spielzustand.folgt (Name oder "") und Signal folgen_geaendert(name). Die Meldungen kommen als Systemzeile im Chat.
const FOLGE_ABSTAND := 1.5
const FOLGE_TAKT := 0.4
const FOLGE_WEIT := 40.0
const FOLGE_SPRUNG := 12.0
var _folge := {}          # {name, t, zuletzt: Vector2, lp, geht_seit, geht_von}
var _folge_geht := false

func _spieler_pos(name: String):
	for id in Spielzustand.spieler:
		var s: Dictionary = Spielzustand.spieler[id]
		if String(s.get("name", "")) == name and s.has("pos") and int(id) != _held_id:
			return s.pos
	return null

func folgen(name: String) -> void:
	folgen_ende("", false)
	var p = _spieler_pos(name)
	if p == null:
		_system("%s ist nicht mehr hier. | %s is no longer here." % [name, name]); return
	_folge = {"name": name, "t": 0.0, "zuletzt": p, "lp": int(Spielzustand.held.get("lp", 0)), "geht_seit": -1.0, "geht_von": Vector2.INF}
	Spielzustand.folgt = name
	Spielzustand.folgen_geaendert.emit(name)

## Folgen beenden. grund: "weg" | "weit" | "sprung" | "kein_weg" | "selbst" (Meldung im Chat); "" = still
func folgen_ende(grund := "selbst", sprechen := true) -> void:
	if _folge.is_empty():
		return
	var name := String(_folge.name)
	_folge = {}
	Spielzustand.folgt = ""
	if sprechen and grund != "":
		match grund:
			"kein_weg": _system("Kein Weg zu %s. | No way to %s." % [name, name])
			"weit": _system("%s ist zu weit weg. | %s is too far away." % [name, name])
			"sprung": _system("%s ist fortgereist. | %s has traveled away." % [name, name])
			"weg": _system("%s ist nicht mehr hier. | %s is no longer here." % [name, name])
			_: _system("Du folgst %s nicht mehr. | You no longer follow %s." % [name, name])
	Spielzustand.folgen_geaendert.emit("")

func _folgen_schritt(dt: float) -> void:
	if _folge.is_empty() or Spielzustand.held.is_empty() or not Spielzustand.held.has("pos"):
		return
	var ich: Vector2 = Spielzustand.held.pos
	if Spielzustand.kampf.get("aktiv", false) or int(Spielzustand.held.get("lp", 0)) < int(_folge.lp):
		folgen_ende("selbst"); return   # selbst angegriffen oder getroffen
	_folge.lp = int(Spielzustand.held.get("lp", 0))
	var ziel = _spieler_pos(String(_folge.name))
	if ziel == null:
		folgen_ende("weg"); return   # nicht mehr in der Welt (Gebietswechsel/abgemeldet: aus der Spielerliste verschwunden)
	var z: Vector2 = ziel
	if z.distance_to(_folge.zuletzt) > FOLGE_SPRUNG:
		folgen_ende("sprung"); return
	_folge.zuletzt = z
	if z.distance_to(ich) > FOLGE_WEIT:
		folgen_ende("weit"); return
	# losgelaufen, aber nach 2,5 s nicht von der Stelle gekommen: kein Weg
	if _folge.geht_seit >= 0.0:
		if float(Time.get_ticks_msec()) / 1000.0 - float(_folge.geht_seit) > 2.5:
			var weg: bool = ich.distance_to(_folge.geht_von) > 0.3
			_folge.geht_seit = -1.0
			if not weg:
				folgen_ende("kein_weg"); return
	_folge.t = float(_folge.t) - dt
	if float(_folge.t) > 0.0:
		return
	_folge.t = FOLGE_TAKT
	var d := ich - z
	var l := d.length()
	if l <= FOLGE_ABSTAND + 0.6:
		return
	var ziel_pkt := z + d / l * FOLGE_ABSTAND
	if _folge.geht_seit < 0.0:
		_folge.geht_seit = float(Time.get_ticks_msec()) / 1000.0
		_folge.geht_von = ich
	_folge_geht = true
	gehe_zu(ziel_pkt)
	_folge_geht = false

## Gegner „Untersuchen“ (Bestiarium, wie spielwelt.ts): Text zur Gegnerart aus netz/gegner_info.json; "" = kein Text (dann gibt es im Web auch keinen Knopf)
var _gegner_info := {}
func gegner_info(typ: String) -> String:
	if _gegner_info.is_empty():
		var f := FileAccess.open("res://netz/gegner_info.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _gegner_info = d
	return String(_gegner_info.get(typ, {}).get("info", ""))

## Angriffstakt der Gegnerart in Sekunden (Server config.ts, über netz/gegner_info.json); 0 = unbekannt
func gegner_takt(typ: String) -> float:
	gegner_info(typ)
	return float(_gegner_info.get(typ, {}).get("takt", 0.0))

## Gegner untersuchen: schreibt „Name (Lvl …): Text“ in den Chat und meldet es dem Server ({t:"untersucht", typ, x, y}; zählt für Quests, z. B. Mooshocker).
## kopf: Name mit Stufe wie im Menü, z. B. „Mooshocker (Lvl 3)“; ohne Angabe der Name der Gegnerart. Zurück: false, wenn es keinen Text gibt.
func gegner_untersuchen(typ: String, kopf := "") -> bool:
	var info := gegner_info(typ)
	if info == "":
		return false
	if kopf == "":
		kopf = String(_gegner_info.get(typ, {}).get("name", typ))
	_system("%s: %s" % [kopf, info])
	_pos_melden(true)
	var p: Vector2 = Spielzustand.held.get("pos", Vector2.ZERO)
	_senden({"t": "untersucht", "typ": typ, "x": snappedf(p.x + URSPRUNG, 0.01), "y": snappedf(p.y + URSPRUNG, 0.01)})
	return true

## Bankorte aus shared/bank.ts (netz/bank_orte.json, Godot-Felder): {schalter: [{id, ort, x, y, bank}], bankiers: [{id, name, titel, ort, modell, x, y, richtung, schalter, bank}]}
var _bank_orte := {}
func bank_orte() -> Dictionary:
	if _bank_orte.is_empty():
		var f := FileAccess.open("res://netz/bank_orte.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _bank_orte = d
	return _bank_orte

## Bankmitarbeiter oder Bankschalter nahe diesem Punkt (Godot-Felder, Standard 1,5 Felder wie im Web)? Zurück: {art: "bankier"|"schalter", id, name, bank, pos} oder {}
func bank_bei(pos: Vector2, radius := 1.5) -> Dictionary:
	var best := {}
	var bd := radius
	for b in bank_orte().get("bankiers", []):
		var d := Vector2(b.x, b.y).distance_to(pos)
		if d < bd:
			bd = d; best = {"art": "bankier", "id": b.id, "name": b.name, "bank": b.bank, "pos": Vector2(b.x, b.y)}
	for s in bank_orte().get("schalter", []):
		var d := Vector2(s.x, s.y).distance_to(pos)
		if d < bd:
			bd = d; best = {"art": "schalter", "id": s.id, "name": s.bank, "bank": s.bank, "pos": Vector2(s.x, s.y)}
	return best

# ───── Ausgänge und Boss-Instanzen ─────
## Die ganze offene Welt, Türme, Untergrund und die Boss-Räume sind EINE Kampfwelt („welt“, shared/karten.ts); ein Ausgang ist ein Sprung in ihr (Weltfelder, hier Godot-Felder).
## Quest-Schalter des Spielers (shared/quests.ts schalterAn): irgendeine Quest schaltet ihn ein.
func schalter_an(id: String) -> bool:
	for q in quests_daten():
		if NetzQuestlogik.schalter(q, _stand(q.id), id):
			return true
	return false

## Tür, Treppe, Ausgang: ein Ziel {art: "welt", region, x, y} (x, y in der Region, wie in den Weltdaten „nach“) – Sprung in der Kampfwelt, ohne Neuanmelden.
## Zurück: true, wenn gesprungen wird; false für Ziele außerhalb der Kampfwelt (art kampf/ort der abgeschalteten Kampagnen) und unbekannte Regionen.
func ausgang(nach: Dictionary) -> bool:
	if String(nach.get("art", "")) != "welt":
		return false
	var r: Dictionary = REGIONEN.get(String(nach.get("region", "")), {})
	if r.is_empty():
		return false
	springen_welt(Vector2(float(r.x0) + float(nach.get("x", 0)) - URSPRUNG, float(r.y0) + float(nach.get("y", 0)) - URSPRUNG))
	return true

## Sprung an eine Stelle (Godot-Felder) – wie das Springen der Welt im Web (der Held wird beim Server freigegeben und tritt dort neu ein)
func springen_welt(ziel: Vector2) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	folgen_ende("", false)
	_versetzen(ziel.x + URSPRUNG, ziel.y + URSPRUNG, true)

var _instanzen := []
## Boss-Räume (shared/bosse.ts INSTANZEN, netz/instanzen.json): [{id, name, feld [x0, y0, x1, y1] (Godot-Felder), schalter, danach, eintritt (Gegenstands-id), ohne, text, tod_oeffentlich, tod_instanz (sicher|normal|gefaehrlich), vor}]
func instanzen() -> Array:
	if _instanzen.is_empty():
		var f := FileAccess.open("res://netz/instanzen.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Array: _instanzen = d
	return _instanzen

## Liegt dieser Zielpunkt (Godot-Felder) in einem Boss-Raum, vor dem der Spieler wählen muss (öffentlich oder eigene Instanz)? Wie spielwelt.ts: Raum mit „danach“-Schalter, der für ihn an ist.
## Zurück: die Instanz (Dictionary) oder {} – dann einfach springen.
func boss_eingang(ziel: Vector2) -> Dictionary:
	for I in instanzen():
		if String(I.danach) == "":
			continue
		var f: Array = I.feld
		if ziel.x >= f[0] and ziel.y >= f[1] and ziel.x <= f[2] and ziel.y <= f[3] and schalter_an(String(I.danach)):
			return I
	return {}

## In welchem Boss-Raum steht dieser Punkt (Godot-Felder) gerade – unabhängig von Quest und Wahl (für Warnband „sicher/gefährlich“ in der Instanz, Ladeanzeige)? {} = in keinem.
func instanz_bei(pos: Vector2) -> Dictionary:
	for I in instanzen():
		var f: Array = I.feld
		if pos.x >= f[0] and pos.y >= f[1] and pos.x <= f[2] and pos.y <= f[3]:
			return I
	return {}

## Wie viele Stück eines Gegenstands (Gegenstands-id) im Rucksack liegen (für „Eintritt: 1 Federsiegel (du hast n)“)
func anzahl_im_rucksack(id: String) -> int:
	var n := 0
	for p in Spielzustand.inventar.get("plaetze", []):
		if String(p.get("id", "")) == id:
			n += int(p.get("anzahl", 1))
	return n

## Boss-Wahl beim Server: wahl = "oeffentlich" | "instanz". Wartet höchstens 5 s auf die Antwort; true = Server stimmt zu.
## Ergebnis auch als Signal Spielzustand.boss_wahl_ergebnis(id, ok, text); gemerkt: Spielzustand.boss_wahl[id]. Danach hineinspringen: boss_betreten.
var _boss_wartet := {}
func boss_wahl(id: String, wahl: String) -> bool:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_boss_wartet = {"id": id, "ok": null}
	_senden({"t": "bosswahl", "id": id, "wahl": wahl})
	var t := 0.0
	while _boss_wartet.get("ok") == null and t < 5.0:
		await get_tree().process_frame
		t += get_process_delta_time()
	var ok: bool = _boss_wartet.get("ok") == true
	_boss_wartet = {}
	return ok

## Wahl treffen und, wenn der Server zustimmt, hineinspringen (ziel in Godot-Feldern). Zurück: ok
func boss_betreten(id: String, wahl: String, ziel: Vector2) -> bool:
	var ok: bool = await boss_wahl(id, wahl)
	if ok:
		springen_welt(ziel)
	return ok

## Zuletzt gewählt (je Instanz, vom Server bestätigt): "oeffentlich" | "instanz" | ""
func boss_wahl_zuletzt(id: String) -> String:
	return String(Spielzustand.boss_wahl.get(id, ""))

## „Bei diesem Boss nicht mehr fragen“ (Warnschild-Rückfrage bei „gefährlich“): je Instanz auf dem Gerät gemerkt
func boss_ohne_frage(id: String) -> bool:
	var cf := ConfigFile.new()
	cf.load("user://netz.cfg")
	return id in cf.get_value("boss", "ohne_frage", [])

func boss_ohne_frage_merken(id: String) -> void:
	var cf := ConfigFile.new()
	cf.load("user://netz.cfg")
	var a: Array = cf.get_value("boss", "ohne_frage", [])
	if id not in a: a.append(id)
	cf.set_value("boss", "ohne_frage", a)
	cf.save("user://netz.cfg")

# ───── Spielerkarte, Blockieren, Melden (wie welt.ts „Schutz im Chat“) ─────
## Daten für die Spielerkarte eines Spielers der Welt (id aus Spielzustand.spieler) oder eines Namens aus dem Chat:
## {name, id (-1: nicht in Sichtweite), level, aussehen, waffe, ich, gast, freund, blockiert, fluestern, melden (Meldung möglich)}
func spieler_karte(wer) -> Dictionary:
	var d := {}
	var name := ""
	var id := -1
	if wer is String:
		name = wer
		for i in Spielzustand.spieler:
			if String(Spielzustand.spieler[i].get("name", "")) == name:
				id = int(i); d = Spielzustand.spieler[i]; break
	elif Spielzustand.spieler.has(wer):
		id = int(wer); d = Spielzustand.spieler[wer]; name = String(d.get("name", ""))
	var ich_name := String(Spielzustand.konto.get("name", "")) if Spielzustand.konto is Dictionary else ""
	var gast := not Konto.angemeldet()
	var freund := false
	for f in Spielzustand.freunde:
		if String(f.get("n", "")) == name: freund = true
	var ist_ich := name != "" and name == ich_name
	return {"name": name, "id": id, "level": int(d.get("level", 0)), "aussehen": d.get("aussehen", {}), "waffe": String(d.get("waffe", "")),
		"ich": ist_ich, "gast": gast, "freund": freund, "blockiert": ist_blockiert(name),
		"fluestern": not gast and not ist_ich and name != "", "melden": not gast and not ist_ich and name != ""}

var _blockiert: Array = []
var _blockiert_geladen := false
func _blockiert_laden() -> void:
	if _blockiert_geladen:
		return
	_blockiert_geladen = true
	var cf := ConfigFile.new()
	if cf.load("user://netz.cfg") == OK:
		var a = cf.get_value("chat", "blockiert", [])
		if a is Array:
			for n in a: _blockiert.append(String(n))
	_blockiert = _blockiert.slice(0, 300)

## Blockierte Spieler (Namen, sortiert) – liegen auf dem Gerät, der Server bekommt die Liste und stellt deren Nachrichten nicht mehr zu
func blockierte() -> Array:
	_blockiert_laden()
	var a := _blockiert.duplicate()
	a.sort_custom(func(x, y): return String(x).naturalnocasecmp_to(String(y)) < 0)
	return a

func ist_blockiert(name: String) -> bool:
	_blockiert_laden()
	return name in _blockiert

## Blockieren (an = true) oder Blockierung aufheben; meldet es dem Server und merkt es sich
func blockieren(name: String, an := true) -> void:
	_blockiert_laden()
	name = name.strip_edges()
	if name == "":
		return
	if an and name not in _blockiert:
		_blockiert.append(name)
	elif not an:
		_blockiert.erase(name)
	var cf := ConfigFile.new()
	cf.load("user://netz.cfg")
	cf.set_value("chat", "blockiert", _blockiert)
	cf.save("user://netz.cfg")
	_senden({"t": "blockiert", "namen": _blockiert})
	if an:
		var rest: Array = []
		for z in Spielzustand.chat:
			if String(z.get("von", "")) != name or String(z.get("kanal", "")) == "system": rest.append(z)
		Spielzustand.chat = rest
	_system(("%s ist blockiert – du siehst keine Nachrichten mehr von %s. | %s is blocked." % [name, name, name]) if an else ("%s ist nicht mehr blockiert. | %s is no longer blocked." % [name, name]))

const MELDE_GRUENDE := ["Beleidigung oder Belästigung", "Hassrede oder Drohung", "Anstößige Inhalte", "Spam oder Werbung", "Betrug", "Anstößiger Name", "Sonstiges"]

## Spieler melden (wie meldenFenster): Grund (einer aus MELDE_GRUENDE), eigene Worte (freiwillig), auch_blockieren; die letzten 20 Chatzeilen von ihm gehen mit.
## rueckruf(ok: bool, text: String); zeile: die gemeldete Chatzeile (lang drücken im Chat, hud/chat.gd), geht als „zeile“ mit
func spieler_melden(name: String, grund: String, text := "", auch_blockieren := true, rueckruf := Callable(), zeile := {}) -> void:
	if not _konto_erlaubt():
		if rueckruf.is_valid(): rueckruf.call(false, ADMIN_HINWEIS)
		return
	var zeilen: Array = []
	for z in Spielzustand.chat:
		if String(z.get("von", "")) == name and String(z.get("kanal", "")) != "system":
			zeilen.append(_melde_zeile(z))
	zeilen = zeilen.slice(maxi(0, zeilen.size() - 20))
	var eigen := text.strip_edges().substr(0, 500)
	var r = await Konto.db_aufruf("rpg_feedback_send", {"p_art": "feedback", "p_text": "Spielermeldung: %s – %s%s" % [name, grund, (": " + eigen) if eigen != "" else ""],
		"p_kontext": _melde_kontext(name, grund, zeilen, zeile)})
	var ok: bool = not (r == null or (r is Dictionary and r.has("message")))
	if ok:
		if auch_blockieren and not ist_blockiert(name): blockieren(name, true)
		_system("Danke – deine Meldung über %s ist eingegangen. | Thanks – your report about %s was received." % [name, name])
	if rueckruf.is_valid():
		rueckruf.call(ok, "" if ok else (String(r.get("message")) if r is Dictionary else "Senden hat nicht geklappt. Versuch es gleich noch einmal. | Could not send. Please try again."))

static func _melde_zeile(z: Dictionary) -> Dictionary:
	return {"zeit": Time.get_datetime_string_from_unix_time(int(float(z.get("zeit", 0)) / 1000.0)), "kanal": String(z.get("kanal", "")), "text": String(z.get("text", ""))}

func _melde_kontext(name: String, grund: String, zeilen: Array, zeile: Dictionary) -> Dictionary:
	var k := {"meldung": true, "gemeldet": name, "grund": grund, "ort": _region, "chat": zeilen}
	if not zeile.is_empty():
		k["zeile"] = _melde_zeile(zeile)
	return k

## Fehler melden (wie fehlermelden.ts, rpg_feedback_send art „bug“, Ort, Gerät und Stand gehen automatisch mit). rueckruf(ok: bool, text: String)
func fehler_melden(text: String, rueckruf := Callable()) -> void:
	if not _konto_erlaubt():
		if rueckruf.is_valid(): rueckruf.call(false, ADMIN_HINWEIS)
		return
	text = text.strip_edges()
	if text.length() < 5:
		if rueckruf.is_valid(): rueckruf.call(false, "Bitte schreib ein paar Worte dazu (mindestens 5 Zeichen). | Please write a few words (at least 5 characters).")
		return
	var stelle = null
	if Spielzustand.held.has("pos"):
		var p: Vector2 = Spielzustand.held.pos
		stelle = [snappedf(p.x + URSPRUNG, 0.1), snappedf(p.y + URSPRUNG, 0.1)]
	var gr := DisplayServer.window_get_size()
	var kontext := {"fehlermeldung": true, "ort": region_bei(Spielzustand.held.pos) if Spielzustand.held.has("pos") else _region, "stelle": stelle,
		"plattform": OS.get_name(), "browser": "Godot " + str(Engine.get_version_info().get("string", "")), "bildschirm": "%d×%d @%.2f" % [gr.x, gr.y, DisplayServer.screen_get_scale()],
		"build": str(ProjectSettings.get_setting("application/config/version", "")), "grafik": "", "adresse": "app", "fehler": _fehler_log.slice(maxi(0, _fehler_log.size() - 20))}
	var r = await Konto.db_aufruf("rpg_feedback_send", {"p_art": "bug", "p_text": text.substr(0, 2000), "p_kontext": kontext})
	var ok: bool = not (r == null or (r is Dictionary and r.has("message")))
	if ok:
		_system("Danke – deine Fehlermeldung ist eingegangen. | Thanks – your bug report was received.")
	if rueckruf.is_valid():
		rueckruf.call(ok, "" if ok else (String(r.get("message")) if r is Dictionary else "Senden hat nicht geklappt. Versuch es gleich noch einmal. | Could not send. Please try again."))

## letzte Fehlermeldungen der App (für fehler_melden); Spielzustand.melden mit Art „fehler“ trägt hier ein
var _fehler_log: Array = []

## Rucksack: Fach a auf Fach b ziehen – ist b leer, wandert der Gegenstand dorthin, sonst tauschen beide (Fächer 0 … 23)
func inventar_tauschen(a: int, b: int) -> void:
	if a == b or a < 0 or b < 0:
		return
	_senden({"t": "inv", "tat": "tauschen", "fach": a, "nach": b})

## Rucksackfach benutzen: Trank/Essen trinken, Ausrüstung anlegen (der Server prüft alles)
func inventar_nutzen(platz: int) -> void:
	var id := _fach_id(platz)
	if id == "":
		return
	var g: Dictionary = gegenstand(id)
	if g.has("reise"):   # #180/Etappe 1: einmalige Reise (Wachtsiegel) – der Server verbraucht es und schickt „zurueck“ (versetzen)
		_pos_melden(true)
		_senden({"t": "inv", "tat": "reisen", "fach": platz})
	elif g.get("trank", false):
		_senden({"t": "inv", "tat": "trinken", "fach": platz})
	elif String(g.get("platz", "")) != "":
		_senden({"t": "inv", "tat": "anlegen", "fach": platz})

## Rucksackfach fallen lassen (liegt dann am Boden)
func inventar_ablegen(platz: int) -> void:
	_senden({"t": "inv", "tat": "fallen", "fach": platz})

## Angelegtes ausziehen (Platz wie „waffe“, „kopf“ … aus Spielzustand.inventar.ausgeruestet)
func inventar_ausziehen(slot: String) -> void:
	_senden({"t": "inv", "tat": "ablegen", "platz": slot})

## Daten eines Gegenstands (netz/gegenstaende.json, aus shared/gegenstaende.ts): name, art, platz, seltenheit, symbol, stapel, text, trank
func gegenstand(id: String) -> Dictionary:
	if _gegenstaende.is_empty():
		var f := FileAccess.open("res://netz/gegenstaende.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary:
				_gegenstaende = d
	return _gegenstaende.get(id, {})

## Gezeigte Stelle eines Eintrags (held/spieler/gegner) jetzt – gleitet im Spieltakt
func darstell_pos(e: Dictionary, jetzt := -1.0) -> Vector2:
	if not e.has("pos"):
		return Vector2.ZERO
	if jetzt < 0.0:
		jetzt = Time.get_ticks_usec() / 1000.0
	return NetzGleiten.stelle(e.get("von", e.pos), e.pos, e.get("t0", -1e9), jetzt, takt_ms, darstell_puffer)

func laeuft(e: Dictionary, jetzt := -1.0) -> bool:
	if not e.has("pos") or e.get("tot", false):
		return false
	if jetzt < 0.0:
		jetzt = Time.get_ticks_usec() / 1000.0
	return NetzGleiten.laeuft_noch(darstell_pos(e, jetzt).distance_to(e.pos), e.get("t0", -1e9), jetzt, takt_ms)

# ───────────── intern ─────────────

func _process(dt: float) -> void:
	_folgen_schritt(dt)
	if _soll_verbunden and not _ich.is_empty() and _untaetig_ms() >= UNTAETIG_MS:
		_untaetig_abmelden()   # 5 Minuten ohne Eingabe (auch im Hintergrund): wie im Web zurück zur Willkommensseite
		return
	if _ws != null:
		_ws.poll()
		var st := _ws.get_ready_state()
		if st == WebSocketPeer.STATE_OPEN:
			if not _offen:
				_offen = true
				if _verbindungswelt == "admin":
					_admin_frist = Time.get_ticks_msec() + 10000
				_anmeldung_senden()
			while _ws != null and _ws.get_available_packet_count() > 0:
				var roh := _ws.get_packet().get_string_from_utf8()
				if _jitter_ms > 0.0:
					var ab := Time.get_ticks_msec() + randf() * _jitter_ms
					_verzoegert.append([maxf(ab, _verzoegert[-1][0] if _verzoegert.size() else 0.0), roh])
				else:
					_nachricht(roh)
			while _verzoegert.size() and _verzoegert[0][0] <= Time.get_ticks_msec():
				_nachricht(_verzoegert.pop_front()[1])
			if _ws != null:
				_wachhund(dt)
		elif st == WebSocketPeer.STATE_CLOSED:
			var code := _ws.get_close_code()
			var grund := _ws.get_close_reason()
			_ws = null
			_verloren(code, grund)
	elif _soll_verbunden and _wieder_ab >= 0 and Time.get_ticks_msec() >= _wieder_ab:
		_wieder_ab = -1
		_verbinden()
	_bild_messen(dt)

## Puls alle 2 s (der Server antwortet sofort); 3 Pulse ohne jede Antwort und 5 s Stille: neu verbinden (welt.ts).
## Nach dem Hintergrund: Puls – kommt binnen 1,5 s nichts, neu verbinden. Alle 60 s „da“, wenn der Spieler in den letzten 5 min etwas tat.
func _welt_fehler() -> void:
	verlassen()
	Spielzustand.melden("Gewählte Welt nicht bestätigt. | Selected world not confirmed.", "fehler")

func _wachhund(dt: float) -> void:
	if _admin_frist >= 0 and Time.get_ticks_msec() >= _admin_frist:
		_welt_fehler()
		return
	var j := Time.get_ticks_msec()
	if _puls_vor >= 0 and j - _puls_vor > 1500:
		var vor := _puls_vor
		_puls_vor = -1
		if _letzte_nachricht < vor:
			_neu_verbinden("keine Antwort nach dem Hintergrund"); return
	_puls_takt += dt
	if _puls_takt >= 2.0:
		_puls_takt = 0.0
		if _puls_offen >= 3 and j - _letzte_nachricht > 5000:
			_neu_verbinden("3 Pulse ohne Antwort"); return
		_puls_offen += 1
		_ws.send_text('{"t":"puls"}')
	_freunde_takt += dt
	if _freunde_takt >= 30.0 and _kanal_offen:
		_freunde_takt = 0.0
		freunde_laden()
	_da_takt += dt
	if _da_takt >= 60.0:
		_da_takt = 0.0
		if j - _aktiv_zuletzt < 300000 and _hintergrund_seit < 0:
			_ws.send_text('{"t":"da"}')

# ───── Ein Konto, ein Gerät und Abmeldung bei Inaktivität (wie der Web-Client: abmeldung.ts, sitz.ts) ─────
const UNTAETIG_MS := 5 * 60 * 1000   # 5 Minuten ohne Eingabe (der Server meldet nach 5½ Minuten ab)
var _geraete_id := ""

## Kennung dieser Installation (zufällig, bleibt gleich): der Server lässt je Konto nur ein Gerät in die Welt; dasselbe Gerät darf jederzeit wieder verbinden.
func geraete_id() -> String:
	if _geraete_id == "":
		var cf := ConfigFile.new()
		cf.load("user://netz.cfg")
		_geraete_id = String(cf.get_value("geraet", "id", ""))
		if _geraete_id.length() < 8:
			var c := Crypto.new()
			_geraete_id = c.generate_random_bytes(12).hex_encode()
			cf.set_value("geraet", "id", _geraete_id)
			cf.save("user://netz.cfg")
	return _geraete_id

## Text wie die Willkommensseite im Web (rest: Sekunden bis zur Freigabe nach einem Verbindungsabbruch, -1 = das andere Gerät ist verbunden)
func belegt_text(rest: int) -> String:
	if rest > 0:
		var zeit_de := ("%d Minuten" % ceili(rest / 60.0)) if rest >= 90 else ("%d Sekunden" % rest)
		var zeit_en := ("%d minutes" % ceili(rest / 60.0)) if rest >= 90 else ("%d seconds" % rest)
		return "Es ist aktuell schon ein Gerät in Riftmere. Die Verbindung dort ist abgebrochen – in etwa %s ist dein Konto wieder frei. | A device is already in Riftmere. Its connection dropped – your account is free again in about %s." % [zeit_de, zeit_en]
	return "Es ist aktuell schon ein Gerät in Riftmere. Melde dich dort ab (Einstellungen → Abmelden) oder warte, bis es wegen Inaktivität abgemeldet wird – dann geht es hier weiter. | A device is already in Riftmere. Sign out there (Settings → Sign out) or wait until it is signed out for inactivity – then you can continue here."

## Warum der Spieler aus dem Spiel kam: Spielzustand.abmelde_grund = {grund: "ruhe" | "bereits" | "anderes", rest} + Signal abmelde_grund_geaendert; die Textmeldung kommt zusätzlich über Spielzustand.melden.
func _abmelde_grund(grund: String, rest: int) -> void:
	Spielzustand.abmelde_grund = {"grund": grund, "rest": rest}
	Spielzustand.abmelde_grund_geaendert.emit()

## Wie lange ohne Eingabe (ms). Zwei Uhren: die Spieluhr (get_ticks_msec) steht auf Handys, solange die App schläft; die Wanduhr läuft weiter.
## Zählt die größere – so läuft der 5-Minuten-Timer auch im Hintergrund (App verlassen, Bildschirm aus) und beim Zurückkommen stimmt die Zeit.
var _aktiv_gesehen := -1
var _aktiv_wall := 0.0
func _untaetig_ms() -> float:
	var jetzt_w := Time.get_unix_time_from_system()
	if _aktiv_zuletzt != _aktiv_gesehen:   # es gab eine Eingabe oder Spielaktion (die ~20 Stellen setzen nur _aktiv_zuletzt)
		_aktiv_gesehen = _aktiv_zuletzt
		_aktiv_wall = jetzt_w
	return maxf(float(Time.get_ticks_msec() - _aktiv_zuletzt), (jetzt_w - _aktiv_wall) * 1000.0)

## Sekunden bis zur Abmeldung bei Inaktivität (-1 = nicht im Spiel). Das Web zeigt keine Warnung; das HUD darf eine einblenden.
func untaetig_rest_s() -> int:
	if not _soll_verbunden or _ws == null or not _offen: return -1
	return maxi(0, ceili((UNTAETIG_MS - _untaetig_ms()) / 1000.0))

## Für Prüfungen: Inaktivität vorspulen (wie EZ_UNTAETIG im Web)
func untaetig_vorspulen(ms: int) -> void:
	_untaetig_ms()   # Wanduhr-Stand vorher abgleichen
	_aktiv_zuletzt -= ms
	_aktiv_gesehen = _aktiv_zuletzt
	_aktiv_wall -= ms / 1000.0

func _untaetig_abmelden() -> void:
	verlassen()   # Verbindungen mit Grund „abmelden“ zu = Konto sofort frei; angemeldet bleibt der Spieler, Spielzustand.verbindung = „angemeldet“ (HUD: Willkommensseite)
	_abmelde_grund("ruhe", -1)
	Spielzustand.melden("Du warst 5 Minuten untätig und wurdest aus dem Spiel abgemeldet. Mit „Ins Spiel“ geht es weiter. | You were idle for 5 minutes and signed out of the game. Tap “Play” to continue.", "fehler")

## Jede Eingabe zählt als Aktivität (Taste, Klick, Tippen, Mausrad, Ziehen, Controller)
func _input(ev: InputEvent) -> void:
	if ev is InputEventKey or ev is InputEventMouseButton or ev is InputEventScreenTouch or ev is InputEventScreenDrag or ev is InputEventJoypadButton or ev is InputEventJoypadMotion:
		_aktiv_zuletzt = Time.get_ticks_msec()

func _neu_verbinden(grund: String) -> void:
	if _ws != null:
		_ws.close(4000, "neu")
		_ws = null
	_verloren(-2, grund)

## iOS/Android: App in den Hintergrund / zurück (auch Sperrbildschirm)
func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT:
			if _hintergrund_seit < 0:
				_hintergrund_seit = Time.get_ticks_msec()
			_pos_melden(true)   # die Stelle sofort: der Server merkt sie (welt.ts alle paar Sekunden, beim Trennen in zoneVerlassen)
			if _ws != null: _ws.poll()
		NOTIFICATION_WM_CLOSE_REQUEST, NOTIFICATION_WM_GO_BACK_REQUEST:
			# App wird geschlossen: Stelle melden und sauber trennen – der Server merkt die Stelle beim Verlassen der Kampfwelt
			_pos_melden(true)
			if _ws != null:
				_ws.close(1000, "")
				for i in 20:
					_ws.poll()
					if _ws.get_ready_state() == WebSocketPeer.STATE_CLOSED: break
					OS.delay_msec(10)
		NOTIFICATION_APPLICATION_RESUMED, NOTIFICATION_APPLICATION_FOCUS_IN:
			_vordergrund()

func _vordergrund() -> void:
	var j := Time.get_ticks_msec()
	var weg := j - _hintergrund_seit if _hintergrund_seit >= 0 else 0
	_hintergrund_seit = -1
	if not _soll_verbunden:
		return
	if not _ich.is_empty() and _untaetig_ms() >= UNTAETIG_MS:
		_untaetig_abmelden()   # länger als 5 Minuten weg: abgemeldet, Willkommensseite (die Verbindung kann schon tot sein)
		return
	if _ws == null:
		_wieder_versuch = 0
		_wieder_ab = j   # gleich neu, nicht die wachsende Wartezeit absitzen
	elif weg > 3000 and _ws.get_ready_state() == WebSocketPeer.STATE_OPEN:
		_puls_vor = j
		_letzte_nachricht = mini(_letzte_nachricht, j - 1)
		_ws.send_text('{"t":"puls"}')

func _anmeldung_senden() -> void:
	var socket := _ws
	var t := await Konto.token()
	if socket == null or socket != _ws or not _offen:
		return
	_senden({"t": "anmeldung", "sprache": Einstellungen.sprache, "token": t, "held": _wunsch_held, "raum": "",
		"geraet": geraete_id(), "wieder": not _ich.is_empty()})
	_blockiert_laden()
	if not _blockiert.is_empty():
		_senden({"t": "blockiert", "namen": _blockiert})   # wie der Web-Client beim Verbinden

func _nachricht(roh: String) -> void:
	_letzte_nachricht = Time.get_ticks_msec()
	_puls_offen = 0
	if roh.begins_with("K"):
		if roh.begins_with("K!"):
			var c = JSON.parse_string(roh.substr(2))
			if c is Dictionary and c.get("t") == "zu":
				_kanal_offen = false
				if _verbindungswelt == "admin" and int(c.get("code", 0)) == 4403:
					_welt_fehler()
					return
				Spielzustand.melden("Kampfwelt getrennt (%s) | Combat world closed" % String(c.get("grund", "")), "fehler")
		else:
			var m = JSON.parse_string(roh.substr(1))
			if m is Dictionary:
				_kanal_nachricht(m)
		return
	var m = JSON.parse_string(roh)
	if not (m is Dictionary):
		return
	if empfangen is Array:
		(empfangen as Array).append(m)
	var t := String(m.get("t", ""))
	if m.get("kann") is Array:   # Merkmale des Servers (auftrag, hieb_b, fx …), in welcher Begrüßung auch immer sie kommen
		for k in m["kann"]:
			_kann[String(k)] = true
	if t == "handwerk":
		_handwerk_nachricht(m); return
	if BERUFE.has(t):
		_sammel_nachricht(t, m); return
	for b in BERUFE:
		if BERUFE[b].liste == t:
			_sammel_liste(b, m.get("weg", []) if m.get("weg") is Array else []); return
	match t:
		"puls":
			return
		"ich":
			_ich = m
			if _admin_frist < 0:
				_kanal_auf()
		"chat":
			var tx = m.get("text", "")
			if _rede_npc != "" and String(m.get("kanal", "")) == "system" and _rede_ersatz({"fehler": String(tx)}):
				return   # Antwort auf „rede“ ohne Gespräch: der Server schickt erst die Systemzeile, dann {t:"dialog", ende}; die Figur spricht ihren Spruch
			Spielzustand.chat_hinzufuegen({"von": String(m.get("von", "")), "text": tx if tx is String else JSON.stringify(tx), "zeit": m.get("zeit", 0),
				"kanal": String(m.get("kanal", "oeffentlich")), "id": m.get("i", -1)})
		"bosswahl":   # Antwort auf boss_wahl: {ok, id, wahl, text}
			var bid := String(m.get("id", ""))
			if m.get("ok", false) and m.has("wahl"):
				Spielzustand.boss_wahl[bid] = String(m.wahl)
			if not m.get("ok", false) and String(m.get("text", "")) != "":
				_system(String(m.text))
			Spielzustand.boss_wahl_ergebnis.emit(bid, bool(m.get("ok", false)), String(m.get("text", "")))
			if _boss_wartet.get("id", "") == bid:
				_boss_wartet["ok"] = bool(m.get("ok", false))
		"spielerd":   # Spielerliste als Änderung (sd=1): Grundstand + Änderungen
			var sl = _spieler_leser.lesen(m)
			if sl != null:
				_welt_spieler(sl, int(m.get("o", 0)))
		"spieler":   # ganze Liste (alter Weg ohne sd=1)
			_welt_spieler(m.get("liste", []) if m.get("liste") is Array else [], int(m.get("online", 0)))
		"zufreund":   # Antwort auf zu_freund: {ok, n, ort, x, y} oder {ok: false, n, text}
			var fn := String(m.get("n", ""))
			if m.get("ok", false) and m.has("x") and m.has("y"):
				folgen_ende("", false)
				Spielzustand.zu_freund_ergebnis.emit(fn, true, "")
				_versetzen(float(m.x), float(m.y))   # der Server hat den Helden schon zum Freund gesetzt (wie Wegstein)
			else:
				var tx := String(m.get("text", "Teleport nicht möglich. | Teleport not possible."))
				_system(tx)
				Spielzustand.zu_freund_ergebnis.emit(fn, false, tx)
		"freundanfrage":   # ein anderer Spieler hat dir eine Freundschaftsanfrage geschickt oder deine angenommen
			var von := String(m.get("von", ""))
			if m.get("angenommen", false):
				_system("%s hat deine Freundschaftsanfrage angenommen. | %s accepted your friend request." % [von, von])
			else:
				_system("%s möchte dein Freund sein – sieh unter Freunde nach. | %s wants to be your friend – see Friends." % [von, von])
			Spielzustand.freundanfrage_neu.emit(von, bool(m.get("angenommen", false)))
			freunde_laden()
		"salon":   # Nias Salon: {tat: "ok", held, preis, text} oder {tat: "nein", text}
			_salon_antwort(m)
		"aussehen":   # Serverweite Vorgabe: Leder-Look für alle (LEDER=an|aus)
			Spielzustand.leder_look = bool(m.get("leder", true))
			Spielzustand.leder_look_geaendert.emit()
		"weltid":
			if m.get("id") != _verbindungswelt:
				_welt_fehler()
			elif _admin_frist >= 0:
				_admin_frist = -1
				if not _ich.is_empty():
					_kanal_auf()
		"inventar":
			_inventar(m.get("inv", {}) if m.get("inv") is Dictionary else {})
		"handel":
			_handel_nachricht(m)
		"getrunken":
			if m.get("wirkungen") is Array: _wirkungen(m.wirkungen)
			var g := gegenstand(String(m.get("g", "")))
			if m.get("gebet", false):
				Spielzustand.gebet.emit(int(m.get("n", 0)), int(m.get("lp", 0)), int(m.get("max", 0)))
			if not m.get("gebet", false) and int(m.get("n", 0)) > 0:
				_system("%s: +%d Leben (%d / %d) | +%d health" % [g.get("name", "Trank"), int(m.n), int(m.get("lp", 0)), int(m.get("max", 0)), int(m.n)])
		"todeshaufen":
			var th := {}
			for h in (m.get("liste", []) if m.get("liste") is Array else []):
				th[int(h.id)] = {"pos": Vector2(float(h.x) - URSPRUNG, float(h.y) - URSPRUNG), "region": String(h.get("region", "")),
					"offen_ab": _ms_lokal(float(h.get("offenAb", 0))), "bis": _ms_lokal(float(h.get("bis", 0))), "n": int(h.get("n", 0))}
			Spielzustand.todeshaufen = th
			Spielzustand.todeshaufen_geaendert.emit()
		"boden":
			_boden(m.get("liste", []) if m.get("liste") is Array else [])
		"freunde":
			_freund_status = m.get("liste", []) if m.get("liste") is Array else []
			_freunde_melden()
		"faehre":
			if m.get("ok", false) and m.has("x"):
				_ueberfahrt("faehre", m, float(m.get("dauer", 3)))
			else:
				_system(String(m.get("text", "Hier legt keine Fähre an.")))
				Spielzustand.reise_melden({"art": "faehre", "tat": "nein", "text": m.get("text", "")})
		"schiff":
			if not m.get("ok", false):
				_system(String(m.get("text", "Das geht hier nicht.")))
				Spielzustand.reise_melden({"art": "schiff", "tat": "nein", "text": m.get("text", "")})
			elif m.get("tat") == "ziele":
				var e: Dictionary = m.duplicate(); e["art"] = "schiff"
				Spielzustand.reise_melden(e)
			elif m.get("tat") == "fahren":
				_system("Überfahrt nach %s für %d Splitter. | Passage to %s for %d shards." % [m.get("name", ""), int(m.get("preis", 0)), m.get("name", ""), int(m.get("preis", 0))])
				_ueberfahrt("schiff", m, 3.0)
		"teleport":
			_heimteleport_antwort(m)
		"wegstein":
			if m.get("ok", false) and m.has("x"):
				_system("Du reist nach %s. | You travel to %s." % [m.get("name", ""), m.get("name", "")])
				_versetzen(float(m.x), float(m.y))
			elif m.has("text"):
				_system(String(m.text))
		"fenster":   # Server-Fenster (hud/fenster_server.gd)
			Spielzustand.server_fenster.emit(m)
		"jagd":
			_jagd(m)
		"grotte":   # Etappe 2: Lichtergrotte
			_grotte(m)
		"splitterstein":   # Etappe 1: Antwort beim Binden
			if m.has("text"):
				_system(String(m.text))
		"schmuck":   # Etappe 1: Reise-Schmuck gerieben (server welt.ts e.t === "schmuck"): ok → versetzen wie beim Wegstein
			if m.get("ok", false) and m.has("x"):
				_system("Du reist nach %s. | You travel to %s." % [m.get("name", ""), m.get("name", "")])
				_versetzen(float(m.x), float(m.y))
			elif m.has("text"):
				_system(String(m.text))
		"markt":   # Handelskontor (server/src/markt.ts): stand bzw. buch
			if String(m.get("tat", "")) == "stand":
				Spielzustand.markt = m
				Spielzustand.markt_geaendert.emit()
			elif String(m.get("tat", "")) == "buch":
				Spielzustand.markt_buch[String(m.get("g", ""))] = m
				Spielzustand.markt_geaendert.emit()
		"zurueck":
			if m.has("x") and m.has("y"):
				if m.has("text"): _system(String(m.text))
				_versetzen(float(m.x), float(m.y))
		"gekauft":
			var g := gegenstand(String(m.get("g", "")))
			_system("Gekauft: %s für %d Splitter. | Bought: %s for %d shards." % [g.get("name", m.get("g", "")), int(m.get("preis", 0)), g.get("name", m.get("g", "")), int(m.get("preis", 0))])
		"dialog":
			if _rede_ersatz(m):
				return
			Spielzustand.dialog_setzen(m)
			if String(m.get("oeffne", "")) == "grotte":   # Liam: Fenster der Lichtergrotte (Eintritt, Kiste, Laden)
				grotte_senden({"tat": "info"})
				Spielzustand.grotte_zeigen.emit()
		"quests":
			_quest_roh = m.get("b", {}) if m.get("b") is Dictionary else {}
			Spielzustand.questpunkte = int(m.get("punkte", 0))
			_quests_melden()
		"qtext":
			_system(String(m.get("text", "")))
		"abgeholt":
			if m.has("gesamtPunkte"):
				Spielzustand.questpunkte = int(m.gesamtPunkte)
				Spielzustand.quests_geaendert.emit()
		"admin_stand":   # Antwort auf admin_befehl: {ok, text, stand?, neuLaden?}
			Spielzustand.admin_stand = {"ok": bool(m.get("ok", false)), "text": String(m.get("text", "")), "stand": m.get("stand", {}) if m.get("stand") is Dictionary else {}}
			Spielzustand.admin_stand_geaendert.emit()
			if bool(m.get("neuLaden", false)) and bool(m.get("ok", false)):
				_admin_neu_laden()   # Inventar und Quests kommen frisch aus dem neuen Stand
		"aktionen":
			_aktionen_antwort(m)
		"aktion":   # #681: Wahl abgelehnt (nicht aus dem zuletzt gezeigten Menü dieses Ziels)
			if not bool(m.get("ok", true)) and String(m.get("text", "")) != "":
				Spielzustand.melden(Tx.wahl(String(m["text"])), "fehler")
		"auftrag":   # #672: phase unterwegs | da | ab (ab immer mit Text, außer bei eigenem Abbruch)
			_auftrag_antwort(m)
		"admin_ziele":   # {ok, liste: [{id,name,kategorie,region,stufe?}]} oder {ok:false, text}
			if bool(m.get("ok", false)) and m.get("liste") is Array:
				Spielzustand.admin_ziele = m.liste
				Spielzustand.admin_ziele_geaendert.emit()
			else:
				Spielzustand.melden(String(m.get("text", "Teleport geht nicht.")), "fehler")
		"admin_aktionen":   # {ok, liste: [{id, name, kategorie, text?}]} oder {ok:false, text} – Reiter „Werkzeuge“
			if bool(m.get("ok", false)) and m.get("liste") is Array:
				Spielzustand.admin_aktionen = m.liste
				Spielzustand.admin_aktionen_geaendert.emit()
			else:
				Spielzustand.melden(String(m.get("text", "Werkzeuge nicht verfügbar.")), "fehler")
		"admin_aktion":   # {ok, id, text}: Ergebnis eines Werkzeugs als Meldung
			Spielzustand.melden(String(m.get("text", "Erledigt." if bool(m.get("ok", false)) else "Geht nicht.")), "erfolg" if bool(m.get("ok", false)) else "fehler")
		"admin_teleport":   # {ok, id, name, x, y, region}: der Server hat die Stelle schon gesetzt (wie Wegstein)
			if bool(m.get("ok", false)) and m.has("x") and m.has("y"):
				_system("Teleport: %s" % String(m.get("name", "Ziel")))
				_versetzen(float(m.x), float(m.y))
			else:
				Spielzustand.melden(String(m.get("text", "Teleport geht nicht.")), "fehler")
		"pet":   # Gründer-Pet beim Anmelden / Fund beim Sammeln: {tat:"fund", id, wo?}
			if String(m.get("tat", "")) == "fund":
				Spielzustand.pet_fund.emit(String(m.get("id", "")), String(m.get("wo", "")))
		"gast_aus":
			Spielzustand.melden(String(m.get("text", "")), "fehler")
		"update":   # Update-Countdown (server/src/update.ts): stufe countdown | live | laeuft
			_update_stand(m)
		"etappen":   # welche Etappen in dieser Welt gelten (shared/etappen.ts): {an: [Nummern]}
			var an: Array = []
			for e in (m.get("an", []) if m.get("an") is Array else []): an.append(int(e))
			Spielzustand.etappen = an
			Spielzustand.etappen_empfangen = true
			Spielzustand.etappen_geaendert.emit()
		"stufe":   # Heldenstufe hat sich geändert (Aufstieg)
			if m.has("stufe") and not Spielzustand.held.is_empty():
				var neu_h: Dictionary = Spielzustand.held.duplicate()
				neu_h["level"] = int(m.stufe)
				Spielzustand.held_setzen(neu_h)
		"film":   # Filmmodus erlaubt (nur Admins), studio = Admin-Welt
			Spielzustand.film = {"erlaubt": bool(m.get("erlaubt", false)), "studio": bool(m.get("studio", false))}
			Spielzustand.film_geaendert.emit()

## ───── Update-Countdown, Etappen, Filmmodus (Server → Client) ─────
## Update: Spielzustand.update = {stufe: "countdown" | "live" | "laeuft", um (Unix-ms des Live-Gangs), versatz (Serveruhr − Geräteuhr, ms; wie UpdateStand in welt.ts), text („Neu: …“), sperre (keine neuen Instanzen/Durchgänge), minuten}
## + Signal update_geaendert (das HUD-Band hud/updateband.gd liest das). Die Erinnerung steht außerdem als Chatzeile.
func _update_stand(m: Dictionary) -> void:
	Spielzustand.update = {"stufe": String(m.get("stufe", "")), "um": float(m.get("um", 0)), "versatz": float(m.get("jetzt", 0)) - Time.get_unix_time_from_system() * 1000.0,
		"text": String(m.get("text", "")), "sperre": bool(m.get("sperre", false)), "minuten": int(m.get("minuten", 0))}
	Spielzustand.update_geaendert.emit()

## Millisekunden bis zum Live-Gang (Serveruhr); -1, wenn kein Countdown läuft
func update_rest_ms() -> float:
	var s: Dictionary = Spielzustand.update
	if s.is_empty() or String(s.stufe) != "countdown":
		return -1.0
	return maxf(0.0, float(s.um) - (Time.get_unix_time_from_system() * 1000.0 + float(s.versatz)))

## Gilt diese Etappe (Nummer, z. B. 1) in der Welt, in der der Spieler ist? (shared/etappen.ts, Server meldet beim Anmelden)
func etappe_an(nummer: int) -> bool:
	return nummer in Spielzustand.etappen

## Filmmodus (nur Admins; Server prüft): art = "spezial" (daten.id: wirbelwind | arkansiegel | eisenschuss | ranken | bruch | null), "unverwundbar" (daten.an), "angriff" (daten.an),
## "statisten" (daten.art, daten.anzahl bis 30), "statisten_weg". Spielzustand.film = {erlaubt, studio}.
func film_befehl(art: String, daten := {}) -> void:
	if not Spielzustand.film.get("erlaubt", false):
		return
	var m := {"t": "film_" + art}
	m.merge(daten)
	_kanal(m)

# ───── Admin-Welt (nur Admins in Riftmere Admin, welt_id "admin"; der Server prüft jedes Mal) ─────
## Spielstand der Admin-Welt: m = {tat: "lesen" | "voreinstellung"(name) | "skill"(skill, level) | "splitter"(anzahl) | "gegenstand"(id, anzahl) | "quest"(id, stand) | "alleQuests"(stand) | "merker" | "bossfassung"(name)}
## Antwort: Spielzustand.admin_stand {ok, text, stand} + Signal admin_stand_geaendert. Bei „neuLaden“ verbindet sich Netz kurz neu (wie das Neuladen im Web).
func admin_befehl(m: Dictionary) -> void:
	var d := m.duplicate()
	d["t"] = "admin_stand"
	_senden(d)

func _admin_neu_laden() -> void:
	var generation := _generation
	await get_tree().create_timer(0.7).timeout
	if generation != _generation or _verbindungswelt != "admin": return
	verlassen()
	await get_tree().create_timer(0.3).timeout
	if generation + 1 == _generation and get_meta("welt_id", "beta") == "admin":
		beitreten()

## Admin-Werkzeuge anfordern (Antwort: Spielzustand.admin_aktionen_geaendert) und ausführen. Die ids kommen nur vom Server.
func admin_aktionen_laden() -> void:
	_senden({"t": "admin_aktionen"})

func admin_aktion(id: String) -> void:
	_senden({"t": "admin_aktion", "id": id})

## Teleportziele anfordern (Antwort: Signal Spielzustand.admin_ziele_geaendert); admin_ziele() gibt die zuletzt bekannte Liste
func admin_ziele_laden() -> void:
	_senden({"t": "admin_ziele"})

func admin_ziele() -> Array:
	return Spielzustand.admin_ziele.duplicate(true)

## Zu einem Ziel springen (id aus admin_ziele); der Server setzt die Stelle, Netz versetzt den Helden
func admin_teleport(id: String) -> void:
	_pos_melden(true)
	_senden({"t": "admin_teleport", "id": id})

# ───── Pets (shared/pets.ts, #170): jedes Pet ist ein Gegenstand „pet_<id>“ im Rucksack; es folgt dem Helden und alle sehen es ─────
var _pets := {}
## Alle Pets (netz/pets.json): {id: {name, beruf, tat, gruender, nur_beute, text, gegenstand, bild}}
func pets() -> Dictionary:
	if _pets.is_empty():
		var f := FileAccess.open("res://netz/pets.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _pets = d
	return _pets

## Pet-Id zu einem Gegenstand („pet_nagbert“ → „nagbert“), sonst „“
func pet_aus_gegenstand(gegenstand: String) -> String:
	if gegenstand.begins_with("pet_") and pets().has(gegenstand.substr(4)): return gegenstand.substr(4)
	return ""

## Pets, die der Held im Rucksack hat (Ids)
func pets_im_rucksack() -> Array:
	var r := []
	for id in pets():
		if anzahl_im_rucksack(String(pets()[id].gegenstand)) > 0: r.append(id)
	return r

## Das aktive Pet des eigenen Helden (Id, „“ = keins) – aus der Spielerliste der Welt
func pet_aktiv() -> String:
	for s in Spielzustand.welt_spieler:
		if String(s.get("name", "")) == (String(Spielzustand.konto.get("name", "")) if Spielzustand.konto is Dictionary else ""): return String(s.get("pet", ""))
	return ""

## Pet rufen (folgt ab jetzt) – der Server prüft, ob es im Rucksack liegt; sonst Systemtext
func pet_rufen(id: String) -> void:
	_senden({"t": "pet", "tat": "rufen", "id": id})

## Pet wegschicken
func pet_weg() -> void:
	_senden({"t": "pet", "tat": "weg"})
# ───── Nias Salon (shared/salon.ts, #207): neues Aussehen gegen Splitter ─────
var _salon := {}
## Daten des Salons (netz/salon.json): {name, wer, region, x, y (Godot-Felder), weit, preis, waehrung, gruss, ja, nein, danach}
func salon_daten() -> Dictionary:
	if _salon.is_empty():
		var f := FileAccess.open("res://netz/salon.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _salon = d
	return _salon

## Ist der Held (Godot-Felder) nah genug an Nias Salon, um das Aussehen zu ändern? (wie amSalon: Umkreis `weit` um die Tür)
func am_salon(pos: Vector2) -> bool:
	var s := salon_daten()
	if s.is_empty():
		return false
	for q in salons():
		if Vector2(float(q.x), float(q.y)).distance_to(pos) <= float(s.weit):
			return true
	return false

## Alle Salons (Nia zuerst, dazu die von der Werkstatt gesetzten ws_…): [{id, x, y, region}] in Godot-Feldern; ohne Liste in der Datei nur Nias Salon
func salons() -> Array:
	var s := salon_daten()
	if s.is_empty():
		return []
	if s.get("salons") is Array and not (s["salons"] as Array).is_empty():
		return s["salons"]
	return [{"id": "nia", "x": s.x, "y": s.y, "region": s.get("region", "")}]

## Neues Aussehen bestellen: {g, frisur, bart, haar, haut} wie im Heldeneditor (die Startwaffe bleibt). Der Server prüft Nähe, Splitter und Aussehen und zieht den Preis erst jetzt ab.
## Antwort: Signal Spielzustand.salon_ergebnis(ok, text, preis); bei Erfolg ist Spielzustand.held.aussehen (und die Heldenliste) schon neu.
func salon_bitten(aussehen: Dictionary) -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_pos_melden(true)   # der Server prüft die Nähe an der zuletzt gemeldeten Stelle
	_senden({"t": "salon", "aussehen": aussehen})

func _salon_antwort(m: Dictionary) -> void:
	var ok := String(m.get("tat", "")) == "ok"
	var text := String(m.get("text", ""))
	if ok and m.get("held") is Dictionary and m.held.get("aussehen") is Dictionary:
		var neu_a: Dictionary = m.held.aussehen
		if not Spielzustand.held.is_empty():
			var h: Dictionary = Spielzustand.held.duplicate()
			h["aussehen"] = neu_a
			Spielzustand.held_setzen(h)
		var hl: Array = Spielzustand.helden
		for i in hl.size():
			if String(hl[i].get("klasse", "")) == String(_ich.get("held", "")) or hl.size() == 1:
				hl[i]["aussehen"] = neu_a
		Spielzustand.helden_geaendert.emit()
		_system("%s | Looks changed." % (text if text != "" else "Neues Aussehen."))
	elif not ok:
		_system(text if text != "" else "Das geht gerade nicht. | Not possible right now.")
	Spielzustand.salon_ergebnis.emit(ok, text, int(m.get("preis", 0)))

# ───── Heilende Stellen / Beten (shared/heilstellen.ts): Kapellen, nur mit Schalter, Abklingzeit je Konto auf dem Server ─────
var _heilstellen := []
## Alle Heilstellen (netz/heilstellen.json): [{id, name, x, y (Godot-Felder), weit, schalter, abkling_min, zu, geheilt, voll}]
func heilstellen() -> Array:
	if _heilstellen.is_empty():
		var f := FileAccess.open("res://netz/heilstellen.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Array: _heilstellen = d
	return _heilstellen

## Die Heilstelle in Reichweite von pos (Godot-Felder) oder {} (nur Entfernung; ob sie offen ist, entscheidet der Server)
func heilstelle_bei(pos: Vector2) -> Dictionary:
	for h in heilstellen():
		if Vector2(float(h.x), float(h.y)).distance_to(pos) <= float(h.weit): return h
	return {}

## Beten: meldet die Stelle und bittet den Server. Die Antwort steht im Chat (zu / Abklingzeit / geheilt / „fehlt nichts“); bei Heilung zusätzlich Signal Spielzustand.gebet(heilung, lp, max).
func beten() -> void:
	_aktiv_zuletzt = Time.get_ticks_msec()
	_pos_melden(true)
	_senden({"t": "beten"})

func _kanal_auf() -> void:
	if _admin_frist >= 0: return
	var socket := _ws
	var t := await Konto.token()
	if socket == null or socket != _ws or not _offen:
		return
	var q := "kampf=%s&ort=%s&held=%s&mit=&zd=1" % [_zone.karte, _zone.karte, String(_ich.get("held", _wunsch_held))]
	if _verbindungswelt == "admin":
		q += "&bild=2"
	# Wo der Held die Kampfwelt betritt (wie welt/kampf.ts verbinden mit lx/ly = s.ort):
	#  1. eine vorgegebene Stelle (Versetzen durch Wegstein/Fähre/Schiff, Test --bei)
	#  2. beim Neuverbinden: wo der Held gerade steht
	#  3. beim Anmelden: die vom Server gemerkte Stelle (ich.pos = {region, x, y}, Weltfelder; anschluss.ts serverStelle)
	#  sonst ohne Stelle: der Server nimmt den Startplatz (neue Konten, nach dem Tod)
	q += _welt_parameter()
	var bei := _eintritt
	if bei == Vector2.INF and Spielzustand.held.has("pos"):
		bei = Spielzustand.held.pos
	if bei == Vector2.INF and _ich.get("pos") is Dictionary and _ich.pos.get("x") != null and _ich.pos.get("y") != null:
		bei = Vector2(float(_ich.pos.x) - URSPRUNG, float(_ich.pos.y) - URSPRUNG)
		if String(_ich.pos.get("region", "")) != "" and String(_ich.pos.region) != _region:
			_region = String(_ich.pos.region)
			_senden({"t": "ort", "ort": _region})
	_eintritt = Vector2.INF
	if bei != Vector2.INF:
		q += "&lx=%.2f&ly=%.2f" % [bei.x - (float(_zone.x0) - URSPRUNG), bei.y - (float(_zone.y0) - URSPRUNG)]
	_leser = Leser.new()
	_held_id = -1
	_letzte_z = -1.0
	_ws.send_text("K!" + JSON.stringify({"t": "auf", "q": q}))
	_kanal_offen = true
	_kanal({"t": "anmeldung", "token": t, "geraet": geraete_id(), "wieder": false})

func _kanal_nachricht(m: Dictionary) -> void:
	match String(m.get("t", "")):
		"hallo":
			for k in (m.get("kann", []) if m.get("kann") is Array else []):
				_kann[String(k)] = true   # Merkmale des Servers (auftrag, hieb_b, fx …): neue Wege nur, wenn er sie kann
			kampfeinstellungen_senden()   # gespeicherten Stil und Autoangriff dem Server geben (sonst Standard, obwohl die Anzeige etwas anderes zeigt)
			messung.soll_ms = 1000.0 / maxf(1.0, float(m.get("tick", 2)))
			takt_ms = messung.soll_ms
			_npcs_setzen()
			freunde_laden()
			if _verloren_seit >= 0:
				Spielzustand.melden("Wieder verbunden. | Reconnected.", "info")
			_verloren_seit = -1
			_wieder_versuch = 0
			_token_neu_versucht = false
			Spielzustand.verbindung = "im_spiel"
		"zd":
			if _leser != null:
				var z = _leser.lesen(m.get("z", {}))
				if z != null:
					_zustand(z)
		"z":
			_zustand(m.get("z", {}))
		"namen":
			_namen.clear()
			for n in m.get("liste", []):
				_namen[int(n.id)] = n
			for id in Spielzustand.spieler:
				if _namen.has(id):
					Spielzustand.spieler[id]["name"] = String(_namen[id].name)
					Spielzustand.spieler[id]["level"] = int(_namen[id].get("stufe", 1))
					Spielzustand.spieler[id]["aussehen"] = _aussehen(id)
					Spielzustand.spieler[id]["waffe"] = _waffe(id)
					Spielzustand.spieler[id]["ausruestung"] = _ausruestung(id)
					Spielzustand.spieler_geaendert.emit(id)
			if _namen.has(_held_id) and not Spielzustand.held.is_empty():
				var ausn := _aussehen(_held_id)
				if not ausn.is_empty() or not (Spielzustand.held.get("aussehen", null) is Dictionary and not (Spielzustand.held["aussehen"] as Dictionary).is_empty()):
					Spielzustand.held["aussehen"] = ausn   # eine leere Meldung der Namensliste überschreibt das gewählte Aussehen nicht (Fehlerliste F-A)
				Spielzustand.held["waffe"] = _waffe(_held_id)
				Spielzustand.held["ausruestung_namen"] = _ausruestung(_held_id)
				Spielzustand.held_geaendert.emit()

## Ein voller Zustand (Spieltakt): Takt messen, Einträge mit Gleit-Start setzen, Verschwundene entfernen
## Gegner, die gerade gestorben sind: id → Zeitpunkt (ms), bis zu dem sie (tot) stehen bleiben
var _sterbend := {}
## Mitschnitt für Tests (ci/kampf_mitschnitt): ist mitschnitt ein Array, landet jeder rohe Zustand (Zeit, Wesen, Ereignisse) darin
var mitschnitt = null
var empfangen = null   ## Tests (ci/gesamt_probe): ist das ein Array, landet jede Welt-Nachricht (geparst) darin
func _zustand(z: Dictionary) -> void:
	if mitschnitt is Array:
		(mitschnitt as Array).append({"ms": Time.get_ticks_msec(), "z": z.duplicate(true)})
	var jetzt := Time.get_ticks_usec() / 1000.0
	if _letzte_z >= 0.0:
		var d := jetzt - _letzte_z
		if d > 0.0 and d < 2000.0:
			takt_ms = takt_ms * 0.7 + d * 0.3
	_letzte_z = jetzt
	messung.zustand_da(int(z.get("tick", 0)), jetzt)
	var ich: Dictionary = z.get("ich", {}) if z.get("ich") is Dictionary else {}
	if ich.has("id"):
		_held_id = int(ich.id)
	var dx := float(_zone.x0) - URSPRUNG
	var dy := float(_zone.y0) - URSPRUNG
	var da_spieler := {}
	var da_gegner := {}
	var formen = z.get("formen")
	# Tödlicher Treffer (Mitschnitt 17.12.): der Server nimmt den Gegner im SELBEN Zustand aus „w“, in dem „schaden“ und „tot“ kommen.
	# Bisher wurde er sofort entfernt – keine Trefferzahl, keine Todesbewegung. Jetzt bleibt er kampf.tot_nachlauf s als tot stehen.
	var tote := {}
	for ev in z.get("ev", []):
		if ev is Dictionary and String(ev.get("a", "")) == "tot":
			tote[int(ev.get("id", -1))] = true
	for e in z.get("w", []):
		var id := int(e[0])
		var pos := Vector2(float(e[4]) + dx, float(e[5]) + dy)
		var tot := bool(e[10])
		if id == _held_id:
			var alt: Dictionary = Spielzustand.held
			var neu := _eintrag(alt, pos, e, jetzt, alt.is_empty())
			if not alt.is_empty() and alt.get("tot", false) != tot:
				Spielzustand.kampf_melden({"a": "tod" if tot else "wiederbelebt", "id": id, "ich": true, "pos": pos})
				if tot:
					Spielzustand.melden("Du bist gefallen – gleich stehst du wieder auf. | You fell – you will rise again shortly.", "fehler")
			neu["wieder"] = float(ich.get("wieder", 0.0))
			if ich.get("xp") is Dictionary:
				neu["skills"] = ich.xp   # Kampf-Skills: XP je Skill (Level rechnet das HUD wie skills.ts)
			if ich.get("ausdauer") is Array and ich.ausdauer.size() >= 2:   # [Wert in %, rennt] (Kampfregeln v2)
				neu["ausdauer"] = float(ich.ausdauer[0]); neu["ausdauer_max"] = 100.0; neu["rennt"] = int(ich.ausdauer[1]) == 1
			if not neu.has("ausdauer"):
				neu["ausdauer"] = 100.0; neu["ausdauer_max"] = 100.0; neu["rennt"] = false
			# Spezialangriff (Etappe 2): [Energie 0–100, markiert, kann] – kann = die Waffe hat einen Spezialangriff und ist geladen
			if ich.get("spez") is Array and ich.spez.size() >= 3:
				neu["spezial"] = {"energie": float(ich.spez[0]), "markiert": int(ich.spez[1]) == 1, "kann": int(ich.spez[2]) == 1}
			else:
				neu["spezial"] = {"energie": 0.0, "markiert": false, "kann": false}
			neu.merge({"id": id, "name": String(_ich.get("name", "")), "held": String(_ich.get("held", "")), "level": int(ich.get("stufe", alt.get("level", 1))),
				"ep": ich.get("ep", alt.get("ep", 0)), "aussehen": alt.get("aussehen", {})}, true)
			# Namensliste kam vor dem ersten Zustand (Held noch leer, dort übersprungen): Aussehen, Waffe und Ausrüstung jetzt nachtragen.
			# Sonst blieb der Standard-Held stehen, bis die nächste Namensliste kam (erst beim An-/Ablegen). Build 106, Fehlerliste B10.
			if _namen.has(id) and not (neu.get("aussehen") is Dictionary and not (neu["aussehen"] as Dictionary).is_empty()):
				var ausn := _aussehen(id)
				if not ausn.is_empty():
					neu["aussehen"] = ausn
					neu["waffe"] = _waffe(id)
					neu["ausruestung_namen"] = _ausruestung(id)
			Spielzustand.held_setzen(neu)
		elif int(e[1]) == 1:
			da_spieler[id] = true
			var alt: Dictionary = Spielzustand.spieler.get(id, {})
			var neu := _eintrag(alt, pos, e, jetzt, alt.is_empty())
			neu["name"] = String(_namen[id].name) if _namen.has(id) else alt.get("name", "")
			neu["aussehen"] = _aussehen(id) if _namen.has(id) else alt.get("aussehen", {})
			neu["waffe"] = _waffe(id) if _namen.has(id) else alt.get("waffe", "")
			neu["ausruestung"] = _ausruestung(id) if _namen.has(id) else alt.get("ausruestung", {})
			neu["level"] = int(_namen[id].get("stufe", 1)) if _namen.has(id) else alt.get("level", 1)
			if _geaendert(alt, neu):
				Spielzustand.spieler_setzen(id, neu)
		else:
			da_gegner[id] = true
			var alt: Dictionary = Spielzustand.gegner.get(id, {})
			var neu := _eintrag(alt, pos, e, jetzt, alt.is_empty())
			neu["art"] = String(e[2])
			var form = formen.get(str(id)) if formen is Dictionary else null
			neu["stil"] = preload("res://figuren/formen.gd").nummer(form, "stil")
			neu["phase"] = preload("res://figuren/formen.gd").nummer(form, "phase")
			neu["ziel_id"] = 0
			if _geaendert(alt, neu):
				Spielzustand.gegner_setzen(id, neu)
	for id in Spielzustand.spieler.keys():
		if not da_spieler.has(id):
			Spielzustand.spieler_entfernen(id)
	var jetzt_ms := Time.get_ticks_msec()
	for id in Spielzustand.gegner.keys():
		if da_gegner.has(id):
			_sterbend.erase(id)
			continue
		if tote.has(int(id)) and not _sterbend.has(id):
			var g: Dictionary = (Spielzustand.gegner[id] as Dictionary).duplicate()
			g["tot"] = true
			g["anim"] = "tot"
			g["lp"] = 0
			_sterbend[id] = jetzt_ms + int(Werte.zahl("kampf.tot_nachlauf", 1.6) * 1000.0)
			Spielzustand.gegner_setzen(id, g)
			continue
		if _sterbend.has(id) and jetzt_ms < int(_sterbend[id]):
			continue
		_sterbend.erase(id)
		Spielzustand.gegner_entfernen(id)
	var gs := {}
	for g in z.get("g", []):
		if g is Array and g.size() >= 4:
			gs[int(g[0])] = {"art": String(g[3]), "pos": Vector2(float(g[1]) + dx, float(g[2]) + dy)}
	if not (gs.is_empty() and Spielzustand.geschosse.is_empty()):
		Spielzustand.geschosse = gs
		Spielzustand.geschosse_geaendert.emit()
	if ich.has("zielId") and int(ich.zielId) != int(Spielzustand.kampf.get("ziel_id", 0)):
		Spielzustand.kampf["ziel_id"] = int(ich.zielId)
		Spielzustand.kampf["aktiv"] = int(ich.zielId) != 0
	for ev in z.get("ev", []):
		if ev is Dictionary:
			var e2: Dictionary = ev.duplicate()
			# Felder wie in Spielzustand.gd beschrieben (ziel_id, art, wert) zusätzlich zum Serverformat (a, id, n)
			e2["ziel_id"] = int(ev.get("id", -1))   # JSON liefert Floats: Dictionary.has(12.0) trifft den Schlüssel 12 NICHT (Gegner-Ziel würde nie erkannt)
			e2["art"] = {"schaden": "schaden", "heil": "heilung", "null": "verfehlt", "block": "verfehlt"}.get(String(ev.get("a", "")), String(ev.get("a", "")))
			e2["wert"] = ev.get("n", 0)
			# Effekt-Baukasten (figuren/effekte.gd): Felder und Punkte der Boss-Ereignisse in Godot-Felder umrechnen (wie die Wesen: + Zone − URSPRUNG)
			if ev.get("felder") is Array:
				var fg_l: Array = []
				for c in ev["felder"]:
					if c is Array and c.size() >= 2:
						fg_l.append(Vector2(float(c[0]) + dx, float(c[1]) + dy))
				e2["felder_g"] = fg_l
			if ev.has("x") and ev.has("y"):
				e2["ort_g"] = Vector2(float(ev["x"]) + dx, float(ev["y"]) + dy)
			var wer = _wesen(int(ev.get("id", -1)))
			if wer != null:
				e2["pos"] = wer.pos
				e2["ich"] = int(ev.get("id", -1)) == _held_id
			Spielzustand.kampf_melden(e2)
	if ich.has("id") and not Spielzustand.held.is_empty():
		_region_pruefen(Spielzustand.held.pos)
		if not _ankunft.is_empty():
			var an := _ankunft
			if _angekommen(an):
				_ankunft = {}
				_pos_melden(true)
				(an.tun as Callable).call()
			elif ankunft_aufgeben(an, Spielzustand.held, laeuft(Spielzustand.held), Time.get_ticks_msec()):
				# Held kommt nicht hin (Figur im Weg, Weg versperrt) oder es dauert zu lange: trotzdem tun – der Server antwortet
				# (Gespräch „Komm ein Stück näher …“, Laden/Bank/Station mit Hinweis). Nie still verwerfen (Wenzel, Build 114).
				_ankunft = {}
				_pos_melden(true)
				(an.tun as Callable).call()
		if not _herstell_wartet.is_empty():
			var hw := _herstell_wartet
			if _angekommen(hw) or ankunft_aufgeben(hw, Spielzustand.held, laeuft(Spielzustand.held), Time.get_ticks_msec()):
				_herstell_beginnen(hw.rezept, hw.menge)   # auch ohne Ankunft: der Server sagt, was fehlt (nie still verwerfen)
		if not _sammel_wartet.is_empty():
			var sw := _sammel_wartet
			if _angekommen(sw) or ankunft_aufgeben(sw, Spielzustand.held, laeuft(Spielzustand.held), Time.get_ticks_msec()):
				_sammel_beginnen(sw.beruf, sw.id)   # auch ohne Ankunft: der Server sagt „Geh näher …“ (nie still verwerfen)
		_kampfart_pruefen(Spielzustand.held.pos)
		_pos_melden()

## Eintrag mit Gleit-Start: beginnt dort, wo die Figur gerade gezeigt wird (wie kampf.ts: vx0 = f.x, t0 = jetzt)
func _eintrag(alt: Dictionary, pos: Vector2, e: Array, jetzt: float, neu_da: bool) -> Dictionary:
	var d := alt.duplicate()
	if neu_da or not alt.has("pos"):
		d["von"] = pos; d["t0"] = -1e9
	elif alt.pos != pos:
		var gezeigt := darstell_pos(alt, jetzt)
		if alt.get("id", -1) == _held_id and _held_id >= 0:
			messung.neues_feld(gezeigt, alt.pos)
		d["von"] = gezeigt; d["t0"] = jetzt
	d["pos"] = pos
	d["typ"] = String(e[2])
	d["blick"] = float(e[6])   # Server-Winkel: atan2(dy, dx) in der Welt-Ebene (x, y)
	d["blick_rot"] = atan2(cos(d["blick"]), sin(d["blick"]))   # dasselbe als Godot-Drehung rotation.y (Modell blickt bei 0 nach +z)
	d["lp"] = int(e[7])
	d["lp_max"] = int(e[8])
	d["bits"] = int(e[9])
	d["tot"] = bool(e[10])
	d["anim"] = "tot" if d.tot else ("laufen" if alt.has("pos") and (alt.pos != pos or laeuft(d, jetzt)) else "ruhe")
	return d

## Inventar vom Server (invFuerBrowser: faecher = 24 Fächer, leer = null; Fach = id oder {g, n})
func _inventar(inv: Dictionary) -> void:
	var plaetze: Array = []
	var faecher: Array = inv.get("faecher", []) if inv.get("faecher") is Array else []
	var daten_fach: Array = inv.get("daten", []) if inv.get("daten") is Array else []
	for i in faecher.size():
		var f = faecher[i]
		if f == null:
			continue
		var id := String(f) if f is String else String(f.get("g", ""))
		var g := gegenstand(id)
		var fd = f.get("d") if f is Dictionary else null   # Fach {g, n, d} (shared/gegenstaende.ts Fach)
		if not (fd is Dictionary) and i < daten_fach.size():
			fd = daten_fach[i]                               # ältere Form: inv.daten[i]
		var schein: bool = fd is Dictionary and bool(fd.get("schein", false))   # Etappe 1: Lagerschein (shared/lagerschein.ts)
		plaetze.append({"id": id, "anzahl": 1 if f is String else int(f.get("n", 1)), "platz": i, "name": g.get("name", id), "art": g.get("art", ""), "schein": schein})
	_wirkungen(inv.get("wirkungen", []) if inv.get("wirkungen") is Array else [])
	if inv.get("berufe") is Dictionary and not Spielzustand.held.is_empty():
		Spielzustand.held["berufe"] = inv.berufe   # Berufe: XP je Beruf
		Spielzustand.held_geaendert.emit()
	Spielzustand.inventar_setzen({"plaetze": plaetze, "ausgeruestet": inv.get("angelegt", {}), "faecher": faecher.size(), "roh": inv})

## Wirkungen [{id, art, werte, bis (Unix-ms)}] → Spielzustand.wirkungen mit Name/Text/Symbol aus netz/wirkungen.json, bis in Time.get_ticks_msec
var _wirk_defs := {}
func _wirkungen(liste: Array) -> void:
	if _wirk_defs.is_empty():
		var f := FileAccess.open("res://netz/wirkungen.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _wirk_defs = d
	var jetzt_unix := Time.get_unix_time_from_system() * 1000.0
	var aus: Array = []
	for w in liste:
		if not (w is Dictionary): continue
		var D: Dictionary = _wirk_defs.get(String(w.get("id", "")), {})
		var bis := Time.get_ticks_msec() + int(float(w.get("bis", 0)) - jetzt_unix)
		if bis > Time.get_ticks_msec():
			aus.append({"id": String(w.id), "name": D.get("name", w.id), "text": D.get("text", ""), "symbol": D.get("symbol", ""), "werte": w.get("werte", {}), "bis": bis})
	Spielzustand.wirkungen = aus
	Spielzustand.wirkungen_geaendert.emit()

## Unix-ms → Time.get_ticks_msec
func _ms_lokal(unix_ms: float) -> int:
	return Time.get_ticks_msec() + int(unix_ms - Time.get_unix_time_from_system() * 1000.0)

func _fach_id(platz: int) -> String:
	for p in Spielzustand.inventar.get("plaetze", []):
		if int(p.platz) == platz:
			return String(p.id)
	return ""

func _wesen(id: int):
	if id == _held_id and not Spielzustand.held.is_empty():
		return Spielzustand.held
	if Spielzustand.spieler.has(id):
		return Spielzustand.spieler[id]
	return Spielzustand.gegner.get(id)

func _geaendert(alt: Dictionary, neu: Dictionary) -> bool:
	for k in ["art", "stil", "phase", "pos", "blick", "lp", "lp_max", "tot", "bits", "name", "anim", "aussehen", "level", "waffe", "ausruestung"]:
		if alt.get(k) != neu.get(k):
			return true
	return false

## Region an der Stelle (Godot-Felder); "" außerhalb aller Regionen
func region_bei(p: Vector2) -> String:
	var wx := p.x + URSPRUNG
	var wy := p.y + URSPRUNG
	for id in REGIONEN:
		var z: Dictionary = REGIONEN[id]
		if wx >= z.x0 and wy >= z.y0 and wx < z.x0 + z.b and wy < z.y0 + z.h:
			return id
	return ""

## Kampfart an der Stelle (wie kampf.ts mehrkampf + anschluss.ts kampfartZeigen): "mehr" in Mehrkampf-Bereichen, sonst "einzel"
## (das Web kennt in der offenen Welt kein „sicher“ mehr – auch die Waldmark gilt als Solo, 25.11.2026)
func kampfart_bei(p: Vector2) -> String:
	var x := p.x - (float(_zone.x0) - URSPRUNG)
	var y := p.y - (float(_zone.y0) - URSPRUNG)
	for m in _zone.get("mehrkampf", []):
		if x >= m[0] and x <= m[2] and y >= m[1] and y <= m[3]:
			return "mehr"
	return "einzel"

func _kampfart_pruefen(p: Vector2) -> void:
	var k := kampfart_bei(p)
	if k != Spielzustand.kampfart:
		Spielzustand.kampfart = k

## Aussehen eines Helden aus der Namensliste des Servers (n.a, wie kampf.ts): {g, frisur, bart, haar, haut, …}; {} = Grundfigur des Satzes
func _aussehen(id: int) -> Dictionary:
	var n = _namen.get(id)
	if not (n is Dictionary) or not (n.get("a") is Dictionary):
		return {}
	return n.a.aussehen if n.a.get("aussehen") is Dictionary else n.a

## Angelegte Ausrüstung eines Helden aus der Namensliste (Feld „ang“, Systeme 11.12.): {platz: gegenstand_id} (kopf, brust, beine, waffe, schild …);
## {} = nichts gemeldet → Grundausrüstung zur Waffe. Tolerant gegenüber Liste [[platz, id], …] oder {platz: {g}}.
func _ausruestung(id: int) -> Dictionary:
	var n = _namen.get(id)
	if not (n is Dictionary):
		return {}
	var a = n.get("ang", n.a.get("ang") if n.get("a") is Dictionary else null)
	var d := {}
	if a is Dictionary:
		for k in a:
			var v = a[k]
			d[String(k)] = String(v.get("g", "")) if v is Dictionary else String(v)
	elif a is Array:
		for x in a:
			if x is Array and x.size() >= 2:
				d[String(x[0])] = String(x[1])
	return d

## Startwaffe eines Helden aus der Namensliste ("schwert" | "bogen" | "stab"; "" = unbekannt)
func _waffe(id: int) -> String:
	var n = _namen.get(id)
	return String(n.a.get("waffe", "")) if n is Dictionary and n.get("a") is Dictionary else ""

## Feste Figuren (Händler, Questgeber) aus netz/npcs.json – das Web stellt sie ebenso selbst auf, der Server sendet sie nicht
func _npcs_setzen() -> void:
	if not Spielzustand.npcs.is_empty():
		return
	var f := FileAccess.open("res://netz/npcs.json", FileAccess.READ)
	if f == null:
		return
	var d = JSON.parse_string(f.get_as_text())
	if not (d is Dictionary):
		return
	# Figuren, die erst dieser Build kann (netz/npcs_neu.json: Kontor-Händler, Jagdmeisterinnen, Liam) – ältere Apps lesen die Datei nicht
	if FileAccess.file_exists("res://netz/npcs_neu.json"):
		var dn = JSON.parse_string(FileAccess.get_file_as_string("res://netz/npcs_neu.json"))
		if dn is Dictionary:
			d.merge(dn, true)
	# Händler und Questfigur an derselben Stelle (gleicher Name nah beieinander oder dieselbe Stelle) sind EINE Figur, wie im Web (anStelle):
	# die Questfigur bleibt, der Laden hängt an ihr (Fehlerliste F12)
	var weg := {}
	for qid in d:
		var qn: Dictionary = d[qid]
		if String(qn.get("quest", "")) == "" or String(qn.get("laden", "")) != "":
			continue
		for lid in d:
			var ln: Dictionary = d[lid]
			if not String(lid).begins_with("laden_") or weg.has(lid) or String(ln.get("laden", "")) == "":
				continue
			var dist := Vector2(float(qn.x) - float(ln.x), float(qn.y) - float(ln.y)).length()
			if dist < 0.6 or (dist < 3.0 and String(qn.name) == String(ln.name)):
				qn["laden"] = ln["laden"]
				weg[lid] = true
				break
	for id in d:
		if weg.has(id):
			continue
		var n: Dictionary = d[id]
		if false and n.get("bedingt", false):   # Jori (kommt) steht an ihrem Platz: ohne sie gibt es den Anfang der ersten Quest nicht
			continue
		Spielzustand.npc_setzen(id, {"art": n.art, "name": n.name, "pos": Vector2(n.x, n.y), "blick": n.blick,
			"richtung": Vector2(n.richtung[0], n.richtung[1]), "anim": "ruhe", "laden": n.get("laden", ""), "quest": n.get("quest", ""), "salon": n.get("salon", ""),
			"kontor": n.get("kontor", ""), "vor": n.get("vor"), "spruch": n.get("spruch", ""), "jagdtafel": n.get("jagdtafel", "")})

## Andere Region betreten: der Welt-Verbindung melden (Boden, Mitspieler, Chat in der Nähe gelten je Region – welt.ts)
func _region_pruefen(p: Vector2) -> void:
	var r := region_bei(p)
	if r != "" and r != _region:
		_region = r
		_senden({"t": "ort", "ort": r})

## Am Standplatz angekommen? Genau dort – oder der Held steht still (der Server hat ihn wegen eines gesperrten Felds daneben geführt)
## und ist höchstens 2,5 Felder entfernt: dann beginnen, die Nähe prüft der Server.
## Aufgeben und trotzdem tun: Held steht seit 2,5 s, ohne anzukommen (bei einer Figur erst nach dem Nachlaufen), oder 30 s sind um
static func ankunft_aufgeben(an: Dictionary, h: Dictionary, laeuft_jetzt: bool, jetzt: int) -> bool:
	var seit := jetzt - int(an.get("seit", jetzt))
	if seit > 30000:
		return true
	if laeuft_jetzt or seit < 2500:
		return false
	return an.get("ziel", Vector2.INF) == Vector2.INF or an.get("nach", false)

func _lauf_nach(p: Vector2) -> void:
	_kanal({"t": "lauf", "x": snappedf(p.x - (float(_zone.x0) - URSPRUNG), 0.01), "y": snappedf(p.y - (float(_zone.y0) - URSPRUNG), 0.01)})

func _angekommen(w: Dictionary) -> bool:
	var h: Dictionary = Spielzustand.held
	var zl: Vector2 = w.get("ziel", Vector2.INF)
	if zl != Vector2.INF:
		var dz: float = h.pos.distance_to(zl)
		if dz <= float(w.get("weit", 3.5)) - 0.5:
			return true
		if Time.get_ticks_msec() - int(w.seit) > 1200 and not laeuft(h) and not w.get("nach", false):
			w["nach"] = true   # stehen geblieben, zu weit: direkt auf die Figur zu (der Server hält vor ihr an)
			w["seit"] = Time.get_ticks_msec()
			_lauf_nach(zl + (h.pos - zl).normalized() * 1.2)
		return false
	var d: float = h.pos.distance_to(w.stand)
	if d < 0.6:
		return true
	return d <= 2.5 and Time.get_ticks_msec() - int(w.seit) > 1200 and not laeuft(h)

## Eigene Stelle an die Welt-Verbindung (wie welt.ts weltPos: bei Bewegung höchstens ~6×/s, sonst alle 2 s; wx/wy = Weltfelder)
var _spieler_leser := NetzSpielerliste.new()

## Spielerliste der Welt-Verbindung übernehmen: Spielzustand.welt_spieler [{id, name, held, level, gast, aussehen, waffe, pet, arbeit, pos}] (Weltfelder → Godot-Felder), Arbeit (w) und Pet (p) auch in die gleichnamigen Spieler der Kampfwelt
func _welt_spieler(liste: Array, online: int) -> void:
	var neu: Array = []
	var arbeit := {}
	var pet := {}
	for e in liste:
		if not (e is Dictionary): continue
		var n := String(e.get("n", ""))
		var p := Vector2.INF
		if e.has("wx") and e.has("wy"):
			p = Vector2(float(e.wx) - URSPRUNG, float(e.wy) - URSPRUNG)
		var held_a: Dictionary = e.get("a", {}) if e.get("a") is Dictionary else {}   # Fremder.a = {aussehen: {g, frisur …}, waffe …} (Heldeneditor)
		neu.append({"id": int(e.get("i", -1)), "name": n, "held": String(e.get("h", "")), "level": int(e.get("s", 1)), "gast": int(e.get("g", 0)) == 1,
			"aussehen": held_a.get("aussehen", {}) if held_a.get("aussehen") is Dictionary else {}, "waffe": String(held_a.get("waffe", "")), "pet": String(e.get("p", "")), "arbeit": e.get("w", {}) if e.get("w") is Dictionary else {}, "pos": p})
		arbeit[n] = neu[-1].arbeit
		pet[n] = neu[-1].pet
	Spielzustand.welt_spieler = neu
	Spielzustand.online = online
	Spielzustand.welt_spieler_geaendert.emit()
	for id in Spielzustand.spieler:
		var s: Dictionary = Spielzustand.spieler[id]
		var nm := String(s.get("name", ""))
		if nm == "" or not arbeit.has(nm): continue
		if s.get("arbeit", {}) != arbeit[nm] or String(s.get("pet", "")) != String(pet[nm]):
			s["arbeit"] = arbeit[nm]
			s["pet"] = pet[nm]
			Spielzustand.spieler_geaendert.emit(id)

## Arbeit anderer Spieler: {a: "hieb"|"werken"|"angeln", u: Werkzeugmodell, c: Bewegung, l: Teil links, x, y: Ziel in Godot-Feldern} oder {} (Quelle: Spielerliste der Welt)
func arbeit_von(name: String) -> Dictionary:
	for s in Spielzustand.welt_spieler:
		if s.name == name:
			var w: Dictionary = s.arbeit.duplicate()
			if w.has("x") and w.has("y"):
				w.x = float(w.x) - URSPRUNG; w.y = float(w.y) - URSPRUNG
			return w
	return {}

# ───── Eigene Arbeit melden (shared/arbeit.ts, arbeit.ts): die anderen sehen, was der Held gerade tut ─────
var _arbeit_daten := {}
var _arbeit_ziel := Vector2.INF   # Stelle, an der gesammelt wird (Godot-Felder)
func _arbeit_json() -> Dictionary:
	if _arbeit_daten.is_empty():
		var f := FileAccess.open("res://netz/arbeit.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary: _arbeit_daten = d
	return _arbeit_daten

## Was der eigene Held gerade tut, als Arbeit-Dictionary für den Server (Weltfelder) – {} = nichts (Laufen, Hand-Berufe ohne Werkzeug zählen nicht, wie im Web)
func arbeit_eigene() -> Dictionary:
	var d := _arbeit_json()
	if d.is_empty() or Spielzustand.held.is_empty() or Spielzustand.held.get("anim", "") == "laufen":
		return {}
	var w := {}
	var s: Dictionary = Spielzustand.sammeln
	var h: Dictionary = Spielzustand.herstellen
	if s.get("aktiv", false):
		var wz := String(s.get("werkzeug", ""))
		match String(s.get("beruf", "")):
			"holz":
				if d.beil.has(wz): w = {"a": "hieb", "u": d.beil[wz]}
			"berg":
				if d.hacke.has(wz): w = {"a": "hieb", "u": d.hacke[wz], "c": String(d.hieb_clip.berg)}
			"fisch":
				if wz == "angelrute": w = {"a": "angeln", "u": d.angel}
		if not w.is_empty() and _arbeit_ziel != Vector2.INF:
			w["x"] = snappedf(_arbeit_ziel.x + URSPRUNG, 0.1); w["y"] = snappedf(_arbeit_ziel.y + URSPRUNG, 0.1)
	elif h.get("aktiv", false):
		var tat := String(d.tat.get(String(h.get("rezept", "")), ""))
		if d.werk.has(tat):
			var t: Dictionary = d.werk[tat]
			w = {"a": "werken"}
			if String(t.werkzeug) != "": w["u"] = t.werkzeug
			if t.clips.size() > 0: w["c"] = t.clips[0]
			if t.has("links"): w["l"] = t.links
			var held_pos: Vector2 = Spielzustand.held.pos
			var best = null
			var bd := 12.0
			for S in handwerk().get("werkstaetten", []):
				if String(S.station) != String(h.get("station", "")): continue
				var dd := Vector2(S.x, S.y).distance_to(held_pos)
				if dd < bd: bd = dd; best = Vector2(S.x, S.y)
			if best != null:
				w["x"] = snappedf(best.x + URSPRUNG, 0.1); w["y"] = snappedf(best.y + URSPRUNG, 0.1)
	return w

func _pos_melden(sofort := false) -> void:
	var h: Dictionary = Spielzustand.held
	if not h.has("pos"):
		return
	var j := Time.get_ticks_msec()
	var p: Vector2 = h.pos
	var l := 1 if h.get("anim") == "laufen" else 0
	var g := _pos_gesendet
	var w := arbeit_eigene() if l == 0 else {}   # #67: was der Held gerade tut (wer läuft, arbeitet nicht)
	var wk := JSON.stringify(w) if not w.is_empty() else ""
	# Die Stelle alle 2 s zählt beim Server als Aktivität (welt.ts zuletzt): im Hintergrund NICHT mehr, sonst hält ein laufender, aber verlassener Client die Verbindung ewig offen
	if sofort or ((Vector2(g.x, g.y).distance_to(p) > 2 or l != g.l) and j - g.t > 160) or (j - g.t > 2000 and _hintergrund_seit < 0) or (wk != String(g.get("w", "")) and j - g.t > 160):
		_pos_gesendet = {"x": p.x, "y": p.y, "t": j, "l": l, "w": wk}
		var m := {"t": "pos", "x": p.x, "y": p.y, "b": snappedf(float(h.get("blick", 0.0)), 0.01), "l": l, "wx": snappedf(p.x + URSPRUNG, 0.01), "wy": snappedf(p.y + URSPRUNG, 0.01)}
		if not w.is_empty(): m["w"] = w
		_senden(m)

## je Bild: Heldposition messen (gezeigt gegen Server)
func _bild_messen(dt: float) -> void:
	var h: Dictionary = Spielzustand.held
	if not h.has("pos"):
		_bild_vorher = Vector2.INF
		return
	var jetzt := Time.get_ticks_usec() / 1000.0
	var g := darstell_pos(h, jetzt)
	var schritt := 0.0 if _bild_vorher == Vector2.INF else g.distance_to(_bild_vorher)
	_bild_vorher = g
	messung.bild(g, h.pos, laeuft(h, jetzt), schritt, dt)
	if Einstellungen.debug_hud and _anzeige == null and Spielzustand.verbindung == "im_spiel":
		_anzeige = preload("res://netz/netz_anzeige.gd").new()
		get_tree().root.add_child.call_deferred(_anzeige)

var gesendet = null   ## Tests: ist das ein Array, landet jede Welt-Nachricht zusätzlich darin
func _senden(m: Dictionary) -> void:
	if gesendet is Array:
		(gesendet as Array).append(m.duplicate(true))
	if _ws != null and _ws.get_ready_state() == WebSocketPeer.STATE_OPEN:
		_ws.send_text(JSON.stringify(m))

func _kanal(m: Dictionary) -> void:
	if _kanal_offen and _ws != null and _ws.get_ready_state() == WebSocketPeer.STATE_OPEN:
		_ws.send_text("K" + JSON.stringify(m))

func _trennen(code: int, grund: String) -> void:
	_verbindungswelt = ""
	_region = "waldmark"
	_eintritt = Vector2.INF
	_folge = {}
	_freund_status = []
	_freund_meine = {}
	fluester_ziel = ""
	_generation += 1
	_admin_frist = -1
	_verzoegert.clear()
	if _ws != null:
		if _kanal_offen:
			_ws.send_text("K!" + JSON.stringify({"t": "zu", "code": 1000, "grund": ""}))
		_ws.close(code, grund)
		_ws = null
	_kanal_offen = false
	_offen = false
	_ich = {}

## Verbindung weg: je nach Grund neu verbinden (Held bleibt stehen, Figuren bleiben) oder endgültig melden
func _verloren(code: int, grund: String) -> void:
	_generation += 1
	_admin_frist = -1
	_verzoegert.clear()
	_kanal_offen = false
	_offen = false
	_puls_vor = -1
	var j := Time.get_ticks_msec()
	var endgueltig := ""
	match code:
		4409:
			endgueltig = "Du hast dich auf einem anderen Gerät angemeldet – dort geht es weiter. | You signed in on another device – continue there."
			_abmelde_grund("anderes", -1)
		4410:   # Ein Konto, ein Gerät (server/src/sitz.ts): „bereits angemeldet“, ggf. „;rest=Sekunden“ bis zur Freigabe nach einem Verbindungsabbruch
			var rest := -1
			var tr := grund.split("rest=")
			if tr.size() > 1 and tr[1].is_valid_int(): rest = int(tr[1])
			endgueltig = belegt_text(rest)
			_abmelde_grund("bereits", rest)
		4403: endgueltig = "Das ist noch nicht freigeschaltet. | This is not unlocked yet."
		1000:
			if grund == "ruhe":
				endgueltig = "Wegen Inaktivität getrennt. | Disconnected due to inactivity."
			elif grund == "abmelden":
				endgueltig = "-"
		4401:
			if _token_neu_versucht:
				endgueltig = "Anmeldung abgelaufen – bitte neu anmelden. | Session expired – please sign in again."
			else:
				_token_neu_versucht = true
				Konto.token_verwerfen()   # beim nächsten Versuch frisch holen
	if not _soll_verbunden or endgueltig != "":
		if endgueltig != "" and endgueltig != "-":
			Spielzustand.melden(endgueltig, "fehler")
		verlassen()
		return
	if _verloren_seit < 0:
		_verloren_seit = j
		Spielzustand.melden("Verbindung unterbrochen – verbinde neu … | Connection lost – reconnecting …", "fehler")
	if j - _verloren_seit > WIEDER_FRIST:
		Spielzustand.melden("Keine Verbindung zum Spielserver. Bitte prüfe dein Netz und tippe auf „Spielen“. | No connection to the game server. Check your network and tap “Play”.", "fehler")
		verlassen()
		return
	var warte := 15000 if code == 4503 else mini(10000, 1000 * (1 << mini(_wieder_versuch, 4)))
	_wieder_versuch += 1
	_wieder_ab = j + warte
	Spielzustand.verbindung = "verbindet"
