extends Node
## (1) Gehen nutzt den Geh-Clip, Rennen den Lauf-Clip; (2) Inaktivität: 5 Minuten zählen auch im Hintergrund (Wanduhr), Rückkehr nach >5 Min meldet ab, im Hintergrund keine Stellen-Lebenszeichen mehr;
## (3) Trefferzahlen: die Figur zur Ziel-ID wird nur mit Ganzzahl gefunden („Gegner_12“, nicht „Gegner_12.0“). Ohne Server und ohne gebaute Modelle.
var _fehler := 0

func _pruef(ok: bool, text: String) -> void:
	print(("✓ " if ok else "✗ ") + text)
	if not ok: _fehler += 1

func _ap(clips: Array) -> AnimationPlayer:
	var ap := AnimationPlayer.new()
	add_child(ap)
	var bib := AnimationLibrary.new()
	for c in clips: bib.add_animation(c, Animation.new())
	ap.add_animation_library("", bib)
	return ap

func _ready() -> void:
	# (1) Gehen / Laufen
	var fig = load("res://figuren/figuren.gd").new()
	var held := {"ap": _ap(["gehen", "laufen", "ruhe"])}
	_pruef(fig._bewegungsclip(held, 2.0, "laufen") == "gehen", "Gehen (2 Felder/s) spielt den Geh-Clip")
	_pruef(fig._bewegungsclip(held, 4.2, "laufen") == "laufen", "Rennen (4 Felder/s) spielt den Lauf-Clip")
	_pruef(fig._bewegungsclip({"ap": _ap(["laufen"])}, 2.0, "laufen") == "laufen", "ohne Geh-Clip bleibt Laufen")
	_pruef(fig._bewegungsclip(held, 2.0, "gehen") == "gehen" and fig._bewegungsclip(held, 2.0, "ruhe") == "ruhe", "Gegner/NPC (anderer Standard) unverändert")

	# (2) Inaktivität
	Netz._soll_verbunden = true
	Netz._ich = {"id": 1}
	Netz._ws = null
	Netz._aktiv_zuletzt = Time.get_ticks_msec()
	_pruef(Netz._untaetig_ms() < 1000.0, "frische Eingabe: untätig ≈ 0 ms")
	Netz._aktiv_wall -= 6 * 60.0   # nur die Wanduhr ist 6 Minuten weiter (Handy schlief, Spieluhr stand)
	_pruef(Netz._untaetig_ms() >= Netz.UNTAETIG_MS, "Wanduhr 6 Minuten weiter → untätig (%d s)" % int(Netz._untaetig_ms() / 1000.0))
	Netz._hintergrund_seit = Time.get_ticks_msec() - 1000
	Netz._vordergrund()   # Zurückkehren nach > 5 Minuten
	_pruef(String(Spielzustand.abmelde_grund.get("grund", "")) == "ruhe" and not Netz._soll_verbunden, "Zurückkehren nach > 5 Min: abgemeldet, Grund ruhe, Verbindung gewollt = aus")
	_pruef("untätig" in String(Spielzustand.meldung.get("text", "")), "Meldung wie im Web: %s" % String(Spielzustand.meldung.get("text", "")).left(60))
	# kurz weg: nicht abmelden
	Spielzustand.abmelde_grund = {}
	Netz._soll_verbunden = true
	Netz._ich = {"id": 1}
	Netz._aktiv_zuletzt = Time.get_ticks_msec()
	Netz._aktiv_wall = Time.get_unix_time_from_system()
	Netz._hintergrund_seit = Time.get_ticks_msec() - 1000
	Netz._vordergrund()
	_pruef(Spielzustand.abmelde_grund.is_empty() and Netz._soll_verbunden, "kurz weg (< 5 Min): bleibt im Spiel")
	# Im Hintergrund keine 2-s-Lebenszeichen der Stelle
	Spielzustand.held = {"pos": Vector2(3, 3), "anim": "ruhe"}
	var alt_t := Time.get_ticks_msec() - 5000
	Netz._pos_gesendet = {"x": 3.0, "y": 3.0, "t": alt_t, "l": 0, "w": ""}
	Netz._hintergrund_seit = Time.get_ticks_msec()
	Netz._pos_melden()
	_pruef(int(Netz._pos_gesendet.t) == alt_t, "im Hintergrund: kein Stellen-Lebenszeichen (der Server kann nach 5½ Min selbst abmelden)")
	Netz._hintergrund_seit = -1
	Netz._pos_melden()
	_pruef(int(Netz._pos_gesendet.t) > alt_t, "im Vordergrund: Lebenszeichen alle 2 s wie bisher")
	Netz._soll_verbunden = false
	Netz._ich = {}
	Spielzustand.held = {}

	# (3) Trefferzahlen
	var ok = load("res://hud/ueberkopf.gd")
	var uk: Control = ok.new()
	add_child(uk)
	var g := Node3D.new()
	g.name = "Gegner_12"
	add_child(g)
	_pruef(uk._figur(12) != null, "Trefferzahl: Figur zur Ganzzahl-ID 12 gefunden")
	uk._knoten.clear()
	_pruef(uk._figur(12.0) == null, "(Ursache des Fehlers) mit Float-ID 12.0 wird 'Gegner_12.0' gesucht und nichts gefunden")

	print("Ergebnis: %d Fehler" % _fehler)
	get_tree().quit(1 if _fehler else 0)
