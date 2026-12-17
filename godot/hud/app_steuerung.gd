class_name AppSteuerung
## App-Steuerung beim Start (Auftrag Leitstelle „Server statt App-Code“, Teil 3, Format mit Server & Systeme):
## GET <Server>/app.json (Server & Systeme #677) → {wartung?: {text, bis?}, version: {min, empfohlen, store?: {ios?, android?}}, hinweis?}.
## min/empfohlen sind Build-Nummern (Lauf-Nummer des App-Builds, „Build 120“), die der Bau ins Basis-Manifest schreibt (Inhalte.basis_build); 0 = keine Sperre.
## Hinweis: Zeile im Willkommen (AppSteuerung.hinweis), kein eigener Bildschirm.
## Antwortet der Server nicht binnen app.warten Sekunden (3, nachladbar) oder kaputt, startet die App wie immer – nie hängen bleiben.
## Texte „Deutsch | English“ wählt Tx.wahl.

static func url() -> String:
	var u := String(Werte.wert("app.url", ""))
	if u != "":
		return u
	return Netz.server_url.replace("wss://", "https://").replace("ws://", "http://").trim_suffix("/") + "/app.json"

## {} bei Fehler oder Zeitüberschreitung
static func abrufen(baum: Node) -> Dictionary:
	var http := HTTPRequest.new()
	http.timeout = Werte.zahl("app.warten", 3.0)
	baum.add_child(http)
	var aus := {}
	if http.request(url(), ["origin: " + Konto.HERKUNFT]) == OK:
		var res: Array = await http.request_completed
		if res[0] == HTTPRequest.RESULT_SUCCESS and int(res[1]) == 200:
			var j = JSON.parse_string((res[3] as PackedByteArray).get_string_from_utf8())
			if j is Dictionary:
				aus = j
	http.queue_free()
	return aus

static var hinweis := ""   ## Zeile für das Willkommen (hud/willkommen.gd)

## Build a älter als Grenze b; 0 (Editor/Probe ohne Nummer) oder keine Grenze sperrt nie
static func aelter(a: int, b) -> bool:
	return a > 0 and (b is float or b is int) and int(b) > 0 and a < int(b)

## Was zu tun ist: {art: "wartung"|"update"|"empfohlen"|"hinweis"|"", text, store}
static func bewerten(j: Dictionary, stand: int, plattform: String) -> Dictionary:
	var v: Dictionary = j.get("version", {}) if j.get("version") is Dictionary else {}
	var st: Dictionary = v.get("store", {}) if v.get("store") is Dictionary else {}
	var store := String(st.get(plattform, ""))
	var w = j.get("wartung")
	if w is Dictionary and String(w.get("text", "")) != "":
		var t := Tx.wahl(String(w["text"]))
		var bis := String(w.get("bis", ""))
		if bis != "":
			var unix := Time.get_unix_time_from_datetime_string(bis.substr(0, 19))
			var tz := bis.substr(19)   # „+01:00“ / „Z“
			if tz.length() >= 6 and tz[0] in ["+", "-"]:
				unix -= (1 if tz[0] == "+" else -1) * (tz.substr(1, 2).to_int() * 3600 + tz.substr(4, 2).to_int() * 60)
			if unix > 0:
				var lokal := Time.get_datetime_dict_from_unix_time(unix + int(Time.get_time_zone_from_system().get("bias", 0)) * 60)
				t += "\n" + Inhalte._text("Voraussichtlich bis %02d:%02d Uhr.", "Expected until %02d:%02d.") % [lokal.hour, lokal.minute]
		return {"art": "wartung", "text": t, "store": ""}
	var mn = v.get("min")
	var em = v.get("empfohlen")
	if mn is Dictionary: mn = mn.get(plattform)   # je Plattform {ios, android} (eigene Lauf-Nummern)
	if em is Dictionary: em = em.get(plattform)
	if aelter(stand, mn):
		return {"art": "update", "text": Inhalte._text("Diese Version ist zu alt. Bitte lade das Update aus dem Store.", "This version is too old. Please get the update from the store."), "store": store}
	if aelter(stand, em):
		return {"art": "empfohlen", "text": Inhalte._text("Es gibt ein Update für Riftmere.", "There is an update for Riftmere."), "store": store}
	if String(j.get("hinweis", "")) != "":
		return {"art": "hinweis", "text": Tx.wahl(String(j["hinweis"])), "store": ""}
	return {"art": "", "text": "", "store": ""}

static func plattform() -> String:
	match OS.get_name():
		"iOS": return "ios"
		"Android": return "android"
	return OS.get_name().to_lower()
