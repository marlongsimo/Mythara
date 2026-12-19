# Riftmere · Übergabe

Basis ist `feature/realtime-engine` bei `0820a251`. Die sechs Rollen haben zwei Ausbaustufen für die Umstellung
auf konfigurierbare Inhalte und kontrollierte Updates lokal umgesetzt.

| Bereich | Verantwortlich | Stand |
|---|---|---|
| Kampfwerte | kampf | Kampfformeln, 52 Bossangriffe und Darstellung |
| Berufe | fortschritt | 45 Sammelarten, 91 feste Rezeptwerte und Grundwerte für weitere Rezepte |
| Quests | welt | 59 Questdefinitionen mit 377 Schritten |
| Handel | server | Sechs Schalter, Auftragswert und zeitgesteuerte Systemmeldungen |
| Inhaltsupdates | client und qa | HUD, Klangregeln, App-Grenzen, Cache und Paketbau lokal geprüft |
| Integration | Leitung | Weltansicht, Sammelstellenabgleich, Updateplan und gemeinsamer CI-Build |

## Vor einer Freigabe

Inhalte in der Vorschau mit den tatsächlich installierten Builds je Plattform prüfen.
Kein Upload und kein Deployment erfolgt. Die Laufnummern der Plattformen sind unabhängig.
Der zusätzliche Test handwerkteilung meldet auch am Ausgangsstand 16 Felder Abstand
zwischen Werkbank und Schneidertisch im Osthof. Platzierung separat mit der Weltplanung abgleichen.

## Angriffsanimationen

Die dritte Ausbaustufe ergänzt Clipfolgen, Zufallsauswahl, Bossphasen und visuelles Timing.
Die Tabellen sind zunächst leer. Bei neuen Zuordnungen beide Heldenmodelle und die
Mobilvarianten prüfen. Anleitung in `godot/ci/INHALTE.md`. Keine produktiven Modelle geändert.
