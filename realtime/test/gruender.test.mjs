/*
 * Riftmere – Gründer-Pet „Splitterfuchs“ (Entscheidung des Nutzers 03.12.; shared/pets.ts GRUENDER, server/src/gruender.ts), ohne Server-Prozess:
 *  – berechtigt: Held angelegt vor dem 1.1.2027 (deutsche Zeit) und vor dem Stichtag in der Welt gewesen (Inventar/Quests gespeichert, oder jetzt vor dem Stichtag da)
 *  – Vergabe beim Betreten der Welt, auch nach dem Stichtag; einmal je Konto (Merker); Rucksack voll → Bank
 *  – rein optisch, gebunden, kein Wurf beim Sammeln, Eintrag im Sammelbuch (Pets), nicht fallen lassen
 *  – Schalter GRUENDER (Etappe 1): aus = nichts
 * Aufruf: node test/gruender.test.mjs
 */
process.env.ANKERHOLM = "0";
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-gruender-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as P from "./shared/pets"; export * as G from "./server/src/gruender"; export * as I from "./server/src/inventar"; export * as SB from "./shared/sammelbuch"; export * as S from "./server/src/sammelbuch"; export { GEGENSTAENDE } from "./shared/gegenstaende";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { P, G, I, SB, S, GEGENSTAENDE } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const DB = {}, sb = async (pfad) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; } return null; };

const VOR = Date.parse("2026-12-20T12:00:00+01:00"), NACH = Date.parse("2027-01-10T12:00:00+01:00");
const laden = async (u, { am = "2026-11-20T10:00:00Z", welt = true, inv = {}, quests = {} } = {}) => {
  DB[u] = { waffe: "schwert", created_at: am, quests, inventar: welt ? { angelegt: {}, rucksack: [], v: 3, ...inv } : null }; return I.inventarLaden(sb, u); };
const hat = (u) => (I.inventarVon(u).pets || []).includes("splitterfuchs");

console.log("\nRegeln");
check(P.PETS.splitterfuchs && P.PETS.splitterfuchs.gruender && GEGENSTAENDE.pet_splitterfuchs && GEGENSTAENDE.pet_splitterfuchs.untauschbar && /Anfang an/.test(GEGENSTAENDE.pet_splitterfuchs.text), "Splitterfuchs: Pet und gebundener Gegenstand mit eigenem Text");
check(!Object.keys(GEGENSTAENDE.pet_splitterfuchs).some((k) => ["werte", "boni", "wirkung", "ruestung", "schaden", "platz"].includes(k)), "rein optisch: keine Werte, kein Platz");
check(P.gruenderBerechtigt("2026-12-31T22:59:59Z", false, VOR) && !P.gruenderBerechtigt("2026-12-31T23:00:00Z", true, NACH) && !P.gruenderBerechtigt(undefined, true, VOR) && !P.gruenderBerechtigt("quatsch", true, VOR),
  "Stichtag: Held angelegt vor 1.1.2027 0:00 Uhr deutscher Zeit; unbekannt = nein");
check(P.gruenderBerechtigt("2026-12-01T10:00:00Z", true, NACH) && !P.gruenderBerechtigt("2026-12-01T10:00:00Z", false, NACH), "nach dem Stichtag nur, wer schon in der Welt war");
check(!Object.values(P.PETS).some((p) => p.gruender && P.petFuerBeruf(p.beruf) === p) && P.petFuerBeruf("holzfaellerei").id === "nagbert", "kein Wurf beim Sammeln");
check(SB.SAMMEL_PETS.includes("splitterfuchs"), "Platz im Sammelbuch (Pets)");
check(G.istGruenderGegenstand("pet_splitterfuchs") && !G.istGruenderGegenstand("pet_nagbert"), "nicht fallen lassen: Gegenstand erkannt (welt.ts)");

console.log("\nVergabe");
process.env.GRUENDER = "aus"; await laden("alt1");
check(G.gruenderPruefen(sb, "alt1", VOR) === null && !hat("alt1"), "Schalter aus: nichts");
process.env.GRUENDER = "an";
check(G.gruenderPruefen(sb, "alt1", VOR) === "rucksack" && hat("alt1") && I.inventarVon("alt1").rucksack.some((x) => x === "pet_splitterfuchs" || (x && x.g === "pet_splitterfuchs")), "Held vom November, in der Welt: Splitterfuchs im Rucksack");
check(G.gruenderPruefen(sb, "alt1", VOR) === null && I.inventarVon("alt1").rucksack.filter((x) => x === "pet_splitterfuchs" || (x && x.g === "pet_splitterfuchs")).length === 1, "nur einmal (Merker)");
check(S.sammelOffen().some((z) => z.user_id === "alt1" && z.art === "pet" && z.schluessel === "splitterfuchs"), "Eintrag im Sammelbuch");
await laden("frisch", { am: "2026-12-19T10:00:00Z", welt: false }); check(G.gruenderPruefen(sb, "frisch", VOR) === "rucksack", "erster Weltbesuch vor dem Stichtag: bekommt ihn");
await laden("spaet", { am: "2026-12-19T10:00:00Z", welt: false }); check(G.gruenderPruefen(sb, "spaet", NACH) === null && !hat("spaet"), "Held im Dezember, erst im Januar in der Welt: keiner");
await laden("rueck", { am: "2026-12-05T10:00:00Z" }); check(G.gruenderPruefen(sb, "rueck", NACH) === "rucksack", "im Dezember gespielt, erst im Januar zurück: bekommt ihn");
await laden("quest", { am: "2026-12-05T10:00:00Z", welt: false, quests: { erste_schritte: { s: "fertig" } } }); check(G.gruenderPruefen(sb, "quest", NACH) === "rucksack", "Quests gespeichert gilt als in der Welt gewesen");
await laden("neu1", { am: "2027-01-05T09:00:00Z" }); check(G.gruenderPruefen(sb, "neu1", NACH) === null && !hat("neu1"), "Held vom Januar 2027: keiner");
await laden("ohne", { am: null }); check(G.gruenderPruefen(sb, "ohne", VOR) === null && !hat("ohne"), "Anlegedatum unbekannt: keiner");
await laden("voll", { am: "2026-12-30T12:00:00Z", inv: { rucksack: Array.from({ length: 24 }, () => "stamm_eiche") } });
check(G.gruenderPruefen(sb, "voll", VOR) === "bank" && hat("voll") && (I.inventarVon("voll").bank || []).some((b) => b[0] === "pet_splitterfuchs"), "Rucksack voll: in die Bank");
check(/von Anfang an/.test(G.gruenderText("bank")) && /Bank/.test(G.gruenderText("bank")), "Chat-Text");
delete process.env.GRUENDER; S.sammelZuruecksetzen();
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
