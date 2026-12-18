#!/usr/bin/env python3
"""Mythara – Kampfgebiete der offenen Welt für die Simulation (shared/weltzonen.ts).

Jede Region der Welt ist Kampfgebiet (Einzelkampf), außer den sicheren (SICHER, z. B. die Waldmark). Je Gebiet: das Gehraster der ganzen Region aus den Weltdaten (echtzeit/welt, „geh“ je Chunk) in Rechenfeldern
(ein Weltfeld = ein Rechenfeld, 48 Bildpunkte) und die Lager der Gegner in Weltfeldern. Der Spielserver rechnet darauf eine
gemeinsame Simulation; die offene Welt zeigt Gegner, Treffer und Leben an derselben Stelle – ohne eigene Kampfszene.
Aufruf (im Ordner realtime): python3 werkzeug/weltzonen.py
"""
import json, os
HIER = os.path.dirname(os.path.abspath(__file__)); WURZEL = os.path.normpath(os.path.join(HIER, "..", "..")); WELT = os.path.join(WURZEL, "echtzeit", "welt")
C = 32
welt = json.load(open(os.path.join(WELT, "welt.json")))
# Grundregel: JEDE Region der Welt ist ein Kampfgebiet mit Einzelkampf (einer gegen einen) – neue Regionen also automatisch.
# Ausnahmen nur hier (aggro/leine/wandern: Angriffsreichweite, Verfolgungsweite, Umherstreifen der Gegner – sonst 5/14/4):
#   SICHER     – Regionen, in denen nicht gekämpft wird (sicherer Ort)
#   BESONDERS  – Regionen mit eigenem Kartennamen, eigener Stufe, Gegnerlagern und Mehrkampf-Bereichen (Weltfelder [x0, y0, x1, y1])
SICHER: set = set()  # seit Zonen Stufe 2 (25.11.2026) ist auch die Waldmark Teil der einen Kampfwelt (Einzelkampf, ohne Gegner)
# Der Unterschlupf (Welt-Pipeline, werkzeug/welt/unterschlupf.mjs): Lager und Mehrkampf-Halle kommen aus der Quelle der Region
import subprocess
US = json.loads(subprocess.run(["node", "-e", "import('./werkzeug/welt/unterschlupf.mjs').then((m) => console.log(JSON.stringify({ lager: m.LAGER, mehrkampf: m.MEHRKAMPF })))"],
                               cwd=os.path.join(WURZEL, "realtime"), capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])  # die Quelle meldet zuerst ihren Umfang
