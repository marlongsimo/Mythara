#!/usr/bin/env bash
# Mythara – Arbeitsstände automatisch live stellen (läuft im GitHub-Workflow „Welt live“, alle 15 Minuten und auf Knopfdruck).
#
# 1. Neue Commits der Arbeitszweige (QUELLEN) werden in feature/realtime-engine gemergt. Konflikte nur in erzeugten Dateien
#    (gebautes Spiel, Kampfraster) werden aufgelöst und danach neu erzeugt; ein Konflikt in einer echten Quelldatei bricht ab
#    (der Workflow schlägt fehl, es wird nichts gepusht).
# 2. Danach: Kampfraster neu (werkzeug/weltzonen.py), Typprüfung, Spiel bauen, schnelle Tests – erst wenn alles grün ist, wird gepusht.
#    Der Spielserver läuft auf Hetzner; „Hetzner ausspielen“ baut ihn aus feature/realtime-engine.
# 3. main (die Webseite): Was in feature/realtime-engine unter echtzeit/, img/, UI/ und .github/scripts/ neu oder geändert ist, kommt nach main.
#    Gelöscht wird auf main nur, was in .github/main-loeschen.txt steht (einmalige Freigabe des Nutzers, #157). Das geht ohne Auschecken (nur Git-Objekte).
#
# Lokal ausprobieren ohne zu pushen:  TROCKEN=1 bash .github/scripts/welt-live.sh
set -euo pipefail

ZIEL="feature/realtime-engine"
# Ausgaben (Entscheidung des Nutzers, 28.11.): ohne Angabe wird nichts eingemischt – der Zeitplan baut nur feature neu und bringt es nach main.
# Seit 8.12.: Änderungen gehen per PR direkt auf feature/realtime-engine (siehe CLAUDE.md). Früher: Inhalte sammelten sich auf ausgabe/naechste und kamen auf Knopfdruck (Eingabe „quellen“), Hotfixes über claude/hotfix-<nr>.
QUELLEN="${QUELLEN:-}"
# Zweige mit Änderungen unter diesen Pfaden haben einen Lauf des Workflows „Tests“ (Job „server“) – sie kommen nur mit grünem Lauf
# auf ihrem Kopf-Commit durch (#22). Zweige, die nur Bilder, Modelle oder Doku ändern, brauchen keinen.
GETESTET='^(realtime|supabase)/'
# Ergebnis des Jobs „server“ für einen Commit: success | failure | … | fehlt | laeuft | unbekannt (ohne Token)
testlauf() {
  [ -n "${GH_TOKEN:-}" ] || { echo unbekannt; return; }
  curl -fsS -H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/${GITHUB_REPOSITORY:-marlongsimo/Mythara}/commits/$1/check-runs?check_name=server&per_page=20" 2>/dev/null \
  | python3 -c '
import sys, json
try: l = json.load(sys.stdin).get("check_runs", [])
except Exception: print("unbekannt"); sys.exit()
if not l: print("fehlt"); sys.exit()
l.sort(key=lambda r: r.get("started_at") or "", reverse=True); r = l[0]
print(r.get("conclusion") or "laeuft")' || echo unbekannt
}
# alles direkt unter echtzeit/ schreibt realtime/build.mjs (Seiten mit Versionsstempel, Skripte, Manifest)
ERZEUGT='^(echtzeit/[^/]+|wiki/.*|realtime/shared/weltzonen\.ts|realtime/server/dist/.*|realtime/test/sim\.gebaut\.mjs)$'   # wiki/: realtime/wiki/bauen.mjs (#225)
NAME="marlongsimo"; MAIL="208301081+marlongsimo@users.noreply.github.com"
REPO_URL="${REPO_URL:-https://github.com/${GITHUB_REPOSITORY:-marlongsimo/mythara}.git}"
ARBEIT="${ARBEIT:-$(mktemp -d)}"
pushen() { if [ "${TROCKEN:-0}" = 1 ]; then echo "(trocken) git push origin $1"; else git push origin "$1"; fi; }
# feature pushen; ist feature inzwischen weitergerückt (PR gemergt, während der Lauf baute), neu holen und zusammenführen statt abzubrechen.
# Erzeugte Dateien bleiben bei unserem Bau; ist das Spiel dadurch veraltet, baut der nächste Lauf neu (Bau-Prüfung oben). Höchstens 3 Versuche.
ziel_pushen() {
  local i
  for i in 1 2 3; do
    if [ "${TROCKEN:-0}" = 1 ]; then echo "(trocken) git push origin HEAD:refs/heads/$ZIEL"; return 0; fi
    git push origin "HEAD:refs/heads/$ZIEL" && return 0
    echo "::warning::$ZIEL ist weitergerückt – neu holen und zusammenführen (Versuch $i)"
    git fetch -q --filter=blob:none origin "+refs/heads/$ZIEL:refs/remotes/origin/$ZIEL" || return 1
    if ! git merge -q --no-edit -m "Automatisch: Merge $ZIEL (weitergerückt während des Laufs)" "origin/$ZIEL"; then
      while IFS= read -r f; do
        if [[ "$f" =~ $ERZEUGT ]]; then git checkout -q --ours -- "$f"; git add -- "$f"
        else echo "::error::Konflikt in $f beim Nachziehen von $ZIEL – nichts gepusht"; git merge --abort; return 1; fi
      done < <(git diff --name-only --diff-filter=U)
      git commit -q --no-edit
    fi
  done
  return 1
}

