# Federmutter Ravena v002 – Rabenpriesterin mit drei Waffen (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_Federmutter.glb` – 4.034 Dreiecke, 42 Knochen mit Spielnamen (bogen, sehne, pfeil, speer, stab, griff_l,
umhang, rock_h/v, fx_blitz.L/R, fx_kreis, fx_wirbel, fussziel.L/R), ein Material, 911 KB, 13 Bewegungen. Ersetzt v001 (`rabenpriester_federmutter3d`,
8 Aktionen). Einbau ab 8.12. (Tokensparen bis 7.12.).

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,4 s · laufen 0,9 s · bogen 1,3 s · stich2h 1,0 s · zauber 1,4 s · zauber_stab 1,2 s · ruf 1,7 s ·
wechsel_bogen / wechsel_speer / wechsel_stab je 1,7 s · treffer 0,5 s · tod 2,7 s. Alle gekeyt (12–25 bewegte Knochen). Prüfung (Blender-Bilder):
dunkle Federrobe mit Federkamm, silberweiße Schulterplatten, violette Leuchtstellen; die drei Waffen (Bogen, Speer, Stab) wechseln sichtbar;
`wechsel_*` und `ruf` zeigen einen violetten Runenkreis mit weißen Stacheln am Boden (fx_kreis/fx_wirbel/fx_blitz).

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Federsturm am Ziel; ab 50 % drei Moorraben):
- ruhe/gehen/laufen/treffer/tod ← gleichnamig · Fernkampf ← bogen · Nahkampf ← stich2h · Magie ← zauber_stab
- Federsturm (bewegung "zauber") ← zauber (neu gegenüber v001) · Ruf der Moorraben ← ruf (neu)
- wechsel_bogen/-speer/-stab ← drei Stile (Angriffswerte nah/fern/magie je 45): Waffenwechsel zwischen den Stilen; im Spiel bisher nicht belegt –
  Anlass für ein Issue an Systeme, falls die Federmutter ihren Stil wechseln soll

Aufgefallen: Das Modell ist sehr dunkel (Schwarzviolett, Dunkelblau) – Silhouette im Nest prüfen, ggf. Kamm/Federn stärker leuchten lassen.
Die Effektknochen (fx_*) sind Teil der Figur, nicht des Spiels: Sichtbarkeit je Bewegung prüfen, damit die Kreise nicht ständig stehen.

Zu tun: Trefferzeitpunkte messen (bogen, stich2h, zauber, zauber_stab); Maßstab gegen v001 (hoehe 128); Fingerprüfung
(`fabrik/haende_umhaengen.mjs pruefen`); Prüfung im Nest; Dateien img/figuren-echt3d/rabenpriester_federmutter3d(.mobil).glb tauschen (Integration).
Handy-Fassung nicht nötig.
