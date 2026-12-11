"""Ordnungspläne je Ort (Regionskoordinaten). Häuser: id → neuer Ursprung (Tür unten, Süden).
wege: (x0, y0, x1, y1, Zeichen). innen: Fläche, in der alte Wege gelöscht werden."""
PLAENE = {
 'waldmark': {
  'region': 'waldmark', 'innen': (16, 12, 86, 55), 'schwelle': 'e',
  'haeuser': {
   # Nordreihe an der Hallengasse (Türen nach Süden, Gasse Zeilen 21–22); die Heldenhalle schließt die Hauptachse ab
   'haus_nw': (27.5, 20), 'rathaus': (38.5, 20), 'heldenhalle': (48.5, 20), 'kapelle': (56, 20), 'haus_no': (65.5, 20), 'huette_o': (73, 20),
   # Marktreihe an der Hauptstraße West–Ost (Zeilen 30–32)
   'haus_s': (27.5, 29), 'taverne': (35.5, 29), 'bank': (59, 29), 'salon': (66.5, 29), 'schmiede': (76, 29),
   # Südreihe an der Südgasse (Zeilen 50–51)
   'huette_sw': (34, 49), 'baeckerei': (40.5, 49), 'kraeuterhaus': (55, 49), 'schuppen': (62.5, 49), 'scheune': (83, 49),
   # Wachtürme ein Feld vom Wall abgerückt, damit die Palisade neben dem Tor durchläuft
   'wachturm_w': (40.5, 54), 'wachturm_o': (54.5, 54),
  },
  'punkte': [(61.5, 31.4, 74.2, 30.4),
   # Marktstände in einer Reihe am Platz (mit ihren Händlerinnen)
   (34.5, 40.5, 34.5, 39), (43.5, 42, 44.5, 39), (43.6, 42.9, 44.6, 39.9)],      # Schmied steht vor der Schmiede
  # alter Südzaun (Palisade, Zeile 56,85) fällt weg: der Wallring schließt jetzt selbst an Tor und Wachtürme an
  'entfernen': [('zaun_', 'palisade')],
  'wall': {'ort': 'Waldmark', 'ring_y1': 6457, 'tor_y': (6463, 6457)},
  'wege': [
   (42, 25, 53, 37, 'p'),                     # Marktplatz mit Brunnen
   (47, 21, 48, 58, 'e'),                     # Hauptachse Südtor → Heldenhalle
   (19, 30, 87, 32, 'e'),                     # Hauptstraße West → Osttor
   (19, 21, 76, 22, 'e'),                     # Hallengasse
   (19, 50, 85, 51, 'e'),                     # Südgasse
   (19, 21, 20, 51, 'e'),                     # Westgasse
   (42, 25, 53, 37, 'p'),
  ],
 },
 # Weidenhain: sechs Häuserreihen auf gemeinsame Fluchten, die Gasse liegt jeweils direkt vor den Türen; Bach, Platz und Brücken bleiben
 'weidenhain': {
  'region': 'weidenhain', 'wege_nur_auf': '.,f', 'schwelle': 'e',
  'haeuser': {
   'kate_48': (29, 10), 'haus_holz_50': (54.5, 10), 'huette_holz_51': (62, 10), 'bauernhaus_52': (75, 10), 'huette_holz_55': (113, 10),
   'fachwerk_49': (39.5, 10), 'kraeuterhaus_54': (105, 10), 'fachwerk_46': (12, 10), 'haus_holz_47': (21.5, 10), 'haus_holz_53': (84.5, 10),
   'bankschalter_20': (36.5, 21), 'fachwerk_56': (11, 22), 'kate_57': (18, 22),
   'kate_60': (76, 28), 'haus_holz_62': (104.5, 28), 'fachwerk_61': (86.5, 28), 'huette_holz_63': (115, 28),
   'fachwerk_58': (11, 39), 'haus_holz_59': (17.5, 39),
   'bauernhaus_64': (76, 44), 'haus_holz_65': (85.5, 44), 'kraeuterhaus_66': (106, 44), 'huette_holz_67': (114, 44),
   'fachwerk_68': (33, 64), 'haus_holz_71': (71.5, 64), 'kate_69': (52, 64), 'fachwerk_70': (61, 64), 'kate_72': (80, 64), 'fachwerk_73': (91.5, 64), 'haus_holz_74': (103.5, 64),
   'bauernhaus_76': (52, 80), 'huette_holz_75': (35, 80),
  },
  'wege': [(8, 11, 120, 12, 'e'), (8, 23, 28, 24, 'e'), (70, 29, 124, 30, 'e'), (8, 40, 32, 41, 'e'), (66, 45, 118, 46, 'e'), (27, 65, 110, 66, 'e'), (28, 81, 62, 82, 'e')],
 },
 # Rabenmoor steht schon um den Dorfplatz; nur die beiden Katen am Platz auf eine Flucht
 'rabenmoor': {
  'region': 'rabenmoor', 'wege_nur_auf': '', 'schwelle': 'e',
  'haeuser': {'kate_2': (37, 44)}, 'wege': [],
 },
 # Osthof: Wohnhaus und Scheune auf eine Flucht am Hofplatz
 'osthof': {
  'region': 'osthof', 'wege_nur_auf': '.,f', 'schwelle': 'e',
  'haeuser': {'fachwerk_1': (26.5, 28)}, 'wege': [],
 },
 # Neues Dorf in der Westmark (Julian 10.12.: Lücke westlich der Waldmark, nördlich von Rabenmoor). Arbeitsname, Bewohner und Läden kommen von Quests/Figuren.
 # Drei Reihen Holzhäuser südlich des Steinwegs, Brunnenplatz in der Mitte, Gassen zum Pfad nach Süden.
 'westdorf': {
  'region': 'westmark', 'wege_nur_auf': '.,f', 'schwelle': 'e', 'haeuser': {},
  'neu': [
   {'id': 'nd_huette_1', 'objekt': 'dorf_huette_holz_01', 'x': 7, 'y': 53}, {'id': 'nd_haus_1', 'objekt': 'dorf_haus_holz_01', 'x': 14.5, 'y': 53},
   {'id': 'nd_langhaus', 'objekt': 'dorf_haus_holz_02', 'x': 24.5, 'y': 53}, {'id': 'nd_huette_2', 'objekt': 'dorf_huette_holz_02', 'x': 32, 'y': 53},
   {'id': 'nd_taverne', 'objekt': 'dorf_taverne_01', 'x': 9.5, 'y': 62}, {'id': 'nd_scheune', 'objekt': 'dorf_scheune_holz_01', 'x': 29, 'y': 62},
   {'id': 'nd_haus_2', 'objekt': 'dorf_haus_holz_03', 'x': 8.5, 'y': 71}, {'id': 'nd_kraeuterhaus', 'objekt': 'dorf_kraeuterhaus_01', 'x': 16, 'y': 71},
   {'id': 'nd_huette_3', 'objekt': 'dorf_huette_holz_01', 'x': 25, 'y': 71}, {'id': 'nd_schuppen', 'objekt': 'dorf_schuppen_holz_01', 'x': 31.5, 'y': 71},
   {'id': 'nd_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 20, 'y': 59.5},
   {'id': 'nd_laterne_1', 'objekt': 'dorf_laterne_01', 'x': 17.5, 'y': 56.5}, {'id': 'nd_laterne_2', 'objekt': 'dorf_laterne_01', 'x': 22.5, 'y': 56.5},
  ],
  'wege': [(5, 54, 37, 55, 'e'), (5, 63, 36, 64, 'e'), (5, 72, 34, 73, 'e'), (5, 54, 6, 73, 'e'), (18, 47, 19, 55, 'e'), (17, 56, 23, 62, 'p'), (19, 63, 20, 73, 'e')],
 },
 # Graufurt (Julian 10.12.): Stadt in zwei Teilen beiderseits des Flusses. Westufer = Altstadt mit Burg (Reihen auf Flucht),
 # Ostufer = neues Viertel in Holz an der Brückenstraße: drei Reihen, Brunnenplatz; der Holunderhof (ko_55) geht darin auf.
 'graufurt': {
  'region': 'graufurt', 'wege_nur_auf': '.,f', 'schwelle': 'e',
  'haeuser': {
   'steinhaus_160': (14.5, 98), 'schmiede_163': (18, 140), 'steinhaus_165': (14.5, 165), 'steinhaus_166': (28.5, 165),
   'ko_55_1': (88, 124), 'ko_55_0': (104, 111), 'ko_55_2': (111, 124),
  },
  'neu': [
   {'id': 'ost_haus_1', 'objekt': 'dorf_haus_holz_01', 'x': 87.5, 'y': 100}, {'id': 'ost_huette_1', 'objekt': 'dorf_huette_holz_01', 'x': 94, 'y': 100},
   {'id': 'ost_haus_2', 'objekt': 'dorf_haus_holz_03', 'x': 104.5, 'y': 100}, {'id': 'ost_huette_2', 'objekt': 'dorf_huette_holz_02', 'x': 111, 'y': 100},
   {'id': 'ost_langhaus', 'objekt': 'dorf_haus_holz_02', 'x': 88.5, 'y': 111}, {'id': 'ost_schuppen', 'objekt': 'dorf_schuppen_holz_01', 'x': 110.5, 'y': 111},
   {'id': 'ost_haus_3', 'objekt': 'dorf_haus_holz_01', 'x': 94.5, 'y': 124}, {'id': 'ost_huette_3', 'objekt': 'dorf_huette_holz_01', 'x': 104, 'y': 124},
   {'id': 'ost_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 97, 'y': 109.5},
   {'id': 'ost_laterne_1', 'objekt': 'dorf_laterne_01', 'x': 93.5, 'y': 112.5}, {'id': 'ost_laterne_2', 'objekt': 'dorf_laterne_01', 'x': 100.5, 'y': 112.5},
  ],
  'wege': [(82, 113, 116, 115, 'e'), (84, 101, 114, 102, 'e'), (84, 125, 114, 126, 'e'), (98, 101, 99, 126, 'e'), (94, 107, 100, 112, 'p')],
 },
 # Zwei neue Gehöfte in Lücken der Waldlande (Julian 10.12., Kreuze auf der Wegekarte) – Holz, eine Reihe an einer Hofgasse.
 'hof_westried': {
  'region': 'westried', 'wege_nur_auf': '.,f', 'schwelle': 'e', 'haeuser': {},
  'neu': [
   {'id': 'hw_haus', 'objekt': 'dorf_haus_holz_01', 'x': 58.5, 'y': 88}, {'id': 'hw_scheune', 'objekt': 'dorf_scheune_holz_01', 'x': 68, 'y': 88},
   {'id': 'hw_schuppen', 'objekt': 'dorf_schuppen_holz_01', 'x': 76.5, 'y': 88}, {'id': 'hw_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 63, 'y': 93.5},
  ],
  'wege': [(52, 89, 80, 90, 'e'), (74, 91, 75, 122, 'e'), (74, 121, 79, 122, 'e'), (78, 121, 79, 138, 'e'), (59, 137, 79, 138, 'e'), (59, 137, 60, 145, 'e')],   # Hofweg östlich um das Banditenlager (56|114) herum zur Hohen Heide
 },
 'hof_graufurt_sued': {
  'region': 'graufurt', 'wege_nur_auf': '.,f', 'schwelle': 'e', 'haeuser': {},
  'neu': [
   {'id': 'hs_haus', 'objekt': 'dorf_haus_holz_01', 'x': 10.5, 'y': 298}, {'id': 'hs_scheune', 'objekt': 'dorf_scheune_holz_01', 'x': 20, 'y': 298},
   {'id': 'hs_schuppen', 'objekt': 'dorf_schuppen_holz_01', 'x': 27.5, 'y': 298}, {'id': 'hs_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 15, 'y': 303.5},
  ],
  'wege': [(5, 299, 30, 300, 'e')],
 },
 # ── Grüne Küste (Julian 10.12.): Dörfer in Reihen an Gassen, Küstenfassung (weißer Putz, Schiefer). ──
 # Möwenbucht: Fischerdorf, drei Reihen zwischen Steg und Dorfstraße, Kapelle und Schenke östlich der Straße.
 'moewenbucht': {   # Räucherhütte (Quest, Kochstelle) und Kate 1 (Bankkiste) bleiben stehen, die Reihen richten sich nach ihnen
  'region': 'fl_186_211', 'wege_nur_auf': '.,fvs', 'schwelle': 'e', 'innen': (244, 396, 296, 426),
  'haeuser': {'moewenbucht_kate_2': (250, 414), 'moewenbucht_kate_3': (263, 423)},
  'neu': [
   {'id': 'mb_kapitaenshaus', 'objekt': 'kueste_kapitaenshaus_01', 'x': 252, 'y': 402}, {'id': 'mb_haus_1', 'objekt': 'kueste_haus_02', 'x': 260, 'y': 402},
   {'id': 'mb_kate_1', 'objekt': 'kueste_kate_01', 'x': 274, 'y': 402}, {'id': 'mb_haus_2', 'objekt': 'kueste_haus_02', 'x': 284, 'y': 402},
   {'id': 'mb_kapelle', 'objekt': 'kueste_kapelle_01', 'x': 290, 'y': 402}, {'id': 'mb_langhaus', 'objekt': 'kueste_haus_03', 'x': 271.5, 'y': 414},
   {'id': 'mb_schenke', 'objekt': 'dorf_taverne_01', 'x': 285.5, 'y': 414}, {'id': 'mb_kate_2', 'objekt': 'kueste_kate_01', 'x': 271, 'y': 423},
   {'id': 'mb_schuppen', 'objekt': 'dorf_schuppen_holz_01', 'x': 275.5, 'y': 423}, {'id': 'mb_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 282, 'y': 409.5},
  ],
  'wege': [(246, 404, 295, 405, 'e'), (244, 415, 292, 416, 'e'), (252, 424, 290, 425, 'e'), (278, 396, 279, 425, 'e'), (269, 396, 279, 397, 'e')],
 },
 # Erlengrund: Holzfällerdorf östlich des Waldwegs, drei Reihen, Ringgasse im Osten.
 'erlengrund': {
  'region': 'fl_186_211', 'wege_nur_auf': '.,fvt', 'schwelle': 'e', 'haeuser': {},
  'neu': [
   {'id': 'eg_kate_1', 'objekt': 'kueste_kate_01', 'x': 458, 'y': 236}, {'id': 'eg_scheune', 'objekt': 'dorf_scheune_holz_01', 'x': 466, 'y': 236},
   {'id': 'eg_schuppen', 'objekt': 'dorf_schuppen_holz_01', 'x': 473.5, 'y': 236},
   {'id': 'eg_kate_2', 'objekt': 'kueste_kate_01', 'x': 458, 'y': 246}, {'id': 'eg_haus_1', 'objekt': 'kueste_haus_02', 'x': 464, 'y': 246},
   {'id': 'eg_langhaus', 'objekt': 'kueste_haus_03', 'x': 471.5, 'y': 246},
   {'id': 'eg_kapitaenshaus', 'objekt': 'kueste_kapitaenshaus_01', 'x': 467, 'y': 262}, {'id': 'eg_kate_3', 'objekt': 'kueste_kate_01', 'x': 474, 'y': 262},
   {'id': 'eg_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 470, 'y': 251.5},
  ],
  'wege': [(452, 237, 478, 238, 'e'), (447, 247, 478, 248, 'e'), (462, 263, 478, 264, 'e'), (477, 237, 478, 264, 'e')],   # Südreihe nur im Osten: westlich liegt der Holzfällerhof mit seinen Bäumen
 },
 # Lehmfurt: Weiler vor Kielmunds Nordtor, zwei kurze Reihen östlich der Straße.
 'lehmfurt': {
  'region': 'fl_201_225', 'wege_nur_auf': '.,fv', 'schwelle': 'e', 'haeuser': {'lehmfurt_kate': (43, 42)},
  'neu': [
   {'id': 'lf_kate', 'objekt': 'kueste_kate_01', 'x': 51, 'y': 42}, {'id': 'lf_haus', 'objekt': 'kueste_haus_02', 'x': 30, 'y': 52},
   {'id': 'lf_kapitaenshaus', 'objekt': 'kueste_kapitaenshaus_01', 'x': 36, 'y': 52}, {'id': 'lf_langhaus', 'objekt': 'kueste_haus_03', 'x': 44.5, 'y': 52},
   {'id': 'lf_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 46, 'y': 47.5},
  ],
  'wege': [(28, 43, 55, 44, 'e'), (24, 53, 55, 54, 'e'), (54, 43, 55, 54, 'e')],
 },
 # Lücken der Grünen Küste (Julian 10.12.): Fischerdorf südlich von Kielmund, je ein Gehöft am Nordrand (Lichtung) und am Ostrand.
 'sandhaken': {
  'region': 'fl_201_225', 'wege_nur_auf': '.,fvg', 'schwelle': 'e', 'haeuser': {},
  'neu': [
   {'id': 'sh_kate_1', 'objekt': 'kueste_kate_01', 'x': 34, 'y': 341}, {'id': 'sh_haus_1', 'objekt': 'kueste_haus_02', 'x': 40, 'y': 341},
   {'id': 'sh_scheune', 'objekt': 'dorf_scheune_holz_01', 'x': 47, 'y': 341},
   {'id': 'sh_kapitaenshaus', 'objekt': 'kueste_kapitaenshaus_01', 'x': 34, 'y': 350}, {'id': 'sh_kate_2', 'objekt': 'kueste_kate_01', 'x': 41, 'y': 350},
   {'id': 'sh_haus_2', 'objekt': 'kueste_haus_02', 'x': 47, 'y': 350},
   {'id': 'sh_kate_3', 'objekt': 'kueste_kate_01', 'x': 33, 'y': 359}, {'id': 'sh_langhaus', 'objekt': 'kueste_haus_03', 'x': 40.5, 'y': 359},
   {'id': 'sh_fischer', 'objekt': 'moor_fischer_01', 'x': 49, 'y': 359},
   {'id': 'sh_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 38, 'y': 355.5}, {'id': 'sh_netze', 'objekt': 'kueste_netze', 'x': 45, 'y': 364}, {'id': 'sh_boot', 'objekt': 'kueste_ruderboot', 'x': 27, 'y': 363},
  ],
  'wege': [(29, 342, 52, 343, 'e'), (29, 351, 52, 352, 'e'), (29, 360, 52, 361, 'e'), (51, 342, 52, 361, 'e'), (29, 342, 30, 361, 'e'),
           (72, 177, 73, 343, 'e'), (52, 342, 73, 343, 'e'), (43, 212, 73, 213, 'e')],   # Küstenweg: vom Weg vor Kielmunds Osttor nach Süden ins Dorf, Hofweg angebunden
 },
 'lichtungshof': {
  'region': 'fl_186_211', 'wege_nur_auf': '.,fv', 'schwelle': 'e', 'haeuser': {},
  'neu': [
   {'id': 'lh_haus', 'objekt': 'kueste_kapitaenshaus_01', 'x': 262, 'y': 72}, {'id': 'lh_scheune', 'objekt': 'dorf_scheune_holz_01', 'x': 270, 'y': 72},
   {'id': 'lh_schuppen', 'objekt': 'dorf_schuppen_holz_01', 'x': 276.5, 'y': 72}, {'id': 'lh_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 267, 'y': 77.5},
  ],
  'wege': [(258, 73, 279, 74, 'e')],
 },
 'osterhof': {
  'region': 'fl_201_211', 'wege_nur_auf': '.,fv', 'schwelle': 'e', 'haeuser': {},
  'neu': [
   {'id': 'oh_haus', 'objekt': 'kueste_kapitaenshaus_01', 'x': 140, 'y': 334}, {'id': 'oh_scheune', 'objekt': 'dorf_scheune_holz_01', 'x': 148, 'y': 334},
   {'id': 'oh_schuppen', 'objekt': 'dorf_schuppen_holz_01', 'x': 154.5, 'y': 334}, {'id': 'oh_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 145, 'y': 339.5},
  ],
  'wege': [(39, 335, 157, 336, 'e')],   # Hofweg von der Landstraße
 },
 # Glutbrunn (Sandmeer): Stadt im Mauerring mit geradem Straßenkreuz und acht Häuserreihen; Bank, Schmiede, Badehaus bleiben.
 'glutbrunn': {
  'region': 'fl_216_211', 'wege_nur_auf': 'uy.,ekpga', 'schwelle': 'p',
  'wege_weg': [(198, 167, 301, 226, 'ek', 'u', []), (198, 163, 301, 226, 'p', 'u', [(229, 189, 262, 204), (200, 192, 213, 203), (258, 223, 273, 230), (247, 204, 248, 224)]),
               (192, 170, 198, 189, 'ekp', 'u', []), (199, 225, 246, 228, 'ek', '.', [])],   # alte Wegenden an der Mauer: nur die Straßen queren den Ring
  'entfernen': [('vd_fl_216_211_k76', 'zaun'), ('vd_fl_216_211_k81', 'zaun'), ('vd_fl_216_211_k75', 'zaun')],
  'haeuser': {'glutbrunn_haus_1': (206.5, 178), 'glutbrunn_haus_2': (258.5, 180), 'glutbrunn_haus_3': (274.5, 180),
              'glutbrunn_haus_4': (212.5, 212), 'glutbrunn_haus_5': (278.5, 206), 'glutbrunn_haus_6': (280.5, 192)},
  'neu': [
   {'id': 'gb_a2', 'objekt': 'wueste_haus_02', 'x': 214, 'y': 178}, {'id': 'gb_a3', 'objekt': 'wueste_haus_06', 'x': 222.5, 'y': 178}, {'id': 'gb_a4', 'objekt': 'wueste_haendlerhaus_01', 'x': 230, 'y': 178},
   {'id': 'gb_b1', 'objekt': 'wueste_haus_02', 'x': 204, 'y': 188}, {'id': 'gb_b2', 'objekt': 'wueste_haus_05', 'x': 212.5, 'y': 188}, {'id': 'gb_b3', 'objekt': 'wueste_haendlerhaus_01', 'x': 220, 'y': 188},
   {'id': 'gb_c3', 'objekt': 'wueste_haus_02', 'x': 266, 'y': 180}, {'id': 'gb_c5', 'objekt': 'wueste_haendlerhaus_01', 'x': 283, 'y': 180},
   {'id': 'gb_d1', 'objekt': 'wueste_haus_05', 'x': 264.5, 'y': 192}, {'id': 'gb_d2', 'objekt': 'wueste_haus_02', 'x': 272, 'y': 192}, {'id': 'gb_d4', 'objekt': 'wueste_haus_02', 'x': 288, 'y': 192},
   {'id': 'gb_e2', 'objekt': 'wueste_haus_02', 'x': 222, 'y': 212},
   {'id': 'gb_f1', 'objekt': 'wueste_haendlerhaus_01', 'x': 206, 'y': 222}, {'id': 'gb_f2', 'objekt': 'wueste_haus_05', 'x': 214.5, 'y': 222}, {'id': 'gb_f3', 'objekt': 'wueste_haus_02', 'x': 222, 'y': 222},
   {'id': 'gb_f4', 'objekt': 'wueste_langhaus_01', 'x': 230.5, 'y': 222}, {'id': 'gb_kapelle', 'objekt': 'wueste_kapelle_01', 'x': 239, 'y': 222},
   {'id': 'gb_g1', 'objekt': 'wueste_haus_06', 'x': 262.5, 'y': 206}, {'id': 'gb_g2', 'objekt': 'wueste_haus_02', 'x': 270, 'y': 206}, {'id': 'gb_g4', 'objekt': 'wueste_haendlerhaus_01', 'x': 287, 'y': 206},
   {'id': 'gb_h1', 'objekt': 'wueste_haus_02', 'x': 278, 'y': 222}, {'id': 'gb_h2', 'objekt': 'wueste_haus_05', 'x': 286.5, 'y': 222}, {'id': 'gb_h3', 'objekt': 'wueste_haus_02', 'x': 294, 'y': 222},
  ],
  'wege': [(240, 163, 241, 190, 'p'), (188, 190, 232, 191, 'p'), (190, 180, 191, 191, 'p'), (259, 194, 304, 195, 'p'), (292, 163, 293, 195, 'p'),
           (247, 204, 248, 230, 'p'), (222, 229, 248, 230, 'p'),
           (203, 179, 239, 180, 'p'), (242, 181, 291, 182, 'p'), (208, 213, 224, 214, 'p'), (218, 213, 219, 223, 'p'), (203, 223, 246, 224, 'p'), (249, 207, 291, 208, 'p'), (249, 223, 297, 224, 'p')],
 },
 # Sandmeer, Lücken füllen (Nutzer 10.12.): Oasendorf Dünenrast südwestlich von Glutbrunn mit Straße nach Osten, dazu zwei Gehöfte.
 'duenenrast': {
  'region': 'fl_201_211', 'wege_nur_auf': 'uy.,vgl', 'schwelle': 'e', 'haeuser': {},
  'neu': [
   {'id': 'dr_kate_1', 'objekt': 'wueste_kate_01', 'x': 354, 'y': 303}, {'id': 'dr_haus_1', 'objekt': 'wueste_haus_02', 'x': 360, 'y': 303}, {'id': 'dr_scheune', 'objekt': 'wueste_scheune_01', 'x': 367, 'y': 303},
   {'id': 'dr_haendler', 'objekt': 'wueste_haendlerhaus_01', 'x': 354, 'y': 312}, {'id': 'dr_kate_2', 'objekt': 'wueste_kate_01', 'x': 361, 'y': 312}, {'id': 'dr_haus_2', 'objekt': 'wueste_haus_02', 'x': 367, 'y': 312},
   {'id': 'dr_kate_3', 'objekt': 'wueste_kate_01', 'x': 353, 'y': 321}, {'id': 'dr_langhaus', 'objekt': 'wueste_langhaus_01', 'x': 360.5, 'y': 321}, {'id': 'dr_haus_3', 'objekt': 'wueste_haus_02', 'x': 368, 'y': 321},
   {'id': 'dr_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 358, 'y': 317.5},
  ],
  'wege': [(379, 302, 389, 310, 's'), (380, 303, 388, 309, 'w'),
           (349, 304, 372, 305, 'e'), (349, 313, 372, 314, 'e'), (349, 322, 372, 323, 'e'), (371, 304, 372, 323, 'e'), (349, 304, 350, 323, 'e'),
           (373, 313, 479, 314, 'e')],
 },
 'duenenrast_strasse': {'region': 'fl_216_211', 'wege_nur_auf': 'uy.,vgl', 'schwelle': 'e', 'haeuser': {}, 'neu': [], 'wege': [(0, 313, 150, 314, 'e')]},
 'seehof': {
  'region': 'fl_216_198', 'wege_nur_auf': 'uy.,vgs', 'schwelle': 'e', 'haeuser': {},
  'neu': [{'id': 'sh2_haus', 'objekt': 'wueste_haendlerhaus_01', 'x': 185, 'y': 247}, {'id': 'sh2_scheune', 'objekt': 'wueste_scheune_01', 'x': 193, 'y': 247},
          {'id': 'sh2_schuppen', 'objekt': 'wueste_schuppen_01', 'x': 199.5, 'y': 247}, {'id': 'sh2_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 190, 'y': 252.5}],
  'wege': [(181, 248, 202, 249, 'e'), (197, 250, 198, 319, 'e'), (197, 318, 229, 319, 'e'), (228, 318, 229, 374, 'e')],
 },
 'sandhof': {
  'region': 'fl_216_211', 'wege_nur_auf': 'uy.,vg', 'schwelle': 'e', 'haeuser': {},
  'neu': [{'id': 'sdh_haus', 'objekt': 'wueste_haendlerhaus_01', 'x': 441, 'y': 161}, {'id': 'sdh_scheune', 'objekt': 'wueste_scheune_01', 'x': 449, 'y': 161},
          {'id': 'sdh_schuppen', 'objekt': 'wueste_schuppen_01', 'x': 455.5, 'y': 161}, {'id': 'sdh_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 446, 'y': 166.5}],
  'wege': [(437, 162, 458, 163, 'e'), (443, 29, 444, 161, 'e')],
 },
 # Hügelgrund (Hochlande): Hauptstraße, Platz, Bank und Gasthaus bleiben; Nordseite als Reihe an einer Gasse, der Hof im Nordosten in Reihe, Südreihe bekommt ihre Gasse.
 'huegelgrund': {
  'region': 'fl_186_169', 'wege_nur_auf': '.,vgtTSekp', 'schwelle': 'e',
  'wege_weg': [(236, 373, 251, 396, 'e', '.', []), (216, 353, 242, 372, 'e', 'T', [])],
  'haeuser': {'fwf_steinhaus_34': (193.5, 385), 'fwf_haus_holz_35': (203.5, 385), 'fwf_kate_36': (213, 385), 'fwf_haus_holz_37': (222.5, 385),
              'ko_132_1': (222.5, 370), 'ko_132_2': (230, 370), 'ko_132_0': (236, 370)},
  'neu': [],
  'wege': [(189, 386, 254, 387, 'e'), (240, 371, 241, 396, 'e'), (217, 371, 241, 372, 'e')],
 },
 # Hochlande: Kohlstatt liegt auf der Naht zweier Kartenstücke – eine Hausreihe nördlich der Gasse, der Nordweg mündet zwischen den Häusern.
 'kohlstatt': {'region': 'fl_186_183', 'wege_nur_auf': '.,vgtTSep', 'schwelle': 'e',
   'haeuser': {'fwf_huette_holz_41': (455, 16), 'fwf_haus_holz_42': (461.5, 16), 'fwf_huette_holz_43': (472, 16)},
   'neu': [], 'wege': [(450, 17, 479, 18, 'e'), (466, 9, 467, 18, 'e')]},
 'kohlstatt_o': {'region': 'fl_201_183', 'wege_nur_auf': '.,vgtTSep', 'schwelle': 'e',
   'wege_weg': [(0, 20, 13, 23, 'e', '.', [])],
   'haeuser': {'fwf_haus_holz_44': (7.5, 16)},
   'neu': [], 'wege': [(0, 17, 15, 18, 'e'), (14, 17, 15, 24, 'e')]},
 # Heidrast: zwei Hausreihen (Nord, Süd) mit Gassen, die Landstraße bleibt; schräge Stichwege im Ort entfallen.
 'heidrast': {'region': 'fl_201_183', 'wege_nur_auf': '.,vgtTSep', 'schwelle': 'e',
   'wege_weg': [(142, 12, 156, 17, 'e', '.', []), (150, 22, 164, 34, 'e', '.', []), (140, 20, 151, 32, 'e', '.', []), (185, 31, 190, 32, 'e', '.', [])],
   'haeuser': {'heidrast_kate_w_1': (145, 9), 'heidrast_kate_1': (152, 9), 'heidrast_kate_w_14': (159, 9),
               'heidrast_kate_3': (144, 17), 'heidrast_kate_2': (149, 17),
               'heidrast_kate_4': (155, 30), 'heidrast_kate_5': (171, 30), 'heidrast_kate_o_2': (180, 30)},
   'neu': [], 'wege': [(134, 10, 164, 11, 'e'), (140, 10, 141, 19, 'e'), (152, 31, 184, 32, 'e'), (146, 18, 158, 19, 'e')]},
 # Hochlande, leere Stellen: Walddorf Tannrode auf einer Rodung westlich von Pechtann, zwei Gehöfte am Rand der großen Lücken (Namen vorläufig).
 'tannrode': {'region': 'fl_186_183', 'wege_nur_auf': '.,fvgek', 'schwelle': 'e', 'haeuser': {},
   'neu': [{'id': 'tr_kate_1', 'objekt': 'hoch_kate_01', 'x': 342, 'y': 174}, {'id': 'tr_haus_1', 'objekt': 'hoch_haus_05', 'x': 349.5, 'y': 174}, {'id': 'tr_langhaus', 'objekt': 'hoch_langhaus_01', 'x': 358.5, 'y': 174},
           {'id': 'tr_haus_2', 'objekt': 'hoch_haus_02', 'x': 342, 'y': 183}, {'id': 'tr_kate_2', 'objekt': 'hoch_kate_02', 'x': 349, 'y': 183}, {'id': 'tr_haus_3', 'objekt': 'hoch_haus_06', 'x': 359.5, 'y': 183},
           {'id': 'tr_huette', 'objekt': 'hoch_huette_01', 'x': 342, 'y': 192}, {'id': 'tr_scheune', 'objekt': 'hoch_scheune_01', 'x': 350, 'y': 192}, {'id': 'tr_haus_4', 'objekt': 'hoch_haus_03', 'x': 360.5, 'y': 192},
           {'id': 'tr_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 355, 'y': 187.5}],
   'wege': [(331, 165, 374, 200, '.'),
            (337, 175, 368, 176, 'e'), (337, 184, 368, 185, 'e'), (337, 193, 368, 194, 'e'), (337, 175, 338, 194, 'e'), (367, 175, 368, 194, 'e'),
            (320, 184, 337, 185, 'e'), (322, 184, 323, 194, 'e')]},
 'waldrandhof': {'region': 'fl_201_183', 'wege_nur_auf': '.,fvge', 'schwelle': 'e', 'haeuser': {},
   'neu': [{'id': 'wr_haus', 'objekt': 'hoch_haus_05', 'x': 42.5, 'y': 406}, {'id': 'wr_scheune', 'objekt': 'hoch_scheune_01', 'x': 50, 'y': 406},
           {'id': 'wr_schuppen', 'objekt': 'hoch_schuppen_01', 'x': 56.5, 'y': 406}, {'id': 'wr_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 47, 'y': 411.5}],
   'wege': [(0, 407, 60, 408, 'e')]},
 'waldrandhof_weg': {'region': 'fl_186_183', 'wege_nur_auf': '.,fvge', 'schwelle': 'e', 'haeuser': {}, 'neu': [],
   'wege': [(470, 407, 479, 408, 'e'), (470, 407, 471, 441, 'e')]},
 'heidehof': {'region': 'fl_201_183', 'wege_nur_auf': '.,fvgeTS', 'schwelle': 'e', 'haeuser': {},
   'neu': [{'id': 'hh_haus', 'objekt': 'hoch_haus_05', 'x': 329.5, 'y': 22}, {'id': 'hh_scheune', 'objekt': 'hoch_scheune_01', 'x': 337, 'y': 22},
           {'id': 'hh_schuppen', 'objekt': 'hoch_schuppen_01', 'x': 343.5, 'y': 22}, {'id': 'hh_brunnen', 'objekt': 'dorf_brunnen_01', 'x': 334, 'y': 27.5}],
   'wege': [(325, 23, 347, 24, 'e'), (345, 7, 346, 24, 'e')]},
}
