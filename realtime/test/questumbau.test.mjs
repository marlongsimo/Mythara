/*
 * Riftmere – Questumbau nach der Questprüfung (09.12.): die acht echten Zusammenlegungen gegen den Motor aus #307/#309 (QB.aufnehmen, lohnVon, punkteBeiAbschluss).
 * 1. Daten: B behält seine alten Schritte (shared/quest_umbau.ts UMBAU_ALT) in alter Reihenfolge vorn; nimmtAuf nennt die alten Schritte von A vollständig,
 *    in alter Reihenfolge und mit derselben anzahl; jede neue Schritt-ID gibt es in B; A steht nicht mehr in QUESTS; punkte und belohnungAlt stimmen.
 * 2. Umrechnung alter Stände: A fertig, A halb, beide fertig, B fertig und A offen, A fertig und B halb, nichts angefangen.
 * 3. Kein Lohn doppelt: wer A fertig hatte, bekommt B in alter Höhe und nur die Questpunkte von B.
 * Aufruf (im Ordner realtime): node test/questumbau.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os"; import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-questumbau-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { QUESTS } from "./shared/quests"; export * as QB from "./shared/questbau"; export { UMBAU_ALT } from "./shared/quest_umbau";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { QUESTS, QB, UMBAU_ALT } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const roh = (o) => (id) => o[id] || "";

const BS = QUESTS.filter((q) => q.nimmtAuf && q.nimmtAuf.length);
console.log("\n1 · Daten");
check(BS.length === 8 && BS.every((q) => UMBAU_ALT[q.id]), `Acht bleibende Quests mit nimmtAuf (${BS.map((q) => q.id).join(", ")})`);
for (const B of BS) {
  const altB = UMBAU_ALT[B.id], ids = B.schritte.map((s) => s.id);
  check(altB.schritte.every((s, i) => B.schritte[i] && B.schritte[i].id === s.id && (B.schritte[i].anzahl || 0) === (s.anzahl || 0)), `${B.id}: alte Schritte vorn, alte Reihenfolge und Zähler`);
  for (const A of B.nimmtAuf) {
    const altA = UMBAU_ALT[A.id];
    check(!!altA && !QUESTS.some((q) => q.id === A.id), `${A.id}: aufgelöst, alter Stand festgehalten`);
    if (!altA) continue;
    /* alle alten Schritte von A in alter Reihenfolge; danach höchstens „(abgabe)“: die alte Abgabe von A, gesetzt nur wenn A fertig war */
    const echt = A.schritte.filter((s) => s.alt !== "(abgabe)"), ab = A.schritte.filter((s) => s.alt === "(abgabe)");
    check(gleich(echt.map((s) => [s.alt, s.anzahl || 0]), altA.schritte.map((s) => [s.id, s.anzahl || 0])) && A.schritte.indexOf(echt[echt.length - 1]) === echt.length - 1, `${A.id}: nimmtAuf nennt alle alten Schritte in alter Reihenfolge`);
    check(ab.length <= 1 && ab.every((x) => ids.includes(x.neu)), `${A.id}: die alte Abgabe ist ein Schritt in ${B.id} (${ab[0] ? ab[0].neu : "keine eigene – A endet mit B"})`);
    const weg = A.schritte.filter((s) => !ids.includes(s.neu)).map((s) => s.alt);
    if (weg.length) console.log(`    (${A.id}: entfallen: ${weg.join(", ")})`);
    check(A.schritte.filter((s) => ids.includes(s.neu)).every((s) => ids.indexOf(s.neu) >= altB.schritte.length), `${A.id}: neue Schritte hinten in ${B.id}`);
    check(A.schritte.every((s) => !s.anzahl || (B.schritte.find((x) => x.id === s.neu) || {}).anzahl >= s.anzahl), `${A.id}: Zähler in ${B.id} mindestens so groß`);
    check((A.punkte || 0) === altA.punkte, `${A.id}: Questpunkte von A (${A.punkte})`);
  }
  check((B.punkte || 0) === altB.punkte + B.nimmtAuf.reduce((n, A) => n + (A.punkte || 0), 0), `${B.id}: Questpunkte = A + B (${B.punkte})`);
  check(gleich(B.belohnungAlt, altB.belohnung), `${B.id}: belohnungAlt = alter Lohn von B`);
  check(B.schritte.length <= 16, `${B.id}: höchstens 16 Schritte (${B.schritte.length})`);
}

