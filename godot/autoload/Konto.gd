extends Node
## Supabase-Konto (Besitzer: Godot-Netz). Gleicher Weg wie die Webseite (realtime/client/anmelden.html, willkommen.html):
##  - Anmelden: Benutzername (oder E-Mail) + Passwort. Zum Benutzernamen holt rpg_login_email die Anmeldeadresse (geht nur mit Sitzung,
##    darum vorher eine anonyme Sitzung wie im Web).
##  - Registrieren: anonyme Sitzung → rpg_set_profile(Benutzername) liefert die Anmeldeadresse → Adresse + Passwort setzen.
##  - Konto löschen: POST <Spielserver>/konto/loeschen mit Token und Passwort (der Server löscht bei Supabase; die App hat keinen Schlüssel dafür).
## Nur der öffentliche Publishable Key (wie verbindung.js), nie ein Secret. Die Sitzung (Refresh-Token) liegt verschlüsselt in user://.
## Ergebnis immer über Spielzustand.konto / Spielzustand.meldung; Rückgabe true/false für den Aufrufer.

const SB_URL := "https://jxtxatmydlfemzjeupri.supabase.co"
## Fassung der Nutzungsbedingungen, falls der Server sie vor dem Anlegen nicht nennt (rpg_my_profile.agb_aktuell hat Vorrang)
const AGB_FASSUNG := "2026-12-16"
const SB_KEY := "sb_publishable_5n9mj2rEONDIJC4oZXCrdw_FXi6JvJ_"
const DATEI := "user://sitzung.cfg"
const NAME_MUSTER := "^[A-Za-z0-9_ÄÖÜäöüß]{3,20}$"
## Webseite, als die sich die App beim Server ausweist (der Server lässt nur eigene Seiten zu)
const HERKUNFT := "https://riftmere.de"

var _sitzung := {}   # access_token, refresh_token, laeuft_ab (Unix-Sekunden), user_id, email, anonym

func _ready() -> void:
	_laden()
	_wieder.call_deferred()

## Beim Start: gespeicherte Sitzung aufnehmen (dann gleich „angemeldet“ mit Heldenliste)
func _wieder() -> void:
	if not _sitzung.is_empty() and not _sitzung.get("anonym", true):
		await wieder_aufnehmen()

# ───────────── öffentlich ─────────────

## zugestimmt: Häkchen Nutzungsbedingungen/Datenschutz/Alter gesetzt – nach dem Anlegen speichert _profil() die aktuelle Fassung
var _zustimmung_offen := false
func registrieren(name: String, passwort: String, zugestimmt := false) -> bool:
	_zustimmung_offen = zugestimmt
	name = name.strip_edges()
	if not RegEx.create_from_string(NAME_MUSTER).search(name):
		Spielzustand.melden("Der Name braucht 3 bis 20 Buchstaben, Ziffern oder _. | Name needs 3–20 letters, digits or _.", "fehler"); return false
	if passwort.length() < 6:
		Spielzustand.melden("Das Passwort braucht mindestens 6 Zeichen. | Password needs at least 6 characters.", "fehler"); return false
	if not await _anonym():
		return false
	var p = null
	if zugestimmt:
		# neue Datenbank (Migration 065): Profil nur mit Fassung + Alter. Fassung vom Server, sonst die bekannte.
		var fassung := AGB_FASSUNG
		var fa = await _rpc("rpg_agb_aktuell", {})   # geht auch für die anonyme Sitzung; alte Datenbank: Fehler → Konstante
		if fa is String and fa != "":
			fassung = fa
		p = await _rpc("rpg_set_profile", {"p_handle": name, "p_avatar_key": null, "p_agb": fassung, "p_alter16": true})
		if p is Dictionary and String(p.get("code", "")) == "PGRST202":   # ältere Datenbank ohne diese Fassung des Aufrufs
			p = null
		elif p is Dictionary and p.has("anmeldung"):
			_zustimmung_offen = false   # schon mit dem Profil gespeichert
	if p == null:
		p = await _rpc("rpg_set_profile", {"p_handle": name})
	if p == null or not (p is Dictionary) or not p.has("anmeldung"):
		Spielzustand.melden(_fehlertext(p, "Name vergeben oder ungültig. | Name taken or invalid."), "fehler"); return false
	var r := await _http(HTTPClient.METHOD_PUT, SB_URL + "/auth/v1/user", _kopf(_sitzung.get("access_token", "")), {"email": p["anmeldung"], "password": passwort})
	if r.code != 200:
		Spielzustand.melden(_fehlertext(r.data, "Registrieren hat nicht geklappt. | Sign-up failed."), "fehler"); return false
	return await _mit_passwort(String(p["anmeldung"]), passwort)

func anmelden(name_oder_email: String, passwort: String) -> bool:
	var email := name_oder_email.strip_edges()
	if not "@" in email:
		if not RegEx.create_from_string(NAME_MUSTER).search(email):
			Spielzustand.melden("Benutzername oder Passwort ist falsch. | Wrong username or password.", "fehler"); return false
		if not await _anonym():
			return false
		var a = await _rpc("rpg_login_email", {"p_handle": email})
		if not (a is String) or a == "":
			Spielzustand.melden("Benutzername oder Passwort ist falsch. | Wrong username or password.", "fehler"); return false
		email = a
	return await _mit_passwort(email, passwort)

