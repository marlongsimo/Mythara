/* Szene „Level-Up groß“ (Video „Was ist Riftmere?“, Nutzer 7.12.): Die Magierin im Frostschleier erreicht auf dem Markt der Waldmark eine neue Stufe – sie hebt das Sternenszepter,
   eine Lichtsäule steigt auf, Ringe wandern über den Boden, Funken und Glanz steigen empor, die Kamera zieht aus der Untersicht nach oben. Mit ?ui=1 dazu das große Stufen-Banner
   und das Banner des Spiels (skills.ts stufenBanner). Geführte Kamera, Abendlicht. */
import * as THREE from "three";
import { seite, Buehne, Figur } from "./kern";
import { stimmung, kamerafahrt, Teilchen, ohneEinblendungen, weich2, type KPunkt } from "./film";
import { stufenBanner } from "../../realtime/client/src/skills";

ohneEinblendungen();
const START = { x: 6447.5, y: 6436.5 }, UI = new URLSearchParams(location.search).get("ui") === "1", STUFE = 25, T0 = 5.0;
let held: Figur, T: Teilchen, glut: THREE.PointLight, saeule: THREE.Mesh, ringe: THREE.Mesh[] = [], kern: THREE.Sprite, gross: HTMLDivElement, bereit = false, erlebt = false;
const b = seite({ dauer: 20, x: START.x, z: START.y, gieren: 0.3, neigen: 0.3, abstand: 8,
  async aufbauen(b) { const m = b.motor; T = new Teilchen(b);
    held = b.held({ g: "frau", frisur: "wellen", bart: "ohne", haar: "grau", haut: "hell" }, ["kopf.helm.frostschleier", "ruestung.brust.frostschleier", "ruestung.beine.frostschleier", "waffe.sternenszepter.mythisch"], "stab");
    glut = new THREE.PointLight(0xffd98a, 0, 12, 1.5); m.szene.add(glut);
    saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 30, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.szene.add(saeule);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 48), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; m.szene.add(r); ringe.push(r); }
    kern = new THREE.Sprite(new THREE.SpriteMaterial({ map: weich2(), color: 0xfff0c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.szene.add(kern);
    gross = document.createElement("div"); gross.style.cssText = "position:absolute;left:0;right:0;top:14%;text-align:center;pointer-events:none;z-index:4;opacity:0;font:700 clamp(28px,9vmin,96px) Cinzel,Georgia,serif;color:#ffe7a6;text-shadow:0 0 24px #ffb84a,0 3px 8px #000;letter-spacing:.1em;display:" + (UI ? "block" : "none"); gross.innerHTML = `Stufe ${STUFE}`; document.getElementById("buehne")!.appendChild(gross);
    stimmung(b, "abend"); b.film = kamera(b); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { erlebt = false; held.sichtbar(true); held.setze("ruhe"); held.blick(0.3, 1); T?.alleWeg(); b.blick = { x: START.x, z: START.y }; if (Math.hypot(b.motor.held.x - START.x, b.motor.held.z - START.y) > 30) b.motor.springen(START.x, START.y); },
  schritt(b, dt, t) { if (!bereit) return; const m = b.motor; T.schritt(dt); b.stelle(held, START.x, START.y); b.blick = { x: START.x, z: START.y };
    const sp = new THREE.Vector3(START.x, m.hoehe(START.x, START.y), START.y), k = t - T0;
    if (b.laeuft && !erlebt && t >= T0) { erlebt = true; b.marke("levelup"); (held as unknown as { bewegungEinmal?: (n: string) => void }).bewegungEinmal?.("spezial_stab"); if (UI) stufenBanner(`Du hast Stufe ${STUFE} erreicht!`, ""); T.funken(sp.clone().setY(sp.y + 0.2), 40); T.staub(START.x, START.y, 12, 1); }
    /* Säule: steigt in 0,8 s auf, steht 3 s, verglüht in 2 s */
    const auf = Math.max(0, Math.min(1, k / 0.8)), ab = Math.max(0, Math.min(1, (k - 3.2) / 2)), s = k < 0 ? 0 : auf * (1 - ab);
    saeule.visible = s > 0; saeule.position.set(sp.x, sp.y + 15, sp.z); saeule.scale.set(1 - 0.4 * ab, 1, 1 - 0.4 * ab); (saeule.material as THREE.MeshBasicMaterial).opacity = 0.42 * s * (0.9 + 0.1 * Math.sin(t * 17));
    glut.position.set(sp.x, sp.y + 1.4, sp.z); glut.intensity = 22 * s; kern.position.set(sp.x, sp.y + 1.3, sp.z); kern.material.opacity = 0.9 * s; kern.scale.setScalar(1 + 3 * s);
    ringe.forEach((r, i) => { const q = (k - i * 0.45) / 2.4; r.visible = q > 0 && q < 1; if (r.visible) { r.position.set(sp.x, sp.y + 0.08, sp.z); r.scale.setScalar(1 + q * 9); (r.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - q); } });
    if (k > 0 && k < 5 && Math.random() < dt * 60 * s) T.glanz(sp.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.2 + Math.random() * 6, (Math.random() - 0.5) * 2)), Math.random() < 0.5 ? 0xffe3a0 : 0xffffff, 0.5);
    gross.style.opacity = String(Math.max(0, Math.min(1, (k - 0.6) / 0.5)) * (1 - Math.max(0, Math.min(1, (k - 6.5) / 1.2)))); gross.style.transform = `scale(${1 + 0.35 * Math.max(0, 1 - (k - 0.6) / 0.8)})`; } });
function kamera(b: Buehne) { const C = START, P = (x: number, y: number, z: number): [number, number, number] => [C.x + x, y, C.y + z];
  const f: KPunkt[][] = [[{ t: 0, pos: P(3.4, 1.5, 6.5), ziel: P(0, 1.2, 0), fov: 38 }, { t: T0, pos: P(2.4, 1.2, 4.8), ziel: P(0, 1.3, 0), fov: 34 }],                              /* ruhige Nahaufnahme vor dem Moment */
    [{ t: T0, pos: P(2.4, 0.35, 4.2), ziel: P(0, 1.6, 0), fov: 46 }, { t: T0 + 3, pos: P(-3.6, 0.5, 4.6), ziel: P(0, 3.0, 0), fov: 50 }],                                            /* Untersicht, Kreisfahrt, Säule */
    [{ t: T0 + 3, pos: P(-3.6, 0.5, 4.6), ziel: P(0, 3.0, 0), fov: 50 }, { t: T0 + 8, pos: P(-5, 8, 9), ziel: P(0, 2.0, 0), fov: 44 }, { t: 20, pos: P(-8, 16, 13), ziel: P(0, 1.0, 0), fov: 46 }]];   /* Kran hinauf */
  return kamerafahrt(b, f); }
void b;
