class_name FigurenMenue
## Langes Drücken ÜBERALL öffnet das Aktionsmenü – wie spielwelt.ts: je ein Block für alles unter dem Finger (NPC, Mitspieler, Gegner, Bankier; dazu die Blöcke aus main.ziele_bei(pos) für Sammelstelle,
## Station, Bodengegenstand, Tür …) und zuletzt immer „Hierhin laufen“. Auf leerem Boden nur „Hierhin laufen“.
## Nativ im Godot-Client: Figur aus main.figuren_verwalter.knoten (Schlüssel „Npc_<id>“, „Spieler_<id>“, „Gegner_<id>“), Daten aus Spielzustand, Aktionen über Netz.
## Aufruf: FigurenMenue.oeffnen(haupt, hud, pos) – pos in Bildschirmpunkten; Rückgabe true, wenn das Menü geöffnet wurde (online immer).
## Schnittstelle zu main.gd (Lead, optional): `ziele_bei(pos) -> Array` von Blöcken {kopf, farbe (Color|String), aktionen: [{text, sym, tat: Callable, haupt}]} und `hierhin(pos)` (Laufen zum Bodenpunkt unter pos).

const FARBEN := {"figur": Color("ffd86a"), "spieler": Color("ffffff"), "objekt": Color("7fd4ff"), "gegner": Color("ff8a6a"), "ding": Color("ff9a2e")}

## Alle Figuren unter dem Finger (Anzahl einstellbar, nächste zuerst): [{art, id, d}]
static func finden_alle(haupt: Node, pos: Vector2) -> Array:
	var vw = haupt.get("figuren_verwalter")
	var kam: Camera3D = haupt.get("kamera")
	var radius := clampf(Werte.zahl("fenster.aktionsmenue.radius", 70.0), 24.0, 110.0)
	var treffer: Array = []
	if kam == null:
		return treffer
	if vw != null:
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
			if d < radius:
				treffer.append({"art": art, "id": s.substr(s.find("_") + 1), "d": d})
	# Bankmitarbeiter (kommen aus orte.gd, nicht aus den Figurenknoten)
	var orte = haupt.get("orte_obj")
	if orte != null:
		for i in orte.bankier_da:
			var bw: Node3D = orte.bankier_da[i]["wurzel"]
			var bdist := kam.unproject_position(bw.position + Vector3(0, 1.0, 0)).distance_to(pos)
			if bdist < radius:
				treffer.append({"art": "bank", "id": str(i), "d": bdist})
	treffer.sort_custom(func(a, b): return a["d"] < b["d"])
	return treffer.slice(0, clampi(Werte.ganz("fenster.aktionsmenue.figuren", 3), 1, 5))

## Bodenpunkt unter dem Finger (Godot-Felder) – wie main._ziel_setzen
static func _boden(haupt: Node, pos: Vector2) -> Variant:
	var kam: Camera3D = haupt.get("kamera")
	if kam == null:
		return null
	var o := kam.project_ray_origin(pos)
	var n := kam.project_ray_normal(pos)
	if absf(n.y) < 0.0001:
		return null
	var t := -o.y / n.y
	if t < 0.0:
		return null
	var p := o + n * t
	if haupt.has_method("_h"):
		for i in 3:
			p = o + n * ((haupt._h(p.x, p.z) - o.y) / n.y)
	return Vector2(p.x, p.z)

static func _hierhin(haupt: Node, pos: Vector2) -> void:
	if haupt.has_method("hierhin"):
		haupt.hierhin(pos)
		return
	var ziel = _boden(haupt, pos)
	if ziel is Vector2:
		Netz.gehe_zu(ziel)

## Figuren, deren Aktionen der Server kennt (Merkmal „aktionen“): NPC, Gegner, Bankier. Mitspieler bleiben App-Sache (Flüstern, Chat …).
## Server #681 kennt bisher „figur“ (NPC); Gegner/Bankier antworten mit leerer Liste → eigenes Menü.
const SERVER_ARTEN := {"npc": "figur", "gegner": "gegner", "bank": "bank"}
## sym vom Server ist ein Name; unbekannte Namen ohne Zeichen
const SYMBOLE := {"reden": "💬", "reise": "🧭", "handeln": "🛒", "kaufen": "🛒", "bank": "🏦", "angriff": "⚔️", "untersuchen": "🔍", "gehen": "👣", "aussehen": "💇", "beten": "🙏", "sammeln": "✋", "info": "ℹ️"}

