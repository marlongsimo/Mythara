extends Node
## Werkstatt-Schnittstelle des Spielservers („Server statt App“, S&S 18.12.): nur lesend und rechnend, ohne Spielerdaten.
##   GET  /werkstatt/daten?art=gegner|beute|laeden      → { ok, art, werte, angepasst: { pfad: { ts, wert } } } (die WIRKSAMEN Werte)
##   POST /werkstatt/pruefen { datei, inhalt }           → { ok, fehler: [{ pfad, text }], warnungen: [...] }
##   POST /werkstatt/rechner/…                           → Balance, Beute (folgen)
## Zugang: Kopf „Authorization: Bearer <Schlüssel>“. Der Schlüssel steht nie in einer Datei: der Nutzer trägt ihn einmal ein, er liegt im Mac-Schlüsselbund
## (wie das GitHub-Token); ohne Mac in einer verschlüsselten Datei unter user://. Die Adresse kommt aus Netz.server_url (wss://welt… → https://welt…).

const BUND := "riftmere-werkstatt"
const KONTO := "werkstatt-schluessel"
const DATEI := "user://werkstatt/schluessel.bin"

var _schluessel := ""
var anfrage_hook := Callable()          ## Test: func(methode, pfad, body) -> {code, json}

func basis() -> String:
	var u := "wss://welt.riftmere.de/r1"
	var n = (Engine.get_main_loop() as SceneTree).root.get_node_or_null("Netz") if Engine.get_main_loop() is SceneTree else null
	if n != null and n.get("server_url") != null:
		u = String(n.get("server_url"))
	u = u.replace("wss://", "https://").replace("ws://", "http://")
	var teile := u.split("://")
	return teile[0] + "://" + teile[1].split("/")[0]

static func _mac() -> bool:
	return OS.get_name() == "macOS"

func schluessel() -> String:
	if _schluessel != "":
		return _schluessel
	if _mac():
		var aus: Array = []
		if OS.execute("security", ["find-generic-password", "-s", BUND, "-a", KONTO, "-w"], aus, true) == 0 and not aus.is_empty():
			_schluessel = String(aus[0]).strip_edges()
	elif FileAccess.file_exists(DATEI):
		var f := FileAccess.open_encrypted_with_pass(DATEI, FileAccess.READ, OS.get_unique_id())
		if f != null:
			_schluessel = f.get_as_text().strip_edges()
	return _schluessel

func schluessel_sichern(t: String) -> void:
	_schluessel = t.strip_edges()
	if _mac():
		OS.execute("security", ["add-generic-password", "-U", "-s", BUND, "-a", KONTO, "-w", _schluessel], [], true)
	else:
		DirAccess.make_dir_recursive_absolute(DATEI.get_base_dir())
		var f := FileAccess.open_encrypted_with_pass(DATEI, FileAccess.WRITE, OS.get_unique_id())
		f.store_string(_schluessel)
		f.close()

func schluessel_loeschen() -> void:
	_schluessel = ""
	if _mac():
		OS.execute("security", ["delete-generic-password", "-s", BUND, "-a", KONTO], [], true)
	elif FileAccess.file_exists(DATEI):
		DirAccess.remove_absolute(DATEI)

## Dialog: Schlüssel eintragen (einmal). Liefert true, wenn einer da ist.
func schluessel_abfragen(eltern: Control) -> bool:
	if schluessel() != "":
		return true
	var dlg := ConfirmationDialog.new()
	dlg.title = "Schlüssel der Werkstatt-Schnittstelle"
	var v := VBoxContainer.new()
	var l := Label.new()
	l.text = "Für Gegner-, Beute- und Laden-Werte und die Rechner braucht die Werkstatt einmal den Schlüssel\n(von der Leitstelle/Integration). Er bleibt im Mac-Schlüsselbund und steht in keiner Datei."
	l.autowrap_mode = TextServer.AUTOWRAP_WORD
	l.custom_minimum_size.x = 460
	v.add_child(l)
	var le := LineEdit.new()
	le.secret = true
	le.placeholder_text = "Schlüssel"
	v.add_child(le)
	dlg.add_child(v)
	dlg.ok_button_text = "Speichern"
	eltern.add_child(dlg)
	dlg.popup_centered()
	var ok := [false]
	dlg.confirmed.connect(func(): ok[0] = true)
	await dlg.visibility_changed
	if ok[0] and le.text.strip_edges() != "":
		schluessel_sichern(le.text)
	dlg.queue_free()
	return schluessel() != ""

