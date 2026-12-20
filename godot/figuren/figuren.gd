extends Node
const Aussehen := preload("res://figuren/aussehen.gd")
## Figuren-Verwalter (Lead, siehe ARCHITEKTUR.md 4/4a): Im Spiel mit Server kommen Held, Spieler, Gegner und NPCs NUR aus dem Spielzustand (Netz).
## Hier wird nichts selbst bewegt: jede Figur steht dort, wo Netz.darstell_pos sie gerade zeigt (gleitet im Spieltakt, mit Puffer).
## Knotennamen: Held, Spieler_<id>, Gegner_<id>, Npc_<id> (die Überkopf-Anzeige des HUD sucht sie so).

var haupt            # main.gd (Figuren bauen, Höhe, Animation)
var knoten := {}     # "Spieler_<id>" usw. -> {"fg": Figur-Dictionary, "alt": Vector2}
const Formen := preload("res://figuren/formen.gd")
var formen := Formen.laden()
var held_alt := Vector2.ZERO

func starten(h) -> void:
	if Spielzustand.npcs.is_empty():
		Netz._npcs_setzen()   # feste NPCs auch dann, wenn „hallo“ des Servers noch nicht da war
	haupt = h
	name = "Figuren"
	Spielzustand.spieler_entfernt.connect(func(id): _weg("Spieler_%s" % str(id)))
	Spielzustand.gegner_entfernt.connect(func(id): _weg("Gegner_%s" % str(id)))
	Spielzustand.npc_entfernt.connect(func(id): _weg("Npc_%s" % str(id)))
	Spielzustand.chat_neu.connect(_blase)
	var kampf = load("res://figuren/kampf.gd").new()
	add_child(kampf)
	kampf.starten(h, self)

## Sprechblase über dem Sprecher bei öffentlichem Chat (Web: blase3d in welt3d/mitspieler.ts – höchstens 60 Zeichen, 3,5 s + 60 ms je Zeichen, höchstens 9 s).
## Fehler bis Build 121 (Mitschnitt 18.12.): der Server schickt {t:"chat", kanal:"oeffentlich", i:<Welt-Kennung>, von:<Name>}. Die Figuren stehen aber unter
## der Kampfwelt-Kennung (Held: Netz._held_id, Mitspieler: Spieler_<id>) – die Nummern passten nie, die Blase brach still ab.
## Jetzt: eigene Nachricht über die Welt-Kennung aus „ich“ (Netz._ich.id) oder den eigenen Namen, Mitspieler über den Namen (von).
## Nachladbar: chat.blase_kanaele (welche Kanäle eine Blase bekommen), Größe und Dauer (chat.blase_*).
func _blase(zeile: Dictionary) -> void:
	if haupt == null or not (String(zeile.get("kanal", "")) in Werte.liste("chat.blase_kanaele", ["oeffentlich"])):
		return
	var wurzel := blase_ziel(zeile)
	if wurzel != null:
		_blase_an(wurzel, String(zeile.get("text", "")), "chat")

## Figur zum Sprecher einer Chat-Zeile oder null
func blase_ziel(zeile: Dictionary) -> Node3D:
	var von := String(zeile.get("von", ""))
	var idr = zeile.get("id", -1)
	var nr := int(idr) if (idr is int or idr is float) else -1
	var ich: Dictionary = Netz._ich if Netz._ich is Dictionary else {}
	var eigen := (nr >= 0 and ich.has("id") and nr == int(ich["id"])) or (von != "" and von == String(ich.get("name", "")))
	var wurzel = null
	if eigen:
		if haupt.held != null and not haupt.held.is_empty():
			wurzel = haupt.held["wurzel"]
	else:
		for id in Spielzustand.spieler:
			if von != "" and String((Spielzustand.spieler[id] as Dictionary).get("name", "")) == von and knoten.has("Spieler_%s" % str(id)):
				wurzel = (knoten["Spieler_%s" % str(id)]["fg"] as Dictionary)["wurzel"]
				break
	if wurzel is Node3D and is_instance_valid(wurzel):
		return wurzel
	return null

