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
}
