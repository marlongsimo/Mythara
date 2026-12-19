# Riftmere auf Hetzner vorbereiten

## 1. Vorschau ohne echte Spielstände

Die bestehende Ubuntu-24.04-Installation mit Node 22, Caddy, rift@vorschau und eingeschränktem Deploy-Benutzer vorausgesetzt (siehe ../ANLEITUNG.md im Repo). Vor Änderungen den bisherigen Commit, die drei Dateien der Vorschau, die Umgebung und den Schalterstand gesichert aufbewahren. Prüfen, dass 8961 für die lokale Attrappe frei ist.

Erst nach Freigabe auf GitHub unter Actions → Hetzner ausspielen den geprüften Zweig auswählen, als **quelle** die vollständige Commit-ID aus STAND angeben und **welten auf ausschließlich vorschau** stellen. Auf anderen Zweigen kann die Vorgabe zwei echte Welten neu starten. Der Workflow auf diesem Zweig verwendet die Attrappe aus dem gewählten Commit. Der GitHub-Vorabcheck erfasst auch Produktions- und R2-Werte, die der lokale Vorschautest nicht braucht.

```bash
sha256sum -c Riftmere-Servervorbereitung.tar.gz.sha256
mkdir probe && cd probe
tar -xzf ../Riftmere-Servervorbereitung.tar.gz
cat STAND
# Nur auf einem isolierten Testsystem mit geschlossenen externen Ports
cd vorschau
env -i PATH="$PATH" PORT=8789 WELT=vorschau WELT_NAME=vorschau \
  SUPABASE_URL=http://127.0.0.1:8961 SUPABASE_SERVICE_KEY=sb_secret_test node server.js
```

In einem zweiten Terminal mit curl -fsS http://127.0.0.1:8789/ prüfen. Nach einem freigegebenen Vorschau-Deployment muss auch https://welt.riftmere.de/vorschau/ mit ok=true antworten. Die Attrappe akzeptiert nur Bot-Tokens wie `tok_bot_1`. Mit einem Testclient Anmeldung, Kampf, Beute, Quest, Handwerk, Inhaltswechsel und Offline-Rückfall prüfen. Die Attrappe verwirft Schreibzugriffe. Für Wiederanmeldung und Migration eine getrennte persistente Testdatenbank verwenden.

Nie die Vorschau-Dateien in echte Welten kopieren. Keine abgelaufenen Beispielschalter aktivieren. Vor Freigabe echter Welten Spielstände sichern und Wiederherstellung testen. Vor Rückkehr zu einem älteren Server Zeitaufgaben deaktivieren, Schreibzugriffe stoppen und betroffene Inventare sichern. Alte Versionen können die Aufgaben beim Speichern entfernen. Bei Fehlern den gesicherten Stand nur für die betroffene Welt wiederherstellen und erneut prüfen.

## 2. Optionale Inhaltsverwaltung, getrennt vom Spielserver

Nur in einem vertrauenswürdigen Verzeichnis entpacken. Als normaler Benutzer mit Git, Python 3.12, Node 22 und Godot 4.6.2 vorbereiten. Die ausführbare Godot-Datei muss am angegebenen Pfad installiert sein.

```bash
cd probe # vom Verzeichnis des Archivs aus
export GODOT=/usr/local/bin/godot4.6.2
(cd realtime && npm ci --include=dev --no-audit --no-fund)
"$GODOT" --headless --path godot --import
python3 godot/ci/inhalte_admin_test.py
```

Bei Erstinstallation im entpackten Verzeichnis als root ausführen. Für spätere Versionen zuerst Entwürfe sichern, Dienste stoppen und einen neuen Ordner vorbereiten. Das Token bleibt erhalten.

```bash
set -eu
test ! -e /opt/rift-inhalte
install -d -m 755 /opt/rift-inhalte
cp -R godot realtime img STAND /opt/rift-inhalte/
chown -R root:root /opt/rift-inhalte
chmod -R u=rwX,go=rX /opt/rift-inhalte
install -d -m 700 /etc/rift-inhalte
if ! test -e /etc/rift-inhalte/admin.env; then
  (umask 077; token=$(openssl rand -hex 32) && printf 'INHALTE_ADMIN_TOKEN=%s\n' "$token" > /etc/rift-inhalte/admin.env)
fi
install -m 644 hetzner/inhalte/*.service /etc/systemd/system/
systemd-analyze verify /etc/systemd/system/rift-{admin,messung}.service
systemctl daemon-reload
systemctl start rift-admin
systemctl is-active rift-admin
```

Zugriff nur über einen autorisierten SSH-Tunnel mit Portweiterleitung (ssh -N -L 8975:127.0.0.1:8975 BENUTZER@HOST), dann http://127.0.0.1:8975/ öffnen. Das Token separat über den Passwortmanager bereitstellen. Keine öffentliche Route für 8975 einrichten. /admin ist bereits eine Spielwelt. Die Verwaltung exportiert Patches zur Prüfung im Repo. Sie veröffentlicht nichts. Nach erfolgreicher Abnahme optional systemctl enable rift-admin verwenden.

## 3. Messung nur nach Freigabe

Standardmäßig aus. Vorab Einwilligung und Datenschutz prüfen. In /etc/rift-inhalte/messung.env die Zeile STUFE=ios:VERSION:10 mit tatsächlicher Paketversion und freigegebenem Anteil eintragen. Dann rift-messung starten. Nur folgenden Abschnitt in die bestehende HTTPS-Site vor dem allgemeinen Fallback aufnehmen, Caddy-Konfiguration validieren und neu laden. Keine Anfragen protokollieren.

```caddy
handle /inhalte/messung {
    reverse_proxy 127.0.0.1:8976
}
```

Erst nach Abnahme die vollständige HTTPS-Adresse als INHALTE_MESS_URL vor dem nächsten Basis-Build konfigurieren. Die App übernimmt die Adresse ausschließlich aus dem Build. Spätere Änderungen oder das Entfernen der GitHub-Variable wirken nicht auf bereits installierte Apps. Die beiden Dienste haben getrennte private Datenverzeichnisse. Die Verwaltung hat in dieser Konfiguration keinen Zugriff auf die Messwerte. Freiwillige Meldungen lösen keinen automatischen Rollback aus. Die Wache bleibt aus. Details in godot/ci/STUFE6.md und godot/ci/inhalte_messung.md.

Zum Abschalten Mess-URL und Caddy-Route entfernen, danach systemctl disable --now rift-messung rift-admin. Entwürfe und Messdaten bleiben unter /var/lib/rift-admin und /var/lib/rift-messung erhalten.

## Paket erneut erstellen

Im Git-Repository mit Node 22 und npm das Skript hetzner/inhalte/packen.sh /pfad/zum/ziel ausführen. Es verwendet ausschließlich den lokalen HEAD und die gesperrten npm-Abhängigkeiten. Das Archiv enthält Quellcode und ist intern aufzubewahren.
