/*
 * Riftmere – Herkunftszählung für Werbelinks (server/src/herkunft.ts, Auftrag 09.12.): Besuche, neue Konten, Wiederkehr an Tag 1/7/30 – nur Summen.
 * Aufruf (im Ordner realtime): node test/herkunft.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-herkunft-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/herkunft"; export { statStand, statZuruecksetzen } from "./server/src/statistik";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const H = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const T0 = Date.parse("2026-12-14T12:00:00+01:00"), TAG = 864e5, SEIT = "2026-12-14T11:00:00Z";
const zaehler = () => H.statStand(T0 + 40 * TAG).tag.filter((z) => z.art.startsWith("herkunft_"));
const summe = (art, s) => zaehler().filter((z) => z.art === art && (s === undefined || z.schluessel === s)).reduce((a, z) => a + z.anzahl, 0);

console.log("\n1 · Kennung und Besuche");
check(H.kennungAus("TikTok1") === "tiktok1" && H.kennungAus("a b") === null && H.kennungAus("x".repeat(25)) === null && H.kennungAus("<s>") === null, "Kennung: klein, nur a–z 0–9 _ -, höchstens 24 Zeichen");
check(H.herkunftBesuch("tiktok1", "1.2.3.4", T0) && !H.herkunftBesuch("??", "1.2.3.4", T0), "Besuch mit gültiger Kennung zählt, ungültige nicht");
for (let i = 0; i < 30; i++) H.herkunftBesuch("tiktok1", "5.6.7.8", T0);
check(summe("herkunft_besuch", "tiktok1") === 21, `Bremse: höchstens 20 Besuche je Adresse und 10 Minuten (gezählt ${summe("herkunft_besuch", "tiktok1")} = 1 + 20)`);
check(zaehler().every((z) => !/\d+\.\d+\.\d+\.\d+/.test(z.schluessel)), "keine Adresse in den Zählern");

console.log("\n2 · Neues Konto");
const a = H.herkunftAnmeldung("u-anna", { q: "tiktok1" }, SEIT, T0 + 3600e3);
check(a && a.konto === true && summe("herkunft_konto", "tiktok1|2026-12-14") === 1, "neues Konto mit Kennung: gezählt unter Kennung und Erstellungstag, Browser behält die Kennung");
H.herkunftAnmeldung("u-anna", { q: "tiktok1" }, SEIT, T0 + 7200e3);
check(summe("herkunft_konto") === 1, "zweite Anmeldung desselben Kontos zählt nicht doppelt");
const alt = H.herkunftAnmeldung("u-alt", { q: "tiktok1" }, "2026-11-01T10:00:00Z", T0);
check(alt && alt.weg === true && summe("herkunft_konto") === 1, "altes Konto (vor dem Werbelink angelegt): zählt nicht, Kennung wird vergessen");
check(H.herkunftAnmeldung("admin:u-anna", { q: "tiktok1" }, SEIT, T0) === null && H.herkunftAnmeldung("u-x", undefined, SEIT, T0) === null, "Admin-Welt und Anmeldung ohne Kennung: nichts");
check(zaehler().every((z) => !z.schluessel.includes("u-anna")), "keine Konto-Kennung in den Zählern");

console.log("\n3 · Wiederkehr an Tag 1, 7 und 30");
const mit = (tage) => ({ q: "tiktok1", konto: true, tage });
const r1 = H.herkunftAnmeldung("u-anna", mit([]), SEIT, T0 + TAG);
check(r1 && r1.tag === 1 && summe("herkunft_zurueck", "tiktok1|2026-12-14|1") === 1, "Tag 1: gezählt");
H.herkunftAnmeldung("u-anna", mit([1]), SEIT, T0 + TAG + 3600e3);
check(summe("herkunft_zurueck", "tiktok1|2026-12-14|1") === 1, "Tag 1 nur einmal");
check(H.herkunftAnmeldung("u-anna", mit([1]), SEIT, T0 + 3 * TAG) === null && summe("herkunft_zurueck") === 1, "Tag 3: nichts");
H.herkunftAnmeldung("u-anna", mit([1]), SEIT, T0 + 7 * TAG);
const r30 = H.herkunftAnmeldung("u-anna", mit([1, 7]), SEIT, T0 + 30 * TAG);
check(summe("herkunft_zurueck", "tiktok1|2026-12-14|7") === 1 && summe("herkunft_zurueck", "tiktok1|2026-12-14|30") === 1 && r30.weg === true, "Tag 7 und Tag 30 gezählt; nach Tag 30 vergisst der Browser die Kennung");
check(H.herkunftAnmeldung("u-anna", mit([1, 7]), SEIT, T0 + 31 * TAG).weg === true, "nach Tag 30: Kennung weg");

console.log("\n4 · Tabelle für die Wache");
const tab = H.herkunftTabelle(zaehler(), T0 + 10 * TAG), z = tab.find((x) => x.kennung === "tiktok1");
check(z && z.besuche === 21 && z.konten === 1 && z.zurueck["1"] === 1 && z.zurueck["7"] === 1, "Summen je Kennung: Besuche, Konten, Wiederkehr");
check(z.faellig["1"] === 1 && z.faellig["7"] === 1 && z.faellig["30"] === 0, "fällig: Tag 30 ist am 10. Tag noch nicht erreicht (keine falsche Quote)");
check(Object.keys(z).sort().join() === "besuche,faellig,kennung,konten,zurueck", "die Tabelle enthält nur Summen");

console.log("\n5 · Startseite und Spiel");
const seite = readFileSync(new URL("../client/startseite.html", import.meta.url), "utf8"), spiel = readFileSync(new URL("../client/src/herkunft.ts", import.meta.url), "utf8");
check(/sessionStorage\.setItem\("rift_q"/.test(seite) && !/document\.cookie/.test(seite) && /sendBeacon\(ziel \+ "\/herkunft"/.test(seite), "Startseite: Kennung nur im sessionStorage, Besuch per Beacon an den eigenen Server, kein Cookie");
check(/if \(q\.length <= 1\) return;/.test(seite), "Startseite: mit ?q= allein bleibt man auf der Startseite (keine Weiterleitung ins Spiel)");
check(!/document\.cookie/.test(spiel) && /removeItem\(LS\)/.test(spiel), "Spiel: kein Cookie, Kennung wird auf „weg“ gelöscht");

console.log(f ? `\n✗ ${f} Prüfung(en) fehlgeschlagen` : "\nHerkunft: alles in Ordnung"); process.exit(f ? 1 : 0);
