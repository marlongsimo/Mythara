extends Node3D
## Testhilfe: Haupt-Ersatz für figuren/kampf.gd (Held mit AnimationPlayer, der jede Bewegung kennt)
var held: Dictionary = {}
var knoten: Dictionary = {}
var FIG: Dictionary = {}
func _ready() -> void:
	var ap := AnimationPlayer.new()
	var lib := AnimationLibrary.new()
	for n in ["spezial_speer", "stich"]:
		lib.add_animation(n, Animation.new())
	ap.add_animation_library("", lib)
	add_child(ap)
	held = {"ap": ap}
func _h(_x: float, _z: float) -> float:
	return 0.0
