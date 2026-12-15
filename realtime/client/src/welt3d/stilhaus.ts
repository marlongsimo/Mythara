/*
 * Mythara – Design-Overhaul, Pilot Grenzland (Julian 14.12.): Häuser aus den Castle-Grounds-Modulen (CC0) als fertige Hüllen (Wände, Dach).
 * Die Hüllen baut die Welt-Rolle vorab (werkzeug/welt/stil_huellen/) und legt sie unter img/objekte3d/stil/ ab; huellen.json nennt
 * die Gebiete des Pilots und die Baupläne. Nur dort ersetzt die Hülle die selbst gezeichneten Wände und Dächer (bauten.ts) – Türflügel,
 * Boden, Möbel, Esse, Mühlrad und das Ausblenden des Dachs bleiben wie bisher. Fehlt die Datei oder eine Hülle, baut das Spiel wie bisher (Schalter).
 * Die Hüllen enthalten nur Positionen je Muster und Farbe; Normalen, Farben und UVs rechnet Teile wie bei allen Gebäuden (gleiche Texturen).
 */
import * as THREE from "three";
import { gltfLader } from "./gltf";
import { MUSTER, Teile, type Muster } from "./teile";

type Plan = { gebiete: ([number, number, number, number] | [number, number, number, number, string])[]; plaene: string[]; objekte?: Record<string, { baum?: boolean; reihe?: boolean; skala?: [number, number, number] }> };
export type Huelle = { wand: THREE.Mesh | null; dach: THREE.Mesh | null };
const vorlagen = new Map<string, THREE.Object3D>(), gebaut = new Map<string, Huelle>(), laeuft = new Map<string, Promise<void>>();
let plan: Plan | null = null;

let ordnerStil = "../img/objekte3d/stil/";
/** Beim Start nur huellen.json (Gebiete, Baupläne, Objektarten) – die Modelle selbst lädt erst der Bau eines Chunks, der sie braucht
 *  (huelleKommt/objektKommt): beim Start ganz Riftmere zu laden hielt langsame Rechner minutenlang auf (Browser-Tests der CI, 14.12.) */
export function huellenVorladen(basis = "../", ms = 4000): Promise<void> {
  ordnerStil = basis + "img/objekte3d/stil/";
  const los = new THREE.FileLoader().loadAsync(ordnerStil + "huellen.json").then((t) => { const p = JSON.parse(String(t)) as Plan; plan = p; objListe = p.objekte || {}; }, () => { plan = null; });
  return Promise.race([los, new Promise<void>((ok) => setTimeout(ok, ms))]); }
/** Hülle einmal laden (bei Bedarf) */
function huelleLaden(id: string): Promise<void> { let l = laeuft.get(id);
  if (!l) { l = gltfLader().loadAsync(ordnerStil + encodeURIComponent(id) + ".glb").then((g) => { vorlagen.set(id, g.scene); }, (e) => console.warn("Hülle fehlt:", id, e)); laeuft.set(id, l); }
  return l; }
/** Was gerade lädt (Hüllen und Objektmodelle): der Start wartet darauf noch kurz hinter dem Ladebild, damit nichts sichtbar nachgebaut wird */
export function stilWarten(ms = 4000): Promise<void> { return Promise.race([Promise.all([...laeuft.values(), ...objLaeuft.values()]).then(() => {}), new Promise<void>((ok) => setTimeout(ok, ms))]); }

