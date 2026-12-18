extends Node
## Test (godot --headless --path godot res://ci/effekt_szene_test.tscn): Effekt-Baustein „szene“ (Nutzer 18.12., Build 2.2).
## Erlaubte Szene (Partikel, Licht, Animation) spielt am Ort mit Größe und Farbe und verschwindet nach der Dauer. Szene mit Skript wird abgelehnt –
## ihr Code läuft nie (Apple 2.5.2). Ordner außerhalb von effekte.szene_ordner: abgelehnt. Fehlende Szene: nichts, kein Fehler.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var D: Dictionary = (Werte._daten() as Dictionary).duplicate(true)
	D["effekte"]["szene_ordner"] = ["res://ci/daten/fx/"]
	Werte.setzen(D)
	var haupt := Node3D.new()
	haupt.set_script(load("res://ci/spezial_haupt.gd"))
	add_child(haupt)
	var E = load("res://figuren/effekte.gd").new()
	add_child(E)
	E.haupt = haupt
	Engine.remove_meta("boese_lief") if Engine.has_meta("boese_lief") else null
	_pruef(E.szene_erlaubt("res://ci/daten/fx/probe_funken.tscn"), "Szene ohne Skript im erlaubten Ordner: erlaubt")
	_pruef(not E.szene_erlaubt("res://ci/daten/fx/probe_skript.tscn"), "Szene mit Skript: abgelehnt")
	_pruef(not E.szene_erlaubt("res://hud/hud.tscn"), "Szene außerhalb von effekte.szene_ordner: abgelehnt")
	_pruef(not E.szene_erlaubt("res://ci/daten/fx/gibtsnicht.tscn"), "fehlende Szene (Paket noch nicht da): abgelehnt, kein Absturz")
	_pruef(not E.szene_erlaubt("res://ci/daten/fx/../fx/probe_funken.tscn"), "Pfad mit „..“: abgelehnt")
	_pruef(E.szene_spielen(Vector3.ZERO, {"szene": "res://ci/daten/fx/probe_skript.tscn"}, Color.RED) == null and not Engine.has_meta("boese_lief"), "abgelehnte Szene wird nie geladen, ihr Skript läuft nicht")
	var w: Node3D = E.szene_spielen(Vector3(3, 1, 4), {"szene": "res://ci/daten/fx/probe_funken.tscn", "groesse": 2.0, "dauer": 0.4}, Color("#4aa8ff"))
	_pruef(w != null and w.position.is_equal_approx(Vector3(3, 1, 4)) and w.scale.is_equal_approx(Vector3(2, 2, 2)), "spielt am Ort und in der Größe")
	var fu: CPUParticles3D = w.get_node("Funken")
	var li: OmniLight3D = w.get_node("Licht")
	var an: AnimationPlayer = w.get_node("Anim")
	_pruef(fu.emitting and fu.color.is_equal_approx(Color("#4aa8ff")) and li.light_color.is_equal_approx(Color("#4aa8ff")), "Partikel laufen, Farbe auf Partikel und Licht")
	_pruef(an.is_playing() and an.current_animation == "los", "Animation läuft (erste bzw. autoplay)")
	await get_tree().create_timer(0.6).timeout
	_pruef(not is_instance_valid(w), "nach der Dauer weggeräumt")
	# über ein Rezept-Teil (ort quelle)
	E._teil({"art": "szene", "szene": "res://ci/daten/fx/probe_funken.tscn", "ort": "quelle", "hoehe": 1.5, "dauer": 0.3}, {"quelle": Vector3(1, 0, 2)}, "normal")
	await get_tree().process_frame
	var neu: Array = haupt.find_children("EffektSzene*", "", false, false)
	_pruef(neu.size() >= 1 and (neu[-1] as Node3D).position.is_equal_approx(Vector3(1, 1.5, 2)), "Rezept-Teil {art:szene, ort:quelle, hoehe} spielt an der Stelle ab")
	Werte.setzen(null)
	print("EFFEKT_SZENE: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