BESONDERS = {
    # #116: nach der Quest die Bosse öffentlich in ihren Räumen (stärkere Fassung, Wiederkehr 10 min); wer die Quest macht oder „eigene Instanz“ wählt, steht in einer Kopie und sieht sie nicht
    "federmutter_kammer": {"leine": 14, "wandern": 0, "mehrkampf": [[11520, 9600, 11551, 9631]], "lager": [("federmutter", 11536, 9611)]},  # #132: ihr Nest unter dem Steinkreis
    "rabengrund_thronsaal": {"leine": 14, "wandern": 0, "mehrkampf": [[10752, 9600, 10783, 9631]], "lager": [("oberster_rabenpriester", 10768, 9606)]},
    "hauptmann_gruft": {"leine": 14, "wandern": 0, "mehrkampf": [[11200, 9600, 11231, 9631]], "lager": [("grauer_hauptmann", 11216, 9619)]},
    "tempel_kammer": {"leine": 14, "wandern": 0, "mehrkampf": [[11360, 9600, 11391, 9631]], "lager": [("sandmutter", 11376, 9612)]},
    "wrack_kajuete": {"leine": 14, "wandern": 0, "mehrkampf": [[11488, 9600, 11519, 9631]], "lager": [("wrackkapitaen", 11504, 9614)]},
    # #147 (Welt c51186c7): das Erzberg-Bergwerk unter den Hochlanden (Untergrund) – Stollen, Trollhalle, Urkammer; vorerst ohne Gegner und ohne Boss (die Trollhalle für den Mini-Boss später)
    # #160 (Block H, Welt 75b65e38): die Halle im Bergwerk ist Grumholds Raum (Instanz trollhalle) und nach H4 seine öffentliche Arena (friedlich gegen alle ohne grumhold_danach)
    "hochlande_bergwerk": {"leine": 10, "wandern": 2, "mehrkampf": [[11595, 9602, 11618, 9624]], "lager": [("grumhold", 11607, 9611)]},
    # die Räume der Sturmschwinge und der Frostwitwe als eigene Gebiete (Instanzen in shared/bosse.ts): Mehrkampf; die Eishöhle ist zugleich der öffentliche Ort der Frostwitwe
    "horst_grauhorn": {"leine": 14, "wandern": 0, "mehrkampf": [[11712, 9600, 11743, 9631]], "lager": []},
    "eishoehle_hochpass": {"leine": 14, "wandern": 0, "mehrkampf": [[11744, 9600, 11775, 9631]], "lager": [("frostwitwe", 11760, 9611)]},
    # öffentlich auf dem Gipfel des Grauhorns (Nest, Welt a897bc23): die Sturmschwinge nach H4
    "fl_216_169": {"leine": 14, "wandern": 4, "mehrkampf": [[7016, 5522, 7044, 5550]], "lager": [("sturmschwinge", 7030, 5536)]},
    # Phase 10 (#92): Klippenhöhlen (Untergrund, Welt #82) – Strandräuber im Schmugglerversteck, Krabben im Gezeitenbecken; der Wrackkapitän in der Kajüte (Instanz wrack_kajuete)
    "klippenhoehlen": {"leine": 10, "wandern": 2,
                       "lager": [("strandraeuber_saebel", 11442, 9618), ("strandraeuber_armbrust", 11444, 9614), ("strandraeuber_saebel", 11470, 9616), ("strandraeuber_armbrust", 11468, 9614),
                                 ("riesenkrabbe", 11450, 9645), ("strandkrabbe", 11448, 9643)]},
    # Phase 10 (#92): Smaragdküste (Festland-Kacheln) – Krabben am Strand und Wrack, Seevögel an den Klippen, Strandräuber am Wrack, Lurche in den Mangroven.
    "fl_186_211": {"leine": 12, "wandern": 3,
                   "lager": [("strandkrabbe", 6189, 7132), ("strandkrabbe", 6187, 7130), ("strandkrabbe", 6189, 7130),   # am Strand nördlich der Möwenbucht (vorher 6236|7148: dort stehen jetzt Häuser)
                            
                             ("seevogel", 6160, 7060), ("seevogel", 6158, 7058), ("seevogel", 6140, 7110)]},
    "fl_186_225": {"leine": 12, "wandern": 3,
                   "lager": [("riesenkrabbe", 6290, 7263), ("strandraeuber_saebel", 6288, 7261), ("strandraeuber_armbrust", 6290, 7261), ("strandraeuber_saebel", 6292, 7261)]},
    "fl_201_225": {"leine": 12, "wandern": 3, "lager": [("mangrovenlurch", 6500, 7580), ("mangrovenlurch", 6498, 7578), ("mangrovenlurch", 6500, 7578)]},
    # Phase 9 (#86): die Glutsande (Festland-Kacheln der Welt #79) – Sandkriecher in den Dünen, Glutskorpione an der Salzpfanne, Karawanenräuber am Kanal (F1).
    # #155: am Kanal standen zu viele Gegner (Sandkriecher, Skorpione, dazu die Gegnerplätze); die Skorpione stehen jetzt an der Salzpfanne, die Räuber für F1 unten in LAGER_ORT
    "fl_216_211": {"leine": 12, "wandern": 3, "lager": []},
    "fl_216_198": {"leine": 12, "wandern": 3,
                   "lager": [("karawanenraeuber_saebel", 7209, 6728), ("karawanenraeuber_saebel", 7207, 6726), ("karawanenraeuber_bogen", 7209, 6726), ("karawanenraeuber_bogen", 7211, 6726)]},
    # Phase 9 (#86, F3): der versandete Tempel (Untergrund, Welt #79) – Glutgeister und Sandkriecher; die Sandmutter in ihrer Kammer (Instanz tempel_kammer)
    "tempel": {"leine": 10, "wandern": 2, "lager": [("glutgeist", 11294, 9622), ("sandkriecher", 11292, 9620), ("glutgeist", 11328, 9618), ("glutgeist", 11326, 9616), ("sandkriecher", 11312, 9640)]},
    # Phase 8 (#58): die Fahlen Weiten (Festland-Kacheln der Welt #50) – Heidewölfe in der offenen Heide, der Rudelführer mit Rudel (E1),
    # Wiedergänger bei den Hügelgräbern (friedlich beim Glockenschlag), Deserteure am Grenzposten (E3).
    # Festland-Kacheln: seit #122 Teil der Kampfwelt
    "fl_201_183": {"leine": 12, "wandern": 3,
                   "lager": [("heidewolf", 6571, 5889), ("heidewolf", 6569, 5887), ("heidewolf", 6571, 5887),
                             ("deserteur_schwert", 6640, 6110), ("deserteur_schwert", 6638, 6108), ("deserteur_armbrust", 6640, 6108), ("deserteur_armbrust", 6630, 6122)]},
    "fl_201_169": {"leine": 12, "wandern": 3,
                   "lager": [("rudelfuehrer", 6508, 5837), ("heidewolf", 6506, 5835), ("heidewolf", 6508, 5835),
                             ("wiedergaenger", 6479, 5795), ("wiedergaenger", 6477, 5793), ("wiedergaenger", 6440, 5760)]},
    # Phase 8 (#58): Grabkammern und das Grab des Grauen Hauptmanns (Untergrund, Welt #50) – Grabwächter und Wiedergänger; der Hauptmann in der Gruft (Instanz)
    "grabkammer_1": {"leine": 10, "wandern": 1, "lager": [("grabwaechter", 11088, 9614), ("wiedergaenger", 11086, 9612), ("wiedergaenger", 11088, 9612)]},
    "grabkammer_2": {"leine": 10, "wandern": 1, "lager": [("grabwaechter", 11120, 9614), ("wiedergaenger", 11118, 9612), ("wiedergaenger", 11120, 9612)]},
    "hauptmann_grab": {"leine": 10, "wandern": 1, "lager": [("grabwaechter", 11158, 9618), ("grabwaechter", 11162, 9618), ("wiedergaenger", 11160, 9618), ("wiedergaenger", 11180, 9640), ("wiedergaenger", 11182, 9638)]},
    # Phase 7 (#40): Ostufer – Schlickkrebse am Westufer, Splitterreiher auf den Wiesen (Stufe 45–60, nur über die Fähre)
    "ostufer": {"leine": 12, "wandern": 3,
                "lager": [("schlickkrebs", 6800, 6526), ("schlickkrebs", 6798, 6524), ("schlickkrebs", 6799, 6557), ("schlickkrebs", 6801, 6555),
                          ("splitterreiher", 6830, 6480), ("splitterreiher", 6828, 6478), ("splitterreiher", 6860, 6540), ("splitterreiher", 6870, 6600), ("splitterreiher", 6868, 6598)]},
    # Phase 7 (#40, D2): der Turm mit dem grünen Licht – Turmwächter auf den Ebenen, das Grünlicht mit einem Wächter auf dem Dach
    "turm_ebene1": {"leine": 10, "wandern": 1, "lager": [("turmwaechter", 10896, 9612), ("turmwaechter", 10894, 9610)]},
    "turm_ebene2": {"leine": 10, "wandern": 1, "lager": [("turmwaechter", 10928, 9612), ("turmwaechter", 10926, 9610)]},
    "turm_ebene3": {"leine": 10, "wandern": 1, "lager": [("turmwaechter", 10960, 9612)]},
    # #150 (D2): auf dem Dach Mehrkampf – sonst bindet der Turmwächter den Helden, und das Grünlicht, das ihn heilt, ist nicht anzugreifen („Kämpft schon mit jemand anderem“)
    "turm_dach": {"leine": 10, "wandern": 1, "mehrkampf": [[10976, 9600, 11007, 9631]], "lager": [("gruenlicht", 10990, 9612), ("turmwaechter", 10988, 9614)]},
    # Phase 6 (#17, #26): Aschenwerth – drei Novizen am Steinkreis (friedlich mit Rabenkapuze), Akoluthen und die Federmutter im Heiligtum, Moorraben am Moor
    # dazu Phase 4 (#15): Banditenlager am Moorrand im Norden (Späher, Schläger, Armbrustschütze) – Mehrkampf, damit ein fliehender Späher Hilfe bekommt
    "aschenwerth": {"leine": 12, "wandern": 2, "mehrkampf": [[6209, 6596, 6233, 6616]],
                    "lager": [("bandit_spaeher", 6215, 6604), ("bandit_spaeher", 6227, 6604), ("bandit_schlaeger", 6221, 6605), ("bandit_armbrust", 6219, 6610), ("bandit_spaeher", 6225, 6610),
                              ("rabenpriester_novize", 6243, 6730), ("rabenpriester_novize", 6247, 6730), ("rabenpriester_novize", 6245, 6732),
                              ("rabenpriester_akoluth", 6204, 6731), ("rabenpriester_akoluth_speer", 6206, 6733),
                              ("moorrabe", 6185, 6695), ("moorrabe", 6187, 6695), ("moorrabe", 6189, 6695)]},
    # Phase 6 (#17, #26): Rabengrund – Federgänge mit Moorrabenschwärmen und Akoluthen bis zum Kerker; der Oberste wartet im Thronsaal (Instanz, shared/bosse.ts)
    "rabengrund": {"leine": 10, "wandern": 2, "mehrkampf": [],
                   "lager": [("moorrabe", 10592, 9643), ("moorrabe", 10590, 9641), ("moorrabe", 10592, 9641),
                             ("rabenpriester_akoluth", 10600, 9631), ("rabenpriester_akoluth_speer", 10598, 9629),
                             ("moorrabe", 10622, 9672), ("moorrabe", 10624, 9672), ("moorrabe", 10616, 9674),
                             ("rabenpriester_akoluth_speer", 10640, 9625), ("rabenpriester_akoluth", 10638, 9623), ("kerkermeister", 10645, 9612)]},  # C3: der Kerkermeister im Kerker trägt den Schlüssel
    # Banditen-Hauptquartier unter der Hütte in der Westmark: neun Dolch-Banditen in sechs Räumen, die Halle ist Mehrkampf; Gegner bleiben in ihren Räumen
    # Phase 4: die Quelle stellt Dolch-Banditen auf – hier bekommen sie ihre Rolle: Wachstube Schläger + Armbrust, Schlafsaal Schläger + Späher, Beutelager Schläger, Halle gemischt
    "unterschlupf": {"karte": "unterschlupf", "stufe": 4, "aggro": 4, "leine": 10, "wandern": 2, "mehrkampf": US["mehrkampf"],
                     "lager": [(art, l[1], l[2]) for art, l in zip(["bandit_schlaeger", "bandit_armbrust", "bandit_schlaeger", "bandit_spaeher", "bandit_schlaeger", "bandit_armbrust", "bandit_schlaeger", "bandit_spaeher"], US["lager"])]},
    # Phase 4 (#15): Späher-Lager in der Westmark (Zelte der Welt-Pipeline, #21) – Mehrkampf, damit ein fliehender Späher beim Kumpan wirklich Hilfe bekommt
    "westmark": {"aggro": 4, "leine": 10, "wandern": 2, "mehrkampf": [[6273, 6566, 6299, 6586]],
                 "lager": [("bandit_spaeher", 6281, 6574), ("bandit_spaeher", 6286, 6572), ("bandit_spaeher", 6291, 6576), ("bandit_spaeher", 6283, 6580), ("bandit_spaeher", 6289, 6580), ("bandit_spaeher", 6279, 6577)]},
    # Phase 4 (#16): Hauptmann Rotmantel als öffentlicher Mini-Boss (3 min Wiederkehr, config.ts) – wer B4 noch hat, ist in seiner eigenen Kopie der Kammer (shared/bosse.ts)
    "rotmantel_kammer": {"aggro": 3, "leine": 8, "wandern": 0, "mehrkampf": [[10432, 9600, 10463, 9631]], "lager": [("rotmantel", 10448, 9614)]},
    # Die Banditen-Lichtung im Kreuzwald: vier Dolch-Banditen, Einzelkampf (seit 22.11.2026, vorher Mehrkampf). Karte/Stufe wie bisher (Buchungen laufen als „kreuzwald“).
    "waldweg": {"karte": "kreuzwald", "stufe": 3, "aggro": 4,
                "lager": [("bandit_dolch", 6544, 6579), ("bandit_dolch", 6556, 6575), ("bandit_dolch", 6548, 6589), ("bandit_dolch", 6561, 6586)]},
    # Die verfallene Feste im Nordwald (24.11.2026): fünf Waldgolems im Innenhof, Aggro 4 Felder (nur gegen Helden unter Level 15, config.ts), Leine 10, Streifen 2
    "nordwald": {"aggro": 4, "leine": 10, "wandern": 2,
                 "lager": [("waldgolem", 6286, 6371), ("waldgolem", 6300, 6366), ("waldgolem", 6359, 6376), ("waldgolem", 6294, 6381), ("waldgolem", 6353, 6388)]},
    # Feste Lager (Zielscheiben der Waldmark, Plünderer und Puppen auf Ankerholm, Moosrain und Kuhgehege im Osthof, Süden): die Plätze stehen seit 15.12.2026 in
    # welt/lager.json (Feld „plaetze“, Werkstatt mit Reglern); hier nur noch die Werte der Region
    "waldmark": {"aggro": 0, "leine": 1, "wandern": 0, "lager": []},   # Zielscheiben: unverwundbar, greifen nie an (config.ts zielscheibe)
    "ankerholm": {"aggro": 0, "leine": 6, "wandern": 1, "lager": []},  # #190 Einsteiger-Insel: Aggro 0, Einsteiger greifen selbst an
    "osthof": {"aggro": 0, "leine": 8, "wandern": 2, "lager": []},     # Moosrain („Der stille Rain“) und Kuhgehege
    "fl_201_211": {"leine": 12, "wandern": 3, "lager": []},          # Süden (#126): Heckenhof bis Lehmfurt
}
# Feste Lager aus welt/lager.json (Feld „plaetze“, seit 15.12.2026 statt der Listen hier): jeder Gegner auf seinem Platz (Versatz zur Mitte x/y, in der Reihenfolge von „g“),
# ohne Ausweichen auf ein freies Feld – so wie vorher die Listen in BESONDERS und SUEDEN. Region: die erste, die die Mitte enthält (auch Untergrund/Insel).
# Setzt die Werkstatt „radius“ oder passt die Zahl der Gegner nicht mehr zu den Plätzen, stehen sie in Ringen wie die übrigen Lager (Hinweis).
LAGER_DATEI = os.environ.get("LAGER_DATEI") or os.path.join(WURZEL, "realtime", "welt", "lager.json")   # LAGER_DATEI: Probe-Datei (test/lager-einstellbar)
_L = json.load(open(LAGER_DATEI, encoding="utf-8")) if os.path.exists(LAGER_DATEI) else {"lager": []}
LAGER_REICH = {}
def _region_alle(x, y, ebene=True):
    for rid_, e_ in welt["regionen"].items():
        R_ = e_["region"]
        if R_.get("ebene") and not ebene: continue
        ux_, uy_ = R_["ursprung"]; bw_, bh_ = R_["chunks"]
        if ux_ * C <= x < (ux_ + bw_) * C and uy_ * C <= y < (uy_ + bh_) * C: return rid_
    return None
