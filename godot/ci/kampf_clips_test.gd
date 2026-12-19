extends SceneTree
# godot --headless --path godot -s ci/kampf_clips_test.gd
var fehler := 0

class Probe extends Node:
	var aufrufe: Array = []
	func ausloesen(gruppe, name, ctx):
		aufrufe.append([gruppe, name, ctx.t])


func _initialize() -> void:
	call_deferred("_test")

func _pruefe(ok: bool, text: String) -> void:
	if not ok:
		fehler += 1
		push_error(text)

func _test() -> void:
	var kampf = load("res://figuren/kampf.gd").new()
	var haupt = load("res://skripte/main.gd").new()
	var ap := AnimationPlayer.new()
	var lib := AnimationLibrary.new()
	for name in ["stich", "ruhe"]:
		lib.add_animation(name, Animation.new())
	ap.add_animation_library("", lib)
	var probe := Probe.new()
	kampf.effekte = probe
	var ort := Node3D.new()
	root.add_child(ort)
	var fg := {"wurzel": ort, "ap": ap, "anim": "", "art": "held"}
	_pruefe(kampf.bild_gueltig(kampf.bild), "Basis")
	kampf.bild.erase("clips")
	_pruefe(kampf.bild_gueltig(kampf.bild), "Ältere Datei")
	kampf._bewegung(fg, "stich", 0.6, 1.0, "held")
	_pruefe(fg.ueber == "stich" and fg.ueber_tempo == 1.0, "Ohne Überschreibung")
	for falsch in [{"blende": -1}, {"blende": 1.1}, {"effekt": ""}, {"effekt": 2}, {"tempo": 0}, {"dauer": -1}, {"alias": [42]}, {"kontakt": 1.0, "dauer": 0.5}, {"unbekannt": true}]:
		kampf.bild.clips = {"held": {"stich": falsch}}
		_pruefe(not kampf.bild_gueltig(kampf.bild), str(falsch))
	Werte.setzen({"kampf": {"kontakt_ziel": 0.5}})
	for rolle in ["held", "spieler", "gegner"]:
		fg.art = "wolf" if rolle == "gegner" else "held"
		kampf.bild.clips = {rolle: {"fehlend": {"alias": ["nicht_da", "stich"], "dauer": 1.0, "tempo": 2.0, "kontakt": 0.4, "blende": 0.08, "effekt": "funken"}}}
		_pruefe(kampf.bild_gueltig(kampf.bild), rolle)
		var start := Time.get_ticks_msec()
		var t: float = kampf._bewegung(fg, "fehlend", 0.6, 1.0, rolle)
		_pruefe(is_equal_approx(t, 0.2) and fg.ueber == "stich", "Kontakt und Alias " + rolle)
		_pruefe(is_equal_approx(fg.ueber_blende, 0.08) and probe.aufrufe.back() == ["clip", "funken", 0.2], "Blende und Effektzeit")
		_pruefe(fg.ueber_bis >= start + 500 and fg.ueber_bis <= Time.get_ticks_msec() + 500, "Dauer")
		haupt._anim(fg, fg.ueber)
		_pruefe(ap.speed_scale == 2.0, "Abspieltempo " + rolle)
		kampf.bild.clips[rolle].fehlend.erase("tempo")
		kampf._bewegung(fg, "fehlend", 0.6, 1.0, rolle)
		_pruefe(is_equal_approx(fg.ueber_tempo, 0.8), "Kontakt-Automatik")
		haupt._anim(fg, "ruhe")
		_pruefe(ap.speed_scale == 1.0, "Ruhetempo")
	Werte.setzen(null)
	probe.free()
	ort.free()
	ap.free()
	haupt.free()
	kampf.free()
	print("KAMPF_CLIPS: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
