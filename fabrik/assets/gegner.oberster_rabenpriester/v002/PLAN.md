# Oberster Rabenpriester v002 – Rabe in Bronzerüstung mit Zwillingsklingen (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_ObersterRabenpriester.glb` – 3.075 Dreiecke, 40 Knochen mit Spielnamen (schwert.L/R, wappen_h/v,
fluegel_*, schnabel_u, fussziel.L/R), ein Material, 642 KB, 7 Bewegungen. Gleicher Dateiname wie v001 (`oberster_rabenpriester3d`).
Ersetzt v001 (17 Knochen). Der Rabenkönig (22.000 Dreiecke, 2,8 MB, reicher im Aussehen) liegt in `quelle_rabenkoenig/` als Reserve,
ebenso die Blender-Probe in `quelle_blender_probe/`. Einbau ab 8.12.

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,4 s · doppelhieb 1,3 s · rundumschlag 1,5 s · schweben 1,4 s · treffer 0,5 s · tod 2,4 s.
Alle gekeyt (13–30 bewegte Knochen). Prüfung (Blender-Bilder): Schwerter bleiben in der Hand; `tod` lässt beide Schwerter fallen;
Flügel und Bronzeplatten halten zusammen.

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Rundumschlag 3×, BECKEN, schweben):
- ruhe/gehen ← ruhe/gehen · doppelhieb ← doppelhieb · rundumschlag ← rundumschlag · treffer/tod ← treffer/tod
- Flugphase („erhebt sich“, schwebt 12–15 s) ← schweben (Schleife; Flügelschlag). **Offen für Systeme/Integration:** v001 hatte dafür eine
  eigene Flugfigur `oberster_rabenpriester_flug3d` (abheben, fliegen, flug_hieb, flug_treffer, flug_tod, sturzraben_rufen); das neue Modell hat nur
  `schweben`. Entscheiden, ob Flugfigur wegfällt (Boss schlägt im Schweben nicht zu, Nahkampf erreicht ihn nicht) und ob `treffer`/`tod` im Schweben reichen.
- trinken (Heilung am Splitterbecken) ← fehlt, neu bauen
- abheben/landen (Übergang) ← fehlen, optional; ohne sie springt das Modell zwischen Boden und Schweben (Höhe prüfen)

Zu tun: `trinken` und ggf. `abheben`/`landen` bauen; Trefferzeitpunkte messen (doppelhieb, rundumschlag); Höhe gegen v001 (hoehe 160);
Handy-Fassung nicht nötig; Fingerprüfung (`fabrik/haende_umhaengen.mjs pruefen`); Prüfung in Szene rabe/Thronsaal;
Datei img/figuren-echt3d/oberster_rabenpriester3d(.mobil).glb tauschen, `…_flug3d` ggf. entfernen (Integration).