# Cloudflare R2 (Stufe A, Freigabe des Nutzers 02.12.): Download-Pakete (echtzeit/pakete/*.rpk) liegen nur in R2, nicht im Repo und nicht auf main.
# An, sobald die Secrets da sind (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) und die Variablen R2_BUCKET, ASSET_BASIS. Auf R2 wird hier nie gelöscht.
R2_AN=0
if [ -n "${R2_ACCOUNT_ID:-}" ] && [ -n "${AWS_ACCESS_KEY_ID:-}" ] && [ -n "${AWS_SECRET_ACCESS_KEY:-}" ] && [ -n "${R2_BUCKET:-}" ] && [ -n "${ASSET_BASIS:-}" ]; then
  R2_AN=1; export PAKETE=1 ASSET_BASIS DATEN_BASIS="$ASSET_BASIS" AWS_DEFAULT_REGION=auto; aws configure set default.s3.max_concurrent_requests 64 2>/dev/null || true; R2_EP="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"; echo "R2: an ($R2_BUCKET → $ASSET_BASIS)"
else echo "R2: aus (Secrets oder Variablen fehlen) – Download ohne Pakete"; fi
# Alle Pakete, die die Download-Liste von $1 nennt, müssen in R2 liegen: fehlende aus echtzeit/pakete/ hochladen; fehlt eines auch dort, bricht der Lauf ab (nichts nach main).
r2_pakete() {
  [ "$R2_AN" = 1 ] || return 0
  local wollen da f n=0
  wollen="$({ if [ "$1" = WORKTREE ]; then cat echtzeit/download-liste.json; else git show "$1:echtzeit/download-liste.json"; fi; } 2>/dev/null | python3 -c 'import sys,json; d=json.load(sys.stdin); [print(p[0]) for p in d.get("pakete") or []]' || true)"
  [ -n "$wollen" ] || { echo "R2: Liste nennt keine Pakete"; return 0; }
  da="$(aws s3api list-objects-v2 --bucket "$R2_BUCKET" --prefix echtzeit/pakete/ --endpoint-url "$R2_EP" --query 'Contents[].Key' --output text)" || { echo "::error::R2 nicht erreichbar – nichts gepusht"; exit 1; }
  local da_liste; da_liste="$(printf '%s\n' $da)"
  while IFS= read -r f; do
    grep -qxF "$f" <<< "$da_liste" && continue   # Here-String statt Pipe: grep -q beendet früh, printf bekäme SIGPIPE und pipefail meldete „fehlt“ (16.12.)
    [ -f "$f" ] || { echo "::error::R2: Paket $f fehlt (weder in R2 noch gebaut) – nichts gepusht"; exit 1; }
    aws s3 cp "$f" "s3://$R2_BUCKET/$f" --endpoint-url "$R2_EP" --only-show-errors --content-type application/octet-stream --cache-control "public, max-age=31536000, immutable" \
      || { echo "::error::R2: Hochladen von $f fehlgeschlagen – nichts gepusht"; exit 1; }
    n=$((n + 1))
  done <<< "$wollen"
  echo "R2: $(printf '%s\n' "$wollen" | wc -l) Pakete in der Liste, $n neu hochgeladen"
}

