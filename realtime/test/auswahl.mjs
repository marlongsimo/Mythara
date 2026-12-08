/*
 * Riftmere – welche Tests braucht dieser Lauf? (CI „Weg 1“, Nutzer 8.12.2026: PR = nur ein schneller Server-Check)
 * Eingabe: geänderte Dateien, eine je Zeile, auf stdin.  Umgebung: VOLL=1 (alle Server-Tests), BROWSER=1 (Browser-Suite mitlaufen lassen).
 * Ausgabe (für $GITHUB_OUTPUT):  modus=…  server_nur=…  browser_nur=…  n=<Teile>  teile=[1,…,n]
 *   server_nur/browser_nur:  leer = alle Tests dieser Art      „-“ = keine      sonst Namen durch Leerzeichen (NUR_TESTS in parallel.mjs)
 * Regeln (grob und sicher):
 *   - Doku, Modelle (.glb – prüft „Modelle“ für sich), Figuren-Fabrik, App, Konzepte …: keine Tests
 *   - nur Testdateien (test/<name>.test.mjs|cjs) geändert: nur diese Tests
 *   - nur realtime/client/ (+ Testdateien): nur Server-Tests, die „client/“ oder index.html lesen
 *   - alles andere unter realtime/, supabase/, .github/, echtzeit/ … : alle Server-Tests
 *   - Browser-Tests laufen nie im PR, nur mit BROWSER=1 (Handstart, nächtlicher Lauf).
 * n: Zahl der Server-Teile nach der Gesamtdauer der gewählten Tests (Ziel etwa 2,5 Minuten Testzeit je Teil, höchstens 8).
 */
import { readFileSync, existsSync } from "node:fs";
const hier = (d) => new URL(d, import.meta.url);
const zeilen = (t) => t.split("\n").map((z) => z.replace(/#.*/, "").trim()).filter(Boolean);
const serverListe = () => { const m = /TESTS=\(([\s\S]*?)^\)/m.exec(readFileSync(hier("./server-tests.sh"), "utf8")); return m ? zeilen(m[1]) : []; };
const browserListe = () => zeilen(readFileSync(hier("./browser-tests.txt"), "utf8"));
const datei = (t) => (existsSync(hier(`./${t}.test.mjs`)) ? `${t}.test.mjs` : `${t}.test.cjs`);
let dauer = {}; try { dauer = JSON.parse(readFileSync(hier("./dauer.json"), "utf8")); } catch { /* ohne */ }
const dauerVon = (t) => Math.max(1, dauer[t] || 30);

const server = serverListe(), browser = browserListe(), mitBrowser = process.env.BROWSER === "1";
const ausgabe = (modus, s, b) => {
  const liste = s === "" ? server : s === "-" ? [] : s.split(" ");
  const summe = liste.reduce((a, t) => a + dauerVon(t), 0), n = liste.length ? Math.min(8, Math.max(1, Math.ceil(summe / 150))) : 1;
  console.log(`modus=${modus}\nserver_nur=${s}\nbrowser_nur=${mitBrowser ? "" : "-"}\nn=${n}\nteile=${JSON.stringify(Array.from({ length: n }, (_, i) => i + 1))}`); process.exit(0); };
const dateien = zeilen(readFileSync(0, "utf8").replace(/#/g, "_"));
if (process.env.VOLL === "1" || !dateien.length || dateien.length > 300) ausgabe("voll", "");

const GETESTET = /^(realtime|supabase|echtzeit|fonts|vendor|UI|\.github|img)\//;
const nurTests = new Set(); let client = false;
for (const f of dateien) {
  if (!GETESTET.test(f) || /\.glb$/.test(f)) continue;               // nichts Getestetes (Modelle prüft der Workflow „Modelle“)
  const t = /^realtime\/test\/([^/]+)\.test\.(mjs|cjs)$/.exec(f);
  if (t) { nurTests.add(t[1]); continue; }
  if (f === "realtime/test/dauer.json") continue;
  if (/^realtime\/client\//.test(f)) { client = true; continue; }
  ausgabe("voll", "");                                               // alles andere: alle Server-Tests
}
let s = server.filter((t) => nurTests.has(t));
if (client) s = [...new Set([...s, ...server.filter((t) => { try { return /client\/|index\.html/.test(readFileSync(hier(`./${datei(t)}`), "utf8")); } catch { return true; } })])];
for (const t of nurTests) if (!server.includes(t) && !browser.includes(t)) ausgabe("voll", "");   // unbekannte Testdatei: lieber alles
ausgabe(nurTests.size || client ? "auswahl" : "keine", s.join(" ") || "-");
