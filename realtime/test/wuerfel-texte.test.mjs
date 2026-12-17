/*
 * Riftmere – Kampftexte des Würfelspiels nicht im RPG (Hinweis des Nutzers 17.12.): Klassen-Fähigkeiten (Jägermal, Giftklinge, von hinten)
 * und Monster-Kniffe (unterbrochen, verwundbar, erstarrt, flieht, Hilfe, heilt) sieht ein Held mit Kampfwerten (RPG) nicht mehr,
 * ein Held des Würfelspiels (ohne Kampfwerte) weiter; andere Texte (Spezialangriffe …) bleiben für alle. Aufruf: node test/wuerfel-texte.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-wuerfel-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/kampfwerte";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { Sim, kampfwerte, NULL_XP, WUERFEL_TEXTE } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const s = Sim.welt(5, undefined, true);
const rpg = s.beitreten("schildwaechter", 0, { x: 10, y: 10 }, kampfwerte({ ...NULL_XP }, { waffe: "schwert" }, 1)), alt = s.beitreten("schildwaechter", 0, { x: 11, y: 10 });
s.schritt(); const z = s.zustand();
const texte = [...WUERFEL_TEXTE].map((t) => ({ a: "text", id: rpg, t })), andere = { a: "text", id: rpg, t: "Wirbelwind" };
const mit = { ...z, ev: [...z.ev, ...texte, andere] };
const fuerRpg = s.sichtFuer(mit, rpg).ev, fuerAlt = s.sichtFuer(mit, alt).ev;
check(WUERFEL_TEXTE.has("Jägermal") && WUERFEL_TEXTE.has("verwundbar!") && WUERFEL_TEXTE.has("flieht!"), `Liste der Würfelspiel-Texte (${[...WUERFEL_TEXTE].join(", ")})`);
check(!fuerRpg.some((e) => e.a === "text" && WUERFEL_TEXTE.has(e.t)) && fuerRpg.some((e) => e.t === "Wirbelwind"), "RPG-Held: keine Würfelspiel-Texte, der Spezialangriff bleibt");
check(texte.every((x) => fuerAlt.some((e) => e.t === x.t)) && fuerAlt.some((e) => e.t === "Wirbelwind"), "Würfelspiel-Held (ohne Kampfwerte): alle Texte wie bisher");
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
