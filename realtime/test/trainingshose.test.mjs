/*
 * Riftmere – Trainingsrobe → Trainingshose (Auftrag des Nutzers 14.12.): einmalige, wiederholbare Umstellung beim Laden des Inventars.
 * Aufruf (im Ordner realtime): node test/trainingshose.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-trainingshose-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/umstellung_robe"; export { invPruefen } from "./server/src/inventar"; export { GEGENSTAENDE, RUCKSACK_PLAETZE } from "./shared/gegenstaende"; export { BANK_PLAETZE } from "./shared/bank";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const U = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const P = U.RUCKSACK_PLAETZE, BP = U.BANK_PLAETZE, um = (o) => U.robeUmstellen(o, P, BP);
const leer = () => Array(P).fill(null), robeIrgendwo = (o) => JSON.stringify(o).includes('"magiepanzer"');
const hosen = (o) => (Object.values(o.angelegt || {}).filter((g) => g === "trainingshose").length) + (o.rucksack || []).filter((x) => x === "trainingshose" || (x && x.g === "trainingshose")).length + (o.bank || []).filter((b) => b[0] === "trainingshose").reduce((n, b) => n + b[1], 0);

check(U.GEGENSTAENDE.trainingshose && U.GEGENSTAENDE.trainingshose.platz === "beine", "Gegenstand trainingshose (Beine) gibt es");
/* angelegt, Beine frei */
{ const o = um({ angelegt: { waffe: "hirtenstab", brust: "magiepanzer" }, angelegtD: { brust: { gebunden: true } }, rucksack: leer(), v: 3 });
  check(o.angelegt.beine === "trainingshose" && !o.angelegt.brust && !(o.angelegtD && o.angelegtD.brust) && !robeIrgendwo(o) && hosen(o) === 1, "angelegt: Hose auf den Beinen, Brust frei"); }
/* angelegt, Beine belegt → Rucksack */
{ const r = leer(); r[0] = "ritterschwert"; const o = um({ angelegt: { brust: "magiepanzer", beine: "lederhose" }, rucksack: r, v: 3 });
  check(o.angelegt.beine === "lederhose" && !o.angelegt.brust && o.rucksack[1] === "trainingshose" && !robeIrgendwo(o) && hosen(o) === 1, "Beine belegt: Hose ins erste freie Rucksackfach"); }
/* angelegt, Beine belegt, Rucksack voll → Bank */
{ const o = um({ angelegt: { brust: "magiepanzer", beine: "lederhose" }, rucksack: Array(P).fill("ritterschwert"), bank: [["splitter", 5]], v: 3 });
  check(o.bank.some((b) => b[0] === "trainingshose" && b[1] === 1) && o.rucksack.every((x) => x === "ritterschwert") && !robeIrgendwo(o), "voller Rucksack: Hose in die Bank"); }
/* im Rucksack: im selben Fach */
{ const r = leer(); r[5] = "magiepanzer"; r[7] = { g: "magiepanzer", n: 1, d: { gebunden: true } }; const o = um({ angelegt: {}, rucksack: r, v: 3 });
  check(o.rucksack[5] === "trainingshose" && o.rucksack[7] === "trainingshose" && !robeIrgendwo(o) && hosen(o) === 2, "im Rucksack: im selben Fach, je Robe eine Hose"); }
/* in der Bank, mit Reiter und vorhandener Hose */
{ const o = um({ angelegt: {}, rucksack: leer(), bank: [["magiepanzer", 3], ["trainingshose", 1], ["splitter", 9]], bankTabs: { magiepanzer: 2 }, v: 3 });
  check(o.bank.find((b) => b[0] === "trainingshose")[1] === 4 && o.bankTabs.trainingshose === 2 && !robeIrgendwo(o), "in der Bank: Hosen zusammengelegt, Reiter bleibt"); }
/* Platzhalter in der Bank (Menge 0) */
{ const o = um({ angelegt: {}, rucksack: leer(), bank: [["magiepanzer", 0]], bankPlatzhalter: true, v: 3 });
  check(o.bank.length === 1 && o.bank[0][0] === "trainingshose" && o.bank[0][1] === 0 && !robeIrgendwo(o), "Platzhalter in der Bank wird zum Platzhalter der Hose"); }
/* alle Orte zugleich */
{ const r = leer(); r[0] = "magiepanzer"; const o = um({ angelegt: { brust: "magiepanzer" }, rucksack: r, bank: [["magiepanzer", 2]], v: 3 });
  check(hosen(o) === 4 && !robeIrgendwo(o) && o.angelegt.beine === "trainingshose", `angelegt + Rucksack + Bank: 4 Roben → 4 Hosen (${hosen(o)})`); }
/* alter Stand (v < 3): kompakte Liste */
{ const o = um({ angelegt: { brust: "magiepanzer", beine: "lederhose" }, rucksack: ["ritterschwert"], v: 2 });
  check(o.rucksack.length === 2 && o.rucksack[1] === "trainingshose" && !robeIrgendwo(o), "alter Stand: Hose hinten an die Liste"); }
/* zweimal ausführen: keine Verdopplung */
{ const r = leer(); r[3] = "magiepanzer"; const e = um({ angelegt: { brust: "magiepanzer" }, rucksack: r, bank: [["magiepanzer", 1]], v: 3 }), z = um(e);
  check(JSON.stringify(e) === JSON.stringify(z) && hosen(z) === 3, "zweimal ausgeführt: keine Verdopplung"); }
/* ohne Robe: unverändert (dasselbe Objekt) */
{ const roh = { angelegt: { waffe: "ritterschwert", nebenhand: "rundschild" }, rucksack: leer(), bank: [["splitter", 3]], v: 3 };
  check(um(roh) === roh && !U.hatRobe(roh), "Spieler ohne Robe: unverändert"); }
/* kaputte Daten: kein Absturz */
{ let ok = true; for (const x of [null, undefined, 5, "x", { angelegt: null }, { rucksack: "quatsch", angelegt: { brust: "magiepanzer" } }]) try { um(x); } catch { ok = false; } check(ok, "kaputte Daten: kein Absturz"); }
/* über invPruefen (wie beim Login) */
{ const r = Array(P).fill(null); r[2] = "magiepanzer"; const inv = U.invPruefen({ angelegt: { waffe: "hirtenstab", brust: "magiepanzer" }, rucksack: r, bank: [["magiepanzer", 1]], v: 3 }, "stab");
  check(inv.angelegt.beine === "trainingshose" && !inv.angelegt.brust && inv.rucksack[2] === "trainingshose" && inv.bank.some((b) => b[0] === "trainingshose" && b[1] === 1) && !robeIrgendwo(inv), "beim Login (invPruefen): alles umgestellt, keine Robe mehr");
  const ohne = U.invPruefen({ angelegt: { waffe: "ritterschwert" }, rucksack: Array(P).fill(null), v: 3 }, "schwert"); check(ohne.angelegt.waffe === "ritterschwert" && !ohne.angelegt.beine, "beim Login ohne Robe: nichts dazu"); }
console.log(f ? `\nTrainingshose: ${f} FEHLER` : "\nTrainingshose: alles in Ordnung"); process.exit(f ? 1 : 0);
