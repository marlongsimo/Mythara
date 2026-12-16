extends Node
## Test (godot --headless --path godot res://ci/salon_pose_test.tscn): Nias Salon – die Vorschaufiguren (Porträt und ganze Figur) stehen über
## mehrere Sekunden in der Ruhe-Pose und werden bei Spieltakten (held_geaendert ohne neues Aussehen, zweimal je Sekunde) NICHT neu gebaut.
## Jedes sichtbare Bild wird geprüft: kein Skelett darf in der Ruhelage (T-Pose) stehen. Erst eine echte Änderung des Aussehens baut neu.

var _fehler := 0

func _pruef(ok: bool, was: String) -> void:
	print(("OK    " if ok else "FEHLER ") + was)
	if not ok:
		_fehler += 1

func _vorschauen(n: Node, aus: Array) -> Array:
	for k in n.get_children():
		if k is HeldVorschau:
			aus.append(k)
		_vorschauen(k, aus)
	return aus

func _skelett(n: Node) -> Skeleton3D:
	if n is Skeleton3D:
		return n
	for k in n.get_children():
		var s := _skelett(k)
		if s != null:
			return s
	return null

## Breite der gezeichneten Figur im Vorschaubild (Anteil der Bildbreite mit deckenden Bildpunkten): T-Pose = Arme ausgestreckt = viel breiter
func _breite(v: HeldVorschau) -> float:
	var vp: SubViewport = null
	for k in v.get_children():
		if k is SubViewport:
			vp = k
	if vp == null:
		return 0.0
	var img := vp.get_texture().get_image()
	if img == null or img.is_empty():
		return 0.0
	var w := img.get_width()
	var h := img.get_height()
	var links := w
	var rechts := -1
	for y in range(0, h, 4):
		for x in range(0, w, 2):
			if img.get_pixel(x, y).a > 0.5:
				links = mini(links, x)
				rechts = maxi(rechts, x)
	return 0.0 if rechts < 0 else float(rechts - links) / float(w)

## Abstand der aktuellen Pose von der Ruhelage (Summe der Winkel aller Knochen); ~0 = T-Pose
func _abstand(s: Skeleton3D) -> float:
	var d := 0.0
	for b in s.get_bone_count():
		d += s.get_bone_pose_rotation(b).angle_to(s.get_bone_rest(b).basis.get_rotation_quaternion())
	return d

func _ready() -> void:
	call_deferred("_los")

func _los() -> void:
	var tree := get_tree()
	tree.root.size = Vector2i(1266, 585)
	var salon_skript = load("res://hud/fenster_salon.gd")
	salon_skript.testdaten("spiegel")
	var basis: Dictionary = Spielzustand.held.duplicate(true)
	basis["pos"] = Vector2(10, 12)
	Spielzustand.held_setzen(basis)
	var wurzel := Control.new()
	wurzel.size = Vector2(1997, 923)
	add_child(wurzel)
	var s: Control = salon_skript.new()
	s.daten = {"spiegel": true}
	wurzel.add_child(s)
	for i in 10: await tree.process_frame
	var v0 := _vorschauen(s, [])
	_pruef(v0.size() >= 2, "Vorschauen gebaut: %d" % v0.size())
	var ids := v0.map(func(v): return v.get_instance_id())
	var bilder := 0
	var tpose := 0
	var ganz: HeldVorschau = null
	for v in v0:
		if ganz == null or v.size.y / maxf(1.0, v.size.x) > ganz.size.y / maxf(1.0, ganz.size.x):
			ganz = v
	var normal := _breite(ganz)
	print("Breite ganze Figur in Ruhe: %.3f" % normal)
	var breit := 0
	var start := Time.get_ticks_msec()
	var naechster := 0
	while Time.get_ticks_msec() - start < 3000:
		if Time.get_ticks_msec() - start >= naechster:   # Spieltakt: Lage ändert sich, Aussehen nicht
			naechster += 500
			var h: Dictionary = Spielzustand.held.duplicate(true)
			h["pos"] = (h["pos"] as Vector2) + Vector2(0.3, 0)
			Spielzustand.held_setzen(h)
		await tree.process_frame
		for v in _vorschauen(s, []):
			if v.modulate.a < 0.5:
				continue
			if v.size == ganz.size and _breite(v) > normal * 1.4:
				breit += 1
			var sk := _skelett(v)
			if sk == null:
				continue
			bilder += 1
			if _abstand(sk) < 0.05:
				tpose += 1
	_pruef(bilder > 30, "sichtbare Vorschau-Bilder geprüft: %d" % bilder)
	_pruef(tpose == 0, "keine T-Pose im Skelett in %d Bildern (gefunden: %d)" % [bilder, tpose])
	_pruef(normal > 0.05 and breit == 0, "kein breites (T-Pose-)Bild gezeichnet (gefunden: %d)" % breit)
	var v1 := _vorschauen(s, []).map(func(v): return v.get_instance_id())
	_pruef(v1 == ids, "Spieltakte bauen die Vorschau nicht neu")
	# echte Änderung des Aussehens: neu bauen, und auch dabei keine T-Pose sichtbar
	var h2: Dictionary = Spielzustand.held.duplicate(true)
	var a2: Dictionary = (h2.get("aussehen", {}) as Dictionary).duplicate()
	a2["bart"] = "ohne"
	h2["aussehen"] = a2
	Spielzustand.held_setzen(h2)
	tpose = 0
	for i in 30:
		await tree.process_frame
		for v in _vorschauen(s, []):
			var sk := _skelett(v)
			if v.modulate.a >= 0.5 and sk != null and _abstand(sk) < 0.05:
				tpose += 1
	var v2 := _vorschauen(s, []).map(func(v): return v.get_instance_id())
	_pruef(v2 != ids, "neues Aussehen baut die Vorschau neu")
	_pruef(tpose == 0, "auch beim Neuaufbau keine sichtbare T-Pose (gefunden: %d)" % tpose)
	print("SALON_POSE: ", "ok" if _fehler == 0 else "FEHLER")
	tree.quit(_fehler)