/** Positionen als Float32 (die Hüllen sind mit Meshopt quantisiert – Int16-Werte vertragen das Verschieben in Hauskoordinaten nicht) */
function alsFloat(geo: THREE.BufferGeometry): THREE.BufferGeometry { const p = geo.attributes.position, f = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { f[i * 3] = p.getX(i); f[i * 3 + 1] = p.getY(i); f[i * 3 + 2] = p.getZ(i); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(f, 3)); if (geo.index) g.setIndex(geo.index.clone()); return g; }
const gebiet = (x: number, y: number) => (plan ? plan.gebiete.find(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1) : undefined);
const imPilot = (x: number, y: number) => Boolean(gebiet(x, y));
/** Datei für den Bauplan an der Stelle: im Gebiet mit Regionsstil <plan>@<stil>, wenn es sie gibt (Häuser anderer Familien im Regionsstil) */
const schluessel = (planId: string, x: number, y: number) => { const g = gebiet(x, y), st = g && g[4]; return st && plan!.plaene.includes(planId + "@" + st) ? planId + "@" + st : planId; };
export const huelleDa = (planId: string, x = 0, y = 0): boolean => vorlagen.has(plan ? schluessel(planId, x, y) : planId);
/** Kam die Hülle beim Bauen noch nicht rechtzeitig (Start höchstens 4 s), meldet dies, wann sie da ist – dann baut motor.ts das Haus neu */
export function huelleKommt(planId: string, x: number, y: number): Promise<void> | null {
  if (!imPilot(x, y)) return null; const k = schluessel(planId, x, y); if (vorlagen.has(k) || !plan!.plaene.includes(k)) return null; return huelleLaden(k); }
/** Hülle für einen Bauplan an der Stelle (x, y) – nur im Pilotgebiet und wenn geladen */
export function huelleFuer(planId: string, x: number, y: number): Huelle | null {
  if (!imPilot(x, y)) return null; planId = schluessel(planId, x, y);
  let h = gebaut.get(planId);
  if (!h) { const v = vorlagen.get(planId); if (!v) return null;
    v.updateMatrixWorld(true); const teile = { huelle: new Teile(), dach: new Teile() };
    v.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; let dach = false; for (let p: THREE.Object3D | null = m; p; p = p.parent) if (p.name === "dach") dach = true;
      const mat = m.material as THREE.MeshBasicMaterial, mu = (mat.name || "").replace("muster_", "") as Muster;
      teile[dach ? "dach" : "huelle"].add(alsFloat(m.geometry), mat.color.clone(), m.matrixWorld, { muster: MUSTER.includes(mu) ? mu : "glatt", schwanken: 0.03 }); });
    const netz = (t: Teile) => { if (t.leer) return null; const n = t.netz(); n.geometry.userData.geteilt = true; /* je Bauplan einmal gerechnet, beim Abbau eines Chunks nicht freigeben */ return n; };
    h = { wand: netz(teile.huelle), dach: netz(teile.dach) }; gebaut.set(planId, h); }
  return { wand: h.wand ? h.wand.clone() : null, dach: h.dach ? h.dach.clone() : null }; }

/* ───────── Objekte (Bäume, Zäune, Palisaden, Brunnen, Kleinkram) aus den eigenen Pipelines (Natur, Props, Mauer- und Brückenbaukasten) ─────────
 * huellen.json → objekte: { typId: { baum?, skala? } }, Modelle unter img/objekte3d/stil/obj/<typId>.glb (Fußpunkt unten Mitte, auf Zielhöhe).
 * Fehlt etwas, bleibt das bisherige Modell (Schalter). */
