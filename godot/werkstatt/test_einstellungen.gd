extends SceneTree
## Prüfung des Werkstatt-Reiters „Einstellungen“ (werkstatt/einstellungen.gd), ohne Fenster:
##  · die Datei wird unverändert Zeichen für Zeichen zurückgeschrieben (keine unnötigen Unterschiede im PR)
##  · jede Gruppe lässt sich aufbauen, jeder Wert bekommt ein Steuerelement
##  · eine Änderung schreibt nur ihre Zeile; „Standard“ und „zurück“ stellen wieder her; Wertebereiche, Farben und Listenlängen werden geschützt
## Aufruf: godot --headless --path godot -s res://werkstatt/test_einstellungen.gd

const Quelle := preload("res://werkstatt/quelle.gd")
const EinstellungenSeite := preload("res://werkstatt/einstellungen.gd")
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
	var pfad := EinstellungenSeite.PFAD
	var vorher_geaendert := q.geaendert.has(pfad)
	var alt := q.text(pfad)
	if alt == "":
		alt = FileAccess.get_file_as_string("res://netz/einstellungen.json")
	var daten = JSON.parse_string(alt)
	_pruef(daten is Dictionary, "einstellungen.json lesbar")
	var w := WAttrappe.new()
	w.quelle = q
	root.add_child(w)
	var e := EinstellungenSeite.new(w)
	root.add_child(e)
	e._laden()
	_pruef(e._text_neu(e._basis_text) == e._basis_text, "unverändert zurückgeschrieben: Zeichen für Zeichen gleich")
	var host := Control.new()
	root.add_child(host)
	e.ui_seite(host)
	e.sichtbar(true)
	_pruef(e._gruppen.size() >= 15, "%d Gruppen" % e._gruppen.size())
	var werte := 0
	var ohne_art := 0
	for g in e._gruppen:
		e._gruppe = g
		e._inhalt_fuellen()
		var flach: Array = []
		e._flach(e.daten[g], [g], flach)
		werte += flach.size()
		for z in flach:
			if not e.standard.has(z["key"]):
				ohne_art += 1
	_pruef(werte >= 100 and e._zeilen.size() > 0, "%d Werte, Zeilen gebaut" % werte)
	_pruef(ohne_art == 0, "jeder Wert hat einen Standard (ohne: %d)" % ohne_art)
	# Änderungen
	var tipp: Array = ["tipp", "figur"]
	e._wert_neu("tipp.figur", tipp, 75.0, Callable(), false)
	_pruef(is_equal_approx(float(e._holen(e.daten, tipp)), 75.0), "Zahl geändert")
	var neu_text := q.text(pfad)
	var zeilen_alt := alt.split("\n")
	var zeilen_neu := neu_text.split("\n")
	var diff := 0
	if zeilen_alt.size() == zeilen_neu.size():
		for i in zeilen_alt.size():
			if zeilen_alt[i] != zeilen_neu[i]:
				diff += 1
	_pruef(zeilen_alt.size() == zeilen_neu.size() and diff == 1, "nur eine Zeile unterscheidet sich (%d)" % diff)
	_pruef(q.geaendert.has(pfad), "als offene Änderung gemerkt")
	e._wert_neu("tipp.figur", tipp, e.standard["tipp.figur"]["standard"], Callable(), false)
	_pruef(is_equal_approx(float(e._holen(e.daten, tipp)), 60.0), "Standard stellt wieder her")
	e._wert_neu("tipp.figur", tipp, 90.0, Callable(), false)
	e._wert_neu("tipp.figur", tipp, e._holen(e.basis, tipp), Callable(), false)
	_pruef(is_equal_approx(float(e._holen(e.daten, tipp)), float(e._holen(e.basis, tipp))), "zurück stellt den Öffnungsstand her")
	# Schutz
	var farbe: Array = ["ueberkopf", "farbe_heil"]
	e._wert_neu("ueberkopf.farbe_heil", farbe, "rot", Callable(), false)
	_pruef(String(e._holen(e.daten, farbe)) == "#7dff9a", "Farbe nur als #rrggbb")
	e._wert_neu("ueberkopf.farbe_heil", farbe, "#112233", Callable(), false)
	_pruef(String(e._holen(e.daten, farbe)) == "#112233", "gültige Farbe übernommen")
	e._wert_neu("ueberkopf.farbe_heil", farbe, "#7dff9a", Callable(), false)
	var hoehen: Array = ["tipp", "figur_hoehen"]
	e._wert_neu("tipp.figur_hoehen", hoehen, [0.5, 1.0], Callable(), false)
	_pruef((e._holen(e.daten, hoehen) as Array).size() == 3, "Zahlenliste behält ihre Länge")
	e._wert_neu("tipp.figur_hoehen", hoehen, [0.4, 1.0, 1.8], Callable(), false)
	_pruef(is_equal_approx(float((e._holen(e.daten, hoehen) as Array)[2]), 1.8), "Zahlenliste geändert")
	e._wert_neu("tipp.figur_hoehen", hoehen, [0.3, 1.0, 1.7], Callable(), false)
	var an: Array = ["effekte", "wackeln"]
	e._wert_neu("effekte.wackeln", an, false, Callable(), false)
	_pruef(e._holen(e.daten, an) == false, "Schalter geändert")
	e._wert_neu("effekte.wackeln", an, true, Callable(), false)
	# alles wieder zurück: keine offene Änderung mehr (wenn sie vorher keine war)
	e._alles_zurueck()
	if not vorher_geaendert:
		_pruef(not q.geaendert.has(pfad), "nach „Alles zurücknehmen“ keine offene Änderung")
	if q.geaendert.has(pfad) and not vorher_geaendert:
		q.verwerfen(pfad)
	print("WERKSTATT_EINSTELLUNGEN: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
