/* #234 Amulett am Helden anlegen – aus der Vorlage der Figuren-Fabrik (schau/quelle/amulett_anlegen.ts, 330e82643), eingebaut von Systeme in held3d.ts.
 * Änderung zur Vorlage: der Figurraum nimmt den Maßstab der Figur mit (die Heldenfigur steht in der Welt mit hoehe/1,8) – gemessen wird in Modellmetern;
 * das Amulett behält seine Größe in Weltmetern (so von Figuren abgestimmt, Nutzer: „vorher viel zu groß“).
 * (Nutzer 02.12.: Nutzer 02.12.: „auf der höchsten sichtbaren
 * Schicht im Oberkörperbereich aufliegen“, Kette am Hals abgeschnitten, hinten muss man nichts sehen).
 *
 * Modelle: img/objekte3d/schmuck/getragen/<id>.glb (fabrik/schmuck_bauen.py getragen=1). Maße in Metern, y oben, +z vorn, Nullpunkt = Rückseite
 * des Anhängers, gltf.scene.userData.schnurAb = Höhe (m), ab der alles Schnur/Kette ist.
 *
 * Ablauf (einmal beim Anlegen bzw. wenn sich Rüstung/Helm ändern; die Figur in Ruhehaltung):
 *  1. Brustpunkt = Knochen UpperChest + HOCH (Brusthöhe, nicht Bauch).
 *  2. Oberfläche messen: Höhenkarte von vorn aus die sichtbaren Netze des Oberkörpers (Körper, Rüstung, Helm/Kragen – kein Haar, Bart, Waffe, Schild).
 *  3. Anhänger mit der Rückseite auf die Oberfläche (+ ABSTAND).
 *  4. Jeden Punkt der Schnur (y > schnurAb) auf die Oberfläche an seiner Stelle legen (+ SCHNUR_ABSTAND); am Übergang weich überblenden.
 *     Neben dem Hals ohne Treffer: weiter zur Mitte hin suchen.
 *  5. Alles oberhalb Halsknochen + UEBER abschneiden (Dreiecke weg) – die Kette verschwindet unter Kragen/Haar.
 *  6. Am Knochen UpperChest anhängen (attach: Lage bleibt), dann bewegt es sich mit.
 * Kosten: einmal je Anlegen die Dreiecke im Brust-/Halsbereich auf eine 1-cm-Höhenkarte zeichnen (z-Puffer), dann nur noch nachschlagen.
 */
import * as THREE from "three";

export const AMULETT = { HOCH: 0.1, ABSTAND: 0.004, SCHNUR_ABSTAND: 0.012, UEBER: 0.04, UEBERGANG: 0.05 };
/** Welche Teile der Heldenfigur zur „obersten Schicht“ zählen (Namen der Gruppen in held3d/teilanhaengen; three.js entfernt die Punkte: kopf.helm → kopfhelm) */
const OBERKOERPER = /^(koerper|ruestung|kopfhelm)/, TEILE = /^(koerper|ruestung|kopfhelm|kopfhaar|kopfbart|waffe|schild)/;

/**
 * @param figur  Wurzel des Heldenmodells (mit Knochen UpperChest und Neck)
 * @param modell gltf.scene des getragenen Amuletts (wird verändert – je Held eine eigene Kopie: SkeletonUtils.clone bzw. scene.clone + Geometrie klonen)
 * @returns das angehängte Objekt (zum Abnehmen: removeFromParent) oder null, wenn die Knochen fehlen
 */
