class_name Welten
## Weltenliste und Weltwahl (Willkommen und Einstellungen „Welt“). Die Liste kommt vom Spielserver (POST <Server>/konto/welten mit Bearer-Token;
## der Server prüft rpg_admins – Admins sehen zusätzlich „Riftmere Admin“, normale Spieler nur Riftmere 1). Die Wahl bleibt in
## user://hud_einstellungen.cfg [start] welt und steht in Netz.get_meta("welt_id", "beta"). Beim Beitreten schickt Netz sie mit (offen: Netz-Rolle).
const DATEI := "user://hud_einstellungen.cfg"
static var liste: Array = [{"id": "beta", "name": "Riftmere 1"}]
static var wahl := "beta"
static var _gelesen := false
static var _laeuft := false

static func lesen() -> void:
	if _gelesen:
		return
	_gelesen = true
	var cf := ConfigFile.new()
	if cf.load(DATEI) == OK:
		wahl = String(cf.get_value("start", "welt", wahl))
	Netz.set_meta("welt_id", wahl)

static func waehlen(id: String) -> void:
	if id not in ["admin", "beta"]:
		return
	wahl = id
	Netz.set_meta("welt_id", id)
	var cf := ConfigFile.new()
	cf.load(DATEI)
	cf.set_value("start", "welt", id)
	cf.save(DATEI)

static func name_von(id: String) -> String:
	for w in liste:
		if String(w.get("id", "")) == id:
			return String(w.get("name", id))
	return id

## Liste beim Server holen; true, wenn sich die Liste geändert hat
static func laden() -> bool:
	if _laeuft:
		return false
	_laeuft = true
	var geaendert := false
	var tok: String = await Konto.token()
	if tok != "":
		var wurzel := (Engine.get_main_loop() as SceneTree).root
		var http := HTTPRequest.new()
		http.timeout = 6.0
		wurzel.add_child(http)
		var url := Netz.server_url.replace("wss://", "https://").replace("ws://", "http://").trim_suffix("/") + "/konto/welten"
		if http.request(url, ["content-type: application/json", "authorization: Bearer " + tok, "origin: " + Konto.HERKUNFT], HTTPClient.METHOD_POST, "{}") == OK:
			var res: Array = await http.request_completed
			if res[0] == HTTPRequest.RESULT_SUCCESS and int(res[1]) == 200:
				var a = JSON.parse_string((res[3] as PackedByteArray).get_string_from_utf8())
				if a is Dictionary and a.get("welten") is Array and (a["welten"] as Array).size() > 0:
					var neu: Array = []
					for w in a["welten"]:
						if w is Dictionary and w.get("id") in ["admin", "beta"]:
							neu.append(w)
					# Eine entzogene Berechtigung erfordert eine neue, ausdrückliche Wahl.
					if not neu.is_empty():
						liste = neu
						geaendert = true
		http.queue_free()
	_laeuft = false
	return geaendert
