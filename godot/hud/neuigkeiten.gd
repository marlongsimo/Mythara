extends RefCounted
class_name Neuigkeiten
## Neuigkeiten ohne Build (Auftrag 17.12.): dieselbe Datei wie Web und Desktop (https://riftmere.de/echtzeit/neuigkeiten.json).
## Beim Start lädt die App sie neu und merkt sie unter user://; ohne Netz oder bei Fehler gilt die zuletzt geladene, sonst die eingebaute
## (res://hud/daten/neuigkeiten.json). Format wie im Web: {neuigkeiten: [{id, datum, bild, titel, aufhaenger, text}]}.
## bild: eingebauter Name (kristall, rabe, lager, burg, insel …) ODER eine Adresse unter riftmere.de („https://riftmere.de/…“ oder „/img/…“ bzw.
## „img/…“ relativ zu riftmere.de) – wird geladen und unter user:// zwischengespeichert.

const EINGEBAUT := "res://hud/daten/neuigkeiten.json"
const GEMERKT := "user://neuigkeiten.json"
const BILDER := "user://neuigkeiten_bilder"
const URL := "https://riftmere.de/echtzeit/neuigkeiten.json"
const HOST := "https://riftmere.de"

## Gültige Neuigkeiten aus einem JSON-Text oder {} (kaputt, falsche Form)
static func pruefen(text: String) -> Dictionary:
	var d = JSON.parse_string(text)
	if not (d is Dictionary) or not (d.get("neuigkeiten") is Array):
		return {}
	for n in d["neuigkeiten"]:
		if not (n is Dictionary) or String(n.get("titel", "")) == "":
			return {}
	return d

static func _datei(pfad: String) -> Dictionary:
	if not FileAccess.file_exists(pfad):
		return {}
	return pruefen(FileAccess.get_file_as_string(pfad))

## Was jetzt gezeigt wird: zuletzt geladen, sonst eingebaut
static func daten() -> Dictionary:
	var d := _datei(GEMERKT)
	return d if not d.is_empty() else _datei(EINGEBAUT)

## Im Hintergrund neu laden; fertig(d) nur, wenn eine gültige und ANDERE Fassung kam (dann ist sie schon gemerkt)
static func laden(knoten: Node, fertig: Callable) -> void:
	if knoten == null or not knoten.is_inside_tree():
		return
	var r := HTTPRequest.new()
	r.timeout = 8.0
	knoten.add_child(r)
	r.request_completed.connect(func(ergebnis: int, code: int, _kopf, koerper: PackedByteArray):
		r.queue_free()
		var d := antwort(ergebnis, code, koerper)
		if not d.is_empty():
			fertig.call(d))
	var url := String(Werte.wert("neuigkeiten.url", URL))   # nachladbar (netz/einstellungen.json)
	if r.request("%s?t=%d" % [url, int(Time.get_unix_time_from_system())]) != OK:
		r.queue_free()

## Antwort des Servers auswerten (auch für Tests): gültig und neu → merken und zurückgeben, sonst {}
static func antwort(ergebnis: int, code: int, koerper: PackedByteArray) -> Dictionary:
	if ergebnis != HTTPRequest.RESULT_SUCCESS or code != 200:
		return {}   # ohne Netz / Fehler: es bleibt die gemerkte bzw. eingebaute Fassung
	var text := koerper.get_string_from_utf8()
	var d := pruefen(text)
	if d.is_empty():
		return {}   # kaputtes JSON: nicht übernehmen
	if FileAccess.file_exists(GEMERKT) and pruefen(FileAccess.get_file_as_string(GEMERKT)) == d:
		return {}   # nichts Neues
	var f := FileAccess.open(GEMERKT, FileAccess.WRITE)
	if f != null:
		f.store_string(text)
		f.close()
	return d

## Adresse eines Bildes unter riftmere.de oder "" (eingebauter Name)
static func bild_url(bild: String) -> String:
	if bild.begins_with(HOST + "/"):
		return bild
	if bild.begins_with("/"):
		return HOST + bild
	if bild.contains("/") and not bild.contains("://"):
		return HOST + "/" + bild
	# Name ohne eingebautes Bild (eigene Bilder aus dem Werkstatt-Reiter „Neuigkeiten“, #711): von <neuigkeiten.bild_basis>/<name>.webp laden.
	# Basis nachladbar, aber nur auf riftmere.de. Kristall erst, wenn das Laden scheitert.
	if bild != "" and not bild.contains("://") and bild.is_valid_filename() and not ResourceLoader.exists("res://hud/bilder/start_%s.webp" % bild):
		var basis := String(Werte.wert("neuigkeiten.bild_basis", HOST + "/img/echtzeit/start")).trim_suffix("/")
		if basis.begins_with(HOST + "/"):
			return "%s/%s.webp" % [basis, bild]
	return ""   # eingebauter Name oder fremde Adresse (nur riftmere.de erlaubt)

## Bild in ein TextureRect setzen: eingebaut sofort; Adresse: aus dem Zwischenspeicher oder laden (bis dahin das eingebaute Kristall-Bild)
static func bild_setzen(ziel: TextureRect, bild: String) -> void:
	var url := bild_url(bild)
	if url == "":
		var p := "res://hud/bilder/start_%s.webp" % (bild if bild != "" else "kristall")
		ziel.texture = load(p) if ResourceLoader.exists(p) else load("res://hud/bilder/start_kristall.webp")
		return
	ziel.texture = load("res://hud/bilder/start_kristall.webp")
	var datei := "%s/%s.%s" % [BILDER, url.md5_text(), url.get_extension().to_lower() if url.get_extension() != "" else "img"]
	var tex := _bild_aus(datei)
	if tex != null:
		ziel.texture = tex
		return
	if not ziel.is_inside_tree():
		return
	var r := HTTPRequest.new()
	r.timeout = 10.0
	ziel.add_child(r)
	r.request_completed.connect(func(ergebnis: int, code: int, _kopf, koerper: PackedByteArray):
		r.queue_free()
		if ergebnis != HTTPRequest.RESULT_SUCCESS or code != 200 or koerper.is_empty():
			return
		DirAccess.make_dir_recursive_absolute(BILDER)
		var f := FileAccess.open(datei, FileAccess.WRITE)
		if f != null:
			f.store_buffer(koerper)
			f.close()
		var t := _bild_aus(datei)
		if t != null and is_instance_valid(ziel):
			ziel.texture = t)
	if r.request(url) != OK:
		r.queue_free()

static func _bild_aus(datei: String) -> Texture2D:
	if not FileAccess.file_exists(datei):
		return null
	var b := FileAccess.get_file_as_bytes(datei)
	var im := Image.new()
	var ok := ERR_FILE_UNRECOGNIZED
	for lade in [im.load_webp_from_buffer, im.load_png_from_buffer, im.load_jpg_from_buffer]:
		ok = lade.call(b)
		if ok == OK:
			break
	if ok != OK:
		return null
	return ImageTexture.create_from_image(im)
