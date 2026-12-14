extends Node
## Kampfbewegungen (Spielzustand.kampf_ereignis): Angriff des Helden bzw. der Gegner, Treffer beim Gegner.
## Schadenszahlen und Lebensbalken zeichnet das HUD (hud/ueberkopf.gd). Besitzer: Lead.

const ANGRIFF_WAFFE := {"schwert": "stich", "bogen": "bogen", "stab": "zauber_stab"}

var haupt: Node
var fig: Node       # Figuren-Verwalter (knoten)

func starten(h: Node, f: Node) -> void:
	haupt = h
	fig = f
	Spielzustand.kampf_ereignis.connect(_ereignis)

## eine Bewegung für kurze Zeit über die Grundbewegung legen
func _bewegung(fg: Dictionary, name: String, dauer: float) -> void:
	if fg.is_empty() or fg.get("ap") == null:
		return
	var ap: AnimationPlayer = fg["ap"]
	if not ap.has_animation(name):
		return
	fg["ueber"] = name
	fg["ueber_bis"] = Time.get_ticks_msec() + int(dauer * 1000.0)
	fg["anim"] = ""     # erzwingt das Neustarten derselben Bewegung

func _gegner_fg(id) -> Dictionary:
	var k: Dictionary = fig.knoten.get("Gegner_%s" % str(id), {})
	return k.get("fg", {})

func _ereignis(e: Dictionary) -> void:
	var art := String(e.get("art", ""))
	var ziel = e.get("ziel_id", -1)
	var pos: Vector2 = e.get("pos", Vector2.ZERO)
	var gegner_ziel := Spielzustand.gegner.has(ziel)
	if art == "schaden" or art == "kritisch" or art == "verfehlt":
		if gegner_ziel:
			# der Held (oder ein Mitspieler) greift an: Angriffsbewegung des Helden, Treffer beim Gegner
			if not haupt.held.is_empty():
				var waffe := String(Spielzustand.held.get("waffe", "schwert"))
				_bewegung(haupt.held, ANGRIFF_WAFFE.get(waffe, "stich"), 0.6)
			if art != "verfehlt":
				_bewegung(_gegner_fg(ziel), "treffer", 0.45)
		elif bool(e.get("ich", false)):
			# der nächste Gegner greift den Helden an
			var best = null
			var bd := 4.5
			for gid in Spielzustand.gegner:
				var g: Dictionary = Spielzustand.gegner[gid]
				if g.get("tot", false) or not g.has("pos"):
					continue
				var d: float = (g["pos"] as Vector2).distance_to(pos)
				if d < bd:
					bd = d
					best = gid
			if best != null:
				var typ := String(Spielzustand.gegner[best].get("art", ""))
				var a := String(haupt.FIG.get(typ, {}).get("angriff", "angriff"))
				_bewegung(_gegner_fg(best), a, 0.7)
