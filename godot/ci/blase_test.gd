extends Node
## Sprechblase: öffentlicher Chat → Label3D über der Figur. Seit #690 (Mitschnitt 18.12.) über den Namen des Absenders, denn die Kennung im Chat
## ist die Welt-Kennung, die Figuren stehen unter der Kampfwelt-Kennung. Ausführlich: ci/chat_blase_test.
var fehler := 0
func _ok(b: bool, t: String) -> void:
	print(("ok   " if b else "FEHLT ") + t)
	if not b:
		fehler += 1
func _ready() -> void:
	var fv = load("res://figuren/figuren.gd").new()
	add_child(fv)
	var w := Node3D.new()
	add_child(w)
	fv.knoten["Spieler_7"] = {"fg": {"wurzel": w}}
	Spielzustand.spieler = {7: {"name": "Ben"}}
	Netz._ich = {"id": 1, "name": "Anna"}
	# haupt braucht .held: dieser Test selbst ist die Attrappe (held = null)
	fv.haupt = self
	fv._blase({"kanal": "oeffentlich", "id": 2.0, "von": "Ben", "text": "Hallo Welt"})
	_ok(w.get_node_or_null("Sprechblase") != null, "Absender Ben (Welt-Kennung 2.0) findet Spieler_7")
	_ok((w.get_node("Sprechblase") as Label3D).text == "Hallo Welt", "Text")
	fv._blase({"kanal": "oeffentlich", "id": 2, "von": "Ben", "text": "x".repeat(80)})
	_ok((w.get_node("Sprechblase") as Label3D).text.length() == 59, "lang: gekürzt (%d)" % (w.get_node("Sprechblase") as Label3D).text.length())
	fv._blase({"kanal": "gruppe", "id": 2, "von": "Ben", "text": "geheim"})
	_ok((w.get_node("Sprechblase") as Label3D).text.length() == 59, "Gruppenchat: keine neue Blase")
	print("FEHLER: %d" % fehler)
	get_tree().quit(fehler)
var held = null
