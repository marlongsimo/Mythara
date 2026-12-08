/*
 * Riftmere – welche Tests braucht dieser PR? (Stufe 1 „Tests schneller“, 8.12.2026)
 * Eingabe: geänderte Dateien, eine je Zeile, auf stdin.  Ausgabe (für $GITHUB_OUTPUT):  server_nur=…  browser_nur=…  modus=…
 *   leer  = alle Tests dieser Art      „-“ = keine      sonst Namen durch Leerzeichen (für NUR_TESTS in parallel.mjs)
 * Absichtlich grob und sicher: nur drei Fälle sparen etwas, alles andere unter realtime/, supabase/, .github/ ist „alles“.
 *   1. Nichts Getestetes geändert (doku/, fabrik/, app/ …)                 → keine Tests
 *   2. Nur Testdateien geändert (test/<name>.test.mjs|cjs)                → nur diese Tests
 *   3. Nur realtime/client/ (+ Testdateien) geändert                       → alle Browser-Tests + Server-Tests, die „client/“ oder index.html lesen
 * Auf feature/realtime-engine und bei mehr als 300 Dateien oder VOLL=1 läuft immer alles (macht der Workflow, nicht dieses Skript).
 */
import { readFileSync, existsSync } from "node:fs";
const hier = (d) => new URL(d, import.meta.url);
const zeilen = (t) => t.split("\n").map((z) => z.replace(/#.*/, "").trim()).filter(Boolean);
const serverListe = () => { const m = /TESTS=\(([\s\S]*?)^\)/m.exec(readFileSync(hier("./server-tests.sh"), "utf8")); return m ? zeilen(m[1]) : []; };
const browserListe = () => zeilen(readFileSync(hier("./browser-tests.txt"), "utf8"));
const datei = (t) => (existsSync(hier(`./${t}.test.mjs`)) ? `${t}.test.mjs` : `${t}.test.cjs`);

const dateien = zeilen(readFileSync(0, "utf8").replace(/#/g, "_"));
const ausgabe = (modus, s, b) => { console.log(`modus=${modus}\nserver_nur=${s}\nbrowser_nur=${b}`); process.exit(0); };
if (process.env.VOLL === "1" || !dateien.length || dateien.length > 300) ausgabe("voll", "", "");

const GETESTET = /^(realtime|supabase|img|UI|echtzeit|fonts|vendor|\.github)\//;
const nurTests = new Set(); let client = false;
for (const f of dateien) {
  if (!GETESTET.test(f)) continue;                                   // Fall 1: nicht getestet
  const t = /^realtime\/test\/([^/]+)\.test\.(mjs|cjs)$/.exec(f);
  if (t) { nurTests.add(t[1]); continue; }                            // Fall 2
  if (f === "realtime/test/dauer.json") continue;                     // betrifft nur die Verteilung
  if (/^realtime\/client\//.test(f)) { client = true; continue; }     // Fall 3
  ausgabe("voll", "", "");                                            // alles andere: voll
}
const server = serverListe(), browser = browserListe();
let s = server.filter((t) => nurTests.has(t)), b = browser.filter((t) => nurTests.has(t));
if (client) {
  b = browser;
  s = [...new Set([...s, ...server.filter((t) => { try { return /client\/|index\.html/.test(readFileSync(hier(`./${datei(t)}`), "utf8")); } catch { return true; } })])];
}
// ein geänderter Test, der in keiner Liste steht (Hilfsdatei o. ä.): lieber alles
for (const t of nurTests) if (!server.includes(t) && !browser.includes(t)) ausgabe("voll", "", "");
ausgabe(!dateien.some((f) => GETESTET.test(f)) ? "keine" : "auswahl", s.join(" ") || "-", b.join(" ") || "-");
