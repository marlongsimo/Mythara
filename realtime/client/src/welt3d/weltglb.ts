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
export interface GlbVorlage { obj: THREE.Object3D; unten: number }
const vorlagen = new Map<string, Promise<GlbVorlage | null>>();
/** Die Vorlage laden (einmal je Adresse). basis: Weg von der Seite zu img/ („../“) */
export function glbVorlage(url: string, basis = "../"): Promise<GlbVorlage | null> {
  let p = vorlagen.get(url);
  if (!p) { p = gltfLader().loadAsync(basis + url).then((g) => { const obj = g.scene;
      obj.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; if (m.geometry) m.geometry.userData.geteilt = true; });
      obj.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(obj); return { obj, unten: Number.isFinite(box.min.y) ? box.min.y : 0 }; })
      .catch((e) => { console.warn("Weltobjekt-Modell fehlt:", url, e); return null; });
    vorlagen.set(url, p); }
  return p; }
/** Ein Weltobjekt mit glb setzen: sofort eine leere Gruppe an der Stelle (für den Abbau des Chunks), das Modell kommt nach dem Laden hinein.
 *  sk: Maßstab (Bibliothek × Platzierung), drGrad: Drehung im Uhrzeigersinn von oben (#148). Fehlt das glb, ruft es ersatz() (das Bild wie bisher). */
export function glbSetzen(szene: THREE.Object3D, liste: THREE.Object3D[], url: string, x: number, gy: number, y: number, sk: number, drGrad: number, ersatz?: () => void, basis = "../"): THREE.Group {
  const g = new THREE.Group(); g.name = "weltglb:" + url; g.position.set(x, gy, y); g.rotation.y = -(drGrad * Math.PI) / 180; g.scale.setScalar(sk); szene.add(g); liste.push(g);
  void glbVorlage(url, basis).then((v) => { if (!g.parent) return; /* Chunk schon wieder abgebaut */ if (!v) { if (ersatz) ersatz(); return; }
    const c = v.obj.clone(true); c.position.y -= v.unten; g.add(c); g.userData.geladen = true;
    if (PRUEFEN) { g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g); GESETZT.push({ url, x, y, boden: gy, unten: box.min.y, oben: box.max.y }); } });
  return g; }
/* für Prüfungen (test/weltglb-ui.test.mjs): welche Modelle stehen wo, Unterkante gegen den Boden */
const PRUEFEN = typeof window !== "undefined" && /[?&]pruefen=1/.test(location.search), GESETZT: { url: string; x: number; y: number; boden: number; unten: number; oben: number }[] = [];
if (PRUEFEN) (window as unknown as { EZ_WELTGLB?: typeof GESETZT }).EZ_WELTGLB = GESETZT;