GP_ALIAS = {"wolf": ["heidewolf"], "strandraeuber": ["strandraeuber_saebel", "strandraeuber_armbrust"], "karawanenraeuber": ["karawanenraeuber_saebel", "karawanenraeuber_bogen"],
            "wegelagerer": ["wegelagerer_knueppel", "wegelagerer_schleuder"]}
import re as _re
BEKANNT = set(_re.findall(r"^  ([a-z_0-9]+): \{ name:", open(os.path.join(WURZEL, "realtime", "shared", "config.ts"), encoding="utf-8").read(), _re.M))
GP = {}; GP_AUS = {"fehlt": 0, "unbekannt": 0}
# Je Lager einstellbar (Nutzer 15.12., Werkstatt): radius = Ringabstand der Aufstellung, wandern = Umherstreifen, leine = Verfolgungsweite. Fehlt ein Feld, gilt der Standard
# (radius 2, ab 9 Gegnern 3; wandern und leine der Region, sonst 4 bzw. 14). Grenzen: radius 1–8, wandern 0–10, leine 6–20 (außerhalb: auf die Grenze gesetzt, mit Hinweis).
LAGER_GRENZEN = {"radius": (1, 8), "wandern": (0, 10), "leine": (6, 20)}
def _lagerwert(lg, k):
    v = lg.get(k)
    if v is None: return None
    try: v = float(v)
    except (TypeError, ValueError): print(f"  Hinweis: Lager {lg.get('nr')} {lg.get('name')}: {k} = {lg.get(k)!r} ist keine Zahl – Standard"); return None
    lo, hi = LAGER_GRENZEN[k]
    if v < lo or v > hi: print(f"  Hinweis: Lager {lg.get('nr')} {lg.get('name')}: {k} {v:g} außerhalb {lo}–{hi} – auf {min(hi, max(lo, v)):g} gesetzt"); v = min(hi, max(lo, v))
    return int(v) if v == int(v) else v