## Sprechblase über einer festen Figur (Npc_<id>), z. B. ihr Spruch beim Ansprechen
func npc_blase(id: String, text: String) -> void:
	var k = knoten.get("Npc_" + id)
	if k is Dictionary and k.get("fg") is Dictionary:
		var w = k["fg"].get("wurzel")
		if w is Node3D and is_instance_valid(w):
			_blase_an(w, text)

## art: "npc" (Spruch beim Ansprechen) oder "chat" – Größe und Dauer je Art nachladbar (npc.blase_* bzw. chat.blase_*)
func _blase_an(wurzel: Node3D, text: String, art := "npc") -> void:
	var mx := int(Werte.zahl(art + ".blase_zeichen", 60.0))
	text = text.substr(0, mx - 2) + "…" if text.length() > mx else text
	if text.strip_edges() == "":
		return
	var alt := wurzel.get_node_or_null("Sprechblase")
	if alt != null:
		alt.free()
	var l := Label3D.new()
	l.name = "Sprechblase"
	l.text = text
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true
	l.fixed_size = false
	l.pixel_size = Werte.zahl(art + ".blase_pixel", 0.0055)
	l.font_size = int(Werte.zahl(art + ".blase_schrift", 44.0))
	l.outline_size = 14
	l.outline_modulate = Color(0.12, 0.07, 0.03, 0.95)
	l.modulate = Color("fff3d8")
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.width = 520.0
	l.position = Vector3(0, Werte.zahl(art + ".blase_hoehe", 2.7), 0)
	l.render_priority = 10
	wurzel.add_child(l)
	var dauer := minf(Werte.zahl(art + ".blase_max", 9.0), Werte.zahl(art + ".blase_grund", 3.5) + float(text.length()) * Werte.zahl(art + ".blase_je_zeichen", 0.06))
	var tw := l.create_tween()
	tw.tween_interval(dauer)
	tw.tween_property(l, "modulate:a", 0.0, 0.4)
	tw.tween_callback(l.queue_free)

func _weg(n: String) -> void:
	if knoten.has(n):
		var alt: Node3D = knoten[n].fg.wurzel
		alt.name = "Alt_%d" % alt.get_instance_id()
		alt.queue_free()
		knoten.erase(n)

## Im Web-Spiel nur 2D: die Probe nimmt ein ähnliches 3D-Modell (wie bauen_gegner.py)
const NPC_RADIUS := 70.0
const NPC_HALTEN := 90.0
const ALIAS := {"karawanenraeuber": "bandit_dolch", "strandraeuber": "bandit_dolch", "wegelagerer": "wegelagerer_knueppel", "wolf": "steppenwolf"}

## Gehen oder Laufen: Held und Mitspieler (Held-v5-Körper) haben „gehen“ UND „laufen“. Bisher spielte jede Bewegung „laufen“ (Gehen nur langsamer abgespielt).
## Geschwindigkeit in Feldern/s: Gehen 2 (1 Feld je Tick à 0,5 s), Sprint 4 (shared/sprint.ts) – darüber mit Schwelle 3 entscheiden, geglättet gegen Ruckler.
## Gegen Zucken (Build 106): Schwelle mit Abstand (Hysterese) – erst ab 3,2 Feldern/s „laufen“, zurück zu „gehen“ erst unter 2,4. Vorher kippte der Clip beim Sprint
## hin und her, sobald ein Netzpaket später kam und die geglättete Geschwindigkeit kurz unter 3 fiel.
const RENN_AN := 3.2
const RENN_AUS := 2.4
func _bewegungsclip(fg: Dictionary, v: float, standard: String) -> String:
	if standard != "laufen":
		return standard
	var rennt: bool = bool(fg.get("rennt", false))
	rennt = v > RENN_AUS if rennt else v > RENN_AN
	fg["rennt"] = rennt
	if rennt:
		return standard
	var ap = fg.get("ap")
	if ap != null and (ap as AnimationPlayer).has_animation("gehen"):
		return "gehen"
	return standard

