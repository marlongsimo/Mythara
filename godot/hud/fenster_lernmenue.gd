extends "res://hud/fenster_server.gd"
## Die serverseitige Tafel liefert nur die Darstellung. Menüaktionen bleiben lokal.
static func frei() -> bool: return true
var _seite := ""
var _lernen
var _aktionen := {}

func _ready() -> void:
	var hud := GhHilfe.hud_von(self)
	if hud == null or hud.get("lernen") == null or hud.lernen.buch.is_empty():
		schliessen.emit.call_deferred()
		return
	_lernen = hud.lernen
	_seite = _lernen.buch.start
	_vorbereiten()
	super()

func _vorbereiten() -> void:
	var seite: Dictionary = _lernen.buch.seiten[_seite]
	_aktionen.clear()
	var teile := []
	if _lernen.aktiv != "":
		var k: Dictionary = _lernen.buch.kurse[_lernen.aktiv]
		var i: int = _lernen.stand(_lernen.aktiv)
		teile.append({"art":"text","stil":"titel","text":k.titel,"fortschritt":float(i) / k.schritte.size()})
		teile.append({"art":"text","text":k.schritte[i].text})
		teile.append({"art":"knopf","text":"Übung pausieren | Pause lesson","id":"pause"})
		teile.append({"art":"trenner"})
	for t in seite.teile:
		if t.art == "knopf":
			var id := str(_aktionen.size())
			_aktionen[id] = t
			var text := Tx.wahl(t.text)
			if t.aktion == "lernen":
				var n: int = _lernen.buch.kurse[t.ziel].schritte.size()
				var i: int = _lernen.stand(t.ziel)
				text += "  %d/%d" % [i, n]
				if i == n: text += Tx.wahl("  · Wiederholen |   · Repeat")
			teile.append({"art":"knopf","text":text,"id":id})
		elif t.art == "text":
			teile.append({"art":"text","text":t.text,"stil":t.get("stil", "")})
		else:
			teile.append({"art":"trenner"})
	daten = {"titel":seite.titel,"breite":"breit","teile":teile}

func knopf(kid: String, _zu_nachher: bool) -> void:
	if kid == "pause":
		_lernen.pause()
	elif _aktionen.has(kid):
		var t: Dictionary = _aktionen[kid]
		match t.aktion:
			"seite":
				_seite = t.ziel
			"lernen":
				_lernen.starten(t.ziel)
				schliessen.emit()
				return
			"fenster":
				var hud := GhHilfe.hud_von(self)
				schliessen.emit()
				hud.fenster_oeffnen.call_deferred(_lernen.FENSTER[t.ziel], t.ziel)
				return
	else:
		return
	_vorbereiten()
	_bauen()

func _zu(_melden: bool) -> void:
	schliessen.emit()
