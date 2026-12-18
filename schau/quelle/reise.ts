/* Szene: Reise mit dem Wegstein (Werbevideo A). Weidenhain an der Linde: der Held nimmt den Wegstein, er leuchtet auf, Lichtsäule des Spiels (Held3D.teleport,
   Bewegung teleport_weg), Abblenden – Ankunft in Kielmund am Wegstein (zwei Felder südlich, wie shared/wegstein.ts), Lichtsäule vergeht (Held3D.ankunft), er läuft los
   zum Hafen. Beide Orte werden vor dem Start geladen, der Sprung ist dann sofort da. Kamera geführt: filmische Shots und Spielansicht gemischt. */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { Teilchen, kamerafahrt, weich2, type KPunkt } from "./film";
import { wegZiel } from "../../realtime/shared/wegstein";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const A = wegZiel("weidenhain_linde")!, Z = wegZiel("kielmund")!, AN = { x: Z.x, y: Z.y + 2 }, START = { x: A.x + 3.5, y: A.y + 2.5 }, STEH = { x: A.x + 1.2, y: A.y + 1.4 };
const SPRUNG = 7.0, ANKUNFT = 7.6;
let bereit = false, held: Figur, ort = { ...START }, weg: { x: number; z: number }[] = [], i = 0, T: Teilchen, stein: THREE.Sprite, saeule: THREE.Mesh, hell: HTMLDivElement, drueben = false, schritte: number[] = [];
const zustand = { teleport: false, ankunft: false };
const warte = async (b: Buehne, x: number, z: number) => { b.blick = { x, z }; b.motor.springen(x, z); const t0 = performance.now(); while (!b.motor.nahGebaut() && performance.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 150)); };
const b = seite({ x: A.x, z: A.y, gieren: 0.5, neigen: 0.4, abstand: 10, dauer: 22,
  async aufbauen(b) { held = b.held({ g: "mann", frisur: "knoten", bart: "kurz", haar: "hellbraun", haut: "mittel" }, ["kopf.helm.magier", "ruestung.brust.magier", "ruestung.beine.magier", "waffe.stab.hirte"], "stab");
    T = new Teilchen(b); const m = b.motor;
    stein = new THREE.Sprite(new THREE.SpriteMaterial({ map: weich2(), color: 0x7fd0ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); stein.scale.setScalar(0.25); m.szene.add(stein);
    saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x6fc4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); saeule.visible = false; m.szene.add(saeule);
    hell = document.createElement("div"); hell.style.cssText = "position:absolute;inset:0;background:#eaf6ff;opacity:0;pointer-events:none;z-index:5"; document.getElementById("buehne")!.appendChild(hell);
    /* beide Orte laden: erst Kielmund, dann zurück nach Weidenhain (die Daten bleiben im Speicher, der Sprung braucht dann kaum Zeit) */
    await warte(b, AN.x, AN.y); await warte(b, A.x, A.y);
    weg = m.weg(AN.x, AN.y, 6390, 7318); if (!weg.length) weg = [{ x: AN.x - 10, z: AN.y - 20 }];
    b.film = filmKamera(b); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { ort = { ...START }; i = 0; drueben = false; zustand.teleport = zustand.ankunft = false; schritte = []; (held as unknown as { ankunft?: () => void }).ankunft?.(); held.sichtbar(true); held.setze("ruhe");
    b.blick = { x: START.x, z: START.y }; if (Math.hypot(b.motor.held.x - A.x, b.motor.held.z - A.y) > 30) b.motor.springen(START.x, START.y); hell.style.opacity = "0"; saeule.visible = false; },
  schritt(b, dt, t) { if (!held || !bereit) return; T.schritt(dt); const m = b.motor;
    if (b.laeuft) {
      /* 1. zur Linde gehen */ if (t < 3.2) { const dx = STEH.x - ort.x, dy = STEH.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 0.8 * dt; if (d > 0.03) { held.blick(dx, dy); held.setze("laufen"); if (d <= w) ort = { ...STEH }; else { ort.x += dx / d * w; ort.y += dy / d * w; } } else held.setze("ruhe"); }
      /* 2. Wegstein leuchtet in der Hand */ const k = Math.max(0, Math.min(1, (t - 3.4) / 1.4)) * (t < 5.3 ? 1 : 0); const hand = (held as unknown as { wurzel?: THREE.Object3D }).wurzel?.getObjectByName("RightHand");
      if (hand && !drueben) { hand.getWorldPosition(stein.position); stein.position.y += 0.05; } stein.material.opacity = k * (0.75 + 0.25 * Math.sin(t * 20)); stein.scale.setScalar(0.18 + 0.25 * k);
      if (k > 0.2 && Math.random() < dt * 25) T.glanz(stein.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.3) * 0.3, (Math.random() - 0.5) * 0.3)), 0xaee6ff, 0.25);
      if (t >= 3.4 && t < 3.5) held.blick(A.x - ort.x, A.y - ort.y);
      /* 3. Lichtsäule (Spiel) */ if (t >= 5.3 && !zustand.teleport) { zustand.teleport = true; b.marke("teleport"); (held as unknown as { teleport?: () => number }).teleport?.(); }
      /* 4. Abblenden, Sprung */ hell.style.opacity = String(Math.max(0, Math.min(1, 1 - Math.abs(t - (SPRUNG + 0.25)) / 0.45)));
      if (t >= SPRUNG + 0.25 && !drueben) { drueben = true; b.marke("sprung"); ort = { ...AN }; m.springen(AN.x, AN.y); }
      /* 5. Ankunft: Säule vergeht, Funken */ if (t >= ANKUNFT && !zustand.ankunft) { zustand.ankunft = true; b.marke("ankunft"); (held as unknown as { ankunft?: () => void }).ankunft?.(); held.sichtbar(true); held.blick(-0.4, -1);
        for (let n = 0; n < 3; n++) T.glanz(new THREE.Vector3(AN.x, m.hoehe(AN.x, AN.y) + 0.6 + n * 0.6, AN.y), 0xbfe9ff, 1.6); T.staub(AN.x, AN.y, 8, 0.8); }
      { const s = (t - ANKUNFT) / 1.2; saeule.visible = s >= 0 && s < 1; if (saeule.visible) { saeule.position.set(AN.x, m.hoehe(AN.x, AN.y) + 3, AN.y); saeule.scale.set(1 - s * 0.85, 1, 1 - s * 0.85); (saeule.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - s); } }
      /* 6. loslaufen zum Hafen */ if (drueben && t > ANKUNFT + 1.6 && i < weg.length) { const z = weg[i], dx = z.x - ort.x, dy = z.z - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 1.9 * dt;
        if (d <= w) { ort = { x: z.x, y: z.z }; i++; } else { ort.x += dx / d * w; ort.y += dy / d * w; held.blick(dx, dy); } held.setze("rennen"); if (Math.random() < dt * 3) T.staub(ort.x, ort.y, 2, 0.4); }
      else if (drueben && t > ANKUNFT + 0.5) held.setze("ruhe"); }
    b.stelle(held, ort.x, ort.y); b.blick = { x: ort.x, z: ort.y }; void schritte; } });
