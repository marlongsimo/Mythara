extends Node
## Nachladbare Inhalte OHNE neuen Build: Ressourcenpakete (.pck, kein Code, von ci/pakete_bauen.py gebaut und gesäubert) aus dem Speicher des Spiels (R2).
## Ablauf: beim Start sofort die zuletzt geprüften Pakete aus user://inhalte/ einhängen (kein Netz nötig); start.gd ruft danach aktualisieren(): Zeiger holen,
## Manifest holen, nur geänderte Pakete laden (Ladebalken über das Signal `fortschritt`), Größe und SHA-256 prüfen, einhängen. Bei jedem Fehler bleibt der letzte gute
## Stand (sonst der mitgelieferte Basisstand im Build). Die Adresse steht in res://daten/inhalte_basis.json ({"basis": "<ASSET_BASIS>/godot"}), die der Bau schreibt;
## fehlt sie (Editor, Entwicklung), ist die Funktion aus. Pakete gelten nur für die eigene Godot-Version (manifest.godot).
signal fortschritt(anteil: float, text: String)
const LOKAL := "user://inhalte/"
# Ältere Apps prüfen keine Build-Grenzen. Sie dürfen neue Stände auch nach Downgrade nicht einhängen.
const STAND := LOKAL + "stand-v1.json"
const ALTER_STAND := LOKAL + "stand.json"
const DATENFORMAT := 1
const WARTEN_MANIFEST := 6.0
const WARTEN_PAKET := 60.0
const STILL_MAX := 20.0            ## so lange darf ein Download ohne neue Bytes stehen
const GESAMT_MAX := 240.0          ## Höchstdauer eines Pakets
const PARALLEL := 4                ## gleichzeitige Paket-Downloads
const PHASE := "user://inhalte/phase.txt"   ## Absturz-Marker: letzte begonnene Phase + Speicher (der nächste Start meldet, wo der vorige endete)
const BASIS_MANIFEST := "res://daten/inhalte_manifest_basis.json"   ## vom Build eingebettet: Name + SHA-256 je Paket des Build-Stands

var vorher_phase := ""       ## Phase, in der der letzte Start endete ("" = sauber beendet oder erster Start)
var basis := ""
var plattform := ""
var version := ""            ## Version des eingehängten Standes ("" = nur Basisstand)
var eingehaengt: Array = []  ## Dateinamen der eingehängten Pakete
var letzter_fehler := ""
var basis_pakete := {}       ## Paketname → SHA-256 des Build-Stands (schon im Spiel, muss nicht geladen werden)
var basis_version := ""
var basis_build := 0          ## Lauf-Nummer des App-Builds („Build 120“), vom Bau ins Basis-Manifest geschrieben; 0 = unbekannt (Editor)

func _init() -> void:
	plattform = OS.get_name().to_lower()
	var vp = FileAccess.get_file_as_string(PHASE) if FileAccess.file_exists(PHASE) else ""
	if vp != "" and not vp.begins_with("ende"):
		vorher_phase = vp.strip_edges()
	phase("start")
	_basis_lesen(true)
	_basis_manifest_lesen()
	_lokal_einhaengen()
	_basis_lesen()   # ein eingehängtes Paket (client_daten) kann eine neue Adresse bringen (Umzug der Domain ohne App-Build)

func _basis_manifest_lesen() -> void:
	var j = _json_lesen(BASIS_MANIFEST)
	if j is Dictionary and _nummer(j.get("build")):
		basis_build = int(j["build"])
	if j is Dictionary and String(j.get("godot", "")) == _godot_version():
		basis_version = String(j.get("version", ""))
		for p in j.get("pakete", []):
			basis_pakete[String(p["name"])] = String(p["sha256"])

func _basis_lesen(aus_build := false) -> void:
	var f := FileAccess.open("res://daten/inhalte_basis.json", FileAccess.READ)
	if f:
		var j = JSON.parse_string(f.get_as_text())
		if j is Dictionary and String(j.get("basis", "")) != "":
			basis = String(j["basis"]).rstrip("/")
			# Ein nachgeladenes Paket darf das Messziel nicht ändern.
			if aus_build and _messziel_gueltig(j.get("mess_url")):
				mess_url = j.mess_url
				_messung_an = _json_lesen(EINWILLIGUNG) == mess_url

