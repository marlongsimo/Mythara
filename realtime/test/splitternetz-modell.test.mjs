/*
 * Riftmere – Splitterstein-Modell je Spieler (Etappe 1, client/src/splitternetz.ts steinMarkeDa/steinSchluessel; Wunsch des Nutzers 04.12.).
 * Welt markiert den ungebundenen Stein „ausbau_bis: splitterstein_<id>“ und den gebundenen „ausbau: splitterstein_<id>“ (Marke „ab|bis“).
 * Geprüft: ungebunden → nur das normale Modell; nach dem Binden (Merker) → nur das gebundene; andere Marken unberührt; Schlüssel ändert sich.
 * Aufruf (im Ordner realtime): node test/splitternetz-modell.test.mjs
 */
import { build } from "esbuild"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^\.\/(inventar|welt|aktionsmenue)$/ }, (a) => ({ path: a.path, namespace: "stub" }));
  b.onResolve({ filter: /etappe1$/ }, (a) => ({ path: a.path, namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ loader: "js", contents: /etappe1/.test(a.path) ? "export const ETAPPE1_AN = true;"
    : /inventar/.test(a.path) ? "export const inventar = () => globalThis.__inv;" : /welt/.test(a.path) ? "export const questStandB = () => ''; export const chatSystem = () => {}; export const steinBinden = () => {};" : "export const aktionsMenue = () => {};" })); } };
const code = (await build({ entryPoints: ["client/src/splitternetz.ts"], bundle: true, write: false, format: "cjs", platform: "node", logLevel: "error", plugins: [stub] })).outputFiles[0].text;
globalThis.addEventListener = () => {}; globalThis.__inv = { merker: [] };
const m = { exports: {} }; new Function("module", "exports", "require", code)(m, m.exports, require); const { steinMarkeDa, steinSchluessel } = m.exports;
const UNGEB = "|splitterstein_nordsaum", GEB = "splitterstein_nordsaum|";
check(steinMarkeDa(UNGEB) === true && steinMarkeDa(GEB) === false, "ungebunden: normales Modell da, gebundenes nicht");
const k1 = steinSchluessel(); globalThis.__inv = { merker: ["splitterstein_nordsaum"] };
check(steinMarkeDa(UNGEB) === false && steinMarkeDa(GEB) === true, "gebunden: nur das gebundene Modell");
check(steinSchluessel() !== k1, "Schlüssel ändert sich nach dem Binden (Welt zeichnet neu)");
check(steinMarkeDa("burg|") === undefined && steinMarkeDa(undefined) === undefined, "andere Marken (Stadtstufen) unberührt");
check(steinMarkeDa("|splitterstein_graufurt") === true, "anderer Stein bleibt ungebunden");
console.log(f ? `${f} Fehler` : "Splitterstein-Modell: alles in Ordnung"); process.exit(f ? 1 : 0);
