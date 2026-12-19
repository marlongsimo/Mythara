#!/usr/bin/env python3
"""Wegelagerer und Strandräuber V2 übernehmen: vier Modelle (Wegelagerer_V2_Knueppel/Steinschleuder.glb, Strandraeuber_V2_Saebel/Armbrust.glb)
nach img/figuren-echt3d/. Gleiches Verfahren wie bei den Banditen (fabrik/banditen_v2.py): nur die Bewegungen werden auf die Namen des Spiels
umbenannt, sonst bleibt alles wie geliefert (Texturen eingeschlossen).
Aufruf: python3 fabrik/wegelagerer_v2.py <Ordner mit den vier GLB oder ZIP>"""
import sys
import banditen_v2

MODELLE = {"Wegelagerer_V2_Knueppel": "wegelagerer_v2_knueppel", "Wegelagerer_V2_Steinschleuder": "wegelagerer_v2_schleuder",
           "Strandraeuber_V2_Saebel": "strandraeuber_v2_saebel", "Strandraeuber_V2_Armbrust": "strandraeuber_v2_armbrust"}

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    banditen_v2.main(sys.argv[1], MODELLE)
