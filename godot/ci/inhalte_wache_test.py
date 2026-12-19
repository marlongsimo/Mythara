import json
import time
import unittest
import inhalte_rollback_test as basis
from inhalte_wache import pruefe


class Wache(unittest.TestCase):
    def setUp(self):
        basis.Probe.setUp(self)
        self.r2[basis.ZEIGER] = json.dumps(dict(version=basis.LIVE, rollout=10, manifest_v3=f"{basis.LIVE}/manifest.ios.{basis.LIVE}.json")).encode()
        self.r2[basis.BASIS + basis.LIVE + "/manifest.ios." + basis.LIVE + ".json"] = json.dumps(
            {**self.man, "version": basis.LIVE}).encode()
        self.plan = dict(plattform="ios", version=basis.LIVE, rollout=10, seit=int(time.time()) - 100,
                         ziel=basis.ALT, freigabe=basis.rollback(self.r2, "ios", basis.ALT))
        self.daten = dict(plattform="ios", version=basis.LIVE, rollout=10, starts=100, fehler=5,
                          abstuerze=0, quelle="betrieb", zeit=int(time.time()))

    paket = basis.Probe.paket

    def test_quelle(self):
        vorher = self.r2.copy()
        for fehler, ziel in [(4, "abwarten"), (5, "warnung")]:
            self.assertEqual(pruefe(self.plan, dict(self.daten, quelle="client", abstuerze=None, fehler=fehler)), ziel)
        self.assertEqual(pruefe(dict(self.plan, freigabe=None), self.daten), "warnung")
        self.assertEqual(self.r2, vorher)

    def test_bestaetigt(self):
        self.assertEqual(pruefe(self.plan, self.daten, self.r2), "zurückgesetzt")
        self.assertEqual(json.loads(self.r2[basis.ZEIGER])["version"], basis.ALT)

    def test_sperren(self):
        vorher = self.r2.copy()
        for plan, daten in [(dict(self.plan, freigabe="falsch"), self.daten),
                            (self.plan, dict(self.daten, zeit=0)), (self.plan, dict(self.daten, rollout=50))]:
            with self.assertRaises(ValueError):
                pruefe(plan, daten, self.r2)
        self.assertEqual(self.r2, vorher)


if __name__ == "__main__":
    unittest.main()
