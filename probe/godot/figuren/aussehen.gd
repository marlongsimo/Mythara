extends RefCounted
## Aussehen des Helden (shared/aussehen.ts: g, frisur, bart, haar, haut) -> Figurenart im FIG-Verzeichnis von main.gd.
## Grundfigur (leeres Aussehen) = Mann, Undercut, dunkelbraunes Haar. Hautton: fertig gefärbte Körpertextur (held4<g>.haut.<farbe>.webp) statt des Standard-Körpers.

const HAAR := {"schwarz": [34, 30, 28], "dunkelbraun": [72, 46, 28], "hellbraun": [156, 108, 64], "grau": [158, 156, 152], "orange": [200, 100, 44]}
const WAFFEN := {
	"schwert": {"teile": ["waffe.schwert.ritter", "schild.rund"], "ruhe": "ruhe", "lauf": "laufen"},
	"bogen": {"teile": ["waffe.bogen.jagd"], "ruhe": "ruhe_bogen", "lauf": "laufen_bogen"},
	"stab": {"teile": ["waffe.stab.hirte"], "ruhe": "ruhe", "lauf": "laufen"},
}
static var _daten: Dictionary = {}

static func _lesen() -> void:
	if _daten.is_empty() and FileAccess.file_exists("res://daten/held_aussehen.json"):
		_daten = JSON.parse_string(FileAccess.get_file_as_string("res://daten/held_aussehen.json"))

## Meldet die Figurenart in fig an (falls neu) und gibt ihren Schlüssel zurück
static func art_fuer(fig: Dictionary, a: Dictionary, waffe: String = "schwert") -> String:
	_lesen()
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
	var hautf := String(a.get("haut", "mittel"))
	if not ["hell", "mittel", "oliv", "braun", "dunkel"].has(hautf):
		hautf = "mittel"
	var key := "held_%s_%s_%s_%s_%s_%s" % [g, fr, bt, hf, waffe, hautf]
	if fig.has(key):
		return key
	var w: Dictionary = WAFFEN[waffe]
	var sicht: Array = []
	var gebaut := [182, 182, 182]
	var bart_gebaut := [182, 182, 182]
	if fr != "glatze" and D["frisuren"].has(fr):
		sicht.append(String(D["frisuren"][fr][0]))
		gebaut = D["frisuren"][fr][1]
	if bt != "ohne" and D["baerte"].has(bt):
		sicht.append(String(D["baerte"][bt][0]))
		bart_gebaut = D["baerte"][bt][1]
	var c: Array = HAAR[hf]
	fig[key] = {"pfad": "res://modelle/figuren/held4%s.glb" % g, "h": 2.0, "tempo": 5.0, "ruhe": w["ruhe"], "lauf": w["lauf"],
		"aus": ["kopf.haar.", "kopf.bart."], "sicht": sicht,
		"haar": Color8(c[0], c[1], c[2]), "haar_gebaut": Color8(gebaut[0], gebaut[1], gebaut[2]), "bart_gebaut": Color8(bart_gebaut[0], bart_gebaut[1], bart_gebaut[2]),
		"teile": w["teile"], "teile_ordner": "held4%s_teile" % g,
		"haut": "res://modelle/figuren/held4%s.haut.%s.webp" % [g, hautf]}
	return key
