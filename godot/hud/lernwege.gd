extends Node
## Opt-in, lokaler Fortschritt. Die Datei enthält ausschließlich Seiten, Texte und Daten,
## weder Skriptpfade noch Netzbefehle. Revision bei Änderungen der Schrittfolge erhöhen.
const DATEI := "res://netz/lernwege.json"
const STAND := "user://lernwege.cfg"
const FENSTER := {"rucksack": "inventar", "karte": "karte", "quests": "quests", "stil": "stil", "skills": "skills", "ausruestung": "ausruestung", "hilfe": "hilfe", "einstellungen": "einstellungen"}
const EREIGNISSE := ["fenster", "gespraech", "sammeln", "herstellen"]
var buch := {}
var aktiv := ""
var _profil := ""
var _identitaet := ""
var _fortschritt := {}
var _hinweis: Button
var _hud: Control

static func _text(v, max_laenge: int) -> bool:
	return v is String and not v.strip_edges().is_empty() and v.length() <= max_laenge

static func _id(v) -> bool:
	return _text(v, 40) and v.is_valid_identifier()

static func gueltig(d) -> bool:
	if not d is Dictionary or d.get("version") != 1 or not d.get("seiten") is Dictionary or not d.get("kurse") is Dictionary:
		return false
	if not _id(d.get("start")) or not d.seiten.has(d.start) or d.seiten.size() > 24 or d.kurse.size() > 24:
		return false
	for id in d.kurse:
		var k = d.kurse[id]
		if not _id(id) or not k is Dictionary or not _text(k.get("titel"), 80):
			return false
		var r = k.get("revision")
		if not (r is float or r is int) or not (r >= 1 and r <= 99999) or r != int(r):
			return false
		if not k.get("schritte") is Array or k.schritte.is_empty() or k.schritte.size() > 32:
			return false
		for s in k.schritte:
			if not s is Dictionary or not _text(s.get("text"), 240) or not s.get("bei") in EREIGNISSE:
				return false
			if s.bei == "fenster" and not FENSTER.has(s.get("ziel")):
				return false
	for id in d.seiten:
		var seite = d.seiten[id]
		if not _id(id) or not seite is Dictionary or not _text(seite.get("titel"), 80):
			return false
		if not seite.get("teile") is Array or seite.teile.is_empty() or seite.teile.size() > 24:
			return false
		for t in seite.teile:
			if not t is Dictionary: return false
			match t.get("art"):
				"trenner": pass
				"text":
					if not _text(t.get("text"), 600) or not t.get("stil", "") in ["", "titel", "klein", "hinweis"]: return false
				"knopf":
					if not _text(t.get("text"), 80) or not _id(t.get("ziel")): return false
					match t.get("aktion"):
						"seite":
							if not d.seiten.has(t.ziel): return false
						"lernen":
							if not d.kurse.has(t.ziel): return false
						"fenster":
							if not FENSTER.has(t.ziel): return false
						_: return false
				_: return false
	return true

func _ready() -> void:
	_hud = get_parent() as Control
	if not FileAccess.file_exists(DATEI): return
	var d = JSON.parse_string(FileAccess.get_file_as_string(DATEI))
	if not gueltig(d): return
	buch = d
	_hinweis = Button.new()
	_hinweis.theme_type_variation = "AdBtn"
	_hinweis.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_hinweis.focus_mode = Control.FOCUS_NONE
	_hinweis.visible = false
	_hinweis.add_to_group("dauer")
	_hinweis.pressed.connect(func(): _hud.fenster_oeffnen("lernmenue", "lernmenue"))
	_hud.add_child(_hinweis)
	_hud.resized.connect(_platzieren)
	_platzieren()
	Spielzustand.held_geaendert.connect(_profil_pruefen)
	Spielzustand.konto_geaendert.connect(_profil_pruefen)
	Spielzustand.dialog_neu.connect(_dialog)
	Spielzustand.sammel_ereignis.connect(_sammeln)
	Spielzustand.herstell_ereignis.connect(_herstellen)
	_profil_pruefen()

func _platzieren() -> void:
	var breite := minf(700.0, _hud.size.x * 0.48)
	_hinweis.size = Vector2(breite, 68)
	_hinweis.position = Vector2((_hud.size.x - breite) * 0.5, _hud.size.y - 145.0)

func _profil_pruefen() -> void:
	# Die laufende Spieler-ID kann beim erneuten Anmelden wechseln.
	var name_held := str(Spielzustand.held.get("name", ""))
	if name_held.is_empty():
		name_held = str(Spielzustand.held.get("id", ""))
	var konto := str(Spielzustand.konto.get("id", "")) if Spielzustand.konto is Dictionary else ""
	var neu := konto + "/" + name_held if name_held != "" else ""
	if neu == _identitaet: return
	_identitaet = neu
	_profil = neu.sha256_text() if neu != "" else ""
	aktiv = ""
	_fortschritt.clear()
	var cfg := ConfigFile.new()
	if _profil != "" and cfg.load(STAND) == OK:
		for id in buch.kurse:
			var n = cfg.get_value(_profil, _schluessel(id), 0)
			if n is int and n >= 0 and n <= buch.kurse[id].schritte.size():
				_fortschritt[id] = n
	_anzeigen()

func _schluessel(id: String) -> String:
	return "%s_%d" % [id, int(buch.kurse[id].revision)]

func stand(id: String) -> int:
	return _fortschritt.get(id, 0)

func _speichern(id: String, n: int) -> void:
	_fortschritt[id] = n
	if _profil == "": return
	var cfg := ConfigFile.new()
	if cfg.load(STAND) not in [OK, ERR_FILE_NOT_FOUND]:
		return
	cfg.set_value(_profil, _schluessel(id), n)
	if cfg.save(STAND) != OK:
		push_warning("Lernfortschritt konnte nicht gespeichert werden")

func starten(id: String, neu := false) -> void:
	if not buch.get("kurse", {}).has(id): return
	if neu or stand(id) == buch.kurse[id].schritte.size():
		_speichern(id, 0)
	aktiv = id
	_anzeigen()

func pause() -> void:
	aktiv = ""
	_anzeigen()

func _anzeigen() -> void:
	_hinweis.visible = aktiv != ""
	if aktiv == "": return
	var schritte: Array = buch.kurse[aktiv].schritte
	var i := stand(aktiv)
	_hinweis.text = "%d/%d   %s" % [i + 1, schritte.size(), Tx.wahl(schritte[i].text)]
	_hinweis.reset_size()
	_platzieren()

func _dialog(m: Dictionary) -> void:
	if not m.get("ende", false) and not m.is_empty(): ereignis("gespraech")

func _sammeln(m: Dictionary) -> void:
	if m.get("tat") == "start": ereignis("sammeln")

func _herstellen(m: Dictionary) -> void:
	if m.get("tat") == "fertig" and not m.get("verbrannt", false): ereignis("herstellen")

func ereignis(art: String, ziel := "") -> void:
	if aktiv == "": return
	var kurs: Dictionary = buch.kurse[aktiv]
	var i := stand(aktiv)
	var schritt: Dictionary = kurs.schritte[i]
	if schritt.bei != art or (art == "fenster" and schritt.ziel != ziel): return
	_speichern(aktiv, i + 1)
	if i + 1 == kurs.schritte.size():
		aktiv = ""
		_hud._meldung_zeigen({"text": Tx.wahl("Übung abgeschlossen! | Lesson complete!")})
	_anzeigen()