console.log("\n2 · Umrechnung alter Stände");
const altStand = (alt, erledigt) => { let b = 0; alt.schritte.forEach((s, i) => { if (erledigt.includes(s.id)) b |= 1 << i; });
  return QB.stand({ phase: "laeuft", bits: b, z: alt.schritte.filter((s) => s.anzahl).map((s) => (erledigt.includes(s.id) ? s.anzahl : 0)), angeboten: true }); };
const fertigIn = (B, s) => { const l = QB.lage(B, s); return new Set(B.schritte.filter((x, i) => l.bits & (1 << i)).map((x) => x.id)); };
for (const B of BS) {
  const A = B.nimmtAuf[0], altA = UMBAU_ALT[A.id], altB = UMBAU_ALT[B.id]; if (!altA) continue;
  const teilA = A.schritte.map((s) => s.neu).filter((id) => B.schritte.some((x) => x.id === id));
  { const s = QB.aufnehmen(B, "", roh({ [A.id]: "fertig" })), e = fertigIn(B, s);
    check(QB.lage(B, s).phase === "laeuft" && teilA.every((id) => e.has(id)) && e.size === teilA.length, `${B.id}: A fertig → A-Teil gesetzt, Rest offen (${s})`); }
  { const s = QB.aufnehmen(B, "", roh({ [A.id]: altStand(altA, [altA.schritte[0].id]) })), e = fertigIn(B, s);
    check(e.size === 1 && e.has(A.schritte[0].neu), `${B.id}: A halb → genau der erste A-Schritt (${s})`); }
  check(QB.aufnehmen(B, "fertig", roh({ [A.id]: "fertig" })) === "fertig", `${B.id}: beide fertig → fertig`);
  check(QB.aufnehmen(B, "fertig", roh({})) === "fertig", `${B.id}: B fertig, A offen → fertig`);
  { const sB = altStand(altB, [altB.schritte[0].id]), s = QB.aufnehmen(B, sB, roh({ [A.id]: "fertig" })), e = fertigIn(B, s);
    check(e.has(altB.schritte[0].id) && teilA.every((id) => e.has(id)) && e.size === teilA.length + 1, `${B.id}: A fertig, B halb → beides übernommen (${s})`);
    check(QB.aufnehmen(B, s, roh({ [A.id]: "fertig" })) === s, `${B.id}: zweimal umgerechnet → gleich (idempotent)`); }
  check(QB.aufnehmen(B, "", roh({})) === "", `${B.id}: nichts angefangen → bleibt leer`);
}

console.log("\n3 · Kein Lohn doppelt");
for (const B of BS) {
  const A = B.nimmtAuf[0];
  check(gleich(QB.lohnVon(B, roh({ [A.id]: "fertig" })), UMBAU_ALT[B.id].belohnung) && gleich(QB.lohnVon(B, roh({})), B.belohnung), `${B.id}: Lohn alt mit A fertig, voll ohne`);
  check(QB.punkteBeiAbschluss(B, roh({ [A.id]: "fertig" })) === UMBAU_ALT[B.id].punkte && QB.punkteBeiAbschluss(B, roh({})) === B.punkte, `${B.id}: Questpunkte ohne doppelte`);
}
console.log(f ? `\n${f} Fehler` : "\nQuestumbau: alles in Ordnung"); process.exit(f ? 1 : 0);
