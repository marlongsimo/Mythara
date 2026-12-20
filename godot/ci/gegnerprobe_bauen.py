"""Nur die Modelle für die TestFlight-Abnahme als Ressourcenpaket exportieren."""
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from pakete_bauen import preset_text
from inhalte_rollback import REGELN
import pckwerk

from gegnerprobe import ARTEN, OBJEKTE
ROOT = Path(__file__).resolve().parents[2]


def bauen(ziel):
    with tempfile.TemporaryDirectory() as tmp:
        projekt = Path(tmp)
        (projekt / "project.godot").write_text(
            'config_version=5\n[rendering]\nrenderer/rendering_method="mobile"\n'
            'textures/vram_compression/import_etc2_astc=true\n')
        ordner = projekt / "modelle/figuren"
        ordner.mkdir(parents=True)
        dateien = []
        (projekt / "effekte").mkdir()
        for art in OBJEKTE:
            szene = f"effekte/boss126_{art}.tscn"
            shutil.copyfile(ROOT / "godot" / szene, projekt / szene)
            dateien.append(szene)
        for art in (*ARTEN, *OBJEKTE, "knochenschleuderer"):
            name = f"boss126_{art}.glb"
            shutil.copyfile(ROOT / "img/figuren-echt3d" / name, ordner / name)
            dateien.append("modelle/figuren/" + name)
        (projekt / "export_presets.cfg").write_text(preset_text(0, "Test", "ios", dateien, set()))
        def godot(*args):
            subprocess.run([os.environ["GODOT"], "--headless", "--path", tmp, *args], check=True)
        godot("--import")
        godot("--import")
        godot("--export-pack", "Test", str(ziel.resolve()))
        pckwerk.saeubern(str(ziel), REGELN["verboten"])


if __name__ == "__main__":
    bauen(Path(sys.argv[1]))
