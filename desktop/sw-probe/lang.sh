#!/usr/bin/env bash
# lang.sh <hülle>: wartet auf das Ende des 8-Minuten-Dauertests im Service Worker (s=480) und meldet, wie weit er kam
H="$1"; L="$(dirname "$0")/bericht.log"
grep -q "h=$H&schritt=start&sw=fehlt" "$L" 2>/dev/null && { echo "$H: kein Service Worker, Dauertest entfällt"; exit 0; }
for i in $(seq 560); do grep -q "h=$H&schritt=lang&s=480" "$L" 2>/dev/null && break; sleep 1; done
max=$(grep -o "h=$H&schritt=lang&s=[0-9]*" "$L" | grep -o "[0-9]*$" | sort -n | tail -1)
echo "Dauertest $H: Service Worker lief ${max:-0} von 480 Sekunden"
echo "h=$H&schritt=dauertest&erreicht=${max:-0}" >> "$L"
