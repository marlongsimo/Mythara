/*
 * Riftmere – Gründer-Pet „Splitterfuchs“ (Leitstelle 02.12.; shared/pets.ts GRUENDER, server/src/gruender.ts), ohne Server-Prozess:
 *  – Konten bis 31.12.2026 (deutsche Zeit) bekommen ihn beim Einloggen, auch später; danach angelegte nie; unbekanntes Datum: nein
 *  – einmal je Konto (Merker); gebunden, kein Wurf beim Sammeln, kein Platz im Sammelbuch
 *  – Schalter GRUENDER (Etappe 1): aus = nichts
 * Aufruf: node test/gruender.test.mjs
 */
process.env.ANKERHOLM = "0";
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-gruender-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as P from "./shared/pets"; export * as G from "./server/src/gruender"; export * as I from "./server/src/inventar"; export * as SB from "./shared/sammelbuch"; export { GEGENSTAENDE } from "./shared/gegenstaende";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { P, G, I, SB, GEGENSTAENDE } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const DB = {}, sb = async (pfad) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; } return null; };
const laden = async (u, inv = {}) => { DB[u] = { waffe: "schwert", quests: {}, inventar: { angelegt: {}, rucksack: [], v: 3, ...inv } }; return I.inventarLaden(sb, u); };
const hat = (u) => (I.inventarVon(u).pets || []).includes("splitterfuchs");

console.log("\nRegeln");
check(P.PETS.splitterfuchs && P.PETS.splitterfuchs.gruender && GEGENSTAENDE.pet_splitterfuchs && GEGENSTAENDE.pet_splitterfuchs.untauschbar && /Anfang an/.test(GEGENSTAENDE.pet_splitterfuchs.text), "Splitterfuchs: Pet und gebundener Gegenstand mit eigenem Text");
check(P.gruenderBerechtigt("2026-12-31T22:59:59Z") && !P.gruenderBerechtigt("2026-12-31T23:00:00Z") && !P.gruenderBerechtigt("2027-03-01T10:00:00Z") && !P.gruenderBerechtigt(undefined) && !P.gruenderBerechtigt("quatsch"),
  "Stichtag: angelegt vor 1.1.2027 0:00 Uhr deutscher Zeit; unbekannt = nein");
check(!Object.values(P.PETS).some((p) => p.gruender && P.petFuerBeruf(p.beruf) === p) && P.petFuerBeruf("holzfaellerei").id === "nagbert", "kein Wurf beim Sammeln");
check(!SB.SAMMEL_PETS.includes("splitterfuchs") && SB.SAMMEL_PETS.includes("nagbert"), "kein Platz im Sammelbuch");

console.log("\nVergabe");
process.env.GRUENDER = "aus"; await laden("alt1"); G.kontoAngelegt("alt1", "2026-11-20T10:00:00Z");
check(G.gruenderPruefen(sb, "alt1") === null && !hat("alt1"), "Schalter aus: nichts");
process.env.GRUENDER = "an";
check(G.gruenderPruefen(sb, "alt1") === "rucksack" && hat("alt1") && I.inventarVon("alt1").rucksack.some((x) => x === "pet_splitterfuchs" || (x && x.g === "pet_splitterfuchs")), "Konto vom November: Splitterfuchs im Rucksack");
check(G.gruenderPruefen(sb, "alt1") === null && I.inventarVon("alt1").rucksack.filter((x) => x === "pet_splitterfuchs" || (x && x.g === "pet_splitterfuchs")).length === 1, "nur einmal (Merker)");
await laden("neu1"); G.kontoAngelegt("neu1", "2027-01-05T09:00:00Z"); check(G.gruenderPruefen(sb, "neu1") === null && !hat("neu1"), "Konto vom Januar 2027: keiner");
await laden("ohne"); check(G.gruenderPruefen(sb, "ohne") === null && !hat("ohne"), "Anlegedatum unbekannt: keiner");
await laden("voll", { rucksack: Array.from({ length: 24 }, () => "stamm_eiche") }); G.kontoAngelegt("voll", "2026-12-30T12:00:00Z");
check(G.gruenderPruefen(sb, "voll") === "bank" && hat("voll") && (I.inventarVon("voll").bank || []).some((b) => b[0] === "pet_splitterfuchs"), "Rucksack voll: in die Bank");
check(/von Anfang an/.test(G.gruenderText("bank")) && /Bank/.test(G.gruenderText("bank")), "Chat-Text");
delete process.env.GRUENDER; G.gruenderZuruecksetzen();
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
