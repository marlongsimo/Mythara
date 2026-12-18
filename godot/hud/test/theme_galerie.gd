extends SceneTree
## Galerie des zentralen Themes (alle Varianten und Zustände), nur mit hud/riftmere.tres. godot -s res://hud/test/theme_galerie.gd -- <aus.png>
func _initialize() -> void:
	call_deferred("_los")
func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	root.size = Vector2i(2532, 1170)
	root.content_scale_size = Vector2i(2532, 1170)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	var bg := ColorRect.new()
	bg.color = Color("5a8a3a")
	bg.size = Vector2(2532, 1170)
	root.add_child(bg)
	var c := Control.new()
	c.theme = Riftmere.theme()
	root.add_child(c)
	# 1 Bildpunkt = 1 Bildschirmpunkt bei 2532×1170 (Maßstab 3 × 393 = 1179 ≈ 1170)
	var s := 1170.0 / 1179.0
	c.scale = Vector2(s, s)
	var f := Panel.new()
	f.theme_type_variation = "Fenster"
	f.position = Vector2(40, 20)
	f.size = Vector2(615, 786)
	c.add_child(f)
	var t := Label.new()
	t.theme_type_variation = "Titel"
	t.text = "Rucksack"
	t.position = Vector2(110, 80)
	c.add_child(t)
	var z := Label.new()
	z.theme_type_variation = "Zaehlertext"
	z.text = "4 / 24"
	z.position = Vector2(400, 84)
	c.add_child(z)
	var x := Button.new()
	x.theme_type_variation = "Schliessen"
	x.text = "✕"
	x.position = Vector2(500, 70)
	x.size = Vector2(87, 87)
	c.add_child(x)
	for i in 16:
		var b := Button.new()
		b.theme_type_variation = "Ifeld"
		b.position = Vector2(100 + (i % 4) * 117, 190 + (i / 4) * 100)
		b.size = Vector2(106, 90)
		if i == 1:
			b.disabled = true
		c.add_child(b)
	# Chat
	var cr := Panel.new()
	cr.theme_type_variation = "ChatRahmen"
	cr.position = Vector2(760, 20)
	cr.size = Vector2(924, 390)
	c.add_child(cr)
	var li := Panel.new()
	li.theme_type_variation = "ChatListe"
	li.position = Vector2(776, 84)
	li.size = Vector2(864, 195)
	c.add_child(li)
	var namen := ["Alle", "Öffentlich", "Gruppe", "System"]
	for i in 4:
		var rb := Button.new()
		rb.theme_type_variation = "ReiterAn" if i == 0 else "Reiter"
		rb.text = namen[i]
		rb.position = Vector2(776 + i * 205, 36)
		rb.size = Vector2(201, 66)
		c.add_child(rb)
	var e := LineEdit.new()
	e.theme_type_variation = "Eingabe"
	e.placeholder_text = "Nachricht eingeben …"
	e.position = Vector2(960, 300)
	e.size = Vector2(594, 87)
	c.add_child(e)
	var ek := Button.new()
	ek.theme_type_variation = "EingabeKnopf"
	ek.text = "➤"
	ek.position = Vector2(1560, 300)
	ek.size = Vector2(81, 87)
	c.add_child(ek)
	var sa := Panel.new()
	sa.theme_type_variation = "Saeule"
	sa.position = Vector2(1800, 20)
	sa.size = Vector2(174, 561)
	c.add_child(sa)
	var ka := Panel.new()
	ka.theme_type_variation = "Kampfart"
	ka.position = Vector2(2000, 20)
	ka.size = Vector2(295, 113)
	c.add_child(ka)
	var ka_l := Label.new()
	ka_l.text = "SOLO"
	ka_l.position = Vector2(2100, 50)
	c.add_child(ka_l)
	for i in 5:
		await process_frame
	root.get_texture().get_image().save_png(a[0])
	print("gespeichert ", a[0])
	quit()