## Gegen Zucken (Build 106): Ein verspätetes Netzpaket (Lücke > 0,8 s) ließ eine laufende Figur kurz „stehen“ und sofort wieder „gehen“ (Ruhehaltung blitzt auf).
## Stehen gilt erst, wenn die Figur STEH_NACH ms am Stück nicht mehr läuft; Losgehen gilt sofort.
const STEH_NACH := 250
func _geht(fg: Dictionary, laeuft: bool) -> bool:
	var jetzt := Time.get_ticks_msec()
	if laeuft:
		fg["steht_seit"] = -1
		fg["ging"] = true
		return true
	if not bool(fg.get("ging", false)):
		return false
	if int(fg.get("steht_seit", -1)) < 0:
		fg["steht_seit"] = jetzt
	if jetzt - int(fg["steht_seit"]) < STEH_NACH:
		return true
	fg["ging"] = false
	return false

## Kurze Kampfbewegung (kampf.gd) hat Vorrang vor Stehen/Gehen
func _ueber(fg: Dictionary, standard: String) -> String:
	if fg.has("ueber") and int(fg.get("ueber_bis", 0)) > Time.get_ticks_msec():
		return String(fg["ueber"])
	return standard

## Beim Sammeln arbeitet der Held (Beil, Spitzhacke, Angel); sonst Ruhehaltung
const ARBEIT := {"holz": "hieb1h", "berg": "hieb2h", "fisch": "angeln_warten"}
func _arbeit_anim(ruhe: String) -> String:
	var sa: Dictionary = Spielzustand.sammeln
	if sa.get("aktiv", false) and ARBEIT.has(String(sa.get("beruf", ""))):
		return ARBEIT[String(sa["beruf"])]
	return ruhe

var _npc_h = null
## Zielhöhen der v5-NPCs (daten/npc_hoehen.json, vom Datenbau); fehlt die Datei oder der Eintrag, bleibt es bei 2,0 (v4).
func _npc_hoehen() -> Dictionary:
	if _npc_h == null:
		var f := FileAccess.open("res://daten/npc_hoehen.json", FileAccess.READ)
		var j = JSON.parse_string(f.get_as_text()) if f else null
		_npc_h = j if j is Dictionary else {}
	return _npc_h

func _art_fuer(art: String, standard: String) -> String:
	art = ALIAS.get(art, art)
	art = art.replace(".", "_")   # „npc.fischer“ (Server) -> „npc_fischer“ (Modell)
	if haupt.FIG.has(art):
		return art
	# Modell aus dem Web-Spiel (bauen: modelle/figuren/<art>.glb) beim ersten Gebrauch anmelden
	if art.begins_with("npc") or art.ends_with("3d"):
		var pfad := "res://modelle/figuren/%s.glb" % art
		if ResourceLoader.exists(pfad):
			haupt.FIG[art] = {"pfad": pfad, "h": float(_npc_hoehen().get(art, 2.0)), "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"}
			return art
	return standard

func _sicherstellen(n: String, art: String) -> Dictionary:
	if knoten.has(n) and String(knoten[n].get("art", art)) != art:
		_weg(n)   # Aussehen/Ausrüstung hat sich geändert: Figur neu aufbauen
	if not knoten.has(n):
		var fg: Dictionary = haupt._figur_bauen(art)
		(fg["wurzel"] as Node3D).name = n
		haupt.add_child(fg["wurzel"])
		knoten[n] = {"fg": fg, "alt": Vector2.ZERO, "neu": true, "art": art}
	return knoten[n]

