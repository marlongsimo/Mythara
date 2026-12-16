extends RefCounted
class_name Amulett
## #234 Amulett sichtbar am Helden (wie Web realtime/client/src/welt3d/amulett.ts, KANON 02.12.): liegt auf der höchsten sichtbaren Schicht
## des Oberkörpers (Körper, Rüstung, Helm/Kragen), die Kette wird über dem Hals abgeschnitten, hinten sieht man nichts.
## Ablauf (einmal je Figur; die Figur wird bei jedem Wechsel von Rüstung/Helm/Amulett neu gebaut, main._figur_bauen):
##  1. Brustpunkt = Knochen UpperChest + HOCH.
##  2. Höhenkarte (1 cm) der Vorderseite aus den sichtbaren Oberkörper-Netzen, Skinning auf der CPU nachgerechnet (Haltung beim Bau).
##  3. Anhänger mit der Rückseite auf die höchste Stelle unter seiner Fläche (+ ABSTAND).
##  4. Schnur (y > schnurAb) Punkt für Punkt auf die Oberfläche (+ SCHNUR_ABSTAND), weich übergeblendet.
##  5. Alles über Hals + UEBER weg (Dreiecke).  6. An UpperChest hängen (BoneAttachment3D).
## Maße in Weltmetern wie im Web (AMULETT), nachladbar über netz/einstellungen.json „amulett.*“; im Figurraum durch den Maßstab der Figur geteilt.

const STANDARD := {"hoch": 0.1, "abstand": 0.004, "schnur_abstand": 0.012, "ueber": 0.04, "uebergang": 0.05, "schnur_ab": 0.12}
const R := 0.01

static func _w(k: String) -> float:
	return Werte.zahl("amulett." + k, float(STANDARD[k]))

