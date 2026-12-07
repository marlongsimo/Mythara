#!/usr/bin/env bash
# Testkette der Integration (Übergabe 07.12.): bauen → Einzeltests → voller Lauf → push → CI abwarten → [Welt live].
# Aufruf aus einem Worktree des Zweigs (Repo-Wurzel), node_modules vorher verlinken:
#   ln -sfn <anderer-worktree>/realtime/node_modules realtime/node_modules
#   bash doku/uebergabe/integration-kette.sh <ziel-zweig> "<einzeltests>" [live]
# Beispiel Hotfix:   bash doku/uebergabe/integration-kette.sh claude/hotfix-xyz "quest01-ui satzwahl-ui" live
# Beispiel Ausgabe:  bash doku/uebergabe/integration-kette.sh ausgabe/naechste "holz-ui arbeit-ui"
# „live“ nur für Bugfixes oder mit Freigabe des Nutzers. Ohne „live“: nur Tests, Push und CI.
# Keine Geheimnisse: gh nutzt die Anmeldung der Sitzung.
set -u
B="${1:?Ziel-Zweig fehlt}"; EINZEL="${2:-}"; LIVE="${3:-}"; R=marlongsimo/Mythara
LOGS="${TEST_LOGS_DIR:-/tmp/kette-logs}"; mkdir -p "$LOGS"
WURZEL="$(git rev-parse --show-toplevel)"; cd "$WURZEL/realtime"
npx tsc --noEmit -p . && node build.mjs >/dev/null 2>&1 || { echo "Bau ROT"; exit 1; }
[ -n "$EINZEL" ] && TEST_LOGS="$LOGS/einzel" node test/parallel.mjs $EINZEL 2>&1 | tail -2
node test/parallel.mjs > "$LOGS/voll.txt" 2>&1; RC=$?; echo "voll=$RC"; tail -1 "$LOGS/voll.txt"; grep "✗" "$LOGS/voll.txt" | head
cd "$WURZEL" && git checkout -q -- echtzeit   # gebaute Dateien nicht committen (baut die Pipeline)
[ $RC = 0 ] || { echo "ROT voll"; exit 1; }
git push -q origin "HEAD:refs/heads/$B"; SHA=$(git rev-parse HEAD); echo "gepusht $SHA → $B"; sleep 90
# CI: Lauf zum Commit suchen; fehlt er (z. B. Push auf ausgabe/*), von Hand anstoßen. Auf den Sammeljob „server“ warten (nicht „server 1/8“).
id=$(gh api "repos/$R/actions/workflows/tests.yml/runs?head_sha=$SHA&per_page=1" --jq '.workflow_runs[0].id // empty')
[ -z "$id" ] && { gh api -X POST "repos/$R/actions/workflows/tests.yml/dispatches" -f ref="$B"; sleep 60; id=$(gh api "repos/$R/actions/workflows/tests.yml/runs?head_sha=$SHA&per_page=1" --jq '.workflow_runs[0].id'); }
echo "CI-Lauf $id"; until c=$(gh api "repos/$R/actions/runs/$id/jobs" --jq '.jobs[]|select(.name=="server")|.conclusion' 2>/dev/null); [ -n "$c" ] && [ "$c" != null ]; do sleep 30; done
echo "CI server $c"; [ "$c" = success ] || { echo "ROT CI"; exit 1; }
[ "$LIVE" = live ] || exit 0
# Welt live: läuft immer mit dem Skript von claude/welt3d (ref), Quelle = Zweig. Ein laufender Lauf wird abgewartet (concurrency welt-live).
gh api -X POST "repos/$R/actions/workflows/welt-live.yml/dispatches" -f ref=claude/welt3d -f "inputs[quellen]=$B" && echo angestoßen; sleep 25
lid=$(gh api "repos/$R/actions/workflows/welt-live.yml/runs?per_page=1" --jq '.workflow_runs[0].id'); until [ "$(gh api "repos/$R/actions/runs/$lid" --jq .status)" = completed ]; do sleep 30; done
echo "Live-Lauf $lid $(gh api "repos/$R/actions/runs/$lid" --jq .conclusion)"; git fetch -q origin feature/realtime-engine main
git merge-base --is-ancestor "$SHA" origin/feature/realtime-engine && echo "in feature"; git log -1 --format='main %h' origin/main
echo "Bei Änderungen in realtime/server|shared: erst „live“ melden, wenn der Render-Deploy (Dienst mythara-echtzeit) „live“ ist."
