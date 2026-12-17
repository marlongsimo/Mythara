extends Node
## Test (godot --headless --path godot res://ci/auftrag_test.tscn): Auftrag an den Server (#672, „Server statt App-Code“).
## Ohne Merkmal: alter Weg (hingehen). Mit Merkmal „auftrag“ (Begrüßung oder server.kann): nur {t:"auftrag", ziel, dann}; „da“ ruft den App-Teil, „ab“ meldet den Text.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	Netz.gesendet = []
	Spielzustand.held = {"id": 1, "pos": Vector2(0, 0)}
	Spielzustand.npcs = {"wenzel": {"pos": Vector2(20, 0)}}
	Netz._kann = {}
	# 1) alter Server: Rückfall hingehen, keine Auftrag-Nachricht
	Netz.npc_ansprechen("wenzel", Vector2(18, 0))
	_pruef(not Netz._ankunft.is_empty() and Netz.gesendet.filter(func(m): return m.get("t") == "auftrag").is_empty(), "ohne Merkmal: alter Weg (hinlaufen, dann rede)")
	Netz._ankunft = {}
	# 2) neuer Server (Merkmal aus einer Begrüßung)
	Netz._nachricht(JSON.stringify({"t": "willkommen", "kann": ["auftrag"]}))
	_pruef(Netz.kann("auftrag"), "Merkmal „auftrag“ aus der Begrüßung erkannt")
	Netz.gesendet.clear()
	var auf := [0]
	Netz.auftrag({"art": "laden", "id": "waffen"}, null, func(): auf[0] += 1, Vector2(5, 5))
	_pruef(Netz.gesendet.filter(func(x): return x.get("t") == "auftrag").is_empty() and not Netz._ankunft.is_empty(), "ohne „dann“ (Laden): alter Weg, sonst sagt der Server „Das geht so nicht.“")
	Netz._ankunft = {}
	Netz._nachricht(JSON.stringify({"t": "willkommen", "kann": ["auftrag", "auftrag_ohne_dann"]}))
	var Dw: Dictionary = (Werte._daten() as Dictionary).duplicate(true)
	Dw["server"]["aus"] = ["auftrag_ohne_dann"]
	Werte.setzen(Dw)
	_pruef(not Netz.kann("auftrag_ohne_dann"), "Notschalter server.aus: auftrag_ohne_dann bleibt aus, auch wenn der Server es meldet")
	Dw["server"]["aus"] = []
	Werte.setzen(Dw)
	Netz.gesendet.clear()
	Netz.auftrag({"art": "laden", "id": "waffen"}, null, func(): auf[0] += 1, Vector2(5, 5))
	var m: Dictionary = Netz.gesendet[-1] if Netz.gesendet.size() else {}
	_pruef(m.get("t") == "auftrag" and m.get("ziel", {}).get("art") == "laden" and not m.has("dann") and Netz._ankunft.is_empty(), "mit Merkmal: nur {t:auftrag, ziel}, kein eigenes Hinlaufen")
	Netz._nachricht(JSON.stringify({"t": "auftrag", "phase": "unterwegs", "x": 1, "y": 2}))
	_pruef(auf[0] == 0, "unterwegs: noch nichts geöffnet")
	Netz._nachricht(JSON.stringify({"t": "auftrag", "phase": "da"}))
	_pruef(auf[0] == 1, "da: App-Teil (Fenster) läuft einmal")
	Netz._nachricht(JSON.stringify({"t": "auftrag", "phase": "da"}))
	_pruef(auf[0] == 1, "zweites da: nicht doppelt")
	# 3) Gespräch über Auftrag: dann = rede
	Netz.gesendet.clear()
	Netz.npc_ansprechen("wenzel", Vector2(18, 0))
	m = Netz.gesendet[-1] if Netz.gesendet.size() else {}
	_pruef(m.get("ziel", {}).get("art") == "npc" and m.get("dann", {}).get("t") == "rede", "Gespräch: ziel npc, dann rede")
	# 4) Absage mit Text
	Spielzustand.meldung = {}
	Netz._nachricht(JSON.stringify({"t": "auftrag", "phase": "ab", "text": "Der Weg ist versperrt."}))
	_pruef(String(Spielzustand.meldung.get("text", "")) == "Der Weg ist versperrt.", "ab: Text des Servers als Meldung")
	# 5) nachladbarer Schalter
	Netz._kann = {}
	Werte.setzen({"server": {"kann": ["auftrag"]}})
	_pruef(Netz.kann("auftrag"), "server.kann (nachladbar) schaltet um")
	Werte.setzen(null)
	Netz.gesendet = null
	print("AUFTRAG: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