## Freiwillige Startmessung. Nur der Ausgang des Inhaltsupdates, keine Absturzdiagnose.
const EINWILLIGUNG := LOKAL + "messung.json"
var mess_url := ""
var _messung_an := false
var _gemeldet := {}
var _anfragen: Array[HTTPRequest] = []

func _messziel_gueltig(url) -> bool:
	if not url is String or url != url.strip_edges():
		return false
	if RegEx.create_from_string("^https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?/inhalte/messung$").search(url):
		return true
	# Nur nicht exportierte Tests dürfen unverschlüsselt an die lokale Testinstanz senden.
	return OS.has_feature("editor") and "messung-test" in OS.get_cmdline_user_args() and RegEx.create_from_string("^http://(127[.]0[.]0[.]1|localhost):[0-9]{1,5}/inhalte/messung$").search(url) != null

func messung_an() -> bool:
	return _messung_an

func messung_setzen(an: bool) -> bool:
	if an and mess_url.is_empty():
		return false
	if not an:
		_messung_an = false
		for anfrage in _anfragen:
			anfrage.cancel_request()
			anfrage.queue_free()
		_anfragen.clear()
	var f := FileAccess.open(EINWILLIGUNG, FileAccess.WRITE)
	if not f or not f.store_string(JSON.stringify(mess_url if an else "")):
		return false
	f.close()
	_messung_an = an
	return true

func _messergebnis(versuch: Dictionary) -> void:
	if not _messung_an or versuch.is_empty() or abbruch or spaeter or not _messziel_gueltig(mess_url):
		return
	var kennung := "%s/%d" % [versuch.version, versuch.rollout]
	if _gemeldet.has(kennung):
		return
	_gemeldet[kennung] = true
	# Eigener Request ohne Warten, Umleitungen oder Wiederholung. Fehler ändern den Spielstart nicht.
	var r := HTTPRequest.new()
	r.timeout = 3.0
	r.max_redirects = 0
	r.body_size_limit = 1024
	r.accept_gzip = false
	add_child(r)
	_anfragen.append(r)
	r.request_completed.connect(func(_res, _code, _header, _daten):
		_anfragen.erase(r)
		r.queue_free())
	var daten := {"plattform": plattform, "version": versuch.version, "rollout": versuch.rollout, "ergebnis": "ok" if letzter_fehler.is_empty() else "fehler"}
	if r.request(mess_url, ["Content-Type: application/json"], HTTPClient.METHOD_POST, JSON.stringify(daten)) != OK:
		_anfragen.erase(r)
		r.queue_free()

## Absturz-Marker: schreibt vor einem riskanten Schritt die Phase samt Speicherstand (sofort geschrieben, übersteht einen Absturz)
func phase(t: String) -> void:
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(LOKAL))
	var f := FileAccess.open(PHASE, FileAccess.WRITE)
	if f:
		f.store_string("%s · %.0f MB · t=%.1f s" % [t, OS.get_static_memory_usage() / 1048576.0, Time.get_ticks_msec() / 1000.0])
		f.flush()
		f.close()

## Eine Zeile für das Diag-Foto: Stand, Pakete, letzter Fehler, Messwerte.
var diag_zeile := "Inhalte: nicht gestartet"
func diag() -> String:
	return diag_zeile

func aktiv() -> bool:
	if basis == "":
		return false
	return not (OS.has_feature("editor") and not "inhalte" in OS.get_cmdline_user_args())   # im Editor sind die Quellen selbst da (Test: Startargument inhalte)

# JSON.parse_string liefert auch ganze Zahlen als float. Keine stillen
# Umwandlungen von null, Text, Bruchzahlen oder bool in gültige Build-Nummern.
func _nummer(wert: Variant) -> bool:
	return (wert is int or wert is float) and wert >= 0 and wert <= 9007199254740991 and wert == floorf(wert)

