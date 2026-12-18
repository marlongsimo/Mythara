/*
 * Riftmere – ein ausgelagertes Ausrüstungsteil (img/figuren-echt3d/<figur>.teile/<id>.glb) an das Skelett einer Figur hängen.
 * Gemeinsam für welt3d/held3d.ts und echt3d/darsteller.ts. Ein Teil kann aus mehreren Netzen bestehen (je Material ein Netz, etwa Umhang
 * außen/innen oder Klinge/Griff) – alle kommen in eine Gruppe, die das Teil als Ganzes zeigt oder versteckt. Früher kam nur das erste Netz an.
 */
import * as THREE from "three";

/** Zurück: das Teil (Gruppe) oder null, wenn kein Netz auf dieses Skelett passt. Starre Netze hängen am Knochen ihres Elternknotens
 *  (über den Namen: komprimierte Teile ohne Skin laden ihre Knochen als einfache Knoten), Skin-Netze werden an die Knochen der Figur gebunden. */
export function teilAnhaengen(quelle: THREE.Object3D, wurzel: THREE.Object3D, n: string, id: string, schatten = false): THREE.Object3D | null {
  const knochen = new Map<string, THREE.Bone>(); wurzel.traverse((o) => { if ((o as THREE.Bone).isBone) knochen.set(o.name, o as THREE.Bone); });
  let koerper: THREE.Object3D | null = null; wurzel.traverse((o) => { if (!koerper && (o as THREE.SkinnedMesh).isSkinnedMesh && /^koerper/.test(o.name)) koerper = o; });
  let starr: THREE.Group | null = null, haut: THREE.Group | null = null; let starrKnochen: THREE.Object3D | null = null;
  quelle.updateWorldMatrix(true, true);
  quelle.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return; /* starre Teile (Waffen, Schilde): Kind eines Knochens */
    let p = m.parent; while (p && !knochen.has(p.name)) p = p.parent; const ziel = p && knochen.get(p.name); if (!p || !ziel) return;
    if (!starr) { starr = new THREE.Group(); starr.name = n; starrKnochen = p; ziel.add(starr); } /* alle Netze eines Teils am selben Knochen (dem des ersten Netzes) */
    const kopie = new THREE.Mesh(m.geometry, m.material); kopie.frustumCulled = false; kopie.castShadow = schatten;
    new THREE.Matrix4().copy(starrKnochen!.matrixWorld).invert().multiply(m.matrixWorld).decompose(kopie.position, kopie.quaternion, kopie.scale); starr.add(kopie); });
  if (starr) return starr; /* starre und Skin-Netze in einem Teil gibt es nicht; wie bisher gilt dann das starre */
  quelle.traverse((o) => { const sm = o as THREE.SkinnedMesh; if (!sm.isSkinnedMesh) return;
    const bones = sm.skeleton.bones.map((b) => knochen.get(b.name)); if (bones.some((b) => !b)) { console.warn("Teil passt nicht aufs Skelett:", id); return; }
    if (!haut) { haut = new THREE.Group(); haut.name = n; const k = koerper as THREE.Object3D | null; (k && k.parent ? k.parent : wurzel).add(haut); }
    const neu = new THREE.SkinnedMesh(sm.geometry, sm.material); neu.name = n; neu.frustumCulled = false; neu.castShadow = schatten; neu.receiveShadow = schatten; haut.add(neu);
    neu.bind(new THREE.Skeleton(bones as THREE.Bone[], sm.skeleton.boneInverses.map((b) => b.clone())), sm.bindMatrix.clone()); });
  return haut;
}

/** #233: Hautstellen an Rüstungsteilen – Materialien „…_Skin“ (Löwenwacht/Gladiator: Ober-, Unterkörper, Helm) haben eine graue Textur,
 *  die Farbe kommt nur aus baseColorFactor. Je Figur klonen (die Teil-Vorlagen sind geteilt) und auf die Hautfarbe setzen.
 *  rgb: Hautfarbe in sRGB 0–255 (shared/aussehen.ts HAUTFARBEN). Zurück: die neuen Materialien (zum Aufräumen). */
export const HAUT_TEXTUR_HELL = 0.8; /* mittlere Helligkeit der grauen Haut-Textur */
const linear = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
export const istHautMaterial = (m: THREE.Material | undefined): boolean => Boolean(m && /_Skin$/.test(m.name));
export function hautTeilFaerben(t: THREE.Object3D, rgb: [number, number, number]): THREE.Material[] { const neu: THREE.Material[] = [];
  t.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const liste = Array.isArray(m.material) ? m.material : [m.material];
    liste.forEach((mt, k) => { if (!istHautMaterial(mt)) return; const n = (mt as THREE.MeshStandardMaterial).clone(); n.userData.hautKlon = true;
      n.color.setRGB(linear(rgb[0]) / HAUT_TEXTUR_HELL, linear(rgb[1]) / HAUT_TEXTUR_HELL, linear(rgb[2]) / HAUT_TEXTUR_HELL); neu.push(n);
      if (Array.isArray(m.material)) (m.material as THREE.Material[])[k] = n; else m.material = n; }); });
  return neu; }
