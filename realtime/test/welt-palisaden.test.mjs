/*
 * Riftmere – Palisadenringe sind geschlossen (Nutzer 15./16.12.: Wände, Zäune und Palisaden schließen immer lückenlos, Ein- und Ausgänge bleiben frei).
 * Ruft werkzeug/welt/palisaden_schliessen.py im Probelauf: es darf nichts mehr zu schließen geben (Lücken bis 2,2 m, z. B. an Ecken, fehlende Eckpfosten).
 * Größere Lücken sind Tore und Durchgänge. Aufruf (im Ordner realtime): node test/welt-palisaden.test.mjs
 */
import { spawnSync } from "node:child_process";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const r = spawnSync("python3", ["werkzeug/welt/palisaden_schliessen.py", "--trocken"], { cwd: new URL("..", import.meta.url).pathname, encoding: "utf8" });
const m = /(\d+) Stücke gesetzt; (\d+) freie Enden bleiben/.exec(r.stdout || "");
check(r.status === 0 && m, "Palisaden-Prüfung läuft" + (r.status === 0 ? "" : ": " + (r.stderr || "").slice(0, 200)));
if (m) check(Number(m[1]) === 0, `keine Palisadenlücke unter 2,2 m (zu schließen: ${m[1]}; Tore und Durchgänge: ${m[2]} Enden)` + (Number(m[1]) ? "\n" + r.stdout.split("\n").filter((z) => /palisade/.test(z)).slice(0, 8).join("\n") : ""));
console.log(f ? `\n${f} Fehler` : "\nPalisaden: alles geschlossen"); process.exit(f ? 1 : 0);