func _kompatibilitaetsfehler(man: Dictionary) -> String:
	for feld in ["schema", "format", "min_build", "max_build"]:
		if man.has(feld) and (not _nummer(man[feld]) or man[feld] > 2147483647):
			return "Ungültiger Wert für %s" % feld
	if man.get("schema", 1) != 1 or man.get("format", 1) != DATENFORMAT:
		return "Unbekanntes Manifest- oder Datenformat"
	var unten := int(man.get("min_build", 0))
	var oben := int(man.get("max_build", 0))
	if oben > 0 and oben < unten:
		return "Ungültige Build-Grenzen"
	if (unten > 0 or oben > 0) and basis_build <= 0:
		return "App-Build unbekannt"
	if basis_build < unten:
		return "Benötigt App-Build ab %d (installiert %d)" % [unten, basis_build]
	if oben > 0 and basis_build > oben:
		return "Nur bis App-Build %d (installiert %d)" % [oben, basis_build]
	return ""

func _manifest_fehler(man: Dictionary, lokal: bool) -> String:
	if man.get("godot") != _godot_version() or man.get("plattform", plattform if lokal else "") != plattform:
		return "Manifest passt nicht zu Godot %s oder Plattform %s" % [_godot_version(), plattform]
	var fehler := _kompatibilitaetsfehler(man)
	if fehler != "":
		return fehler
	if not man.get("version") is String or man["version"].is_empty() or not man.get("pakete") is Array or man["pakete"].is_empty():
		return "Manifest unvollständig"
	var namen := {}
	for p in man["pakete"]:
		if not p is Dictionary or not p.get("name") is String or not p.get("datei") is String or not p.get("sha256") is String:
			return "Ungültiger Paketeintrag"
		var datei: String = p["datei"]
		if datei != datei.get_file() or ":" in datei or not datei.ends_with(".pck") or not _nummer(p.get("groesse")) or p["groesse"] <= 0:
			return "Ungültige Paketdatei"
		if p["name"].is_empty() or namen.has(p["name"]) or p["sha256"].is_empty():
			return "Ungültiger Paketname oder Prüfsumme"
		namen[p["name"]] = true
	return ""

# Eine zufällige Gruppe je Installation. Keine Geräte-ID und keine Übertragung.
const GRUPPE := "user://inhalte/gruppe.json"
func _gruppe() -> int:
	var wert = _json_lesen(GRUPPE)
	if _nummer(wert) and wert < 100:
		return int(wert)
	var zufall := RandomNumberGenerator.new()
	zufall.randomize()
	var gruppe := zufall.randi_range(0, 99)
	var f := FileAccess.open(GRUPPE, FileAccess.WRITE)
	if not f or not f.store_string(str(gruppe)):
		return 100
	f.close()
	return gruppe

func _manifest_pfad(zeiger: Dictionary) -> String:
	# Frühere Apps kennen nur manifest und manifest_v2. Teilfreigaben müssen exklusiv sein.
	if zeiger.has("manifest_v3") or zeiger.has("rollout"):
		var anteil = zeiger.get("rollout")
		if not _nummer(anteil) or anteil > 100:
			return ""
		if anteil < 100 or zeiger.has("manifest_v3"):
			if zeiger.has("manifest") or zeiger.has("manifest_v2") or zeiger.has("rollback"):
				return ""
			return zeiger.manifest_v3 if zeiger.get("manifest_v3") is String else ""
	var pfad = zeiger.get("manifest_v2", zeiger.get("manifest"))
	return pfad if pfad is String else ""

