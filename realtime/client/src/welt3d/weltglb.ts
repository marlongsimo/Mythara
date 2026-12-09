/*
 * Riftmere – Weltobjekte mit eigenem 3D-Modell (#231): Objekte der Bibliothek mit modell3d (169 Stück, z. B. das Splitterbecken im Thronsaal)
 * zeigt die 3D-Welt als glb statt als gemaltes Bild (das stand mit seinem Anker am Boden, die untere Hälfte steckte im Boden).
 * Die Modelle sind in Feldern gebaut (1 Einheit = 1 Feld, wie die Kollision) – sie stehen in ihrer eigenen Größe × Maßstab, die Unterkante auf dem Boden.
 * Je Adresse wird das glb einmal geladen; jedes Objekt ist ein Klon mit geteilter Geometrie (userData.geteilt: der Chunk gibt sie beim Abbauen nicht frei).
 */
import * as THREE from "three";
import { gltfLader } from "./gltf";

/** Welche Objektarten als glb kommen: alle mit modell3d, außer Bewuchs (Bäume, Büsche – rund 5000 Stück, bis 39 je Chunk; als Einzelmodelle zu teuer fürs Handy,
 *  sie bleiben vorerst beim Bild, bis es sie instanziert gibt) */
export const glbStatt = (t: { glb?: string; kategorie: string }): boolean => Boolean(t.glb) && t.kategorie !== "bewuchs";
export interface GlbVorlage { obj: THREE.Object3D; unten: number; /** Animationen im glb (z. B. „kreisen“ am gebundenen Splitterstein) – laufen in Schleife */ clips: THREE.AnimationClip[]; /** vorgewärmt (Shader übersetzt) */ warm?: boolean }
const vorlagen = new Map<string, Promise<GlbVorlage | null>>();
const HANDY = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
/** Stocken beim Rennen am Handy (Leitstelle 02.12.): die glb bringen PBR-Materialien (MeshStandardMaterial) mit – neue Shader-Programme, die beim ersten Auftauchen
 *  mitten im Lauf übersetzt werden, und teurere Lichtrechnung. Die übrige Welt rechnet mit Lambert; die Modelle bekommen dasselbe (Farbe, Bild, Vertexfarben bleiben),
 *  gleiche Materialien werden geteilt. */
const lamberts = new Map<string, THREE.MeshLambertMaterial>();
export function lambert(q: THREE.Material, m: THREE.Mesh): THREE.Material {
  const s = q as THREE.MeshStandardMaterial; if (!s || !(s as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial) return q;
  const vc = Boolean(m.geometry && m.geometry.getAttribute("color")), k = [s.color.getHexString(), s.map ? s.map.uuid : "", vc ? 1 : 0, s.transparent ? s.opacity : 1, s.alphaTest, s.side, s.emissive ? s.emissive.getHexString() : "", s.emissiveIntensity ?? 1, s.emissiveMap ? s.emissiveMap.uuid : ""].join("|");
  let l = lamberts.get(k); if (!l) { l = new THREE.MeshLambertMaterial({ color: s.color.clone(), map: s.map, vertexColors: vc, transparent: s.transparent, opacity: s.opacity, alphaTest: s.alphaTest, side: s.side, emissive: s.emissive ? s.emissive.clone() : undefined, emissiveIntensity: s.emissiveIntensity, emissiveMap: s.emissiveMap }); l.name = s.name; lamberts.set(k, l); }
  return l; }
/** Vorwärmen (Leitstelle 02.12., Stocken beim Rennen): eine frisch geladene Vorlage wird erst mit renderer.compileAsync übersetzt (Shader, mit den Lichtern der Szene),
 *  bevor ein Klon in die Welt kommt – sonst übersetzt der Browser beim ersten Zeichnen mitten im Lauf (unter iOS ein spürbarer Hänger). motor.ts / welt3d.ts melden sich an. */
let waerme: { r: THREE.WebGLRenderer; kamera: THREE.Camera; szene: THREE.Scene } | null = null;
export function vorwaermenMit(r: THREE.WebGLRenderer, kamera: THREE.Camera, szene: THREE.Scene): void { waerme = { r, kamera, szene }; }
/** für Prüfungen: so viele Vorlagen sind vorgewärmt */
export const vorwaermStand = { fertig: 0 };
function vorwaermen(v: GlbVorlage): Promise<GlbVorlage> { const W = waerme; if (!W || typeof W.r.compileAsync !== "function") return Promise.resolve(v);
  return W.r.compileAsync(v.obj, W.kamera, W.szene).then(() => { vorwaermStand.fertig++; v.warm = true; return v; }, () => v); /* scheitert es, wie bisher: beim ersten Zeichnen */ }
/** Die Vorlage laden (einmal je Adresse). basis: Weg von der Seite zu img/ („../“) */
export function glbVorlage(url: string, basis = "../"): Promise<GlbVorlage | null> {
  let p = vorlagen.get(url);
  if (!p) { p = gltfLader().loadAsync(basis + url).then((g) => { const obj = g.scene;
      obj.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = !HANDY; m.receiveShadow = true; /* Handy: kein Schatten (wie die Bäume in motor.ts) – jedes Material ist ein Zeichenaufruf mehr in der Schattenkarte */ if (m.geometry) m.geometry.userData.geteilt = true;
        m.material = Array.isArray(m.material) ? m.material.map((q) => lambert(q, m)) : lambert(m.material, m); });
      obj.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(obj); return vorwaermen({ obj, unten: Number.isFinite(box.min.y) ? box.min.y : 0, clips: g.animations || [] }); })
      .catch((e) => { console.warn("Weltobjekt-Modell fehlt:", url, e); return null; });
    vorlagen.set(url, p); }
  return p; }
