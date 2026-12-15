extends Node
## Test (godot --headless --path godot res://ci/laufen_zucken_test.tscn): kein Zucken beim Laufen (Build 106).
## Rennen/Gehen mit Abstand (Hysterese); eine kurze Laufpause (verspätetes Netzpaket) zeigt nicht sofort die Ruhehaltung.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok:
		fehler += 1

func _ap() -> AnimationPlayer:
	var ap := AnimationPlayer.new()
	var lib := AnimationLibrary.new()
	for n in ["gehen", "laufen", "ruhe"]:
		lib.add_animation(n, Animation.new())
	ap.add_animation_library("", lib)
	add_child(ap)
	return ap

func _ready() -> void:
	var fig = load("res://figuren/figuren.gd").new()
	var held := {"ap": _ap()}
	_pruef(fig._bewegungsclip(held, 2.0, "laufen") == "gehen", "Gehen (2 Felder/s) spielt Gehen")
	_pruef(fig._bewegungsclip(held, 3.0, "laufen") == "gehen", "3,0 aus dem Gehen heraus bleibt Gehen")
	_pruef(fig._bewegungsclip(held, 4.0, "laufen") == "laufen", "Sprint (4 Felder/s) spielt Laufen")
	_pruef(fig._bewegungsclip(held, 2.7, "laufen") == "laufen", "kurzer Einbruch auf 2,7 beim Sprint bleibt Laufen")
	_pruef(fig._bewegungsclip(held, 2.0, "laufen") == "gehen", "zurück auf 2 Felder/s: Gehen")
	_pruef(not fig._geht(held, false), "steht von Anfang an: Ruhe")
	_pruef(fig._geht(held, true), "läuft: Bewegung")
	_pruef(fig._geht(held, false), "kurze Pause (verspätetes Paket): weiter Bewegung, keine Ruhehaltung")
	await get_tree().create_timer(0.1).timeout
	_pruef(fig._geht(held, true), "Paket kommt nach 0,1 s: Bewegung ohne Unterbrechung")
	_pruef(fig._geht(held, false), "wieder Pause")
	await get_tree().create_timer(0.35).timeout
	_pruef(not fig._geht(held, false), "echter Halt (über 0,25 s): Ruhe")
	fig.free()
	print("LAUFEN_ZUCKEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
