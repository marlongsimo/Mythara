extends Node3D
## Ausgeweitete Kampfprüfung (Leitstelle 17.12.): alle Szenen aus ci/daten/kampf_szenen.json (Kampfcode des Servers, ci/kampf_szenen.mjs)
## laufen durch Netz._zustand wie im Spiel. Für JEDES Server-Ereignis wird festgehalten, was die App zeigt; am Ende eine Tabelle
## Ereignis → erwartet → gezeigt/gesamt. Fehlt etwas, ist der Test rot. Aufruf: godot --headless --path godot res://ci/kampf_szenen_test.tscn
var held := {}
var FIG := {"held": {"angriff": ""}}
func _h(_x: float, _z: float) -> float: return 0.0
class FakeFig extends Node:
	var knoten := {}

func _figur(name: String) -> Dictionary:
	var w := Node3D.new()
	w.name = name
	add_child(w)
	var ap := AnimationPlayer.new()
	w.add_child(ap)
	var bib := AnimationLibrary.new()
	for c in ["stich", "ruhe", "angriff", "treffer", "tod", "spezial_speer", "spezial_stab", "spezial_bogen", "spezial_buch", "spezial_schildbogen", "hieb1h", "bogen", "zauber_stab"]:
		bib.add_animation(c, Animation.new())
	ap.add_animation_library("", bib)
	return {"wurzel": w, "ap": ap, "anim": "ruhe"}

