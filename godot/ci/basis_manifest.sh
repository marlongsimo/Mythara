#!/usr/bin/env bash
# Baut die Pakete des Standes und bettet ihr Manifest (Name + SHA-256 je Paket) in den App-Build ein:
# res://daten/inhalte_manifest_basis.json. Die App lädt dann nur Pakete nach, deren Prüfsumme davon abweicht.
# Aufruf (im Ordner godot/, nach Daten- und Modellbau und Import): bash ci/basis_manifest.sh <plattform> <ausgabeordner>
# Das Manifest selbst liegt in KEINEM Paket (sonst kreist die Prüfsumme). export_presets.cfg wird gesichert und danach zurückgelegt.
set -euo pipefail
PL="$1"; AUS="${2:-build/basis}"
cp export_presets.cfg export_presets.cfg.sicher
trap 'mv -f export_presets.cfg.sicher export_presets.cfg' EXIT
rm -f daten/inhalte_manifest_basis.json
grenzen=()
if [[ "${RIFTMERE_KANAL:-}" == admin-test ]]; then
  [[ "${GITHUB_RUN_NUMBER:-}" =~ ^[1-9][0-9]*$ ]] || exit 1
  grenzen=(--min-build "$GITHUB_RUN_NUMBER" --max-build "$GITHUB_RUN_NUMBER" --ohne-vergleich)
fi
python3 ci/pakete_bauen.py --plattform "$PL" --godot "${GODOT:-godot}" --aus "$AUS" --lokal ${grenzen[@]+"${grenzen[@]}"}
M=$(ls "$AUS/$PL"/*/manifest.$PL.*.json | head -1)
cp "$M" daten/inhalte_manifest_basis.json
# Build-Nummer der App (Lauf-Nummer, „Build 120“) für die App-Steuerung (/app.json min/empfohlen); GITHUB_RUN_NUMBER setzt GitHub in jedem Schritt
if [ -n "${GITHUB_RUN_NUMBER:-}" ]; then python3 -c "import json,sys;p='daten/inhalte_manifest_basis.json';m=json.load(open(p));m['build']=int(sys.argv[1]);json.dump(m,open(p,'w'))" "$GITHUB_RUN_NUMBER"; fi
echo "Basis-Manifest: $M ($(python3 -c "import json;m=json.load(open('$M'));print(len(m['pakete']),'Pakete',round(sum(p['groesse'] for p in m['pakete'])/1048576,1),'MB, Version',m['version'])"))"