LAGER_ERSATZ = {"sandskorpion": "glutskorpion", "sandsteingolem": "ockerhyaene", "donnereber": "heidewolf", "blattgehoern": "heidewolf", "waldorakel": "mangrovenlurch",
                "hochlandgreif": "klippenadler", "splittergolem": "bergtroll", "splittergnom": "hochlandwidder", "runenbrecher": "hochlandbaer", "mondgeist": "hochlandwidder",
                "eisfang": "frostwolf", "eisbergtroll": "eisgolem"}
import math as _m
def _aufstellung(lg):
    """Gegner eines Lagers aus welt/lager.json mit ihren Weltfeldern: [(art, x, y, eigene Werte)]. Reihe der Arten aus „g“ (mit LAGER_ERSATZ und GP_ALIAS);
    Plätze aus „plaetze“ (fest, Versatz zur Mitte), sonst Ringe um die Mitte (6, 12, 18 Plätze im Abstand radius). Unbekannte Arten fallen weg (gezählt)."""
    reihe = []; zaehler = {}
    for a_, n_ in lg["g"].items():
        a2 = LAGER_ERSATZ.get(a_, a_)
        for _ in range(n_):
            al = GP_ALIAS.get(a2, [a2]); k_ = zaehler.get(a2, 0); zaehler[a2] = k_ + 1; reihe.append(al[k_ % len(al)])
    r_, wd_, le_ = _lagerwert(lg, "radius"), _lagerwert(lg, "wandern"), _lagerwert(lg, "leine")
    abst = r_ if r_ is not None else (2 if len(reihe) <= 8 else 3)
    eigen = {**({"wandern": wd_} if wd_ is not None else {}), **({"leine": le_} if le_ is not None else {})}
    pl = lg.get("plaetze")
    if pl is not None and (r_ is not None or len(pl) != len(reihe)):
        print(f"  Hinweis: Lager {lg.get('nr')} {lg.get('name')}: {'radius gesetzt' if r_ is not None else f'{len(reihe)} Gegner, aber {len(pl)} Plätze'} – Aufstellung in Ringen statt fester Plätze"); pl = None
    aus = []
    for k_, art in enumerate(reihe):
        if art not in BEKANNT: GP_AUS["unbekannt"] += 1; continue
        if pl is not None: ox, oy = int(pl[k_][0]), int(pl[k_][1])
        elif k_ == 0: ox, oy = 0, 0
        else:   # Ringe um die Mitte: 6, 12, 18 Plätze
            ring = 1 if k_ <= 6 else 2 if k_ <= 18 else 3; n_ring = {1: 6, 2: 12, 3: 18}[ring]; k0 = {1: 1, 2: 7, 3: 19}[ring]
            ang = 2 * _m.pi * (k_ - k0) / n_ring; ox, oy = round(_m.cos(ang) * abst * ring), round(_m.sin(ang) * abst * ring)
        aus.append((art, int(lg["x"]) + ox, int(lg["y"]) + oy, eigen))
    return aus
