#!/usr/bin/env bash
# Schreibt die Adresse der nachladbaren Inhalte (öffentlich, kein Geheimnis) in godot/daten/inhalte_basis.json: {"basis": "<ASSET_BASIS>/godot"}.
# Läuft in allen Bau-Workflows nach dem Datenbau; ohne ASSET_BASIS (Variable fehlt) bleibt das Nachladen in der App aus. Die Datei steht auch im Paket
# „client_daten“ (ci/pakete.json): so kann ein späterer Umzug der Domain per Paket ausgeliefert werden, ohne neuen App-Build (Inhalte.gd liest sie nach dem Einhängen neu).
set -euo pipefail
if [ -n "${ASSET_BASIS:-}" ]; then
  echo "{\"basis\": \"${ASSET_BASIS%/}/godot\"}" > daten/inhalte_basis.json
  echo "Inhalte-Basis: ${ASSET_BASIS%/}/godot"
else
  echo "ASSET_BASIS fehlt – die App lädt keine Inhalte nach"
fi
