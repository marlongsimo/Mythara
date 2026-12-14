extends RefCounted
## Testdaten der Händler-Fenster (gleich den Szenen der Web-Referenz-Fotos). Besitzer: HUD.

static func rucksack() -> Array:
	var a: Array = [["splitter", 340], ["heiltrank", 3], ["ritterschwert", 1], ["rundschild", 1], ["stamm_eiche", 14], ["messer", 1], ["hammer", 1], ["barren_kupfer", 8], ["lederpanzer", 1], ["flachs", 25], ["bogensehne", 4]]
	a.resize(24)
	return a

static func bank() -> Dictionary:
	return {"ort": "Bank der Splitterlande", "platzhalter": true, "plaetze": 200, "rucksack": rucksack(),
		"bank": [["splitter", 12480], ["kleiner_heiltrank", 25], ["heiltrank", 7], ["eisenwacht", 1], ["eidschwert", 1], ["stamm_eiche", 340], ["stamm_tanne", 120], ["barren_eisen", 64], ["barren_kupfer", 200], ["leder_weich", 45], ["mondlangbogen", 1], ["stoff_mond", 18], ["eisenwacht_episch", 1], ["erz_sterneisen", 12], ["magierrobe_legendaer", 1], ["barren_splittereisen", 9], ["stamm_weltenbaum", 3], ["erz_ureisen", 2], ["flachs", 150000], ["hanf", 10500000], ["bogensehne", 0], ["messer", 1], ["hammer", 1]],
		"tabs": {"splitter": 0, "kleiner_heiltrank": 1, "heiltrank": 1, "stamm_eiche": 2, "stamm_tanne": 2, "barren_eisen": 2, "barren_kupfer": 2, "leder_weich": 2, "flachs": 3, "hanf": 3}}

static func laden() -> Dictionary:
	return {"id": "waffen", "geld": 340, "rucksack": rucksack()}

static func handel(zwei := false) -> Dictionary:
	return {"mit": "Mira", "stufe": 2 if zwei else 1, "freiIch": 14, "freiEr": 9, "rucksack": rucksack(),
		"ich": {"posten": [["heiltrank", 2], ["stamm_eiche", 10]], "splitter": 150, "ok": false},
		"er": {"posten": [["eisenwacht", 1]], "splitter": 0, "ok": true}}

static func herstellen() -> Dictionary:
	return {"titel": "Was willst du herstellen?", "menge": "5", "ergebnisse": [
		{"id": "mondkurzbogen", "name": "Eiben-Kurzbogen", "zeile": "Bogenbau 12", "hoechstens": 12},
		{"id": "mondlangbogen", "name": "Eiben-Langbogen", "zeile": "Bogenbau 14", "hoechstens": 5},
		{"id": "bogensehne", "name": "Bogensehne", "zeile": "", "hoechstens": 20},
		{"id": "sternarmbrust", "name": "Eiben-Armbrust", "zeile": "", "hoechstens": 0, "zu": "Handwerk 40"}]}
