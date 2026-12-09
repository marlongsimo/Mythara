/*
 * Riftmere – Etappe 2: Skilling-Bosse (Kranker Kernbaum, Steinbohrer). Ohne Server-Prozess: Gegner, Phasen, Berufsphase (unverwundbar, bis die Aufgaben
 * mit dem Werkzeug erledigt sind, Schläge nach Berufslevel, Berufs-XP-Ereignis), Beute, Arenen.
 * Aufruf (im Ordner realtime): node test/etappe2-skillingboss.test.mjs
 */
process.env.ETAPPE2_WELTEN = "admin";
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-e2-sb-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/config"; export * from "./shared/karte"; export * from "./shared/karten"; export * from "./shared/kampfwerte"; export { startAusruestung, GEGENSTAENDE } from "./shared/gegenstaende"; export { BOSSE, INSTANZEN } from "./shared/bosse";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { Sim, MONSTER, KARTEN, FEIN, setzeKarte, kampfwerte, NULL_XP, xpFuer, startAusruestung, GEGENSTAENDE, BOSSE, INSTANZEN, ARBEIT_TAKT } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const lauf = (s, sek) => { const ev = []; for (let i = 0; i < sek * 20; i++) { s.schritt(); ev.push(...s.zustand().ev); } return ev; };

console.log("\nDaten");
for (const t of ["kernbaum", "bohrwurm"]) {
  check(MONSTER[t] && MONSTER[t].boss && MONSTER[t].v2 && BOSSE[t] && BOSSE[t].tod === "sicher" && BOSSE[t].phasen.length === 5, `${t}: Boss mit fünf Phasen, Tod sicher`);
  check(MONSTER[t].drops.flatMap((R) => R.wurf.map((w) => w.g)).every((g) => GEGENSTAENDE[g]), `${t}: alle Beute-Gegenstände gibt es`);
  check(MONSTER[t].drops.every((R) => R.wurf.reduce((a, w) => a + w.chance, 0) <= 100.0001), `${t}: je Wurf höchstens 100 %`);
  check(BOSSE[t].phasen.filter((p) => p.aufgaben).length === 2, `${t}: zwei Berufsphasen`);
}
check(MONSTER.kernbaum.v2.abwehr.magie < 0 && MONSTER.bohrwurm.v2.abwehr.fern < 0, "Schwächen: Kernbaum gegen Magie, Steinbohrer gegen Fernkampf");
check(MONSTER.kernbaum.drops.some((R) => R.wurf.some((w) => w.g === "waldgottstab" && Math.abs(w.chance - 100 / 300) < 1e-9)) && MONSTER.bohrwurm.drops.some((R) => R.wurf.some((w) => w.g === "steingolembogen")), "seltene Beute: Waldgottstab und Steingolembogen 1 : 300");
const I = INSTANZEN.filter((d) => d.schalter === "etappe2_arena");
check(I.length === 2 && I.every((d) => d.gegner.length === 1 && d.questStaerke.leben === 1), "zwei Instanzen mit dem Boss in normaler Stärke");

console.log("\nBerufsphase des Kernbaums");
setzeKarte(KARTEN.welt_nordwald, FEIN);
{ const s = Sim.welt(9, undefined, true); s.wesen = s.wesen.filter((w) => w.held); s["karte"].MEHRKAMPF = [[0, 0, 1e5, 1e5]];
  const id = s.beitreten("schildwaechter", 0, { x: 60.5, y: 60.5 }, kampfwerte({ ...NULL_XP, defense: xpFuer(60), lp: xpFuer(70) }, startAusruestung("schwert"), 1)), h = s.nach(id); h.max = h.lp = 1e6; s.eingabe({ t: "auto", an: false }, id);
  const b = s["neu"](false, "kernbaum", 1, { x: 62.5, y: 60.5 }, true, 7); b.lp = b.max = MONSTER.kernbaum.lp; b.zielId = h.id; b.wach = true; b.streifT = 1e9;
  lauf(s, 1); b.lp = Math.floor(b.max * 0.69); lauf(s, 0.5); if (process.env.DBG) console.log("DBG", s.phase, h.tot, h.held, !!b.boss, b.boss && b.boss.aufgaben, Math.hypot(b.x - h.x, b.y - h.y), s.gleich(h, b), b.tot);
  check(b.boss.aufgaben === 3 && s.unangreifbar(b), "bei 70 %: Berufsphase, der Boss ist unverwundbar (3 Aufgaben)");
  const xp = []; let fertig = null, schlaege = 0;
  for (let i = 0; i < 400 && b.boss.aufgaben > 0; i++) { s.eingabe({ t: "arbeit", lv: 1 }, id); const ev = lauf(s, ARBEIT_TAKT + 0.1); for (const e of ev) { if (e.a === "arbeit") { xp.push(e); schlaege++; } if (e.a === "aufgabe" && e.rest === 0) fertig = e; } }
  check(b.boss.aufgaben === 0 && !s.unangreifbar(b) && fertig && fertig.text, `nach den Aufgaben verwundbar (${schlaege} Schläge auf Level 1, Text „${fertig && fertig.text}“)`);
  check(xp.length === schlaege && xp.every((e) => e.besitzer === id && e.beruf === "holzfaellerei" && e.xp === 30), "jeder Schlag meldet Holzfällerei-XP an den Server");
  check(schlaege === 30 || schlaege === 3 * Math.ceil(10 * (1 - 1 / 200)), `Level 1: ${3 * Math.ceil(10 * (1 - 1 / 200))} Schläge erwartet, ${schlaege} gebraucht`);
  // Level 100 braucht weniger
  const b2 = s["neu"](false, "kernbaum", 1, { x: 62.5, y: 61.5 }, true, 8); b2.lp = b2.max = MONSTER.kernbaum.lp; b2.zielId = h.id; b2.wach = true; b2.streifT = 1e9; lauf(s, 1); b2.lp = Math.floor(b2.max * 0.69); lauf(s, 0.5);
  let n2 = 0; for (let i = 0; i < 400 && b2.boss.aufgaben > 0; i++) { s.eingabe({ t: "arbeit", lv: 100 }, id); const ev = lauf(s, ARBEIT_TAKT + 0.1); n2 += ev.filter((e) => e.a === "arbeit").length; }
  check(n2 === 3 * Math.ceil(10 * 0.5) && n2 < schlaege, `Level 100: ${n2} Schläge (weniger als ${schlaege})`);
  // zu weit weg: kein Schlag
  const b3 = s["neu"](false, "kernbaum", 1, { x: 100.5, y: 100.5 }, true, 9); b3.lp = b3.max = MONSTER.kernbaum.lp; b3.zielId = 0; b3.wach = false; b3.boss = { phase: 1, angriffe: 0, t: 0, heil: {}, aufgaben: 3, aufSchlag: 0 };
  s.eingabe({ t: "arbeit", lv: 50 }, id); const ev3 = lauf(s, 0.2); check(!ev3.some((e) => e.a === "arbeit"), "zu weit vom Boss: kein Schlag"); }
console.log(f ? `\nSkilling-Bosse: ${f} FEHLER` : "\nSkilling-Bosse: alles in Ordnung"); process.exit(f ? 1 : 0);
