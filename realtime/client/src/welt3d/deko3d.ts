/*
 * Riftmere – Bewuchs als echte 3D-Modelle, instanziert (Eilauftrag des Nutzers 05.12. über die Leitstelle).
 * Bäume und Büsche der Bibliothek mit modell3d (kategorie „bewuchs“, im Index typ.glb) zeichnet motor.ts als InstancedMesh je Art und Chunk
 * (ein Zeichenaufruf je Art, Teil und Chunk) statt als Bild – aber nur leichte Modelle (die Deko-Modelle von Figuren, img/objekte3d/deko/, 35–89 Dreiecke).
 * Schwere Modelle (die alten Einzelbäume mit rund 2.000 Dreiecken) bleiben wie bisher (eigene Low-Poly-Form aus natur.ts oder Bild).
 *  – Geladen wird beim Start (dekoVorladen, wenige kleine Dateien); was bis dahin nicht da ist, zeigt die Welt wie bisher.
 *  – Geometrie: die Knoten des glb werden in die Geometrie gerechnet (Float32), Unterkante auf 0; Materialien als Lambert wie die übrige Welt (weltglb.ts).
 *  – Farbe: typ.ton = [farbton (Grad), saett, hell] aus modell3d (Bibliothek) färbt das Blattwerk um (ein Material je Art); je Exemplar leicht heller/dunkler.
 *  – Schatten: am Rechner ja, am Handy nein (wie die Bäume in motor.ts). Sichtweite: über die Detailstufe von motor.ts (Büsche früher aus als Bäume).
 */
import * as THREE from "three";
import { gltfLader } from "./gltf";
import { lambert } from "./weltglb";

/** Höchstens so viele Dreiecke, sonst nicht instanziert (die alten Bäume haben rund 2.000) */
export const DEKO_MAX_DREIECKE = 400;
/** Nur Modelle aus diesem Ordner (die leichten Deko-Modelle von Figuren) – die alten Einzelbäume würden sonst beim Start mitgeladen (je rund 100 KB) */
export const DEKO_ORDNER = "img/objekte3d/deko/";
const istDeko = (t: TypDeko): boolean => t.kategorie === "bewuchs" && typeof t.glb === "string" && t.glb.startsWith(DEKO_ORDNER);
export interface DekoTeil { geo: THREE.BufferGeometry; mat: THREE.Material }
export interface DekoVorlage { teile: DekoTeil[]; hoehe: number; dreiecke: number }
type TypDeko = { id: string; kategorie: string; glb?: string; ton?: [number, number, number]; groesse?: [number, number]; massstab?: number };
const fertig = new Map<string, DekoVorlage | null>(), laeuft = new Map<string, Promise<void>>();

/** Attribute als Float32 (KHR_mesh_quantization liefert normalisierte Ganzzahlen – applyMatrix4 schriebe dort falsch zurück) */
function float32(g: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const n of Object.keys(g.attributes)) { const a = g.getAttribute(n) as THREE.BufferAttribute; if (a.array instanceof Float32Array && !(a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) continue;
    const out = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
    g.setAttribute(n, new THREE.BufferAttribute(out, a.itemSize)); }
  return g; }
const dreieckeVon = (g: THREE.BufferGeometry): number => (g.index ? g.index.count : g.getAttribute("position").count) / 3;

/** aus der geladenen Szene: je Mesh (und Material) ein Teil mit eingerechneter Lage, Unterkante auf 0 */
export function dekoAusSzene(szene: THREE.Object3D): DekoVorlage {
  szene.updateMatrixWorld(true); const teile: DekoTeil[] = []; let dreiecke = 0;
  szene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry) return;
    const g = float32(m.geometry.clone()); g.applyMatrix4(m.matrixWorld); dreiecke += dreieckeVon(g);
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    if (mats.length > 1 && g.groups.length) { for (const gr of g.groups) { const t = g.clone(); t.clearGroups(); if (t.index) t.setIndex(Array.from(t.index.array.slice(gr.start, gr.start + gr.count))); teile.push({ geo: t, mat: lambert(mats[gr.materialIndex || 0], m) }); } }
    else teile.push({ geo: g, mat: lambert(mats[0], m) }); });
  const box = new THREE.Box3(); for (const t of teile) { t.geo.computeBoundingBox(); box.union(t.geo.boundingBox!); }
  const unten = Number.isFinite(box.min.y) ? box.min.y : 0;
  for (const t of teile) { t.geo.translate(0, -unten, 0); t.geo.computeBoundingSphere(); t.geo.userData.geteilt = true; }
  return { teile, hoehe: Number.isFinite(box.max.y) ? box.max.y - unten : 1, dreiecke }; }

