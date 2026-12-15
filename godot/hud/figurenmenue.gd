class_name FigurenMenue
## Langes Drücken auf eine Figur (NPC, Mitspieler, Gegner) öffnet das Aktionsmenü – wie spielwelt.ts (Kopf mit Name, Aktionen je nach Figur).
## Nativ im Godot-Client: Figur aus main.figuren_verwalter.knoten (Schlüssel „Npc_<id>“, „Spieler_<id>“, „Gegner_<id>“), Daten aus Spielzustand, Aktionen über Netz.
## Aufruf: FigurenMenue.oeffnen(haupt, hud, pos) – pos in Bildschirmpunkten; Rückgabe true, wenn eine Figur getroffen und das Menü geöffnet wurde.

const RADIUS := 70.0

static func finden(haupt: Node, pos: Vector2) -> Dictionary:
	var vw = haupt.get("figuren_verwalter")
	var kam: Camera3D = haupt.get("kamera")
	if vw == null or kam == null:
		return {}
	var best := {}
	var bd := RADIUS
	for n in vw.knoten:
		var s := String(n)
		var art := ""
		for p in ["Npc_", "Spieler_", "Gegner_"]:
			if s.begins_with(p):
				art = p.trim_suffix("_").to_lower()
		if art == "":
			continue
		var w3: Node3D = vw.knoten[n]["fg"]["wurzel"]
		if not w3.visible:
			continue
		var d := kam.unproject_position(w3.position + Vector3(0, 1.0, 0)).distance_to(pos)
		if d < bd:
			bd = d
			best = {"art": art, "id": s.substr(s.find("_") + 1)}
	# Bankmitarbeiter (kommen aus orte.gd, nicht aus den Figurenknoten)
	var orte = haupt.get("orte_obj")
	if orte != null:
		for i in orte.bankier_da:
			var bw: Node3D = orte.bankier_da[i]["wurzel"]
			var bdist := kam.unproject_position(bw.position + Vector3(0, 1.0, 0)).distance_to(pos)
			if bdist < bd:
				bd = bdist
				best = {"art": "bank", "id": str(i)}
	return best

static func oeffnen(haupt: Node, hud: Node, pos: Vector2) -> bool:
	if hud == null or not hud.has_method("fenster_oeffnen"):
		return false
	var f := finden(haupt, pos)
	if f.is_empty():
		return false
	var g := _gruppe(haupt, hud, String(f["art"]), String(f["id"]))
	if g.is_empty():
		return false
	var lokal: Vector2 = (hud as Control).get_global_transform().affine_inverse() * pos if hud is Control else pos
	hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": lokal.x, "y": lokal.y, "gruppen": [g]})
	return true

static func _gruppe(haupt: Node, hud: Node, art: String, id: String) -> Dictionary:
	var akt: Array = []
	match art:
		"bank":
			var orte = haupt.get("orte_obj")
			if orte == null:
				return {}
			var b: Dictionary = orte.bank["bankiers"][int(id)]
			var held2 = haupt.get("held")
			var hp := Vector2(held2["wurzel"].position.x, held2["wurzel"].position.z)
			akt.append({"text": Tx.t("Bank"), "sym": "🏦", "haupt": true, "tat": func(): orte._bank_oeffnen(Vector2(b["x"], b["z"]), hp)})
			return {"kopf": String(b["name"]), "farbe": Color("ffd86a"), "aktionen": akt}
		"npc":
			var e: Dictionary = Spielzustand.npcs.get(id, {})
			if e.is_empty():
				return {}
			var name := String(e.get("name", id)).replace("Wachtmann ", "").replace("Wachtfrau ", "")
			var held = haupt.get("held")
			var stand: Vector2 = haupt._npc_stand(Vector2(e["pos"]), Vector2(held["wurzel"].position.x, held["wurzel"].position.z))
			var laden := String(e.get("laden", ""))
			akt.append({"text": Tx.t("Sprechen"), "sym": "💬", "haupt": true, "tat": func():
				Spielzustand.tat_zeigen(Tx.t("Mit %s sprechen") % name)
				Netz.npc_ansprechen(id, stand)})
			if laden != "":
				akt.append({"text": Tx.t("Handeln"), "sym": "🛒", "tat": func():
					Netz.hingehen(stand, func(): hud.fenster_oeffnen("laden", "laden", {"id": laden}))})
			return {"kopf": name, "farbe": Color("ffd86a"), "aktionen": akt}
		"spieler":
			var s: Dictionary = Spielzustand.spieler.get(int(id), Spielzustand.spieler.get(id, {}))
			var name := String(s.get("name", ""))
			if name == "":
				return {}
			var ich := String(Spielzustand.konto.get("name", "")) if Spielzustand.konto is Dictionary else ""
			if Konto.angemeldet() and name != ich:
				akt.append({"text": Tx.t("Flüstern"), "sym": "✉️", "tat": func(): if hud.get("_chatbox") != null: hud._chatbox.fluestern(name)})
				akt.append({"text": Tx.t("Freund hinzufügen"), "sym": "➕", "tat": func(): Netz.freund_anfragen(name)})
			var sid = id if Spielzustand.spieler.has(id) else int(id)
			akt.append({"text": Tx.t("Untersuchen"), "sym": "🔍", "tat": func(): hud.fenster_oeffnen("untersuchen", "untersuchen", {"id": sid})})
			if name != ich:
				akt.append({"text": Tx.t("Folgen"), "sym": "👣", "tat": func(): Netz.folgen(name)})
				if Konto.angemeldet():
					akt.append({"text": Tx.t("Handeln"), "sym": "🤝", "tat": func(): Netz.handel_fragen(name)})
			return {"kopf": name, "farbe": Color("ffffff"), "aktionen": akt}
		"gegner":
			var g: Dictionary = Spielzustand.gegner.get(int(id), Spielzustand.gegner.get(id, {}))
			if g.is_empty():
				return {}
			var a := String(g.get("art", ""))
			var info := Gefahr.lv(a, g)
			akt.append({"text": Tx.t("Angreifen"), "sym": "⚔️", "haupt": true, "tat": func():
				if hud.has_method("gegner_aktion"):
					hud.gegner_aktion(int(id), "Angriff")
				Netz.angreifen(int(id))})
			var typ := String(g.get("typ", ""))
			if typ != "" and Netz.gegner_info(typ) != "":
				var kopf := "%s (Lvl %d)" % [Gefahr.anzeigename(a, g), int(info["stufe"])]
				akt.append({"text": Tx.t("Untersuchen"), "sym": "🔍", "tat": func(): Netz.gegner_untersuchen(typ, kopf)})
			var lv: Dictionary = {}
			if int(info["stufe"]) > 0:
				lv = {"text": "Lvl %d" % int(info["stufe"]), "farbe": info["farbe"]}
			return {"kopf": Gefahr.anzeigename(a, g), "lv": lv, "farbe": Color("ff8a6a"), "aktionen": akt}
	return {}
