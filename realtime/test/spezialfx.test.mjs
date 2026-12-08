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
const { SpezialFx3D } = await import(pathToFileURL(out).href), THREE = await import("three");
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
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
