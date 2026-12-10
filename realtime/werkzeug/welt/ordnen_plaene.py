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
}
