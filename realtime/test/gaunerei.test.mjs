/*
 * Riftmere – Gaunerei, Kern (shared/gaunerei.ts): Schalter, Chancen, Folgen, Beute, XP, Truhen, Dietrich (Konzept doku/konzepte/big-update/trickserei.md).
 * Aufruf (im Ordner realtime): node test/gaunerei.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-gaunerei-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/gaunerei"; export { etappenModiSetzen } from "./shared/etappen";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const G = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };

console.log("\nSchalter");
check(G.gaunereiAn("admin") === false && G.gaunereiAn("beta") === false && G.gaunereiAn() === false, "Standard: aus in jeder Welt");
G.etappenModiSetzen({ 4: "admin" }); check(G.gaunereiAn("admin") === true && G.gaunereiAn("beta") === false, "ETAPPE4_WELTEN=admin: nur die Admin-Welt");
G.etappenModiSetzen({ 4: "alle" }); check(G.gaunereiAn("beta") === true, "alle: auch Riftmere 1");
G.etappenModiSetzen({}); process.env.GAUNEREI_AN = "an"; check(G.gaunereiAn("beta") === true, "GAUNEREI_AN=an übersteuert");
process.env.GAUNEREI_AN = "aus"; G.etappenModiSetzen({ 4: "alle" }); check(G.gaunereiAn("beta") === false, "GAUNEREI_AN=aus übersteuert"); delete process.env.GAUNEREI_AN; G.etappenModiSetzen({});

console.log("\nChance, Folgen, Beute");
check(Math.abs(G.beklauenChance(20, 20, true) - 0.55) < 1e-9 && Math.abs(G.beklauenChance(30, 20, true) - 0.75) < 1e-9, "Beispiele des Konzepts: Stufe 20 gegen 20 beim Schleichen 55 %, Stufe 30 gegen 20 75 %");
check(G.beklauenChance(1, 100, false) === 0.1 && G.beklauenChance(100, 1, true) === 0.95, "Chance zwischen 10 und 95 %");
check(G.beklauenAb(1) === 1 && G.beklauenAb(25) === 15, "Versuch ab Zielstufe − 10 (mindestens 1)");
check(G.buesse(1) === 5 && G.buesse(20) === 40 && G.buesse(1000) === 100, "Buße: doppelter Wert, 5 bis 100");
check(G.FOLGEN.festSek <= 3 && G.FOLGEN.ladenZuSek <= 60 && G.FOLGEN.gesuchtSek <= 60 && G.FOLGEN.gnomenAlarmSek <= 30, "keine Folge länger als 60 Sekunden, Festhalten höchstens 3");
check(G.beuteSplitter("gegner", 50, 0) === 25 && G.beuteSplitter("gegner", 50, 1) === 50 && G.beuteSplitter("haendler", 40, 1) === 80 && G.beuteSplitter("passant", 1, 0) === 1, "Beute: Gegner 0,5–1,0 × Zielstufe, Händler 1–2 ×, mindestens 1");
check(G.splitterMitDeckel(0, 100) === 100 && G.splitterMitDeckel(1950, 100) === 75 && G.splitterMitDeckel(5000, 100) === 50, "Tagesdeckel: ab 2.000 am Tag nur die Hälfte");
check(Object.values(G.KLASSEN).every((k) => k.stufe >= 1 && k.name) && G.KLASSEN.bauer.stufe === 1 && G.KLASSEN.adliger_2.stufe === 72, "Klassen der Figuren mit Zielstufe");

console.log("\nXP");
const soll = { 1: 6, 10: 12, 20: 26, 30: 59, 40: 140, 50: 334 };
for (const [L, x] of Object.entries(soll)) check(G.xpJeErfolg(Number(L)) === x, `XP je Erfolg bei Stufe ${L}: ${G.xpJeErfolg(Number(L))} (Konzept ${x})`);
check(G.erfolgXp("truhe", 20, 20) === Math.round(26 * 1.5) && G.erfolgXp("abkuerzung", 20, 20) === Math.round(26 * 0.8), "Truhe 1,5 ×, Abkürzung 0,8 ×");
check(G.erfolgXp("beklauen", 10, 50) === Math.max(1, Math.round(G.xpJeErfolg(10) * 0.1)) && G.erfolgXp("beklauen", 20, 20, true) === Math.round(26 * 1.5), "leichtes Ziel nur 10 %, Glücksgriff 1,5 ×");
let s0 = 0; for (let L = 1; L <= 99; L++) s0 += G.erfolgeJeStufe(L); check(Math.abs(G.erfolgeJeStufe(1) - 12.3) < 1e-9 && G.erfolgeJeStufe(99) > 41, "Erfolge je Stufe von 12 bis 42");

console.log("\nTruhen und Dietrich");
check(G.DIETRICHE.map((d) => d.level).join() === "1,10,20,35,45,65" && G.DIETRICHE.map((d) => d.stufe).join() === "0,1,2,3,4,5", "Dietrich: sechs Stufen wie Beil und Spitzhacke (1, 10, 20, 35, 45, 65)");
check(G.dietrichVon("dietrich_selten").stufe === 2 && !G.dietrichVon("holzbeil_selten"), "dietrichVon");
const T = Object.values(G.TRUHEN);
check(T.length === 6 && T.map((t) => t.level).join() === "1,10,15,20,30,40" && T.every((t, i) => i === 0 || t.level > T[i - 1].level), "Truhenarten bis Stufe 40 aufsteigend");
check(T.every((t) => t.griffe >= 3 && t.nachwachsen >= 1800 && t.lo < t.hi), "Truhen: mindestens 3 Griffe, kein Nachwachsen unter 30 Minuten");
check(G.TRUHEN.beschlagen.falle === "banditen" && G.TRUHEN.gnomenkiste.falle === "gnomen" && !G.TRUHEN.holzkiste.falle, "Fallen nur bei Banditenkisten und in der Gnomenstadt");
check(G.truhenSplitter(G.TRUHEN.holzkiste, 0) >= 1 && G.truhenSplitter(G.TRUHEN.gnomenkiste, 1) === 240 && G.truhenSplitter(G.TRUHEN.eisentruhe, 0) === 40, "Splitter aus der Truhe: Faktor × Stufe");
check(G.STUFENBAENDER.length === 5 && G.KERN_BIS_STUFE === 40, "Stufentabelle bis 49, Kern bis Stufe 40");

console.log(f ? `\n${f} Fehler` : "\nGaunerei (Kern): alles in Ordnung"); process.exit(f ? 1 : 0);
