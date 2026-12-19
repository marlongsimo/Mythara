extends Node
## GitHub-Anbindung der Werkstatt (ohne Git auf dem Mac):
## - welt_holen(): neuester Stand von realtime/welt (*.json, *.txt) aus dem öffentlichen Repo, ohne Anmeldung (API zum Vergleichen, raw zum Laden).
## - veroeffentlichen(): neue Zweig claude/werkstatt-<datum>-<zeit>, ein Commit mit allen geänderten Dateien, Pull Request gegen feature/realtime-engine.
## Anmeldung: Standard ist ein Fine-grained Token NUR für dieses Repo (Contents + Pull requests), den der Nutzer einmal eingibt.
## Später: GitHub App (nicht OAuth App!) mit Device Flow, installiert nur auf diesem Repo – ihre öffentliche Client-ID steht dann in
## res://werkstatt/github_client.json. Kein „scope“: eine OAuth App mit public_repo hätte Schreibrecht auf ALLE öffentlichen Repos des Nutzers.
## Der Schlüssel liegt NUR im macOS-Schlüsselbund (sonst verschlüsselt unter user://), nie im Repo und nie im Log.

const REPO := "marlongsimo/Mythara"
const ZIEL := "feature/realtime-engine"
const API := "https://api.github.com/repos/" + REPO
const RAW := "https://raw.githubusercontent.com/" + REPO + "/"
const STAND := "user://werkstatt/stand.json"            ## {"commit": sha, "dateien": {pfad: blob-sha}} des geholten Stands
const BASIS_STAND := "res://werkstatt/welt_basis/stand.json"   ## vom Mac-Build mitgeliefert
const SCHLUESSEL_DATEI := "user://werkstatt/zugang.bin"
const BUND := "riftmere-werkstatt"
## Dateien außerhalb von realtime/welt, die die Werkstatt liest bzw. bearbeitet (Einstellungen und Neuigkeiten: Reiter; der Rest: Listen/Rohstoffe)
const ZUSATZ := ["img/objekte3d/stil/huellen.json", "realtime/shared/holz_standorte.json", "realtime/shared/bergbau_standorte.json", "realtime/shared/seelenlicht_standorte.json", "realtime/shared/fanggruende.json", "realtime/shared/kochstellen.json", "realtime/shared/config.ts",
	"godot/netz/einstellungen.json", "godot/netz/einstellungen_texte.json", "godot/netz/einstellungen_standard.json", "echtzeit/neuigkeiten.json",
	"realtime/shared/anpassung/gegner.json", "realtime/shared/anpassung/beute.json", "realtime/shared/anpassung/laeden.json"]

var _token := ""

func _anfrage(methode: int, url: String, koerper: Variant = null, kopf: PackedStringArray = [], mit_token := true) -> Dictionary:
	var h := HTTPRequest.new()
	h.use_threads = true
	h.timeout = 60.0
	add_child(h)
	var k := PackedStringArray(["User-Agent: Riftmere-Werkstatt", "Accept: application/vnd.github+json", "X-GitHub-Api-Version: 2022-11-28"])
	k.append_array(kopf)
	if mit_token and _token != "":
		k.append("Authorization: Bearer " + _token)
	var daten := ""
	if koerper != null:
		daten = koerper if koerper is String else JSON.stringify(koerper)
		k.append("Content-Type: application/json")
	var err := h.request(url, k, methode, daten)
	if err != OK:
		h.queue_free()
		return {"code": 0, "text": "", "json": null}
	var r = await h.request_completed
	h.queue_free()
	var text := (r[3] as PackedByteArray).get_string_from_utf8()
	return {"code": int(r[1]), "text": text, "json": JSON.parse_string(text) if text.begins_with("{") or text.begins_with("[") else null, "roh": r[3]}

func _stand() -> Dictionary:
	for d in [STAND, BASIS_STAND]:
		if FileAccess.file_exists(d):
			var j = JSON.parse_string(FileAccess.get_file_as_string(d))
			if j is Dictionary:
				return j
	return {"commit": "", "dateien": {}}

func _stand_sichern(s: Dictionary) -> void:
	DirAccess.make_dir_recursive_absolute(STAND.get_base_dir())
	var f := FileAccess.open(STAND, FileAccess.WRITE)
	f.store_string(JSON.stringify(s))
	f.close()

