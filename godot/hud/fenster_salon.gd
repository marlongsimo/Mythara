extends "res://hud/figurenwahl.gd"
## Nias Salon in der Waldmark (salon.ts, #207): erst Nias Gruß mit „Ja/Nein“, dann der Spiegel – Aussehen wählen wie im Heldeneditor (figurenwahl.gd mit gesetztem `salon`), Vorschau, Preis, Bestätigen.
## Daten/Netz (Darsteller #431): Netz.salon_daten() {name, wer, x, y, weit, preis, waehrung, gruss, ja, nein, danach}, Netz.am_salon(pos), Netz.salon_bitten(aussehen), Signal Spielzustand.salon_ergebnis(ok, text, preis);
## bei ok sind Spielzustand.held.aussehen und die Heldenliste schon neu. Öffnen: Salonrede.sprechen/direkt (Gespräch mit Nia; hud/salonrede.gd) – hud.fenster_oeffnen("salon", "salon", {"spiegel": true}) überspringt den Gruß. Die Salontür öffnet nichts mehr. Besitzer: HUD.
signal schliessen
var daten: Dictionary = {}
var _grussmodus := true
static var test_salon: Dictionary = {}   # nur Bildschirmfotos (ohne Netz-Salon)
static func titel() -> String: return "Nias Salon"
static func frei() -> bool: return true

func _ready() -> void:
	var sd: Dictionary = test_salon if not test_salon.is_empty() else (Netz.salon_daten() if Netz.has_method("salon_daten") else {"name": "Nias Salon", "preis": 250, "gruss": "", "ja": "Zum Spiegel", "nein": "Nicht jetzt"})
	salon = sd.duplicate()
	var held: Dictionary = Spielzustand.held
	var al: Dictionary = held.get("aussehen", {}) if held.get("aussehen") is Dictionary else {}
	salon["alt"] = al.duplicate()
	_held_aussehen_alt = al.duplicate()
	_a = al.duplicate() if not al.is_empty() else _a
	for k in ["g", "frisur", "bart", "haar", "haut", "oberteil"]:
		if not _a.has(k):
			_a[k] = {"g": "mann", "frisur": "undercut", "bart": "ohne", "haar": "dunkelbraun", "haut": "mittel", "oberteil": "leinen"}[k]
	_grussmodus = String(sd.get("gruss", "")) != "" and not bool(daten.get("spiegel", false))   # {"spiegel": true}: Gruß schon im Gespräch mit Nia gehört
	if Spielzustand.has_signal("salon_ergebnis"):
		Spielzustand.connect("salon_ergebnis", _ergebnis)
	super._ready()
	if Spielzustand.has_signal("held_geaendert"):
		Spielzustand.held_geaendert.connect(_held_geaendert)

## held_geaendert kommt mit jedem Spieltakt (zweimal je Sekunde: Lage, Waffe, Berufe …). Neu aufbauen nur, wenn sich das Aussehen
## wirklich geändert hat – sonst entstand die Vorschau zweimal je Sekunde neu und zeigte dabei kurz die T-Pose (Befund Build 112).
var _held_aussehen_alt := {}
func _held_geaendert() -> void:
	var al = Spielzustand.held.get("aussehen", {})
	var neu: Dictionary = al if al is Dictionary else {}
	if neu.hash() == _held_aussehen_alt.hash():
		return
	_held_aussehen_alt = neu.duplicate()
	if not _grussmodus:
		_neu()

## Das HUD ist selbst eine Skala (Entwurfshöhe 923): hier nicht noch einmal skalieren, sondern die Größe des HUD übernehmen
func _anpassen() -> void:
	var hud := get_parent()
	scale = Vector2.ONE
	position = Vector2.ZERO
	size = hud.size if hud is Control else get_viewport().get_visible_rect().size
	sicher = hud.sicher if hud != null and "sicher" in hud else Rect2()
	neu_angeordnet.emit()

func _bauen() -> void:
	if _grussmodus:
		_geplant = false
		for k in get_children():
			remove_child(k)
			k.queue_free()
		_hintergrund()
		var c := Control.new()
		c.position = Vector2(size.x * 0.5 - 1000.0, 0)
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(c)
		_text(c, Tx.t(String(salon.get("name", "Nias Salon"))).to_upper(), Rect2(500, 150, 1000, 44), 34, Color("e4bd5e"), HORIZONTAL_ALIGNMENT_CENTER, 2.7)
		_tafel(c, Rect2(560, 220, 880, 300), true)
		_text(c, "%s:" % String(salon.get("wer", "Nia")), Rect2(600, 250, 800, 30), 22, Color("e4bd5e"), HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift_fett())
		var gt := _text(c, Tx.t(String(salon.get("gruss", ""))), Rect2(620, 290, 760, 110), 20, TEXT_HELL, HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift())
		gt.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_knopf_gold(c, Rect2(620, 430, 360, 52), Tx.t(String(salon.get("ja", "Zum Spiegel"))).to_upper(), func():
			_grussmodus = false
			_neu())
		_knopf_gold(c, Rect2(1020, 430, 360, 52), Tx.t(String(salon.get("nein", "Nicht jetzt"))).to_upper(), func(): schliessen.emit())
		return
	super._bauen()

func _ergebnis(ok: bool, text: String, _preis) -> void:
	if not is_inside_tree():
		return
	if ok:
		schliessen.emit()
		return
	if _salon_meldung and is_instance_valid(_salon_meldung):
		_salon_meldung.text = text
	_entsperren()

func _salon_zu() -> void:
	schliessen.emit()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()
	else:
		super._unhandled_key_input(e)

static func testdaten(v: String) -> Dictionary:
	Spielzustand.held = {"aussehen": {"g": "mann", "frisur": "undercut", "bart": "kurz", "haar": "dunkelbraun", "haut": "mittel"}}   # ohne oberteil: Standard leinen
	test_salon = {"name": "Nias Salon", "wer": "Nia", "preis": 250, "gruss": "Willkommen in meinem Salon. Setz dich, ich zeige dir, was ich aus dir machen kann.", "ja": "Zum Spiegel", "nein": "Nicht jetzt"}
	if v == "spiegel":
		test_salon["gruss"] = ""
	return {}