## skel: Skelett der Heldenfigur; massstab: Maßstab der Figur (inst.scale.x); pfad: res://modelle/schmuck/<modell>.glb. Rückgabe: angehängter Knoten oder null
static func anlegen(skel: Skeleton3D, massstab: float, pfad: String) -> Node3D:
	var bi_brust := _knochen(skel, ["UpperChest", "spine_03"])   # Held v4 / Held v5 (Quaternius)
	var bi_hals := _knochen(skel, ["Neck", "neck_01"])
	if bi_brust < 0 or bi_hals < 0 or not ResourceLoader.exists(pfad):
		return null
	var ps = load(pfad)
	if not (ps is PackedScene):
		return null
	var sF := massstab if massstab > 0.0 else 1.0
	var A := {}
	for k in STANDARD:
		A[k] = _w(k) / sF
	# Zwischenspeicher: gleiche Figur (Körper/Rüstung/Helm) + gleiches Amulett = gleiches Ergebnis (Rechnen kostet 0,1–0,3 s)
	var obere: Array = _oberkoerper_netze(skel)
	var schl := "%s|%.4f|%s" % [pfad, sF, ",".join(obere.map(func(m): return "%s:%d" % [m.name, (m as MeshInstance3D).mesh.get_instance_id()]))]
	if _cache.has(schl):
		return _anhaengen(skel, bi_brust, _cache[schl])
	var kp: Vector3 = skel.get_bone_global_pose(bi_brust).origin
	var hp: Vector3 = skel.get_bone_global_pose(bi_hals).origin
	# ── Höhenkarte der Vorderseite (Skelettraum) ──
	var x0 := kp.x - 0.22
	var y0 := kp.y - 0.08
	var nx := int(round(0.44 / R)) + 1
	var ny := int(round((hp.y + 0.14 - y0) / R)) + 1
	var karte := PackedFloat32Array()
	karte.resize(nx * ny)
	karte.fill(-INF)
	for mi in obere:
		_zeichnen(mi, skel, karte, x0, y0, nx, ny, kp.z - 0.05)
	var flaeche := func(x: float, y: float):
		var fx := (x - x0) / R
		var fy := (y - y0) / R
		var i := int(floor(fx))
		var j := int(floor(fy))
		if i < 0 or j < 0 or i >= nx - 1 or j >= ny - 1:
			return null
		var q := [karte[j * nx + i], karte[j * nx + i + 1], karte[(j + 1) * nx + i], karte[(j + 1) * nx + i + 1]]
		for z in q:
			if z == -INF:
				return null
		var u := fx - i
		var w := fy - j
		return (q[0] * (1 - u) + q[1] * u) * (1 - w) + (q[2] * (1 - u) + q[3] * u) * w
	# ── Amulett-Netze (Modellmeter, Nullpunkt = Rückseite des Anhängers) ──
	var vorlage: Node3D = (ps as PackedScene).instantiate()
	var netze: Array = []   # [MeshInstance3D, Transform3D Netz→Modell]
	var stapel: Array = [[vorlage, Transform3D.IDENTITY]]
	while stapel.size() > 0:
		var e: Array = stapel.pop_back()
		var n: Node = e[0]
		var t: Transform3D = e[1]
		if n is Node3D and n != vorlage:
			t = t * (n as Node3D).transform
		if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
			netze.append([n, t])
		for c in n.get_children():
			stapel.append([c, t])
	var schnur_ab_roh: float = _w("schnur_ab")
	var schnur_ab: float = A["schnur_ab"]
	var hoehe: float = kp.y + float(A["hoch"])
	# Anhänger starr: höchste Stelle unter seiner Fläche (Umriss aus den Punkten unter schnurAb)
	var bb := AABB()
	var bb_leer := true
	for e in netze:
		var mesh: Mesh = (e[0] as MeshInstance3D).mesh
		for si in mesh.get_surface_count():
			var vs: PackedVector3Array = mesh.surface_get_arrays(si)[Mesh.ARRAY_VERTEX]
			for v in vs:
				var m: Vector3 = (e[1] as Transform3D) * v
				if m.y < schnur_ab_roh:
					if bb_leer:
						bb = AABB(m, Vector3.ZERO)
						bb_leer = false
					else:
						bb = bb.expand(m)
	var vorn_z := -INF
	var schritt := 0.01 / sF
	if not bb_leer:
		var x := bb.position.x / sF
		while x <= bb.end.x / sF + 1e-6:
			var y := bb.position.y / sF
			while y <= bb.end.y / sF + 1e-6:
				var z = flaeche.call(kp.x + x, hoehe + y)
				if z != null and float(z) > vorn_z:
					vorn_z = float(z)
				y += schritt
			x += schritt
	var getroffen := vorn_z != -INF
	if not getroffen:
		var z0 = flaeche.call(kp.x, hoehe)
		vorn_z = float(z0) if z0 != null else kp.z + 0.15 / sF
	var p0 := Vector3(kp.x, hoehe, vorn_z + float(A["abstand"]))
	var schnitt := (hp.y + float(A["ueber"]) - p0.y) * sF   # in Modellmetern
	# ── Netze umformen: Schnur auf die Oberfläche, oben abschneiden ──
	var erg := {"netze": [], "p0": p0, "sF": sF, "getroffen": getroffen}
	var ueb: float = _w("uebergang")
	for e in netze:
		var alt: MeshInstance3D = e[0]
		var M: Transform3D = e[1]
		var Mi := M.affine_inverse()
		var neu := ArrayMesh.new()
		for si in alt.mesh.get_surface_count():
			var ar: Array = alt.mesh.surface_get_arrays(si)
			var vs: PackedVector3Array = ar[Mesh.ARRAY_VERTEX]
			var ys := PackedFloat32Array()
			ys.resize(vs.size())
			for k in vs.size():
				var v: Vector3 = M * vs[k]
				ys[k] = v.y
				if v.y <= schnur_ab_roh - ueb:
					continue
				var zf = null
				for f in [1.0, 0.75, 0.5, 0.25, 0.0]:
					zf = flaeche.call(p0.x + v.x * f / sF, p0.y + v.y / sF)
					if zf != null:
						break
				if zf == null:
					continue
				var soll := (float(zf) + float(A["schnur_abstand"]) - p0.z) * sF
				var t := minf(1.0, (v.y - (schnur_ab_roh - ueb)) / ueb)
				v.z = v.z * (1.0 - t) + (soll + v.z * 0.3) * t
				vs[k] = Mi * v
			ar[Mesh.ARRAY_VERTEX] = vs
			var idx: PackedInt32Array = ar[Mesh.ARRAY_INDEX] if ar[Mesh.ARRAY_INDEX] != null else PackedInt32Array(range(vs.size()))
			var bleibt := PackedInt32Array()
			for k in range(0, idx.size(), 3):
				if ys[idx[k]] <= schnitt and ys[idx[k + 1]] <= schnitt and ys[idx[k + 2]] <= schnitt:
					bleibt.append_array([idx[k], idx[k + 1], idx[k + 2]])
			if bleibt.is_empty():
				continue
			ar[Mesh.ARRAY_INDEX] = bleibt
			neu.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar)
			neu.surface_set_material(neu.get_surface_count() - 1, alt.get_active_material(si))
		(erg["netze"] as Array).append([neu, M])
	vorlage.free()
	if _cache.size() > 64:
		_cache.clear()
	_cache[schl] = erg
	return _anhaengen(skel, bi_brust, erg)