## Dateiliste realtime/welt im Stand `ref` (Pfad -> Blob-sha), nur .json und .txt
func _welt_baum(ref: String) -> Dictionary:
	var c := await _anfrage(HTTPClient.METHOD_GET, API + "/contents/realtime?ref=" + ref.uri_encode(), null, [], false)
	if c["code"] != 200 or not (c["json"] is Array):
		return {"fehler": "GitHub antwortet nicht (%d)" % c["code"]}
	var welt_sha := ""
	for e in c["json"]:
		if String(e["name"]) == "welt":
			welt_sha = String(e["sha"])
	var t := await _anfrage(HTTPClient.METHOD_GET, API + "/git/trees/" + welt_sha + "?recursive=1", null, [], false)
	if t["code"] != 200:
		return {"fehler": "Dateiliste nicht lesbar (%d)" % t["code"]}
	var aus := {}
	for e in t["json"]["tree"]:
		var p := String(e["path"])
		if String(e["type"]) == "blob" and (p.ends_with(".json") or p.ends_with(".txt")):
			aus["realtime/welt/" + p] = String(e["sha"])
	return {"dateien": aus}

func welt_holen(quelle, melde: Callable) -> Dictionary:
	var c := await _anfrage(HTTPClient.METHOD_GET, API + "/commits/" + ZIEL.uri_encode(), null, [], false)
	if c["code"] != 200 or not (c["json"] is Dictionary):
		return {"ok": false, "fehler": "keine Verbindung zu GitHub (%d)" % c["code"]}
	var commit := String(c["json"]["sha"])
	var baum := await _welt_baum(commit)
	if baum.has("fehler"):
		return {"ok": false, "fehler": baum["fehler"]}
	var stand := _stand()
	var alt: Dictionary = stand.get("dateien", {})
	var neu := 0
	var gleich := 0
	var behalten := 0
	var laden: Array = []
	for p in baum["dateien"]:
		if String(alt.get(p, "")) == String(baum["dateien"][p]) and quelle.vorhanden(p):
			gleich += 1
		elif quelle.geaendert.has(p):
			behalten += 1   # eigene Änderung: nicht überschreiben (beim Veröffentlichen wird der Unterschied geprüft)
		else:
			laden.append(p)
	for i in laden.size():
		var p: String = laden[i]
		melde.call("Lade %d von %d: %s" % [i + 1, laden.size(), p.get_file()])
		var r := await _anfrage(HTTPClient.METHOD_GET, RAW + commit + "/" + p.uri_encode().replace("%2F", "/"), null, [], false)
		if r["code"] != 200:
			return {"ok": false, "fehler": "%s nicht geladen (%d)" % [p, r["code"]]}
		var ziel: String = quelle.CACHE + p
		DirAccess.make_dir_recursive_absolute(ziel.get_base_dir())
		var f := FileAccess.open(ziel, FileAccess.WRITE)
		f.store_buffer(r["roh"])
		f.close()
		neu += 1
	# Listen der neuen Teile (Palette „nur neue Teile“) liegen außerhalb von realtime/welt
	# … ebenso Rohstoffe und Kochstellen (realtime/shared), die die Werkstatt bearbeitet – eigene Änderungen bleiben
	for p in ZUSATZ:
		if quelle.geaendert.has(p):
			continue
		var r := await _anfrage(HTTPClient.METHOD_GET, RAW + commit + "/" + p, null, [], false)
		if r["code"] == 200:
			var ziel: String = quelle.CACHE + p
			DirAccess.make_dir_recursive_absolute(ziel.get_base_dir())
			var f := FileAccess.open(ziel, FileAccess.WRITE)
			f.store_buffer(r["roh"])
			f.close()
			alt[p] = quelle.blob_sha((r["roh"] as PackedByteArray).get_string_from_utf8())   # Stand merken: „unverändert“ und „anderswo geändert“ lassen sich so erkennen
	for p in baum["dateien"]:
		if not quelle.geaendert.has(p):
			alt[p] = baum["dateien"][p]
	_stand_sichern({"commit": commit, "dateien": alt})
	# Neue Modelle (meshopt-komprimiert) kann Godot zur Laufzeit nicht entpacken: sie kommen mit dem nächsten Werkstatt-Build
	# (werkstatt/modelle_roh.py); bis dahin zeigt die Palette einen Platzhalter. _modelle_holen bleibt für unkomprimierte glb.
	return {"ok": true, "neu": neu, "gleich": gleich, "behalten": behalten}

