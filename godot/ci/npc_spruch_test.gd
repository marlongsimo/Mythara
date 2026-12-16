extends Node
## Test (godot --headless --path godot res://ci/npc_spruch_test.tscn): „Sprechen“ bringt immer etwas (Regel des Nutzers 16.12.).
## Jede Figur aus netz/npcs.json hat einen Satz (eigener Spruch oder allgemeiner Satz ihrer Art); „Hier ist niemand.“ vom Server ersetzt das Gespräch durch den Spruch.
## Gibt die Figuren OHNE eigenen Spruch aus (Liste für Welt & Werkstatt): Zeilen „OHNE_SPRUCH <id> | <name> | <art>“.
const Npcrede = preload("res://hud/npcrede.gd")
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	Spielzustand.npcs.clear()
	Netz._npcs_setzen()
	var leer: Array = []
	var ohne: Array = []
	for id in Spielzustand.npcs:
		var e: Dictionary = Spielzustand.npcs[id]
		if Npcrede.satz(String(id), e).strip_edges() == "":
			leer.append(id)
		if Npcrede.eigener_spruch(e) == "":
			ohne.append(id)
			print("OHNE_SPRUCH %s | %s | %s" % [id, String(e.get("name", "")), Npcrede.art(e)])
	_pruef(leer.is_empty(), "alle %d Figuren sagen etwas (leer: %s)" % [Spielzustand.npcs.size(), str(leer)])
	print("Figuren ohne eigenen Spruch: %d von %d" % [ohne.size(), Spielzustand.npcs.size()])
	# Server ohne Gespräch → Spruch statt nichts
	var ersatz := [""]
	Spielzustand.npc_ersatz.connect(func(id): ersatz[0] = id)
	Netz._rede_npc = "grete"
	_pruef(Netz._rede_ersatz({"t": "dialog", "fehler": "Hier ist niemand."}) and ersatz[0] == "grete", "„Hier ist niemand.“ → Spruch der Figur")
	Netz._rede_npc = "grete"
	_pruef(not Netz._rede_ersatz({"t": "dialog", "dialog": {"zeilen": [{"wer": "Grete", "text": "Hallo"}], "antworten": []}}), "echtes Gespräch bleibt Gespräch")
	var chat := [""]
	Spielzustand.chat_neu.connect(func(z): chat[0] = String(z.get("text", "")))
	Netz._rede_npc = "grete"
	ersatz[0] = ""
	_pruef(Netz._rede_ersatz({"t": "dialog", "fehler": "Geh näher an Grete Korn heran."}) and ersatz[0] == "" and chat[0].begins_with("Geh näher"), "zu weit weg: Hinweis im Chat")
	# echtes Serverformat (welt.ts): erst Systemzeile „Hier ist niemand.“, dann {t:"dialog", npc, ende:true} – beides ohne „fehler“-Feld im Dialog (Wenzel, Build 114)
	Netz._rede_npc = "wenzel"
	ersatz[0] = ""
	chat[0] = ""
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "system", "text": "Hier ist niemand.", "zeit": 0}))
	Netz._nachricht(JSON.stringify({"t": "dialog", "npc": "wenzel", "ende": true}))
	_pruef(ersatz[0] == "wenzel" and chat[0] != "Hier ist niemand.", "Serverformat Chatzeile + Ende: Figur spricht ihren Spruch statt nichts")
	# Anzeige: Gespräch mit dem Satz und Chat-Zeile
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	add_child(hud)
	var t: String = Npcrede.zeigen(hud, "grete")
	var z: Array = hud.zuletzt.get("zeilen", [])
	_pruef(t != "" and z.size() == 1 and String(z[0].text) == t and chat[0].ends_with(t), "Gespräch und Chat zeigen den Satz (%s)" % t)
	var fremd := {"name": "Wachtmann Test", "quest": "x"}
	_pruef(Npcrede.art(fremd) == "wache" and Npcrede.satz("x", fremd).contains("|"), "ohne Spruch: allgemeiner Satz je Art (Wache)")
	_pruef(Npcrede.art({"name": "Schaf (Berta)"}) == "tier", "Schafe und Ziegen: Tierlaute statt Sätze")
	print("NPC_SPRUCH: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
