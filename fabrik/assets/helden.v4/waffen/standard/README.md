# Standardwaffen, Schild und Werkzeuge (Modelle des Nutzers, 30.11.)

- `Weapon_<Art>_Basis.glb`: Grundmodell für Training (sofern es die Stufe gibt) bis legendär.
- `Weapon_<Art>_Ureisen.glb` / `Weapon_<Art>_Weltenbaum.glb`: Prunkmodell für mythisch.

Jedes Modell steht aufrecht (glTF +Y), Griff im Ursprung, und hat ein eigenes Material `…_Tint` (graue Farbtextur + Leuchtmaske) nur für die Stufenfarbe.
Bögen und Armbrust haben die Spann-Form `Draw` und einen eigenen Pfeil bzw. Bolzen (noch nicht im Spiel).

Ins Spiel bringt sie `fabrik/v4_waffen_neu.py` (aus `fabrik/v4_spiel.sh`): Stufenfarbe = Farbe der Seltenheit im Spiel (Entscheidung des Nutzers), Leuchten ab episch,
Dateinamen wie bisher (`waffe.eidschwert`, `schild.sternen` …), damit an den Gegenständen nichts zu ändern ist.

| Art | Kennungen im Spiel |
|---|---|
| Sword | `waffe.eidschwert`, `waffe.schwert.ritter` (Training) |
| Dagger | `waffe.eiddolch` |
| Greatsword | `waffe.eidzweihaender` |
| Mace | `waffe.sternbrecher` |
| Spear | `waffe.sterndorn` |
| Staff | `waffe.sternenszepter`, `waffe.stab.hirte` (Training) |
| Axe | `waffe.holzbeil` |
| Pickaxe | `waffe.spitzhacke` |
| Crossbow | `waffe.sternarmbrust` |
| Shortbow / Longbow | `waffe.mondbogen.kurz` / `waffe.mondbogen.lang` |
| Shield | `schild.sternen`, `schild.rund` (Training) |