for lg in [l for l in _L["lager"] if l.get("plaetze") is not None]:
    rid_ = _region_alle(int(lg["x"]), int(lg["y"]))
    if rid_ is None: print(f"  Hinweis: festes Lager {lg.get('nr')} {lg.get('name')}: keine Region bei {lg['x']},{lg['y']} – übersprungen"); continue
    for (art, gx, gy, eigen) in _aufstellung(lg):
        BESONDERS.setdefault(rid_, {"leine": 12, "wandern": 3, "lager": []}).setdefault("lager", []).append((art, gx, gy))
        if eigen: LAGER_REICH[(art, gx, gy)] = {**LAGER_REICH.get((art, gx, gy), {}), **eigen}
# Lager nach Weltkoordinaten (#155): sie kommen in das erste Gebiet der Oberwelt, das die Stelle enthält – unabhängig vom Zuschnitt der Kacheln
# (die Salzpfanne lag erst in fl_216_198, dann in fl_228_198, je nach Stand der Welt)
LAGER_ORT = [
    # F2 „Fünf Glutskorpione vertreiben“ (SALZPFANNE.skorpione 7330|6646 in shared/quest_f_orte.ts): südlich der Salzbecken
    ("glutskorpion", 7330, 6648), ("glutskorpion", 7327, 6650), ("glutskorpion", 7333, 6650), ("glutskorpion", 7325, 6647), ("glutskorpion", 7335, 6647),
    # F1 „Ende des Grases“ (KANAL 7114|6852 in shared/quest_f_orte.ts, seit #155; vorher 7046|6852): zwei Säbel- und ein Bogenräuber am ausgetrockneten Kanal –
    # fest, unabhängig von den Gegnerplätzen der Welt (sonst stand dort, je nach Lauf, eine Hyäne oder eine Dreiergruppe der Gegnerplätze)
    ("karawanenraeuber_saebel", 7112, 6846), ("karawanenraeuber_saebel", 7116, 6846), ("karawanenraeuber_bogen", 7114, 6844),
]
for (art_, lx, ly) in LAGER_ORT:
    for rid_, e_ in welt["regionen"].items():
        R_ = e_["region"]
        if R_.get("ebene"): continue
        ux_, uy_ = R_["ursprung"]; bw_, bh_ = R_["chunks"]
        if ux_ * C <= lx < (ux_ + bw_) * C and uy_ * C <= ly < (uy_ + bh_) * C:
            BESONDERS.setdefault(rid_, {"leine": 12, "wandern": 3, "lager": []}).setdefault("lager", []).append((art_, lx, ly)); break
