/*
 * Riftmere – Wegstein, Splitternetz und Reise-Schmuck ohne Abklingzeit (Entscheidung des Nutzers 02.12.; Schalter REISE_OHNE_PAUSE, Standard aus):
 *  – Schalter aus (Standard): 2 min wie bisher; an: nur 3 s Sperre gegen doppelte Sprünge beim Zonenwechsel
 *  – WEGSTEIN_PAUSE_MS (nur Tests) gewinnt immer; der Heim-Teleport ist davon nicht betroffen (5 min, server/src/welt.ts TELEPORT_PAUSE_MS)
 *  – Schalter an: auch die Kampfsperre fällt weg („Eine Flucht sollte immer möglich sein.“)
 *  – der Server liest die Pause je Anfrage (Schalter greift ohne neue Logik)
 * Aufruf: node test/reise-pause.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-reisepause-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as W from "./shared/wegstein"; export * as E from "./shared/etappe1";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { W, E } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
check(W.REISE_OHNE_PAUSE === E.ETAPPE1_AN, "Schalter im Code: geht mit ETAPPE1_AN an (Nutzer 03.12.: am 14.12. mit Etappe 1)");
const std = E.ETAPPE1_AN ? 3000 : 120000; /* ohne Umgebung: Standard folgt ETAPPE1_AN (vor dem 14.12. aus, danach an) */
check(W.reisePauseMs() === std && W.reisePauseMs("") === std && W.reisePauseMs("aus") === 120000, "aus: 2 min wie bisher (ohne Umgebung: wie ETAPPE1_AN)");
check(W.reisePauseMs("an") === 3000 && W.REISE_SPERRE_MS === 3000, "an: nur 3 s Sperre");
check(W.reisePauseMs("an", "4000") === 4000 && W.reisePauseMs("aus", "500") === 500, "WEGSTEIN_PAUSE_MS (Tests) gewinnt");
check(W.reiseKampfGesperrt() === !E.ETAPPE1_AN && W.reiseKampfGesperrt("aus") === true && W.reiseKampfGesperrt("an") === false, "Kampfsperre: aus wie heute; an: Flucht immer möglich (Nutzer 02.12.)");
const src = readFileSync(new URL("../server/src/welt.ts", import.meta.url), "utf8");
check((src.match(/\+ wegsteinPause\(s\.nutzer\) - jetzt/g) || []).length === 2, "Wegstein/Splitternetz und Schmuck lesen die Pause je Anfrage (Etappen je Welt: für die Welt des Spielers)");
check(/TELEPORT_PAUSE_MS = Number\(process\.env\.TELEPORT_PAUSE_MS \|\| 5 \* 60 \* 1000\)/.test(src), "Heim-Teleport behält 5 min (Nutzer 02.12.)");
check((src.match(/reiseKampfGesperrt\(process\.env\.REISE_OHNE_PAUSE, weltVonKennung\(s\.nutzer\)\) && kampfPruefer\(s\.nutzer\)/g) || []).length === 2, "Wegstein/Splitternetz und Schmuck (Sicherheit 16.12.) prüfen den Kampf nur mit Schalter aus (je Welt)");
check(/heimKampfRest\(s\.nutzer, jetzt\)/.test(src) && /HEIM_KAMPF_RUHE_MS = Number\(process\.env\.HEIM_KAMPF_RUHE_MS \|\| 15_000\)/.test(src), "Heim-Teleport: immer erst 15 s nach dem Kampf (Nutzer 16.12., unabhängig vom Schalter)");
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
