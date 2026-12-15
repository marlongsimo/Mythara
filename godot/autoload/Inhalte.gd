extends Node
## Nachladbare Inhalte OHNE neuen Build: Ressourcenpakete (.pck, kein Code, von ci/pakete_bauen.py gebaut und gesäubert) aus dem Speicher des Spiels (R2).
## Ablauf: beim Start sofort die zuletzt geprüften Pakete aus user://inhalte/ einhängen (kein Netz nötig); start.gd ruft danach aktualisieren(): Zeiger holen,
## Manifest holen, nur geänderte Pakete laden (Ladebalken über das Signal `fortschritt`), Größe und SHA-256 prüfen, einhängen. Bei jedem Fehler bleibt der letzte gute
## Stand (sonst der mitgelieferte Basisstand im Build). Die Adresse steht in res://daten/inhalte_basis.json ({"basis": "<ASSET_BASIS>/godot"}), die der Bau schreibt;
## fehlt sie (Editor, Entwicklung), ist die Funktion aus. Pakete gelten nur für die eigene Godot-Version (manifest.godot).
signal fortschritt(anteil: float, text: String)
const LOKAL := "user://inhalte/"
const STAND := "user://inhalte/stand.json"
const WARTEN_MANIFEST := 6.0
const WARTEN_PAKET := 60.0
const STILL_MAX := 20.0            ## so lange darf ein Download ohne neue Bytes stehen
const GESAMT_MAX := 240.0          ## Höchstdauer eines Pakets
const PARALLEL := 4                ## gleichzeitige Paket-Downloads
const BASIS_MANIFEST := "res://daten/inhalte_manifest_basis.json"   ## vom Build eingebettet: Name + SHA-256 je Paket des Build-Stands

var basis := ""
var plattform := ""
var version := ""            ## Version des eingehängten Standes ("" = nur Basisstand)
var eingehaengt: Array = []  ## Dateinamen der eingehängten Pakete
var letzter_fehler := ""
var basis_pakete := {}       ## Paketname → SHA-256 des Build-Stands (schon im Spiel, muss nicht geladen werden)
var basis_version := ""

func _init() -> void:
	plattform = OS.get_name().to_lower()
	_basis_lesen()
	_basis_manifest_lesen()
	_lokal_einhaengen()
	_basis_lesen()   # ein eingehängtes Paket (client_daten) kann eine neue Adresse bringen (Umzug der Domain ohne App-Build)

func _basis_manifest_lesen() -> void:
	var j = _json_lesen(BASIS_MANIFEST)
	if j is Dictionary and String(j.get("godot", "")) == _godot_version():
		basis_version = String(j.get("version", ""))
		for p in j.get("pakete", []):
			basis_pakete[String(p["name"])] = String(p["sha256"])

func _basis_lesen() -> void:
	var f := FileAccess.open("res://daten/inhalte_basis.json", FileAccess.READ)
	if f:
		var j = JSON.parse_string(f.get_as_text())
		if j is Dictionary and String(j.get("basis", "")) != "":
			basis = String(j["basis"]).rstrip("/")

## Eine Zeile für das Diag-Foto: Stand, Pakete, letzter Fehler, Messwerte.
var diag_zeile := "Inhalte: nicht gestartet"
func diag() -> String:
	return diag_zeile

func aktiv() -> bool:
	if basis == "":
		return false
	return not (OS.has_feature("editor") and not "inhalte" in OS.get_cmdline_user_args())   # im Editor sind die Quellen selbst da (Test: Startargument inhalte)