# KANON „Wege sind sicher“ (Nutzer 28.11.): Lager, die bewusst am Weg stehen (Quest-Szenen), bekommen eine kleinere Reichweite, damit sie den Weg nicht erreichen
# (Wandern + Aggro + 2 ≤ Abstand zum Weg; Prüfung werkzeug/welt/wegsicher.py, test/welt-wegsicher.test.mjs). Mit Quests abgestimmt (28.11.). Die übrigen Lager am Weg
# sind dafür verschoben (Westmark, Nordwald, Aschenwerth, Fahle Weiten, Ostufer, Glutsande, Küste; Mehrkampf-Bereiche mitverschoben).
LAGER_REICH = {**LAGER_REICH, **{k: {"aggro": 2.5, "wandern": 0} for k in [("deserteur_schwert", 6640, 6110), ("deserteur_schwert", 6638, 6108), ("deserteur_armbrust", 6640, 6108), ("deserteur_armbrust", 6638, 6110)]},   # E3 „Fahnenflucht“: Grenzposten
               **{k: {"wandern": 0} for k in [("kraehenschwarm", 6481, 6821)]}}   # S1 „Saat und Krähen“: über dem Acker (Aggro 4 der Gegnerart)
# #130 Gegnerdichte (Welt, welt/gegnerplaetze.json): spätestens alle ~25 Felder ein Gegnerplatz. Plätze mit quelle „fehlt“ (Modell nötig: Ockerlande, Hochlande,
# Frostkrone, Drachenarm) vorerst ausgelassen, die des Südens stehen schon oben. Namen der Welt → Gegner (abwechselnd bei Gruppen); unbekannte Gegner fallen weg.
GP_DATEI = os.path.join(WURZEL, "realtime", "welt", "gegnerplaetze.json")
# #138: Modelle des Nutzers sind da (Figuren 8c2ed9b25) – deren Plätze mit quelle „fehlt“ gelten jetzt; der Drakling erst, wenn er als Bodengegner da ist
GP_MODELL_DA = {"steppenwolf", "ockerhyaene", "hochlandwidder", "hochlandbaer", "klippenadler", "bergtroll", "tundraelch", "frostwolf", "eisgolem", "drakling"}  # Drakling als Bodengegner: Figuren 7cd8342fd
# Gegner-Lager v2 (Welt, Nutzer 09.12.: „Lager verschieben bitte übernehmen“): welt/lager.json ERSETZT die Gegnerplätze (#130, Füllplätze) und die Streifgebiete (#143).
# Nur Gegnerarten, die es heute gibt; was noch fehlt, wird durch eine vorhandene Art ähnlicher Stufe ersetzt (LAGER_ERSATZ, bis die Modelle und Werte da sind).
LAGER2 = os.path.exists(LAGER_DATEI)
if LAGER2:
    _region_von = lambda x, y: _region_alle(x, y, ebene=False)
    for lg in _L["lager"]:
        if lg.get("plaetze") is not None: continue   # feste Lager: oben in BESONDERS
        rid_ = _region_von(lg["x"], lg["y"])
        if rid_ is None: GP_AUS["unbekannt"] += sum(lg["g"].values()); continue
        for (art, gx, gy, eigen) in _aufstellung(lg):
            GP.setdefault(rid_, []).append((art, gx, gy))
            if eigen: LAGER_REICH[(art, gx, gy)] = {**LAGER_REICH.get((art, gx, gy), {}), **eigen}
    for t in _L.get("streutiere", []):
        rid_ = _region_von(t["x"], t["y"])
        if rid_ and t["art"] in BEKANNT: GP.setdefault(rid_, []).append((t["art"], int(t["x"]), int(t["y"])))
if os.path.exists(GP_DATEI) and not LAGER2:
    for p in json.load(open(GP_DATEI, encoding="utf-8"))["plaetze"]:
        q = p.get("quelle", "")
        if (q == "fehlt" and not all(g in GP_MODELL_DA for g in p["gegner"])) or q.startswith("Süden"): GP_AUS["fehlt"] += 1 if q == "fehlt" else 0; continue
        reihe = [a for g in p["gegner"] for a in GP_ALIAS.get(g, [g])]
        for k in range(max(1, int(p.get("anzahl", 1)))):
            art = reihe[k % len(reihe)]
            if art not in BEKANNT: GP_AUS["unbekannt"] += 1; continue
            dx, dy = [(0, 0), (2, 0), (0, 2), (2, 2), (-2, 0), (0, -2)][k % 6]
            GP.setdefault(p["region"], []).append((art, int(p["x"]) + dx, int(p["y"]) + dy))
# Gebaute Lager (Quest- und Trainingsplätze wie Moosrain, Kreuzwald-Lichtung, Westmark) zählen für die Dichte mit (Hinweis der Welt): Gegnerplätze näher als
# GP_ABSTAND Felder an einem gebauten Lager fallen weg, damit dort nur die geplanten Gegner stehen
GP_ABSTAND = 20
_gebaut = [(wx, wy) for z in BESONDERS.values() for (_a, wx, wy) in z.get("lager", [])]
for rid in (list(GP) if not LAGER2 else []):
    vor = len(GP[rid]); GP[rid] = [g for g in GP[rid] if all(abs(g[1] - x) > GP_ABSTAND or abs(g[2] - y) > GP_ABSTAND for (x, y) in _gebaut)]; GP_AUS["nah"] = GP_AUS.get("nah", 0) + vor - len(GP[rid])
