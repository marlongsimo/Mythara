#!/usr/bin/env bash
# Riftmere – Spielserver auf einem frischen Ubuntu 24.04 einrichten (OVH, Netcup, Hetzner oder anderer Anbieter).
# Gleicher Inhalt wie hetzner/cloud-init.yaml, nur als Skript. Einmal als root ausführen:
#   DEPLOY_PUBKEY="ssh-ed25519 AAAA... github-deploy" DOMAIN=welt.riftmere.de bash einrichten.sh
# Enthält keine Geheimnisse. Der öffentliche Deploy-Schlüssel ist öffentlich, der private liegt nur in GitHub.
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Bitte als root ausführen (z. B. mit sudo -i oder: sudo DEPLOY_PUBKEY=... bash einrichten.sh)"; exit 1; }
: "${DEPLOY_PUBKEY:?DEPLOY_PUBKEY fehlt (öffentlicher Schlüssel, Zeile beginnt mit ssh-ed25519)}"
DOMAIN="${DOMAIN:-welt.riftmere.de}"
export DEBIAN_FRONTEND=noninteractive
apt-get update && apt-get -y upgrade
apt-get install -y ufw fail2ban curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https unattended-upgrades

id riftmere >/dev/null 2>&1 || useradd --system --shell /usr/sbin/nologin riftmere
id deploy   >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
echo "$DEPLOY_PUBKEY" > /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys; chmod 600 /home/deploy/.ssh/authorized_keys

# Passwort-Login nur abschalten, wenn für root schon ein SSH-Schlüssel hinterlegt ist (sonst sperrt man sich aus)
if [ -s /root/.ssh/authorized_keys ]; then
cat > /etc/ssh/sshd_config.d/10-riftmere.conf <<'X'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
X
else
  echo "HINWEIS: Kein SSH-Schlüssel für root gefunden – Passwort-Login bleibt AN. Später Schlüssel eintragen und PasswordAuthentication no setzen."
fi

cat > /etc/sudoers.d/deploy <<'X'
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart rift@*, /usr/bin/systemctl start rift@*, /usr/bin/systemctl enable rift@*, /usr/bin/systemctl is-active rift@*, /usr/local/bin/rift-env
X
chmod 0440 /etc/sudoers.d/deploy

cat > /usr/local/bin/rift-env <<'X'
#!/usr/bin/env bash
set -eu; W="$1"; [[ "$W" =~ ^[a-z0-9_-]{1,20}$ ]] || { echo "Weltname ungültig"; exit 1; }
umask 077; cat > "/etc/riftmere/$W.env.neu"; chown root:riftmere "/etc/riftmere/$W.env.neu"; chmod 0640 "/etc/riftmere/$W.env.neu"
mv "/etc/riftmere/$W.env.neu" "/etc/riftmere/$W.env"
X
chmod 0755 /usr/local/bin/rift-env

cat > /etc/systemd/system/rift@.service <<'X'
[Unit]
Description=Riftmere Spielserver (Welt %i)
After=network-online.target
Wants=network-online.target
[Service]
User=riftmere
WorkingDirectory=/opt/riftmere/welten/%i
EnvironmentFile=/etc/riftmere/%i.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/node --max-old-space-size=1024 server.js
Restart=always
RestartSec=2
LimitNOFILE=65535
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/riftmere/welten/%i
[Install]
WantedBy=multi-user.target
X

curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' -o /etc/apt/sources.list.d/caddy-stable.list
apt-get update && apt-get install -y caddy

cat > /etc/caddy/Caddyfile <<X
$DOMAIN {
  encode gzip
  handle_path /r1* {
    reverse_proxy 127.0.0.1:8787
  }
  handle_path /admin* {
    reverse_proxy 127.0.0.1:8788
  }
  handle_path /vorschau* {
    reverse_proxy 127.0.0.1:8789
  }
  handle {
    reverse_proxy 127.0.0.1:8787
  }
}
X

mkdir -p /etc/riftmere /opt/riftmere/welten/{riftmere1,admin,vorschau}
chown root:riftmere /etc/riftmere; chmod 0750 /etc/riftmere
chown -R deploy:riftmere /opt/riftmere; chmod -R 0775 /opt/riftmere

# Firewall: nur SSH, HTTP, HTTPS. (Beim Anbieter zusätzlich eine Firewall im Kundenbereich setzen.)
ufw default deny incoming; ufw default allow outgoing
ufw allow 22/tcp; ufw allow 80/tcp; ufw allow 443/tcp
ufw --force enable
systemctl enable --now fail2ban
systemctl restart ssh
systemctl daemon-reload
systemctl enable rift@riftmere1 rift@admin
systemctl restart caddy
echo "Fertig. Als Nächstes: Secrets in GitHub, DNS-Eintrag für $DOMAIN, dann Workflow „Hetzner ausspielen“ (heißt weiter so, ist anbieterunabhängig)."
