extends Node
## Godot --headless --path godot res://ci/flugbahnen_test.tscn
## Optional -- --mit-modellen erzwingt echte Modelle aus dem Inhaltspaket.
const Flug := preload("res://skripte/flugbahnen.gd")
var gelaende_obj = self
var fehler := 0

func steh_hoehe(_x, _y) -> float:
	return 0.0

func pruefen(ok: bool, text: String) -> void:
	if not ok:
		fehler += 1
		push_error(text)

func _ready() -> void:
	var g := preload("res://skripte/geschosse.gd").new()
	add_child(g)
	g.starten(self)
	var echt := "--mit-modellen" in OS.get_cmdline_user_args()
	var pfade := {}
	Spielzustand.held = {"id": 8, "pos": Vector2(8, 0), "lp": 100}
	Spielzustand.spieler[9] = {"pos": Vector2(0, 8)}
	Spielzustand.gegner[11] = {"pos": Vector2(0, -8)}
	var hieb := {"art": "hieb", "ziel_id": 7, "ziel": 8.0}
	for art in g.regeln.gegner:
		var r: Dictionary = g.regeln.gegner[art]
		pfade[r.szene] = true
		Spielzustand.gegner[7] = {"art": art, "pos": Vector2.ZERO}
		Spielzustand.kampf_ereignis.emit(hieb)
		pruefen(g.fluege.size() == 1, art)
		if g.fluege.is_empty(): continue
		var d: Dictionary = g.fluege[0]
		g.aktualisieren(r.bei * 0.5)
		pruefen(d.w == null, "Auslösezeit")
		g.aktualisieren(r.bei * 0.5 + d.dauer * 0.5)
		pruefen(d.w.position.is_equal_approx((d.von + d.bis) * 0.5 + d.versatz), "Scheitel")
		if echt:
			pruefen(d.w.scene_file_path == r.szene, "Modell " + art)
			pruefen(d.w.basis.z.normalized().is_equal_approx((d.bis - d.von).normalized()), "Ausrichtung")
		g.aktualisieren(5.0)
		pruefen(g.fluege.is_empty(), "Lebenszeit")
	pruefen(pfade.size() == 12, "Zwölf Geschossmodelle")
	pruefen(Flug.gueltig({"szene": "res://effekte/geschoss.glb"}), "Direktes Modell")
	for r in [{"szene": "res://effekte/angriff.gd"}, {"tempo": 0}, {"drift": INF}, {"szene": "res://effekte/../test.tscn"}, {"bei": "0"}, {"lebenszeit": 100}]:
		pruefen(not Flug.gueltig(r), "Ungültige Regel")
	g.regeln.gegner.test = {"szene": "res://effekte/fehlt.tscn", "tempo": 1.0, "lebenszeit": 0.4}
	Spielzustand.gegner[7].art = "test"
	for id in [null, 999, 1.5, "8"]:
		g._hieb({"art":"hieb", "ziel_id":7, "ziel":id})
	g._hieb({"art":"hieb", "ziel_id":8, "ziel":7})
	pruefen(g.fluege.is_empty(), "Fehlendes Ziel oder Heldenschuss")
	for id in [9, 11]:
		g._hieb({"art":"hieb", "ziel_id":7, "ziel":id})
		g.aktualisieren(0.2)
		pruefen(g.fluege[0].w.has_node("dreh"), "Ersatzmodell")
		pruefen(g.fluege[0].w.position.is_equal_approx(Vector3(0, 1.05, 4 if id == 9 else -4)), "Gerade")
		g.aktualisieren(0.21)
		pruefen(g.fluege.is_empty(), "Höchstdauer")
	Spielzustand.geschosse[5] = {"art":"pfeil", "pos":Vector2.ZERO}
	g.aktualisieren(0.1)
	Spielzustand.geschosse[5].pos = Vector2(0, 1)
	g.aktualisieren(0.1)
	pruefen(g.da[5].w.basis.x.normalized().is_equal_approx(Vector3.BACK), "Serverpfeil")
	pruefen(Spielzustand.held.lp == 100, "Keine Schadensänderung")
	print("Flugbahnen Fehler: ", fehler)
	get_tree().quit(fehler)
