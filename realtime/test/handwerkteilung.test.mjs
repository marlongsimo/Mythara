/*
 * Riftmere – Handwerkteilung (Nutzer 09.12.2026): Holzkunst und Schneiderei statt Handwerk.
 * Geprüft: Umstellung alter Spielstände (beide Berufe starten mit dem alten Stand, einmalig, idempotent), Zuordnung aller Rezepte (laut
 * doku/konzepte/big-update/handwerk-rezepte.csv), Stationen und Schneidertische, Quest-Bedingungen (auch „eines von beiden“) und Löhne.
 * Aufruf (im Ordner realtime): node test/handwerkteilung.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-handwerkteilung-${process.pid}.mjs`), R = new URL("..", import.meta.url).pathname;
await build({ stdin: { contents: 'export * from "./shared/berufe"; export { REZEPTE, rezeptBeruf, WERKSTAETTEN, STATIONEN, BERUF_HAND, zutatText } from "./shared/handwerk"; export { QUESTS } from "./shared/quests"; export { gilt } from "./shared/questbau";',
  resolveDir: R, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };

console.log("\nBerufe");
const ids = M.BERUFE.map((b) => b.id);
check(ids.includes("holzkunst") && ids.includes("schneiderei") && !ids.includes("handwerk"), "Holzkunst und Schneiderei statt Handwerk");
check(M.beruf("holzkunst").stationen.includes("werkbank") && M.beruf("holzkunst").stationen.includes("hand"), "Holzkunst: Werkbank und Rucksack");
check(M.beruf("schneiderei").stationen.join() === "schneidertisch", "Schneiderei: Schneidertisch");
check(M.berufAn("werkbank") === "holzkunst" && M.berufAn("hand") === "holzkunst" && M.berufAn("schneidertisch") === "schneiderei", "berufAn ordnet die Stationen zu");
check(M.BERUF_HAND === "schneiderei" && ids.includes(M.BERUF_HAND), "Flachs und Hanf zählen zur Schneiderei");

console.log("\nUmstellung alter Spielstände");
const alt = M.berufeUmstellen({ handwerk: 5000, schmieden: 100, holzfaellerei: 777 }, []);
check(alt.berufe.holzkunst === 5000 && alt.berufe.schneiderei === 5000, "beide starten mit dem Stand des alten Handwerks");
check(alt.berufe.handwerk === 5000 && alt.berufe.holzfaellerei === 777, "der alte Eintrag und andere Berufe bleiben (Rückbau)");
check(alt.berufe.schmieden === 5000, "die Umstellung zu Schmieden läuft weiter (Handwerk → Schmieden)");
check(alt.merker.includes(M.UMSTELLUNG_SCHMIEDEN) && alt.merker.includes(M.UMSTELLUNG_HANDWERKSTEILUNG) && alt.geaendert, "Merker gesetzt, geändert");
const nochmal = M.berufeUmstellen({ ...alt.berufe, holzkunst: 9000 }, alt.merker);
check(!nochmal.geaendert && nochmal.berufe.holzkunst === 9000 && nochmal.berufe.schneiderei === 5000, "idempotent: zweiter Lauf ändert nichts, weiter gesammelte XP bleiben");
const fertig = M.berufeUmstellen({ handwerk: 100, holzkunst: 300 }, [M.UMSTELLUNG_SCHMIEDEN]);
check(fertig.berufe.holzkunst === 300 && fertig.berufe.schneiderei === 100, "ein höherer eigener Stand wird nicht überschrieben");
const leer = M.berufeUmstellen({}, []);
check(leer.berufe.holzkunst === undefined && leer.berufe.schneiderei === undefined && leer.merker.includes(M.UMSTELLUNG_HANDWERKSTEILUNG), "ohne altes Handwerk entsteht nichts, Merker steht");
check(M.UMSTELLUNG_HANDWERKSTEILUNG.length <= 30 && /^[a-z0-9_]+$/.test(M.UMSTELLUNG_HANDWERKSTEILUNG), "Merker passt in die Prüfung des Servers (höchstens 30 Zeichen)");

console.log("\nRezepte");
const csv = readFileSync(join(R, "..", "doku/konzepte/big-update/handwerk-rezepte.csv"), "utf8").trim().split(/\r?\n/).slice(1).map((z) => z.split(","));
const soll = new Map(csv.map((z) => [z[0], z[6].trim()]));
check(csv.length === 114, `CSV führt 114 Rezepte (${csv.length})`);
let falsch = [], fehlt = [];
for (const [id, b] of soll) { const r = M.REZEPTE.find((x) => x.id === id); if (!r) fehlt.push(id); else if (M.rezeptBeruf(r) !== b) falsch.push(`${id}: ${M.rezeptBeruf(r)} statt ${b}`); }
check(!fehlt.length, "alle Rezepte der CSV gibt es" + (fehlt.length ? ": " + fehlt.join(", ") : ""));
check(!falsch.length, "jedes Rezept gehört dem Beruf der CSV" + (falsch.length ? ": " + falsch.slice(0, 5).join("; ") : ""));
check(!M.REZEPTE.some((r) => M.rezeptBeruf(r) === "handwerk"), "kein Rezept gehört mehr dem Beruf „handwerk“");
check(M.REZEPTE.filter((r) => M.rezeptBeruf(r) === "holzkunst").length === 64 && M.REZEPTE.filter((r) => M.rezeptBeruf(r) === "schneiderei").length === 50, "Holzkunst 64 Rezepte, Schneiderei 50");
check(M.REZEPTE.filter((r) => M.rezeptBeruf(r) === "schneiderei").every((r) => r.station === "schneidertisch"), "Schneiderei-Rezepte stehen am Schneidertisch");
check(M.REZEPTE.filter((r) => r.station === "hand").every((r) => M.rezeptBeruf(r) === "holzkunst"), "Rucksack-Rezepte (spannen, schnitzen) gehören der Holzkunst");
check(M.REZEPTE.filter((r) => r.station === "werkbank" && !r.beruf).every((r) => M.rezeptBeruf(r) === "holzkunst"), "an der Werkbank (ohne eigenen Beruf) nur Holzkunst");
const ohneStufe = M.REZEPTE.filter((r) => ["holzkunst", "schneiderei"].includes(M.rezeptBeruf(r))).filter((r) => !(r.level >= 1));
check(!ohneStufe.length, "jedes Rezept hat eine Stufe");

console.log("\nStationen");
for (const w of M.WERKSTAETTEN.filter((x) => x.station === "werkbank" && !x.id.includes("test"))) {
  const t = M.WERKSTAETTEN.find((x) => x.station === "schneidertisch" && x.id === w.id.replace("werkbank_", "schneidertisch_"));
  check(t && Math.hypot(t.x - w.x, t.y - w.y) <= 5 && t.ort === w.ort, `${w.id}: Schneidertisch daneben (${t ? Math.hypot(t.x - w.x, t.y - w.y).toFixed(1) + " Felder" : "fehlt"})`); }
check(M.STATIONEN.schneidertisch && M.STATIONEN.schneidertisch.name === "Schneidertisch", "STATIONEN kennt den Schneidertisch");

console.log("\nQuests");
const BED = [];
for (const q of M.QUESTS) for (const v of q.voraussetzungen || []) if (v.wenn && v.wenn.skill) BED.push([q.id, v.wenn.skill]);
const quellen = JSON.stringify(M.QUESTS);
check(!/"k":"handwerk"/.test(quellen), "keine Quest-Bedingung auf „handwerk“");
const lohnKeys = new Set(); for (const q of M.QUESTS) { for (const L of [q.belohnung, q.belohnungAlt]) if (L && L.berufe) Object.keys(L.berufe).forEach((k) => lohnKeys.add(k)); }
check(![...lohnKeys].some((k) => k === "handwerk") && [...lohnKeys].every((k) => ids.includes(k)), `Quest-Löhne nennen nur gültige Berufe (${[...lohnKeys].sort().join(", ")})`);
const skillKeys = new Set(); for (const [, s] of BED) (Array.isArray(s.k) ? s.k : [s.k]).forEach((k) => skillKeys.add(k));
check(["holzkunst", "schneiderei"].every((k) => skillKeys.has(k)), "Quests verlangen Holzkunst und Schneiderei");
const eines = M.QUESTS.filter((q) => JSON.stringify(q).includes('"k":["holzkunst","schneiderei"]')).map((q) => q.id).sort();
check(eines.length === 2, `„eines von beiden“ in zwei Quests (${eines.join(", ")})`);
const q = M.QUESTS.find((x) => x.id === eines[0]), B = { skill: { k: ["holzkunst", "schneiderei"], min: 25 } };
const ctx = (h, s) => ({ hat: () => false, verloren: () => false, skill: (k) => ({ holzkunst: h, schneiderei: s })[k] || 0 });
check(M.gilt(q, "", B, ctx(25, 0)) && M.gilt(q, "", B, ctx(0, 30)) && !M.gilt(q, "", B, ctx(24, 24)), "Bedingung „eines von beiden“: eine Hälfte genügt, keine reicht nicht");
check(M.gilt(q, "", { skill: { k: "holzkunst", min: 10 } }, ctx(10, 0)) && !M.gilt(q, "", { skill: { k: "holzkunst", min: 10 } }, ctx(9, 99)), "Bedingung mit einem Beruf wie bisher");


console.log("\nZutaten im Herstellfenster");
const nm = (g) => ({ stamm_eiche: "Eichenstamm", stamm_tanne: "Tannenstamm", stamm_eibe: "Eibenstamm", stamm_moorweide: "Moorweidenstamm", stamm_kernbaum: "Kernbaumstamm", stamm_weltenbaum: "Weltenbaumstamm", flachs: "Flachs" })[g] || g;
const alle = ["stamm_eiche", "stamm_tanne", "stamm_eibe", "stamm_moorweide", "stamm_kernbaum", "stamm_weltenbaum"];
check(M.zutatText(["stamm_tanne"], nm) === "Tannenstamm", "eine Sorte: ihr Name");
check(M.zutatText(alle, nm) === "Irgendein Holz", "jedes Holz möglich: „Irgendein Holz“");
check(M.zutatText(alle.slice(2), nm) === "Eibenstamm oder besser", "ab einer Stufe: „Eibenstamm oder besser“");
check(M.zutatText(["flachs", "hanf"], nm) === "Flachs / hanf", "andere Mehrfach-Zutaten: wie bisher mit „ / “");
const rau = M.REZEPTE.find((r) => r.id === "leder_rau");
check(M.zutatText(rau.zutaten[1].g, nm) === "Irgendein Holz", "Raues Leder: „Irgendein Holz“ statt der sechs Stämme");

console.log(f ? `\n${f} Fehler` : "\nalles ok"); process.exit(f ? 1 : 0);