export function amulettAnlegen(figur: THREE.Object3D, modell: THREE.Object3D): THREE.Object3D | null {
  const brust = figur.getObjectByName("UpperChest"), hals = figur.getObjectByName("Neck"); if (!brust || !hals) return null;
  figur.updateWorldMatrix(true, false); figur.updateMatrixWorld(true); /* erst die Eltern (Gruppe der Figur in der Welt), dann Figur und Knochen – updateMatrixWorld rechnet auch die Bindung der Skin-Netze nach */
  /* Figurraum: Lage und Drehung der Figur ohne Maßstab (das Amulett ist in Metern) */
  /* Figurraum: Lage, Drehung und (gleichmäßiger) Maßstab der Figur – gemessen wird in Modellmetern, das Amulett wächst mit der Figur */
  const F = figur.matrixWorld.clone(), Fi = F.clone().invert();
  /* Größen und Abstände sind in Weltmetern abgestimmt (Figuren, im Welt3D mit Maßstab 1,11) – im Figurraum durch den Maßstab teilen */
  const sF = new THREE.Vector3().setFromMatrixScale(F).x || 1, A = Object.fromEntries(Object.entries(AMULETT).map(([k, v]) => [k, v / sF])) as typeof AMULETT;
  const inF = (v: THREE.Vector3) => v.clone().applyMatrix4(Fi);
  const kp = inF(brust.getWorldPosition(new THREE.Vector3())), hp = inF(hals.getWorldPosition(new THREE.Vector3()));
  const teilVon = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (TEILE.test(q.name)) return q.name; return ""; };
  const netze: THREE.Object3D[] = []; figur.traverse((o) => { let sichtbar = true; for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) sichtbar = false;
    if ((o as THREE.Mesh).isMesh && sichtbar && OBERKOERPER.test(teilVon(o))) netze.push(o); });
  /* Höhenkarte der Vorderseite (z-Puffer im Figurraum): nur die Dreiecke im Brust-/Halsbereich, einmal mit der aktuellen Haltung (Skinning)
   * gerechnet und auf ein Raster von 1 cm gezeichnet – statt Strahlen gegen die animierten Netze (zu langsam: Sekunden je Amulett) */
  const R = 0.01, x0 = kp.x - 0.22, y0 = kp.y - 0.08, nx = Math.round(0.44 / R) + 1, ny = Math.round((hp.y + 0.14 - y0) / R) + 1, karte = new Float32Array(nx * ny).fill(-Infinity);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), MF = new THREE.Matrix4();
  const lage = (m: THREE.Mesh, i: number, z: THREE.Vector3) => ((m as THREE.SkinnedMesh).isSkinnedMesh || m.geometry.morphAttributes.position ? m.getVertexPosition(i, z) : z.fromBufferAttribute(m.geometry.attributes.position as THREE.BufferAttribute, i)).applyMatrix4(MF);
  for (const o of netze) { const m = o as THREE.Mesh, g = m.geometry, n = g.index ? g.index.count : g.attributes.position.count; MF.multiplyMatrices(Fi, m.matrixWorld);
    const ecke = (k: number) => (g.index ? g.index.getX(k) : k);
    const cache = new Map<number, THREE.Vector3>(), hol = (i: number) => { let v = cache.get(i); if (!v) { v = lage(m, i, new THREE.Vector3()); cache.set(i, v); } return v; };
    for (let k = 0; k < n; k += 3) { a.copy(hol(ecke(k))); b.copy(hol(ecke(k + 1))); c.copy(hol(ecke(k + 2)));
      const xmin = Math.min(a.x, b.x, c.x), xmax = Math.max(a.x, b.x, c.x), ymin = Math.min(a.y, b.y, c.y), ymax = Math.max(a.y, b.y, c.y);
      if (xmax < x0 || xmin > x0 + 0.44 || ymax < y0 || ymin > y0 + (ny - 1) * R || Math.max(a.z, b.z, c.z) < kp.z - 0.05) continue;
      const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(d) < 1e-12) continue;
      for (let j = Math.max(0, Math.ceil((ymin - y0) / R)); j <= Math.min(ny - 1, Math.floor((ymax - y0) / R)); j++) for (let i = Math.max(0, Math.ceil((xmin - x0) / R)); i <= Math.min(nx - 1, Math.floor((xmax - x0) / R)); i++) {
        const x = x0 + i * R, y = y0 + j * R, l1 = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, l2 = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d, l3 = 1 - l1 - l2;
        if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue; const z = l1 * a.z + l2 * b.z + l3 * c.z; if (z > karte[j * nx + i]) karte[j * nx + i] = z; } } }
  /** Oberfläche (z im Figurraum) an x, y: aus der Karte (bilinear), null außerhalb oder neben dem Körper */
  const flaeche = (x: number, y: number): number | null => { const fx = (x - x0) / R, fy = (y - y0) / R, i = Math.floor(fx), j = Math.floor(fy); if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return null;
    const q = [karte[j * nx + i], karte[j * nx + i + 1], karte[(j + 1) * nx + i], karte[(j + 1) * nx + i + 1]]; if (q.some((z) => z === -Infinity)) return null;
    const u = fx - i, w = fy - j; return (q[0] * (1 - u) + q[1] * u) * (1 - w) + (q[2] * (1 - u) + q[3] * u) * w; };
  const schnurAb = Number(modell.userData.schnurAb ?? 0.12) / sF, hoehe = kp.y + A.HOCH;
  /* Anhänger starr: auf die höchste Stelle unter seiner ganzen Fläche legen (sonst taucht er z. B. hinter eine vorstehende Brustplatte – Figuren 7afbc6b2d).
   * Umriss in Modellmetern (= Welt) aus allen Punkten unter schnurAb, im Figurraum durch den Maßstab geteilt; abgetastet im Raster von 1 cm (Welt) */
  const bb = new THREE.Box3(), inv = new THREE.Matrix4(), rohAb = schnurAb * sF; modell.updateMatrixWorld(true); inv.copy(modell.matrixWorld).invert();
  modell.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const p = m.geometry.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (v.y < rohAb) bb.expandByPoint(v); } });
  let vornZ = -Infinity; const schritt = 0.01 / sF;
  if (!bb.isEmpty()) for (let x = bb.min.x / sF; x <= bb.max.x / sF + 1e-6; x += schritt) for (let y = bb.min.y / sF; y <= bb.max.y / sF + 1e-6; y += schritt) { const z = flaeche(kp.x + x, hoehe + y); if (z !== null && z > vornZ) vornZ = z; }
  if (vornZ === -Infinity) vornZ = flaeche(kp.x, hoehe) ?? kp.z + 0.15 / sF; const p0 = new THREE.Vector3(kp.x, hoehe, vornZ + A.ABSTAND);
  const schnitt = hp.y + A.UEBER - p0.y;                                                    /* in Modellmaßen (Meter, ab Nullpunkt) */
  modell.removeFromParent(); modell.position.set(0, 0, 0); modell.quaternion.identity(); modell.scale.setScalar(1 / sF); modell.updateMatrixWorld(true);
  modell.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const geo = m.geometry;
    /* komprimierte Modelle (KHR_mesh_quantization): Lagen sind ganze Zahlen im alten Umfang – vor dem Verschieben in Gleitkomma umwandeln */
    const roh = geo.attributes.position as THREE.BufferAttribute; if (!(roh.array instanceof Float32Array)) { const f = new Float32Array(roh.count * 3); for (let k = 0; k < roh.count; k++) { f[k * 3] = roh.getX(k); f[k * 3 + 1] = roh.getY(k); f[k * 3 + 2] = roh.getZ(k); } geo.setAttribute("position", new THREE.BufferAttribute(f, 3)); geo.deleteAttribute("normal"); }
    const p = geo.attributes.position as THREE.BufferAttribute;
    const M = m.matrixWorld.clone(), Mi = M.clone().invert(), v = new THREE.Vector3();   /* Netz → Modellraum (Wurzel steht beim Anlegen im Ursprung) */
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(M); if (v.y <= schnurAb - A.UEBERGANG) continue;
      let z0: number | null = null; for (const f of [1, 0.75, 0.5, 0.25, 0]) { z0 = flaeche(p0.x + v.x * f, p0.y + v.y); if (z0 !== null) break; } if (z0 === null) continue;
      const soll = z0 + A.SCHNUR_ABSTAND - p0.z, t = Math.min(1, (v.y - (schnurAb - A.UEBERGANG)) / A.UEBERGANG);
      v.z = v.z * (1 - t) + (soll + v.z * 0.3) * t; v.applyMatrix4(Mi); p.setXYZ(k, v.x, v.y, v.z); }
    const ys = (i: number) => v.fromBufferAttribute(p, i).applyMatrix4(M).y;
    const idx = geo.index ? Array.from(geo.index.array) : [...Array(p.count).keys()], bleibt: number[] = [];
    for (let k = 0; k < idx.length; k += 3) if (ys(idx[k]) <= schnitt && ys(idx[k + 1]) <= schnitt && ys(idx[k + 2]) <= schnitt) bleibt.push(idx[k], idx[k + 1], idx[k + 2]);
    geo.setIndex(bleibt); p.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); });
  /* in die Welt setzen, dann am Brustknochen anhängen (Lage bleibt erhalten) */
  const halter = new THREE.Group(); halter.name = "amulett"; halter.add(modell); halter.userData.getroffen = flaeche(kp.x, hoehe) !== null; /* für Prüfungen: Oberfläche am Brustpunkt gefunden (sonst 15 cm vor dem Knochen) */
  halter.matrix.copy(F).multiply(new THREE.Matrix4().makeTranslation(p0.x, p0.y, p0.z)); halter.matrix.decompose(halter.position, halter.quaternion, halter.scale);
  let wurzel: THREE.Object3D = figur; while (wurzel.parent) wurzel = wurzel.parent; wurzel.add(halter);   /* Szene: Welt = Figurraum-Matrix F */ halter.updateMatrixWorld(true); brust.attach(halter);
  return halter;
}
