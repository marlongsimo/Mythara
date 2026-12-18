extends Node
## Kampf: Angriffsclip und Blick zum Ziel (Bug aus Build 104). Ohne Server und ohne gebaute Modelle: Doppelgänger für Hauptszene und Figuren-Verwalter.
## Prüft (1) Held dreht sich zum angegriffenen Gegner, (2) Gegner dreht sich zum Helden, (3) Held spielt den Angriffsclip – auch wenn die Ziel-ID als JSON-Float ankommt (12.0 trifft den Schlüssel 12 NICHT), (4) Umrechnung des Server-Blicks in rotation.y.
var _fehler := 0

class FakeHaupt extends Node:
	var held := {}
	var FIG := {}

class FakeFig extends Node:
	var knoten := {}

func _pruef(ok: bool, text: String) -> void:
	print(("✓ " if ok else "✗ ") + text)
	if not ok: _fehler += 1

func _figur(clips: Array) -> Dictionary:
	var w := Node3D.new()
	add_child(w)
	var ap := AnimationPlayer.new()
	w.add_child(ap)
	var bib := AnimationLibrary.new()
	for c in clips:
		bib.add_animation(c, Animation.new())
	ap.add_animation_library("", bib)
	return {"wurzel": w, "ap": ap, "anim": "ruhe"}

func _ready() -> void:
	var haupt := FakeHaupt.new()
	var fig := FakeFig.new()
	add_child(haupt)
	add_child(fig)
	haupt.held = _figur(["stich", "ruhe"])
	var gfg := _figur(["treffer", "angriff", "ruhe"])
	fig.knoten["Gegner_5"] = {"fg": gfg}
	Spielzustand.held = {"pos": Vector2(0, 0), "waffe": "schwert"}
	Spielzustand.gegner = {5: {"pos": Vector2(3, 0), "art": "mooshocker", "tot": false}}
	var kampf = load("res://figuren/kampf.gd").new()
	add_child(kampf)
	kampf.starten(haupt, fig)

	# Wie aus Netz._zustand: JSON liefert die Ziel-ID als Float
	var json_id = JSON.parse_string('{"id": 5}').id
	_pruef(typeof(json_id) == TYPE_FLOAT and not Spielzustand.gegner.has(json_id), "Ausgangslage: JSON-ID ist Float (%s) und trifft den int-Schlüssel nicht" % str(json_id))
	Spielzustand.kampf = {"ziel_id": 5, "aktiv": true}
	# Eigener Angriff: „hieb“ mit der ID des Helden (Angreifer), dann „schaden“ am Gegner (JSON-Float)
	Spielzustand.kampf_ereignis.emit({"art": "hieb", "ziel_id": 1, "ich": true})
	Spielzustand.kampf_ereignis.emit({"art": "schaden", "ziel_id": json_id, "wert": 7, "pos": Vector2(3, 0), "ich": false})
	var jetzt := Time.get_ticks_msec()
	_pruef(String(haupt.held.get("ueber", "")) == "stich" and int(haupt.held.get("ueber_bis", 0)) > jetzt, "(3) Held spielt den Angriffsclip beim eigenen hieb: ueber = %s" % str(haupt.held.get("ueber", "")))
	_pruef(String(gfg.get("ueber", "")) == "treffer", "Gegner spielt den Treffer-Clip: %s" % str(gfg.get("ueber", "")))
	_pruef(absf(float(haupt.held.get("blick_ziel", 99.0)) - PI / 2.0) < 0.01 and int(haupt.held.get("blick_bis", 0)) > jetzt, "(1) Held dreht sich zum Gegner (+x): %.2f" % float(haupt.held.get("blick_ziel", 99.0)))
	_pruef(absf(float(gfg.get("blick_ziel", 99.0)) + PI / 2.0) < 0.01, "(2) Gegner dreht sich zum Helden (−x): %.2f" % float(gfg.get("blick_ziel", 99.0)))

	# Build 118 (Wüstenwind „zu schnell“): Schaden am Gegner allein (z. B. von Mitspielern) und der hieb des GEGNERS lassen den Helden NICHT angreifen
	haupt.held.erase("ueber"); gfg.erase("ueber"); gfg.erase("blick_ziel"); haupt.held.erase("blick_ziel")
	Spielzustand.kampf_ereignis.emit({"art": "schaden", "ziel_id": 5, "wert": 4, "pos": Vector2(3, 0), "ich": false})
	_pruef(String(haupt.held.get("ueber", "")) == "", "Schaden am Gegner ohne eigenen hieb: Held bleibt ruhig (%s)" % str(haupt.held.get("ueber", "")))
	gfg.erase("ueber")
	Spielzustand.kampf_ereignis.emit({"art": "hieb", "ziel_id": 5.0, "ich": false})
	_pruef(String(gfg.get("ueber", "")) == "angriff", "Gegner greift an (eigener hieb): Clip %s" % str(gfg.get("ueber", "")))
	_pruef(String(haupt.held.get("ueber", "")) == "", "hieb des Gegners: Held spielt KEINEN Angriff (%s)" % str(haupt.held.get("ueber", "")))
	_pruef(absf(float(gfg.get("blick_ziel", 99.0)) + PI / 2.0) < 0.01 and absf(float(haupt.held.get("blick_ziel", 99.0)) - PI / 2.0) < 0.01, "Angreifer und Held blicken einander an")
	# Server-Blick → rotation.y: Server-Winkel atan2(dy, dx); +y (Godot +z) = 90° → Drehung 0; +x = 0° → Drehung PI/2
	var e := [1, 0, "mooshocker", 0, 0.0, 0.0, PI / 2.0, 10, 10, 0, false, 0, 0]
	var d1: Dictionary = Netz._eintrag({}, Vector2.ZERO, e, 0.0, true)
	e[6] = 0.0
	var d2: Dictionary = Netz._eintrag({}, Vector2.ZERO, e, 0.0, true)
	e[6] = PI
	var d3: Dictionary = Netz._eintrag({}, Vector2.ZERO, e, 0.0, true)
	_pruef(absf(float(d1.get("blick_rot", 99.0))) < 0.01 and absf(float(d2.get("blick_rot", 99.0)) - PI / 2.0) < 0.01 and absf(float(d3.get("blick_rot", 99.0)) + PI / 2.0) < 0.01, "(4) Server-Blick → rotation.y: 90°→%.2f, 0°→%.2f, 180°→%.2f" % [float(d1.get("blick_rot", 99.0)), float(d2.get("blick_rot", 99.0)), float(d3.get("blick_rot", 99.0))])

	print("Ergebnis: %d Fehler" % _fehler)
	get_tree().quit(1 if _fehler else 0)
