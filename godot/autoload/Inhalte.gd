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

var basis := ""
var plattform := ""
var version := ""            ## Version des eingehängten Standes ("" = nur Basisstand)
var eingehaengt: Array = []  ## Dateinamen der eingehängten Pakete
var letzter_fehler := ""

func _init() -> void:
	plattform = OS.get_name().to_lower()
	_basis_lesen()
	_lokal_einhaengen()
	_basis_lesen()   # ein eingehängtes Paket (client_daten) kann eine neue Adresse bringen (Umzug der Domain ohne App-Build)

func _basis_lesen() -> void:
	var f := FileAccess.open("res://daten/inhalte_basis.json", FileAccess.READ)
	if f:
		var j = JSON.parse_string(f.get_as_text())
		if j is Dictionary and String(j.get("basis", "")) != "":
			basis = String(j["basis"]).rstrip("/")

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
func _hole(url: String, warten: float, ziel := "", teil: Callable = Callable()) -> Dictionary:
	var r := HTTPRequest.new()
	r.timeout = warten
	if ziel != "":
		r.download_file = ziel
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
	while not fertig[0]:
		await get_tree().create_timer(0.1).timeout
		if teil.is_valid() and r.get_body_size() > 0:
			teil.call(float(r.get_downloaded_bytes()) / float(r.get_body_size()))
	r.queue_free()
	return {"ok": fertig[1] == HTTPRequest.RESULT_SUCCESS and fertig[2] == 200, "code": fertig[2], "text": fertig[3]}

## Neue Inhalte holen. Kehrt immer zurück (Fehler/Offline: letzter guter Stand). Aufruf vor dem ersten Bildschirm (start.gd).
func aktualisieren() -> void:
	if not aktiv():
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
	if String(zeiger.get("version", "")) == version and not version.is_empty():
		return   # schon aktuell
	var m := await _hole(wurzel + String(zeiger["manifest"]), WARTEN_MANIFEST)
	var man = JSON.parse_string(m["text"]) if m["ok"] else null
	if not (man is Dictionary) or String(man.get("godot", "")) != _godot_version() or String(man.get("plattform", "")) != plattform:
		letzter_fehler = "Manifest fehlt oder passt nicht (Godot %s, Plattform %s)" % [_godot_version(), plattform]
		return
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(LOKAL))
	var neue: Array = []
	var gesamt := 0
	for p in man["pakete"]:
		if not (FileAccess.file_exists(LOKAL + String(p["datei"])) and _groesse(LOKAL + String(p["datei"])) == int(p["groesse"])):
			neue.append(p)
			gesamt += int(p["groesse"])
	var fertig_bytes := 0
	for p in neue:
		var ziel: String = LOKAL + String(p["datei"])
		var tmp := ziel + ".laden"
		var von := fertig_bytes
		var teil := func(a: float):
			fortschritt.emit(clampf((float(von) + a * float(p["groesse"])) / float(maxi(gesamt, 1)), 0.0, 1.0), _text("Neue Inhalte werden geladen …", "Downloading new content …"))
		fortschritt.emit(float(von) / float(maxi(gesamt, 1)), _text("Neue Inhalte werden geladen …", "Downloading new content …"))
		var d := await _hole(paket_url(wurzel, String(man.get("version", "")), String(p["datei"])), WARTEN_PAKET, tmp, teil)
		if not d["ok"] or _groesse(tmp) != int(p["groesse"]) or FileAccess.get_sha256(tmp) != String(p["sha256"]):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(tmp))
			letzter_fehler = "Paket %s fehlgeschlagen" % p["name"]
			return   # nichts halb Geladenes einhängen, letzter guter Stand bleibt
		DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(ziel))
		fertig_bytes += int(p["groesse"])
	# alles da und geprüft: einhängen (neue überdecken ältere/Basisstand), Stand merken, Altes wegräumen
	var behalten: Array = []
	for p in man["pakete"]:
		var pfad: String = LOKAL + String(p["datei"])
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
	fortschritt.emit(1.0, _text("Neue Inhalte werden geladen …", "Downloading new content …"))

func paket_url(wurzel: String, ver: String, datei: String) -> String:
	return wurzel + ver + "/" + datei