# Stufe B1 (Freigabe des Nutzers 02.12.): Modelle und Figurendaten (Muster wie DATEN_MUSTER in werkzeug/download-liste.mjs) zusätzlich in R2.
# Pages behält sie (Rückfall). Welche Fassung in R2 liegt, steht in r2-daten-stand.json (Pfad → Git-Blob); hochgeladen wird nur, was sich geändert hat.
R2_DATEN_MUSTER='^img/figuren-echt3d/.+\.(glb|json|webp)$|^img/objekte3d/.+\.glb$'
r2_daten() {
  [ "$R2_AN" = 1 ] || return 0
  local alt="$ARBEIT/r2-alt.json" neu="$ARBEIT/r2-neu.json" ord="$ARBEIT/r2daten" n
  rm -rf "$ord"; mkdir -p "$ord"
  aws s3 cp "s3://$R2_BUCKET/r2-daten-stand.json" "$alt" --endpoint-url "$R2_EP" --only-show-errors 2>/dev/null || echo '{}' > "$alt"
  # Muster aus der gebauten Download-Liste (datenMuster, Systeme: werkzeug/download-liste.mjs) – so bleiben Spiel und R2 gleich; sonst die feste Vorgabe
  local muster="$R2_DATEN_MUSTER" liste
  liste="$({ if [ "$1" = HEAD ] && [ -f echtzeit/download-liste.json ]; then cat echtzeit/download-liste.json; else git show "$1:echtzeit/download-liste.json"; fi; } 2>/dev/null | python3 -c 'import sys,json; d=json.load(sys.stdin); print("|".join(d.get("datenMuster") or []))' 2>/dev/null || true)"
  [ -n "$liste" ] && muster="$liste"; echo "R2: Muster $muster"
  git ls-tree -r "$1" | python3 -c '
import sys, json, re
muster = re.compile(sys.argv[1]); alt = json.load(open(sys.argv[2])); neu = {}; aendern = []
for z in sys.stdin:
    kopf, pfad = z.rstrip("\n").split("\t", 1); blob = kopf.split()[2]
    if not muster.search(pfad): continue
    neu[pfad] = blob
    if alt.get(pfad) != blob: aendern.append(blob + " " + pfad)
json.dump(neu, open(sys.argv[3], "w"), sort_keys=True); print("\n".join(aendern))' "$muster" "$alt" "$neu" > "$ARBEIT/r2-liste"
  n=$(grep -c . "$ARBEIT/r2-liste" || true)
  if [ "$n" -gt 0 ]; then
    while read -r b f; do mkdir -p "$ord/$(dirname "$f")"; git cat-file blob "$b" > "$ord/$f"; done < "$ARBEIT/r2-liste"
    aws s3 cp "$ord" "s3://$R2_BUCKET/" --recursive --exclude '*' --include "*.glb" --content-type model/gltf-binary --cache-control "public, max-age=300" --endpoint-url "$R2_EP" --only-show-errors \
      || { echo "::error::R2: Hochladen der Spieldaten (.glb) fehlgeschlagen – nichts gepusht"; exit 1; }
    # alles andere (json, webp, png, mp3, bin …): Inhaltsart rät aws nach der Endung
    aws s3 cp "$ord" "s3://$R2_BUCKET/" --recursive --exclude '*.glb' --cache-control "public, max-age=300" --endpoint-url "$R2_EP" --only-show-errors \
      || { echo "::error::R2: Hochladen der Spieldaten fehlgeschlagen – nichts gepusht"; exit 1; }
  fi
  aws s3api head-object --bucket "$R2_BUCKET" --key daten-probe.json --endpoint-url "$R2_EP" >/dev/null 2>&1 || { echo '{}' > "$ARBEIT/daten-probe.json"
    aws s3 cp "$ARBEIT/daten-probe.json" "s3://$R2_BUCKET/daten-probe.json" --content-type application/json --cache-control "public, max-age=300" --endpoint-url "$R2_EP" --only-show-errors || { echo "::error::R2: daten-probe.json"; exit 1; }; }
  aws s3 cp "$neu" "s3://$R2_BUCKET/r2-daten-stand.json" --content-type application/json --cache-control "no-store" --endpoint-url "$R2_EP" --only-show-errors || { echo "::error::R2: r2-daten-stand.json"; exit 1; }
  echo "R2: Spieldaten – $n Dateien neu oder geändert hochgeladen"
}

