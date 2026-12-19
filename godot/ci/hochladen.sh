#!/usr/bin/env bash
# Lädt einen Paketstand nach R2 (nur godot/…, nichts Bestehendes überschreiben, Zeiger zuletzt).
# Aufruf: bash ci/hochladen.sh <Ordner mit <plattform>/<version>/…> <plattform> <version>
# Umgebung: R2_ACCOUNT_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, R2_BUCKET (nie in Dateien/Logs ausgeben)
set -euo pipefail
AUS="$1"; PL="$2"; VER="$3"
for v in R2_ACCOUNT_ID AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY R2_BUCKET; do [ -n "${!v:-}" ] || { echo "::error::$v fehlt – kein Upload"; exit 1; }; done
case "${RIFTMERE_KANAL:-standard}" in
  standard) BASIS=godot ;;
  admin-test) BASIS=godot/admin-test ;;
  *) echo "::error::Unbekannter Paketkanal"; exit 1 ;;
esac
[[ "$PL" =~ ^[a-z0-9_-]+$ && "$VER" =~ ^[a-zA-Z0-9_-]+$ ]] || exit 1
EP="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
for f in "$AUS/$PL/$VER"/*.pck; do
  KEY="$BASIS/$PL/$VER/$(basename "$f")"
  case "$KEY" in godot/*) ;; *) echo "::error::Schlüssel außerhalb godot/: $KEY"; exit 1;; esac
  if aws s3api head-object --bucket "$R2_BUCKET" --key "$KEY" --endpoint-url "$EP" > /dev/null 2>&1; then echo "vorhanden, übersprungen: $KEY"; continue; fi
  aws s3 cp "$f" "s3://$R2_BUCKET/$KEY" --endpoint-url "$EP" --only-show-errors --content-type application/octet-stream --cache-control "public, max-age=31536000, immutable"
done
M="$AUS/$PL/$VER/manifest.$PL.$VER.json"
aws s3api head-object --bucket "$R2_BUCKET" --key "$BASIS/$PL/$VER/$(basename "$M")" --endpoint-url "$EP" > /dev/null 2>&1 || \
  aws s3 cp "$M" "s3://$R2_BUCKET/$BASIS/$PL/$VER/$(basename "$M")" --endpoint-url "$EP" --only-show-errors --content-type application/json --cache-control "public, max-age=31536000, immutable"
aws s3 cp "$AUS/$PL/aktuell.json" "s3://$R2_BUCKET/$BASIS/$PL/aktuell.json" --endpoint-url "$EP" --only-show-errors --content-type application/json --cache-control "no-store"
echo "R2: $BASIS/$PL/ → Version $VER"
