extends Node
## Test (godot --headless --path godot res://ci/abdunkeln_test.tscn): Fenster mit abgedunkeltem Hintergrund (Admin-Menü u. a., 17.12.)
## Wischen in der Liste schließt NICHT; ein Tipp neben dem Fenster schließt; kein Fensterteil deckt den ganzen Bildschirm ab
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _knopf(host: Control, p: Vector2, an: bool) -> void:
	var e := InputEventMouseButton.new(); e.button_index = MOUSE_BUTTON_LEFT; e.pressed = an; e.position = p; e.global_position = p
	host.gui_input.emit(e)

func _ready() -> void:
	var host := Control.new()
	host.size = Vector2(1000, 500)
	add_child(host)
	var zu := [0]
	RTafel.abdunkeln(host, Color(0, 0, 0, 0.5), func(): zu[0] += 1)
	var tafel := Panel.new()
	tafel.position = Vector2(300, 100); tafel.size = Vector2(400, 300)
	host.add_child(tafel)
	_knopf(host, Vector2(350, 200), true); _knopf(host, Vector2(350, 120), false)
	_pruef(zu[0] == 0, "Wischen in der Liste (über dem Fenster): bleibt offen")
	_knopf(host, Vector2(350, 200), true); _knopf(host, Vector2(350, 202), false)
	_pruef(zu[0] == 0, "Tipp auf das Fenster: bleibt offen")
	_knopf(host, Vector2(100, 200), true); _knopf(host, Vector2(100, 120), false)
	_pruef(zu[0] == 0, "Ziehen neben dem Fenster: bleibt offen")
	_knopf(host, Vector2(100, 200), true); _knopf(host, Vector2(102, 201), false)
	_pruef(zu[0] == 1, "Tipp neben dem Fenster: schließt")
	# alle Fenster mit Abdunklung: kein Fensterteil über den ganzen Bildschirm (sonst schlösse ein Tipp daneben nie)
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	hud.size = Vector2(2532, 1170)
	add_child(hud)
	for n in ["admin", "werte", "skillbuch", "sammelbuch", "untersuchen", "jagd", "kontor", "grotte"]:
		var w: Control = load("res://hud/fenster_%s.gd" % n).new()
		w.size = hud.size
		hud.add_child(w)
		await get_tree().process_frame
		var ganz := false
		for c in w.get_children():
			if c is Control and not c.has_meta("abdunkler") and (c as Control).visible and (c as Control).get_global_rect().size.x >= hud.size.x * 0.98 and (c as Control).get_global_rect().size.y >= hud.size.y * 0.98:
				ganz = true
		_pruef(not ganz and RTafel.ueber_fenster(w, Vector2(3, 3)) == false, "%s: Ecke oben links ist Hintergrund" % n)
		w.queue_free()
	print("ABDUNKELN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
