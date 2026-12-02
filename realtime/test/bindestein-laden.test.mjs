/*
 * Riftmere – Bindestein (Leitstelle 02.12.): Mit dem Waldsäbel (selten, Quest-Waffe) zeigte das Fenster „Level 1“ – alle Lade-Kacheln trugen das Bild der
 * angelegten Waffe, auch „Waffe entladen“ (Level 1). Geprüft: je angelegter Waffe zeigt das Fenster nur das passende Lade-Rezept, mit dem Level aus WAFFE_LADEN
 * (Kanon: selten 20, episch 35, legendär 45, mythisch 65; Stufe 70: 70) – dasselbe, das der Server verlangt; Entladen steht unter eigener Überschrift.
 * Aufruf (im Ordner realtime): node test/bindestein-laden.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-bindestein-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { rezepteAn } from "./shared/handwerk"; export { WAFFE_LADEN } from "./shared/splitterbinden"; export { GEGENSTAENDE } from "./shared/gegenstaende"; export { ladeRezeptPasst, anzeigeGruppe } from "./client/src/welt3d/laderezepte";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { rezepteAn, WAFFE_LADEN, GEGENSTAENDE, ladeRezeptPasst, anzeigeGruppe } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const R = rezepteAn("bindestein"), laden = (w) => R.filter((r) => r.ergebnis === "ladung:@waffe" && ladeRezeptPasst(r, w));
console.log("\nBindestein: Waffe laden nach der angelegten Waffe");
{ const l = laden("waldsaebel"); check(GEGENSTAENDE.waldsaebel.seltenheit === "selten" && l.length >= 1 && l.every((r) => r.fuer === "selten" && r.level >= 20) && l.some((r) => r.level === 20),
  `Waldsäbel (selten): nur „Ladung für die seltene Waffe“, Level ${[...new Set(l.map((r) => r.level))].join("/")} (Kanon 20; 55 = mit Grünlicht-Kern)`); }
for (const sel of Object.keys(WAFFE_LADEN)) { const w = Object.values(GEGENSTAENDE).find((g) => g.platz === "waffe" && g.seltenheit === sel && !g.passiv); if (!w) { check(false, `keine ${sel}e Waffe gefunden`); continue; }
  const l = laden(w.id); check(l.length >= 1 && l.every((r) => r.fuer === sel && r.level >= WAFFE_LADEN[sel].level), `${w.name} (${sel}): Lade-Rezepte nur „${sel}“, Level ${[...new Set(l.map((r) => r.level))].join("/")}`); }
{ const w = Object.values(GEGENSTAENDE).find((g) => g.platz === "waffe" && g.passiv); if (w) { const l = laden(w.id); check(l.length === 1 && l[0].fuer === "stufe70" && l[0].level === 70, `${w.name} (Stufe 70): nur das Stufe-70-Rezept, Level 70`); } }
{ const w = Object.values(GEGENSTAENDE).find((g) => g.platz === "waffe" && (!g.seltenheit || g.seltenheit === "gewoehnlich")); if (w) check(laden(w.id).length === 0, `${w.name} (gewöhnlich): kein Lade-Rezept`); }
check(laden(null).length >= 9, "ohne angelegte Waffe: alle Lade-Rezepte zum Nachsehen");
check(R.every((r) => !(r.ergebnis === "ladung:@waffe" && r.level < 20)), "kein Lade-Rezept für Waffen unter Level 20");
{ const e = R.find((r) => r.ergebnis === "entladen:@waffe"); check(e && anzeigeGruppe(e) === "Waffe entladen" && R.filter((r) => r.ergebnis === "ladung:@waffe").every((r) => anzeigeGruppe(r) === "Waffe laden"), "„Waffe entladen“ (Level 1) unter eigener Überschrift, nicht bei „Waffe laden“"); }
console.log(f ? `\nBindestein: ${f} FEHLER` : "\nBindestein: alles in Ordnung"); process.exit(f ? 1 : 0);
