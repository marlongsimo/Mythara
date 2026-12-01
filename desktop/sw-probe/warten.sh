#!/usr/bin/env bash
# warten.sh <hülle> <anzahl> [sekunden]: wartet, bis bericht.log <anzahl> „fertig“-Zeilen der Hülle enthält
H="$1"; N="$2"; T="${3:-120}"; L="$(dirname "$0")/bericht.log"
for i in $(seq "$T"); do
  n=$(grep -c "h=$H&schritt=fertig" "$L" 2>/dev/null || true); [ "${n:-0}" -ge "$N" ] && exit 0; sleep 1
done
echo "::warning::$H: nach $T s nur ${n:-0} von $N Berichten"; exit 1