func _setzen(k: Dictionary, e: Dictionary) -> void:
	var fg: Dictionary = k["fg"]
	var w: Node3D = fg["wurzel"]
	var p: Vector2 = Netz.darstell_pos(e)
	if k["neu"]:
		k["alt"] = p
		k["neu"] = false
	var bewegt: Vector2 = p - (k["alt"] as Vector2)
	k["v"] = lerpf(float(k.get("v", 0.0)), bewegt.length() / maxf(get_process_delta_time(), 0.001), 0.15)   # Felder/s, geglättet
	w.position = Vector3(p.x, haupt.gelaende_obj.steh_hoehe(p.x, p.y), p.y)
	var geht: bool = Netz.laeuft(e)
	if bewegt.length() > 0.001:
		w.rotation.y = lerp_angle(w.rotation.y, atan2(bewegt.x, bewegt.y), 0.3)
	elif int(fg.get("blick_bis", 0)) > Time.get_ticks_msec():
		w.rotation.y = lerp_angle(w.rotation.y, float(fg.get("blick_ziel", w.rotation.y)), 0.25)   # im Kampf zum Gegner/Angreifer (kampf.gd)
	elif e.has("blick_rot"):
		w.rotation.y = lerp_angle(w.rotation.y, float(e["blick_rot"]), 0.2)   # Server-Blick, umgerechnet (vorher: der Rohwinkel als rotation.y – falsche Richtung)
	Formen.setzen(formen, fg, e)
	var clips: Dictionary = fg.get("form_clips", {})
	var tod: String = clips.get("tod", "tod")
	if bool(e.get("tot", false)) and fg.get("ap") is AnimationPlayer and fg.ap.has_animation(tod):
		haupt._anim(fg, tod)
	elif bool(e.get("tot", false)):
		# Modell ohne Todesbewegung: zur Seite kippen (kampf.tot_kippen Grad), damit man den Tod sieht
		haupt._anim(fg, fg["ruhe"])
		w.rotation.z = lerpf(w.rotation.z, deg_to_rad(Werte.zahl("kampf.tot_kippen", 80.0)), 0.12)
	else:
		var normal: String = _bewegungsclip(fg, float(k["v"]), fg["lauf"]) if _geht(fg, geht) else fg["ruhe"]
		haupt._anim(fg, _ueber(fg, clips.get(normal, normal)))
	k["alt"] = p

## Eigener Held: ändert sich die angelegte Ausrüstung (Inventar), wird die Figur neu aufgebaut
var _held_zeit := 0.0
func _held_pruefen(h: Dictionary) -> void:
	_held_zeit += get_process_delta_time()
	if _held_zeit < 0.5 or not (h.get("aussehen", null) is Dictionary):
		return
	_held_zeit = 0.0
	var ausr: Dictionary = Spielzustand.inventar.get("ausgeruestet", {}) if Spielzustand.inventar.get("ausgeruestet", {}) is Dictionary else {}
	var art: String = Aussehen.art_fuer(haupt.FIG, h["aussehen"], String(h.get("waffe", "schwert")), ausr)
	if String(haupt.held.get("art", "")) == art:
		return
	var alt: Node3D = haupt.held["wurzel"]
	var neu: Dictionary = haupt._figur_bauen(art)
	(neu["wurzel"] as Node3D).position = alt.position
	(neu["wurzel"] as Node3D).rotation = alt.rotation
	alt.name = "Held_alt"
	(neu["wurzel"] as Node3D).name = "Held"   # Trefferzahlen am Helden (ueberkopf.gd sucht „Held“)
	haupt.add_child(neu["wurzel"])
	alt.queue_free()
	haupt.held = neu

