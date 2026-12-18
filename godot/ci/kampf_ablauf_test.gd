extends Node3D
## Test (godot --headless --path godot res://ci/kampf_ablauf_test.tscn): Kampfablauf Ende zu Ende mit ECHTEN Server-Zuständen
## (ci/daten/kampf_mitschnitt_nah.json, aufgenommen mit ci/kampf_mitschnitt.mjs gegen realtime/server/dist). Die Zustände laufen durch
## Netz._zustand wie im Spiel. Prüft (Leitstelle 17.12. „Irgendwas stimmt beim Kämpfen nicht“):
##  a) jeder Schaden am Gegner kommt mit Lage an – auch der TÖDLICHE (der Gegner fällt im selben Zustand aus „w“)
##  b) nach „tot“ bleibt der Gegner kampf.tot_nachlauf s als tot stehen (Todesbewegung/Kippen), danach ist er weg
##  c) Trefferzahlen: tödlicher Treffer am Gegner und Treffer am EIGENEN Helden bekommen einen Fleck an einer Figur (Knoten „Held“)
##  d) Angriffsbewegung des Helden nur bei eigenem „hieb“, Gegner-„hieb“ bewegt den Gegner
var fehler := 0
var held := {}
var FIG := {}
func _h(_x: float, _z: float) -> float: return 0.0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

class FakeFig extends Node:
	var knoten := {}

func _figur(clips: Array, name: String) -> Dictionary:
	var w := Node3D.new()
	w.name = name
	add_child(w)
	var ap := AnimationPlayer.new()
	w.add_child(ap)
	var bib := AnimationLibrary.new()
	for c in clips:
		bib.add_animation(c, Animation.new())
	ap.add_animation_library("", bib)
	return {"wurzel": w, "ap": ap, "anim": "ruhe"}

func _ready() -> void:
	var D: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://ci/daten/kampf_mitschnitt_nah.json"))
	var H := int(D["held_id"])
	var G := int(D["gegner"])
	Netz._zone = D["zone"]
	Netz._held_id = H
	Spielzustand.held = {}
	Spielzustand.gegner = {}
	held = _figur(["stich", "ruhe"], "Held")
	var fig := FakeFig.new()
	add_child(fig)
	var gfg := _figur(["angriff", "treffer", "ruhe"], "Gegner_%d" % G)
	fig.knoten["Gegner_%d" % G] = {"fg": gfg}
	var kampf = load("res://figuren/kampf.gd").new()
	add_child(kampf)
	kampf.starten(self, fig)
	var uk = load("res://hud/ueberkopf.gd").new()
	add_child(uk)
	var app: Array = []
	Spielzustand.kampf_ereignis.connect(func(e): app.append(e.duplicate()))
	var held_hiebe := 0
	var held_bewegungen := 0
	var gegner_hiebe := 0
	var gegner_bewegt := 0
	Werte.setzen({"kampf": {"angriff_sperre": 0.0}})   # Zustände laufen hier ohne Wartezeit durch; die Sperre prüft (e) eigens
	var Z: Array = D["zustaende"]
	var ti := int(D["tot_index"])
	for i in Z.size():
		var z: Dictionary = Z[i]["z"]
		held.erase("ueber"); gfg.erase("ueber")
		var hb := 0
		var gb := 0
		for ev in z.get("ev", []):
			if String(ev.get("a")) == "hieb" and int(ev.get("id")) == H: hb += 1
			if String(ev.get("a")) == "hieb" and int(ev.get("id")) == G: gb += 1
		Netz._zustand(z)
		held_hiebe += hb
		gegner_hiebe += gb
		if String(held.get("ueber", "")) == "stich": held_bewegungen += 1
		if String(gfg.get("ueber", "")) == "angriff": gegner_bewegt += 1
		if i == ti:
			_pruef(Spielzustand.gegner.has(G) and bool(Spielzustand.gegner[G].get("tot", false)), "b) nach dem tödlichen Treffer: Gegner %d noch da und tot" % G)
	# a) Schaden am Gegner mit Lage – auch der letzte
	var schaden_g := app.filter(func(e): return String(e.get("art")) == "schaden" and int(e.get("ziel_id")) == G)
	var ohne_lage := schaden_g.filter(func(e): return not e.has("pos"))
	_pruef(schaden_g.size() > 0 and ohne_lage.is_empty(), "a) alle %d Schäden am Gegner mit Lage (ohne: %d) – auch der tödliche" % [schaden_g.size(), ohne_lage.size()])
	# c) Flecken: tödlicher Treffer und Treffer am Helden haben eine Figur
	var held_treffer := app.filter(func(e): return String(e.get("art")) in ["schaden", "verfehlt"] and int(e.get("ziel_id")) == H).size()
	_pruef(held_treffer > 0 and uk._figur(H) != null and (uk._figur(H) as Node).name == "Held", "c) %d Treffer am eigenen Helden, Fleck findet den Knoten „Held“" % held_treffer)
	_pruef(uk._figur(G) != null, "c) Fleck des tödlichen Treffers findet den Gegner noch")
	_pruef('.name = "Held"' in FileAccess.get_file_as_string("res://skripte/main.gd") and '.name = "Held"' in FileAccess.get_file_as_string("res://figuren/figuren.gd"), "c) Hauptszene und Umbau nennen den Heldenknoten „Held“ (sonst fehlen die Zahlen am Helden)")
	# d) Bewegungen
	_pruef(held_hiebe > 0 and held_bewegungen == held_hiebe, "d) Held: %d eigene hiebe → %d Angriffsbewegungen" % [held_hiebe, held_bewegungen])
	_pruef(gegner_hiebe > 0 and gegner_bewegt == gegner_hiebe, "d) Gegner: %d hiebe → %d Angriffsbewegungen, Held bleibt dabei ruhig" % [gegner_hiebe, gegner_bewegt])
	# e) Doppelstart-Sperre: zwei eigene hiebe 0,1 s nacheinander (Netzruckler) → eine Bewegung, die weiterläuft
	Werte.setzen(null)
	held.erase("hieb_sperre_bis")
	held.erase("ueber")
	Spielzustand.kampf_ereignis.emit({"art": "hieb", "ziel_id": H, "ich": true})
	var bis1 := int(held.get("ueber_bis", 0))
	await get_tree().create_timer(0.1).timeout
	Spielzustand.kampf_ereignis.emit({"art": "hieb", "ziel_id": H, "ich": true})
	_pruef(int(held.get("ueber_bis", 0)) == bis1, "e) zweiter hieb nach 0,1 s startet die Bewegung nicht neu (kampf.angriff_sperre)")
	# b) nach dem Nachlauf weg
	await get_tree().create_timer(Werte.zahl("kampf.tot_nachlauf", 1.6) + 0.2).timeout
	var letzter: Dictionary = (Z[-1]["z"] as Dictionary).duplicate(true)
	letzter["ev"] = []
	Netz._zustand(letzter)
	_pruef(not Spielzustand.gegner.has(G), "b) nach kampf.tot_nachlauf ist der Gegner weg")
	print("KAMPF_ABLAUF: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
