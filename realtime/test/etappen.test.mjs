/*
 * Riftmere – Etappen je Welt (shared/etappen.ts, Wunsch des Nutzers 07.12.): jede Stelle einzeln für Riftmere 1 und Riftmere Admin.
 * Läuft mit ETAPPE1_WELTEN=admin (Etappe 1 nur in der Admin-Welt) – so wie für den Gesamttest des Nutzers geplant.
 * Aufruf (im Ordner realtime): node test/etappen.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.ETAPPE1_WELTEN = "admin"; delete process.env.JAGD; delete process.env.SPLITTERNETZ; delete process.env.LAGERSCHEIN; delete process.env.SCHMUCK; delete process.env.REISE_OHNE_PAUSE; delete process.env.GRUENDER;
const datei = join(tmpdir(), `riftmere-etappen-${process.pid}.mjs`);
await build({ stdin: { contents: `export * from "./shared/etappen"; export { splitternetzAn } from "./shared/splitternetz"; export { jagdAn } from "./shared/jagd"; export { lagerscheinAn } from "./shared/lagerschein";
  export { reisePauseMs, reiseKampfGesperrt, REISE_SPERRE_MS } from "./shared/wegstein"; export { MONSTER } from "./shared/config"; export { PLAETZE } from "./shared/gegenstaende"; export { QUESTS } from "./shared/quests";
  export { FUER_DIE_WACHT } from "./shared/quest_jagd"; export { ausbauDa } from "./shared/stadtstufen"; export { etappenAngleichen } from "./client/src/etappenbrowser"; export { ETAPPE1_AN } from "./shared/etappe1";`,
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const E = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const AD = "admin:00000000-0000-0000-0000-00000000a001", R1 = "00000000-0000-0000-0000-00000000c003", keiner = () => false;

console.log("\nZentrale Abfrage");
check(typeof E.ETAPPE1_AN === "boolean" && E.etappenModus(1) === "admin", "Umgebung ETAPPE1_WELTEN=admin → Modus admin (gleich, ob ETAPPE1_AN an oder aus)");
check(E.etappeAn(1, "admin") && !E.etappeAn(1, "beta") && E.etappeIrgendwo(1) && !E.etappeAn(7, "admin"), "etappeAn(1, admin) an, (1, beta) aus; unbekannte Etappe aus");
check(E.etappeFuer(1, AD) && !E.etappeFuer(1, R1) && E.weltVonKennung(AD) === "admin" && E.weltVonKennung(R1) === "beta", "Server: Welt aus der Kennung (admin:<uuid>)");
check(JSON.stringify(E.etappenIn("admin")) === "[1,2]" && JSON.stringify(E.etappenIn("beta")) === "[]", "Nachricht an den Browser: admin [1,2] (Etappe 2 standardmäßig nur Admin-Welt), Riftmere 1 []");
{ const m = E.etappenAusUmgebung({ ETAPPE1_WELTEN: "alle", ETAPPE3_WELTEN: "admin", ETAPPE2_WELTEN: "quatsch" }); check(m[1] === "alle" && m[3] === "admin" && m[2] === "admin", "künftige Etappen hängen sich an (ETAPPE3_WELTEN), Unsinn bleibt beim Standard (Etappe 2: admin)"); }

console.log("\nTeil-Schalter je Welt (Server) – Riftmere 1 aus, Admin an");
for (const [name, fn] of [["Splitternetz", E.splitternetzAn], ["Jagd", E.jagdAn], ["Lagerschein", E.lagerscheinAn]]) check(fn(undefined, "admin") && !fn(undefined, "beta") && fn("an", "beta") && !fn("aus", "admin"), `${name}: Admin an, Riftmere 1 aus; Umgebung an/aus übersteuert für alle Welten`);
check(E.teilAn(1, undefined, "admin") && !E.teilAn(1, undefined, "beta"), "Schmuck und Gründer-Pet (teilAn 1): Admin an, Riftmere 1 aus");
check(E.reisePauseMs(undefined, undefined, "admin") === E.REISE_SPERRE_MS && E.reisePauseMs(undefined, undefined, "beta") > E.REISE_SPERRE_MS && !E.reiseKampfGesperrt(undefined, "admin") && E.reiseKampfGesperrt(undefined, "beta"), "Reise ohne Pause: Admin 3 s und Flucht im Kampf, Riftmere 1 wie bisher");

console.log("\nDaten beim Laden (Drops, Plätze, Quests) – vorhanden, aber je Welt bedingt");
{ const d = (art, g) => (E.MONSTER[art].drops || []).find((x) => x.wurf.some((w) => w.g === g));
  const tz = d("bergtroll", "trollzahn_amulett") || Object.values(E.MONSTER).flatMap((m) => m.drops || []).find((x) => x.wurf.some((w) => w.g === "trollzahn_amulett"));
  check(tz && tz.nur === "etappe1" && d("tjark", "soeldnerring").nur === "etappe1" && d("bandit_spaeher", "amulett_bernstein").nur === "etappe1", "Etappe-1-Schmuck in den Beutetabellen, jeweils mit „nur: etappe1“ (Server: BEDINGUNGEN je Spieler)"); }
check(E.PLAETZE.some((p) => p.id === "hals") && E.QUESTS.some((q) => q.id === E.FUER_DIE_WACHT), "Server: Hals/Ring und „Für die Wacht“ geladen (gesperrt je Spieler: inventar.ts platzOffen, questmotor.ts questsFuer)");

console.log("\nBrowser: eine Welt je Seite (Nachricht etappen)");
E.etappenHierSetzen([]); check(!E.PLAETZE.some((p) => p.id === "hals" || p.id === "ring") && !E.QUESTS.some((q) => q.id === E.FUER_DIE_WACHT) && !E.ausbauDa("etappe1", undefined, keiner) && !E.splitternetzAn() && !E.jagdAn() && !E.lagerscheinAn(), "Riftmere 1 ([]): keine Plätze Hals/Ring, keine Jagd-Quest, keine Etappe-1-Objekte, Splitternetz/Jagd/Lagerschein aus");
E.etappenHierSetzen([1]); check(E.PLAETZE.filter((p) => p.id === "hals" || p.id === "ring").length === 2 && E.QUESTS.filter((q) => q.id === E.FUER_DIE_WACHT).length === 1 && E.ausbauDa("etappe1", undefined, keiner) && E.splitternetzAn() && E.jagdAn() && E.lagerscheinAn(), "Admin ([1]): Hals/Ring, Jagd-Quest, Etappe-1-Objekte, Splitternetz/Jagd/Lagerschein an");
E.etappenHierSetzen([1]); check(E.PLAETZE.filter((p) => p.id === "hals").length === 1 && E.QUESTS.filter((q) => q.id === E.FUER_DIE_WACHT).length === 1, "zweimal dieselbe Nachricht: nichts doppelt");
E.etappenHierSetzen([]); check(!E.PLAETZE.some((p) => p.id === "hals") && !E.ausbauDa("etappe1", undefined, keiner), "zurück auf Riftmere 1: wieder alles weg");

console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