# Cloudflare Pages (Auftrag des Nutzers 05.12., Projekt „riftmere“): derselbe Stand wie main als Direct Upload, GitHub Pages bleibt als Rückfall.
# Aus, solange CLOUDFLARE_API_TOKEN fehlt. Nicht hochgeladen wird, was über R2 kommt (CF_OHNE) und Repo-Dateien; höchstens 20.000 Dateien, je ≤ 25 MiB.
CF_PROJEKT="${CF_PROJEKT:-riftmere}"
CF_OHNE='^(\.github/|github/|supabase/|doku/|realtime/|fabrik/|echtzeit/(welt|welt3d|musik)/|[^/]+\.md$|render\.yaml$|CNAME$)'
cf_pages() {
  [ -n "${CLOUDFLARE_API_TOKEN:-}" ] && [ -n "${R2_ACCOUNT_ID:-}" ] || { echo "Cloudflare Pages: aus (kein Token)"; return 0; }
  local ord="$ARBEIT/cfpages" n
  rm -rf "$ord"; mkdir -p "$ord"
  git ls-tree -r "$1" | awk -F'\t' '{print $2}' | grep -Ev "$CF_OHNE" > "$ARBEIT/cf-liste"
  n=$(wc -l < "$ARBEIT/cf-liste"); [ "$n" -le 19900 ] || { echo "::warning::Cloudflare Pages: $n Dateien – zu viele, übersprungen"; return 0; }
  git archive "$1" $(cat "$ARBEIT/cf-liste") | tar -x -C "$ord"
  cat > "$ord/_headers" <<'H'
/*
  X-Content-Type-Options: nosniff
/*.html
  Cache-Control: no-cache
/
  Cache-Control: no-cache
/echtzeit/sw.js
  Cache-Control: no-cache
/echtzeit/download-liste.json
  Cache-Control: no-cache
/echtzeit/download-stand.json
  Cache-Control: no-cache
/echtzeit/*.js
  Cache-Control: no-cache
/img/*
  Cache-Control: public, max-age=300
H
  # Ohne 404.html liefert Pages für fehlende Dateien die Startseite mit 200 (SPA) – das Spiel braucht echte 404 (Rückfall von R2 auf die Seite)
  [ -f "$ord/404.html" ] || printf '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Nicht gefunden – Riftmere</title><p>Diese Seite gibt es nicht. <a href="/">Zur Startseite</a></p>\n' > "$ord/404.html"
  # Pages leitet x.html per 308 auf x um – der Service Worker und gespeicherte Links nutzen x.html: intern auf die Seite ohne Endung umschreiben (200)
  ( cd "$ord" && find . -name '*.html' ! -name 'index.html' ! -name '404.html' | sed 's#^\.##' | while read -r h; do printf '%s %s 200\n' "$h" "${h%.html}"; done ) > "$ord/_redirects"
  # Was nur auf R2 liegt (Welt, Musik), aber mit relativem Pfad geladen wird (z. B. schau/): weiter auf R2 (App & Desktop 05.12.)
  for d in welt welt3d musik; do printf '/echtzeit/%s/* %sechtzeit/%s/:splat 302\n' "$d" "${ASSET_BASIS:-https://daten.mythara-dungeon.de/}" "$d"; done >> "$ord/_redirects"
  echo "Cloudflare Pages: $(wc -l < "$ord/_redirects") Umschreibungen für .html"
  export CLOUDFLARE_ACCOUNT_ID="$R2_ACCOUNT_ID"
  npx --yes wrangler@3 pages project list 2>/dev/null | grep -q " $CF_PROJEKT " || npx --yes wrangler@3 pages project create "$CF_PROJEKT" --production-branch main >/dev/null 2>&1 || true
  npx --yes wrangler@3 pages deploy "$ord" --project-name "$CF_PROJEKT" --branch main --commit-dirty=true 2>&1 | tail -3 \
    || echo "::warning::Cloudflare Pages: Hochladen fehlgeschlagen (GitHub Pages bleibt aktuell)"
  echo "Cloudflare Pages: $n Dateien → $CF_PROJEKT"
}

# Spielserver auf dem eigenen Server (welt.riftmere.de) nachziehen (Wunsch des Nutzers 08.12.): Hat sich seit dem laufenden Stand etwas unter
# realtime/server oder realtime/shared geändert, wird der Workflow „Hetzner ausspielen“ angestoßen. Reine Client-Änderungen lösen nichts aus,
# der 15-Minuten-Lauf ändert also meist nichts. Der laufende Stand kommt aus der Gesundheitsabfrage des Servers („stand“ = Commit des letzten Ausspielens).
# Fehler hier brechen die Pipeline nie ab (nur Warnung).
SERVER_PFADE="realtime/server realtime/shared"
SERVER_URL="${SERVER_URL:-https://welt.riftmere.de/r1/}"
server_nachziehen() {  # $1 = Stand, der live sein soll
  [ -n "${GH_TOKEN:-}" ] || { echo "Server: kein Token – nichts angestoßen"; return 0; }
  local ziel live
  ziel="$(git rev-parse "$1" 2>/dev/null)" || return 0
  live="$(curl -fsS --max-time 15 "$SERVER_URL" 2>/dev/null | python3 -c 'import sys,json; print(json.load(sys.stdin).get("stand",""))' 2>/dev/null || true)"
  if [ -z "$live" ]; then echo "::warning::Server: keine Antwort von $SERVER_URL – nichts angestoßen"; return 0; fi
  if [ "${ziel:0:${#live}}" = "$live" ]; then echo "Server: schon auf $live"; return 0; fi
  if full="$(git rev-parse -q --verify "$live^{commit}" 2>/dev/null)" && [ -z "$(git diff --no-renames --name-only "$full" "$ziel" -- $SERVER_PFADE)" ]; then
    echo "Server: läuft $live, keine Server-Änderung bis ${ziel:0:8} – bleibt"; return 0; fi
  echo "Server: läuft $live, neu ist ${ziel:0:8} mit Änderungen am Server – stoße „Hetzner ausspielen“ an"
  if [ "${TROCKEN:-0}" = 1 ]; then echo "(trocken) Hetzner ausspielen $ziel"; return 0; fi
  curl -fsS -X POST -H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/${GITHUB_REPOSITORY:-marlongsimo/Mythara}/actions/workflows/hetzner-ausspielen.yml/dispatches" \
    -d "{\"ref\":\"main\",\"inputs\":{\"quelle\":\"$ziel\",\"welten\":\"riftmere1 admin\"}}" >/dev/null \
    || echo "::warning::Server: „Hetzner ausspielen“ ließ sich nicht anstoßen (Workflow auf main? Recht „actions: write“ im Workflow?)"
}

cd "$ARBEIT"
if [ ! -d repo/.git ]; then git init -q repo; fi
cd repo
git remote remove origin 2>/dev/null || true
if [ -n "${GH_TOKEN:-}" ]; then git remote add origin "https://x-access-token:${GH_TOKEN}@${REPO_URL#https://}"; else git remote add origin "$REPO_URL"; fi
git config user.name "$NAME"; git config user.email "$MAIL"
# nur Commits und Bäume holen (keine Dateiinhalte) – Dateien kommen erst, wenn sie gebraucht werden
git fetch -q --filter=blob:none origin "+refs/heads/$ZIEL:refs/remotes/origin/$ZIEL" "+refs/heads/main:refs/remotes/origin/main"
NEU=()
for q in $QUELLEN; do
  git fetch -q --filter=blob:none origin "+refs/heads/$q:refs/remotes/origin/$q" 2>/dev/null || { echo "Zweig $q gibt es nicht (mehr) – übersprungen"; continue; }
  if git merge-base --is-ancestor "origin/$q" "origin/$ZIEL"; then echo "$q: nichts Neues"; continue; fi
  echo "$q: $(git rev-list --count "origin/$ZIEL..origin/$q") neue Commits"
  if git diff --name-only "origin/$ZIEL...origin/$q" | grep -Eq "$GETESTET"; then
    # jüngster Commit (erste Elternlinie) mit einem Lauf von „Tests“, nach dem unter realtime/ und supabase/ nichts mehr geändert wurde –
    # sein Ergebnis gilt dann für den Kopf (Commits nur in echtzeit/ oder .github/ starten keinen Lauf, Merge-Commits können ihn tragen)
    kopf="$(git rev-parse "origin/$q")"; lauf=fehlt
    for c in $(git rev-list --first-parent --max-count=15 "origin/$q"); do
      git diff --quiet "$c" "origin/$q" -- realtime supabase || break
      l="$(testlauf "$c")"; if [ "$l" != fehlt ]; then kopf="$c"; lauf="$l"; break; fi
    done
    if [ "$lauf" = unbekannt ]; then   # ohne Leserecht auf die Prüfungen (Workflow ohne „checks: read“): wie früher zusammenführen, aber laut sagen
      echo "::warning::$q: Testlauf nicht abfragbar (dem Workflow fehlt „checks: read“) – ohne Prüfung zusammengeführt"
    elif [ "$lauf" != success ] && [ "${OHNE_TESTPRUEFUNG:-0}" != 1 ]; then
      echo "::warning::$q übersprungen: Tests für ${kopf:0:8} sind nicht grün ($lauf) – kommt beim nächsten Lauf mit, sobald sie grün sind"; continue; fi
    echo "$q: Tests für ${kopf:0:8} grün"
  fi
  NEU+=("$q")
done

STAND="origin/$ZIEL"
# Neu bauen auch ohne neue Quellzweige: wurde nach dem letzten Stand von echtzeit/ (gebautes Spiel) etwas an Client, Gemeinsamem, Welt, Wiki-Quellen oder Bauskript
# gemergt (Pull-Requests nach feature/realtime-engine, Regel 8.12.), ist das gebaute Spiel veraltet. Ohne Änderung am Ergebnis gibt es keinen Commit.
BAUEN=0
LETZTER="$(git log -1 --format=%H "origin/$ZIEL" -- echtzeit/spiel.js || true)"
GEAENDERT="$(git diff --name-only "$LETZTER" "origin/$ZIEL" -- realtime/client realtime/shared realtime/welt realtime/wiki realtime/build.mjs realtime/werkzeug || true)"   # werkzeug: weltzonen.py erzeugt shared/weltzonen.ts (16.12.: #553 neu, Server-Bau scheiterte)
echo "Bau-Prüfung: letzter Bau ${LETZTER:0:8}, seither geändert: $(printf '%s' "$GEAENDERT" | grep -c . || true) Dateien"   # (nicht über grep -q: pipefail + SIGPIPE ergäbe „nein“)
if [ -n "$LETZTER" ] && [ -n "$GEAENDERT" ]; then BAUEN=1; echo "Gebautes Spiel ist älter als der Quelltext – wird neu gebaut"; fi
if [ "${#NEU[@]}" -gt 0 ] || [ "$BAUEN" = 1 ]; then
  # Arbeitskopie nur mit dem, was zum Bauen nötig ist (die Figuren-Fabrik mit ihren großen Dateien bleibt außen vor)
  git sparse-checkout set realtime echtzeit img wiki   # img: die Formprüfung der Welt sieht nach, ob die Objektbilder da sind
  git checkout -q -B "$ZIEL" "origin/$ZIEL"
  for q in ${NEU[@]+"${NEU[@]}"}; do
    if ! git merge -q --no-edit -m "Automatisch: Merge $q" "origin/$q"; then
      while IFS= read -r f; do
        if [[ "$f" =~ $ERZEUGT ]]; then git checkout -q --ours -- "$f"; git add -- "$f"
        else echo "::error::Konflikt in $f (Merge von $q) – bitte von Hand zusammenführen"; git merge --abort; exit 1; fi
      done < <(git diff --name-only --diff-filter=U)
      git commit -q --no-edit
    fi
  done
  ( cd realtime
    npm ci --no-audit --no-fund --loglevel=error
    python3 werkzeug/weltzonen.py
    npx tsc --noEmit -p .
    node build.mjs
    node werkzeug/welt/bedienstellen.mjs > /dev/null   # Stationen-Stellen (welt/stationen_orte.json, Werkstatt ohne Node) → welt/bedienstellen.json
    node werkzeug/welt/stationen_verweise.mjs > /dev/null   # welt/stationen_verweise.json: objekte und geloescht nach Löschungen der Werkstatt
    # Gegnerplätze aus den Regeln neu erzeugen (welt/gegnerplaetze.json; Regeln bearbeitet die Werkstatt, 18.12.): keine veraltete Kopie einchecken. ~1 Min, deterministisch.
    # Schlägt der Schritt fehl (z. B. Paket nicht ladbar), bleibt die eingecheckte Datei; der Lauf geht weiter (Warnung statt Abbruch).
    { python3 -c 'import numpy, scipy' 2>/dev/null || python3 -m pip install --quiet --user numpy scipy 2>/dev/null || python3 -m pip install --quiet --break-system-packages numpy scipy; } \
      && python3 werkzeug/welt/gegnerplaetze.py > /dev/null || echo "::warning::gegnerplaetze.py fehlgeschlagen – welt/gegnerplaetze.json bleibt wie eingecheckt"
    node wiki/bauen.mjs ..   # #225: das Wiki aus den Spieldaten (alle Seiten, Suche, wiki/sitemap.xml) – bei jedem Lauf neu
    for t in kreuzwald einzelkampf welt-raster welt-daten; do node "test/$t.test.mjs" > "/tmp/test-$t.log" 2>&1 || { cat "/tmp/test-$t.log"; echo "::error::Test $t fehlgeschlagen – nichts gepusht"; exit 1; }; tail -1 "/tmp/test-$t.log"; done )
  r2_daten HEAD; r2_pakete WORKTREE   # R2 vor feature (Render) und vor main
  git add -A realtime echtzeit wiki
  git diff --cached --quiet || git commit -q -m "Automatisch: Kampfraster und Spiel neu gebaut"
  ziel_pushen || { echo "::error::$ZIEL ließ sich nicht pushen"; exit 1; }
  STAND="HEAD"
fi
server_nachziehen "$STAND" || true

# main: neue und geänderte Dateien aus echtzeit/, img/, UI/ und .github/scripts/ übernehmen – ohne Auschecken.
# .github/scripts (#85): der Workflow läuft von main und liest dieses Skript dort. Dateien unter .github/workflows/ darf das Token der Pipeline nicht ändern (GitHub) – die bleiben Handarbeit.
# Gelöscht wird auf main nur, was in .github/main-loeschen.txt steht (einmalige Freigabe des Nutzers, #157) – nie etwas unter GESCHUETZT.
MAIN_PFADE="echtzeit img UI wiki schau .github/scripts"   # schau: Filmszenen von Figuren (Nutzer 03.12., noindex, nur aus der Wache verlinkt)
# Einzeldateien an der Wurzel von main (Quelle=Ziel), siehe seite/LIESMICH.md: die Startseite (#78) und die Weiterleitungen alter Einstiege
MAIN_DATEIEN="realtime/client/startseite.html=index.html seite/manifest.webmanifest=manifest.webmanifest seite/spiel.html=spiel.html seite/robots.txt=robots.txt seite/sitemap.xml=sitemap.xml seite/bestenliste.html=bestenliste/index.html seite/nutzungsbedingungen.html=nutzungsbedingungen.html seite/datenschutz.html=datenschutz.html seite/weiterleitung.html=echtzeit/index.html seite/weiterleitung.html=echtzeit/anmelden.html seite/weiterleitung.html=echtzeit/willkommen.html seite/weiterleitung.html=echtzeit/held.html"   # Web-Client abgeschaltet (Nutzer 18.12.): die Browser-Spielseiten leiten auf main zur Download-Seite weiter
GESCHUETZT='^(echtzeit/|fonts/|vendor/|supabase/|doku/|realtime/|img/startseite/|img/app/mythara-(180|192|512)|img/app/mythara-maske-512|img/favicon|\.github/|index\.html$|manifest\.webmanifest$|spiel\.html$|CNAME$|robots\.txt$|sitemap\.xml$|nutzungsbedingungen\.html$|datenschutz\.html$|verbindung\.js$|UI/mythara-ui\.css$)'
# Handy-Fassungen (*.mobil.glb, held3d.ts lädt sie bei Grafik „flüssig“ zuerst): liegt auf main eine, die dieser Stand nicht mehr liefert, die volle Fassung aber schon,
# bleibt die alte liegen (hier wird nichts gelöscht) und Handys zeigen das alte Modell (29.11.: alter Held). Nur warnen – Abhilfe: neu bauen (Figuren) oder main-loeschen.txt.
ALT_MOBIL="$(comm -23 <(git ls-tree -r --name-only origin/main -- img | grep '\.mobil\.glb$' | sort) <(git ls-tree -r --name-only "$STAND" -- img | grep '\.mobil\.glb$' | sort) \
  | while IFS= read -r f; do git cat-file -e "$STAND:${f%.mobil.glb}.glb" 2>/dev/null && echo "$f"; done || true)"
if [ -n "$ALT_MOBIL" ]; then
  echo "::warning::$(printf '%s\n' "$ALT_MOBIL" | wc -l) veraltete Handy-Fassungen auf main (der Stand liefert nur noch die volle Fassung) – Handys mit „flüssig“ laden die alte, z. B. $(printf '%s\n' "$ALT_MOBIL" | head -3 | tr '\n' ' ')"
fi
r2_daten "$STAND"
r2_pakete "$STAND"   # erst R2, dann main – sonst zeigt die neue Liste kurz auf fehlende Pakete
export GIT_INDEX_FILE="$ARBEIT/main.index"
git read-tree origin/main
AENDERUNG="$(git diff --no-renames --name-only --diff-filter=AM origin/main "$STAND" -- $MAIN_PFADE)"; n=0
if [ -n "$AENDERUNG" ]; then
  printf '%s\n' "$AENDERUNG" > "$ARBEIT/liste"; n=$(printf '%s\n' "$AENDERUNG" | wc -l)
  git ls-tree -r "$STAND" -- $MAIN_PFADE | python3 -c '
import sys
liste = set(open(sys.argv[1], encoding="utf-8").read().splitlines())
for zeile in sys.stdin:
    if zeile.rstrip("\n").split("\t", 1)[1] in liste: sys.stdout.write(zeile)' "$ARBEIT/liste" | git update-index --index-info
fi
for paar in $MAIN_DATEIEN; do q="${paar%%=*}"; z="${paar#*=}"
  b="$(git rev-parse -q --verify "$STAND:$q" 2>/dev/null)" || continue
  [ "$b" = "$(git ls-files --stage -- "$z" | awk '{print $2}')" ] && continue   # gegen den Index (nicht origin/main): die obige Übernahme aus echtzeit/ kann den Eintrag überschrieben haben (Weiterleitungen, 19.12.)
  git update-index --add --cacheinfo "100644,$b,$z"; n=$((n + 1)); echo "main: $q → $z"
done
weg=0
if git cat-file -e "$STAND:.github/main-loeschen.txt" 2>/dev/null; then
  while IFS= read -r f; do
    case "$f" in ""|\#*) continue;; esac
    if [[ "$f" =~ $GESCHUETZT ]]; then echo "::warning::main-loeschen.txt: $f ist geschützt – bleibt"; continue; fi
    git cat-file -e "origin/main:$f" 2>/dev/null || continue
    git update-index --force-remove -- "$f"; weg=$((weg + 1))
  done < <(git show "$STAND:.github/main-loeschen.txt")
fi
if [ "$(git write-tree)" = "$(git rev-parse "origin/main^{tree}")" ]; then n=0; weg=0; fi   # kein Commit ohne Änderung (die Weiterleitungen überschreiben die Übernahme aus echtzeit/ bei jedem Lauf wieder)
if [ "$n" = 0 ] && [ "$weg" = 0 ]; then unset GIT_INDEX_FILE; echo "main: schon aktuell"; cf_pages origin/main; exit 0; fi
echo "main: $n Dateien neu oder geändert, $weg gelöscht (main-loeschen.txt)"
BAUM="$(git write-tree)"; unset GIT_INDEX_FILE
COMMIT="$(git commit-tree "$BAUM" -p origin/main -m "Automatisch live: Spiel, Welt und Bilder aus $ZIEL ($(git rev-parse --short "$STAND"))$([ "$weg" -gt 0 ] && echo " – $weg Dateien laut main-loeschen.txt entfernt (#157)")")"
pushen "$COMMIT:refs/heads/main"
echo "main aktualisiert: $COMMIT"
cf_pages "$COMMIT"   # Cloudflare Pages: derselbe Stand wie main
