# Umzug des Spielservers zu Hetzner – Anleitung

Stand: 07.12.2026, vorbereitet von der Integration. Umgeschaltet wird erst nach Etappe 1, also zwischen dem 15. und 20.12.
Bis dahin läuft alles weiter auf Render. Render bleibt auch danach eine Woche als Rückfall stehen.

**Ziel:** Ein Server bei Hetzner Cloud. Jede Welt läuft als eigener Node-Prozess auf eigenem Kern:
- `riftmere1`: Riftmere 1, Port 8787, Adresse `wss://welt.riftmere.de/r1`
- `admin`: Riftmere Admin, Port 8788, Adresse `wss://welt.riftmere.de/admin`

Weitere Welten bekommen einen weiteren Port und einen weiteren Pfad.

## 1. Server anlegen (Hetzner Cloud Console)

1. **Projekt** öffnen und auf **Server hinzufügen** klicken.
2. **Standort:** Falkenstein (fsn1) oder Nürnberg (nbg1).
3. **Image:** Ubuntu 24.04.
4. **Typ:** *Regular Performance* → **CPX22** (2 vCPU, 4 GB RAM, Start). Bei Bedarf *Dedicated vCPU* → **CCX13** (2 dedizierte vCPU, 8 GB RAM).
   - Zwei Kerne reichen für Riftmere 1 und Admin.
   - Eine weitere große Welt braucht einen weiteren Kern. Dann in der Console auf CCX23 (4 vCPU) bzw. CPX32 hochstufen, ohne neu zu installieren.
   - Gemessen (`realtime/test/last.mjs`): 100 Spieler brauchen nach Hotfix #244 etwa einen halben Kern. Für 250 je Welt sollte ein Kern reichen. Vor dem Umzug messe ich das noch einmal mit 250 Spielern.
5. **Netzwerk:** IPv4 und IPv6 an.
6. **SSH-Schlüssel:** deinen eigenen öffentlichen Schlüssel hinzufügen (für dich als `root`).
7. **Firewall** (empfohlen, zusätzlich zur Firewall im Server): eingehend nur TCP 22, 80 und 443.
8. **Cloud config:** den Inhalt von `hetzner/cloud-init.yaml` einfügen. Vorher **eine** Zeile ersetzen:
   `ssh-ed25519 HIER_DEN_OEFFENTLICHEN_DEPLOY_SCHLUESSEL_EINFUEGEN github-deploy` → den öffentlichen Deploy-Schlüssel aus Schritt 2.
9. **Name:** `riftmere-welt-1`. Dann auf **Kostenpflichtig erstellen** klicken. Der Server ist nach etwa 3 Minuten fertig.
10. Die **IPv4-Adresse** notieren.

## 2. Deploy-Schlüssel und GitHub-Secrets

Auf deinem Rechner einen eigenen Schlüssel nur für GitHub erzeugen, ohne Passwort:
```
ssh-keygen -t ed25519 -N "" -C github-deploy -f riftmere-deploy
```
- `riftmere-deploy.pub` gehört in die Cloud-Config (Schritt 1.8).
- `riftmere-deploy` ist privat und kommt nur in GitHub.

Den Server-Schlüssel abholen, sobald der Server läuft:
```
ssh-keyscan -t ed25519 <IPv4>
```

Im Repo unter **Settings → Secrets and variables → Actions** anlegen:

| Art | Name | Inhalt |
|---|---|---|
| Secret | `HETZNER_HOST` | IPv4 des Servers |
| Secret | `HETZNER_SSH_KEY` | Inhalt von `riftmere-deploy` (privat) |
| Secret | `HETZNER_KNOWN_HOSTS` | Ausgabe von `ssh-keyscan` |
| Secret | `SUPABASE_URL` | `https://jxtxatmydlfemzjeupri.supabase.co` |
| Secret | `SUPABASE_SERVICE_KEY` | der Service-Role-Schlüssel (wie bei Render) |
| Secret | `STAT_SALZ` | derselbe Wert wie bei Render |
| Secret | `UPDATE_SCHLUESSEL` | derselbe Wert wie bei Render |
| Variable (optional) | `GAESTE` | wie bei Render (`an`, `aus` oder leer) |
| Variable (optional) | `HETZNER_DOMAIN` | `welt.riftmere.de` |

Die Werte stehen bei Render unter **mythara-echtzeit → Environment**.
**Niemals** in Dateien, Issues oder den Chat schreiben.

## 3. DNS (Cloudflare, Zone riftmere.de)

