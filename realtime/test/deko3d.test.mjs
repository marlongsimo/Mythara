/*
 * Riftmere – Bewuchs als instanzierte 3D-Modelle (client/src/welt3d/deko3d.ts, Eilauftrag 05.12.), ohne Browser:
 *  – nur Bewuchs aus img/objekte3d/deko/ (die alten schweren Bäume nicht, auch nicht geladen), nur bis DEKO_MAX_DREIECKE
 *  – Geometrie: Lage der Knoten eingerechnet, Float32 (auch aus quantisierten Attributen), Unterkante auf 0, als geteilt markiert
 *  – Umfärben (ton): eigenes Material je Art, ohne ton das gemeinsame
 *  – motor.ts setzt sie als InstancedMesh je Art und Viertel, mit Detailstufe (Büsche früher aus)
 * Aufruf: node test/deko3d.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-deko3d-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as D from "./client/src/welt3d/deko3d"; export * as THREE from "three";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error", define: { "matchMedia": "undefined" } });
const { D, THREE } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };

console.log("\nGeometrie");
{ const szene = new THREE.Group(), knoten = new THREE.Group(); knoten.position.set(0, 2, 0); knoten.scale.setScalar(2); szene.add(knoten);
  const g = new THREE.BoxGeometry(1, 1, 1); /* Lage -0,5 … 0,5; im Knoten ×2 und +2 → 1 … 3 */
  const q = new Int16Array(g.getAttribute("position").count * 3); const p = g.getAttribute("position"); for (let i = 0; i < p.count * 3; i++) q[i] = Math.round(p.array[i] * 32767);
  g.setAttribute("position", new THREE.BufferAttribute(q, 3, true)); /* wie KHR_mesh_quantization */
  knoten.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x336633 })));
  const v = D.dekoAusSzene(szene), t = v.teile[0], pos = t.geo.getAttribute("position"); t.geo.computeBoundingBox(); const b = t.geo.boundingBox;
  check(v.teile.length === 1 && v.dreiecke === 12, `ein Teil, ${v.dreiecke} Dreiecke`);
  check(pos.array instanceof Float32Array, "Attribute als Float32 (aus quantisierten Werten)");
  check(Math.abs(b.min.y) < 1e-3 && Math.abs(v.hoehe - 2) < 1e-3 && Math.abs(b.max.x - 1) < 1e-3, `Lage eingerechnet, Unterkante 0, Höhe ${v.hoehe.toFixed(2)}`);
  check(t.geo.userData.geteilt === true, "Geometrie als geteilt markiert (Chunk-Abbau gibt sie nicht frei)");
  check(t.mat.type === "MeshLambertMaterial", "Material als Lambert wie die übrige Welt");
  check(g.getAttribute("position").array instanceof Int16Array, "Vorlage selbst unverändert"); }

console.log("\nWelche Arten");
{ const v = { teile: [{ geo: new THREE.BufferGeometry(), mat: new THREE.MeshLambertMaterial({ map: new THREE.Texture() }) }], hoehe: 1, dreiecke: 40 };
  D.dekoSetzen("img/objekte3d/deko/busch-deko-rund.glb", v);
  const busch = { id: "stil_busch_01", kategorie: "bewuchs", glb: "img/objekte3d/deko/busch-deko-rund.glb" };
  check(D.dekoStatt(busch), "Bewuchs mit Deko-Modell: instanziert");
  check(!D.dekoStatt({ ...busch, kategorie: "deko" }), "andere Kategorie: nicht (bleibt bei weltglb.ts)");
  check(!D.dekoStatt({ ...busch, glb: "img/objekte3d/baum-laub.glb" }), "alter schwerer Baum (außerhalb von deko/): nicht");
  check(!D.dekoStatt({ ...busch, glb: "img/objekte3d/deko/fehlt.glb" }), "nicht geladen: nicht (Welt wie bisher)");
  D.dekoSetzen("img/objekte3d/deko/zu-schwer.glb", null); check(!D.dekoStatt({ ...busch, glb: "img/objekte3d/deko/zu-schwer.glb" }), "zu schwer/fehlerhaft (null): nicht");
  await D.dekoVorladen([{ id: "alt", kategorie: "bewuchs", glb: "img/objekte3d/baum-laub.glb" }], "../", 50);
  check(!D.dekoStatt({ ...busch, glb: "img/objekte3d/baum-laub.glb" }), "Vorladen lädt alte Bäume gar nicht erst");
  const m0 = D.dekoMaterial(busch, v.teile[0]), m1 = D.dekoMaterial({ ...busch, ton: [-40, 1.2, 0.9] }, v.teile[0]), m2 = D.dekoMaterial({ ...busch, ton: [-40, 1.2, 0.9] }, v.teile[0]);
  check(m0 === v.teile[0].mat && m1 !== m0 && m1 === m2 && typeof m1.onBeforeCompile === "function", "ton: eigenes Material je Art (einmal), ohne ton das gemeinsame");
  check(D.DEKO_MAX_DREIECKE <= 400, `Grenze ${D.DEKO_MAX_DREIECKE} Dreiecke`);
  /* Höhe wie der bisherige Wald (Welt 05.12.): Eiche 351 px → 6,2 Felder; das Modell (Höhe 1) wird entsprechend gestreckt */
  const eiche = { ...busch, id: "stil_eiche_01", groesse: [317, 351], massstab: 1 }, h = 351 / 48 * 0.85;
  check(Math.abs(D.dekoMass(eiche) * v.hoehe - h) < 1e-6, `Höhe wie der alte Wald: ${(D.dekoMass(eiche) * v.hoehe).toFixed(2)} Felder`);
  check(Math.abs(D.dekoMass({ ...eiche, massstab: 1.5 }) * v.hoehe - h * 1.5) < 1e-6, "massstab der Bibliothek wirkt weiter mit");
  check(D.dekoMass({ ...busch, groesse: undefined, massstab: 2 }) === 2, "ohne Bildgröße: nur massstab"); }

console.log("\nmotor.ts");
{ const s = readFileSync(new URL("../client/src/welt3d/motor.ts", import.meta.url), "utf8");
  check(/await dekoVorladen\(this\.ix\.typen\)/.test(s), "Vorladen beim Start (vor dem ersten Chunk)");
  check(/if \(dekoStatt\(typ\)\)[^\n]*\n[^\n]*deko\.set\(gk, g\)/.test(s) && s.indexOf("if (dekoStatt(typ))") < s.indexOf("const geo = modell(typ);"), "Deko vor der eigenen Low-Poly-Form und dem Bild");
  check(/new THREE\.InstancedMesh\(teil\.geo, dekoMaterial\(typ, teil\), g\.m\.length\)/.test(s), "ein InstancedMesh je Art, Viertel und Teil");
  check(/im\.castShadow = !HANDY && !klein/.test(s), "Schatten: nur Bäume, nicht am Handy");
  check(/const sk = dekoMass\(typ\) \* sk0/.test(s), "Instanz-Skalierung mit dekoMass (Höhe wie der alte Wald)");
  check(/lodMal = klein \? 1 : 1\.8/.test(s) && /this\.lodAb \* \(o\.userData\.lodMal \|\| 1\)/.test(s), "Sichtweite über die Detailstufe (Büsche früher aus als Bäume)");
  check(/computeBoundingSphere\(\)/.test(s.slice(s.indexOf("for (const [gk, g] of deko)"))), "Hüllkugel für das Frustum-Culling"); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