/** Ein Weltobjekt mit glb setzen: sofort eine leere Gruppe an der Stelle (für den Abbau des Chunks), das Modell kommt nach dem Laden hinein.
 *  sk: Maßstab (Bibliothek × Platzierung), drGrad: Drehung im Uhrzeigersinn von oben (#148). Fehlt das glb, ruft es ersatz() (das Bild wie bisher). */
export function glbSetzen(szene: THREE.Object3D, liste: THREE.Object3D[], url: string, x: number, gy: number, y: number, sk: number, drGrad: number, ersatz?: () => void, basis = "../"): THREE.Group {
  const g = new THREE.Group(); g.name = "weltglb:" + url; g.position.set(x, gy, y); g.rotation.y = -(drGrad * Math.PI) / 180; g.scale.setScalar(sk); szene.add(g); liste.push(g);
  void glbVorlage(url, basis).then((v) => { if (!g.parent) return; /* Chunk schon wieder abgebaut */ if (!v) { if (ersatz) ersatz(); return; }
    const c = v.obj.clone(true); c.position.y -= v.unten; g.add(c); g.userData.geladen = true;
    if (v.clips.length) { const m = new THREE.AnimationMixer(c), clip = v.clips[0], ak = m.clipAction(clip); ak.setLoop(THREE.LoopRepeat, Infinity); ak.play(); m.setTime(Math.random() * clip.duration); /* nicht alle im Gleichtakt */ LAUFEND.set(g, m); }
    if (PRUEFEN) { g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g); const mats: string[] = []; g.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const q of ([] as THREE.Material[]).concat(m)) mats.push(q.type); }); GESETZT.push({ url, x, y, anim: v.clips[0] ? v.clips[0].name : undefined, boden: gy, unten: box.min.y, oben: box.max.y, warm: Boolean(v.warm), mats }); } });
  return g; }
/* für Prüfungen (test/weltglb-ui.test.mjs): welche Modelle stehen wo, Unterkante gegen den Boden */
const PRUEFEN = typeof window !== "undefined" && /[?&]pruefen=1/.test(location.search), GESETZT: { url: string; x: number; y: number; boden: number; unten: number; oben: number; warm: boolean; mats: string[]; anim?: string }[] = [];
if (PRUEFEN) { (window as unknown as { EZ_WELTGLB?: typeof GESETZT }).EZ_WELTGLB = GESETZT; (window as unknown as { EZ_WELTGLB_WARM?: typeof vorwaermStand }).EZ_WELTGLB_WARM = vorwaermStand; }
/* Animationen der Weltobjekte (Figuren 02.12.: Splitterstein gebunden – „kreisen“, der Kristallkranz dreht sich in 8 s einmal) */
const LAUFEND = new Map<THREE.Object3D, THREE.AnimationMixer>();
/** Je Bild: Animationen in der Nähe (ANIM_WEIT Felder um x/z) weiterlaufen lassen; abgebaute Chunks fallen heraus */
export const ANIM_WEIT = 60;
export function weltglbSchritt(dt: number, x: number, z: number): void {
  for (const [g, m] of LAUFEND) { if (!g.parent) { LAUFEND.delete(g); continue; } /* Chunk abgebaut: nur loslassen (stopAllAction setzte die Pose zurück) */ if (Math.abs(g.position.x - x) < ANIM_WEIT && Math.abs(g.position.z - z) < ANIM_WEIT) m.update(dt); } }
