extends Node
## Headless-Test Godot-Netz gegen einen Spielserver (lokal: netz/test/supabase_attrappe.mjs + realtime-Server mit SPIELTAKT=an).
## Start: GT_NAME=<Benutzername> GT_PW=<Passwort> godot --headless --path . res://netz/test/netz_test.tscn -- --server=ws://localhost:8787 [--puffer=0.15]
## Zugangsdaten nur aus der Umgebung (nie in Dateien). Ablauf: anmelden → Welt betreten → mehrere Wege laufen → Messwerte als JSON.

const WEGE := [Vector2(60, 40), Vector2(48, 46), Vector2(70, 30), Vector2(50, 40)]
var _t := 0.0
var _schritt := 0
var _start := -1.0
var _fehler := 0
var _fertig := false

func _ready() -> void:
	Engine.max_fps = 60
	Spielzustand.verbindung_geaendert.connect(func(v): print("verbindung: ", v))
	Spielzustand.meldung_neu.connect(func(m): print("meldung: ", m))
	await Netz.anmelden(OS.get_environment("GT_NAME"), OS.get_environment("GT_PW"))
	if Spielzustand.verbindung != "angemeldet":
		_ende(1); return
	print("konto: ", Spielzustand.konto)
	Netz.beitreten()

func _process(dt: float) -> void:
	if _fertig:
		return
	_t += dt
	if _t > 90.0:
		print("Zeitüberschreitung"); _ende(1); return
	if Spielzustand.verbindung != "im_spiel" or Spielzustand.held.is_empty():
		return
	if _start < 0.0:
		_start = _t
		print("im Spiel: held ", Spielzustand.held.pos, " gegner ", Spielzustand.gegner.size())
	var seit := _t - _start
	if _schritt < WEGE.size() and seit > 1.0 + _schritt * 8.0:
		print("gehe_zu ", WEGE[_schritt], " (held ", Spielzustand.held.pos, ")")
		Netz.gehe_zu(WEGE[_schritt]); _schritt += 1
	if seit > 1.0 + WEGE.size() * 8.0 + 2.0:
		var b := Netz.messung.bericht()
		print("MESSUNG ", JSON.stringify(b))
		print(Netz.messung.text())
		var ziel: Vector2 = WEGE[-1]
		if Spielzustand.held.pos.distance_to(ziel) > 1.0: print("✗ Held nicht am Ziel: ", Spielzustand.held.pos); _fehler += 1
		else: print("✓ Held am Ziel ", Spielzustand.held.pos)
		if b.ticks_fehlend > 0: print("✗ Ticks fehlen"); _fehler += 1
		if b.rueckstand_max > 2.0: print("✗ Rückstand beim neuen Feld zu groß"); _fehler += 1
		# der Puffer des Webs (1,25 Ticks) fängt bis 125 ms Verspätung ab: bis dahin darf der Held nie mitten im Weg stehen
		if b.stocken > 0 and Netz._jitter_ms <= 120.0 and Netz.darstell_puffer < 0.0: print("✗ Held stockt beim Laufen"); _fehler += 1
		_ende(_fehler)

func _ende(code: int) -> void:
	_fertig = true
	Netz.abmelden()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(code)
