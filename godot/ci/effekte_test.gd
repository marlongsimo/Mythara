extends Node3D
## Test (godot --headless --path godot res://ci/effekte_test.tscn): Effekt-Baukasten (Nutzer 17.12.: Effekte ohne Build). Prüft die Rezepte in
## netz/effekte.json (nur bekannte Bausteine, Farben lesbar, jede Gruppe mit _standard), Rückfall bei unbekanntem Namen, und dass Ansage-Felder,
## Spezial- und Ereignis-Effekte tatsächlich Knoten in die Welt setzen.
const BAUSTEINE := ["feld", "ring", "spirale", "strahl", "stoss", "siegel", "wolke", "licht", "wackeln", "bewegung", "text", "ranken", "bruch", "partikel", "szene"]
var fehler := 0
var held := {}
func _h(_x: float, _z: float) -> float: return 0.0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var cam := Camera3D.new()
	add_child(cam)
	var fakefig := Node.new()
	fakefig.set("knoten", {})
	var kampf = load("res://figuren/kampf.gd").new()
	add_child(kampf)
	kampf.haupt = self
	kampf.fig = fakefig
	var E = load("res://figuren/effekte.gd").new()
	add_child(E)
	E.starten(self, kampf)
	var bild = JSON.parse_string(FileAccess.get_file_as_string(kampf.BILD_DATEI))
	_pruef(kampf.bild_gueltig(bild), "Kampfbild hat gültige Werte")
	var kaputt: Dictionary = bild.duplicate(true)
	kaputt.partikel.ranken[0].anzahl = 100000
	_pruef(not kampf.bild_gueltig(kaputt), "Teilchenlimit greift")
	kaputt = bild.duplicate(true)
	kaputt.waffen.stab = 5
	_pruef(not kampf.bild_gueltig(kaputt), "Ungültiger Clip abgelehnt")
	var vorher := get_child_count()
	kampf.partikel(Vector3.ZERO, "ranken")
	_pruef(get_child_count() == vorher + 2, "Ranken mit zwei Partikelschichten")
	# Rezepte
	var unbekannt := []
	for g in ["ansage", "spezial", "ereignis"]:
		_pruef((E.R.get(g, {}) as Dictionary).has("_standard"), "Gruppe %s hat _standard" % g)
		for n in E.R[g]:
			for t in E.R[g][n].get("teile", []):
				if not String(t.get("art", "")) in BAUSTEINE:
					unbekannt.append("%s/%s: %s" % [g, n, t.get("art")])
	_pruef(unbekannt.is_empty(), "nur bekannte Bausteine %s" % str(unbekannt))
	_pruef(E.farbe("eis", "normal") == Color("4aa8ff") and E.farbe(null, "sand") == Color("e0b030") and E.farbe("#123456", "x") == Color("123456"), "Farben: Element, Standard, #rrggbb")
	_pruef(E.rezept("ansage", "Gibt-es-nicht") == E.R["ansage"]["_standard"], "unbekannte Ansage → _standard")
	for n in ["Rundumschlag", "Frostnova", "Stampf-Ring", "Sturzflug", "Treibsand"]:
		_pruef(E.rezept("ansage", n).get("teile", []).size() >= 4, "Ansage %s hat ein Rezept" % n)
	for n in ["wirbelwind", "arkansiegel", "eisenschuss", "ranken", "bruch"]:
		_pruef(E.R["spezial"].has(n), "Spezial %s hat ein Rezept" % n)
	# Abspielen: Ansage mit Feldern → Bodenfelder (MultiMesh) und Text sofort
	var vor := get_child_count()
	var felder := [Vector2(1, 1), Vector2(2, 1), Vector2(1, 2)]
	var n: int = E.ausloesen("ansage", "Stampf-Ring", {"quelle": Vector3(0, 0, 0), "quelle_fg": {}, "felder": felder, "t": 0.3, "name": "Stampf-Ring"})
	await get_tree().process_frame
	var mm := 0
	var txt := 0
	for c in get_children():
		if c is MultiMeshInstance3D and (c as MultiMeshInstance3D).multimesh.instance_count == 3: mm += 1
		if c is Label3D and (c as Label3D).text.begins_with("Stampf-Ring"): txt += 1
	_pruef(n >= 4 and mm == 1 and txt == 1, "Ansage: %d Teile, Felder (3) und Schriftzug in der Welt" % n)
	var rot := false
	for c in get_children():
		if c is MultiMeshInstance3D:
			var fc: Color = ((c as MultiMeshInstance3D).material_override as StandardMaterial3D).albedo_color
			rot = absf(fc.r - Color("ff3a2a").r) < 0.02 and absf(fc.g - Color("ff3a2a").g) < 0.02
	_pruef(rot, "Warnfelder rot, auch beim Stein-Element (Stampf-Ring)")
	await get_tree().create_timer(0.6).timeout
	var nach_einschlag := get_child_count()
	_pruef(nach_einschlag > vor, "Einschlag-Effekte nach t erschienen (%d → %d Knoten)" % [vor, nach_einschlag])
	# Spezial mit Ziel: Strahl, Siegel, Spirale
	for s in ["eisenschuss", "arkansiegel", "wirbelwind"]:
		var c0 := get_child_count()
		E.ausloesen("spezial", s, {"quelle": Vector3(0, 0, 0), "quelle_fg": {}, "ziel": Vector3(3, 0, 0), "ziel_fg": {}, "t": 0.0})
		await get_tree().process_frame
		_pruef(get_child_count() > c0, "Spezial %s setzt Effekte (%d → %d)" % [s, c0, get_child_count()])
	# Heilort-Markierung: Boss mit Heilorten da → grüner Kreis; weg → Kreis weg
	Spielzustand.gegner = {77: {"art": "oberster_rabenpriester", "pos": Vector2.ZERO}}
	E.marken_pruefen()
	_pruef(E._marken.size() == 1, "Heilort des Bosses markiert (%d)" % E._marken.size())
	Spielzustand.gegner = {}
	E.marken_pruefen()
	_pruef(E._marken.is_empty(), "Boss weg: Markierung weg")
	# Ereignis ohne Rezept → leerer Standard, kein Fehler
	_pruef(E.ausloesen("ereignis", "gibtsnicht", {"quelle": Vector3.ZERO}) == 0, "unbekanntes Ereignis: nichts, kein Fehler")
	# Barrierefreiheit: Spieler schaltet „Kampfeffekte“ aus → Warnfelder bleiben, Partikel nicht
	var cf := ConfigFile.new()
	var cfg_vorher := cf.load("user://hud_einstellungen.cfg") == OK
	var fx_vorher = cf.get_value("anzeige", "fx", true)
	cf.set_value("anzeige", "fx", false)
	cf.save("user://hud_einstellungen.cfg")
	await get_tree().create_timer(0.5).timeout   # verzögerte Teile der Spezial-Rezepte oben erst abwarten
	var c1 := get_child_count()
	E.ausloesen("ansage", "Frostnova", {"quelle": Vector3.ZERO, "quelle_fg": {}, "felder": felder, "t": 0.0, "name": "Frostnova"})
	await get_tree().process_frame
	var felder_da := false
	var teilchen := false
	for i in range(c1, get_child_count()):
		var c := get_child(i)
		if c is MultiMeshInstance3D: felder_da = true
		if c is CPUParticles3D: teilchen = true
	_pruef(felder_da and not teilchen, "Kampfeffekte aus: Warnfelder ja, Partikel nein")
	cf.set_value("anzeige", "fx", fx_vorher)
	if cfg_vorher: cf.save("user://hud_einstellungen.cfg")
	else: DirAccess.remove_absolute(ProjectSettings.globalize_path("user://hud_einstellungen.cfg"))
	# Abschalter
	Werte.setzen({"effekte": {"an": false}})
	_pruef(E.ausloesen("ansage", "Frostnova", {"quelle": Vector3.ZERO, "felder": felder, "t": 0.2}) == 0, "Schalter effekte.an aus: nichts")
	Werte.setzen(null)
	print("EFFEKTE: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
