/*
 * Riftmere – Weltzustand je Welt (Entscheidung des Nutzers 07.12., KANON): gefällte Bäume, leere Adern … und Bodenbeute gelten nur in der Welt,
 * in der es passiert ist (Riftmere 1 = "beta", Riftmere Admin = "admin"). Prüft den gemeinsamen Sammel-Kern (server/src/sammeln.ts) am Beispiel Holz
 * mit echtem Inventar (Ersatz-Datenbank) und von Hand gestellter Zeit, dazu den Boden (inventar.ts). Riftmere 1 verhält sich wie bisher.
 * Aufruf (im Ordner realtime): node test/weltzustand.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.HOLZ_FALL = "100"; process.env.HOLZ_KERN = "0"; process.env.HOLZ_TAKT_MS = "0";
const datei = join(tmpdir(), `riftmere-weltzustand-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/holz"; export { inventarLaden, bodenDazu, bodenSicht, bodenAufheben, LOOT } from "./server/src/inventar"; export { wuerfelSetzen } from "./server/src/sammeln";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const H = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const ECHT = "00000000-0000-0000-0000-00000000c081", AD = "admin:00000000-0000-0000-0000-00000000a081";
const held = { geschlecht: "mann", frisur: "kurz", bart: "ohne", haarfarbe: "grau", hautfarbe: "hell", waffe: "schwert", quests: {}, created_at: "2020-01-01T00:00:00Z", inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: ["holzbeil_training"], v: 2 } };
const sb = async (pfad) => (pfad.startsWith("/rest/v1/rpg_held?") ? [JSON.parse(JSON.stringify(held))] : true);
await H.inventarLaden(sb, ECHT); await H.inventarLaden(sb, AD);
const EICHE = H.HOLZBAEUME.find((b) => b.art === "eiche");
const bote = new Map(), sp = (nutzer) => ({ nutzer, gast: false, wx: EICHE.x + 1, wy: EICHE.y }), r1 = sp(ECHT), ad = sp(AD), r1b = sp("00000000-0000-0000-0000-00000000c082");
for (const s of [r1, ad, r1b]) bote.set(s, []);
H.holzEinrichten({ sb, senden: (s, m) => bote.get(s).push(m), alle: () => [r1, ad, r1b] }); H.wuerfelSetzen(() => 0);
const baeume = (s) => bote.get(s).filter((m) => m.t === "baeume"), weg = (w) => H.gefaellte(undefined, w).map(([id]) => id);
let t = Date.now();

console.log("\nRiftmere 1 fällt die Eiche – in der Admin-Welt steht sie noch");
check(H.holzStart(r1, EICHE.id) === null, "Riftmere 1: Holzfällen an der Eiche beginnt"); H.holzTakt(t += 10);
check(weg("beta").includes(EICHE.id) && !weg("admin").includes(EICHE.id), "Riftmere 1: Stumpf · Admin-Welt: Baum steht");
check(baeume(r1).length === 1 && baeume(r1b).length === 1 && baeume(ad).length === 0, "Meldung nur an die Spieler von Riftmere 1, nicht an die Admin-Welt");
check(H.holzStart(ad, EICHE.id) === null, "Admin-Welt: an derselben Eiche kann man fällen");
check(H.gefaellte().map(([id]) => id).includes(EICHE.id), "ohne Weltangabe: Riftmere 1 (wie bisher)");

console.log("\nDie Admin-Welt fällt sie auch – getrennte Zustände, Nachwachsen je Welt");
H.holzTakt(t += 10); check(weg("admin").includes(EICHE.id) && baeume(ad).length === 1 && baeume(r1).length === 1, "Admin-Welt: jetzt auch Stumpf, Meldung nur an die Admin-Welt");
const NACH_S = H.gefaellte(t, "admin")[0][1]; /* Eiche: 20 s (shared/holz.ts) */
H.holzTakt(t = t + NACH_S * 1000 - 5); /* Riftmere 1 fiel 10 ms früher: dort wächst sie gerade nach, in der Admin-Welt noch nicht */
check(!weg("beta").includes(EICHE.id) && weg("admin").includes(EICHE.id), "Riftmere 1 wächst zuerst nach (eigene Uhr), die Admin-Welt noch nicht");
check(baeume(r1).length === 2 && baeume(ad).length === 1, "Nachwachsen gemeldet nur in Riftmere 1");
H.holzTakt(t += 20); check(!weg("admin").includes(EICHE.id) && baeume(ad).length === 2 && baeume(r1).length === 2, "dann die Admin-Welt – nur dort gemeldet");

console.log("\nBodenbeute je Welt");
{ const wo = { x: EICHE.x + 1, y: EICHE.y }, b1 = H.bodenDazu("waldmark", wo.x, wo.y, "splitter", 5, "", H.LOOT), b2 = H.bodenDazu("waldmark", wo.x, wo.y, "splitter", 7, AD, H.LOOT, Date.now() - H.LOOT.privat - 1);
  const sieht = (n) => H.bodenSicht("waldmark", n, Date.now(), wo).map((d) => d.i);
  check(b1.welt === "beta" && b2.welt === "admin", "Bodenbeute merkt sich ihre Welt (aus dem Besitzer)");
  check(sieht(ECHT).includes(b1.id) && !sieht(ECHT).includes(b2.id) && sieht("").includes(b1.id), "Riftmere 1 (auch Gäste) sieht nur Riftmere-1-Beute");
  check(sieht(AD).includes(b2.id) && !sieht(AD).includes(b1.id), "Admin-Welt sieht nur Admin-Beute");
  check(H.bodenAufheben(sb, ECHT, "waldmark", b2.id, wo.x, wo.y) !== null && H.bodenAufheben(sb, AD, "waldmark", b1.id, wo.x, wo.y) !== null, "über die Weltgrenze aufheben: abgelehnt (beide Richtungen)");
  check(H.bodenAufheben(sb, AD, "waldmark", b2.id, wo.x, wo.y) === null, "in der eigenen Welt: aufgehoben"); }

console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
