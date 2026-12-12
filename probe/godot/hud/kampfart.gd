extends Control
## Anzeige der Kampfzone unter der Minikarte: sechseckiges Band mit Goldrand (wie #ez-kampfart in index.html).
## einzel = blau („Solo“), mehr = rot („Multi“), sicher = grün. Besitzer: HUD.
var art := "einzel"

func setze(a: String) -> void:
	art = a
	queue_redraw()

func _hex(inset: float, spitze: float) -> PackedVector2Array:
	var w := size.x
	var h := size.y
	return PackedVector2Array([Vector2(inset, h * 0.5), Vector2(inset + spitze, inset), Vector2(w - inset - spitze, inset), Vector2(w - inset, h * 0.5), Vector2(w - inset - spitze, h - inset), Vector2(inset + spitze, h - inset)])

func _draw() -> void:
	# 3D-Live-Spiel: dunkles, abgerundetes Band mit Goldrand; Text hellblau (Solo), hellrot (Multi)
	var rand := Color("b08a3c")   # index.html #ez-kampfart: Goldrand, Text #f0d48a (mehr: #ffb08a/#d0603a, sicher: #bfe6b0/#5d8a4a)
	var farbe := Color("f0d48a")
	if art == "mehr":
		rand = Color("d0603a")
		farbe = Color("ffb08a")
	elif art == "sicher":
		rand = Color("5d8a4a")
		farbe = Color("bfe6b0")
	var r := Rect2(Vector2.ZERO, size)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.075, 0.055, 0.035, 0.78)
	sb.border_color = rand
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	draw_style_box(sb, r)
	var text := Tx.t("Multi") if art == "mehr" else (Tx.t("Sicher") if art == "sicher" else Tx.t("Solo"))
	var f: Font = Stil.schrift_titel()
	var txt := text.to_upper()
	var tb := f.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x
	var x0 := (size.x - (18.0 + 8.0 + tb)) * 0.5
	var ic := Svg.tex(art if art in ["mehr", "sicher"] else "einzel", 18, Color("f6dd92"))
	draw_texture_rect(ic, Rect2(x0, (size.y - 18.0) * 0.5, 18, 18), false)
	draw_string(f, Vector2(x0 + 26.0, size.y * 0.5 + 5.5), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, farbe)