func _ready() -> void:
	var D: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://ci/daten/kampf_szenen.json"))
	var tab := {}   # "ereignis|erwartet" → [gezeigt, gesamt, szenen]
	var zaehle := func(k: String, ok: bool, sz: String):
		if not tab.has(k): tab[k] = [0, 0, {}]
		tab[k][1] += 1
		if ok: tab[k][0] += 1
		else: tab[k][2][sz] = true
	for S in D["szenen"]:
		var sz := String(S["name"])
		for c in get_children(): c.queue_free()
		await get_tree().process_frame
		Spielzustand.held = {}
		Spielzustand.gegner = {}
		Spielzustand.spieler = {}
		Netz._sterbend = {}
		Netz._zone = {"x0": 6400.0, "y0": 6400.0}
		var H := int(S["held"])
		Netz._held_id = H
		Werte.setzen({"kampf": {"angriff_sperre": 0.0}})
		held = _figur("Held")
		var fig := FakeFig.new()
		add_child(fig)
		var kampf = load("res://figuren/kampf.gd").new()
		add_child(kampf)
		kampf.starten(self, fig)
		var uk = load("res://hud/ueberkopf.gd").new()
		add_child(uk)
		var fgs := {}
		for gid in [S.get("gegner"), S.get("gegner2"), S.get("mitspieler")]:
			if gid == null: continue
			var nm := ("Spieler_%d" if gid == S.get("mitspieler") else "Gegner_%d") % int(gid)
			fgs[int(gid)] = _figur(nm)
			fig.knoten[nm] = {"fg": fgs[int(gid)]}
		var app: Array = []
		var f := func(e): app.append(e)
		Spielzustand.kampf_ereignis.connect(f)
		for T in S["takte"]:
			var z: Dictionary = T["z"]
			app.clear()
			uk._zahlen.clear()
			var zahlen_vor: int = 0
			held.erase("ueber")
			for k in fgs: (fgs[k] as Dictionary).erase("ueber")
			var held_tot_vor := bool(Spielzustand.held.get("tot", false))
			Netz._zustand(z)
			var neu_zahlen: Array = uk._zahlen.slice(zahlen_vor)
			if held_tot_vor and not bool(Spielzustand.held.get("tot", true)):
				zaehle.call("Held steht wieder auf (w[10] 1→0)|Held lebt, Ereignis „wiederbelebt“", app.any(func(q): return String(q.get("a", "")) == "wiederbelebt"), sz)
			for ev in z.get("ev", []):
				var a := String(ev.get("a", ""))
				var id := int(ev.get("id", -1))
				var wer := "held" if id == H else ("mitspieler" if id == int(S.get("mitspieler", -9)) else "gegner")
				match a:
					"schaden", "block", "null":
						var zahl_da := neu_zahlen.any(func(q): return int(q["ziel"]) == id)
						zaehle.call("%s am %s|Zahl über dem Getroffenen" % [a, wer], zahl_da and uk._figur(id) != null, sz)
					"hieb":
						var fg: Dictionary = held if id == H else fgs.get(id, {})
						zaehle.call("hieb (%s)|Angriffsbewegung des Angreifers" % wer, String(fg.get("ueber", "")) != "", sz)
					"tot":
						if id == H:
							zaehle.call("tot (eigener Held)|Held liegt (tot) und Meldung", bool(Spielzustand.held.get("tot", false)), sz)
						else:
							zaehle.call("tot (gegner)|Gegner bleibt kurz tot stehen", Spielzustand.gegner.has(id) and bool(Spielzustand.gegner[id].get("tot", false)), sz)
					"spezial":
						zaehle.call("spezial|Spezialbewegung am Helden", String(held.get("ueber", "")).begins_with("spezial_"), sz)
					"heil":
						zaehle.call("heil|grüne +Zahl", neu_zahlen.any(func(q): return int(q["ziel"]) == id), sz)
					"text":
						zaehle.call("text|Schriftzug über der Figur", neu_zahlen.any(func(q): return int(q["ziel"]) == id and q.has("text")), sz)
					"splitter":
						zaehle.call("splitter (Fund)|„◈ +n“ an der Fundstelle", neu_zahlen.any(func(q): return q.get("ort") is Vector2 and String(q.get("text", "")).contains(str(int(ev.get("n", 0))))), sz)
					"ansage":
						pass   # Warnfelder, Name, Bewegung: Effekt-Baukasten #664 (eigener Test ci/effekte_test)
		Spielzustand.kampf_ereignis.disconnect(f)
	Werte.setzen(null)
	# Heilung kommt in den Szenen nicht vor: einzeln wie vom Server ({a:"heil", id, n} → art heilung)
	var uk2 = load("res://hud/ueberkopf.gd").new()
	add_child(uk2)
	Spielzustand.kampf_ereignis.emit({"art": "heilung", "ziel_id": 5, "wert": 7})
	zaehle.call("heil|grüne +Zahl", uk2._zahlen.size() == 1 and String(uk2._zahlen[0].get("text", "")) == "+7", "einzeln")
	# Erlaubt-Liste: alte Würfelspiel-Texte erscheinen nicht
	var vor3: int = uk2._zahlen.size()
	for tx in ["Giftklinge", "Jägermal", "von hinten", "erstarrt", "flieht"]:
		Spielzustand.kampf_ereignis.emit({"art": "text", "ziel_id": 5, "t": tx})
	zaehle.call("text (Würfelspiel: Giftklinge, Jägermal …)|NICHT gezeigt (kampf.texte_erlaubt)", uk2._zahlen.size() == vor3, "einzeln")
	Spielzustand.kampf_ereignis.emit({"art": "text", "ziel_id": 5, "t": "Eisenschuss +4"})
	zaehle.call("text (Spezialname)|gezeigt", uk2._zahlen.size() == vor3 + 1, "einzeln")
	for tx in ["Kämpft schon mit jemand anderem", "unerreichbar", "Nachhall", "Seelenzug", "Seelenbrand"]:   # Nutzer 17.12.: diese Hinweise bleiben (sim.ts 346/415/678)
		var v: int = uk2._zahlen.size()
		Spielzustand.kampf_ereignis.emit({"art": "text", "ziel_id": 5, "t": tx})
		zaehle.call("text (Hinweis „%s“)|gezeigt" % tx, uk2._zahlen.size() == v + 1, "einzeln")
	var fehlt := 0
	print("\nTABELLE Ereignis | erwartet | gezeigt/gesamt | fehlt in")
	var keys := tab.keys()
	keys.sort()
	for k in keys:
		var t: Array = tab[k]
		var p := String(k).split("|")
		print("| %s | %s | %d/%d | %s" % [p[0], p[1], t[0], t[1], ", ".join(t[2].keys())])
		if t[0] < t[1]: fehlt += 1
	print("KAMPF_SZENEN: ", "ok" if fehlt == 0 else "FEHLER (%d Zeilen unvollständig)" % fehlt)
	get_tree().quit(1 if fehlt else 0)
