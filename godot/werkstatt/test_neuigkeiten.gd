extends SceneTree
## Prüfung des Werkstatt-Reiters „Neuigkeiten“ (werkstatt/neuigkeiten.gd), ohne Fenster:
##  · echtzeit/neuigkeiten.json wird unverändert Zeichen für Zeichen gleich zurückgeschrieben
##  · neu (oben, Standarddatum heute), bearbeiten (Absätze, Englisch optional), verschieben, löschen
##  · Prüfung (Titel, Datum, Bildname, doppelte Kennung); eigene Bilder als WebP unter img/echtzeit/start/<name>.webp
## Aufruf: godot --headless --path godot -s res://werkstatt/test_neuigkeiten.gd

const Quelle := preload("res://werkstatt/quelle.gd")
const NeuigkeitenSeite := preload("res://werkstatt/neuigkeiten.gd")
var fehler := 0

class UiAttrappe extends RefCounted:
	var BREITE_REITER := 92
	var HOEHE_OBEN := 56
	var STATUS_HOEHE := 34
	func titel_aktualisieren() -> void:
		pass

class WAttrappe extends Node:
	var quelle
	var ui := UiAttrappe.new()

func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok:
		fehler += 1

func _initialize() -> void:
	var q := Quelle.new()
	var pfad := NeuigkeitenSeite.PFAD
	var vorher := q.geaendert.has(pfad)
	var w := WAttrappe.new()
	w.quelle = q
	root.add_child(w)
	var e := NeuigkeitenSeite.new(w)
	root.add_child(e)
	e._laden()
	_pruef(e.liste().size() >= 5, "%d Neuigkeiten gelesen" % e.liste().size())
	_pruef(Quelle.formatiert(e.daten, e._basis_text) == e._basis_text, "unverändert zurückgeschrieben: Zeichen für Zeichen gleich")
	var host := Control.new()
	root.add_child(host)
	e.ui_seite(host)
	e.sichtbar(true)
	var n0: int = e.liste().size()
	var erste_id := String(e.liste()[0]["id"])
	# neu
	e._neu()
	_pruef(e.liste().size() == n0 + 1 and e._sel == 0, "neue Neuigkeit steht oben")
	_pruef(String(e.liste()[0]["datum"]) == Time.get_date_string_from_system(), "Datum heute")
	_pruef(e.pruefen_eintrag(e.liste()[0], e.liste()) == "", "neuer Eintrag ist gültig")
	# bearbeiten
	e._t_titel.text = "Test: Die Wacht ruft"
	e._t_aufh.text = "Ein Satz."
	e._t_text.text = "Erster Absatz.\n\nZweiter Absatz."
	e._t_en_titel.text = "Test: The Watch calls"
	e._uebernehmen()
	var n: Dictionary = e.liste()[0]
	_pruef(String(n["titel"]) == "Test: Die Wacht ruft" and (n["artikel"] as Array).size() == 2 and String(n["text"]) == "Erster Absatz.", "Titel, Aufhänger, Absätze übernommen")
	_pruef(n.has("titel_en") and not n.has("aufhaenger_en") and not n.has("artikel_en"), "Englisch nur wenn ausgefüllt")
	var gespeichert = JSON.parse_string(q.text(pfad))
	_pruef(gespeichert is Dictionary and String(gespeichert["neuigkeiten"][0]["titel"]) == "Test: Die Wacht ruft", "in die Datei geschrieben (gültiges JSON)")
	_pruef(q.text(pfad).begins_with("{\n  \"hinweis\""), "Schreibstil bleibt (2 Leerzeichen)")
	_pruef(String(gespeichert["neuigkeiten"][1]["id"]) == erste_id, "ältere Einträge unverändert dahinter")
	_pruef(String((gespeichert["neuigkeiten"][1]).get("artikelbild", "")) == String(e.liste()[1].get("artikelbild", "")), "unbekannte Felder bleiben")
	# Prüfung
	var kaputt := {"id": "x", "titel": "", "datum": "2026-13-45x"}
	_pruef(e.pruefen_eintrag(kaputt, [kaputt]) != "", "ohne Titel: nicht in Ordnung")
	kaputt["titel"] = "T"
	_pruef(e.pruefen_eintrag(kaputt, [kaputt]) != "", "falsches Datum: nicht in Ordnung")
	kaputt["datum"] = "2026-12-18"
	kaputt["bild"] = "Große Datei.webp"
	_pruef(e.pruefen_eintrag(kaputt, [kaputt]) != "", "Bildname mit Sonderzeichen: nicht in Ordnung")
	kaputt["bild"] = "kristall"
	_pruef(e.pruefen_eintrag(kaputt, [kaputt]) == "", "gültiger Eintrag")
	_pruef(e.pruefen_eintrag(kaputt, [kaputt, kaputt]) != "", "doppelte Kennung: nicht in Ordnung")
	# Reihenfolge
	e._verschieben(1)
	_pruef(String(e.liste()[1]["titel"]) == "Test: Die Wacht ruft" and e._sel == 1, "nach unten verschoben")
	e._verschieben(-1)
	_pruef(String(e.liste()[0]["titel"]) == "Test: Die Wacht ruft", "nach oben verschoben")
	# Bild
	var img := Image.create(1600, 900, false, Image.FORMAT_RGB8)
	img.fill(Color(0.2, 0.5, 0.3))
	var tmp := "user://test_neuigkeiten_bild.png"
	img.save_png(tmp)
	var name: String = e.bild_importieren(ProjectSettings.globalize_path(tmp))
	_pruef(name != "" and NeuigkeitenSeite.name_ok(name), "Bildname aus der Datei: %s" % name)
	var roh: PackedByteArray = q.roh("img/echtzeit/start/%s.webp" % name)
	var wi := Image.new()
	_pruef(not roh.is_empty() and wi.load_webp_from_buffer(roh) == OK and maxi(wi.get_width(), wi.get_height()) <= 1024, "Bild als WebP, längste Kante ≤ 1024 (%dx%d)" % [wi.get_width(), wi.get_height()])
	_pruef(q.geaendert.has("img/echtzeit/start/%s.webp" % name), "Bild als offene Änderung gemerkt")
	_pruef(String(e.liste()[0]["bild"]) == name, "Eintrag zeigt das Bild")
	# löschen
	e.liste().remove_at(0)
	e._speichern()
	_pruef(e.liste().size() == n0 and String(e.liste()[0]["id"]) == erste_id, "gelöscht, Ausgangslage wiederhergestellt")
	if not vorher:
		q.verwerfen(pfad)
	q.verwerfen("img/echtzeit/start/%s.webp" % name)
	DirAccess.remove_absolute(ProjectSettings.globalize_path(tmp))
	print("WERKSTATT_NEUIGKEITEN: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
