extends SceneTree
## Nach dem Modellimport prüfen. Serverregeln selbst bleiben außerhalb der App.
var fehler := 0
var bestand := {}

func _fehlt(text: String) -> void:
	push_error(text)
	fehler += 1

func _lesen(pfad: String) -> Dictionary:
	var daten = JSON.parse_string(FileAccess.get_file_as_string(pfad))
	if not daten is Dictionary:
		_fehlt("Keine gültige Tabelle in " + pfad)
		return {}
	return daten

func _spieler(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n
	for kind in n.get_children():
		var ap := _spieler(kind)
		if ap != null:
			return ap
	return null

func _modell(pfad: String, clips: Array, id: String) -> void:
	if not bestand.has(pfad):
		var szene := load(pfad) as PackedScene
		if szene == null:
			_fehlt(id + " ohne Modell " + pfad)
			return
		var figur := szene.instantiate()
		var ap := _spieler(figur)
		bestand[pfad] = ap.get_animation_list() if ap != null else PackedStringArray()
		figur.free()
	for clip in clips:
		if not clip in bestand[pfad]:
			_fehlt("%s braucht %s in %s" % [id, clip, pfad])

func _initialize() -> void:
	var basis := ProjectSettings.globalize_path("res://").path_join("../realtime/shared/")
	var regeln := _lesen(basis + "angriffsclips.json")
	var waffen := _lesen("res://netz/gegenstaende.json")
	var typen: Dictionary = _lesen("res://daten/welt/gegner.json").get("typen", {})
	var phasen := _lesen(basis + "bossangriffe.json")
	for gruppe in ["waffen", "gegner", "bossphasen"]:
		if not regeln.get(gruppe) is Dictionary:
			_fehlt("Fehlende Gruppe " + gruppe)
			continue
		for id in regeln[gruppe]:
			var regel = regeln[gruppe][id]
			if not regel is Dictionary or not regel.get("clips") is Array or regel.clips.is_empty():
				_fehlt("Keine Clips für " + id)
				continue
			if gruppe == "waffen":
				if waffen.get(id, {}).get("platz") != "waffe":
					_fehlt("Unbekannte Waffe " + id)
				for geschlecht in ["mann", "frau"]:
					_modell("res://modelle/figuren/held5%s.glb" % geschlecht, regel.clips, id)
			else:
				var typ := String(id)
				if gruppe == "bossphasen":
					if not phasen.has(id):
						_fehlt("Unbekannte Bossphase " + id)
					typ = typ.rsplit("_", true, 1)[0]
				if not typen.has(typ):
					_fehlt("Unbekannter Gegnertyp " + typ)
					continue
				_modell(typen[typ].pfad, regel.clips, id)
	print("ANGRIFFSCLIPS: %d Modelle, %d Fehler" % [bestand.size(), fehler])
	quit(1 if fehler else 0)
