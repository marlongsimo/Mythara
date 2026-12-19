import unittest
from updateplan import plan


class Updateplan(unittest.TestCase):
    def test_inhalte(self):
        for pfad in ("godot/netz/einstellungen.json", "godot/hud/daten/quests.json",
                     "godot/netz/kampfbild.json", "godot/netz/klangregeln.json"):
            self.assertEqual(plan([pfad]), ["Godot-Inhaltspaket prüfen – client_daten"])

        self.assertIn("schriften", plan(["godot/hud/schrift/inter-latin-600-normal.woff2"])[0])
        self.assertIn("Pakete", plan(["godot/welt/skilling_quelle.json"])[0])

    def test_gemischt(self):
        daten = ["realtime/shared/quest_waldland.json", "realtime/server/src/markt.ts"]
        self.assertFalse(any("App-Build" in s for s in plan(daten)))
        self.assertTrue(any("App-Build" in s for s in plan(daten + ["godot/hud/testfenster.gd"])))
        self.assertIn("manuell", plan(["godot/unbekannt.json"])[0])
        self.assertEqual(plan(["AGENTS.md", "realtime/test/a.test.mjs"]), [])


if __name__ == "__main__":
    unittest.main()
