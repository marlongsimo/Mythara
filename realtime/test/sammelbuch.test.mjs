/*
 * Riftmere – Sammelbuch (shared/sammelbuch.ts, server/src/sammelbuch.ts, Migration 058), ohne Server-Prozess:
 *  – Plätze: besondere Beute (Ausrüstung, Zierde, Fokus; Set und besser) aus den Beutetabellen – keine Rohstoffe, Questgegenstände, Siegel; Pets eigene Seite
 *  – Fund ab dem Fall: erster Fund mit Chat „Neu im Sammelbuch“, weitere nur gezählt; was keinen Platz hat, zählt nicht
 *  – Pets einmal (auch als Beute, z. B. Rabenküken)
 *  – Altbestand einmal je Konto (Merker): Rucksack, angelegt, Bank, gefundene Pets – ohne Datum, Anzahl 0, ohne Chat
 *  – gebündelt gebucht; fehlt Migration 058, bleibt es im Speicher und geht beim nächsten Mal mit
 * Aufruf: node test/sammelbuch.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-sammelbuch-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as B from "./shared/sammelbuch"; export * as S from "./server/src/sammelbuch"; export { GEGENSTAENDE } from "./shared/gegenstaende"; export { MONSTER } from "./shared/config"; export { PETS } from "./shared/pets";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { B, S, GEGENSTAENDE, MONSTER, PETS } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; return ok; };

console.log("\nPlätze");
{ const alle = [...B.SAMMEL_DROPS];
  check(B.SAMMEL_SEITEN.length >= 20 && alle.length >= 50, `${B.SAMMEL_SEITEN.length} Seiten, ${alle.length} Drop-Plätze, ${B.SAMMEL_PETS.length} Pets`);
  check(alle.every((g) => g === "fuesse_abwehr" || B.SAMMEL_SELTENHEITEN.includes(GEGENSTAENDE[g].seltenheit)), "nur Set und besser (Ausnahme: Abwehrschuhe, Etappe 2)");
  check(alle.every((g) => !["Rohstoff", "Questgegenstand", "Splitterbinden", "Begleiter"].includes(GEGENSTAENDE[g].art)), "keine Rohstoffe, Questgegenstände, Siegel, Pets");
  check(!B.dropZaehlt("erz_splittereisen") && !B.dropZaehlt("federsiegel") && !B.dropZaehlt("pet_rabenkueken"), "Splittereisen, Federsiegel, Rabenküken-Gegenstand: kein Drop-Platz");
  check(B.SAMMEL_SEITEN.every((s) => MONSTER[s.id] && s.plaetze.every((g) => (MONSTER[s.id].drops || []).some((d) => d.wurf.some((w) => w.g === g)))), "jede Seite = ein Gegner, jeder Platz aus seiner Beutetabelle");
  check(B.SAMMEL_SEITEN.some((s) => s.boss), "Bosse haben Seiten");
  check(B.SAMMEL_SEITEN.every((s, i, a) => i === 0 || a[i - 1].stufe <= s.stufe), "Seiten nach Stufe");
  check(B.SAMMEL_PETS.length === Object.values(PETS).length && B.SAMMEL_PETS.includes("splitterfuchs"), "alle Pets auf der Pet-Seite (mit Gründer-Pet)");
  const g0 = B.SAMMEL_SEITEN[0].plaetze[0], fp = B.sammelFortschritt({ drops: [{ g: g0, am: null, anzahl: 0 }], pets: [{ id: "nagbert", am: null }] });
  check(fp.gesamt[0] === 2 && fp.gesamt[1] === alle.length + B.SAMMEL_PETS.length && fp.seiten[B.SAMMEL_SEITEN[0].id][0] === 1 && fp.pets[0] === 1, `Fortschritt ${fp.gesamt[0]}/${fp.gesamt[1]}`); }

console.log("\nFunde");
const sel = [...B.SAMMEL_DROPS][0], sel2 = [...B.SAMMEL_DROPS][1];
const db = { zeilen: [], fehlt: false }, chat = [], merker = new Map();
const sb = async (pfad, init) => {
  if (db.fehlt) throw new Error("PGRST202 404 rpg_sammlung");
  if (pfad.startsWith("/rest/v1/rpg_sammlung?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return db.zeilen.filter((z) => z.user_id === u).map((z) => ({ art: z.art, schluessel: z.schluessel })); }
  if (pfad === "/rest/v1/rpc/rpg_sammlung_buchen") { for (const z of JSON.parse(init.body).p) db.zeilen.push(z); return 1; }
  return null; };
const aus = S.sammelbuchEinrichten({ sb, ansage: (n, t) => chat.push({ n, t }), merker: (n, m) => { const l = merker.get(n) || []; if (l.includes(m)) return false; merker.set(n, [...l, m]); return true; }, merkerHat: (n, m) => (merker.get(n) || []).includes(m) });
db.zeilen.push({ user_id: "u2", art: "drop", schluessel: sel, anzahl: 1, zeit: "2026-12-01T00:00:00Z" });
const inv = (x) => ({ angelegt: {}, rucksack: [], v: 3, ...x });
{ const n = await S.sammelbuchAnmelden("u1", inv({}));
  check(n === 0 && merker.get("u1").includes(S.SAMMEL_ALT_MERKER), "leerer Altbestand: nichts eingetragen, Merker gesetzt");
  check(S.sammelFund("u1", sel, 1) && chat.length === 1 && chat[0].t === `Neu im Sammelbuch: ${GEGENSTAENDE[sel].name}`, `erster Fund: ${chat[0] && chat[0].t}`);
  check(S.sammelFund("u1", sel, 1) && chat.length === 1, "zweiter Fund: gezählt, kein Chat");
  check(!S.sammelFund("u1", "erz_splittereisen", 5) && !S.sammelFund("u1", "gibtsnicht"), "Rohstoff / Unbekanntes zählt nicht");
  const o = S.sammelOffen(); check(o.length === 1 && o[0].anzahl === 2 && o[0].zeit, "gebündelt: eine Zeile, Anzahl 2, mit Zeit (des ersten Falls)");
  S.sammelFund("u1", "pet_rabenkueken"); S.sammelPet("u1", "rabenkueken"); S.sammelPet("u1", "nagbert");
  check(chat.filter((c) => /Rabenküken/.test(c.t)).length === 1 && chat.some((c) => /Nagbert/.test(c.t)), "Pet als Beute: einmal; zweiter Fund desselben Pets ignoriert");
  check(S.sammelOffen().filter((z) => z.art === "pet").every((z) => z.anzahl === 1) && S.sammelOffen().filter((z) => z.art === "pet").length === 2, "Pets: je eine Zeile, Anzahl 1");
  check(await S.sammelBuchen() && S.sammelOffen().length === 0 && db.zeilen.filter((z) => z.user_id === "u1").length === 3, "gebucht"); }

console.log("\nAltbestand");
{ const n = await S.sammelbuchAnmelden("u2", inv({ rucksack: [sel, { g: sel2, n: 1 }, "erz_splittereisen", null], angelegt: { waffe: sel }, bank: [["pet_nagbert", 1]], pets: ["steinbert"] }));
  const o = S.sammelOffen();
  check(n === 3 && o.length === 3 && o.every((z) => z.zeit === null && z.anzahl === 0), `${n} eingetragen (ohne Datum, Anzahl 0): ${o.map((z) => z.schluessel).join(", ")}`);
  check(!o.some((z) => z.schluessel === sel), "schon im Buch (aus der Datenbank): nicht doppelt");
  check(chat.length === 3, "kein Chat für Altbestand");
  check(await S.sammelbuchAnmelden("u2", inv({ rucksack: [B.SAMMEL_SEITEN.at(-1).plaetze[0]] })) === 0, "nur einmal je Konto (Merker)");
  S.sammelFund("u2", sel2); check(chat.length === 3, "Altbestand gilt als bekannt: neuer Fall ohne Chat"); await S.sammelBuchen(); }

console.log("\nOhne Migration 058");
{ S.sammelFund("u1", sel2); db.fehlt = true; const ok = await S.sammelBuchen();
  check(!ok && S.sammelOffen().length === 1, "Buchen schlägt fehl: bleibt im Speicher");
  S.sammelFund("u1", sel2); check(S.sammelOffen().length === 1 && S.sammelOffen()[0].anzahl === 2, "neue Funde kommen dazu");
  check(await S.sammelbuchAnmelden("u3", inv({ rucksack: [sel] })) === 0 && !merker.has("u3"), "Anmelden ohne Stand: kein Altbestand, kein Merker (kommt später)");
  S.sammelFund("u3", sel); check(!chat.some((c) => c.n === "u3"), "ohne geladenen Stand kein Chat (unklar, ob neu)");
  db.fehlt = false; check(await S.sammelBuchen() && S.sammelOffen().length === 0, "Migration da: alles nachgebucht"); }
aus(); S.sammelZuruecksetzen();
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
