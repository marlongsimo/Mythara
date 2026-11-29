#!/usr/bin/env python3
"""Quellbild für die Desktop-Symbole (1024×1024, mit Rand wie bei macOS-Programmen üblich) aus dem vorhandenen App-Symbol.
Danach erzeugt `npm run icons` daraus alle Größen (.icns für Mac, .ico für Windows, PNGs)."""
import os
from PIL import Image
W = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
i = Image.open(os.path.join(W, 'img', 'app', 'mythara-512.png')).convert('RGBA')   # schon abgerundet, Ecken durchsichtig
g = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
g.alpha_composite(i.resize((840, 840), Image.LANCZOS), (92, 92))                      # Apple-Raster: ~82 % Fläche, Rest Rand
g.save(os.path.join(W, 'desktop', 'src-tauri', 'icons', 'quelle.png'))
print('desktop/src-tauri/icons/quelle.png geschrieben')
