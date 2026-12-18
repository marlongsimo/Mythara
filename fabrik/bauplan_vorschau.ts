// Bauplan-Vorschau: zeichnet Baupläne (realtime/welt/bibliothek/bauplaene.json) mit bauten.ts und dem Licht des Spiels.
// Bauen: NODE_PATH=realtime/node_modules realtime/node_modules/.bin/esbuild fabrik/bauplan_vorschau.ts --bundle --format=esm --outfile=<ordner>/vorschau.js
// Dann: node fabrik/bauplan_vorschau_lauf.mjs <plaene.json> <ausordner>  (vorschau.js im selben Ordner wie das Laufskript erwartet)
import * as THREE from "three";
import { bauen, type Bauplan } from "../realtime/client/src/welt3d/bauten";
const W = 640;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, W);
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.setClearColor(0xcdd4da, 1); document.body.appendChild(r.domElement);
(window as any).zeichne = (plan: Bauplan, blick: number[] = [0.7, 0.55, 1]) => {
  const s = new THREE.Scene(); const l = new THREE.DirectionalLight(0xffdcae, 2.9); l.position.set(-6, 10, 8); s.add(l, new THREE.HemisphereLight(0xc6dcff, 0x5a4a30, 1.1));
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x6a8f3e, roughness: 1 })); boden.rotation.x = -Math.PI / 2; s.add(boden);
  const g = bauen(plan, 0, 0, 0); s.add(g.gruppe); g.gruppe.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g.gruppe), m = box.getCenter(new THREE.Vector3()), gr = box.getSize(new THREE.Vector3());
  const k = new THREE.PerspectiveCamera(30, 1, 0.1, 500); const d = Math.max(gr.x, gr.y, gr.z) * 2.3;
  k.position.copy(m).add(new THREE.Vector3(...blick).normalize().multiplyScalar(d)); k.lookAt(m); r.render(s, k);
  return { bild: r.domElement.toDataURL("image/png"), groesse: [gr.x, gr.y, gr.z].map((v) => +v.toFixed(2)) };
};
(window as any).bereit = true;
