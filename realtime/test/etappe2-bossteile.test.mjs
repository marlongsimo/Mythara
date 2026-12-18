/*
 * Riftmere – Etappe 2: Beute der Skilling-Bosse (Waldgottstab, Steingolembogen, Waldmagier- und Bergmann-Set): Werte, Spezialangriff, +0,5 % Berufs-XP je Teil,
 * +3 unsichtbare Stufen mit dem Set – nur in Welten mit Etappe 2. Aufruf (im Ordner realtime): node test/etappe2-bossteile.test.mjs
 */
process.env.ETAPPE2_WELTEN = "admin";
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-e2-boss-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { GEGENSTAENDE, SETS, aktiveSets } from "./shared/gegenstaende"; export * as I from "./server/src/inventar"; export { SPEZIAL } from "./shared/spezial";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { GEGENSTAENDE: G, SETS, I, SPEZIAL } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
console.log("\nEtappe 2: Beute der Skilling-Bosse");
const st = G.waldgottstab, bg = G.steingolembogen;
check(st && st.waffe.ticks === 5 && st.waffe.reich === 6 && st.waffe.genau === 22 && st.waffe.magieStaerke === 172 && st.anforderung.level === 60 && SPEZIAL[st.spezial].fest === 4 && SPEZIAL[st.spezial].schadenMal === 0.75, "Waldgottstab: Takt 5, Reichweite 6, Genauigkeit 22, Stärke 172; Ranken 4 s, 75 % Schaden");
check(bg && bg.waffe.ticks === 6 && bg.waffe.reich === 8 && bg.waffe.fernAngriff === 55 && bg.waffe.fernStaerke === 128 && SPEZIAL[bg.spezial].senkung === 0.15 && SPEZIAL[bg.spezial].dauer === 10, "Steingolembogen: Takt 6, Reichweite 8, Angriff 55, Stärke 128; Verteidigung −15 % für 10 s");
check(G.waldmagier_robe.abwehr.magie === 24 && G.bergmann_jacke.abwehr.nah === 55 && G.bergmann_hose.abwehr.nah === 30 && G.waldmagier_rock.abwehr.magie === 18, "Rüstungsteile: Werte nach doku/konzepte/etappe2-werte.md");
check(SETS.waldmagier.berufStufen.plus === 3 && SETS.bergmann.berufStufen.beruf === "bergbau", "Sets: +3 Stufen Holzfällerei bzw. Bergbau");
const sb = async (p) => (p.includes("rpg_held?") ? [{ waffe: "schwert", inventar: { angelegt: { brust: "waldmagier_robe", beine: "waldmagier_rock" }, rucksack: [], v: 2 } }] : null);
await I.inventarLaden(sb, "admin:anna"); await I.inventarLaden(sb, "anna");
const a = I.berufVorteil("admin:anna", "holzfaellerei"), b = I.berufVorteil("admin:anna", "bergbau"), n = I.berufVorteil("anna", "holzfaellerei");
check(Math.abs(a.xpMal - 1.01) < 1e-9 && a.stufen === 3, "Admin-Welt, beide Teile: +1 % XP und +3 Stufen Holzfällerei");
check(b.xpMal === 1 && b.stufen === 0, "ein anderer Beruf bekommt nichts");
check(n.xpMal === 1 && n.stufen === 0, "Gegenprobe: in der normalen Welt wirken die Teile nicht");
console.log(f ? `\nEtappe 2 Bossteile: ${f} FEHLER` : "\nEtappe 2 Bossteile: alles in Ordnung"); process.exit(f ? 1 : 0);
