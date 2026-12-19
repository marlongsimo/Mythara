extends SceneTree
# godot --headless --path godot -s ci/inhalte_kompat_test.gd
var fehler := 0

func _pruefe(ok: bool, fall: String) -> void:
	if not ok:
		push_error(fall)
		fehler += 1

func _initialize() -> void:
	call_deferred("_test")

func _test() -> void:
	var laden := root.get_node("Inhalte")
	var vorher: int = laden.basis_build
	laden.basis_build = 120
	var basis := {"godot": laden._godot_version(), "plattform": laden.plattform, "version": "T1",
		"pakete": [{"name": "a", "datei": "a.11111111.pck", "sha256": "1".repeat(64), "groesse": 100}]}
	for daten in [{}, {"format": 1}, {"min_build": 120, "max_build": 120}, {"max_build": 0}, {"min_build": 119}]:
		var man = JSON.parse_string(JSON.stringify(basis.merged(daten)))
		_pruefe(laden._manifest_fehler(man, false) == "", str(daten))
	for daten in [{"format": 2}, {"schema": 2}, {"format": true}, {"min_build": 121}, {"max_build": 119},
			{"min_build": 121, "max_build": 119}, {"min_build": "120"}, {"max_build": -1},
			{"max_build": 2147483648}, {"max_build": 120.5}, {"min_build": null}, {"pakete": []}, {"pakete": [null]},
			{"godot": "falsch"}, {"plattform": "falsch"}]:
		var man := basis.merged(daten, true)
		for lokal in [true, false]:
			_pruefe(laden._manifest_fehler(man, lokal) != "", str(daten))
	laden.basis_build = 0
	_pruefe(laden._kompatibilitaetsfehler({"max_build": 130}) != "", "Unbekannter Build mit Obergrenze")
	_pruefe(laden._kompatibilitaetsfehler({}) == "", "Unbegrenzter Editor-Stand")
	laden.basis_build = vorher
	basis.erase("plattform")
	_pruefe(laden._manifest_fehler(basis, true) == "", "Alter lokaler Cache")
	_pruefe(laden._manifest_fehler(basis, false) != "", "Plattform fehlt im Netz")
	_pruefe(laden._manifest_pfad({"manifest": "alt"}) == "alt", "Alter Zeiger")
	_pruefe(laden._manifest_pfad({"manifest_v2": "neu", "manifest": "alt"}) == "neu", "Neuer Zeiger")
	_pruefe(laden._manifest_pfad({"manifest_v2": null, "manifest": "alt"}) == "", "Defekter neuer Zeiger")
	print("INHALTE_KOMPAT: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
