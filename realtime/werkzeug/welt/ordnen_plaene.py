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
}
