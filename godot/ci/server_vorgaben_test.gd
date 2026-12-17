extends Node3D
## Test (godot --headless --path godot res://ci/server_vorgaben_test.tscn): „Server statt App-Code“ (3)+(4) mit #673.
## hieb mit b → genau diese Bewegung (unbekannt → Rückfall nach Waffe); ansage/spezial mit fx → dieses Rezept (ohne fx → Name bzw. s).
var fehler := 0
var held := {}
var FIG := {}
func _h(_x: float, _z: float) -> float: return 0.0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1
class FakeFig extends Node:
	var knoten := {}
class FakeFx extends Node:
	var rufe: Array = []
	func ausloesen(g: String, n: String, _c: Dictionary) -> int:
		rufe.append([g, n]); return 1

func _figur(clips: Array) -> Dictionary:
	var w := Node3D.new(); add_child(w)
	var ap := AnimationPlayer.new(); w.add_child(ap)
	var bib := AnimationLibrary.new()
	for c in clips: bib.add_animation(c, Animation.new())
	ap.add_animation_library("", bib)
	return {"wurzel": w, "ap": ap, "anim": "ruhe"}

func _ready() -> void:
	held = _figur(["stich", "hieb1h", "stich2h", "ruhe"])
	var fig := FakeFig.new(); add_child(fig)
	var kampf = load("res://figuren/kampf.gd").new(); add_child(kampf)
	kampf.starten(self, fig)
	var fx := FakeFx.new(); add_child(fx)
	kampf.effekte = fx
	Spielzustand.held = {"id": 1, "pos": Vector2.ZERO, "waffe": "schwert"}
	Werte.setzen({"kampf": {"angriff_sperre": 0.0}})
	Spielzustand.kampf_ereignis.emit({"art": "hieb", "ziel_id": 1, "ich": true, "b": "stich2h"})
	_pruef(String(held.get("ueber", "")) == "stich2h", "hieb mit b=stich2h → Bewegung stich2h (%s)" % held.get("ueber", ""))
	Spielzustand.kampf_ereignis.emit({"art": "hieb", "ziel_id": 1, "ich": true, "b": "gibtsnicht"})
	_pruef(String(held.get("ueber", "")) == "stich", "unbekanntes b → Rückfall nach Waffe (%s)" % held.get("ueber", ""))
	Spielzustand.kampf_ereignis.emit({"art": "hieb", "ziel_id": 1, "ich": true})
	_pruef(String(held.get("ueber", "")) == "stich", "ohne b → Rückfall (alter Server)")
	Werte.setzen(null)
	Spielzustand.kampf_ereignis.emit({"art": "ansage", "ziel_id": 1, "ich": true, "name": "Rundumschlag", "fx": "Säbelwirbel", "t": 1.0})
	_pruef(fx.rufe.size() > 0 and fx.rufe[-1] == ["ansage", "Säbelwirbel"], "ansage mit fx → Rezept aus fx (%s)" % str(fx.rufe[-1] if fx.rufe.size() else []))
	Spielzustand.kampf_ereignis.emit({"art": "ansage", "ziel_id": 1, "ich": true, "name": "Rundumschlag", "t": 1.0})
	_pruef(fx.rufe[-1] == ["ansage", "Rundumschlag"], "ansage ohne fx → Name (alter Server)")
	Spielzustand.kampf_ereignis.emit({"art": "spezial", "ziel_id": 1, "ich": true, "s": "wirbelwind", "fx": "eisenschuss", "anim": "stich"})
	_pruef(fx.rufe[-1] == ["spezial", "eisenschuss"], "spezial mit fx → Rezept aus fx")
	Spielzustand.kampf_ereignis.emit({"art": "spezial", "ziel_id": 1, "ich": true, "s": "wirbelwind", "anim": "stich"})
	_pruef(fx.rufe[-1] == ["spezial", "wirbelwind"], "spezial ohne fx → s")
	print("SERVER_VORGABEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
