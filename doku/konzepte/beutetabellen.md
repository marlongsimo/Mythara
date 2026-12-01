# Beutetabellen je Gegner (#226)

*Konzept-Chat, 1.12.2026. Vorschlag, noch nicht abgesegnet.*

## Grundsatz
- Heute würfelt `@selten`, `@episch`, `@legendaer`, `@mythisch` einen **zufälligen Gegenstand aus allen** Waffen und Rüstungen dieser Seltenheit (`beuteAufloesen` in `gegenstaende.ts`).
- **Neu:** Jeder Gegner hat je Seltenheit **2–4 feste Gegenstände**, passend zu Gegner, Gebiet, Thema und Stufe.
- **Entschieden (Nutzer, 1.12.): Der allgemeine Zufallswurf fällt ganz weg.**
- Die **Gesamtchance je Seltenheit bleibt** wie heute (`config.ts` drops und `LEGENDAER_DROPS`) und verteilt sich **gleichmäßig** auf die Gegenstände. Beispiel: Gesamt 1 : 256 mit 2 Teilen ergibt **je Teil 1 : 512**.
- Rohstoffe, feste Drops (z. B. Rabenschwinge, Rabenküken, Glutsteinschild) und die Gegnerbeute (#180) bleiben unverändert.

## Themen
- **Räuber, Wegelagerer, Deserteure:** ihre Waffenart (Schwert, Bogen, Armbrust, Knüppel) und leichte Rüstung.
- **Rabenkult** (Akoluthen, Kerkermeister, Oberster): Stäbe, Roben, Speere, Bögen.
- **Untote der alten Wacht** (Wiedergänger, Grabwächter, Grauer Hauptmann): schwere Rüstung, Schwerter.
- **Wildtiere** (Wölfe, Hyäne, Widder, Bär, Elch): Lederrüstung, bei Jagdtieren ab und zu ein Bogen.
- **Stein, Golems, Krebse, Trolle:** schwere Rüstung, Streitkolben, Zweihänder.
- **Glut- und Eiswesen:** Stäbe und Roben; Skorpion Dolch und Speer.
- **Bosse:** nach ihrem Stil (Federmutter Fernkampf, Tjark Söldner, Oberster Magie, Hüter je ihr Stil).

## Die Tabellen
Stufe = angezeigte Stufe (aus den Kampfwerten). „Gesamtchance“ = heutige Chance auf irgendein Teil dieser Seltenheit.

| Gegner | Gebiet | Stufe | Seltenheit | Gesamtchance | Gegenstände (je Teil) |
|---|---|---|---|---|---|
| Wegelagerer (Schleuder) | Südstraße | 26 | Selten | 1 : 256 | Eiben-Kurzbogen, Eiben-Langbogen (je 1 : 512) |
| Wegelagerer (Knüppel) | Südstraße | 28 | Selten | 1 : 256 | Schwarzeisen-Streitkolben, Hartleder-Kapuze, Hartleder-Hose (je 1 : 768) |
| Steinschlucker | Fahle Weiten | 39 | Selten | 1 : 200 | Schwarzeisenhelm, Schwarzeisen-Beinschienen, Schwarzeisen-Streitkolben (je 1 : 600) |
| Strandräuber (Säbel) | Küsten | 44 | Selten | 1 : 160 | Schwarzeisenschwert, Schwarzeisendolch (je 1 : 320) |
| Strandräuber (Armbrust) | Küsten | 45 | Selten | 1 : 160 | Eiben-Armbrust, Hartleder-Kapuze (je 1 : 320) |
| Riesenkrabbe | Küsten | 53 | Selten | 1 : 400 | Schwarzeisen-Brustpanzer, Schwarzeisen-Beinschienen, Schwarzeisenhelm (je 1 : 1200) |
| Mangrovenlurch | Glutsande (Strom) | 58 | Selten | 1 : 200 | Hartleder-Wams, Hartleder-Hose, Feintuch-Kapuze (je 1 : 600) |
| Der Graupelz | Smaragdküste (Quest) | 61 | Selten | 1 : 24 | Hartleder-Wams, Hartleder-Hose, Hartleder-Kapuze (je 1 : 72) |
|  |  |  | Episch | 1 : 240 | Moorleder-Wams, Moorleder-Kapuze, Moorweiden-Kurzbogen (je 1 : 720) |
| Rudelführer | Fahle Weiten | 66 | Selten | 1 : 64 | Hartleder-Kapuze, Hartleder-Wams, Eiben-Kurzbogen (je 1 : 192) |
| Akoluth des Rabenordens | Rabenmoor, Rabengrund | 69 | Selten | 1 : 96 | Eiben-Kurzbogen, Eiben-Langbogen, Feintuch-Kapuze (je 1 : 288) |
|  |  |  | Episch | 1 : 1024 | Moorweiden-Kurzbogen, Moorweiden-Langbogen (je 1 : 2048) |
| Deserteur (Armbrust) | Fahle Weiten | 72 | Selten | 1 : 128 | Eiben-Armbrust, Hartleder-Hose (je 1 : 256) |
| Wiedergänger | Fahle Weiten (Gräber) | 73 | Selten | 1 : 256 | Schwarzeisenschwert, Schwarzeisenhelm, Schwarzeisen-Brustpanzer (je 1 : 768) |
| Deserteur (Schwert) | Fahle Weiten | 76 | Selten | 1 : 128 | Schwarzeisenschwert, Schwarzeisen-Zweihänder, Schwarzeisen-Beinschienen (je 1 : 384) |
| Steppenwolf | Hochlande, Glutsande | 77 | Selten | 1 : 220 | Hartleder-Hose, Hartleder-Kapuze (je 1 : 440) |
| Akoluth des Rabenordens (Speer) | Rabenmoor, Rabengrund | 79 | Selten | 1 : 96 | Schwarzeisenspeer, Feintuch-Robe (je 1 : 192) |
|  |  |  | Episch | 1 : 1024 | Sterneisenspeer, Mondtuch-Rock (je 1 : 2048) |
| Schlickkrebs | Ockerlande | 79 | Selten | 1 : 200 | Schwarzeisen-Brustpanzer, Schwarzeisen-Beinschienen, Schwarzeisendolch (je 1 : 600) |
| Splitterreiher | Glutsande | 80 | Selten | 1 : 160 | Eiben-Langbogen, Hartleder-Kapuze, Feintuch-Kapuze (je 1 : 480) |
| Karawanenräuber (Bogen) | Glutsande, Ockerlande | 81 | Selten | 1 : 96 | Eiben-Kurzbogen, Eiben-Armbrust, Hartleder-Wams (je 1 : 288) |
|  |  |  | Episch | 1 : 800 | Moorweiden-Kurzbogen, Moorweiden-Armbrust, Moorleder-Hose (je 1 : 2400) |
|  |  |  | Legendär | 1 : 600 | Kernholz-Kurzbogen, Kernholz-Langbogen, Splitterleder-Wams (je 1 : 1800) |
| Eissplitter-Wächter | Hochlande (Hochpass) | 82 | Legendär | 1 : 600 | Splittertuch-Robe, Splittertuch-Kapuze, Kernholzstab (je 1 : 1800) |
| Glutgeist | Glutsande, Ockerlande | 83 | Selten | 1 : 120 | Eibenstab, Feintuch-Robe, Feintuch-Rock (je 1 : 360) |
|  |  |  | Legendär | 1 : 600 | Kernholzstab, Splittertuch-Rock, Splittertuch-Kapuze (je 1 : 1800) |
| Ockerhyäne | Ockerlande | 84 | Selten | 1 : 200 | Hartleder-Hose, Hartleder-Wams (je 1 : 400) |
|  |  |  | Legendär | 1 : 600 | Splitterleder-Hose, Splitterleder-Kapuze (je 1 : 1200) |
| Glutskorpion | Glutsande, Ockerlande | 85 | Selten | 1 : 200 | Schwarzeisendolch, Schwarzeisenspeer, Hartleder-Hose (je 1 : 600) |
|  |  |  | Legendär | 1 : 600 | Splittereisendolch, Splittereisenspeer (je 1 : 1200) |
| Klippenadler | Hochlande, Ockerlande | 86 | Selten | 1 : 200 | Eiben-Langbogen, Eiben-Kurzbogen (je 1 : 400) |
|  |  |  | Legendär | 1 : 600 | Kernholz-Langbogen, Splitterleder-Kapuze (je 1 : 1200) |
| Hochlandwidder | Hochlande | 88 | Selten | 1 : 220 | Hartleder-Wams, Hartleder-Kapuze, Schwarzeisenhelm (je 1 : 660) |
|  |  |  | Legendär | 1 : 600 | Splitterleder-Wams, Splitterleder-Hose (je 1 : 1200) |
| Karawanenräuber (Säbel) | Glutsande, Ockerlande | 89 | Selten | 1 : 96 | Schwarzeisenschwert, Schwarzeisendolch, Hartleder-Wams (je 1 : 288) |
|  |  |  | Episch | 1 : 800 | Sterneisenschwert, Sterneisendolch (je 1 : 1600) |
|  |  |  | Legendär | 1 : 600 | Splittereisenschwert, Splittereisendolch, Splitterleder-Hose (je 1 : 1800) |
| Kerkermeister | Rabengrund | 92 | Selten | 1 : 64 | Schwarzeisenspeer, Schwarzeisen-Beinschienen (je 1 : 128) |
|  |  |  | Episch | 1 : 768 | Sterneisenspeer, Sterneisenhelm (je 1 : 1536) |
|  |  |  | Legendär | 1 : 600 | Splittereisenspeer, Splittertuch-Robe, Splittertuch-Rock (je 1 : 1800) |
| Grabwächter | Ockerlande, Glutsande | 92 | Selten | 1 : 80 | Schwarzeisenhelm, Schwarzeisen-Beinschienen, Schwarzeisen-Streitkolben (je 1 : 240) |
|  |  |  | Legendär | 1 : 600 | Splittereisenhelm, Splittereisen-Beinschienen, Splittereisen-Streitkolben (je 1 : 1800) |
| **Federmutter Ravena** | Aschenwerth (Boss) | 98 | Selten | 1 : 20 | Eiben-Kurzbogen, Eiben-Langbogen, Hartleder-Kapuze, Hartleder-Wams (je 1 : 80) |
|  |  |  | Legendär (starke Fassung) | 1 : 150 | Kernholz-Langbogen, Kernholz-Kurzbogen, Splitterleder-Kapuze (je 1 : 450) |
| Hochlandbär | Hochlande | 102 | Selten | 1 : 160 | Hartleder-Wams, Hartleder-Hose, Schwarzeisen-Zweihänder (je 1 : 480) |
|  |  |  | Legendär | 1 : 400 | Splitterleder-Wams, Splitterleder-Hose, Splittereisen-Zweihänder (je 1 : 1200) |
| **Der Wrackkapitän** | Klippenhöhlen (Boss) | 103 | Selten | 1 : 12 | Schwarzeisenschwert, Schwarzeisendolch, Eiben-Armbrust (je 1 : 36) |
|  |  |  | Episch | 1 : 60 | Sterneisenschwert, Moorweiden-Armbrust, Moorleder-Kapuze (je 1 : 180) |
|  |  |  | Legendär (starke Fassung) | 1 : 150 | Splittereisenschwert, Kernholz-Armbrust, Splittereisendolch (je 1 : 450) |
| Turmwächter | Grüner Turm, Ostufer | 108 | Selten | 1 : 64 | Eiben-Armbrust, Schwarzeisen-Brustpanzer, Eibenstab (je 1 : 192) |
|  |  |  | Episch | 1 : 512 | Moorweiden-Armbrust, Moorweidenstab, Sterneisen-Brustpanzer (je 1 : 1536) |
|  |  |  | Legendär | 1 : 400 | Kernholz-Armbrust, Splittereisen-Brustpanzer, Splittereisenhelm (je 1 : 1200) |
| Frostwolf | Hochlande, Frostrand | 111 | Selten | 1 : 150 | Hartleder-Kapuze, Hartleder-Hose (je 1 : 300) |
|  |  |  | Legendär | 1 : 400 | Splitterleder-Kapuze, Splitterleder-Wams (je 1 : 800) |
| Drakling | Hochlande, Frostrand | 111 | Selten | 1 : 90 | Schwarzeisen-Brustpanzer, Schwarzeisenschwert, Eiben-Kurzbogen (je 1 : 270) |
|  |  |  | Episch | 1 : 500 | Sterneisen-Brustpanzer, Sterneisen-Beinschienen, Sterneisenschwert (je 1 : 1500) |
|  |  |  | Legendär | 1 : 400 | Splittereisen-Brustpanzer, Splittereisenschwert (je 1 : 800) |
| Tundraelch | Frostrand | 112 | Selten | 1 : 180 | Hartleder-Wams, Hartleder-Hose (je 1 : 360) |
|  |  |  | Legendär | 1 : 400 | Splitterleder-Hose, Splitterleder-Wams, Kernholz-Langbogen (je 1 : 1200) |
|  |  |  | Mythisch | 1 : 1500 | Urleder-Wams, Urleder-Hose, Urleder-Kapuze (je 1 : 4500) |
| Bergtroll | Hochlande | 114 | Selten | 1 : 80 | Schwarzeisen-Streitkolben, Schwarzeisen-Zweihänder, Schwarzeisen-Beinschienen (je 1 : 240) |
|  |  |  | Episch | 1 : 600 | Sterneisen-Streitkolben, Sterneisen-Zweihänder, Sterneisen-Brustpanzer (je 1 : 1800) |
|  |  |  | Legendär | 1 : 400 | Splittereisen-Streitkolben, Splittereisen-Zweihänder, Splittereisen-Beinschienen (je 1 : 1200) |
|  |  |  | Mythisch | 1 : 1500 | Ureisen-Streitkolben, Ureisen-Zweihänder, Ureisen-Brustpanzer (je 1 : 4500) |
| **Tjark Sölde** | Fahle Weiten (Boss) | 119 | Selten | 1 : 10 | Schwarzeisen-Zweihänder, Schwarzeisenschwert, Schwarzeisenhelm (je 1 : 30) |
|  |  |  | Episch | 1 : 100 | Sterneisen-Zweihänder, Sterneisen-Beinschienen, Sterneisenhelm (je 1 : 300) |
|  |  |  | Legendär (starke Fassung) | 1 : 150 | Splittereisen-Zweihänder, Splittereisenschwert, Splittereisenhelm (je 1 : 450) |
| Eisgolem | Hochlande, Frostrand | 131 | Selten | 1 : 70 | Schwarzeisenhelm, Schwarzeisen-Brustpanzer, Schwarzeisen-Beinschienen, Schwarzeisen-Streitkolben (je 1 : 280) |
|  |  |  | Episch | 1 : 400 | Sterneisenhelm, Sterneisen-Brustpanzer, Sterneisen-Beinschienen (je 1 : 1200) |
|  |  |  | Legendär | 1 : 400 | Splittereisenhelm, Splittereisen-Brustpanzer (je 1 : 800) |
|  |  |  | Mythisch | 1 : 1500 | Ureisenhelm, Ureisen-Beinschienen, Ureisen-Brustpanzer (je 1 : 4500) |
| **Der Graue Hauptmann** | Fahle Weiten (Boss) | 135 | Selten | 1 : 12 | Schwarzeisenschwert, Schwarzeisen-Brustpanzer, Schwarzeisenhelm (je 1 : 36) |
|  |  |  | Episch | 1 : 48 | Sterneisenschwert, Sterneisen-Brustpanzer, Sterneisen-Beinschienen, Sterneisenhelm (je 1 : 192) |
|  |  |  | Legendär | 1 : 600 | Splittereisenschwert, Splittereisen-Brustpanzer, Splittereisen-Beinschienen (je 1 : 1800) |
|  |  |  | Mythisch (starke Fassung) | 1 : 400 | Ureisenschwert, Ureisen-Brustpanzer, Ureisenhelm, Ureisen-Beinschienen (je 1 : 1600) |
| **Der Oberste Rabenpriester** | Rabengrund (Boss) | 151 | Selten | 1 : 16 | Eibenstab, Feintuch-Robe, Feintuch-Kapuze (je 1 : 48) |
|  |  |  | Episch | 1 : 64 | Moorweidenstab, Mondtuch-Robe, Mondtuch-Rock (je 1 : 192) |
|  |  |  | Legendär | 1 : 512 | Kernholzstab, Splittertuch-Robe, Splittertuch-Rock (je 1 : 1536) |
|  |  |  | Mythisch (starke Fassung) | 1 : 400 | Weltenbaumstab, Weltentuch-Robe, Weltentuch-Rock, Weltentuch-Kapuze (je 1 : 1600) |
| **Die Sandmutter** | Glutsande (Boss) | 157 | Selten | 1 : 10 | Schwarzeisenspeer, Schwarzeisen-Streitkolben, Schwarzeisendolch (je 1 : 30) |
|  |  |  | Episch | 1 : 40 | Sterneisenspeer, Sterneisen-Streitkolben, Sterneisendolch (je 1 : 120) |
|  |  |  | Legendär | 1 : 400 | Splittereisenspeer, Splittereisen-Streitkolben (je 1 : 800) |
|  |  |  | Mythisch (starke Fassung) | 1 : 400 | Ureisenspeer, Ureisen-Streitkolben, Ureisen-Zweihänder, Ureisendolch (je 1 : 1600) |
| **Die Frostwitwe** | Hochpass (Hüterin) | 171 | Episch | 1 : 20 | Moorweidenstab, Mondtuch-Robe, Mondtuch-Rock, Mondtuch-Kapuze (je 1 : 80) |
|  |  |  | Legendär | 1 : 120 | Kernholzstab, Splittertuch-Robe, Splittertuch-Rock, Splittertuch-Kapuze (je 1 : 480) |
|  |  |  | Mythisch (starke Fassung) | 1 : 400 | Weltenbaumstab, Weltentuch-Robe, Weltentuch-Rock, Weltentuch-Kapuze (je 1 : 1600) |
| **Die Sturmschwinge** | Grauhorn (Hüterin) | 184 | Episch | 1 : 20 | Moorweiden-Langbogen, Moorweiden-Kurzbogen, Moorweiden-Armbrust, Moorleder-Wams (je 1 : 80) |
|  |  |  | Legendär | 1 : 120 | Kernholz-Langbogen, Kernholz-Kurzbogen, Kernholz-Armbrust, Splitterleder-Hose (je 1 : 480) |
|  |  |  | Mythisch (starke Fassung) | 1 : 400 | Weltenbaum-Langbogen, Weltenbaum-Kurzbogen, Weltenbaum-Armbrust, Urleder-Wams (je 1 : 1600) |
| **Grumhold** | Trollhalle (Hüter) | 200 | Episch | 1 : 20 | Sterneisen-Zweihänder, Sterneisen-Streitkolben, Sterneisen-Brustpanzer, Sterneisen-Beinschienen (je 1 : 80) |
|  |  |  | Legendär | 1 : 120 | Splittereisen-Zweihänder, Splittereisen-Streitkolben, Splittereisen-Brustpanzer, Splittereisenhelm (je 1 : 480) |
|  |  |  | Mythisch (starke Fassung) | 1 : 400 | Ureisen-Zweihänder, Ureisen-Streitkolben, Ureisen-Brustpanzer, Ureisen-Beinschienen (je 1 : 1600) |

## Kontrolle: Jeder Gegenstand hat eine Quelle

Alle Waffen und Rüstungen der Seltenheiten Selten bis Mythisch, die heute aus dem Zufallswurf kommen können, haben mindestens eine passende Quelle. **Bewusst ohne Drop** bleiben:
- **Fellhaube** und die Aufwertungen **„mit Fellfutter“** und **„aus Wachtstahl“**: werden hergestellt (Gegnerbeute #180).
- **Rabenschwinge**: hat ihren eigenen festen Drop beim Obersten (1 : 256).
- **Stufe-70-Teile**: weiter nur aus Rissgrube (Waffen) und von den Hütern (Rüstung, eigener Wurf).

| Seltenheit | Gegenstand | Quellen |
|---|---|---|
| Selten | Schwarzeisen-Brustpanzer | Riesenkrabbe, Wiedergänger, Schlickkrebs, Turmwächter, Drakling, Eisgolem, Der Graue Hauptmann |
| Selten | Schwarzeisen-Beinschienen | Steinschlucker, Riesenkrabbe, Deserteur, Schlickkrebs, Kerkermeister, Grabwächter, Bergtroll, Eisgolem |
| Selten | Schwarzeisenhelm | Steinschlucker, Riesenkrabbe, Wiedergänger, Hochlandwidder, Grabwächter, Tjark Sölde, Eisgolem, Der Graue Hauptmann |
| Selten | Schwarzeisenschwert | Strandräuber, Wiedergänger, Deserteur, Karawanenräuber, Der Wrackkapitän, Drakling, Tjark Sölde, Der Graue Hauptmann |
| Selten | Schwarzeisendolch | Strandräuber, Schlickkrebs, Glutskorpion, Karawanenräuber, Der Wrackkapitän, Die Sandmutter |
| Selten | Schwarzeisen-Zweihänder | Deserteur, Hochlandbär, Bergtroll, Tjark Sölde |
| Selten | Schwarzeisen-Streitkolben | Wegelagerer, Steinschlucker, Grabwächter, Bergtroll, Eisgolem, Die Sandmutter |
| Selten | Schwarzeisenspeer | Akoluth des Rabenordens, Glutskorpion, Kerkermeister, Die Sandmutter |
| Selten | Eiben-Langbogen | Wegelagerer, Akoluth des Rabenordens, Splitterreiher, Klippenadler, Federmutter Ravena |
| Selten | Eiben-Kurzbogen | Wegelagerer, Rudelführer, Akoluth des Rabenordens, Karawanenräuber, Klippenadler, Federmutter Ravena, Drakling |
| Selten | Eiben-Armbrust | Strandräuber, Deserteur, Karawanenräuber, Der Wrackkapitän, Turmwächter |
| Selten | Eibenstab | Glutgeist, Turmwächter, Der Oberste Rabenpriester |
| Selten | Hartleder-Wams | Mangrovenlurch, Der Graupelz, Rudelführer, Karawanenräuber, Ockerhyäne, Hochlandwidder, Federmutter Ravena, Hochlandbär, Tundraelch |
| Selten | Hartleder-Hose | Wegelagerer, Mangrovenlurch, Der Graupelz, Deserteur, Steppenwolf, Ockerhyäne, Glutskorpion, Hochlandbär, Frostwolf, Tundraelch |
| Selten | Hartleder-Kapuze | Wegelagerer, Strandräuber, Der Graupelz, Rudelführer, Steppenwolf, Splitterreiher, Hochlandwidder, Federmutter Ravena, Frostwolf |
| Selten | Feintuch-Robe | Akoluth des Rabenordens, Glutgeist, Der Oberste Rabenpriester |
| Selten | Feintuch-Rock | Glutgeist |
| Selten | Feintuch-Kapuze | Mangrovenlurch, Akoluth des Rabenordens, Splitterreiher, Der Oberste Rabenpriester |
| Episch | Sterneisen-Brustpanzer | Turmwächter, Drakling, Bergtroll, Eisgolem, Der Graue Hauptmann, Grumhold |
| Episch | Sterneisen-Beinschienen | Drakling, Tjark Sölde, Eisgolem, Der Graue Hauptmann, Grumhold |
| Episch | Sterneisenhelm | Kerkermeister, Tjark Sölde, Eisgolem, Der Graue Hauptmann |
| Episch | Moorleder-Wams | Der Graupelz, Die Sturmschwinge |
| Episch | Moorleder-Hose | Karawanenräuber |
| Episch | Moorleder-Kapuze | Der Graupelz, Der Wrackkapitän |
| Episch | Mondtuch-Robe | Der Oberste Rabenpriester, Die Frostwitwe |
| Episch | Mondtuch-Rock | Akoluth des Rabenordens, Der Oberste Rabenpriester, Die Frostwitwe |
| Episch | Mondtuch-Kapuze | Die Frostwitwe |
| Episch | Sterneisenschwert | Karawanenräuber, Der Wrackkapitän, Drakling, Der Graue Hauptmann |
| Episch | Sterneisendolch | Karawanenräuber, Die Sandmutter |
| Episch | Sterneisen-Zweihänder | Bergtroll, Tjark Sölde, Grumhold |
| Episch | Sterneisen-Streitkolben | Bergtroll, Die Sandmutter, Grumhold |
| Episch | Sterneisenspeer | Akoluth des Rabenordens, Kerkermeister, Die Sandmutter |
| Episch | Moorweiden-Langbogen | Akoluth des Rabenordens, Die Sturmschwinge |
| Episch | Moorweiden-Kurzbogen | Der Graupelz, Akoluth des Rabenordens, Karawanenräuber, Die Sturmschwinge |
| Episch | Moorweiden-Armbrust | Karawanenräuber, Der Wrackkapitän, Turmwächter, Die Sturmschwinge |
| Episch | Moorweidenstab | Turmwächter, Der Oberste Rabenpriester, Die Frostwitwe |
| Legendär | Splittereisen-Brustpanzer | Turmwächter, Drakling, Eisgolem, Der Graue Hauptmann, Grumhold |
| Legendär | Splittereisen-Beinschienen | Grabwächter, Bergtroll, Der Graue Hauptmann |
| Legendär | Splittereisenhelm | Grabwächter, Turmwächter, Tjark Sölde, Eisgolem, Grumhold |
| Legendär | Splitterleder-Wams | Karawanenräuber, Hochlandwidder, Hochlandbär, Frostwolf, Tundraelch |
| Legendär | Splitterleder-Hose | Ockerhyäne, Hochlandwidder, Karawanenräuber, Hochlandbär, Tundraelch, Die Sturmschwinge |
| Legendär | Splitterleder-Kapuze | Ockerhyäne, Klippenadler, Federmutter Ravena, Frostwolf |
| Legendär | Splittertuch-Robe | Eissplitter-Wächter, Kerkermeister, Der Oberste Rabenpriester, Die Frostwitwe |
| Legendär | Splittertuch-Rock | Glutgeist, Kerkermeister, Der Oberste Rabenpriester, Die Frostwitwe |
| Legendär | Splittertuch-Kapuze | Eissplitter-Wächter, Glutgeist, Die Frostwitwe |
| Legendär | Splittereisenschwert | Karawanenräuber, Der Wrackkapitän, Drakling, Tjark Sölde, Der Graue Hauptmann |
| Legendär | Splittereisendolch | Glutskorpion, Karawanenräuber, Der Wrackkapitän |
| Legendär | Splittereisen-Zweihänder | Hochlandbär, Bergtroll, Tjark Sölde, Grumhold |
| Legendär | Splittereisen-Streitkolben | Grabwächter, Bergtroll, Die Sandmutter, Grumhold |
| Legendär | Splittereisenspeer | Glutskorpion, Kerkermeister, Die Sandmutter |
| Legendär | Kernholz-Langbogen | Karawanenräuber, Klippenadler, Federmutter Ravena, Tundraelch, Die Sturmschwinge |
| Legendär | Kernholz-Kurzbogen | Karawanenräuber, Federmutter Ravena, Die Sturmschwinge |
| Legendär | Kernholz-Armbrust | Der Wrackkapitän, Turmwächter, Die Sturmschwinge |
| Legendär | Kernholzstab | Eissplitter-Wächter, Glutgeist, Der Oberste Rabenpriester, Die Frostwitwe |
| Mythisch | Ureisen-Brustpanzer | Bergtroll, Eisgolem, Der Graue Hauptmann, Grumhold |
| Mythisch | Ureisen-Beinschienen | Eisgolem, Der Graue Hauptmann, Grumhold |
| Mythisch | Ureisenhelm | Eisgolem, Der Graue Hauptmann |
| Mythisch | Urleder-Wams | Tundraelch, Die Sturmschwinge |
| Mythisch | Urleder-Hose | Tundraelch |
| Mythisch | Urleder-Kapuze | Tundraelch |
| Mythisch | Weltentuch-Robe | Der Oberste Rabenpriester, Die Frostwitwe |
| Mythisch | Weltentuch-Rock | Der Oberste Rabenpriester, Die Frostwitwe |
| Mythisch | Weltentuch-Kapuze | Der Oberste Rabenpriester, Die Frostwitwe |
| Mythisch | Ureisenschwert | Der Graue Hauptmann |
| Mythisch | Ureisendolch | Die Sandmutter |
| Mythisch | Ureisen-Zweihänder | Bergtroll, Die Sandmutter, Grumhold |
| Mythisch | Ureisen-Streitkolben | Bergtroll, Die Sandmutter, Grumhold |
| Mythisch | Ureisenspeer | Die Sandmutter |
| Mythisch | Weltenbaum-Langbogen | Die Sturmschwinge |
| Mythisch | Weltenbaum-Kurzbogen | Die Sturmschwinge |
| Mythisch | Weltenbaum-Armbrust | Die Sturmschwinge |
| Mythisch | Weltenbaumstab | Der Oberste Rabenpriester, Die Frostwitwe |

## Offen
- Freigabe der Zuordnung durch den Nutzer; Integration trägt danach ein (`drops` je Gegner statt `@…`).