static var _cache := {}

## an den Brustknochen hängen: Lage im Skelettraum = p0, Maßstab 1/sF (das Amulett behält seine Größe in Weltmetern)
static func _anhaengen(skel: Skeleton3D, bi_brust: int, erg: Dictionary) -> Node3D:
	var halter := Node3D.new()
	halter.name = "Amulett"
	halter.set_meta("getroffen", erg["getroffen"])
	for e in erg["netze"]:
		var mi := MeshInstance3D.new()
		mi.mesh = e[0]
		mi.transform = e[1]
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		halter.add_child(mi)
	var ba := BoneAttachment3D.new()
	ba.name = "AmulettHalter"
	ba.bone_name = skel.get_bone_name(bi_brust)
	skel.add_child(ba)
	ba.add_child(halter)
	halter.transform = skel.get_bone_global_pose(bi_brust).affine_inverse() * Transform3D(Basis.from_scale(Vector3.ONE / float(erg["sF"])), erg["p0"])
	return halter

static func _knochen(skel: Skeleton3D, namen: Array) -> int:
	for n in namen:
		var i := skel.find_bone(String(n))
		if i >= 0:
			return i
	return -1

## sichtbare Netze der obersten Schicht des Oberkörpers (Körper, Rüstung, Helm/Kragen – kein Haar, Bart, Waffe, Schild)
static func _oberkoerper_netze(skel: Skeleton3D) -> Array:
	var aus: Array = []
	var stapel: Array = [skel]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		for c in n.get_children():
			stapel.append(c)
		if not (n is MeshInstance3D) or (n as MeshInstance3D).mesh == null or not (n as MeshInstance3D).visible:
			continue
		# gehäutet = Körper, Rüstung, Helm/Kragen (Rüstungsnetze heißen z. B. „oberkoerper“); Waffen/Schilde hängen starr an Knochen
		if (n as MeshInstance3D).skin == null:
			continue
		var nm := String(n.name).to_lower()
		if nm.begins_with("kopf_haar") or nm.begins_with("kopf_bart") or nm.begins_with("koerper_augen") or nm.begins_with("koerper_brauen"):
			continue
		aus.append(n)
	return aus

