# Schnittliste für schnitt_a.py: (quelle, einstieg s, schläge, optionen)
import sys
Q = sys.argv[1] == "quer"
S0 = 26.54          # Musikstart (Schlag) in „A Legend Will Rise“ – 66 Schläge später klingt das Stück natürlich aus
ENDE_BEATS = 8
# alter Film (echte Bossmodelle): Ausschnitte ohne Text, je Format eigene Zeiten
RABE = 41.6 if Q else 40.6
GRUM_NAH = 35.0 if Q else 35.6
GRUM_FAELLT = 36.7 if Q else 36.45
LISTE = [
    # 1 Einstieg „Du suchst ein neues MMORPG?“ (6 Schläge)
    ("gruppe", 1.6, 2, {"zoom": 1.15}),
    ("kampf", 1.0, 2, {"zoom": 1.15}),
    ("FILM", RABE, 2, {}),
    # 2 Willkommen in Riftmere (6)
    ("waldmark", 0.2, 6, {}),
    # 3 Welt (12)
    ("weidenhain", 2.2, 5, {}),
    ("reise", 3.0, 4, {}),
    ("waldmark", 4.3, 3, {"zoom": 1.1}),
    # 4a Zahlen (12)
    ("holz", 2.6, 3, {"zoom": 1.1}),
    ("erz", 3.0, 3, {"zoom": 1.15}),
    ("angeln", 0.0, 3, {"zoom": 1.1}),
    ("kampf", 3.2, 3, {"zoom": 1.1}),
    # 4b Trainiere, kämpfe … (12)
    ("gruppe", 4.2, 4, {}),
    ("FILM", GRUM_NAH, 2, {}),
    ("FILM", GRUM_FAELLT, 4, {}),
    ("gruppe", 7.2, 2, {"zoom": 1.1}),
    # 5 Kostenlos spielbar (10)
    ("reise", 0.0, 4, {}),
    ("angeln", 4.0, 3, {}),
    ("weidenhain", 5.0, 3, {"zoom": 1.05}),
    # 6 Schluss (8)
    ("weidenhain", 0.2, ENDE_BEATS, {"blur": 1}),
]
# Textkarten: (name, von Schlag, bis Schlag, Einblendung s)
TEXTE = [("frage", 0, 6, 0.12), ("willkommen", 6, 12, 0.35), ("welt", 12, 24, 0.3), ("zahlen", 24, 36, 0.25),
         ("held", 36, 48, 0.25), ("kostenlos", 48, 58, 0.25), ("ende", 58, 66, 0.5)]
