class_name AppSteuerung
## App-Steuerung beim Start (Auftrag Leitstelle „Server statt App-Code“, Teil 3, Format mit Server & Systeme):
## GET <Server>/app.json → {wartung?: true|"Text", version?: {min?, empfohlen?, store?: {ios, android}}, hinweis?: "Text"}.
## Versionen sind Bau-Stempel (Inhalte.basis_version, z. B. "20261217165057"; dieselben Werte wie ci/pakete_vergleich.json).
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

## a < b für Bau-Stempel/Build-Nummern (Zahlen als Zahl, sonst Text); leeres a (Editor ohne Basisstand) gilt nie als zu alt
static func aelter(a: String, b: String) -> bool:
	if a == "" or b == "":
		return false
	if a.is_valid_int() and b.is_valid_int():
		return a.to_int() < b.to_int()
	return a < b

## Was zu tun ist: {art: "wartung"|"update"|"empfohlen"|"hinweis"|"", text, store}
static func bewerten(j: Dictionary, stand: String, plattform: String) -> Dictionary:
	var v: Dictionary = j.get("version", {}) if j.get("version") is Dictionary else {}
	var st: Dictionary = v.get("store", {}) if v.get("store") is Dictionary else {}
	var store := String(st.get(plattform, ""))
	var w = j.get("wartung")
	if (w is bool and w) or (w is String and w != ""):
		return {"art": "wartung", "text": Tx.wahl(w) if w is String else Inhalte._text("Riftmere wird gerade gewartet. Bitte versuche es gleich noch einmal.", "Riftmere is under maintenance. Please try again shortly."), "store": ""}
	if v.has("min") and aelter(stand, str(v["min"])):
		return {"art": "update", "text": Inhalte._text("Diese Version ist zu alt. Bitte lade das Update aus dem Store.", "This version is too old. Please get the update from the store."), "store": store}
	if v.has("empfohlen") and aelter(stand, str(v["empfohlen"])):
		return {"art": "empfohlen", "text": Inhalte._text("Es gibt ein Update für Riftmere.", "There is an update for Riftmere."), "store": store}
	if String(j.get("hinweis", "")) != "":
		return {"art": "hinweis", "text": Tx.wahl(String(j["hinweis"])), "store": ""}
	return {"art": "", "text": "", "store": ""}

static func plattform() -> String:
	match OS.get_name():
		"iOS": return "ios"
		"Android": return "android"
	return OS.get_name().to_lower()