## Modelle der Bibliothek, die in keinem Inhaltspaket stehen (z. B. Hafenbaukasten), als glb in den Zwischenspeicher holen
func _modelle_holen(quelle, commit: String, melde: Callable) -> int:
	var bib = quelle.json("realtime/welt/bibliothek/objekte.json")
	if not (bib is Dictionary):
		return 0
	var fehlt: Array = []
	for o in bib.get("objekte", []):
		var m = o.get("modell3d", null)
		if m is Dictionary and String(m.get("url", "")).ends_with(".glb"):
			var url := String(m["url"])
			if not ResourceLoader.exists("res://modelle/" + url.replace("img/objekte3d/", "")) and not FileAccess.file_exists(quelle.CACHE + url) and not (url in fehlt):
				fehlt.append(url)
	var n := 0
	for i in fehlt.size():
		var url: String = fehlt[i]
		melde.call("Lade Modell %d von %d: %s" % [i + 1, fehlt.size(), url.get_file()])
		var r := await _anfrage(HTTPClient.METHOD_GET, RAW + commit + "/" + url, null, [], false)
		if r["code"] == 200:
			DirAccess.make_dir_recursive_absolute((quelle.CACHE + url).get_base_dir())
			var f := FileAccess.open(quelle.CACHE + url, FileAccess.WRITE)
			f.store_buffer(r["roh"])
			f.close()
			n += 1
	return n

# ───────────────────────── Anmeldung ─────────────────────────
func _mac() -> bool:
	return OS.get_name() == "macOS"

func _token_laden() -> String:
	if _token != "":
		return _token
	if _mac():
		var aus: Array = []
		if OS.execute("security", ["find-generic-password", "-s", BUND, "-a", "github", "-w"], aus, true) == 0 and not aus.is_empty():
			_token = String(aus[0]).strip_edges()
	elif FileAccess.file_exists(SCHLUESSEL_DATEI):
		var f := FileAccess.open_encrypted_with_pass(SCHLUESSEL_DATEI, FileAccess.READ, OS.get_unique_id())
		if f != null:
			_token = f.get_as_text().strip_edges()
	return _token

func _token_sichern(t: String) -> void:
	_token = t
	if _mac():
		OS.execute("security", ["add-generic-password", "-U", "-s", BUND, "-a", "github", "-w", t], [], true)
	else:
		DirAccess.make_dir_recursive_absolute(SCHLUESSEL_DATEI.get_base_dir())
		var f := FileAccess.open_encrypted_with_pass(SCHLUESSEL_DATEI, FileAccess.WRITE, OS.get_unique_id())
		f.store_string(t)
		f.close()

func abmelden() -> void:
	_token = ""
	if _mac():
		OS.execute("security", ["delete-generic-password", "-s", BUND, "-a", "github"], [], true)
	elif FileAccess.file_exists(SCHLUESSEL_DATEI):
		DirAccess.remove_absolute(SCHLUESSEL_DATEI)

func _client_id() -> String:
	var f := "res://werkstatt/github_client.json"
	if FileAccess.file_exists(f):
		var j = JSON.parse_string(FileAccess.get_file_as_string(f))
		if j is Dictionary:
			return String(j.get("client_id", ""))
	return ""

## Anmeldung sicherstellen: vorhandenen Schlüssel prüfen, sonst Device Flow bzw. Token-Eingabe (Dialog)
func anmelden(eltern: Control, melde: Callable) -> bool:
	if _token_laden() != "":
		var r := await _anfrage(HTTPClient.METHOD_GET, "https://api.github.com/user")
		if r["code"] == 200:
			return true
		_token = ""
	var cid := _client_id()
	if cid != "":
		return await _device_flow(cid, eltern, melde)
	return await _token_dialog(eltern)

