extends RefCounted
## Aussehen des Helden (shared/aussehen.ts: g, frisur, bart, haar, haut) -> Figurenart im FIG-Verzeichnis von main.gd.
## Grundfigur (leeres Aussehen) = Mann, Undercut, dunkelbraunes Haar. Hautton: fertig gefärbte Körpertextur (held5<g>.haut.<farbe>.webp) statt des Standard-Körpers.

const HAAR := {"schwarz": [34, 30, 28], "dunkelbraun": [72, 46, 28], "hellbraun": [156, 108, 64], "grau": [158, 156, 152], "orange": [200, 100, 44]}
const WAFFEN := {
	"schwert": {"teile": ["waffe.schwert.ritter", "schild.rund"], "ruhe": "ruhe", "lauf": "laufen"},
	"bogen": {"teile": ["waffe.bogen.jagd"], "ruhe": "ruhe_bogen", "lauf": "laufen_bogen"},
	"stab": {"teile": ["waffe.stab.hirte"], "ruhe": "ruhe_2h", "lauf": "laufen_2h"},   # Stab senkrecht (mit „ruhe“ steckte die Spitze im Boden, Build 114)
}
## Haltung je Waffenart (Etappe 1, Nischenwaffen; Clips des Helden v5): ruhe/lauf/angriff. Andere Waffenarten behalten die Haltung ihrer Grundart (WAFFEN).
const HALTUNG := {
	"Speer": {"ruhe": "ruhe_2h", "lauf": "laufen_2h", "angriff": "stich2h"},
	"Sense": {"ruhe": "ruhe_2h", "lauf": "laufen_2h", "angriff": "hieb2h"},
	"Zauberbuch": {"ruhe": "ruhe_buch", "lauf": "laufen_buch", "angriff": "zauber_buch"},
	"Schildbogen": {"ruhe": "ruhe_bogen", "lauf": "laufen_bogen", "angriff": "bogen"},
	"Stab": {"ruhe": "ruhe_2h", "lauf": "laufen_2h", "angriff": "zauber_stab"},   # alle Stäbe (Hirtenstab, Waldgottstab …) senkrecht
}
## Haltung für die angelegte Waffe (Gegenstand-id) oder {}
static func haltung(waffe_id: String) -> Dictionary:
	if waffe_id == "":
		return {}
	var g: Dictionary = Netz.gegenstand(waffe_id)
	var art := String(g.get("art", ""))
	var h: Dictionary = HALTUNG.get(art, {}).duplicate()
	h.merge(Werte.tabelle("haltung.art." + art, {}), true)   # nachladbar: Haltung je Waffenart (Nutzer 16.12.)
	h.merge(Werte.tabelle("haltung.waffe." + waffe_id, {}), true)   # nachladbar: Haltung/Griff einer einzelnen Waffe (Vorrang vor der Art)
	return h

## Griff in der Hand (nachladbar): Versatz in Feldern (x, y, z) und Drehung in Grad (x, y, z) aus „versatz“/„dreh“ der Haltung; Standard 0 = unverändert.
## Wird mit „griff_versatz“/„griff_dreh“ in den Figureneintrag geschrieben; angewendet beim Anhängen der Waffenteile (skripte/main.gd).
static func _vektor(h: Dictionary, schluessel: String) -> Vector3:
	var l = h.get(schluessel, [])
	if l is Array and (l as Array).size() >= 3:
		return Vector3(float(l[0]), float(l[1]), float(l[2]))
	return Vector3.ZERO
static var _daten: Dictionary = {}
static var _ausr: Dictionary = {}   # Gegenstand -> {mann|frau: {teile, verdeckt, haar, bart, platz}} (bauen_ausruestung.py)

static func _ausr_lesen() -> void:
	if _ausr.is_empty() and FileAccess.file_exists("res://daten/ausruestung.json"):
		_ausr = JSON.parse_string(FileAccess.get_file_as_string("res://daten/ausruestung.json"))

static func _lesen() -> void:
	if _daten.is_empty() and FileAccess.file_exists("res://daten/held_aussehen.json"):
		_daten = JSON.parse_string(FileAccess.get_file_as_string("res://daten/held_aussehen.json"))

## Meldet die Figurenart in fig an (falls neu) und gibt ihren Schlüssel zurück
## ausr: angelegte Gegenstände {platz: gegenstand_id}; leer = Grundausrüstung (Startwaffe)
## Teile-Namen der Seite („ruestung.brust.plattenpanzer.mythisch“, „waffe.eidschwert.legendaer“ …) -> {platz: gegenstand} für art_fuer()
static func ausr_aus_teilen(g: String, teile: Array) -> Dictionary:
	_ausr_lesen()
	if g != "frau":
		g = "mann"
	var soll := {}
	for t in teile:
		soll[String(t)] = true
	var best := {}   # platz -> [gegenstand, Anzahl Teile]
	for gid in _ausr:
		var e = (_ausr[gid] as Dictionary).get(g)
		if e == null:
			continue
		var tl: Array = e["teile"]
		if tl.is_empty():
			continue
		# Die Seite schickt die EBENEN-Namen der Gegenstände („ruestung.brust.eisenwacht“), die Teile-Dateien heißen oft anders („…plattenpanzer.selten“):
		# passt der Gegenstand, wenn alle seine Ebenen ODER alle seine Teile-Namen gesendet wurden
		var alle := true
		for t in e.get("ebenen", tl):
			if not soll.has(String(t)):
				alle = false
				break
		if not alle:
			alle = true
			for t in tl:
				if not soll.has(String(t)):
					alle = false
					break
		if not alle:
			continue
		var pl := String(e["platz"])
		if not best.has(pl) or tl.size() > int(best[pl][1]):
			best[pl] = [gid, tl.size()]
	var r := {}
	for pl in best:
		r[pl] = best[pl][0]
	return r