## Gespeicherte Sitzung wieder aufnehmen (beim Start). true = angemeldet.
func wieder_aufnehmen() -> bool:
	if _sitzung.is_empty() or _sitzung.get("anonym", true):
		return false
	if await token() == "":
		return false
	return await _profil()

func abmelden() -> void:
	Netz._abgemeldet()
	var t: String = _sitzung.get("access_token", "")
	if t != "" and not _sitzung.get("anonym", true):
		_http(HTTPClient.METHOD_POST, SB_URL + "/auth/v1/logout", _kopf(t), {})   # nicht warten
	_sitzung = {}
	_speichern()
	Spielzustand.konto = null

## Pflicht bei Apple: das Konto samt Daten löschen (Passwort zur Bestätigung, wie im Web)
func konto_loeschen(passwort: String, server_http: String) -> bool:
	var t := await token()
	if t == "":
		Spielzustand.melden("Bitte zuerst anmelden. | Please sign in first.", "fehler"); return false
	var kopf := ["content-type: application/json", "authorization: Bearer " + t, "origin: " + HERKUNFT]
	if passwort == "":
		Spielzustand.melden("Bitte gib dein Passwort ein. | Please enter your password.", "fehler"); return false
	var r := await _http(HTTPClient.METHOD_POST, server_http.trim_suffix("/") + "/konto/loeschen", kopf, {"passwort": passwort})
	if r.code == 0 or (r.code >= 500 and not (r.data is Dictionary)):
		Spielzustand.melden("Keine Verbindung zum Server. Versuch es gleich noch einmal. | No connection to the server. Please try again.", "fehler"); return false
	if not (r.data is Dictionary) or not r.data.get("ok", false):
		Spielzustand.melden(_fehlertext(r.data, "Das hat nicht geklappt. | That did not work."), "fehler"); return false
	_sitzung = {}
	_speichern()
	Spielzustand.konto = null
	Spielzustand.melden("Dein Konto ist gelöscht. | Your account has been deleted.", "info")
	return true

## Gültiges Zugangstoken (frischt es bei Bedarf auf), "" ohne Sitzung
func token() -> String:
	if _sitzung.is_empty():
		return ""
	if Time.get_unix_time_from_system() < float(_sitzung.get("laeuft_ab", 0)) - 120:
		return _sitzung["access_token"]
	var r := await _http(HTTPClient.METHOD_POST, SB_URL + "/auth/v1/token?grant_type=refresh_token", _kopf(), {"refresh_token": _sitzung.get("refresh_token", "")})
	if r.code != 200:
		if r.code >= 400 and r.code < 500:   # Sitzung ungültig (abgelaufen, Konto gelöscht, anderswo abgemeldet): sauber zurück zur Anmeldung
			_sitzung = {}; _speichern()
			Netz._abgemeldet()
			Spielzustand.konto = null
			Spielzustand.melden("Deine Anmeldung ist abgelaufen – bitte melde dich neu an. | Your session has expired – please sign in again.", "fehler")
		return ""
	_uebernehmen(r.data, _sitzung.get("anonym", false))
	return _sitzung["access_token"]

## Das Token gilt als abgelaufen (Server lehnte es ab): beim nächsten token() frisch holen
func token_verwerfen() -> void:
	if not _sitzung.is_empty():
		_sitzung["laeuft_ab"] = 0

func angemeldet() -> bool:
	return not _sitzung.is_empty() and not _sitzung.get("anonym", true)

## Ist der Benutzername frei (wie rpg_handle_frei im Web, Live-Prüfung beim Registrieren)? → "frei" | "vergeben" | "gesperrt" | "ungueltig" | "fehler" (kein Netz)
func handle_frei(name: String) -> String:
	name = name.strip_edges()
	if not RegEx.create_from_string(NAME_MUSTER).search(name):
		return "ungueltig"
	if not await _anonym():
		return "fehler"
	var r = await _rpc("rpg_handle_frei", {"p_handle": name})
	return String(r) if r is String and String(r) in ["frei", "vergeben", "gesperrt", "ungueltig"] else "fehler"

## Eine Datenbank-Funktion mit der Sitzung aufrufen (für Netz: Fehler und Spieler melden). Zurück: Ergebnis, null oder {message} bei Fehler
func db_aufruf(fn: String, args: Dictionary):
	return await _rpc(fn, args)

# ───────────── intern ─────────────

func _mit_passwort(email: String, passwort: String) -> bool:
	var r := await _http(HTTPClient.METHOD_POST, SB_URL + "/auth/v1/token?grant_type=password", _kopf(), {"email": email, "password": passwort})
	if r.code != 200:
		Spielzustand.melden("Benutzername oder Passwort ist falsch. | Wrong username or password.", "fehler"); return false
	_uebernehmen(r.data, false)
	return await _profil()