static func oeffnen(haupt: Node, hud: Node, pos: Vector2) -> bool:
	if hud == null or not hud.has_method("fenster_oeffnen"):
		return false
	var alle := finden_alle(haupt, pos)
	var objekte: Array = haupt.ziele_bei(pos) if haupt.has_method("ziele_bei") else []
	var boden = _boden(haupt, pos)
	Netz.aktionen_fragen(fragen_liste(alle, objekte, boden), func(antworten: Dictionary): _zeigen(haupt, hud, pos, alle, objekte, boden, antworten))
	return true

## Alles, was der Server zum Langdruck gefragt wird. NPC, Gegner, Bankier immer (#681, die Server-Liste ERSETZT die eigene);
## mit Merkmal „aktionen_alle“ (Grundsatz des Nutzers 18.12.: alles Antippbare fragt den Server) auch Mitspieler, Welt-Objekte (server_ziel der Blöcke)
## und der Boden – deren Server-Einträge werden ANGEHÄNGT.
static func fragen_liste(alle: Array, objekte: Array, boden) -> Array:
	var fragen: Array = []
	var weit := Netz.kann("aktionen_alle")
	for f in alle:
		var a := String(f["art"])
		if SERVER_ARTEN.has(a):
			fragen.append({"art": SERVER_ARTEN[a], "id": String(f["id"])})
		elif a == "spieler" and weit:
			fragen.append(spieler_ziel(String(f["id"])))
	if weit:
		for g in objekte:
			if g is Dictionary and g.get("server_ziel") is Dictionary and String(g["server_ziel"].get("id", "")) != "":
				fragen.append(g["server_ziel"])
		if boden is Vector2:
			fragen.append(stelle_ziel(boden))
	return fragen

## Mitspieler: id = Name (die Figuren stehen unter der Kampfwelt-Kennung, der Name ist eindeutig), name dazu
static func spieler_ziel(kampf_id: String) -> Dictionary:
	var s: Dictionary = Spielzustand.spieler.get(int(kampf_id), Spielzustand.spieler.get(kampf_id, {}))
	var n := String(s.get("name", kampf_id))
	return {"art": "spieler", "id": n, "name": n}

## Welt-Objekt {art:"objekt", typ, id}; ohne eigene Kennung die Stelle „x,y“ in Welt-Feldern
static func objekt_ziel(typ: String, id: String, ort: Vector2) -> Dictionary:
	if id == "" and ort != Vector2.INF:
		id = "%.1f,%.1f" % [ort.x + Netz.URSPRUNG, ort.y + Netz.URSPRUNG]
	return {"art": "objekt", "typ": typ, "id": id}

## Boden (Godot-Felder) → {art:"stelle", id:"x,y", x, y} in Welt-Feldern
static func stelle_ziel(p: Vector2) -> Dictionary:
	var x := snappedf(p.x + Netz.URSPRUNG, 0.1)
	var y := snappedf(p.y + Netz.URSPRUNG, 0.1)
	return {"art": "stelle", "id": "%.1f,%.1f" % [x, y], "x": x, "y": y}

## Server-Einträge an eine Gruppe anhängen (leere Liste: nichts)
static func anhaengen(g: Dictionary, m) -> Dictionary:
	if not (m is Dictionary) or (m.get("liste", []) as Array).is_empty():
		return g
	var gg := g.duplicate()
	gg["aktionen"] = (g.get("aktionen", []) as Array) + server_gruppe(m, {})["aktionen"]
	return gg

static func _schluessel(z: Dictionary) -> String:
	return "%s:%s" % [z.get("art", ""), z.get("id", "")]

## Allgemein (Merkmal „aktionen_alle“): beliebiges Ziel fragen und die Server-Einträge an das eigene Menü hängen
static func ziel_anhaengen(ziel: Dictionary, eigen: Array, fertig: Callable) -> void:
	if not Netz.kann("aktionen_alle"):
		fertig.call(eigen)
		return
	Netz.aktionen_fragen([ziel], func(antworten: Dictionary):
		var m = antworten.get(_schluessel(ziel))
		fertig.call(eigen + (server_gruppe(m, {})["aktionen"] if m is Dictionary and (m.get("liste", []) as Array).size() > 0 else [])))