/** Beim Start: die Modelle aller Bewuchs-Arten mit glb laden (je Adresse einmal). Höchstens ms warten – der Rest kommt später dazu (neue Chunks). */
export function dekoVorladen(typen: TypDeko[], basis = "../", ms = 4000): Promise<void> {
  const urls = [...new Set(typen.filter(istDeko).map((t) => t.glb!))]; if (!urls.length) return Promise.resolve();
  const alle = urls.map((u) => { let p = laeuft.get(u); if (!p) { p = gltfLader().loadAsync(basis + u).then((g) => { const v = dekoAusSzene(g.scene); fertig.set(u, v.dreiecke <= DEKO_MAX_DREIECKE ? v : null); },
        (e) => { console.warn("Bewuchs-Modell fehlt:", u, e); fertig.set(u, null); }); laeuft.set(u, p); } return p; });
  return Promise.race([Promise.all(alle).then(() => undefined), new Promise<void>((ok) => setTimeout(ok, ms))]); }
/** Diese Art instanziert in 3D? (Bewuchs mit leichtem, geladenem Modell) */
export const dekoStatt = (t: TypDeko): boolean => istDeko(t) && Boolean(fertig.get(t.glb!));
export const dekoVorlage = (t: TypDeko): DekoVorlage | null => (t.glb ? fertig.get(t.glb) || null : null);
/** Maßstab je Art (Welt 05.12.): die Deko-Modelle sind rund 30 % niedriger als der bisherige Wald – sie werden auf dieselbe Höhe gebracht wie die
 *  eigene Low-Poly-Form in natur.ts (Bildhöhe / 48 × massstab × 0,85). Ohne Bildgröße: massstab. Kein Feld in der Bibliothek nötig (Bild und Verdeckung bleiben). */
export function dekoMass(t: TypDeko): number { const v = dekoVorlage(t), m = t.massstab || 1;
  return v && v.hoehe > 0.05 && t.groesse && t.groesse[1] > 0 ? ((t.groesse[1] / 48) * m * 0.85) / v.hoehe : m; }

/* Umfärben (typ.ton): nur das Blattwerk – im Atlas der Deko-Modelle das Viertel oben links (fabrik/baum_deko.py; glTF zählt v von oben) */
const HSV = `vec3 deko_rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));
  float d=q.x-min(q.w,q.y); float e=1.0e-10; return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x); }
vec3 deko_hsv2rgb(vec3 c){ vec4 K=vec4(1.,2./3.,1./3.,3.); vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www); return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y); }`;
const gefaerbt = new Map<string, THREE.Material>();
/** Material eines Teils für diese Art (umgefärbt, wenn typ.ton gesetzt; je Art und Teil einmal) */
export function dekoMaterial(t: TypDeko, teil: DekoTeil): THREE.Material {
  const ton = t.ton; if (!ton || (ton[0] === 0 && ton[1] === 1 && ton[2] === 1) || !(teil.mat as THREE.MeshLambertMaterial).map) return teil.mat;
  const k = teil.mat.uuid + "|" + ton.join(","); let m = gefaerbt.get(k);
  if (!m) { const q = (teil.mat as THREE.MeshLambertMaterial).clone(); const [h, s, v] = ton;
    q.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + HSV).replace("#include <map_fragment>", `#include <map_fragment>
      { float maske = step(vMapUv.x, 0.5) * step(vMapUv.y, 0.5); vec3 hsv = deko_rgb2hsv(diffuseColor.rgb);
        hsv.x = fract(hsv.x + ${(h / 360).toFixed(4)} * maske); hsv.y = clamp(hsv.y * (1. + ${(s - 1).toFixed(4)} * maske), 0., 1.); hsv.z = clamp(hsv.z * (1. + ${(v - 1).toFixed(4)} * maske), 0., 1.); diffuseColor.rgb = deko_hsv2rgb(hsv); }`); };
    q.customProgramCacheKey = () => "deko|" + ton.join(","); gefaerbt.set(k, (m = q)); }
  return m; }

/** nur Tests: eine Vorlage direkt setzen */
export function dekoSetzen(url: string, v: DekoVorlage | null): void { fertig.set(url, v); }
