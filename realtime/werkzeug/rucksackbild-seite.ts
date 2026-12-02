/* Riftmere – Rucksackbild aus einem Ausrüstungsteil malen (Teil von werkzeug/rucksackbilder.mjs, läuft im Browser).
   Waffen und Werkzeuge schräg von links unten nach rechts oben (wie die bisherigen Bilder), Schilde, Helme und Rüstung von vorn, leicht gedreht. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
const W = 256, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(W, W); r.setClearColor(0x000000, 0);
r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.7; document.body.appendChild(r.domElement);
const lader = new GLTFLoader(); lader.setMeshoptDecoder(MeshoptDecoder);
/** Hauptachsen einer Punktwolke (Kovarianz, Jacobi), absteigend nach Ausdehnung */
function hauptachsen(p: THREE.Vector3[]): THREE.Vector3[] { const c = new THREE.Vector3(); for (const v of p) c.add(v); c.divideScalar(p.length || 1);
  const a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const v of p) { const d = [v.x - c.x, v.y - c.y, v.z - c.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) a[i][j] += d[i] * d[j]; }
  const e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 50; it++) { let pi = 0, qi = 1; for (const [x, y] of [[0, 1], [0, 2], [1, 2]]) if (Math.abs(a[x][y]) > Math.abs(a[pi][qi])) { pi = x; qi = y; } if (Math.abs(a[pi][qi]) < 1e-12) break;
    const th = 0.5 * Math.atan2(2 * a[pi][qi], a[qi][qi] - a[pi][pi]), co = Math.cos(th), si = Math.sin(th);
    for (let k = 0; k < 3; k++) { const x = a[k][pi], y = a[k][qi]; a[k][pi] = co * x - si * y; a[k][qi] = si * x + co * y; }
    for (let k = 0; k < 3; k++) { const x = a[pi][k], y = a[qi][k]; a[pi][k] = co * x - si * y; a[qi][k] = si * x + co * y; }
    for (let k = 0; k < 3; k++) { const x = e[k][pi], y = e[k][qi]; e[k][pi] = co * x - si * y; e[k][qi] = si * x + co * y; } }
  return [0, 1, 2].sort((x, y) => a[y][y] - a[x][x]).map((i) => new THREE.Vector3(e[0][i], e[1][i], e[2][i]).normalize()); }
const klein = document.createElement("canvas"); klein.width = W; klein.height = W;

(window as unknown as { malen: (url: string, art: string, kopfOben: boolean, kopf: boolean) => Promise<string> }).malen = async (url, art, kopfOben, kopf) => {
  const g = await lader.loadAsync(url), s = new THREE.Scene(), halter = new THREE.Group(), m = g.scene; halter.add(m); s.add(halter);
  m.traverse((o) => { const x = o as THREE.SkinnedMesh; if (x.isSkinnedMesh) x.frustumCulled = false; });
  m.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(m); const mitte = b.getCenter(new THREE.Vector3()); m.position.sub(mitte); m.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(m);
  const gr = b.getSize(new THREE.Vector3()), achsen = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], mass = [gr.x, gr.y, gr.z];
  /* Hauptachsen der Form (aus den Ecken, nicht aus dem Kasten – Waffen liegen in der Hand schräg) */
  const pts: THREE.Vector3[] = []; m.traverse((x) => { const me = x as THREE.Mesh; if (!me.isMesh) return; const p = me.geometry.attributes.position, schritt = Math.max(1, Math.floor(p.count / 4000)); for (let i = 0; i < p.count; i += schritt) pts.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(me.matrixWorld)); });
  const [L, M, S] = hauptachsen(pts);
  if (art === "waffe" || art === "schild") {
    if (art === "waffe") { /* welches Ende nach oben: Schwerpunkt der Ecken liegt beim Griff (Parier, Knauf) – der nach unten links; Werkzeuge und Stäbe: Kopf oben */
      let summe = 0; for (const v of pts) summe += v.dot(L); if ((summe / pts.length > 0) !== kopfOben) L.negate(); }
    else { let hoch = 0; for (const v of pts) hoch += v.y; if (L.y < 0) L.negate(); void hoch; }
    M.crossVectors(S, L).normalize(); S.crossVectors(L, M).normalize();
    const d1 = art === "waffe" ? new THREE.Vector3(1, 1, 0).normalize() : new THREE.Vector3(0, 1, 0), d2 = art === "waffe" ? new THREE.Vector3(-1, 1, 0).normalize() : new THREE.Vector3(-1, 0, 0), z = new THREE.Vector3(0, 0, 1);
    const ziel = new THREE.Matrix4().makeBasis(d1, d2, z), quelle = new THREE.Matrix4().makeBasis(L, M, S); halter.quaternion.setFromRotationMatrix(ziel.multiply(quelle.transpose()));
    if (art === "schild") { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.3); halter.quaternion.premultiply(q); }
  } else halter.rotation.y = -0.38; /* Rüstung und Helme von vorn, ein wenig gedreht */
  if (kopf) { /* Helme und Kapuzen: manche Teile haben innen ein Gesicht (im Spiel vom Kopf des Helden verdeckt) – ein dunkler Kopf davor, wie die bisherigen Bilder */
    const k = new THREE.Mesh(new THREE.SphereGeometry(Math.min(gr.x, gr.z) * 0.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0b0806 })); k.scale.set(1, 1.3, 1); k.position.set(0, -gr.y * 0.14, 0); halter.add(k); /* Mitte des Teils (es ist schon zentriert) */ }
  void gr; void achsen; void mass;
  halter.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(halter), gg = bb.getSize(new THREE.Vector3()), mm = bb.getCenter(new THREE.Vector3());
  s.add(new THREE.HemisphereLight(0xfff1dc, 0x4a3a2a, 2.2)); const l = new THREE.DirectionalLight(0xfff0d8, 3.4); l.position.set(-2, 3, 4); s.add(l); const l2 = new THREE.DirectionalLight(0x9fb8ff, 0.9); l2.position.set(3, -1, -2); s.add(l2);
  const rand = 1.12, h = Math.max(gg.x, gg.y) * rand / 2, k = new THREE.OrthographicCamera(-h, h, h, -h, -100, 100); k.position.set(mm.x, mm.y, mm.z + 10); k.lookAt(mm);
  r.render(s, k);
  /* knapp zuschneiden: was nicht durchsichtig ist, füllt das Fach (Rand 6 %) – dünne Bögen und Stäbe wirken sonst klein */
  const q = r.domElement, n = q.width, roh = document.createElement("canvas"); roh.width = n; roh.height = n; const rc = roh.getContext("2d")!; rc.drawImage(q, 0, 0);
  const px = rc.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (px[(y * n + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const c = klein.getContext("2d")!; c.clearRect(0, 0, W, W);
  if (x1 >= 0) { const sx = x1 - x0 + 1, sy = y1 - y0 + 1, seite = Math.max(sx, sy) / 0.88, f = W / seite; c.imageSmoothingQuality = "high"; c.drawImage(roh, x0, y0, sx, sy, (W - sx * f) / 2, (W - sy * f) / 2, sx * f, sy * f); }
  return klein.toDataURL("image/webp", 0.92); };
