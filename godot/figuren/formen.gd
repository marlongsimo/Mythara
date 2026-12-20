extends RefCounted

## Reine Darstellung. Nur Clips der bereits geladenen Figur auswählen.
const DATEI := "res://netz/formen.json"

static func laden() -> Dictionary:
	var f := FileAccess.open(DATEI, FileAccess.READ)
	if not f or f.get_length() > 262144:
		return {}
	var daten = JSON.parse_string(f.get_as_text())
	return daten if daten is Dictionary else {}

static func nummer(form, feld: String) -> int:
	if form is Dictionary:
		var n = form.get(feld)
		if (n is float or n is int) and n >= 0 and n <= 255 and n == int(n):
			return int(n)
	return 0

static func setzen(daten: Dictionary, fg: Dictionary, e: Dictionary) -> void:
	var regeln = daten.get(e.get("art", ""))
	if fg.is_empty() or not regeln is Dictionary or not fg.get("ap") is AnimationPlayer:
		return
	var stil := nummer(e, "stil")
	var phase := nummer(e, "phase")
	if fg.get("stil") == stil and fg.get("phase") == phase:
		return
	if fg.has("form_clips"):
		fg.erase("ueber")
		fg.erase("hieb_sperre_bis")
		fg["anim"] = ""
	fg["stil"] = stil
	fg["phase"] = phase
	var ap: AnimationPlayer = fg.ap
	var clips := {}
	var angriff := {}
	var fx := {}
	# Spezifische Waffenhaltungen ergänzen die Phase und haben Vorrang.
	for feld in ["phase", "stil"]:
		var gruppe = regeln.get(feld)
		if not gruppe is Dictionary:
			continue
		var regel = gruppe.get(str(fg[feld]))
		if not regel is Dictionary:
			continue
		if regel.get("effekt") is String and not regel.effekt.is_empty():
			fx["bossphase" if feld == "phase" else "stil"] = regel.effekt
		if not regel.get("clips") is Dictionary:
			continue
		for basis in regel.clips:
			var ziel = regel.clips[basis]
			if not ziel is String or ziel.is_empty() or not ap.has_animation(ziel):
				continue
			clips[basis] = ziel
			if basis in [fg.get("ruhe"), fg.get("lauf"), "gehen", "laufen"]:
				ap.get_animation(ziel).loop_mode = Animation.LOOP_LINEAR
			if basis == "angriff":
				angriff = {"angriff": ziel, "angriff_dauer": ap.get_animation(ziel).length, "kontakt": 0.0}
				var kontakt = regel.get("kontakt")
				if (kontakt is float or kontakt is int) and kontakt > 0 and kontakt <= angriff.angriff_dauer:
					angriff.kontakt = kontakt
	fg["form_clips"] = clips
	fg["form_angriff"] = angriff
	fg["form_fx"] = fx
