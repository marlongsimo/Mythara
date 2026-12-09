/*
 * Riftmere – Gleiten im Spieltakt (Abnahme 07.12.: „Laufen sieht abgehackt aus“), client/src/welt/gleiten.ts.
 * Simuliert eine laufende Figur: alle 500 ms (± Netz-Jitter) ein Zustand mit 1 Feld weiter, der Browser zeichnet mit 60 Bildern/s.
 * Vergleicht die alte Regel (genau ein Tick, „läuft“ nur mit Reststrecke) mit der neuen (GLEIT Ticks, LAUF_NACH).
 * Aufruf (im Ordner realtime): node test/takt-gleiten.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-gleiten-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../client/src/welt/gleiten.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { gleiten, laeuftNoch, GLEIT } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };

/** eine Strecke von n Feldern; jitter(i) = Verspätung des i-ten Zustands (ms); neu: neue Regel, sonst die alte */
function lauf(n, jitter, neu, takt = 500) {
  const ankunft = Array.from({ length: n }, (_, i) => (i + 1) * takt + jitter(i)); let x = 0, x0 = 0, zx = 0, t0, i = 0, halt = 0, wechsel = 0, laeuftWar = false, schnell = 0; const tempo = [];
  for (let t = 5; t < (n + 3) * takt; t += 1000 / 60) /* Bilder liegen nicht auf den Ankunftszeiten */ {
    while (i < n && ankunft[i] <= t) { x0 = x; zx = i + 1; t0 = ankunft[i]; i++; } /* die Nachricht kommt zwischen zwei Bildern an (performance.now beim Empfang) */
    const alt = x; if (t0 !== undefined) x = neu ? gleiten(x0, 0, zx, 0, t0, t, takt)[0] : x0 + (zx - x0) * Math.min(1, (t - t0) / takt);
    const laeuft = neu ? laeuftNoch(zx - x, t0, t, takt) : zx - x > 0.03; if (laeuft !== laeuftWar) wechsel++; laeuftWar = laeuft;
    const v = (x - alt) * 60 * takt / 1000; /* Felder je Tick */ if (t > takt && i < n) { if (v < 0.05) halt++; tempo.push(v); if (v > 1.6) schnell++; } }
  return { halt, wechsel, schnell, ende: x, mittel: tempo.reduce((a, b) => a + b, 0) / tempo.length };
}
const ruhig = (i) => (i * 7) % 11, zitter = (i) => [0, 90, 10, 120, 40, 0, 110, 60, 20, 100][i % 10]; /* bis 120 ms später */

console.log("\nGleichmäßige Zustände (alle 500 ms, ± wenige ms)");
{ const a = lauf(12, ruhig, false), b = lauf(12, ruhig, true);
  check(b.halt === 0 && b.wechsel === 2, `neu: kein Halt, Laufbewegung einmal an und einmal aus (Halt ${b.halt}, Wechsel ${b.wechsel})`);
  check(Math.abs(b.mittel - 1) < 0.05 && b.schnell === 0, `neu: gleichmäßig 1 Feld je Tick (Mittel ${b.mittel.toFixed(2)})`);
  check(b.ende === 12, "neu: kommt genau am Ziel an");
  console.log(`    (alt: Halt ${a.halt} Bilder, ${a.wechsel} Wechsel laufen/ruhe)`); }

console.log("\nZustände mit Netz-Jitter (bis 120 ms später)");
{ const a = lauf(30, zitter, false), b = lauf(30, zitter, true);
  check(a.halt > 0 && a.wechsel > 2, `alt: Halte zwischen den Feldern und Neustarts der Laufbewegung (Halt ${a.halt} Bilder, ${a.wechsel} Wechsel) – das Ruckeln`);
  check(b.halt === 0, `neu: kein einziges Bild Stillstand (${b.halt})`);
  check(b.wechsel === 2, `neu: die Laufbewegung startet nicht neu (${b.wechsel} Wechsel)`);
  check(b.schnell === 0, "neu: keine Sprünge (nie über 1,6 Felder je Tick)");
  check(b.ende === 30, "neu: kommt genau am Ziel an"); }

console.log("\nGrenzen");
check(GLEIT > 1 && GLEIT <= 1.3, `Puffer: eine Strecke dauert ${GLEIT} Ticks (Rückstand ${((GLEIT - 1) * 500).toFixed(0)} ms)`);
check(!laeuftNoch(0, 0, 2000, 500), "nach dem Ziel (1,6 Ticks ohne neue Stelle): ruhe");

console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
