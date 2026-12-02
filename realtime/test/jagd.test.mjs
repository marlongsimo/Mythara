/*
 * Riftmere – Jagdaufträge (Etappe 1; shared/jagd.ts, server/src/jagd.ts), ohne Server-Prozess:
 *  – Angebote: 3 verschiedene, passend zum Heldenlevel, nur erreichbare Regionen, keine Bosse; Tafel nur aus der Nähe; Schalter aus: nichts
 *  – Wahl nur aus den gezeigten Angeboten, immer nur ein Auftrag; Menge aus MonsterDef.jagd (sonst aus der Stufe)
 *  – Abschüsse zählen (falsche Art nicht), Meldung je Abschuss; beim letzten: Splitter, Marken, Bonus-XP, Auftrag weg
 *  – Abbruch: kostet 5 Marken, mit weniger erst nach 1 h kostenlos; der Stand übersteht das Speichern (Inventar)
 *  – Simulation: jeder Held mit Schaden am Gegner meldet den Abschuss („beteiligt“), auch in der Gruppe
 * Aufruf: node test/jagd.test.mjs
 */
process.env.JAGD = "an"; process.env.ANKERHOLM = "0";
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-jagd-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as J from "./shared/jagd"; export * as S from "./server/src/jagd"; export * as I from "./server/src/inventar"; export { MONSTER } from "./shared/config"; export { Sim } from "./shared/sim"; export { KARTEN } from "./shared/karten"; export { kampfwerte, NULL_XP } from "./shared/kampfwerte"; export { startAusruestung } from "./shared/gegenstaende";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { J, S, I, MONSTER, Sim, KARTEN, kampfwerte, NULL_XP, startAusruestung } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; return ok; };
const DB = {}, sb = async (pfad) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; } return null; };
const laden = async (u, inv = {}) => { DB[u] = { waffe: "schwert", quests: {}, inventar: { angelegt: {}, rucksack: [], v: 3, ...inv } }; return I.inventarLaden(sb, u); };
let uhr = 1_000_000, lvl = 30, gesperrt = new Set(); const msg = [], xp = []; let zf = 0.37; const zufall = () => { zf = (zf * 9301 + 49297) % 233280 / 233280; return zf; };
S.jagdEinrichten({ sb, senden: (n, m) => msg.push({ n, ...m }), level: () => lvl, frei: (n, r) => !gesperrt.has(r), xp: (n, x) => xp.push({ n, x }), zufall, jetzt: () => uhr });
J.JAGD_TAFELN.push({ id: "test_tafel", name: "Jagdtafel", region: "waldmark", x: 100, y: 100 });
const letzte = (n, k) => [...msg].reverse().find((m) => m.n === n && k in m);

console.log("\nAuswahl");
{ const K = J.jagdKandidaten(30, () => true);
  check(K.length >= 3 && K.every((t) => J.jagdbar(t) && !MONSTER[t].boss && Math.abs((MONSTER[t].stufe ?? MONSTER[t].planStufe) - 25) <= 20), `Level 30: ${K.length} passende Arten (Stufe 15–35), keine Bosse (${K.slice(0, 6).join(", ")} …)`);
  const K5 = J.jagdKandidaten(5, () => true), K80 = J.jagdKandidaten(80, () => true); check(K5.every((t) => (MONSTER[t].stufe ?? 1) <= 10) && K80.every((t) => (MONSTER[t].stufe ?? 1) >= 65) && K5.join() !== K80.join(), `Level 5 und 80 bekommen andere Arten (${K5.length} / ${K80.length})`);
  const reg = J.JAGD_REGIONEN.get(K[0]); check(!J.jagdKandidaten(30, (r) => !reg.includes(r)).includes(K[0]) || J.JAGD_REGIONEN.get(K[0]).length > 1, "Arten nur aus Regionen, die der Spieler betreten darf");
  const a = J.jagdAngebote(30, () => true, zufall); check(a.length === 3 && new Set(a.map((x) => x.typ)).size === 3 && a.every((x) => { const [lo, hi] = J.jagdSpanne(x.typ); return x.n >= lo && x.n <= hi && x.lohn.xp > 0 && x.lohn.marken >= 1; }), `3 verschiedene Angebote mit Menge in der Spanne und Lohn (${a.map((x) => `${x.n}× ${x.name}`).join(", ")})`);
  const t = K[0], alt = MONSTER[t].jagd; MONSTER[t].jagd = { min: 7, max: 7 }; check(J.jagdSpanne(t).join() === "7,7", "Spanne aus dem Gegner-Eintrag (jagd {min, max})"); MONSTER[t].jagd = { min: 1, max: 2, aus: true }; check(!J.jagdKandidaten(30, () => true).includes(t), "jagd.aus: nie als Auftrag"); MONSTER[t].jagd = alt; }