## Block aus der Server-Antwort {ziel, kopf?, liste:[{id,text,sym?,haupt?}]}; die eigene Gruppe liefert Kopf/Farbe/Stufe als Rückfall
static func server_gruppe(m: Dictionary, eigen: Dictionary) -> Dictionary:
	var ziel: Dictionary = m.get("ziel", {})
	var akt: Array = []
	for e in (m.get("liste", []) as Array):
		if not (e is Dictionary) or String(e.get("id", "")) == "":
			continue
		var aid := String(e["id"])
		akt.append({"text": Tx.wahl(String(e.get("text", aid))), "sym": SYMBOLE.get(String(e.get("sym", "")), String(e.get("sym", "")) if String(e.get("sym", "")).length() <= 2 else ""), "haupt": bool(e.get("haupt", false)), "tat": func(): Netz.aktion(ziel, aid)})
	var g := eigen.duplicate()
	g["aktionen"] = akt
	if String(m.get("kopf", "")) != "":
		g["kopf"] = Tx.wahl(String(m["kopf"]))
	if not g.has("farbe"):
		g["farbe"] = FARBEN["figur"]
	return g

## Reise-Schmuck (Server #681, ding mit platz „ausruestung“ | „rucksack“): fragt den Server und ersetzt die eigenen Reise-Einträge, wenn er eine Liste schickt.
## eigen: [{text, sym, tat, haupt?}] vollständig (Rückfall); fest: Einträge, die immer vorne bleiben (Ablegen, Ausrüsten …). fertig(aktionen, kopf).
static func ding_fragen(platz: String, id: String, fest: Array, eigen: Array, fertig: Callable) -> void:
	var ziel := {"art": "ding", "platz": platz, "id": id}
	Netz.aktionen_fragen([ziel], func(antworten: Dictionary):
		var m = antworten.get("ding:" + id)
		if m is Dictionary and (m.get("liste", []) as Array).size() > 0:
			var g := server_gruppe(m, {})
			fertig.call(fest + g["aktionen"], String(g.get("kopf", "")))
		else:
			fertig.call(eigen, ""))

## Gegenstand-Info (Server #694, Merkmal „ding_info“, Nutzer 18.12.): fragt für JEDEN Gegenstand {art:"ding", platz, id} und hängt die
## Server-Einträge (z. B. „Info“) an das eigene Menü an. platz: „rucksack“ (Fach), „ausruestung“ (Platz), „bank“ (Fach), „laden“ (Gegenstands-id).
## Ohne Merkmal oder Antwort: nur das eigene Menü. fertig(aktionen).
static func ding_anhaengen(platz: String, id: String, eigen: Array, fertig: Callable) -> void:
	if not Netz.kann("ding_info"):
		fertig.call(eigen)
		return
	var ziel := {"art": "ding", "platz": platz, "id": id}
	Netz.aktionen_fragen([ziel], func(antworten: Dictionary):
		var m = antworten.get("ding:" + id)
		if m is Dictionary and (m.get("liste", []) as Array).size() > 0:
			fertig.call(eigen + server_gruppe(m, {})["aktionen"])
		else:
			fertig.call(eigen))