1. Einen **A-Record** anlegen: `welt` → IPv4. Dazu einen **AAAA-Record** `welt` → IPv6.
2. **Erst „DNS only“ (grauer Wolke)**, damit Caddy beim ersten Start das Zertifikat von Let's Encrypt bekommt.
3. Prüfen: `https://welt.riftmere.de/r1/` zeigt `{"ok":true,…}`.
4. **Dann den Proxy einschalten (orange Wolke).**
   - Cloudflare leitet WebSockets durch.
   - Die Server-IP bleibt verborgen, und der DDoS-Schutz hilft während der Kampagne.
   - SSL/TLS-Modus der Zone: **Full (strict)**.
   - Cloudflare trennt WebSockets nach 100 s Stille. Der Server sendet alle 25 s ein Ping, das ist also unkritisch.
   - Bei Wartungen von Cloudflare können Verbindungen abreißen. Der Client verbindet sich dann selbst neu.
5. Erneuert Caddy später sein Zertifikat, geht das auch hinter dem Proxy (HTTP-01 über Port 80).

## 4. Erstes Ausspielen

1. **Actions → „Hetzner ausspielen“ → Run workflow**.
2. Quelle: `feature/realtime-engine`. Welten: `riftmere1 admin`.
3. Der Workflow baut den Server, kopiert ihn, schreibt die Umgebung und startet die Dienste. Am Ende prüft er `https://welt.riftmere.de/r1/`.

Hinweis: Ein Workflow lässt sich nur starten, wenn die Datei auch auf dem Standardzweig liegt. Die Integration legt sie beim Umzug dort ab.

## 5. Umschalten des Clients (macht die Integration)

- Heute steht in `realtime/client/src/netz.ts` die Adresse `SPIELSERVER = "wss://mythara-echtzeit.onrender.com"`.
- Mit `?server=wss://welt.riftmere.de/r1` lässt sich Hetzner schon vorher im eigenen Browser testen, ohne Umschalten.

Beim Umzug:
1. `SPIELSERVER` auf `wss://welt.riftmere.de/r1` setzen.
2. Als Rückfall Render dahinter setzen: Der Client probiert zuerst Hetzner und wechselt nach zwei gescheiterten Versuchen zu Render. Das baut Systeme bzw. Oberfläche in `netz.ts`/`welt.ts`.
   **Achtung:** Laufen beide Server gleichzeitig mit Spielern, sind das zwei getrennte Welten. Render dient deshalb nur als Notausgang. Nach einer Woche ohne Bedarf wird Render abgeschaltet.
3. Die Weltenwahl bekommt je Welt eine eigene Adresse (`/r1`, `/admin`).
4. Diese Stellen ebenfalls umstellen:
   - Ausgabe-Workflow (`ausgabe-live.yml`, Prüfung von `/update`)
   - `welt-live.sh`, der nach dem Push auch „Hetzner ausspielen“ anstößt
   - `render.yaml` als Rückfall stehen lassen

## Kosten (Stand 07.12.2026, netto, Preise seit 15.06.2026 stark gestiegen)

- **CPX22** (2 geteilte vCPU, 4 GB): etwa 19,50 €/Monat. Empfohlener Start.
- **CCX13** (2 dedizierte vCPU, 8 GB): etwa 43 €/Monat. CCX23 (4 vCPU): etwa 86 €/Monat.
- Zuschlag IPv4: etwa 0,50 €/Monat.
- Traffic: 20 TB inklusive bei CX/CPX-Tarifen. Bei CCX nicht bestätigt, vor der Bestellung prüfen.
- Die günstigen CX-Tarife (CX23 etwa 5,50 €) waren im Herbst 2026 nicht bestellbar.
- Bedarf: Mit Bandbreiten-Hotfix rund 100–200 kbit/s je Spieler. 100 Spieler mit je 2 h am Tag ergeben weit unter 1 TB im Monat.
- Preise vor der Bestellung noch einmal auf hetzner.com prüfen.

## Offen vor dem Umzug

- Kontoweite Gerätesperre (Migration): Die Sperre liegt im Speicher je Prozess, bei einem Prozess je Welt greift sie sonst nicht mehr zwischen den Welten.
- Rückfall auf Render im Client (nicht gebaut) und alle Stellen mit `mythara-echtzeit.onrender.com` (Anmelde-/Willkommensseiten, Workflows, Update-Skripte, Capacitor-App, Tauri-App, Tests).
- Überwachung (Erreichbarkeit, Fehlermeldungen) und Server-Schnappschüsse.

## Anderer Anbieter (z. B. OVH, Netcup)

Statt Schritt 1.8 (Cloud config) gilt: frisches Ubuntu 24.04 bestellen, per SSH als root anmelden und `server-einrichtung/einrichten.sh` ausführen
(`DEPLOY_PUBKEY="ssh-ed25519 … github-deploy" DOMAIN=welt.riftmere.de bash einrichten.sh`). Alles Weitere (Secrets, DNS, Workflow) ist gleich. Die Secrets heißen weiter `HETZNER_*`.
