#!/usr/bin/env bash
# Riftmere – Attrappe von Supabase auf dem Testserver einrichten (nur für die Testwelt „vorschau“, nie für echte Welten).
# Als root: bash server-attrappe-einrichten.sh   – enthält keine Geheimnisse, hört nur auf 127.0.0.1:8961.
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Bitte als root ausführen (sudo -i)"; exit 1; }
install -d -m 755 /opt/riftmere/attrappe
curl -fsSL https://raw.githubusercontent.com/marlongsimo/Mythara/claude/project-thread-gv2v2u/lasttest/attrappe-supabase.mjs -o /opt/riftmere/attrappe/attrappe.mjs
cat > /etc/systemd/system/rift-attrappe.service <<'X'
[Unit]
Description=Riftmere Attrappe von Supabase (nur Lasttest)
After=network.target
[Service]
User=riftmere
ExecStart=/usr/bin/node /opt/riftmere/attrappe/attrappe.mjs
Restart=always
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
[Install]
WantedBy=multi-user.target
X
systemctl daemon-reload && systemctl enable --now rift-attrappe && sleep 1
curl -s -H "Authorization: Bearer tok_bot_000000000001" http://127.0.0.1:8961/auth/v1/user && echo && echo "Attrappe läuft."