func _lokal_einhaengen() -> void:
	if not aktiv():
		return
	var s = _json_lesen(STAND if FileAccess.file_exists(STAND) else ALTER_STAND)
	if not (s is Dictionary) or _manifest_fehler(s, true) != "":
		return
	# Zwischenspeicher älter als der Build-Stand (z. B. nach einem App-Update): nicht einhängen, sonst überdeckt alter Inhalt den neueren Build
	if s.has("_rollback_basis"):
		if s["_rollback_basis"] != basis_version or s.get("_rollback_build") != basis_build:
			return
	elif basis_version != "" and String(s.get("version", "")).substr(0, 14) < basis_version.substr(0, 14):
		return
	# Vor dem ersten Einhängen alle Dateien prüfen. Godot kann Pakete nicht wieder aushängen.
	for p in s["pakete"]:
		if basis_pakete.get(p["name"]) != p["sha256"] and _groesse(LOKAL + p["datei"]) != int(p["groesse"]):
			return
	_alte_wegraeumen(s)
	for p in s["pakete"]:
		if String(basis_pakete.get(String(p["name"]), "")) == String(p["sha256"]):
			continue   # steckt bitgleich im Build
		var pfad: String = LOKAL + String(p["datei"])
		if FileAccess.file_exists(pfad) and _groesse(pfad) == int(p["groesse"]) and ProjectSettings.load_resource_pack(pfad, true):
			eingehaengt.append(String(p["datei"]))
	if not eingehaengt.is_empty():
		version = String(s.get("version", ""))

## Pakete, die der gespeicherte Stand nicht mehr nennt, erst beim nächsten Start löschen (VOR dem Einhängen). Build 117: Pakete wurden gelöscht,
## während sie im selben Lauf noch eingehängt waren – Godot liest eingehängte Pakete bei jedem Zugriff aus der Datei, „Ins Spiel“ stürzte ab.
func _alte_wegraeumen(s: Dictionary) -> void:
	var gueltig := {}
	for p in s.get("pakete", []):
		gueltig[String(p["datei"])] = true
	var dir := DirAccess.open(LOKAL)
	if dir == null:
		return
	for n in dir.get_files():
		if (n.ends_with(".pck") and not gueltig.has(n)) or n.ends_with(".laden"):
			dir.remove(n)

func _godot_version() -> String:
	var v := Engine.get_version_info()
	return "%d.%d.%d" % [v["major"], v["minor"], v["patch"]]

func _groesse(pfad: String) -> int:
	var f := FileAccess.open(pfad, FileAccess.READ)
	return f.get_length() if f else -1

func _json_lesen(pfad: String):
	var f := FileAccess.open(pfad, FileAccess.READ)
	return JSON.parse_string(f.get_as_text()) if f else null

func _text(de: String, en: String) -> String:
	return en if Einstellungen.sprache == "en" else de

## Holt eine Adresse; mit `ziel` direkt in eine Datei (Pakete), sonst als Text. Gibt {"ok", "code", "text"} zurück; meldet den Fortschritt (Anteil 0..1 des Pakets) über `teil`.
## Eigene Überwachung statt starrem Zeitlimit: kommen STILL_MAX Sekunden keine neuen Bytes, wird abgebrochen (der Nutzer darf nie hängenbleiben); GESAMT_MAX Sekunden für ein Paket.
## Mit Thread und großen Blöcken: der Standard (kein Thread, 64 KB je Bild) lädt auf dem Handy nur wenige MB/s.
func _hole(url: String, warten: float, ziel := "", teil: Callable = Callable()) -> Dictionary:
	var r := HTTPRequest.new()
	r.timeout = 0.0 if ziel != "" else warten
	if ziel != "":
		r.download_file = ziel
		r.use_threads = true
		r.download_chunk_size = 1048576
		r.body_size_limit = -1
	add_child(r)
	var fertig := [false, -1, -1, ""]   # fertig, Ergebnis, Code, Text
	r.request_completed.connect(func(res: int, code: int, _h: PackedStringArray, body: PackedByteArray):
		fertig[0] = true
		fertig[1] = res
		fertig[2] = code
		fertig[3] = body.get_string_from_utf8())
	if r.request(url) != OK:
		r.queue_free()
		return {"ok": false, "code": 0, "text": ""}
	var letzte := 0
	var still := 0.0
	var gesamt := 0.0
	while not fertig[0]:
		await get_tree().create_timer(0.1).timeout
		if abbruch:
			r.cancel_request()
			r.queue_free()
			return {"ok": false, "code": -3, "text": ""}
		var b := r.get_downloaded_bytes()
		if teil.is_valid() and r.get_body_size() > 0:
			teil.call(float(b) / float(r.get_body_size()))
		if ziel != "":
			gesamt += 0.1
			if b != letzte:
				letzte = b
				still = 0.0
			else:
				still += 0.1
			if still > STILL_MAX or gesamt > GESAMT_MAX:
				r.cancel_request()
				r.queue_free()
				letzter_fehler = "Download steht (%d Byte, %.0f s ohne Fortschritt)" % [b, still]
				return {"ok": false, "code": -2, "text": ""}
	r.queue_free()
	return {"ok": fertig[1] == HTTPRequest.RESULT_SUCCESS and fertig[2] == 200, "code": fertig[2], "text": fertig[3]}

