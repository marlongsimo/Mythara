/*
 * Riftmere – Tests gleichzeitig laufen lassen, ohne dass sie sich in die Quere kommen.
 * Jeder Test startet eigene Server auf festen Ports. Dieser Starter liest die Ports aus der Testdatei
 * (listen(…), PORT: "…", localhost:…) und lässt nur Tests gleichzeitig laufen, die keinen Port teilen.
 *
 * Aufruf im Ordner realtime/ (nach node build.mjs):
 *   node test/parallel.mjs                       alle Tests aus test/server-tests.sh, bis zu 6 gleichzeitig
 *   node test/parallel.mjs questbau quest01-welt  nur diese (auch Browser-Tests, .test.mjs oder .test.cjs)
 *   node test/parallel.mjs --browser             alle Browser-Tests aus test/browser-tests.txt
 *   GLEICHZEITIG=3 node test/parallel.mjs        weniger gleichzeitig (schwache Maschine)
 *   SCHARD=2/8 node test/parallel.mjs            nur Teil 2 von 8 (CI-Matrix; nach Dauer verteilt, jeder Teil etwa gleich lang)
 *   DAUER_MERKEN=1 node test/parallel.mjs        Dauern in test/dauer.json festhalten (lange Tests starten zuerst)
 *
 * Wackler (test/wackler.txt): fällt einer davon durch, läuft er genau einmal erneut. Grün im 2. Versuch zählt als grün,
 * steht aber im Bericht als „wackelt“. Rot im 2. Versuch bleibt rot. Übersprungen wird nie etwas.
 * Aufräumen (1.12.): jeder Test läuft in einer eigenen Prozessgruppe; nach dem Ende (und bei Abbruch des Starters) wird die ganze
 * Gruppe beendet – sonst blieben Spielserver verwaist liegen und hielten ihre Ports (so geschehen: inventar-welt rot durch einen alten Server).
 * Vor dem Start eines Tests prüft der Starter dessen Ports; ist einer belegt, wartet er bis zu 20 s und meldet dann klar „Port belegt“.
 */
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const zeilen = (datei) => { try { return readFileSync(new URL(datei, import.meta.url), "utf8").split("\n").map((z) => z.replace(/#.*/, "").trim()).filter(Boolean); } catch { return []; } };
const liste = () => { const t = readFileSync(new URL("./server-tests.sh", import.meta.url), "utf8"); const m = /TESTS=\(([\s\S]*?)^\)/m.exec(t); /* Ende: eine Zeile nur mit „)“ – Klammern in Kommentaren zählen nicht */
  return m[1].split("\n").map((z) => z.replace(/#.*/, "").trim()).filter(Boolean); };
const args = process.argv.slice(2);
let tests = args.includes("--browser") ? zeilen("./browser-tests.txt") : args.length ? args : liste();
/* NUR_TESTS="a b": nur diese Tests (aus der Liste); "-" = keine. Kommt von test/auswahl.mjs (CI, nur in PRs) */
if (process.env.NUR_TESTS) { const nur = new Set(process.env.NUR_TESTS.split(/\s+/).filter(Boolean)); tests = tests.filter((x) => nur.has(x)); }
const WACKLER = new Set(zeilen("./wackler.txt"));
const N = Math.max(1, Number(process.env.GLEICHZEITIG) || 6);
const LOGS = process.env.TEST_LOGS || mkdtempSync(join(tmpdir(), "tests-")); mkdirSync(LOGS, { recursive: true });
const datei = (t) => (existsSync(new URL(`./${t}.test.mjs`, import.meta.url)) ? `${t}.test.mjs` : `${t}.test.cjs`);
const portsVon = (t) => { const q = readFileSync(new URL(`./${datei(t)}`, import.meta.url), "utf8"), p = new Set();
  for (const re of [/listen\((\d{4,5})\)/g, /PORT:\s*"(\d{4,5})"/g, /localhost:(\d{4,5})/g]) for (const m of q.matchAll(re)) p.add(m[1]);
  /* 8765 steht in Server-Tests nur als erlaubte Herkunft (origin) – dort läuft kein Server; nur Browser-Tests öffnen ihn wirklich */
  if (!/listen\(8765\)|8765\)\.listen|route\(\s*["'`]http:\/\/localhost:8765/.test(q)) p.delete("8765"); return p; };
/* Lange Tests zuerst (Dauer vom letzten Lauf, test/dauer.json) – so ist der Lauf am kürzesten */
const DAUER_DATEI = new URL("./dauer.json", import.meta.url); let dauer = {}; try { dauer = JSON.parse(readFileSync(DAUER_DATEI, "utf8")); } catch { /* erster Lauf */ }
const dauerVon = (t) => Math.max(1, dauer[t] || 30);

/* CI-Matrix: SCHARD=i/n – die Tests gierig nach Dauer auf n Teile verteilen (längster zuerst in den kürzesten Teil), dann Teil i nehmen */
if (process.env.SCHARD) { const [i, n] = process.env.SCHARD.split("/").map(Number); if (!(i >= 1 && n >= i)) { console.log("SCHARD muss i/n sein, z. B. 2/8"); process.exit(2); }
  const teile = Array.from({ length: n }, () => ({ s: 0, t: [] }));
  for (const t of [...tests].sort((a, b) => dauerVon(b) - dauerVon(a) || a.localeCompare(b))) { const k = teile.reduce((m, x) => (x.s < m.s ? x : m)); k.s += dauerVon(t); k.t.push(t); }
  tests = teile[i - 1].t; console.log(`Teil ${i}/${n}: ${tests.length} Tests, etwa ${teile[i - 1].s}s`); }

/* Port frei? (kurz selbst lauschen – klappt es nicht, hält ihn noch jemand) */
const portFrei = (p) => new Promise((ok) => { const s = createServer().once("error", () => ok(false)).once("listening", () => s.close(() => ok(true))); s.listen(Number(p), "0.0.0.0"); });
const portsFrei = async (ports) => { for (let v = 0; v < 40; v++) { const belegt = []; for (const p of ports) if (!(await portFrei(p))) belegt.push(p); if (!belegt.length) return []; if (v === 39) return belegt; await new Promise((r) => setTimeout(r, 500)); } return []; };

const gruppen = new Set(); /* PIDs der laufenden Prozessgruppen – bei Abbruch alle beenden */
const gruppeWeg = (pid) => { try { process.kill(-pid, "SIGKILL"); } catch { /* schon weg */ } gruppen.delete(pid); };
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { for (const p of [...gruppen]) gruppeWeg(p); process.exit(130); });
process.on("exit", () => { for (const p of [...gruppen]) gruppeWeg(p); });

const einmal = (x) => new Promise((fertig) => { let aus = "";
  /* Gerätesprache Deutsch: die Oberfläche folgt navigator.language (shared/sprache), die Tests erwarten deutsche Texte */
  const k = spawn(process.execPath, [`test/${datei(x.t)}`], { stdio: ["ignore", "pipe", "pipe"], detached: true, env: { ...process.env, LANGUAGE: process.env.LANGUAGE || "de", POSITION_APP: process.env.POSITION_APP ?? "1" /* die Welt-Tests stellen Spieler per „pos“ an Orte (Position nur vom Server: eigener Test position-server) */ } }); gruppen.add(k.pid);
  k.stdout.on("data", (d) => (aus += d)); k.stderr.on("data", (d) => (aus += d));
  const uhr = setTimeout(() => gruppeWeg(k.pid), 600000);
  k.on("close", (code) => { clearTimeout(uhr); gruppeWeg(k.pid); fertig({ code, aus }); }); });

const offen = tests.map((t) => ({ t, ports: portsVon(t) })).sort((a, b) => dauerVon(b.t) - dauerVon(a.t)), laufend = new Map(), fehler = [], wackelt = [], start = Date.now(), neu = { ...dauer };
const frei = (x) => [...laufend.values()].every((l) => ![...x.ports].some((p) => l.ports.has(p)));
await new Promise((fertig) => {
  const weiter = () => {
    if (!offen.length && !laufend.size) { fertig(); return; }
    while (laufend.size < N) { const i = offen.findIndex(frei); if (i < 0) break; const x = offen.splice(i, 1)[0]; laufend.set(x.t, x);
      (async () => { const s = Date.now(); let r; const belegt = await portsFrei(x.ports);
        if (belegt.length) r = { code: 1, aus: `✗ Port belegt: ${belegt.join(", ")} – ein alter Prozess hält ihn noch (ps/ss prüfen). Test nicht gestartet.\n` };
        else { r = await einmal(x); if (r.code !== 0 && WACKLER.has(x.t)) { const r2 = await einmal(x); if (r2.code === 0) { wackelt.push(x.t); r = { code: 0, aus: r.aus + "\n--- 2. Versuch (Wackler) ---\n" + r2.aus, wackler: true }; } else r = { code: r2.code, aus: r.aus + "\n--- 2. Versuch (Wackler) ---\n" + r2.aus }; } }
        laufend.delete(x.t); writeFileSync(join(LOGS, x.t + ".log"), r.aus);
        const d = ((Date.now() - s) / 1000).toFixed(0).padStart(4); neu[x.t] = Math.round((Date.now() - s) / 1000);
        if (r.code === 0) console.log(`✓ ${x.t.padEnd(24)} ${d}s${r.wackler ? "  (wackelt: 2. Versuch grün)" : ""}`);
        else { console.log(`✗ ${x.t.padEnd(24)} ${d}s`); const zl = r.aus.split("\n"); const rot = zl.filter((z) => z.startsWith("✗")); if (rot.length) console.log("Rote Prüfungen:\n" + rot.join("\n")); console.log(zl.slice(-40).join("\n")); fehler.push(x.t); }
        weiter(); })(); }
  };
  weiter();
});
/* neue Dauern nur auf Wunsch zurückschreiben (sonst ändert jeder Lauf eine Datei im Repo): DAUER_MERKEN=1 node test/parallel.mjs */
if (process.env.DAUER_MERKEN === "1") try { writeFileSync(DAUER_DATEI, JSON.stringify(neu, null, 1) + "\n"); } catch { /* egal */ }
console.log(`Dauer: ${((Date.now() - start) / 1000).toFixed(0)}s · ${tests.length} Tests · ${fehler.length} fehlgeschlagen${wackelt.length ? ` · ${wackelt.length} wackelt (${wackelt.join(" ")})` : ""} · bis zu ${N} gleichzeitig · Logs: ${LOGS}`);
if (fehler.length) { console.log("Fehlgeschlagen: " + fehler.join(" ")); process.exit(1); }