export type ObjektVorlage = { baum: boolean; reihe: boolean; laenge: number; skala: [number, number, number]; teile: { geo: THREE.BufferGeometry; mat: THREE.Material }[] };
const objVorlagen = new Map<string, ObjektVorlage>(), objLaeuft = new Map<string, Promise<void>>(), objFertig = new Set<string>();
let objListe: Record<string, { baum?: boolean; reihe?: boolean; skala?: [number, number, number] }> = {};
function objektLaden(ordner: string, id: string, e: { baum?: boolean; reihe?: boolean; skala?: [number, number, number] }): Promise<void> {
  return gltfLader().loadAsync(ordner + "obj/" + id + ".glb").then((g) => { g.scene.updateMatrixWorld(true); const teile: ObjektVorlage["teile"] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const alt = m.material as THREE.MeshStandardMaterial, geo = alsFloat(m.geometry);
      const nr = m.geometry.attributes.normal; if (nr) { const f = new Float32Array(nr.count * 3); for (let i = 0; i < nr.count; i++) { f[i * 3] = nr.getX(i); f[i * 3 + 1] = nr.getY(i); f[i * 3 + 2] = nr.getZ(i); } geo.setAttribute("normal", new THREE.BufferAttribute(f, 3)); } else geo.computeVertexNormals(); /* quantisiert: erst Float, dann drehen */
      const uv = m.geometry.attributes.uv; if (uv) { const f = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { f[i * 2] = uv.getX(i); f[i * 2 + 1] = uv.getY(i); } geo.setAttribute("uv", new THREE.BufferAttribute(f, 2)); }
      const vc = m.geometry.attributes.color; if (vc) { const f = new Float32Array(vc.count * 3); for (let i = 0; i < vc.count; i++) { f[i * 3] = vc.getX(i); f[i * 3 + 1] = vc.getY(i); f[i * 3 + 2] = vc.getZ(i); } geo.setAttribute("color", new THREE.BufferAttribute(f, 3)); } /* Eckenfarben der eigenen Pipelines (Abnutzung, Moos) */
      geo.applyMatrix4(m.matrixWorld); geo.userData.geteilt = true; /* je Art einmal, beim Abbau eines Chunks nicht freigeben */
      const mat = new THREE.MeshLambertMaterial({ color: alt.color, map: alt.map || null, alphaTest: alt.alphaTest || 0, side: alt.side, vertexColors: Boolean(vc), emissive: alt.emissive || new THREE.Color(0, 0, 0), emissiveMap: alt.emissiveMap || null });
      if (e.baum && mat.alphaTest > 0 && /Leaves|Leaf|Laub/i.test(alt.name || "")) { /* Laub: Normalen zeigen von der Krone nach außen – auf der Rückseite einer Karte nicht umdrehen (sonst schwarze Flecken) */
        mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace(/normal \*= faceDirection;/g, "")); };
        mat.customProgramCacheKey = () => "laub"; }
      teile.push({ geo, mat }); });
    const bb = new THREE.Box3().setFromObject(g.scene); objVorlagen.set(id, { baum: Boolean(e.baum), reihe: Boolean(e.reihe), laenge: Math.max(0.2, bb.max.x - bb.min.x), skala: e.skala || [1, 1, 1], teile }); }, (err) => console.warn("Objektmodell fehlt:", id, err)); }
/** Vorlage für eine Objektart an der Stelle (x, y) – nur im Pilotgebiet und wenn geladen */
/** Objektart an der Stelle: im Gebiet mit Regionsstil <art>@<stil>, wenn es sie gibt (Bäume und Zäune je Region) */
const objSchluessel = (typId: string, x: number, y: number) => { const g = gebiet(x, y), st = g && g[4]; return st && objListe[typId + "@" + st] ? typId + "@" + st : typId; };
export function objektVorlage(typId: string, x: number, y: number): ObjektVorlage | null { if (!imPilot(x, y)) return null; typId = objSchluessel(typId, x, y); if (!objListe[typId]) return null; return objVorlagen.get(typId) || null; }
/** Kam das Modell beim Bauen noch nicht: wann es da ist (motor.ts baut den Chunk dann neu) */
export function objektKommt(typId: string, x: number, y: number): Promise<void> | null { if (!imPilot(x, y)) return null; typId = objSchluessel(typId, x, y); if (!objListe[typId] || objFertig.has(typId)) return null; /* fertig (auch wenn fehlgeschlagen): kein neuer Bau */
  let l = objLaeuft.get(typId); if (!l) { l = objektLaden(ordnerStil, typId, objListe[typId]).finally(() => objFertig.add(typId)); objLaeuft.set(typId, l); } return l; }
