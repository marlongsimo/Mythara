#!/usr/bin/env bash
# Nur rift@admin. Bestehende Umgebung und alle anderen Welten unangetastet lassen.
set -euo pipefail
[[ "$GITHUB_REF" == refs/heads/codex/riftmere-stufen-1-6 ]]
[[ "$GITHUB_SHA" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$GITHUB_SHA" ]]
[[ "$WELTEN" == admin ]]
ziel="deploy@$HOST"
datei="$RUNNER_TEMP/administration.js"
# Die Serverdatei auf diesen Prozess festlegen, auch bei falsch gesetztem Weltnamen.
{
  echo '"use strict";'
  echo 'if (process.env.PORT !== "8788" || !process.env.SUPABASE_URL?.startsWith("https://") || !process.env.SUPABASE_SERVICE_KEY) throw Error("Admin-Umgebung fehlt");'
  echo 'Object.assign(process.env,{WELT:"admin", WELT_NAME:"admin", GAESTE:"aus", HANDELSKONTOR:"aus", POSITION_APP:"0"});'
  printf 'process.env.RENDER_GIT_COMMIT="%s";\n' "$GITHUB_SHA"
  cat realtime/server/dist/server.js
} >"$datei"
node --check "$datei"
hash=$(sha256sum "$datei" | cut -d' ' -f1)
alt=$(curl -fsS --max-time 10 "https://$DOMAIN/r1/" | jq -er 'select(.ok).stand')
scp -q "$datei" "$ziel:/opt/riftmere/welten/admin/server.$GITHUB_SHA.neu"
ssh -o BatchMode=yes "$ziel" "bash -se -- $GITHUB_SHA $hash" <<'REMOTE'
set -euo pipefail
cd /opt/riftmere/welten/admin
test "$(pwd -P)" = /opt/riftmere/welten/admin
test -f server.js && test ! -L server.js
neu="server.$1.neu"
printf '%s  %s\n' "$2" "$neu" | sha256sum --check
node --check < "$neu"
sudo /usr/bin/systemctl is-active rift@admin
# Keine laufende Sitzung unterbrechen.
node -e 'fetch("http://127.0.0.1:8788/",{signal:AbortSignal.timeout(5000)}).then(r=>r.json()).then(j=>{if(!j.ok||j.spieler!==0||!j.welten.every(w=>w.online===0)||(j.admin_online??0)!==0) throw Error("Adminwelt nicht leer")})'
cp -p server.js "server.vor-$1-$(date +%s).bak"
chmod 644 "$neu"
mv -T "$neu" server.js
sudo /usr/bin/systemctl restart rift@admin
REMOTE
for versuch in {1..20}; do
  if curl -fsS --max-time 5 "https://$DOMAIN/admin/" | jq -e --arg sha "${GITHUB_SHA:0:8}" '.ok and .kampagnen and .admin_isoliert == true and .stand == $sha' >/dev/null; then
    test "$(curl -fsS --max-time 10 "https://$DOMAIN/r1/" | jq -er 'select(.ok).stand')" = "$alt"
    ssh -o BatchMode=yes "$ziel" "sudo /usr/bin/systemctl is-active rift@admin"
    echo "Admin bestätigt ${GITHUB_SHA:0:8}, Riftmere 1 unverändert $alt"
    exit 0
  fi
  sleep 3
done
echo "::error::Admin-Status nicht bestätigt. Kein automatischer Rückfall auf ungeschützten Altstand."
exit 1