## Neue Inhalte holen. Kehrt immer zurück (Fehler/Offline: letzter guter Stand). Aufruf vor dem ersten Bildschirm (start.gd).
## frage (optional): Coroutine (info: {"gesamt": Bytes, "pflicht": bool}) -> bool. Wird nur gerufen, wenn wirklich geladen werden muss und das Update
## mindestens FRAGE_AB groß ist (Entscheidung des Nutzers 15.12.); false = „Später“: der zuletzt geladene Stand bleibt, beim nächsten Start kommt die Frage wieder.
## Pflicht-Updates: Merker "pflicht": true im Manifest (godot-inhalte.yml, Eingabe pflicht) – dann ohne „Später“.
const FRAGE_AB := 5 * 1048576
var neustart_noetig := false
var spaeter := false         ## dieser Start: Nutzer hat „Später“ gewählt
var abbruch := false         ## start.gd: „Erneut versuchen“/„Ohne Update weiter“ – laufende Anfragen enden sofort, letzter guter Stand bleibt

## Laufendes aktualisieren() abbrechen (kehrt danach bald zurück, hängt nichts Halbes ein)
func abbrechen() -> void:
	abbruch = true
var lade_gesamt := 0         ## Bytes, die dieser Start lädt (für die Anzeige)
func aktualisieren(frage: Callable = Callable()) -> void:
	var t0 := Time.get_ticks_msec()
	diag_zeile = "Inhalte: startet"
	spaeter = false
	letzter_fehler = ""
	abbruch = false
	var versuch := {}
	await _aktualisieren(frage, versuch)
	_messergebnis(versuch)
	if abbruch:
		letzter_fehler = "abgebrochen"
	abbruch = false
	var sek := (Time.get_ticks_msec() - t0) / 1000.0
	phase("ende")
	diag_zeile = ("VORIGER START ENDETE IN: %s\n" % vorher_phase if vorher_phase != "" else "") + "Inhalte: %s · Stand %s · %d Pakete im Cache · Build-Stand %s · %.1f s%s" % [("Fehler" if letzter_fehler != "" else "ok"), (version if version != "" else "Build"), eingehaengt.size(), (basis_version if basis_version != "" else "?"), sek, ((" · " + letzter_fehler) if letzter_fehler != "" else "")]
	if neustart_noetig:
		diag_zeile += " · Neustart nötig"

