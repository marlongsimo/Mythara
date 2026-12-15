/*
 * Riftmere – Lager je Lager einstellbar (Auftrag des Nutzers 15.12., Werkstatt): welt/lager.json, je Lager optional „radius“ (Ringabstand der Aufstellung),
 * „wandern“ (Umherstreifen) und „leine“ (Verfolgungsweite); fehlt ein Feld, gilt der Standard. weltzonen.py stellt auf und gibt die Werte je Gegner aus,
 * shared/karten.ts reicht sie (vor den Werten der Region) an die Simulation weiter. Grenzen: radius 1–8, wandern 0–10, leine 6–20.
 * Die Probe läuft mit einer eigenen lager.json und schreibt in eine eigene Datei – shared/weltzonen.ts bleibt unberührt.
 * Aufruf (im Ordner realtime): node test/lager-einstellbar.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { readFileSync, writeFileSync, unlinkSync } from "node:fs"; import { execFileSync } from "node:child_process";
const R = new URL("..", import.meta.url).pathname;
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const L = JSON.parse(readFileSync(join(R, "welt/lager.json"), "utf8"));
const n = (l) => Object.values(l.g).reduce((a, b) => a + b, 0);
/* Probe: ein großes Lager mit eigenen Werten, eines mit Werten außerhalb der Grenzen, eines ohne Angaben */
const reg = L.lager.filter((l) => !l.quest && n(l) >= 7), A = reg[0], B = reg[1], C = reg[2];
const probe = structuredClone(L), pa = probe.lager.find((l) => l.nr === A.nr), pb = probe.lager.find((l) => l.nr === B.nr);
Object.assign(pa, { radius: 5, wandern: 7, leine: 18 }); Object.assign(pb, { radius: 99, wandern: -3, leine: 50 });
const tmp = tmpdir(), lagerDatei = join(tmp, `riftmere-lager-${process.pid}.json`), aus = join(tmp, `riftmere-weltzonen-${process.pid}.ts`);
writeFileSync(lagerDatei, JSON.stringify(probe));
const log = execFileSync("python3", [join(R, "werkzeug/weltzonen.py")], { cwd: R, env: { ...process.env, LAGER_DATEI: lagerDatei, WELTZONEN_AUS: aus }, encoding: "utf8" }); unlinkSync(lagerDatei);
check(/Lager .*radius 99 außerhalb 1–8 – auf 8 gesetzt/.test(log) && /wandern -3 außerhalb 0–10 – auf 0 gesetzt/.test(log) && /leine 50 außerhalb 6–20 – auf 20 gesetzt/.test(log), "Werte außerhalb der Grenzen: auf die Grenze gesetzt, mit Hinweis");
/* das erzeugte weltzonen (Probe) statt des echten in karten.ts und sim.ts */
const datei = join(tmp, `riftmere-lager-einstellbar-${process.pid}.mjs`);
const plugin = { name: "probe", setup(b) { b.onResolve({ filter: /^\.\/weltzonen$/ }, () => ({ path: aus })); } };
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/karte"; export * from "./shared/karten";', resolveDir: R, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error", plugins: [plugin] });
const M = await import(datei); unlinkSync(datei); unlinkSync(aus);
const wx = (l) => M.WELT_X0 + l.x * 2, wy = (l) => M.WELT_Y0 + l.y * 2;
const la = M.KARTEN.welt.lager.filter((l) => l.wandern === 7 && l.leine === 18), lb = M.KARTEN.welt.lager.filter((l) => l.wandern === 0 && l.leine === 20);
check(la.length >= Math.min(n(A), 7) - 2, `Lager ${A.nr} „${A.name}“: ${la.length} von ${n(A)} Gegnern mit wandern 7 und leine 18 (übrige ggf. nicht auf freiem Feld)`);
{ const d = la.map((l) => Math.hypot(wx(l) - A.x, wy(l) - A.y)), weit = Math.max(...d); check(weit > 3 && weit <= 5 * 3 + 1.5, `Aufstellung mit radius 5: Ringe bis ${weit.toFixed(1)} Felder (Standard wäre höchstens 2–3 je Ring)`); }
check(lb.length >= 1 && lb.every((l) => Math.hypot(wx(l) - B.x, wy(l) - B.y) <= 8 * 3 + 1.5), `Lager ${B.nr}: Grenzen greifen (wandern 0, leine 20, radius 8)`);
{ const lc = M.KARTEN.welt.lager.filter((l) => Math.hypot(wx(l) - C.x, wy(l) - C.y) <= 10); check(lc.length >= 1 && lc.every((l) => l.wandern !== 7 && l.leine !== 18), `Lager ${C.nr} ohne Angaben: Werte der Region (wandern ${lc[0] && lc[0].wandern}, leine ${lc[0] && lc[0].leine})`); }
/* in der Simulation: die Gegner tragen die Werte des Lagers (Umherstreifen und Verfolgen, sim.ts lagerWandern/lagerLeine) */
M.setzeKarte(M.KARTEN.welt, M.FEIN); const s = M.Sim.welt(1, undefined, true);
const ga = s.wesen.filter((w) => !w.held && w.lagerWandern === 7 && w.lagerLeine === 18);
check(ga.length === la.length, `Simulation: ${ga.length} Gegner von Lager ${A.nr} streifen 7 und verfolgen 18`);
check(s.wesen.some((w) => !w.held && w.lagerWandern === 0 && w.lagerLeine === 20), "Simulation: Grenzwerte kommen an");
console.log(f ? `\nLager einstellbar: ${f} FEHLER` : "\nLager einstellbar: alles in Ordnung"); process.exit(f ? 1 : 0);
