#!/usr/bin/env bash
# Aus einem Commit bauen. Keine Arbeitskopie, Zugangsdaten oder importierten Caches übernehmen.
set -euo pipefail
ziel=$(realpath -m "${1:?Zielordner angeben}")
cd "$(git rev-parse --show-toplevel)"
stand=$(git rev-parse HEAD)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export GIT_INDEX_FILE="$tmp/index"
git -c core.sparseCheckout=false read-tree "$stand"
git ls-files -z -- img/objekte3d/stationen_modelle.json godot realtime/{shared,welt,server/src,server/spielschalter.beispiel.json,werkzeug/inhalte_pruefen.mjs,package.json,package-lock.json} hetzner/inhalte | git checkout-index --ignore-skip-worktree-bits --prefix="$tmp/" -z --stdin
unset GIT_INDEX_FILE
git show "$stand:lasttest/attrappe-supabase.cjs" > "$tmp/attrappe.cjs"
cd "$tmp"
printf '%s\n' "$stand" > STAND
mkdir vorschau
mv attrappe.cjs vorschau/
printf 'require("./attrappe.cjs");require("./server-real.js");\n' > vorschau/server.js
(
  cd realtime
  npm ci --include=dev --no-audit --no-fund
  node -e 'require("esbuild").buildSync({entryPoints:["server/src/index.ts"],bundle:true,platform:"node",format:"cjs",target:"node20",outfile:"../vorschau/server-real.js",external:["bufferutil","utf-8-validate"]})'
)
for datei in vorschau/*; do node --check "$datei"; done
mkdir -p "$ziel"
name=Riftmere-Servervorbereitung.tar.gz
tar --exclude=realtime/node_modules -czf "$ziel/$name" STAND vorschau godot realtime hetzner img
cd "$ziel"
sha256sum "$name" > "$name.sha256"