var _held_v := 0.0
func _process(dt: float) -> void:
	if Spielzustand.verbindung != "im_spiel" or haupt == null:
		return
	var h: Dictionary = Spielzustand.held
	if not h.is_empty() and haupt.held != null and not haupt.held.is_empty():
		_held_pruefen(h)
		var fg: Dictionary = haupt.held
		var w: Node3D = fg["wurzel"]
		var p: Vector2 = Netz.darstell_pos(h)
		var d: Vector2 = p - held_alt
		w.position = Vector3(p.x, haupt.gelaende_obj.steh_hoehe(p.x, p.y), p.y)
		if d.length() > 0.001:
			w.rotation.y = lerp_angle(w.rotation.y, atan2(d.x, d.y), 0.3)
		elif int(fg.get("blick_bis", 0)) > Time.get_ticks_msec():
			w.rotation.y = lerp_angle(w.rotation.y, float(fg.get("blick_ziel", w.rotation.y)), 0.25)   # im Kampf zum Ziel drehen (kampf.gd)
		_held_v = lerpf(_held_v, d.length() / maxf(dt, 0.001), 0.15)   # Felder/s, geglättet
		haupt._anim(fg, _ueber(fg, _bewegungsclip(fg, _held_v, fg["lauf"]) if _geht(fg, Netz.laeuft(h)) else _arbeit_anim(fg["ruhe"])))
		_werkzeug_pruefen(fg)
		held_alt = p
		if haupt.vorspann_obj == null or not haupt.vorspann_obj.aktiv:
			haupt._kamera_setzen()   # Kamera NACH der Heldenbewegung (main._process läuft vor diesem Knoten): sonst hängt sie ein Bild nach und ruckelt beim Drehen/Laufen
	for id in Spielzustand.spieler:
		var sp: Dictionary = Spielzustand.spieler[id]
		var ausr: Dictionary = sp.get("ausruestung", {}) if sp.get("ausruestung", {}) is Dictionary else {}
		_setzen(_sicherstellen("Spieler_%s" % str(id), Aussehen.art_fuer(haupt.FIG, sp.get("aussehen", {}) if sp.get("aussehen", {}) is Dictionary else {}, String(sp.get("waffe", "schwert")), ausr)), sp)
	for id in Spielzustand.gegner:
		var e: Dictionary = Spielzustand.gegner[id]
		_setzen(_sicherstellen("Gegner_%s" % str(id), _art_fuer(String(e.get("art", "")), "bandit_dolch")), e)
	# Feste NPCs (227): nur die im Umkreis, höchstens 3 neue je Bild – alle auf einmal wären auf dem Handy zu viel (Speicher, Ladezeit)
	var mitte: Vector2 = Vector2(h.get("pos", Vector2.ZERO)) if not h.is_empty() else Vector2(48, 38)
	var neu := 0
	for id in Spielzustand.npcs:
		var e: Dictionary = Spielzustand.npcs[id]
		var n := "Npc_%s" % str(id)
		var d2: float = (e.get("pos", Vector2.ZERO) as Vector2).distance_to(mitte)
		if d2 > NPC_HALTEN:
			if knoten.has(n):
				_weg(n)
			continue
		if not knoten.has(n):
			if d2 > NPC_RADIUS or neu >= 3:
				continue
			neu += 1
		_setzen(_sicherstellen(n, _art_fuer(String(e.get("art", "")), "npc_marktfrau")), e)


# ───────────────────────── Werkzeug in der Hand beim Sammeln (wie im Web: sammeln3d.ts → beilHieb) ─────────────────────────
## Server-Werkzeugkennung -> Dateiname unter modelle/utensilien (wie holz3d.ts BEIL_MODELL / berg3d.ts HACKEN_MODELL); Stufe „selten“ = ohne Zusatz
const WERKZEUG_STUFE := {"training": ".training", "einfach": ".gewoehnlich", "selten": "", "episch": ".episch", "legendaer": ".legendaer", "mythisch": ".mythisch"}
const WERKZEUG_STANDARD := {"holz": "holzbeil_training", "berg": "spitzhacke_training"}
const WERKZEUG_DREHUNG := Vector3(180, 0, 0)

static func werkzeug_datei(beruf: String, kennung: String) -> String:
	if beruf == "fisch":
		return "angelrute.glb"
	if not WERKZEUG_STANDARD.has(beruf):
		return ""   # mit der Hand (Kräuter, Flachs, Licht, Würmer …)
	if kennung == "":
		kennung = String(WERKZEUG_STANDARD[beruf])
	var basis := "holzbeil" if beruf == "holz" else "spitzhacke"
	var stufe := kennung.get_slice("_", 1) if "_" in kennung else ""
	return basis + String(WERKZEUG_STUFE.get(stufe, "")) + ".glb"

## Gewünscht ist das Werkzeug, solange der Server den Helden sammeln lässt; sonst Hände frei, Waffe und Schild zurück
func _werkzeug_pruefen(fg: Dictionary) -> void:
	var sa: Dictionary = Spielzustand.sammeln
	var soll := ""
	if bool(sa.get("aktiv", false)):
		soll = werkzeug_datei(String(sa.get("beruf", "")), String(sa.get("werkzeug", "")))
	if soll == String(fg.get("wz_soll", "")):
		return
	fg["wz_soll"] = soll   # nur bei Änderung neu anlegen (fehlt die Datei, nicht jedes Bild erneut versuchen)
	_werkzeug_weg(fg)
	if soll != "":
		_werkzeug_an(fg, soll)