static func art_fuer(fig: Dictionary, a: Dictionary, waffe: String = "schwert", ausr: Dictionary = {}) -> String:
	_lesen()
	_ausr_lesen()
	var g := String(a.get("g", "mann"))
	if g != "frau":
		g = "mann"
	if _daten.is_empty() or not _daten.has(g):
		return "held"
	var D: Dictionary = _daten[g]
	var fr := String(a.get("frisur", "undercut"))
	fr = String(D["frisur_alt"].get(fr, fr))
	if not D["frisuren"].has(fr) and fr != "glatze":
		fr = "undercut" if g == "mann" else "bob"
	var bt := String(a.get("bart", "ohne"))
	bt = String(D["bart_alt"].get(bt, bt)) if g == "mann" else "ohne"
	var hf := String(a.get("haar", "dunkelbraun"))
	if not HAAR.has(hf):
		hf = "dunkelbraun"
	if not WAFFEN.has(waffe):
		waffe = "schwert"
	var ob := String(a.get("oberteil", String(D.get("oberteil", {}).get("standard", "leinen"))))
	if not (D.get("oberteil", {}).get("farben", []) as Array).has(ob):
		ob = String(D.get("oberteil", {}).get("standard", "leinen"))
	var hautf := String(a.get("haut", "mittel"))
	if not ["hell", "mittel", "oliv", "braun", "dunkel"].has(hautf):
		hautf = "mittel"
	# Angelegtes: Teile je Gegenstand (Rüstung, Helm, Waffe, Schild); verdeckte Körperstellen und Haar/Bart entfallen unter Helm und Rüstung
	var teile_x: Array = []
	var amulett := ""
	var verdeckt: Array = []
	var haar_an := true
	var bart_an := true
	var ids: Array = []
	for platz in ausr:
		var gid := String(ausr[platz])
		if _ausr.has(gid) and (_ausr[gid] as Dictionary).has(g):
			if String((_ausr[gid][g] as Dictionary).get("amulett", "")) != "":
				amulett = "res://modelle/schmuck/%s.glb" % String(_ausr[gid][g]["amulett"])   # #234: sichtbar getragen (figuren/amulett.gd); zählt nicht als Teil
				continue
			ids.append(gid)
	ids.sort()
	for gid in ids:
		var E: Dictionary = _ausr[gid][g]
		for t in E["teile"]:
			if not teile_x.has(t):
				teile_x.append(t)
		for v in E["verdeckt"]:
			if not verdeckt.has(v):
				verdeckt.append(v)
		haar_an = haar_an and bool(E["haar"])
		bart_an = bart_an and bool(E["bart"])
	var key := "held_%s_%s_%s_%s_%s_%s_%s_%s" % [g, fr, bt, hf, waffe, hautf, ob, ",".join(ids)] + ("_" + amulett.get_file().get_basename() if amulett != "" else "")
	if fig.has(key):
		return key
	var w: Dictionary = WAFFEN[waffe].duplicate()
	w.merge(Werte.tabelle("haltung.start." + waffe, {}), true)   # nachladbar: Haltung der Startwaffe
	var hl := haltung(String(ausr.get("waffe", "")))
	if not hl.is_empty():   # Nischenwaffe: eigene Haltung (zweihändig, Buch, Schildbogen)
		w["ruhe"] = hl.get("ruhe", w["ruhe"])   # nur Versatz/Drehung in der Datei: Grundhaltung bleibt
		w["lauf"] = hl.get("lauf", w["lauf"])
	var sicht: Array = []
	var gebaut := [143, 144, 141]   # v5: graue Baufarbe der Haar-/Bartnetze
	var bart_gebaut := [143, 144, 141]
	if fr != "glatze" and D["frisuren"].has(fr):
		if haar_an:
			sicht.append(String(D["frisuren"][fr][0]))
		gebaut = D["frisuren"][fr][1]
	if bt != "ohne" and D["baerte"].has(bt) and bart_an:
		sicht.append(String(D["baerte"][bt][0]))
		bart_gebaut = D["baerte"][bt][1]
	var c: Array = HAAR[hf]
	fig[key] = {"pfad": "res://modelle/figuren/held5%s.glb" % g, "h": 2.0, "tempo": 5.0, "ruhe": w["ruhe"], "lauf": w["lauf"], "angriff": String(hl.get("angriff", "")),
		"griff_versatz": _vektor(hl if hl.has("versatz") else w, "versatz"), "griff_dreh": _vektor(hl if hl.has("dreh") else w, "dreh"),
		"aus": ["kopf.haar.", "kopf.bart."], "sicht": sicht,
		"haar": Color8(c[0], c[1], c[2]), "haar_gebaut": Color8(gebaut[0], gebaut[1], gebaut[2]), "bart_gebaut": Color8(bart_gebaut[0], bart_gebaut[1], bart_gebaut[2]),
		"amulett": amulett,
		"teile": teile_x if not ids.is_empty() else w["teile"], "verdeckt": verdeckt, "teile_ordner": "held5%s_teile" % g,
		"haut": "res://modelle/figuren/held5%s.haut.%s.webp" % [g, hautf],
		"oberteil_grund": "res://modelle/figuren/held5%s.oberteil.grund.%s.webp" % [g, ob],
		"oberteil_training": "res://modelle/figuren/held5%s.oberteil.training.%s.webp" % [g, ob]}
	return key
