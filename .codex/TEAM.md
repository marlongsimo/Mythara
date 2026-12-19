# Riftmere · Übergabe

Basis ist `feature/realtime-engine` bei `0820a251`. Die sechs Rollen haben die erste Umstellung
auf konfigurierbare Inhalte und kontrollierte Updates lokal umgesetzt.

| Bereich | Verantwortlich | Stand |
|---|---|---|
| Kampfwerte | kampf | Fünf Parameter in kampfbalance.json |
| Berufe | fortschritt | Handwerk-Basiswerte in handwerk_balance.json |
| Waldland | welt | Questbuch, Schritttexte und Belohnungen A1–A3 in quest_waldland.json |
| Handel | server | Schalter für neue Anfragen und Marktaufträge |
| Inhaltsupdates | client und qa | App-Grenzen, Cache und Paketbau lokal geprüft |
| Integration | Leitung | Updateplan für PRs und gemeinsamer CI-Build |

## Vor einer Freigabe

Inhalte in der Vorschau mit den tatsächlich installierten Builds je Plattform prüfen.
Kein Upload und kein Deployment erfolgt. Die Laufnummern der Plattformen sind unabhängig.
Der zusätzliche Test handwerkteilung meldet auch am Ausgangsstand 16 Felder Abstand
zwischen Werkbank und Schneidertisch im Osthof. Platzierung separat mit der Weltplanung abgleichen.