/* Kamera: Weidenhain – Shots um die Linde; Kielmund – Ankunft nah, dann folgt sie dem Helden und hebt sich über die Küste */
function filmKamera(b: Buehne) { const L = A, S = STEH;
  const vorn: KPunkt[][] = [
    [{ t: 0, pos: [L.x - 5, 9, L.y + 9], ziel: [L.x + 1, 2, L.y + 1], fov: 40 }, { t: 3.3, pos: [L.x - 1, 2.6, L.y + 6.5], ziel: [S.x, 1.4, S.y], fov: 38 }],          /* Kran herab auf die Linde von Weidenhain */
    [{ t: 3.3, pos: [S.x - 1.3, 1.55, S.y - 1.9], ziel: [S.x, 1.3, S.y], fov: 32 }, { t: 5.2, pos: [S.x - 1.1, 1.6, S.y - 1.6], ziel: [S.x, 1.35, S.y], fov: 30 }]   /* von vorn (zwischen Held und Linde) */,   /* nah: der Wegstein leuchtet auf */
    [{ t: 5.2, pos: [S.x + 3.2, 1.2, S.y + 3.4], ziel: [S.x, 1.6, S.y], fov: 40 }, { t: 7.2, pos: [S.x + 3.6, 0.8, S.y + 3.0], ziel: [S.x, 2.4, S.y], fov: 42 }] ];       /* Lichtsäule, Blick nach oben */
  const vf = kamerafahrt(b, vorn); const P = (x: number, y: number, z: number) => new THREE.Vector3(x, b.motor.hoehe(x, z) + y, z);
  return (t: number) => { if (t < SPRUNG + 0.25) return vf(t);
    const H = b.blick; if (t < ANKUNFT + 2.2) { const k = (t - SPRUNG) / 2.6; return { pos: P(AN.x + 2.6 - k * 0.6, 5.2 - k * 1.2, AN.y + 3.4 - k * 0.6), ziel: P(AN.x, 1.2, AN.y), fov: 38 }; }    /* Ankunft, schräg von oben (zwischen den Häusern ist es eng) */
    const e = weg.length ? weg[weg.length - 1] : { x: AN.x - 10, z: AN.y - 20 }, dx = e.x - AN.x, dz = e.z - AN.y, d = Math.hypot(dx, dz) || 1, rx = dx / d, rz = dz / d;   /* Laufrichtung zum Hafen */
    const k = Math.min(1, (t - ANKUNFT - 2.2) / (22 - ANKUNFT - 2.2)), s = k * k * (3 - 2 * k); void H;
    const H2 = b.blick; return { pos: P(H2.x - rx * 6, 5.5 + s * 6, H2.z - rz * 6), ziel: P(H2.x + rx * (3 + s * 8), 0.8, H2.z + rz * (3 + s * 8)), fov: 42 }; };   /* hinter ihm, hoch: er läuft vom Bild weg zum Hafen, die Kamera hebt sich über Kielmund */
}
void b;