# #143 Streifgebiete (Welt, welt/streifgebiete.json): 5–7 Tiere derselben Art, jedes wandert für sich über eine größere Fläche (Rechteck in Weltfeldern).
# Form: {"gebiete": [{"id": "...", "gegner": "heidewolf", "anzahl": 6, "rechteck": [x0, y0, x1, y1], "region": "fl_..." (sonst die Region der Mitte)}]}
# Startfelder: zufällig (fest je Gebiet) auf freien Feldern im Rechteck, nicht näher als GP_ABSTAND an einem gebauten Lager (Questorte)
STREIF_DATEI = os.path.join(WURZEL, "realtime", "welt", "streifgebiete.json")
STREIF = {}; STREIF_AUS = 0
if os.path.exists(STREIF_DATEI) and not LAGER2:
    for s in json.load(open(STREIF_DATEI, encoding="utf-8")).get("gebiete", []):
        arten = [a for g in ([s["gegner"]] if isinstance(s["gegner"], str) else s["gegner"]) for a in GP_ALIAS.get(g, [g])]
        if not all(a in BEKANNT for a in arten): STREIF_AUS += 1; print(f"  Hinweis: Streifgebiet {s.get('id')}: Gegner {s['gegner']} unbekannt – übersprungen"); continue
        STREIF.setdefault(s.get("region"), []).append({**s, "arten": arten})
aus = ["/* Erzeugt von werkzeug/weltzonen.py – nicht von Hand ändern. Kampfgebiete der offenen Welt (jede Region außer den sicheren): Gehraster, Start, Lager der Gegner, Mehrkampf-Bereiche. */",
       "export interface WeltKampfGebiet { region: string; karte: string; name: string; x0: number; y0: number; b: number; h: number; stufe: number; /** Gehraster je Zeile in Lauflängen („12.3T.“ = 12 frei, 3 gesperrt, 1 frei; #122) */ lauf: string[]; /** dieselben Zeilen ausgeschrieben (erst beim ersten Gebrauch) */ zeilen: string[]; start: number[][]; lager: { art: string; x: number; y: number; gruppe: number; gp?: number; /** #143: Streifgebiet (Rechteck wie x/y) – das Tier wandert für sich darin */ streif?: number[]; /** je Lager (LAGER_REICH, lager.json): eigene Aggro-Reichweite, Wandern und Leine */ aggro?: number; wandern?: number; leine?: number }[]; mehrkampf: number[][]; aggro: number; leine: number; wandern: number }",
       "const ROH: Omit<WeltKampfGebiet, \"zeilen\">[] = ["]
# #122 (Entscheidung des Nutzers, 27.11.): die ganze Welt ist Kampfwelt, auch das Festland. Die Raster stehen in Lauflängen in der Datei (sonst rund 8 MB)
FESTLAND: set = set()
def lauf(zeile):
    aus, i = [], 0
    while i < len(zeile):
        j = i
        while j < len(zeile) and zeile[j] == zeile[i]: j += 1
        aus.append((str(j - i) if j - i > 1 else "") + zeile[i]); i = j
    return "".join(aus)
