/* Riftmere – Leder-Look über den Server-Schalter LEDER (Wort des Nutzers 09.12.): Standard an, „aus“ schaltet ab,
   der Server schickt { t: "aussehen", leder } bei jeder Anmeldung. Aufruf (im Ordner realtime): node test/aussehen.test.mjs */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-aussehen-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/aussehen";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const A = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
check(A.lederAn(undefined) === true && A.lederAn("") === true, "ohne Umgebung: Leder-Look an (Standard)");
check(A.lederAn("an") === true && A.lederAn("AN") === true && A.lederAn("quatsch") === true, "LEDER=an (oder Unbekanntes): an");
check(A.lederAn("aus") === false && A.lederAn(" Aus ") === false, "LEDER=aus: abgeschaltet");
const n = A.aussehenNachricht("aus"), m = A.aussehenNachricht(undefined);
check(n.t === "aussehen" && n.leder === false && m.leder === true, "Nachricht { t: \"aussehen\", leder }");
const alt = process.env.LEDER; process.env.LEDER = "aus"; check(A.aussehenNachricht().leder === false, "liest die Umgebung bei jedem Aufruf (Neustart mit LEDER=aus reicht)"); if (alt === undefined) delete process.env.LEDER; else process.env.LEDER = alt;
const src = readFileSync(new URL("../server/src/welt.ts", import.meta.url), "utf8");
check(/senden\(s, \{ t: "etappen"[^\n]*\n\s*senden\(s, aussehenNachricht\(\)\)/.test(src), "der Server schickt sie beim Anmelden (gleich nach den Etappen)");
console.log(f ? `\nAussehen: ${f} FEHLER` : "\nAussehen: alles in Ordnung"); process.exit(f ? 1 : 0);