func _lokal_einhaengen() -> void:
	if not aktiv():
		return
	var s = _json_lesen(STAND)
	if not (s is Dictionary) or String(s.get("godot", "")) != _godot_version():
		return
	for p in s.get("pakete", []):
		var pfad: String = LOKAL + String(p["datei"])
		if FileAccess.file_exists(pfad) and _groesse(pfad) == int(p["groesse"]) and ProjectSettings.load_resource_pack(pfad, true):
			eingehaengt.append(String(p["datei"]))
	if not eingehaengt.is_empty():
		version = String(s.get("version", ""))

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
func aktualisieren() -> void:
	var t0 := Time.get_ticks_msec()
	diag_zeile = "Inhalte: startet"
	await _aktualisieren()
	var sek := (Time.get_ticks_msec() - t0) / 1000.0
	diag_zeile = "Inhalte: %s · Stand %s · %d Pakete im Cache · Build-Stand %s · %.1f s%s" % [("Fehler" if letzter_fehler != "" else "ok"), (version if version != "" else "Build"), eingehaengt.size(), (basis_version if basis_version != "" else "?"), sek, ((" · " + letzter_fehler) if letzter_fehler != "" else "")]

func _aktualisieren() -> void:
	if not aktiv():
		diag_zeile = "Inhalte: aus"
		return
	var wurzel := basis + "/" + plattform + "/"
	var z := await _hole(wurzel + "aktuell.json", WARTEN_MANIFEST)
	if not z["ok"]:
		letzter_fehler = "Zeiger nicht erreichbar (%s)" % z["code"]
		return
	var zeiger = JSON.parse_string(z["text"])
	if not (zeiger is Dictionary) or not zeiger.has("manifest"):
		letzter_fehler = "Zeiger unlesbar"
		return
	var ist := version if not version.is_empty() else basis_version
	if String(zeiger.get("version", "")) == ist and not ist.is_empty():
		return   # schon aktuell (Zwischenspeicher oder Build-Stand)
	var m := await _hole(wurzel + String(zeiger["manifest"]), WARTEN_MANIFEST)
	var man = JSON.parse_string(m["text"]) if m["ok"] else null
	if not (man is Dictionary) or String(man.get("godot", "")) != _godot_version() or String(man.get("plattform", "")) != plattform:
		letzter_fehler = "Manifest fehlt oder passt nicht (Godot %s, Plattform %s)" % [_godot_version(), plattform]
		return
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(LOKAL))
	var neue: Array = []
	var gesamt := 0
	for p in man["pakete"]:
		var im_cache: bool = FileAccess.file_exists(LOKAL + String(p["datei"])) and _groesse(LOKAL + String(p["datei"])) == int(p["groesse"])
		var im_build: bool = String(basis_pakete.get(String(p["name"]), "")) == String(p["sha256"])
		if not im_cache and not im_build:
			neue.append(p)
			gesamt += int(p["groesse"])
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
	# alles da und geprüft: einhängen (neue überdecken ältere/Basisstand), Stand merken, Altes wegräumen
	var behalten: Array = []
	for p in man["pakete"]:
		var pfad: String = LOKAL + String(p["datei"])
		if not FileAccess.file_exists(pfad):
			continue   # steckt schon im Build-Stand
		if not eingehaengt.has(String(p["datei"])):
			ProjectSettings.load_resource_pack(pfad, true)
			eingehaengt.append(String(p["datei"]))
		behalten.append(String(p["datei"]))
	var f := FileAccess.open(STAND, FileAccess.WRITE)
	f.store_string(JSON.stringify({"godot": _godot_version(), "version": man["version"], "pakete": man["pakete"]}))
	f.close()
	version = String(man["version"])
	var dir := DirAccess.open(LOKAL)
	if dir:
		for n in dir.get_files():
			if n.ends_with(".pck") and not behalten.has(n):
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
		var d := await _hole(paket_url(wurzel, ver, String(p["datei"])), WARTEN_PAKET, tmp, teil)
		if not d["ok"] or _groesse(tmp) != int(p["groesse"]) or FileAccess.get_sha256(tmp) != String(p["sha256"]):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(tmp))
			if String(zustand["fehler"]) == "":
				zustand["fehler"] = "Paket %s fehlgeschlagen" % name
			break
		DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(ziel))
		geladen[name] = int(p["groesse"])
		melde.call()
	zustand["aktiv"] -= 1

func paket_url(wurzel: String, ver: String, datei: String) -> String:
	return wurzel + ver + "/" + datei