for rid, eintrag in welt["regionen"].items():
    if rid in SICHER: print(f"{rid}: sicherer Ort"); continue
    z = BESONDERS.get(rid, {}); R = eintrag["region"]; ux, uy = R["ursprung"]; bw, bh = R["chunks"]; x0, y0, B, H = ux * C, uy * C, bw * C, bh * C
    raster = [["T"] * B for _ in range(H)]
    for j in range(bh):
        for i in range(bw):
            p = os.path.join(WELT, f"{ux + i}_{uy + j}.json")
            if not os.path.exists(p): continue
            for yy, zeile in enumerate(json.load(open(p))["geh"]):
                for xx, ch in enumerate(zeile): raster[j * C + yy][i * C + xx] = "." if ch == "." else "T"
    # Lager auf einem gesperrten Feld: übersprungen (mit Hinweis), statt den Bau anzuhalten – so dürfen Lager für Gebiete stehen, die die Welt gerade umbaut (Phase 8: Fahle Weiten)
    alle = z.get("lager", []); frei = [(a, wx, wy) for (a, wx, wy) in alle if 0 <= wy - y0 < H and 0 <= wx - x0 < B and raster[wy - y0][wx - x0] == "."]
    gp_weg = 0; belegt = {(l[1], l[2]) for l in frei}
    for (a, wx, wy) in GP.get(rid, []):   # Gegnerplätze (#130): das nächste freie Feld im Umkreis von 4 Feldern
        f = next(((wx + ox, wy + oy) for r in range(5) for oy in range(-r, r + 1) for ox in range(-r, r + 1) if max(abs(ox), abs(oy)) == r
                  and 0 <= wy + oy - y0 < H and 0 <= wx + ox - x0 < B and raster[wy + oy - y0][wx + ox - x0] == "." and (wx + ox, wy + oy) not in belegt), None)
        if f: frei.append((a, f[0], f[1], 1)); belegt.add(f)
        else: gp_weg += 1
    if GP.get(rid): print(f"  {rid}: {len(GP[rid]) - gp_weg} Gegner aus den Gegnerplätzen (#130){f', {gp_weg} ohne freies Feld' if gp_weg else ''}")
    import random as _zufall
    for s in STREIF.get(rid, []) + [s for s in STREIF.get(None, []) if x0 <= (s["rechteck"][0] + s["rechteck"][2]) // 2 < x0 + B and y0 <= (s["rechteck"][1] + s["rechteck"][3]) // 2 < y0 + H]:
        X0, Y0, X1, Y1 = max(s["rechteck"][0], x0), max(s["rechteck"][1], y0), min(s["rechteck"][2], x0 + B - 1), min(s["rechteck"][3], y0 + H - 1)
        felder = [(x, y) for y in range(Y0, Y1 + 1) for x in range(X0, X1 + 1) if raster[y - y0][x - x0] == "." and (x, y) not in belegt
                  and all(abs(x - gx) > GP_ABSTAND or abs(y - gy) > GP_ABSTAND for (gx, gy) in _gebaut)]
        ZF = _zufall.Random(s.get("id", f"{X0},{Y0}")); ZF.shuffle(felder); n = min(int(s.get("anzahl", 6)), len(felder))
        rechteck = [(X0 - x0) / 2, (Y0 - y0) / 2, (X1 + 1 - x0) / 2, (Y1 + 1 - y0) / 2]
        for k in range(n): frei.append((s["arten"][k % len(s["arten"])], felder[k][0], felder[k][1], 0, rechteck)); belegt.add(felder[k])
        print(f"  {rid}: Streifgebiet {s.get('id')}: {n} × {'/'.join(s['arten'])} auf {X1 - X0 + 1} × {Y1 - Y0 + 1} Feldern (#143)")
    for (a, wx, wy) in alle:
        if (a, wx, wy) not in frei: print(f"  Hinweis: {rid}: Lager {a} bei {wx},{wy} liegt nicht auf freiem Feld – übersprungen")
    lager = [{"art": l[0], "x": (l[1] - x0) / 2, "y": (l[2] - y0) / 2, "gruppe": n + 1, **({"gp": 1} if len(l) > 3 and l[3] else {}), **({"streif": l[4]} if len(l) > 4 else {}), **LAGER_REICH.get((l[0], l[1], l[2]), {})} for n, l in enumerate(frei)]  # gp: aus den Gegnerplätzen (#130)
    start = eintrag["start"][0]; karte = z.get("karte", "welt_" + rid)
    aus.append("  " + json.dumps({"region": rid, "karte": karte, "name": R.get("name", rid), "x0": x0, "y0": y0, "b": B, "h": H, "stufe": z.get("stufe", R.get("stufe", 1)),
        "lauf": [lauf("".join(r)) for r in raster], "start": [[(start[0] - x0) / 2 - 0.5, (start[1] - y0) / 2 - 0.5]], "lager": lager,
        "mehrkampf": [[a - x0, b - y0, c - x0, d - y0] for (a, b, c, d) in z.get("mehrkampf", [])],
        "aggro": z.get("aggro", 5), "leine": z.get("leine", 14), "wandern": z.get("wandern", 4)}, ensure_ascii=False) + ",")
    print(f"{rid} → {karte}: {B}×{H}, {sum(r.count('.') for r in raster)} frei, {len(lager)} Gegner, {'Mehrkampf-Bereiche: ' + str(len(z['mehrkampf'])) if z.get('mehrkampf') else 'Einzelkampf'}")
aus.append("];")
aus.append("export const WELTKAMPF = ROH as WeltKampfGebiet[];")
aus.append("/** Lauflängen ausschreiben (eine Zeile) */")
aus.append("export const laufAus = (l: string): string => l.replace(/(\\d+)([^\\d])/g, (_m, n: string, c: string) => c.repeat(Number(n)));")
aus.append("for (const z of WELTKAMPF) Object.defineProperty(z, \"zeilen\", { configurable: true, enumerable: false, get() { const v = z.lauf.map(laufAus); Object.defineProperty(z, \"zeilen\", { value: v }); return v; } });")
aus.append("/** Alle Regionen der Welt (auch die sicheren) – der Server lässt dort die gemeinsame Welt zu (Anwesenheit, Chat) */")
# Position nur vom Server (16.12.): Türen, Treppen und Höhleneingänge der Weltdaten (Interaktionen mit daten.ziel) – der Server lässt einen Sprung
# in die Kampfwelt am Ziel zu, wenn der Held an der Tür stand (server/src/welt.ts startStelleErlaubt). [x, y, Radius, Ziel x, Ziel y] in Weltfeldern
import glob as _glob
TUEREN = []
for _p in sorted(_glob.glob(os.path.join(WELT, "*_*.json"))):
    for _ia in json.load(open(_p)).get("interaktionen", []):
        _z = (_ia.get("daten") or {}).get("ziel")
        if isinstance(_z, list) and len(_z) == 2 and all(isinstance(v, (int, float)) for v in _z): TUEREN.append([_ia["x"], _ia["y"], _ia.get("radius", 1.8), _z[0], _z[1]])
aus.append("/** Türen, Treppen, Höhleneingänge: [x, y, Radius, Ziel x, Ziel y] in Weltfeldern (Position nur vom Server) */")
aus.append("export const WELT_TUEREN: number[][] = " + json.dumps(TUEREN) + ";")
print(f"Türen mit Ziel: {len(TUEREN)}")
aus.append("export const WELTREGIONEN: string[] = " + json.dumps([r for r in welt["regionen"] if r not in FESTLAND]) + ";")
open(os.environ.get("WELTZONEN_AUS") or os.path.join(WURZEL, "realtime", "shared", "weltzonen.ts"), "w").write("\n".join(aus) + "\n")   # WELTZONEN_AUS: Probe (test/lager-einstellbar)
