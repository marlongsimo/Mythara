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
	var sp := 12.0
	draw_colored_polygon(_hex(0, sp + 2.0), Color("c99a3c"))
	var cols: Array = [Color("173c6e"), Color("08172f"), Color("12305a")]
	var farbe := Color("dcecff")
	if art == "mehr":
		cols = [Color("5e1c12"), Color("2a0b07"), Color("4a140c")]
		farbe = Color("ffe2b0")
	elif art == "sicher":
		cols = [Color("2e4a22"), Color("0f1a0b"), Color("26401c")]
		farbe = Color("dff2cf")
	var innen := _hex(2.5, sp)
	var vc := PackedColorArray()
	for p in innen:
		var t := clampf(p.y / size.y, 0.0, 1.0)
		vc.append((cols[0] as Color).lerp(cols[1], t * 2.0) if t < 0.5 else (cols[1] as Color).lerp(cols[2], (t - 0.5) * 2.0))
	draw_polygon(innen, vc)
	var text := Tx.t("Multi") if art == "mehr" else (Tx.t("Sicher") if art == "sicher" else Tx.t("Solo"))
	var f: Font = Stil.schrift_titel()
	var txt := text.to_upper()
	var tb := f.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
	var x0 := (size.x - (14.0 + 5.0 + tb)) * 0.5
	var ic := Svg.tex(art if art in ["mehr", "sicher"] else "einzel", 14, Color("f6dd92"))
	draw_texture_rect(ic, Rect2(x0, (size.y - 14.0) * 0.5, 14, 14), false)
	draw_string_outline(f, Vector2(x0 + 19.0, size.y * 0.5 + 4.5), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, 3, Color(0, 0, 0, 0.8))
	draw_string(f, Vector2(x0 + 19.0, size.y * 0.5 + 4.5), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, farbe)