static func _zeigen(haupt: Node, hud: Node, pos: Vector2, alle: Array, objekte: Array, boden, antworten: Dictionary) -> void:
	var gruppen: Array = []
	for f in alle:
		var g := _gruppe(haupt, hud, String(f["art"]), String(f["id"]))
		var a := String(f["art"])
		if SERVER_ARTEN.has(a):
			var k := "%s:%s" % [SERVER_ARTEN[a], f["id"]]
			if antworten.has(k) and (antworten[k].get("liste", []) as Array).size() > 0:
				g = server_gruppe(antworten[k], g)
		elif a == "spieler" and not g.is_empty():
			g = anhaengen(g, antworten.get(_schluessel(spieler_ziel(String(f["id"])))))
		if not g.is_empty():
			gruppen.append(g)
	for g in objekte:
		if g is Dictionary and not (g.get("aktionen", []) as Array).is_empty():
			var gg: Dictionary = (g as Dictionary).duplicate()
			if not gg.has("kopf") and gg.has("name"):
				gg["kopf"] = gg["name"]          # Format der Lead: name statt kopf
			var fa = gg.get("farbe")
			if fa is String and FARBEN.has(fa):
				gg["farbe"] = FARBEN[fa]          # Kurzname („objekt“, „ding“ …) → Farbe
			if gg.get("server_ziel") is Dictionary:
				gg = anhaengen(gg, antworten.get(_schluessel(gg["server_ziel"])))
			gruppen.append(gg)
	# immer zuletzt: Hierhin laufen (spielwelt.ts: { kopf: "", aktionen: [gehen] }) – dahinter, was der Server für diese Stelle anbietet
	var hier := {"kopf": "", "aktionen": [{"text": Tx.t("Hierhin laufen"), "sym": "👣", "tat": func(): _hierhin(haupt, pos)}]}
	if boden is Vector2:
		hier = anhaengen(hier, antworten.get(_schluessel(stelle_ziel(boden))))
	gruppen.append(hier)
	var lokal: Vector2 = (hud as Control).get_global_transform().affine_inverse() * pos if hud is Control else pos
	hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": lokal.x, "y": lokal.y, "gruppen": gruppen})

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
			akt.append({"text": Tx.t("Bank öffnen"), "sym": "🏦", "haupt": true, "tat": func(): orte._bank_oeffnen(orte.bankier_ort(b), hp)})
			return {"kopf": String(b["name"]), "farbe": Color("ffd86a"), "aktionen": akt}
		"npc":
			var e: Dictionary = Spielzustand.npcs.get(id, {})
			if e.is_empty():
				return {}
			var name := String(e.get("name", id)).replace("Wachtmann ", "").replace("Wachtfrau ", "")
			var held = haupt.get("held")
			var stand: Vector2 = haupt._npc_stand(Vector2(e["pos"]), Vector2(held["wurzel"].position.x, held["wurzel"].position.z))
			var laden := String(e.get("laden", ""))
			var salon := String(e.get("salon", "")) != ""   # Nia im Salon (netz/npcs.json: "salon": "nia")
			akt.append({"text": Tx.t("Sprechen"), "sym": "💬", "haupt": true, "tat": func():
				Spielzustand.tat_zeigen(Tx.t("Mit %s sprechen") % name)
				if salon:
					Salonrede.sprechen(hud, stand)
				elif laden != "" and String(e.get("quest", "")) == "":
					Haendlerrede.sprechen(hud, laden, stand)   # Händler/Bewohner: lokale Rede wie im Web (der Server kennt nur Questfiguren); Questfiguren mit Laden: Menü „Sprechen“ = Quest-Gespräch
				else:
					Netz.npc_ansprechen(id, stand)})
			if salon:
				akt.append({"text": Tx.t("Neues Aussehen"), "sym": "💇", "tat": func(): Salonrede.direkt(hud, stand)})
			if laden != "":
				akt.append({"text": Tx.t("Handeln"), "sym": "🛒", "tat": func():
					Netz.auftrag({"art": "laden", "id": laden}, null, func(): hud.fenster_oeffnen("laden", "laden", {"id": laden}), stand)})
			var kl := kontor_laden(e)
			if kl != "":   # Kontor-Schreiberin (Samira Hadad, Wilda Kupfer): Ring der Waage (16.12.); Tippen öffnet weiter das Kontor
				akt.append({"text": Tx.t("Laden ansehen"), "sym": "🛒", "tat": func():
					Netz.auftrag({"art": "laden", "id": kl}, null, func(): hud.fenster_oeffnen("laden", "laden", {"id": kl}), stand)})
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

## Laden der Kontor-Schreiberin („kontor_sandwaage“ aus kontor „sandwaage_schalter_1“); "" für andere Figuren oder solange der Schmuck (Etappe 1) aus ist
static func kontor_laden(e: Dictionary) -> String:
	var k := String(e.get("kontor", ""))
	if k == "" or String(e.get("rolle", "")) != "Schreiberin" or not (1 in Spielzustand.etappen):
		return ""
	return "kontor_" + k.get_slice("_", 0)