func _werkzeug_weg(fg: Dictionary) -> void:
	var wz: Dictionary = fg.get("werkzeug", {})
	if wz.is_empty():
		return
	for nd in wz.get("knoten", []):
		if is_instance_valid(nd):
			(nd as Node).queue_free()
	for k in wz["weg"]:
		if is_instance_valid(k):
			(k as Node3D).visible = true
	fg.erase("werkzeug")

func _skelett_von(n: Node) -> Skeleton3D:
	var stapel: Array = [n]
	while not stapel.is_empty():
		var c: Node = stapel.pop_back()
		if c is Skeleton3D:
			return c
		stapel.append_array(c.get_children())
	return null

func _werkzeug_an(fg: Dictionary, datei: String) -> bool:
	var sk := _skelett_von(fg["wurzel"])
	if sk == null or sk.find_bone("RightHand") < 0:
		return false
	# Wie im Web (held3d.ts beilAnhaengen/werkzeugTeil): das Werkzeug ist dasselbe Waffenteil der Figur (waffe.holzbeil.<stufe> …), das sie angelegt in der Hand trägt – gleiche Lage und Größe
	var g := "frau" if String((Spielzustand.held.get("aussehen", {}) as Dictionary).get("g", "mann")) == "frau" else "mann"
	var teil := "res://modelle/figuren/held5%s_teile/waffe.%s.glb" % [g, datei.trim_suffix(".glb")]
	if ResourceLoader.exists(teil):
		var vorher: Array = sk.get_children()
		haupt._teil_anhaengen(sk, teil)
		var neu: Array = []
		for c in sk.get_children():
			if not vorher.has(c):
				neu.append(c)
		if not neu.is_empty():
			var weg2: Array = []
			for c in vorher:
				if c is BoneAttachment3D:
					for k in c.get_children():
						if String(k.name).begins_with("waffe") or String(k.name).begins_with("schild"):
							if (k as Node3D).visible:
								(k as Node3D).visible = false
								weg2.append(k)
			fg["werkzeug"] = {"datei": datei, "knoten": neu, "weg": weg2}
			return true
	# Ersatz (Teil fehlt, z. B. Angelrute/Hammer): Werkzeug-Modell frei in die Hand
	var pfad := "res://modelle/utensilien/" + datei
	if not ResourceLoader.exists(pfad):
		return false
	var ba := BoneAttachment3D.new()
	ba.bone_name = "RightHand"
	sk.add_child(ba)
	var m: Node3D = (load(pfad) as PackedScene).instantiate()
	ba.add_child(m)
	var gross := 0.001
	var stapel: Array = [m]
	var kasten := AABB()
	var erster := true
	while not stapel.is_empty():
		var c: Node = stapel.pop_back()
		stapel.append_array(c.get_children())
		if c is MeshInstance3D:
			var b: AABB = (c as MeshInstance3D).get_aabb()
			kasten = b if erster else kasten.merge(b)
			erster = false
	if not erster:
		gross = maxf(gross, maxf(kasten.size.x, maxf(kasten.size.y, kasten.size.z)))
	m.scale = Vector3.ONE * (0.55 / gross)   # etwa armlang, wie im Darsteller-Betrieb
	m.position = Vector3(0, 0.05, 0)
	m.rotation_degrees = WERKZEUG_DREHUNG
	var weg: Array = []
	for c in sk.get_children():
		if c is BoneAttachment3D and c != ba:
			for k in c.get_children():
				if String(k.name).begins_with("waffe") or String(k.name).begins_with("schild"):
					if (k as Node3D).visible:
						(k as Node3D).visible = false
						weg.append(k)
	fg["werkzeug"] = {"datei": datei, "knoten": [ba], "weg": weg}
	return true
