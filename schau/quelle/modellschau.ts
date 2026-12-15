/* Modellschau (Entwickler-Tagebuch): ein beliebiges glb in der Kreisfahrt auf der Wiese, ?glb=<Pfad relativ zu schau/>, z. B. medien/tmp/faehre_alt.glb.
   Für Vorher/Nachher zweimal mit alter und neuer Datei aufnehmen (gleiche Kamera). Kamera passt sich an die Größe des Modells an. Ohne Einblendungen, kein Etappe-1-Inhalt. */
import * as THREE from "three";
import { seite, Buehne } from "./kern";
import { stimmung, kamerafahrt, ohneEinblendungen, type KPunkt } from "./film";
import { gltfLader } from "../../realtime/client/src/welt3d/gltf";

ohneEinblendungen();
const Q = new URLSearchParams(location.search), GLB = Q.get("glb") || "medien/tmp/faehre_neu.glb", O = { x: 7765, y: 5775 }, LAENGE = Number(Q.get("laenge")) || 0, DRAHT = Q.get("draht") === "1";
let bereit = false, modell: THREE.Group, EXT = 8, H = 4;
const DUMMY: number[][] = [[0, 0.3, 0.3, 8]];
const b = seite({ x: O.x, z: O.y, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: 18,
  shots: { modell: { ab: 0, dauer: 18, kamera: DUMMY, inhalt: "Modellschau: Kreisfahrt um ein glb (?glb=…)" } },
  async aufbauen(b) { stimmung(b, "abend"); const q = await gltfLader().loadAsync("../schau/" + GLB), c = q.scene; const bx0 = new THREE.Box3().setFromObject(c), sz0 = bx0.getSize(new THREE.Vector3());
    if (LAENGE > 0) c.scale.setScalar(LAENGE / Math.max(sz0.x, sz0.z, 1e-6)); c.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(c), mid = bx.getCenter(new THREE.Vector3()), sz = bx.getSize(new THREE.Vector3());
    c.position.set(-mid.x, -bx.min.y, -mid.z); c.traverse((o) => { o.castShadow = true; o.receiveShadow = true; const m = o as THREE.Mesh; if (DRAHT && m.isMesh) m.material = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, wireframe: true }); }); modell = new THREE.Group(); modell.add(c); modell.position.set(O.x, b.motor.hoehe(O.x, O.y), O.y); b.motor.szene.add(modell);
    EXT = Math.max(sz.x, sz.z, sz.y * 1.2); H = sz.y; const r = Math.max(EXT * 1.15, 3.2), y = Math.max(1.2, H * 0.7), zy = H * 0.42, k: KPunkt[] = [];
    for (let i = 0; i <= 8; i++) { const w = 0.3 + 2.6 * i / 8; k.push({ t: i * 18 / 8, pos: [O.x + Math.sin(w) * r, y, O.y + Math.cos(w) * r], ziel: [O.x, zy, O.y], fov: 40 }); }
    b.film = kamerafahrt(b, [k]); bereit = true; },
  zuruecksetzen() {}, schritt(b) { if (!bereit) return; b.blick = { x: O.x, z: O.y }; } });
void b;
