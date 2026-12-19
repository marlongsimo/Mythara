#!/usr/bin/env bash
# Schreibt die Adresse der nachladbaren Inhalte (öffentlich, kein Geheimnis) in godot/daten/inhalte_basis.json: {"basis": "<ASSET_BASIS>/godot"}.
# Läuft in allen Bau-Workflows nach dem Datenbau; ohne ASSET_BASIS (Variable fehlt) bleibt das Nachladen in der App aus. Die Datei steht auch im Paket
# „client_daten“ (ci/pakete.json): so kann ein späterer Umzug der Domain per Paket ausgeliefert werden, ohne neuen App-Build (Inhalte.gd liest sie nach dem Einhängen neu).
set -euo pipefail
if [ -n "${ASSET_BASIS:-}" ]; then
  python3 - <<'PYTHON'
import json, os
from urllib.parse import urlsplit
basis = {"basis": os.environ["ASSET_BASIS"].rstrip("/") + "/godot"}
kanal = os.environ.get("RIFTMERE_KANAL", "standard")
if kanal == "admin-test":
    basis["basis"] += "/admin-test"
elif kanal != "standard":
    raise SystemExit("Unbekannter Paketkanal")
url = os.environ.get("INHALTE_MESS_URL")
if url:
    teile = urlsplit(url)
    if (teile.scheme != "https" or not teile.hostname or teile.username is not None
            or teile.query or teile.fragment or teile.path != "/inhalte/messung"):
        raise SystemExit("INHALTE_MESS_URL muss eine öffentliche HTTPS-Adresse mit Pfad /inhalte/messung sein")
    basis["mess_url"] = url
with open("daten/inhalte_basis.json", "w", encoding="utf8") as f:
    json.dump(basis, f)
PYTHON
  echo "Inhalte-Kanal: ${RIFTMERE_KANAL:-standard}"
else
  echo "ASSET_BASIS fehlt – die App lädt keine Inhalte nach"
fi