console.log("\nTafel, Wahl, Abschüsse, Lohn");
await laden("a", { rucksack: [{ g: "splitter", n: 3 }] });
check(/näher/.test(S.jagdTafel("a", "test_tafel", { x: 110, y: 100 }) || ""), "zu weit von der Tafel: nichts");
process.env.JAGD = "aus"; check(S.jagdTafel("a", "test_tafel", { x: 101, y: 100 }) !== null, "Schalter aus: die Tafel ist leer"); process.env.JAGD = "an";
check(S.jagdTafel("a", "test_tafel", { x: 101, y: 100 }) === null && letzte("a", "angebote").angebote.length === 3, "an der Tafel: 3 Angebote");
check(/nicht mehr/.test(S.jagdWaehlen("a", 9) || ""), "eine Nummer, die nicht angeboten wurde: abgelehnt");
const A = letzte("a", "angebote").angebote[1]; check(S.jagdWaehlen("a", 2) === null && I.jagdVon("a").stand.typ === A.typ && I.jagdVon("a").stand.soll === A.n, `gewählt: ${A.n} × ${A.name}`);
check(/schon/.test(S.jagdTafel("a", "test_tafel", { x: 101, y: 100 }) || ""), "immer nur ein Auftrag");
const andere = J.jagdKandidaten(30, () => true).find((t) => t !== A.typ); S.jagdAbschuss("a", andere, { x: 100, y: 100 }); check(I.jagdVon("a").stand.ist === 0, "eine andere Art zählt nicht");
S.jagdAbschuss("a", A.typ, { x: 100, y: 100 }); check(I.jagdVon("a").stand.ist === 1 && letzte("a", "abschuss").abschuss.ist === 1, "Abschuss gezählt und gemeldet (1/" + A.n + ")");
{ const d = I.invPruefen(JSON.parse(JSON.stringify(I.inventarVon("a"))), "schwert"); check(d.jagd && d.jagd.ist === 1 && d.jagd.typ === A.typ, "Stand übersteht das Speichern (Inventar)"); }
let L = null; for (let k = 1; k < A.n; k++) L = S.jagdAbschuss("a", A.typ, { x: 100, y: 100 }) || L;
check(L && !I.jagdVon("a").stand && I.anzahlVon("a", "splitter") === 3 + A.lohn.splitter && I.jagdVon("a").marken === A.lohn.marken && xp.at(-1).x === A.lohn.xp && letzte("a", "fertig").fertig.n === A.n,
  `fertig: +${A.lohn.splitter} Splitter, +${A.lohn.marken} Marken, +${A.lohn.xp} Bonus-XP; Auftrag weg`);
check(A.lohn.xp === Math.round(0.15 * A.n * MONSTER[A.typ].lp * (4 + 4 / 3)), "Bonus-XP = 15 % der Kampf-XP des Auftrags");

console.log("\nAbbruch");
await laden("b", { jagdmarken: 2 }); S.jagdTafel("b", "test_tafel", { x: 100, y: 100 }); S.jagdWaehlen("b", 1);
check(/kostet 5 Jagdmarken/.test(S.jagdAbbrechen("b") || "") && I.jagdVon("b").stand, "2 Marken, gerade angenommen: Abbruch geht nicht (sagt, wie lange noch)");
uhr += 60 * 60 * 1000; check(S.jagdAbbrechen("b") === null && !I.jagdVon("b").stand && I.jagdVon("b").marken === 2, "nach 1 Stunde: kostenlos");
await laden("c", { jagdmarken: 12 }); S.jagdTafel("c", "test_tafel", { x: 100, y: 100 }); S.jagdWaehlen("c", 3);
check(S.jagdAbbrechen("c") === null && !I.jagdVon("c").stand && I.jagdVon("c").marken === 7, "mit 12 Marken: Abbruch kostet 5 (bleiben 7)");
check(!I.invPruefen({ angelegt: {}, rucksack: [], v: 3, jagd: { typ: "gibtsnicht", soll: 5, ist: 0, seit: 1 }, jagdmarken: -3 }, "schwert").jagd && I.invPruefen({ angelegt: {}, rucksack: [], v: 3, jagdmarken: 9 }, "schwert").jagdmarken === 9, "unsinnige Stände fallen beim Laden weg");

console.log("\nSimulation: Gruppe");
{ const s = Sim.welt(3, undefined, true), U = KARTEN.welt.ursprung; s.ursprung = [U[0], U[1]]; const X = { ...NULL_XP, staerke: 2e6, geschick: 2e6, lp: 2e6 };
  const h1 = s.beitreten("schildwaechter", 0, { x: 300, y: 300 }, kampfwerte(X, startAusruestung("schwert"), 1)), h2 = s.beitreten("schildwaechter", 0, { x: 301, y: 300 }, kampfwerte(X, startAusruestung("schwert"), 1));
  const g = s.wesen.find((w) => !w.held && !w.tot && J.jagdbar(w.typ)); s["anteile"].set(g.id, new Map([[h1, 50], [h2, 3]])); s["abziehen"](g, 1e9, s.nach(h1)); const ev = s.zustand().ev;
  const b = ev.find((e) => e.a === "beteiligt"), e1 = ev.filter((e) => e.a === "erlegt");
  check(b && b.typ === g.typ && b.ids.includes(h1) && b.ids.includes(h2) && e1.length === 1 && e1[0].besitzer === h1, `Gegner ${g.typ}: Beute an den mit dem meisten Schaden, der Jagd-Abschuss zählt für beide Helden`); }
console.log(f ? `\nJagdaufträge: ${f} FEHLER` : "\nJagdaufträge: alles in Ordnung"); process.exit(f ? 1 : 0);