func _aktualisieren(frage: Callable, versuch: Dictionary) -> void:
	if not aktiv():
		diag_zeile = "Inhalte: aus"
		return
	var wurzel := basis + "/" + plattform + "/"
	phase("zeiger holen")
	var z := await _hole(wurzel + "aktuell.json", WARTEN_MANIFEST)
	if not z["ok"]:
		letzter_fehler = "Zeiger nicht erreichbar (%s)" % z["code"]
		return
	var zeiger = JSON.parse_string(z["text"])
	if not (zeiger is Dictionary) or _manifest_pfad(zeiger).is_empty() or not zeiger.get("version") is String:
		letzter_fehler = "Zeiger unlesbar"
		return
	if zeiger.get("rollout", 100) < 100 and _gruppe() >= int(zeiger.rollout):
		phase("gestaffelt")
		return
	var ist := version if not version.is_empty() else basis_version
	if String(zeiger.get("version", "")) == ist and not ist.is_empty():
		return   # schon aktuell (Zwischenspeicher oder Build-Stand)
	var rollback: bool = zeiger.get("rollback") == true and zeiger.has("manifest_v2")
	if not rollback and zeiger["version"].substr(0, 14) < ist.substr(0, 14):
		letzter_fehler = "Veralteter Zeiger"
		return
	phase("manifest holen")
	var m := await _hole(wurzel + _manifest_pfad(zeiger), WARTEN_MANIFEST)
	var man = JSON.parse_string(m["text"]) if m["ok"] else null
	if not man is Dictionary or man.get("version") != zeiger["version"]:
		letzter_fehler = "Manifest fehlt oder Version passt nicht zum Zeiger"
		return
	letzter_fehler = _manifest_fehler(man, false)
	if letzter_fehler != "":
		return
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(LOKAL))
	# Nur lokal erstellte Marker gelten für genau diesen App-Stand.
	man.erase("_rollback_basis")
	man.erase("_rollback_build")
	if rollback:
		man["_rollback_basis"] = basis_version
		man["_rollback_build"] = basis_build
	var neue: Array = []
	var gesamt := 0
	for p in man["pakete"]:
		var im_cache: bool = FileAccess.file_exists(LOKAL + String(p["datei"])) and _groesse(LOKAL + String(p["datei"])) == int(p["groesse"])
		var im_build: bool = String(basis_pakete.get(String(p["name"]), "")) == String(p["sha256"])
		if rollback and im_cache and not im_build and FileAccess.get_sha256(LOKAL + p["datei"]) != p["sha256"]:
			im_cache = false
		if not im_cache and not im_build:
			neue.append(p)
			gesamt += int(p["groesse"])
	lade_gesamt = gesamt
	# Zustimmung: ab FRAGE_AB oder bei Pflicht fragen (start.gd zeigt das Fenster „Neue Inhalte“); „Später“ lässt alles beim alten Stand
	if not neue.is_empty() and frage.is_valid() and gesamt >= FRAGE_AB:   # kleiner: ohne Frage (auch Pflicht)
		phase("frage")
		var ja: bool = await frage.call({"gesamt": gesamt, "pflicht": bool(man.get("pflicht", false))})
		if not ja:
			spaeter = true
			letzter_fehler = "später (%.1f MB)" % (gesamt / 1048576.0)
			return
	if abbruch:
		return
	# Erst nach Gruppenauswahl, erfolgreicher Kompatibilitätsprüfung und Zustimmung zum Update.
	var anteil := int(zeiger.get("rollout", 100))
	if _messung_an and plattform in ["android", "ios", "windows", "macos"] and anteil > 0 and anteil < 100 and RegEx.create_from_string("^[0-9]{14}(-[a-f0-9]{7,40})?$").search(zeiger.version):
		versuch.version = zeiger.version
		versuch.rollout = anteil
	# Downloads parallel (PARALLEL gleichzeitig); Fortschritt = Summe der bisher geladenen Bytes
	var geladen := {}          # Paketname → Bytes bisher
	var zustand := {"fehler": "", "aktiv": 0, "naechstes": 0}
	var melde := func():
		var summe := 0
		for k in geladen:
			summe += int(geladen[k])
		fortschritt.emit(clampf(float(summe) / float(maxi(gesamt, 1)), 0.0, 1.0), _text("Neue Inhalte: %.1f von %.1f MB" % [summe / 1048576.0, gesamt / 1048576.0], "New content: %.1f of %.1f MB" % [summe / 1048576.0, gesamt / 1048576.0]))
	if not neue.is_empty():
		melde.call()
		for i in mini(PARALLEL, neue.size()):
			zustand["aktiv"] += 1
			_arbeiter(neue, wurzel, String(man.get("version", "")), zustand, geladen, melde)
		while int(zustand["aktiv"]) > 0:
			await get_tree().create_timer(0.1).timeout
		if String(zustand["fehler"]) != "":
			letzter_fehler = String(zustand["fehler"])
			return   # nichts halb Geladenes einhängen, letzter guter Stand bleibt
	if abbruch:
		return   # abgebrochen: nichts einhängen
	# alles da und geprüft: einhängen (neue überdecken ältere/Basisstand), Stand merken, Altes wegräumen
	# Godot kann den bisherigen Stand erst beim nächsten Prozessstart vollständig entfernen.
	var aufschieben := rollback and not eingehaengt.is_empty()
	var behalten: Array = []
	for p in man["pakete"]:
		var pfad: String = LOKAL + String(p["datei"])
		if basis_pakete.get(p["name"]) == p["sha256"]:
			continue   # steckt schon im Build-Stand
		if not aufschieben and not eingehaengt.has(String(p["datei"])):
			phase("einhängen %s" % String(p["datei"]))
			await get_tree().process_frame   # ein Paket je Bild: keine Lastspitze, der Marker steht sicher auf der Platte
			if not ProjectSettings.load_resource_pack(pfad, true):
				letzter_fehler = "Paket %s kann nicht eingehängt werden" % p["name"]
				return
			eingehaengt.append(String(p["datei"]))
		behalten.append(String(p["datei"]))
	phase("stand schreiben")
	# Format und Build-Grenzen auch offline prüfen. Alten Stand erst nach vollständigem Schreiben ersetzen.
	var tmp := STAND + ".laden"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if not f or not f.store_string(JSON.stringify(man)):
		letzter_fehler = "Stand konnte nicht geschrieben werden"
		return
	f.close()
	if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(STAND)) != OK:
		letzter_fehler = "Stand konnte nicht ersetzt werden"
		return
	neustart_noetig = aufschieben
	if not aufschieben:
		version = String(man["version"])
	# Altes wegräumen erst beim nächsten Start (_alte_wegraeumen): ein hier eingehängtes Paket darf seine Datei nicht verlieren
	var dir := DirAccess.open(LOKAL)
	if dir:
		for n in dir.get_files():
			if n.ends_with(".pck") and not behalten.has(n) and not eingehaengt.has(n):
				dir.remove(n)
	fortschritt.emit(1.0, _text("Inhalte aktuell", "Content up to date"))

