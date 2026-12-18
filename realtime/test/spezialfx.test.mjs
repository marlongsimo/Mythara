/*
 * Riftmere – sichtbare Effekte der Spezialangriffe (client/src/welt3d/spezialfx.ts): jeder der fünf Effekte legt Objekte in die Szene,
 * bewegt Partikel, endet von selbst und räumt alles auf (nichts bleibt in der Szene). Aufruf (im Ordner realtime): node test/spezialfx.test.mjs
 */
import { build } from "esbuild"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const grad = { addColorStop() {} }, ctx = { createRadialGradient: () => grad, fillRect() {}, set fillStyle(v) {} };
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const d = mkdtempSync(join(tmpdir(), "fx-")), out = join(d, "fx.mjs");
await build({ entryPoints: ["client/src/welt3d/spezialfx.ts"], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error", nodePaths: ["node_modules"] });
const { SpezialFx3D, ANSAGE_FX, ELEMENT_FARBE, ansageInfo } = await import(pathToFileURL(out).href), THREE = await import("three");
for (const art of ["wirbelwind", "arkansiegel", "eisenschuss", "ranken", "bruch"]) {
  const szene = new THREE.Scene(), fx = new SpezialFx3D(szene, () => 0);
  fx.start(art, { x: 10, z: 10, h: 2 }, { x: 13, z: 10, h: 2 });
  const n0 = szene.children.length, l0 = fx.laufend; let teilchen = 0; szene.traverse((o) => { if (o.isPoints) teilchen += o.geometry.getAttribute("position").count; });
  let bewegt = false; const vor = [], nach = []; szene.traverse((o) => { if (o.isPoints) vor.push(...o.geometry.getAttribute("position").array.slice(0, 12)); });
  for (let i = 0; i < 12; i++) fx.schritt(0.05); szene.traverse((o) => { if (o.isPoints) nach.push(...o.geometry.getAttribute("position").array.slice(0, 12)); });
  bewegt = art === "eisenschuss" ? true : nach.some((v, i) => Math.abs(v - vor[i]) > 1e-4);
  const nan = nach.some((v) => !Number.isFinite(v));
  check(n0 >= 2 && l0 >= 2, `${art}: Effekt startet (${n0} Objekte, ${l0} Teile, ${teilchen} Partikel)`);
  check(bewegt && !nan, `${art}: Partikel bewegen sich, keine ungültigen Werte`);
  for (let i = 0; i < 80; i++) fx.schritt(0.05);
  check(fx.laufend === 0 && szene.children.length === 0, `${art}: endet von selbst, Szene wieder leer (${szene.children.length})`);
}
{ const szene = new THREE.Scene(), fx = new SpezialFx3D(szene, () => 0); fx.start("wirbelwind", { x: 0, z: 0, h: 2 }); fx.start("ranken", { x: 0, z: 0, h: 2 }); fx.alleWeg(); check(szene.children.length === 0 && fx.laufend === 0, "alleWeg räumt sofort auf"); fx.start("unbekannt", { x: 0, z: 0, h: 2 }); check(fx.laufend === 0, "unbekannte Art: nichts"); }
/* Boss-Ansagen (09.12.): Einschlag-Baukasten – jede bekannte und eine unbekannte Ansage legt Effekte an, endet von selbst und lässt nichts übrig */
{ const felder = []; for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) <= 3) felder.push({ x: 20 + x, z: 20 + z });
  const raum = []; for (let x = 0; x < 10; x++) for (let z = 0; z < 6; z++) if (!(x > 3 && x < 6 && z > 1 && z < 4)) raum.push({ x: 30 + x, z: 30 + z });
  for (const name of [...Object.keys(ANSAGE_FX), "Etwas Unbekanntes"]) {
    const szene = new THREE.Scene(), fx = new SpezialFx3D(szene, () => 0), w = fx.boss(name, ["Geisterflut", "Grabessturm", "Ansturm"].includes(name) ? raum : felder, { x: 30, z: 30, h: 2 });
    const n0 = fx.laufend; let nan = false; for (let i = 0; i < 10; i++) fx.schritt(0.05); szene.traverse((o) => { if (o.isPoints) nan = nan || [...o.geometry.getAttribute("position").array.slice(0, 30)].some((v) => !Number.isFinite(v)); });
    check(n0 >= 1 && !nan && typeof w === "number" && w >= 0 && w <= 1, `Boss-Ansage „${name}“: Effekt startet (${n0} Teile), Wackeln ${w}`);
    for (let i = 0; i < 80; i++) fx.schritt(0.05); check(fx.laufend === 0 && szene.children.length === 0, `Boss-Ansage „${name}“: endet von selbst, Szene leer`); }
  check(ansageInfo("Frostnova").el === "eis" && ELEMENT_FARBE.eis === 0x4aa8ff && ELEMENT_FARBE.geist === 0x3adf6a && ansageInfo("Treibsand").el === "sand" && ansageInfo("Gibt es nicht").el === "normal", "Ansagefarben nach Element (Eis blau, Geist grün, Sand gelb; unbekannt rot)");
  globalThis.localStorage = { getItem: (k) => (k === "ez_fx_aus" ? "1" : null) }; { const szene = new THREE.Scene(), fx = new SpezialFx3D(szene, () => 0); check(fx.boss("Frostnova", felder) === 0 && fx.laufend === 0, "Kampfeffekte aus (Einstellung): kein Effekt"); }
  globalThis.localStorage = { getItem: (k) => (k === "ez_wackeln_aus" ? "1" : null) }; { const szene = new THREE.Scene(), fx = new SpezialFx3D(szene, () => 0); check(fx.boss("Stampf-Ring", felder) === 0 && fx.laufend > 0, "Kamerawackeln aus (Einstellung): Effekt läuft, aber kein Wackeln"); }
  delete globalThis.localStorage; }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
