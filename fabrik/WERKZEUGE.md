# Werkzeugverzeichnis fabrik/ (automatisch aus den Kopfzeilen der Skripte erzeugt, Stand 8.12.2026)

Jedes Skript nennt Aufruf und Eingaben in seinem Kopf (`head -20 fabrik/<datei>`). Blender-Skripte laufen mit pip-`bpy`: `<bl>/bin/python fabrik/<skript>.py -- <argumente>`; `.mjs` mit Node und `@gltf-transform/*`. Zusammenhänge und Reihenfolgen: `doku/uebergabe/figuren.md`.

| Datei | Zweck |
|---|---|
| `abzeichen_geladen.py` | Abzeichen „(s)“ für geladene Waffen (Splitterbinden, Phase 5b): klein in die Ecke des Rucksackbilds. |
| `aermel_ab.py` | an einer Jacke (z. B. von Meshy) die Ärmel abschneiden: ein ärmelloses Wams, das sich wie ein Brustpanzer anpassen lässt (teil_anpassen.py). |
| `alte_figur_export.py` | eine geriggte Figur aus der alten Bild-Fabrik (fabrik/assets/gegner.*/v001/arbeit/figur.blend) für export3d vorbereiten. |
| `alte_unke.py` | Die alte Unke (Boss am alten Wehr, #193) aus der geriggten Riesenkröte (gegner.riesenkroete v001): größer, dunkler und olivbraun, mit Hornstacheln über Rücken und Kopf und kleinen Pilzen auf dem Rücken (wie auf dem alten Bild img/ |
| `anbau.py` | Rüstungsteile mit Volumen bauen (gerechnete Formen statt dünner Lagen auf dem Körper). |
| `angel_bewegungen.py` | Angel-Bewegungen für die Grundfiguren (basemann3d, basefrau3d), als eigene Datei neben dem Modell (wie fabrik/werk_bewegungen.py). |
| `angelzeug.py` | Angelzeug in Blender bauen: Angelrute, Fischreuse (als glb, Stielende/Griff im Ursprung, oben = +z). |
| `anmalen.py` | ein Körpermodell mit den Referenzansichten anmalen. |
| `armbrust.py` | eine Armbrust aus einfachen Körpern bauen (Schaft, Pistolengriff, waagerechte Bogenarme, Sehne, Bolzen). |
| `augen_malen.py` | offene Augen als Ebene über die Gesichtstextur eines Grundkörpers malen (#219: der Mann hatte nur schmale Schlitze). |
| `bart.py` | stilisierte Bärte auf dem Gesicht eines Grundkörpers erzeugen (Blender-Python, gleiche Machart wie frisuren.py). |
| `baukasten.py` | Baukasten-Eingang: ein neues Teil (Rüstung, Kleidung, Waffe, Schild) zu einer fertigen Figur hinzufügen. |
| `baum_blatttextur.py` | Beispielbäume mit sehr wenigen Dreiecken, bei denen die Textur die Arbeit macht: kurzer dicker Stamm mit Wurzelanlauf (Rindentextur), eine große kantige Krone aus Sechsecken-Ringen (kachelnde Blatttextur mit zwei Blattgrößen, dunk |
| `baum_deko.py` | Deko-Bäume und -Büsche im kantigen Low-Poly-Stil (80–120 Dreiecke): grobe Kuppel-/Kegelkronen mit unruhigem Rand, Wurzelansatz am Stamm, das Blattwerk steckt in einer gesprenkelten 128-px-Textur (hart gefiltert, wie dort). |
| `baum_export.py` | einen Meshy-Baum als 3D-Spieldatei für die offene Welt ausgeben (Blender).   python3 fabrik/baum_export.py -- <meshy.blend> <ziel.glb> <höhe in m> [textur=1024] [luecken=1] luecken=1: graue Füllflächen und schwarze Lücken der Text |
| `baum_holz.py` | die sechs Holzfällerei-Bäume (Eiche, Tanne, Eibe, Moorweide, Kernbaum, Weltenbaum-Setzling) samt Stümpfen. Vorgaben: höchstens 400 Dreiecke, 5,5 m hoch (Modelle werden zuerst in Kleinmaß gebaut und dann auf 5,5 m skaliert), Stamm  |
| `baum_lowpoly.py` | Beispielbäume mit sehr wenigen Dreiecken (kantiger Stil der Spielwelt): Laubbaum (ca. 90) und Nadelbaum (ca. 60).   <blender-python> fabrik/baum_lowpoly.py -- <ziel_ordner> [vorschau_ordner] Schreibt baum-lowpoly-laub.glb und baum |
| `baum_render.py` | einen Meshy-Baum für die offene Welt rendern (Blender): orthografisch, 30° von oben wie die Weltobjekte, durchsichtiger Hintergrund.   python3 fabrik/baum_render.py -- <baum.blend/baum.glb> <ziel.png> <drehung in Grad> Weiter mit  |
| `baum_stamm.py` | Stamm eines Holzfäller-Baums mittig setzen bzw. schlanker machen (Bug #216). Ohne Blender: ändert nur die Eckpunkte. |
| `beine_anpassen.py` | eine eigenständige 3D-Beinrüstung (Plattenhose, Beinschienen; z. B. von Meshy) auf einen Grundkörper setzen. |
| `beute.py` | Beute und Questgegenstände (Phase 4) in Blender bauen (glb; Rucksackbilder danach mit fabrik/symbol.py). |
| `boden.py` | Fußpunkt einer Bewegung festhalten: in jedem Bild steht der tiefste Punkt des Körpers genau auf dem Boden. |
| `bogen_mobil.py` | Handy-Fassung (.mobil.glb) für Bögen/Armbrüste mit Formschlüssel „Draw“ (Spannen). |
| `boss_bewegung_neu.py` | fehlende Boss-Bewegung für einen v002-Boss ergänzen (Humanoide mit Knochen der Spielnamen). |
| `boss_bewegung_v3.py` | fehlende Bewegung für die neuen Boss-Fassungen v003 (Hände über IK, eingebacken). |
| `boss_einbauen.py` | Boss-Modelle v002 ins Spiel tauschen (img/figuren-echt3d/<name>3d.glb + .json + .mobil.glb). |
| `boss_grumhold_ruf.py` | Grumhold v002: Bewegung „ruf“ ergänzen (Brüllen, dann beide Fäuste auf den Boden; Wächter-Ruf bei halbem Leben). |
| `boss_sturmschwinge_neu.py` | Sturmschwinge v002: Bewegungen „abheben“ und „sturmboe“ ergänzen. |
| `botenkarte.py` | „Die Karte des Boten“ (Phase 9, erste Quer-Quest): fünf Kartenstücke und die zusammengesetzte Reisekarte. |
| `brau_bewegungen.py` | Brau-Bewegungen der Kräuterkunde für die Grundfiguren (basemann3d, basefrau3d), als eigene Datei neben dem Modell (wie fabrik/werk_bewegungen.py). |
| `busch_stil.py` | kantige Büsche (Stil der Spielwelt) als 3D-Spieldatei: stil_busch_01 (drei Laubballen) und stil_busch_02 (zwei Ballen mit roten Beeren).   <blender-python> fabrik/busch_stil.py -- <ziel_ordner> [vorschau_ordner] Schreibt busch-sti |
| `datenblatt_bilder.py` | zu jedem Datenblatt (fabrik/assets/waffen/<klasse>/<n-stufe>/<gegenstand>/datenblatt.json) ein Vorschaubild vorschau.png: das Modell dieser Stufe (Spieldatei des Mannes), Breitseite zur Kamera, Griff oben (Cycles, wie die Stufenbi |
| `drehobjekt.py` | ein Beuteobjekt (Splitter, Münze, Trank) als schwebende, sich drehende GLB für Echtzeit-3D. |
| `drehteil.py` | ein rundes Teil (Hut, Helm ohne Visier, Topf) als Drehkörper aus seiner Zeichnung bauen. |
| `effekte.py` | wiederverwendbare Zaubereffekte als eigene Bildblätter (unabhängig von jeder Figur). |
| `entpacken.sh` | !/usr/bin/env bash |
| `export3d.py` | eine fertig geriggte Figur (figur.blend) als eine GLB-Datei für Echtzeit-3D im Browser ausgeben: Skelett, Körper, alle Teilnetze (Kleidung, Haare, Bärte) als skinned Meshes, Waffen und Schilde an ihren Knochen, alle Bewegungen als |
| `fanggrund.py` | Fanggrund: Markierung einer Angelstelle auf dem Wasser (Kräuselringe, Schilf, Seerosenblatt) als glb. |
| `farbe_angleichen.py` | die Farben eines Teils an ein anderes angleichen (Set-Teile aus verschiedenen Meshy-Modellen). |
| `farbvariante.py` | Farbvarianten für Fraktionen: das Blau einzelner Ebenen (Umhang, Schild) in den fertigen Blättern umfärben, ohne neu zu rendern. |
| `fische.py` | Fische fürs Angeln als Rucksackbilder (in Blender gebaut und gerendert, 256 × 256, durchsichtig). |
| `flachteil.py` | ein flaches Ausrüstungsteil (Schwert, Schild) aus seiner Zeichnung als 3D-Teil bauen. |
| `fluegel.py` | Flugvariante einer geflügelten Figur (Boss-Phase 2): Flügelknochen ergänzen und Flugbewegungen bauen. |
| `frisuren.py` | stilisierte Frisuren aus Strähnen-Clustern direkt auf dem Kopf eines Grundkörpers erzeugen (Blender-Python, ohne Vorlage). |
| `frisuren_blatt.py` | Vorschaublatt für Frisuren: jede Frisur auf dem Grundkörper in allen 8 Richtungen (Kamera geneigt wie im Spiel). |
| `geist.py` | eine fertige Spielfigur als Geist: durchscheinend, grün leuchtend, Farben der Textur nur als Helligkeitsmuster. |
| `glatze.py` | das mitmodellierte Haar eines Grundkörpers entfernen (Glatze), damit wählbare Frisuren als eigene Ebene darüber passen. |
| `glutsande_objekte.py` | Weltobjekte der Glutsande (Phase 9) in Blender bauen (glb, Maßstab 1 = 1 m, Ursprung Mitte unten). |
| `glutsande_tiere.py` | Gegner der Glutsande (Phase 9) aus einfachen Formen, mit Skelett und Bewegungen (wie fabrik/ostufer_tiere.py). |
| `graufurt_objekte.py` | Objekte und Gegenstände für Graufurt und das Ostufer (Phase 7) in Blender bauen (glb; Rucksackbilder mit fabrik/symbol.py). |
| `graufurt_wacht.py` | die Wacht von Graufurt aus der Stadtwache: Blau → Schiefergrau-Blau (der graue Fluss) und auf dem Schild das Wappen „Turm über drei Wellen“ (Quest A2): drei silberne Wellenlinien unter dem Turm, in die Textur gemalt. |
| `griff_versetzen.py` | starre Teile (Waffen, Schilde) am Knochen verschieben, ohne Blender (nur das glTF-JSON, die Netze bleiben komprimiert). |
| `grotte_deko.py` | Deko-Modelle der Lichtergrotte (Etappe 2, Auftrag Welt/Leitstelle 7.12.): wenige Dreiecke (höchstens 300), 128-px-Palette (Stein, Moos, Holz, Metall), Leuchtteile als eigenes Material mit Emission (hell) oder dunkel (aus). 1 Einhe |
| `grundfigur_tauschen.py` | Körper einer Grundfigur (basemann3d/basefrau3d) gegen einen neuen tauschen (modularer Baukasten, „wie in klassischen Online-Rollenspielen“). |
| `grundkoerper.py` | einen unbekleideten Grundkörper (z. B. aus Meshy, ohne Textur) für die Fabrik vorbereiten. |
| `grundstruktur.py` | eine neue Grundstruktur (Mann, Frau, …) nach der Vorlage anlegen. |
| `haar_anpassen.py` | Frisuren und Bärte von einer Grundfigur auf eine andere übertragen (z. B. auf einen neuen Grundkörper). |
| `haar_aus_bild.py` | eine Frisur aus vier Kopfansichten (vorn, rechts, Seite, hinten) als Haar-Ebene über den Kopf des Grundkörpers bauen. |
| `haar_flach.py` | schlankere Haare und Bärte in der Handy-Körperdatei (held4mann.mobil.glb / held4frau.mobil.glb). |
| `haende_umhaengen.mjs` | Finger am Unterarm prüfen bzw. an den Handknochen umhängen (Meshy-Modelle mit nur einem Handknochen: die Fingerpunkte hängen am Unterarm |
| `halsansatz.py` | Halsansatz an eine Baukasten-Grundfigur setzen: unter dem Hals (koerper.hals) ein Kegel bis in die Schultern. |
| `handwerk_zwischen.py` | Zwischenprodukte des Handwerks: Bogensehne, Garn, 6 Leder (gerollt), 6 Stoffe (gefaltet). Farben je Stufe wie die Leder- und Stoffrüstungen (fabrik/seltenheit.py): Training naturbraun/Hanftuch, Einfach sattelbraun/Grobtuch, Selten |
| `haut_vorbereiten.py` | Körpertextur einer Grundfigur für die Hautfärbung im Spiel vorbereiten (welt3d/held3d.ts hautFaerben). |
| `hautfarben.py` | Hautfarben für einen Grundkörper mit Textur: Hautmaske aus der Textur und je Hautfarbe eine eigene Körpertextur. |
| `helm.py` | einfacher Nasalhelm, an die Kopfform eines Grundkörpers angepasst (Teilnetz für rig.py, starr am Kopf: "nur_knochen": ["kopf"]). |
| `helm_anpassen.py` | einen eigenständigen 3D-Helm (z. B. von Meshy, auch mit Halsschutz) auf einen Grundkörper setzen. |
| `hochland_objekte.py` | Objekte der Hochlande (Phase 11, #148) in Blender bauen (glb, Maßstab 1 = 1 m, Ursprung Mitte unten). |
| `inselbruecke.py` | Eingestürzte Steinbrücke zur Insel östlich der Glutsande: 6 Weltobjekte (kopf, bogen, bruch, truemmer_a, truemmer_b, kopf_insel), glb nach img/objekte3d/inselbruecke/, danach meshopt.   <blender-python> fabrik/inselbruecke.py -- alle img/objekte3d/inselbruecke |
| `splitterstadt.py` | Splitterstadt der Gnome (Hochlande): 13 Weltobjekte (Palisade, Ecke, Tor, Eckturm, 2 Hütten, Werkstatt, Schmiede, Grubeneingang, Gehegezaun, Kiste, Kristallhaufen, Lore), glb nach img/objekte3d/splitterstadt/, danach meshopt.   <blender-python> fabrik/splitterstadt.py -- alle img/objekte3d/splitterstadt |
| `huelle.py` | ein Körpermodell ohne Bild-zu-3D-Dienst: Hülle aus drei Ansichten. |
| `jacke_anpassen.py` | eine Jacke / ein Wams mit Ärmeln (z. B. von Meshy) auf einen Grundkörper setzen. |
| `jagdmeisterin_teile.py` | Teile der Jagdmeisterin (Etappe 1, Leitstelle 02.12.): Fellkragen und Bogen mit Köcher auf dem Rücken. Prozedural, ohne Dienste. |
| `jagdtafel_bauen.py` | Jagdtafel (Etappe 1, Auftrag der Leitstelle 02.12.): Holzbrett mit Dach, angehefteten Zetteln, Geweih und dem Wappen der Wacht; dazu die Symbole „Jagdauftrag“ (Zettel mit Zielscheibe und Pfeil) und „Jagdmarke“ (Bronzemarke mit Pfo |
| `karten_symbole.py` | Kartensymbole (Minikarte und Weltkarte) im Stil gold auf schwarz (#33). |
| `kenney_figur.py` | den Kenney-Körper „characterMedium“ (CC0, kenney.nl) als Körpermodell für die Fabrik vorbereiten. |
| `kenney_haut.py` | eine Haut (Textur) für den Kenney-Körper „characterMedium“ malen, mit Farbtönen aus den Teilbildern einer Figur. |
| `kind.py` | aus einer fertig geriggten Erwachsenen-Figur ein Kind machen (vor export3d.py). |
| `kleidung_aus_bild.py` | ein Rüstungs- oder Kleidungsteil aus Bildern (vorn, Seite, hinten) für einen festen Grundkörper bauen. |
| `kopf_tauschen.py` | den Kopf eines Grundkörpers durch einen anderen Kopf ersetzen (z. B. einen kahlen Meshy-Kopf mit Textur, auf den wählbare Frisuren passen). |
| `kopfueber.py` | ein Werkzeug (Kopf oben) für die Hand umdrehen: Kopf unten, Stielende oben – so liegen alle Waffen der Fabrik (Griffpunkt von oben gemessen).   python3 fabrik/kopfueber.py -- <quelle.glb> <ziel.glb> |
| `kornsack.py` | Kornsack (Übungsgegner im Kornspeicher, #193): bauchiger Jutesack (≈ 0,75 m), oben abgebunden mit Strick, ein paar Körner am Boden. Steht fest (tempo 0), greift nicht an. Ersetzt das flache Bild img/echtzeit/kornsack.webp. |
| `krummsaebel.py` | Krummsäbel der Karawanenräuber (Phase 9, Glutsande): gebogene, einschneidige Klinge, Messing-Parierstange, dunkle Griffwicklung. |
| `kueche.py` | Gegenstände für Fischen und Kochen in Blender bauen (als glb; Rucksackbilder danach mit fabrik/symbol.py). |
| `kueste_objekte.py` | Objekte der Smaragdküste und von Kielmund (Phase 10) in Blender bauen (glb, Maßstab 1 = 1 m, Ursprung Mitte unten). |
| `kueste_tiere.py` | Gegner der Smaragdküste (Phase 10) aus einfachen Formen, mit Skelett und Bewegungen (wie fabrik/ostufer_tiere.py). |
| `kuhhaut.py` | Beutestück Kuhhaut in Blender bauen: ein flach am Boden liegendes Fell (Umriss mit vier Beinlappen und Hals), leicht gewellt, eine Ecke umgeschlagen; Fleckenmuster weiß/kastanienbraun wie die Kuh, in eine Textur gebacken. Ohne Ani |
| `kurzhaar.py` | eine kurze Frisur direkt auf dem kahlen Kopf des Grundkörpers bauen (ohne Vorlagenbild): dünne Haarschale mit klarem Haaransatz, oben etwas länger, an Seiten und Nacken kurz auslaufend, Strähnen gemalt. |
| `maehne.py` | Mähne an einen gerigten Vierbeiner (Ockermutter, #172): Haarsträhnen entlang Hals und Rückenkamm, als starre Teile am Hals- bzw. Rumpfknochen. |
| `material_vereinen.py` | mehrere Materialien eines Teils zu einem zusammenfassen (Texturatlas), damit das Teil ein einziges Netz ist. |
| `matt.py` | Rüstungsteil matter machen (weniger Glanz, weniger Metall-Spiegelung). |
| `meshy_haar.py` | eine Meshy-Frisur (Kopf mit Haaren, ohne Textur) auf den kahlen Grundkörper setzen und als Haar-Ebene ausgeben. |
| `meshy_teile.py` | ein fertiges Figurenmodell aus einem Stück (z. B. Meshy, ohne Textur) in ablegbare Teile zerlegen und einen Grundkörper darunter erzeugen. |
| `messer_bauen.py` | Schnitzmesser (#221) prozedural in Blender: Holzgriff mit Maserung, Messingzwinge, einfache Stahlklinge. |
| `midgame_drops.py` | seltene Drops der Midgame-Bosse (#178) als kleine 3D-Modelle (für Rucksackbilder und Teile). |
| `mobil_figuren.py` | einfache Fassungen der 3D-Figuren fürs Handy (#111): <name>.mobil.glb neben jeder Spieldatei, die Originale bleiben unverändert. |
| `mobil_texturen.py` | Handy-Stufe „mobil“ der Figuren-Atlanten (#104): jede Ebene zusätzlich in halber Auflösung, die Originale bleiben unverändert. |
| `moorleiche.py` | eine geriggte Menschenfigur (figur.blend aus rig.py) zur Moorleiche machen (#193): vornübergebeugt, Arme greifend, schlammig-moosig umgefärbt. Skelett, Gewichte und Bewegungen bleiben; die Haltung wird jedem Bild jeder Bewegung zu |
| `npc_baukasten.py` | NPC aus dem NPC-Baukasten des Nutzers backen (Vorlagen in fabrik/assets/npc.baukasten/, 02.12.). |
| `npc_umfaerben.py` | NPC-Kleidung umfärben (Förster). Aufruf: python3 fabrik/npc_umfaerben.py -- <npcmann3d koerper.glb> <haut.webp> <ziel.webp> Kleidung des npcmann3d umfärben: Bereiche nach Körperhöhe (Rock/Weste grün, Hose oliv-braun), Haut und Sti |
| `npc_varianten.py` | Varianten einer NPC-Figur: Farben und wahlfreie Teile, ohne neu zu rendern. |
| `ostufer_tiere.py` | Gegner des Ostufers aus einfachen Formen (wenige Flächen), mit Skelett und Bewegungen (wie fabrik/rabe.py). |
| `packen.py` | Bildblätter dicht packen: je Ebene ein Atlas für Phaser. |
| `pergamente.py` | Schriftstücke als kleine 3D-Gegenstände (für Rucksackbilder und Beute): Pergament, Hinweis, Rezeptheft, Tempelabschrift. |
| `pet_aus_vorlage.py` | ein gerigtes Tier des Nutzers (glb mit eigenen Bewegungen) als Pet einrichten: Bewegungen auf die Namen des Spiels abbilden. |
| `pet_groesse.py` | Pets auf Hüfthöhe eines Spielers bringen (Regel des Nutzers 1.12.: jedes Pet reicht einem Spieler bis zur Hüfte). |
| `pflanze.py` | Sammelpflanzen (Flachs, Hanf) in Blender bauen und als 3D-Spieldatei ausgeben. |
| `pruefung.py` | automatische Prüfung einer modularen Figur: Modell (Blender-Datei) und gerenderte Bildblätter. |
| `quellwasser.py` | Flasche mit Quellwasser (bauchige Glasflasche, Korken, Schnur, klares bläuliches Wasser) in Blender bauen.   python3 fabrik/quellwasser.py -- <ziel.blend>      → danach fabrik/symbol.py für das Rucksackbild |
| `rabe.py` | kleine Raben, ganz aus einfachen Formen gebaut (wenige Polygone – viele gleichzeitig im Bild), mit Skelett und Bewegungen. |
| `referenz.py` | Schritt 1: ein Referenzblatt in Einzelbilder zerlegen und vermessen. |
| `rendern.py` | eine modulare Figur in acht Richtungen rendern: je Ebene (Körper, jedes Ausrüstungsteil) und je Bewegung ein Bildblatt. |
| `rig.py` | aus einem Körpermodell eine modulare, bewegte Figur bauen. |
| `rig_flieger.py` | ein fliegendes Tier (Adler, Drakling …) aus einem Meshy-Modell mit ausgebreiteten Flügeln: Skelett, Gewichte, Bewegungen. |
| `rig_nager.py` | ein sitzender Nager (Eichhörnchen-Pet) aus einem Meshy-Modell: Skelett, Gewichte, Bewegungen. |
| `rig_riese.py` | ein gebückter Riese (Troll, Golem …) aus einem Meshy-Modell: Skelett, Gewichte nach Körperbereichen, Bewegungen. |
| `rig_schildkroete.py` | Schildkröte (gepanzerter Vierbeiner, z. B. Mooshocker) aus einem texturierten Körpermodell: Skelett, Gewichte, Bewegungen. |
| `rig_tier.py` | Vierbeiner (Kröte, Frosch, Echse …) aus einem Körpermodell: Skelett, Gewichte, Maul, Zunge, Bewegungen. |
| `rig_vierbeiner.py` | ein Vierbeiner-Pet (Steinwesen, Hund …) aus einem Meshy-Modell: Skelett, Gewichte, Bewegungen. |
| `rotmantel_klinge.py` | Rotmantels Klinge: sein Zweihänder (waffe.zweihaender.warlord) mit eigener roter Griffwicklung. |
| `rucksackbilder.py` | feste Rucksackbilder für alle Gegenstände (#166: nichts wird mehr zur Laufzeit gezeichnet). |
| `ruestung_flach.py` | flachere Handy-Fassung für Rüstungs- und Helmteile (.mobil.glb): weniger Dreiecke, flache Farben. |
| `rundum.py` | ein Modell (GLB) in acht Richtungen rendern, zur Kontrolle. |
| `schal_entfernen.py` | einen fest modellierten Schal (Halstuch, Kragen) aus einem Grundkörper mit Textur entfernen. |
| `schild_lage.py` | Lage eines Schilds am linken Unterarm suchen (für fabrik/v4_waffen_neu.py und fabrik/v4_waffen.py). |
| `schildlauf.py` | eine Bewegung „schild_laufen“ ergänzen: Beine und Rumpf wie beim Laufen, Arme in der Blockhaltung (Schild vorn). |
| `schleuder.py` | Schleuder (Banditen-Späher): zwei Lederschnüre mit Fingerschlaufe, unten eine Lederschale mit Stein. |
| `schmuck_bauen.py` | Schmuck für die Rucksackbilder (Etappe 1): Amulette und Ringe prozedural in Blender (ohne kostenpflichtige Dienste). |
| `schuerze.py` | Lederschürze (Schmied) als Teilnetz, an die Vorderseite eines Grundkörpers angepasst. |
| `seelenlicht_varianten.py` | Seelenlicht-Varianten (Konzept Phase 3): gleiche Form, Textur umgefärbt; dazu das Ersatzbild und der Bibliothekseintrag. |
| `seltenheit.py` | ein Rüstungsteil in einer anderen Seltenheitsstufe: gleiche Form, anderes Material. |
| `set_aus_bild.py` | ein komplettes Kleidungs- oder Rüstungsset aus drei Bildern (vorn, Seite, hinten) als eine Ebene über den ganzen Grundkörper ziehen. |
| `set_stufe70.py` | Rüstungssätze der Stufe 70 (Block H, #159) aus vorhandenen Teilen der Grundfiguren: umgefärbt, Turmschild gestreckt. Hinweis: Helm, Brust und Beine aller drei Sätze sind inzwischen durch die Modelle des Nutzers ersetzt (fabrik/ass |
| `set_wacht.py` | die Wachtrüstung (zweites Set, Nahkampf, Phase 8) aus der Form der Eisenwacht: neue Teile an einer Grundfigur, umgefärbt. |
| `skill_symbole.py` | die einheitlichen Skill-Symbole (gold auf schwarz) aus der Vorlage des Nutzers ausschneiden. |
| `speer.py` | einen schlichten Speer bauen (Holzschaft, Eisenspitze, Schuh), Spitze unten wie alle Waffen der Fabrik. |
| `speer_wache.py` | Speer der Stadtwache (nach dem Konzeptbild): dunkler Holzschaft mit Lederwicklung, Goldringe, lange Stahlspitze mit blauem Stein, Parierflügel, blauer Wimpel mit Goldrand, goldener Schuh. Spitze unten wie alle Waffen der Fabrik. |
| `spezial_effekte.py` | Treffer-Effekte der Spezialangriffe (Etappe 2, Wunsch des Nutzers 03.12.): ein Effekt für jeden Gegner, auf die Gegnergröße skaliert. |
| `spiel_export.py` | eine gerenderte Figur fürs Spiel ausgeben (Format des Spielmoduls realtime/client/src/modulfigur.ts). |
| `splitterstein_bauen.py` | Splitterstein für das Reisenetz (Etappe 1): alter Siegelstein der Wacht, prozedural in Blender (ohne kostenpflichtige Dienste). |
| `stab.py` | einen Zauberstab aus einem gezeichneten Stabkopf und einem gerechneten Schaft bauen. |
| `stamm.py` | ein Baumstamm-Stück (Rohstoff, Questgegenstand) als kleines 3D-Modell, wie die Stamm-Bilder der Holzfällerei. |
| `stein.py` | eine fertige Spielfigur zu Stein machen (Turmwächter): Farben → Helligkeit × Steinton, dunkle Stellen moosig, matt statt metallisch; Augenschlitze und helle Kanten leuchten schwach grün (das grüne Licht des Turms). Skelett und Bew |
| `stufe_farbe.py` | Seltenheitsstufe für ein Teil OHNE Textur (nur Materialfarben, z. B. die Angelrute aus fabrik/angelzeug.py). |
| `stufen_bauen.sh` | Seltenheitsstufen der Set-Rüstungen für beide Grundfiguren bauen (nach export3d.py auslagern=…). |
| `sueden_objekte.py` | Objekte für „Süden beleben“ (#121), soweit möglich aus Vorhandenem zusammengesetzt (glb, Maßstab 1 = 1 m, Ursprung Mitte unten). |
| `symbol.py` | Rucksackbild (256 × 256, durchsichtig) aus einem 3D-Modell (glb oder blend), schräg von oben, mit weichem Licht. |
| `teil_anpassen.py` | ein eigenständiges 3D-Rüstungsteil (z. B. ein Meshy-Brustpanzer ohne Körper) auf einen Grundkörper setzen. |
| `teil_regeln.py` | Baukasten-Regeln als glTF-extras in die Spieldateien schreiben (three.js: object.userData). Ohne Blender. |
| `teil_verdeckt.py` | für ausgelagerte Rüstungsteile berechnen, welche Körperstellen der Grundfigur sie verdecken (modularer Baukasten). |
| `teil_verschieben.py` | ein ans Skelett gebundenes Teil (<figur>.teile/<ebene>.glb) in der Ruhelage verschieben, ohne neu zu riggen. |
| `teile_uebertragen.py` | Teile (Rüstung, Kleidung) von einer gerigten Figur auf eine andere übertragen, über das gemeinsame Skelett. |
| `textur_ton.py` | einen Farbbereich in der Textur eines Körpers umfärben (z. B. das Banditenrot → Grün für den Späher). |
| `textur_umfaerben.py` | Kleidung in der Textur eines Grundkörpers umfärben (z. B. helles Leinen → schmutziges Braun für einen Banditen). |
| `todeshaufen.py` | Todeshaufen (A3, doku/konzepte/tod.md): die Habseligkeiten eines Gefallenen an der Todesstelle. Ein verschnürtes Stoffbündel (≈ 0,45 m breit), daneben ein Beutel, ein angelehnter Rundschild und ein Schwert, das schräg dahinter ste |
| `triposr.py` | Bild-zu-3D ohne Dienst: TripoSR (Stability AI und Tripo, MIT-Lizenz) auf dem Prozessor. |
| `troedel.py` | Dinge des Trödlers (#88): Handkarren voller Trödel (Weltobjekt) und Bauchladen (Anbauteil der Figur). |
| `umhang.py` | einen Umhang als eigenes, hängendes Teil bauen (gebogenes Tuch von den Schultern bis zu den Knien). |
| `v4_bauen.py` | Helden v4: Spieldateien bauen (gleiches Format wie die Grundfiguren v3: Grunddatei + <figur>.teile/ + <figur>.json). |
| `npc_baukasten_v4/` | NPC-Baukasten v4: NPCs aus Rezepten auf Körper und Skelett des Helden v4 (`npc_bau.py`), Bausteine, Bewegungen, `npc_spiel.sh` für alle NPCs in einem Lauf; Beschreibung in `npc_baukasten_v4/LIESMICH.md`. Löst `npc_baukasten_neu/` ab. |
| `npc_kleidung.py` | Kleidungsbibliothek für NPCs auf dem Heldenskelett (13 Sets, Mann und Frau), Schalen aus der Körperoberfläche. |
| `npc_frisuren.py` | NPC-Frisuren und Bärte für den Heldenkopf v4 (Haube als Gitter über die Schädelform, Vorhang für Langhaar). |
| `v4_meshy_umlegen.py` | Helden v4: Meshy-/Mixamo-Bewegungen auf das v4-Skelett umlegen und auf das Spieltempo eichen. |
| `v4_bewegungen.py` | Bewegungen für Helden v4 (ein Skelett, 43 Knochen) neu bauen. |
| `v4_bogen_stufen.py` | Helden v4: den Trainingsbogen in Stufen und als Wachbogen einfärben (nur Textur; Netz und Spann-Form „Draw“ bleiben). |
| `v4_meshy_umlegen.py` | Helden v4: Meshy-/Mixamo-Bewegungen auf das v4-Skelett umlegen und auf das Spieltempo eichen (Gehen 1,61, Laufen 4,19 m/s); mit `MESSEN` die Schrittgeschwindigkeit vorhandener Bewegungen. Ergebnis mit `anim_einsetzen.mjs` in die Spieldateien. |
| `v4_spiel.sh` | Helden v4: alle Spieldateien in einem Lauf (Bewegungen, Stufen, Teile, Hauttexturen, Regeln, Handy-Fassungen). |
| `v4_stufe.py` | Helden v4: ein Rüstungsset in eine Stufe einfärben (nur Textur, Netz bleibt gleich). |
| `v4_stufen.sh` | Helden v4: die drei Grundsets (Plattenpanzer, Waldläufer, Magier) von Mann und Frau in allen Stufen einfärben. |
| `v4_waffen.py` | Helden v4: die starren Teile von Helden v3 (Waffen, Schilde, Umhänge) auf das neue Skelett umsetzen. |
| `v4_waffen_neu.py` | Helden v4: die neuen Waffenmodelle des Nutzers (Basis + Prunk) einfärben und an die Hand setzen. |
| `variante.py` | eine feste Ausrüstungsvariante einer Figur zusammenstellen und speichern (ohne neu zu rendern). |
| `vorschau-gif.py` | eine bewegte Vorschau (GIF) aus den gerenderten Ebenen, so zusammengesetzt wie im Spiel. |
| `waffe_ausrichten.py` | ein geliefertes Waffenmodell (Meshy, .blend oder .glb) nach der Fabrik-Konvention ausrichten und skalieren. |
| `waffe_zusatz.py` | Quest-Waffen aus vorhandenen ableiten (Ausgabe 1): bogen = Rabenfedern am Griff, stab = Lindenblätter und Splitterglanz am Kopf. |
| `waldland_dinge.py` | Gegenstände der Phase 2 „Waldland“ (Quests A1–A3, 26.11.2026): Brot, Golemstein, Steintafel-Bruchstück, Holzkohle, Wappenabrieb, Mehlsack, Mühlenachslager (Rucksack-Bilder, 256 px) und die Zielscheibe als 3D-Modell (img/figuren-ec |
| `wegrand.py` | kleine Wegrand-Objekte für die Verdichtung von Grenzland, Waldland und Westmark (glb, 1 = 1 m, Ursprung Mitte unten). |
| `werk_bewegungen.py` | Werk-Bewegungen des Handwerks für die Grundfiguren (basemann3d, basefrau3d), als eigene Datei neben dem Modell. |
| `werkbank.py` | Werkbank (Handwerk) in Blender bauen: Bohlenplatte, Werkzeugwand, Schraubstock, Ablage, Späne; Hammer und Holzbeil aus img/objekte3d/skilling/utensilien.   python3 fabrik/werkbank.py -- <ziel ohne Endung>   → <ziel>.blend und Vors |
| `werkbank_backen.py` | Holz der Werkbank in eine Textur backen (Blender-Muster gehen nicht ins glTF) und als Spieldatei ausgeben.   python3 fabrik/werkbank_backen.py -- <werkbank.blend> img/objekte3d/skilling/handwerk/werkbank.glb |
| `schneidertisch.py` | Schneidertisch (Schneiderei): Bohlentisch wie die Werkbank mit Webstuhl und Gerbrahmen, Stoff, Garn, Schere, Schabeisen.   python3 fabrik/schneidertisch.py -- <ziel ohne Endung>   → <ziel>.blend; dann fabrik/werkbank_backen.py <ziel>.blend img/objekte3d/schneidertisch.glb, danach meshopt |
| `beruf_symbole_neu.py` | Berufssymbole Holzkunst und Schneiderei (Gold auf Schwarz wie die übrigen), 256 und 64 px.   python3 fabrik/beruf_symbole_neu.py [zielordner] |
| `werkstueck_bauen.py` | Werkstück zum Schnitzen (#221): ein Stück Stamm für die linke Hand, prozedural in Blender (ohne kostenpflichtige Dienste). |
| `werkzeuge.py` | einfache Werkzeuge für Dorf-NPCs, als starre Teile für die Hand (rig.py "art": "schwert"). |