## Ein Download-Arbeiter: holt Pakete aus der gemeinsamen Liste, bis sie leer ist oder ein Fehler auftrat.
func _arbeiter(neue: Array, wurzel: String, ver: String, zustand: Dictionary, geladen: Dictionary, melde: Callable) -> void:
	while String(zustand["fehler"]) == "" and int(zustand["naechstes"]) < neue.size():
		var p: Dictionary = neue[int(zustand["naechstes"])]
		zustand["naechstes"] += 1
		var name := String(p["name"])
		var ziel: String = LOKAL + String(p["datei"])
		var tmp := ziel + ".laden"
		geladen[name] = 0
		var teil := func(a: float):
			geladen[name] = int(a * float(p["groesse"]))
			melde.call()
		phase("lade %s" % name)
		var d := await _hole(paket_url(wurzel, ver, String(p["datei"])), WARTEN_PAKET, tmp, teil)
		if not d["ok"] or _groesse(tmp) != int(p["groesse"]) or FileAccess.get_sha256(tmp) != String(p["sha256"]):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(tmp))
			if String(zustand["fehler"]) == "":
				zustand["fehler"] = "Paket %s fehlgeschlagen" % name
			break
		if DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(ziel)) != OK:
			zustand["fehler"] = "Paket %s konnte nicht gespeichert werden" % name
			break
		geladen[name] = int(p["groesse"])
		melde.call()
	zustand["aktiv"] -= 1

func paket_url(wurzel: String, ver: String, datei: String) -> String:
	return wurzel + ver + "/" + datei
