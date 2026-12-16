extends Node
## Test (godot --headless --path godot res://ci/hingehen_test.tscn): Hingehen zum Gespräch zählt erst in Reichweite der Figur (Wenzel, Build 114:
## Held blieb vor dem Stehplatz stehen und war für den Server zu weit weg → „Geh näher …“)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var wenzel := Vector2(144.5, 43.5)
	var stand := Vector2(142.5, 43.5)
	Spielzustand.held = {"pos": Vector2(130, 43.5)}
	var los := [0]
	Netz.hingehen(stand, func(): los[0] += 1, wenzel, 3.5)
	_pruef(los[0] == 0 and not Netz._ankunft.is_empty(), "weit weg: erst hinlaufen")
	# Held bleibt 2,4 vor dem Stehplatz stehen (Figur im Weg): früher „angekommen“, jetzt nicht (4,4 von Wenzel)
	Spielzustand.held = {"pos": Vector2(140.1, 43.5)}
	Netz._ankunft["seit"] = Time.get_ticks_msec() - 2000
	_pruef(not Netz._angekommen(Netz._ankunft), "stehen geblieben 4,4 vor Wenzel: noch nicht angekommen")
	_pruef(Netz._ankunft.get("nach", false), "läuft einmal direkt zur Figur nach")
	Spielzustand.held = {"pos": Vector2(142.0, 43.5)}
	_pruef(Netz._angekommen(Netz._ankunft), "2,5 vor Wenzel: angekommen (Server-Reichweite 3,5)")
	# ohne Figur (Laden, Bank …) wie bisher: 2,5 um den Stehplatz reicht nach dem Stehenbleiben
	var w := {"stand": stand, "seit": Time.get_ticks_msec() - 2000}
	Spielzustand.held = {"pos": Vector2(140.5, 43.5)}
	_pruef(Netz._angekommen(w), "ohne Figur: altes Verhalten")
	# schon nah an der Figur: sofort reden, nicht erst zum Stehplatz
	los[0] = 0
	Spielzustand.held = {"pos": Vector2(146.5, 44.0)}
	Netz.hingehen(stand, func(): los[0] += 1, wenzel, 3.5)
	_pruef(los[0] == 1, "schon in Reichweite: sofort reden")
	print("HINGEHEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