## Dreiecke eines (gehäuteten) Netzes in der aktuellen Haltung auf die Höhenkarte zeichnen (z-Puffer, größtes z = vorderste Fläche)
static func _zeichnen(mi: MeshInstance3D, skel: Skeleton3D, karte: PackedFloat32Array, x0: float, y0: float, nx: int, ny: int, zmin: float) -> void:
	var skin: Skin = mi.skin
	var bindm: Array = []   # je Bindung: Knochenlage * Bindung
	if skin != null:
		for b in skin.get_bind_count():
			var bn := skin.get_bind_bone(b)
			if bn < 0:
				bn = skel.find_bone(String(skin.get_bind_name(b)))
			bindm.append(skel.get_bone_global_pose(maxi(bn, 0)) * skin.get_bind_pose(b))
	# Netz → Skelettraum für ungehäutete Teile (Lage relativ zum Skelett)
	var zu_skel := Transform3D.IDENTITY
	var q: Node = mi
	while q != null and q != skel:
		if q is Node3D:
			zu_skel = (q as Node3D).transform * zu_skel
		q = q.get_parent()
	var xmax_k := x0 + (nx - 1) * R
	var ymax_k := y0 + (ny - 1) * R
	for si in mi.mesh.get_surface_count():
		var ar: Array = mi.mesh.surface_get_arrays(si)
		var vs: PackedVector3Array = ar[Mesh.ARRAY_VERTEX]
		var pos := PackedVector3Array()
		pos.resize(vs.size())
		var bones = ar[Mesh.ARRAY_BONES]
		var weights = ar[Mesh.ARRAY_WEIGHTS]
		var gehaeutet: bool = skin != null and bones != null and weights != null and (bones as PackedInt32Array).size() >= vs.size() * 4
		var je := 4
		if gehaeutet and (bones as PackedInt32Array).size() >= vs.size() * 8:
			je = 8
		for k in vs.size():
			var v: Vector3 = vs[k]
			if gehaeutet:
				var s := Vector3.ZERO
				var wsum := 0.0
				for j in je:
					var wv: float = weights[k * je + j]
					if wv <= 0.0:
						continue
					var bidx: int = bones[k * je + j]
					if bidx < bindm.size():
						s += wv * ((bindm[bidx] as Transform3D) * v)
						wsum += wv
				pos[k] = s / wsum if wsum > 0.0 else v
			else:
				pos[k] = zu_skel * v
		var idx = ar[Mesh.ARRAY_INDEX]
		var n: int = (idx as PackedInt32Array).size() if idx != null else vs.size()
		for t in range(0, n, 3):
			var a: Vector3 = pos[idx[t] if idx != null else t]
			var b: Vector3 = pos[idx[t + 1] if idx != null else t + 1]
			var c: Vector3 = pos[idx[t + 2] if idx != null else t + 2]
			var xmin := minf(a.x, minf(b.x, c.x))
			var xmax := maxf(a.x, maxf(b.x, c.x))
			var ymin := minf(a.y, minf(b.y, c.y))
			var ymax := maxf(a.y, maxf(b.y, c.y))
			if xmax < x0 or xmin > xmax_k or ymax < y0 or ymin > ymax_k or maxf(a.z, maxf(b.z, c.z)) < zmin:
				continue
			var d := (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
			if absf(d) < 1e-12:
				continue
			for j in range(maxi(0, int(ceil((ymin - y0) / R))), mini(ny - 1, int(floor((ymax - y0) / R))) + 1):
				for i in range(maxi(0, int(ceil((xmin - x0) / R))), mini(nx - 1, int(floor((xmax - x0) / R))) + 1):
					var x := x0 + i * R
					var y := y0 + j * R
					var l1 := ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d
					var l2 := ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d
					var l3 := 1.0 - l1 - l2
					if l1 < -1e-6 or l2 < -1e-6 or l3 < -1e-6:
						continue
					var z := l1 * a.z + l2 * b.z + l3 * c.z
					if z > karte[j * nx + i]:
						karte[j * nx + i] = z
