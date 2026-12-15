extends Node
## Kampfkanal (Paket 2): spezial, halt, richtung + Spezialstand – live gegen den Server mit FRISCHEM Testkonto (am Ende gelöscht).
## Start: godot --headless --path . res://netz/test/kampfkanal_test.tscn -- --server=ws://localhost:8788/r1   (relais.mjs läuft)
var _name := "GT" + str(randi() % 900000 + 100000)
var _pw := "t-" + str(randi()) + "-" + str(randi())
var _fehler := 0

func _pruef(ok: bool, text: String) -> void:
	print(("✓ " if ok else "✗ ") + text)
	if not ok: _fehler += 1

func _warte(bed: Callable, s: float) -> bool:
	var t := 0.0
	while not bed.call() and t < s:
		await get_tree().process_frame
		t += get_process_delta_time()
	return bed.call()

func _ready() -> void:
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel")
	await get_tree().create_timer(1.5).timeout
	var sp: Dictionary = Spielzustand.held.get("spezial", {})
	_pruef(sp.has("energie") and sp.has("markiert") and sp.has("kann"), "held.spezial = %s" % str(sp))
	Netz.spezial(true)
	await get_tree().create_timer(1.0).timeout
	_pruef(Spielzustand.verbindung == "im_spiel", "spezial(true): Server nimmt es an (Verbindung bleibt), markiert = %s kann = %s" % [str(Spielzustand.held.get("spezial", {}).get("markiert")), str(Spielzustand.held.get("spezial", {}).get("kann"))])
	Netz.spezial(false)
	await get_tree().create_timer(1.0).timeout
	_pruef(not Spielzustand.held.get("spezial", {}).get("markiert", true), "spezial(false): nicht markiert")
	# richtung: der Held läuft in die Richtung, halt hält ihn an
	var start: Vector2 = Spielzustand.held.pos
	Netz.richtung(1.0, 0.0)
	await _warte(func(): return Spielzustand.held.pos.distance_to(start) > 1.5, 6.0)
	var d: float = Spielzustand.held.pos.distance_to(start)
	print("nach richtung(1,0): %s → %s" % [str(start), str(Spielzustand.held.pos)])
	_pruef(d > 1.5, "richtung(1,0): Held läuft (%.1f Felder)" % d)
	Netz.richtung(0.0, 0.0)
	Netz.halt()
	await get_tree().create_timer(1.5).timeout
	var p1: Vector2 = Spielzustand.held.pos
	await get_tree().create_timer(1.5).timeout
	_pruef(Spielzustand.held.pos.distance_to(p1) < 0.3, "halt: Held steht (bewegt sich %.2f)" % Spielzustand.held.pos.distance_to(p1))
	# gehe_zu, dann halt: stoppt unterwegs
	Netz.gehe_zu(Spielzustand.held.pos + Vector2(10, 0))
	await get_tree().create_timer(0.8).timeout
	Netz.halt()
	await get_tree().create_timer(1.2).timeout
	var p2: Vector2 = Spielzustand.held.pos
	await get_tree().create_timer(1.2).timeout
	_pruef(Spielzustand.held.pos.distance_to(p2) < 0.3 and p2.distance_to(p1) < 9.0, "halt unterwegs: Held bleibt stehen (%.1f von 10 Feldern gelaufen)" % p2.distance_to(p1))
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	_ende()

func _ende() -> void:
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
