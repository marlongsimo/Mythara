#!/usr/bin/env bash
# Läuft im Android-Emulator-Schritt: App installieren, Port des Prüf-Servers durchreichen, zweimal starten
set -u
P=$(dirname "$0")
adb install -r app/android/app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8765 tcp:8765
adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true
for lauf in 1 2; do
  adb shell am start -W -n de.riftmere.app/.MainActivity
  bash "$P/warten.sh" android "$lauf" 150 || true
  [ "$lauf" = 1 ] && bash "$P/lang.sh" android
  [ "$lauf" = 2 ] && bash "$P/warten.sh" android-ablage 1 180
  adb shell am force-stop de.riftmere.app; sleep 3
done
exit 0