## Dialog zum Eintragen, Ersetzen oder Löschen des Schlüssels (Knopf in der Statusleiste). Der Schlüssel wird nie angezeigt.
func schluessel_dialog(eltern: Control) -> void:
	var dlg := ConfirmationDialog.new()
	dlg.title = "Server-Schlüssel der Werkstatt"
	var v := VBoxContainer.new()
	var l := Label.new()
	l.text = ("Ein Schlüssel ist gespeichert (Mac-Schlüsselbund). Neuen eintragen zum Ersetzen, oder löschen." if schluessel() != "" else "Noch kein Schlüssel. Bitte den Schlüssel eintragen, den du von der Leitstelle/Integration bekommen hast.") + "\nEr steht in keiner Datei und nie im Chat."
	l.autowrap_mode = TextServer.AUTOWRAP_WORD
	l.custom_minimum_size.x = 460
	v.add_child(l)
	var le := LineEdit.new()
	le.secret = true
	le.placeholder_text = "Neuer Schlüssel"
	v.add_child(le)
	dlg.add_child(v)
	dlg.ok_button_text = "Speichern"
	dlg.add_button("Löschen", true, "loeschen")
	dlg.custom_action.connect(func(_a):
		schluessel_loeschen()
		dlg.hide())
	dlg.confirmed.connect(func():
		if le.text.strip_edges() != "":
			schluessel_sichern(le.text))
	eltern.add_child(dlg)
	dlg.popup_centered()
	await dlg.visibility_changed
	dlg.queue_free()

## Anfrage: { ok, code, json, fehler } (fehler = Text für den Nutzer)
func anfrage(methode: int, pfad: String, body: Variant = null) -> Dictionary:
	if anfrage_hook.is_valid():
		var r: Dictionary = anfrage_hook.call(methode, pfad, body)
		return _auswerten(int(r.get("code", 200)), r.get("json"))
	if schluessel() == "":
		return {"ok": false, "code": 0, "json": null, "fehler": "Kein Schlüssel eingetragen."}
	var h := HTTPRequest.new()
	h.use_threads = true
	h.timeout = 30.0
	add_child(h)
	var kopf := PackedStringArray(["Authorization: Bearer " + schluessel(), "Accept: application/json"])
	var daten := ""
	if body != null:
		daten = JSON.stringify(body)
		kopf.append("Content-Type: application/json")
	if h.request(basis() + pfad, kopf, methode, daten) != OK:
		h.queue_free()
		return {"ok": false, "code": 0, "json": null, "fehler": "Der Server ist nicht erreichbar."}
	var r = await h.request_completed
	h.queue_free()
	var text := (r[3] as PackedByteArray).get_string_from_utf8()
	return _auswerten(int(r[1]), JSON.parse_string(text) if text.begins_with("{") else null)

static func _auswerten(code: int, json: Variant) -> Dictionary:
	var fehler := ""
	if code == 503:
		fehler = "Die Schnittstelle ist auf dem Server noch aus (Integration muss den Schlüssel setzen)."
	elif code == 403:
		fehler = "Der Schlüssel ist falsch."
	elif code == 429:
		fehler = "Zu viele Anfragen – kurz warten."
	elif code == 0:
		fehler = "Keine Antwort vom Server."
	elif code != 200:
		fehler = "Fehler %d%s" % [code, (": " + String((json as Dictionary).get("text", ""))) if json is Dictionary else ""]
	return {"ok": code == 200 and json is Dictionary and bool((json as Dictionary).get("ok", true)), "code": code, "json": json, "fehler": fehler}

func daten(art: String) -> Dictionary:
	return await anfrage(HTTPClient.METHOD_GET, "/werkstatt/daten?art=" + art)

func pruefen(datei: String, inhalt: Variant) -> Dictionary:
	return await anfrage(HTTPClient.METHOD_POST, "/werkstatt/pruefen", {"datei": datei, "inhalt": inhalt})

## Balance-Rechner (Probeheld je Stufe): gegner = Anpassung wie gegner.json ({} = die wirksamen Werte), arten = Ids (höchstens 30), stufen optional
func rechner_balance(gegner: Dictionary, arten: Array, stufen: Array = []) -> Dictionary:
	var body := {"arten": arten}
	if not gegner.is_empty():
		body["gegner"] = gegner
	if not stufen.is_empty():
		body["held"] = {"stufen": stufen}
	return await anfrage(HTTPClient.METHOD_POST, "/werkstatt/rechner/balance", body)

## Beute-Rechner (Drop-Simulation): beute = Anpassung wie beute.json ({} = wirksame Werte), arten = Ids, drei = die Drei-Würfe-Tabelle
func rechner_beute(beute: Dictionary, arten: Array, drei := false) -> Dictionary:
	var body := {"arten": arten}
	if not beute.is_empty():
		body["beute"] = beute
	if drei:
		body["drei"] = true
	return await anfrage(HTTPClient.METHOD_POST, "/werkstatt/rechner/beute", body)