## Profil holen (Benutzername) und Spielzustand.konto setzen
func _profil() -> bool:
	var p = await _rpc("rpg_my_profile", {})
	var name := ""
	if p is Dictionary and p.get("handle") != null:
		name = String(p["handle"])
	Spielzustand.konto = {"id": _sitzung.get("user_id", ""), "email": _sitzung.get("email", ""), "name": name}
	# Nutzungsbedingungen: aktuelle Fassung des Servers (agb_aktuell) gegen die bestätigte (agb_fassung). Fehlen die Felder (älterer Server), wird nichts gefragt.
	# Fassung ist ein Datum "JJJJ-MM-TT"; agb_ok = aktuelle Fassung und Alter bestätigt (Migration 065).
	if p is Dictionary and p.get("agb_ok") is bool and p.get("agb_aktuell") is String:
		var aktuell: String = p["agb_aktuell"]
		var ok: bool = p["agb_ok"]
		if _zustimmung_offen and not ok:
			ok = await agb_akzeptieren(aktuell)
		if not ok:
			Spielzustand.konto["agb_offen"] = aktuell   # start.gd zeigt einmal das Fenster hud/zustimmung.gd
	_zustimmung_offen = false
	await Netz.helden_laden()
	if Spielzustand.verbindung == "getrennt":
		Spielzustand.verbindung = "angemeldet"
	return true

## Nutzungsbedingungen/Datenschutz/Alter für diese Fassung bestätigen (Supabase rpg_agb_akzeptieren, Server & Systeme). true = gespeichert.
func agb_akzeptieren(fassung: String) -> bool:
	var r := await _http(HTTPClient.METHOD_POST, SB_URL + "/rest/v1/rpc/rpg_agb_akzeptieren", _kopf(_sitzung.get("access_token", "")), {"p_fassung": fassung, "p_alter16": true})
	if r.code < 200 or r.code >= 300 or (r.data is Dictionary and r.data.get("ok") == false):
		return false
	Spielzustand.konto.erase("agb_offen")
	return true

func _anonym() -> bool:
	if not _sitzung.is_empty() and await token() != "":
		return true
	var r := await _http(HTTPClient.METHOD_POST, SB_URL + "/auth/v1/signup", _kopf(), {"data": {}})
	if r.code != 200:
		Spielzustand.melden("Keine Verbindung zum Konto. | No connection to the account service.", "fehler"); return false
	_uebernehmen(r.data, true)
	return true

func _uebernehmen(d, anonym: bool) -> void:
	if not (d is Dictionary) or not d.has("access_token"):
		return
	var u: Dictionary = d.get("user", {}) if d.get("user") is Dictionary else {}
	_sitzung = {"access_token": d["access_token"], "refresh_token": d.get("refresh_token", ""),
		"laeuft_ab": Time.get_unix_time_from_system() + float(d.get("expires_in", 3600)),
		"user_id": u.get("id", _sitzung.get("user_id", "")), "email": u.get("email", _sitzung.get("email", "")),
		"anonym": bool(u.get("is_anonymous", anonym))}
	_speichern()

func _rpc(fn: String, args: Dictionary):
	var r := await _http(HTTPClient.METHOD_POST, SB_URL + "/rest/v1/rpc/" + fn, _kopf(_sitzung.get("access_token", "")), args)
	if r.code < 200 or r.code >= 300:
		return r.data if r.data is Dictionary and r.data.has("message") else null
	return r.data

func _kopf(tok := "") -> PackedStringArray:
	return PackedStringArray(["apikey: " + SB_KEY, "content-type: application/json", "authorization: Bearer " + (tok if tok != "" else SB_KEY)])

func _fehlertext(d, sonst: String) -> String:
	if d is Dictionary:
		for k in ["text", "msg", "message", "error_description"]:
			if d.get(k) is String and d[k] != "":
				return d[k]
	return sonst

## Eine HTTP-Anfrage; zurück {code, data} (data: geparstes JSON oder Text)
func _http(methode: int, url: String, kopf, koerper) -> Dictionary:
	var h := HTTPRequest.new()
	h.timeout = 15.0
	add_child(h)
	var fehler := h.request(url, PackedStringArray(kopf), methode, JSON.stringify(koerper) if koerper != null else "")
	if fehler != OK:
		h.queue_free()
		return {"code": 0, "data": null}
	var e: Array = await h.request_completed
	h.queue_free()
	var text: String = (e[3] as PackedByteArray).get_string_from_utf8()
	var daten = JSON.parse_string(text) if text != "" else null
	return {"code": int(e[1]), "data": daten if daten != null else text}

func _schluessel() -> String:
	return "riftmere:" + OS.get_unique_id()

func _speichern() -> void:
	if _sitzung.is_empty():
		if FileAccess.file_exists(DATEI):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(DATEI))
		return
	var cf := ConfigFile.new()
	cf.set_value("s", "sitzung", _sitzung)
	cf.save_encrypted_pass(DATEI, _schluessel())

func _laden() -> void:
	var cf := ConfigFile.new()
	if cf.load_encrypted_pass(DATEI, _schluessel()) == OK:
		var s = cf.get_value("s", "sitzung", {})
		if s is Dictionary:
			_sitzung = s
