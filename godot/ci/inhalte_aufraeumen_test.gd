extends Node
## Test (godot --headless --path godot res://ci/inhalte_aufraeumen_test.tscn -- inhalte): Absturz Build 117 bei „Ins Spiel“ nach großem Download.
## Ursache: alte Pakete wurden gelöscht, während sie im selben Lauf noch eingehängt waren (Godot liest Pakete bei jedem Zugriff aus der Datei).
## (Nachweis von Hand: Paket einhängen, Datei löschen, lesen → „Can't open pack-referenced file“, der Lader bekommt eine kaputte Datei.)
## Geprüft: 2) _alte_wegraeumen räumt nur beim Start auf (Pakete, die der Stand nicht nennt, und .laden-Reste).
## 3) Zwischenspeicher älter als der Build-Stand wird nicht eingehängt, neuerer schon.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _pck(pfad: String, res_pfad: String, inhalt: PackedByteArray) -> void:
	# kleinstes Godot-Paket (Format 3) mit einer Datei
	var f := FileAccess.open(pfad, FileAccess.WRITE)
	f.store_buffer("GDPC".to_ascii_buffer())
	for v in [3, 4, 6, 2, 0]: f.store_32(v)
	var filebase := 128
	var name := res_pfad.to_utf8_buffer()
	while name.size() % 4 != 0: name.append(0)
	f.store_64(filebase)
	f.store_64(filebase + ((inhalt.size() + 15) / 16) * 16)
	while f.get_position() < filebase: f.store_8(0)
	f.store_buffer(inhalt)
	while f.get_position() < filebase + ((inhalt.size() + 15) / 16) * 16: f.store_8(0)
	f.store_32(1)
	f.store_32(name.size())
	f.store_buffer(name)
	f.store_64(0)
	f.store_64(inhalt.size())
	f.store_buffer(inhalt.get_string_from_utf8().md5_buffer())
	f.store_32(0)
	f.close()

func _ready() -> void:
	var L := Inhalte.LOKAL
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(L))
	# 2) Aufräumen nur beim Start
	_pck(L + "a.11111111.pck", "res://a_probe.txt", "a".to_utf8_buffer())
	_pck(L + "b.22222222.pck", "res://b_probe.txt", "b".to_utf8_buffer())
	FileAccess.open(L + "c.33333333.pck.laden", FileAccess.WRITE).store_string("x")
	Inhalte._alte_wegraeumen({"pakete": [{"name": "a", "datei": "a.11111111.pck"}]})
	_pruef(FileAccess.file_exists(L + "a.11111111.pck"), "Paket des Standes bleibt")
	_pruef(not FileAccess.file_exists(L + "b.22222222.pck") and not FileAccess.file_exists(L + "c.33333333.pck.laden"), "verwaistes Paket und .laden-Rest beim Start weg")
	# 3) alter Zwischenspeicher nicht über neuerem Build
	var stand_vorher := FileAccess.get_file_as_string(Inhalte.STAND) if FileAccess.file_exists(Inhalte.STAND) else ""
	var groesse := FileAccess.open(L + "a.11111111.pck", FileAccess.READ).get_length()
	var st := FileAccess.open(Inhalte.STAND, FileAccess.WRITE)
	st.store_string(JSON.stringify({"godot": Inhalte._godot_version(), "version": "20261216000000", "pakete": [{"name": "a", "datei": "a.11111111.pck", "groesse": groesse, "sha256": "x"}]}))
	st.close()
	var b0 := Inhalte.basis
	var bv := Inhalte.basis_version
	Inhalte.basis = "http://127.0.0.1:9"
	Inhalte.basis_version = "20261217055229"
	Inhalte.eingehaengt.clear()
	Inhalte._lokal_einhaengen()
	_pruef(Inhalte.eingehaengt.is_empty(), "Zwischenspeicher älter als der Build: nicht eingehängt")
	Inhalte.basis_version = "20261215000000"
	Inhalte._lokal_einhaengen()
	_pruef(Inhalte.eingehaengt.has("a.11111111.pck"), "Zwischenspeicher neuer als der Build: eingehängt")
	# aufräumen
	Inhalte.basis = b0
	Inhalte.basis_version = bv
	Inhalte.eingehaengt.clear()
	if stand_vorher != "":
		FileAccess.open(Inhalte.STAND, FileAccess.WRITE).store_string(stand_vorher)
	else:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(Inhalte.STAND))
	print("INHALTE_AUFRAEUMEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
