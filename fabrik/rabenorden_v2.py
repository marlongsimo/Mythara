#!/usr/bin/env python3
"""Rabenorden V2 übernehmen: drei Modelle aus dem Lieferpaket (Riftmere_Rabenorden_V2.zip, Ordner Godot/*.glb) nach img/figuren-echt3d/.
Gleiches Verfahren wie bei den Banditen (fabrik/banditen_v2.py): nur die Bewegungen werden auf die Namen des Spiels umbenannt, sonst bleibt alles wie geliefert.
Aufruf: python3 fabrik/rabenorden_v2.py <Riftmere_Rabenorden_V2.zip oder entpackter Ordner mit Godot/*.glb>"""
import sys
import banditen_v2

MODELLE = {"Rabenorden_Stab": "rabenorden_v2_stab", "Rabenorden_Bogen": "rabenorden_v2_bogen", "Rabenorden_Speer": "rabenorden_v2_speer"}

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    banditen_v2.main(sys.argv[1], MODELLE)