func _device_flow(cid: String, eltern: Control, melde: Callable) -> bool:
	var r := await _anfrage(HTTPClient.METHOD_POST, "https://github.com/login/device/code", "client_id=%s" % cid,
		["Accept: application/json", "Content-Type: application/x-www-form-urlencoded"], false)
	if r["code"] != 200 or not (r["json"] is Dictionary):
		melde.call("Anmeldung bei GitHub nicht möglich (%d)" % r["code"])
		return false
	var d: Dictionary = r["json"]
	var dlg := AcceptDialog.new()
	dlg.title = "Bei GitHub anmelden"
	dlg.dialog_text = "Im Browser diesen Code eingeben:\n\n      %s\n\nDie Seite öffnet sich gleich. Danach hier warten." % d["user_code"]
	dlg.ok_button_text = "Abbrechen"
	eltern.add_child(dlg)
	dlg.popup_centered()
	DisplayServer.clipboard_set(String(d["user_code"]))
	OS.shell_open(String(d["verification_uri"]))
	var abbruch := [false]
	dlg.confirmed.connect(func(): abbruch[0] = true)
	dlg.canceled.connect(func(): abbruch[0] = true)
	var pause := float(d.get("interval", 5)) + 0.5
	var ende := Time.get_ticks_msec() + int(float(d.get("expires_in", 900)) * 1000.0)
	while Time.get_ticks_msec() < ende and not abbruch[0]:
		await get_tree().create_timer(pause).timeout
		var t := await _anfrage(HTTPClient.METHOD_POST, "https://github.com/login/oauth/access_token",
			"client_id=%s&device_code=%s&grant_type=urn:ietf:params:oauth:grant-type:device_code" % [cid, d["device_code"]],
			["Accept: application/json", "Content-Type: application/x-www-form-urlencoded"], false)
		if t["json"] is Dictionary:
			if t["json"].has("access_token"):
				_token_sichern(String(t["json"]["access_token"]))
				dlg.queue_free()
				return true
			if String(t["json"].get("error", "")) == "slow_down":
				pause += 5.0
			elif String(t["json"].get("error", "")) in ["expired_token", "access_denied"]:
				break
	dlg.queue_free()
	return false

func _token_dialog(eltern: Control) -> bool:
	var dlg := ConfirmationDialog.new()
	dlg.title = "GitHub-Schlüssel"
	var v := VBoxContainer.new()
	var l := Label.new()
	l.text = "Einmalig nötig: einen „Fine-grained token“ bei GitHub anlegen\n(nur für das Spiel-Repo, Rechte: Contents und Pull requests = Lesen und Schreiben)\nund hier einfügen. Er wird nur im Schlüsselbund des Macs gespeichert."
	v.add_child(l)
	var le := LineEdit.new()
	le.secret = true
	le.custom_minimum_size.x = 420
	v.add_child(le)
	dlg.add_child(v)
	eltern.add_child(dlg)
	dlg.popup_centered()
	var antwort := [0]
	dlg.confirmed.connect(func(): antwort[0] = 1)
	dlg.canceled.connect(func(): antwort[0] = -1)
	while antwort[0] == 0:
		await get_tree().process_frame
	var t := le.text.strip_edges()
	dlg.queue_free()
	if antwort[0] < 0 or t == "":
		return false
	_token = t
	var r := await _anfrage(HTTPClient.METHOD_GET, "https://api.github.com/user")
	if r["code"] != 200:
		_token = ""
		return false
	_token_sichern(t)
	return true

