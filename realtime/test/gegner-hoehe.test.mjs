/*
 * Riftmere – Größe der Gegnermodelle (client/src/welt3d/held3d.ts, Integration 05.12.): bisher galt jedes Modell als ~1,8 hoch (Skalierung (mass || hoehe) / 1,8).
 * Neue Modelle in echter Größe tragen modellHoehe in GEGNER3D – dann ist MONSTER.hoehe (bzw. mass) wirklich die Höhe im Spiel. Ohne Angabe bleibt alles wie bisher.
 * Aufruf: node test/gegner-hoehe.test.mjs
 */
import { readFileSync } from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const s = readFileSync(new URL("../client/src/welt3d/held3d.ts", import.meta.url), "utf8");
const m = /export const gegnerModellHoehe = \(g\?: \{ modellHoehe\?: number \} \| null\): number => (\(.*\));/.exec(s);
check(Boolean(m), "gegnerModellHoehe vorhanden");
const hoehe = m ? new Function("g", "return " + m[1]) : () => NaN, skala = (g, h) => ((g && g.mass) || h) / hoehe(g);
check(hoehe(undefined) === 1.8 && hoehe({}) === 1.8 && hoehe({ modellHoehe: 0 }) === 1.8, "ohne modellHoehe: 1,8 wie bisher");
check(Math.abs(skala({ modellHoehe: 3.22 }, 2.4) * 3.22 - 2.4) < 1e-9, "Tjark (Modell 3,22): steht in MONSTER.hoehe 2,4 im Spiel");
check(Math.abs(skala({ modellHoehe: 2.3, mass: 2.5 }, 2.0) * 2.3 - 2.5) < 1e-9, "mass gewinnt weiter vor hoehe");
check(Math.abs(skala({ datei: "x" }, 1.8) - 1) < 1e-9, "altes Modell (1,8): Skalierung unverändert");
check(/const s = \(\(this\.gegner && this\.gegner\.mass\) \|\| this\.hoehe\) \/ gegnerModellHoehe\(this\.gegner\)/.test(s), "Held3D.fertigBauen nutzt sie");
check(/modellHoehe\?: number; stile\?/.test(s) && /\/\*\* Höhe des Modells im glb[^*]*\*\/ modellHoehe\?: number;/.test(s), "Feld modellHoehe in GEGNER3D und im Konstruktor");
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
