extends Node
## Test (godot --headless --path godot res://ci/salon_nia_test.tscn): Nia (netz/npcs.json „salon“) kommt mit dem Schlüssel „salon“ in Spielzustand.npcs an
## (Netz._npcs_setzen), damit main.gd _npc_antippen und das HUD-Menü sie als Salon-Figur kennen. Der Salon öffnet NUR über Nia (Salonrede.sprechen).
func _ready() -> void:
	Spielzustand.npcs.clear()
	Netz._npcs_setzen()
	var n: Dictionary = Spielzustand.npcs.get("salon_nia", {})
	var ok := String(n.get("salon", "")) == "nia"
	print("SALON_NIA salon='", n.get("salon", ""), "' ok=", ok)
	var haendler := 0
	for id in Spielzustand.npcs:
		if String(Spielzustand.npcs[id].get("salon", "")) != "":
			haendler += 1
	print("SALON_NIA Figuren mit salon: ", haendler)
	# Keine zweite Nia (Befund Build 112): kein Wanderer aus daten/npcs.json mit dem Modell einer Figur, die der Server schon stellt
	var modelle := {}
	for id in Spielzustand.npcs:
		modelle[String(Spielzustand.npcs[id].get("art", "")).replace(".", "_")] = id
	var npcs: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/npcs.json"))
	var doppelt: Array = []
	for w in npcs.get("wanderer", []):
		if modelle.has(String(w["datei"])):
			doppelt.append(String(w["datei"]))
	print("SALON_NIA doppelte Figuren (Wanderer = Server-Figur): ", doppelt)
	ok = ok and not doppelt.has("npc_nia")
	get_tree().quit(0 if ok else 1)
