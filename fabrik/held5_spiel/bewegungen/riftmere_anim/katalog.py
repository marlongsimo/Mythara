"""Clip-Katalog: Schleife und Typ je Clip ('stand' = Füße am Boden, 'fortbewegung' = auf der Stelle mit
Laufband, 'frei' = keine Fußkorrektur, z. B. Sturz, Teleport). Unbekannte Namen: nach Vorsilben."""

HELD5 = {
    # Fortbewegung auf der Stelle (Schleifen)
    'gehen': (True, 'fortbewegung'), 'gehen_2h': (True, 'fortbewegung'), 'gehen_aufrecht': (True, 'fortbewegung'),
    'gehen_bogen': (True, 'fortbewegung'), 'gehen_buch': (True, 'fortbewegung'),
    'laufen': (True, 'fortbewegung'), 'laufen_2h': (True, 'fortbewegung'), 'laufen_aufrecht': (True, 'fortbewegung'),
    'laufen_bogen': (True, 'fortbewegung'), 'laufen_buch': (True, 'fortbewegung'),
    'schild_laufen': (True, 'fortbewegung'), 'schleichen': (True, 'fortbewegung'),
    # Stand-Schleifen
    'ruhe': (True, 'stand'), 'ruhe_2h': (True, 'stand'), 'ruhe_aufrecht': (True, 'stand'),
    'ruhe_bogen': (True, 'stand'), 'ruhe_buch': (True, 'stand'), 'angeln_warten': (True, 'stand'),
    'knacken': (True, 'stand'), 'schnitzen': (True, 'stand'), 'werk_fuegen': (True, 'stand'),
    'werk_hammer': (True, 'stand'), 'werk_naehen': (True, 'stand'), 'werk_ofen': (True, 'stand'),
    'werk_schnitzen': (True, 'stand'), 'werk_weben': (True, 'stand'),
    # Einmal-Clips
    'tod': (False, 'frei'), 'teleport_weg': (False, 'frei'),
}

NEU = {
    'gehen_rueckwaerts': (True, 'fortbewegung'), 'gehen_links': (True, 'fortbewegung'),
    'gehen_rechts': (True, 'fortbewegung'), 'laufen_rueckwaerts': (True, 'fortbewegung'),
    'laufen_links': (True, 'fortbewegung'), 'laufen_rechts': (True, 'fortbewegung'),
    'springen': (False, 'frei'), 'treffer': (False, 'stand'), 'winken': (False, 'stand'),
    'aufheben': (False, 'stand'), 'jubeln': (False, 'frei'), 'sitzen': (True, 'frei'),
    'gehen_neu': (True, 'fortbewegung'), 'laufen_neu': (True, 'fortbewegung'), 'ruhe_neu': (True, 'stand'),
}


def art(name):
    for tab in (HELD5, NEU):
        if name in tab:
            return tab[name]
    if name.startswith(('gehen', 'laufen', 'schleichen')):
        return True, 'fortbewegung'
    if name.startswith(('ruhe', 'werk_')):
        return True, 'stand'
    if name.startswith(('tod', 'teleport', 'spring', 'fall')):
        return False, 'frei'
    return False, 'stand'