# ───────────────────────── Veröffentlichen ─────────────────────────
func veroeffentlichen(quelle, beschreibung: String, melde: Callable, pfade: Array = []) -> Dictionary:
	if pfade.is_empty():
		pfade = quelle.geaendert.keys()   # ohne Auswahl: alle offenen Änderungen
	var eltern: Control = get_parent().ui.ebene
	if not await anmelden(eltern, melde):
		return {"ok": false, "fehler": "nicht bei GitHub angemeldet"}
	melde.call("Prüfe den aktuellen Stand …")
	var ref := await _anfrage(HTTPClient.METHOD_GET, API + "/git/ref/heads/" + ZIEL)
	if ref["code"] != 200:
		return {"ok": false, "fehler": "Zielzweig nicht lesbar (%d)" % ref["code"]}
	var basis := String(ref["json"]["object"]["sha"])
	# Wurde eine der Dateien inzwischen von jemand anderem geändert? Dann erst „Aktualisieren“ (sonst ginge dessen Arbeit verloren).
	var baum := await _welt_baum(basis)
	if baum.has("fehler"):
		return {"ok": false, "fehler": baum["fehler"]}
	var stand: Dictionary = _stand().get("dateien", {})
	var konflikt: Array = []
	for p in pfade:
		if baum["dateien"].has(p) or not stand.has(p):
			if stand.has(p) and String(baum["dateien"].get(p, "")) != String(stand[p]):
				konflikt.append(p)
			continue
		# Zusatzdatei (außerhalb von realtime/welt): aktuelle Kennung beim Repo erfragen
		var inf := await _anfrage(HTTPClient.METHOD_GET, API + "/contents/" + p.uri_encode().replace("%2F", "/") + "?ref=" + basis, null, [], false)
		if inf["code"] == 200 and inf["json"] is Dictionary and String(inf["json"].get("sha", "")) != String(stand[p]):
			konflikt.append(p)
	if not konflikt.is_empty():
		return {"ok": false, "fehler": "Diese Dateien hat inzwischen jemand anders geändert: %s. Bitte die Leitstelle fragen." % ", ".join(PackedStringArray(konflikt))}
	var com := await _anfrage(HTTPClient.METHOD_GET, API + "/git/commits/" + basis)
	var basis_baum := String(com["json"]["tree"]["sha"])
	var eintraege: Array = []
	var i := 0
	for p in pfade:
		i += 1
		melde.call("Sende %d von %d …" % [i, pfade.size()])
		var inhalt: Dictionary = {"content": Marshalls.raw_to_base64(quelle.roh(p)), "encoding": "base64"} if quelle.ist_binaer(p) else {"content": quelle.text(p), "encoding": "utf-8"}
		var b := await _anfrage(HTTPClient.METHOD_POST, API + "/git/blobs", inhalt)
		if b["code"] != 201:
			return {"ok": false, "fehler": "Datei %s nicht gesendet (%d)" % [p, b["code"]]}
		eintraege.append({"path": p, "mode": "100644", "type": "blob", "sha": String(b["json"]["sha"])})
	var t := await _anfrage(HTTPClient.METHOD_POST, API + "/git/trees", {"base_tree": basis_baum, "tree": eintraege})
	if t["code"] != 201:
		return {"ok": false, "fehler": "Baum nicht angelegt (%d)" % t["code"]}
	var datum := Time.get_datetime_string_from_system().replace("T", "-").replace(":", "")
	var titel := "Werkstatt: " + (beschreibung.strip_edges().split("\n")[0] if beschreibung.strip_edges() != "" else "Weltänderungen")
	var nachricht := titel + "\n\n" + beschreibung.strip_edges() + "\n\nGeändert mit der Riftmere Werkstatt:\n- " + "\n- ".join(PackedStringArray(pfade))
	var c := await _anfrage(HTTPClient.METHOD_POST, API + "/git/commits", {"message": nachricht, "tree": String(t["json"]["sha"]), "parents": [basis]})
	if c["code"] != 201:
		return {"ok": false, "fehler": "Commit nicht angelegt (%d)" % c["code"]}
	var zweig := "claude/werkstatt-" + datum.substr(0, 10) + "-" + datum.substr(11, 4)
	var z := await _anfrage(HTTPClient.METHOD_POST, API + "/git/refs", {"ref": "refs/heads/" + zweig, "sha": String(c["json"]["sha"])})
	if z["code"] != 201:
		return {"ok": false, "fehler": "Zweig nicht angelegt (%d)" % z["code"]}
	var text := "Gebaut mit der Riftmere Werkstatt.\n\n" + beschreibung.strip_edges() + "\n\n**Geänderte Dateien**\n- `" + "`\n- `".join(PackedStringArray(pfade)) + "`\n\nPrüfung: Werkstatt-Schnellprüfung; volle Welt-Tests laufen in der CI. Merge nur nach Vorschau und Wort des Nutzers (Inhalt)."
	var pr := await _anfrage(HTTPClient.METHOD_POST, API + "/pulls", {"title": titel, "head": zweig, "base": ZIEL, "body": text})
	if pr["code"] != 201:
		return {"ok": false, "fehler": "Vorschlag (PR) nicht angelegt (%d)" % pr["code"]}
	# Neuer Stand: die gesendeten Dateien gelten jetzt als „geholt“
	var neu_stand := _stand()
	for e in eintraege:
		neu_stand["dateien"][e["path"]] = e["sha"]
	_stand_sichern(neu_stand)
	return {"ok": true, "url": String(pr["json"]["html_url"])}
