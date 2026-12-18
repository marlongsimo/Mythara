/* Filmische Bausteine für die Schau-Szenen (Figuren & 3D): geführte Kamera aus Stützpunkten, Abendlicht mit Himmelsverlauf und tiefer Sonne,
   Funken, Staub, Glanz und Lichtblitz. Alles nur Optik in der Schau – der Spielcode bleibt unverändert. */
import * as THREE from "three";
import type { Buehne } from "./kern";

/* ───────── geführte Kamera ───────── */
/** Ein Stützpunkt: Zeit (Szenensekunden), Kameraposition und Blickpunkt (Weltkoordinaten, y = Höhe über dem Gelände an dieser Stelle), Brennweite (fov in Grad) */
export interface KPunkt { t: number; pos: [number, number, number]; ziel: [number, number, number]; fov?: number }
const weich = (k: number) => k * k * (3 - 2 * k);
/** Kamerafahrt: innerhalb eines Shots weich zwischen den Stützpunkten (Catmull-Rom für die Bahn), zwischen Shots ein harter Schnitt.
    shots: Liste von Shots, jeder eine Liste von Stützpunkten; der Shot gilt von seinem ersten bis zum ersten Punkt des nächsten Shots. */
export function kamerafahrt(b: Buehne, shots: KPunkt[][]): (t: number) => { pos: THREE.Vector3; ziel: THREE.Vector3; fov: number } {
  const h = (x: number, z: number) => b.motor.hoehe(x, z);
  const welt = (p: [number, number, number]) => new THREE.Vector3(p[0], h(p[0], p[2]) + p[1], p[2]);
  return (t) => { let S = shots[0]; for (const s of shots) if (t >= s[0].t) S = s;
    if (S.length === 1 || t <= S[0].t) return { pos: welt(S[0].pos), ziel: welt(S[0].ziel), fov: S[0].fov || 42 };
    let i = S.length - 2; for (let j = 0; j < S.length - 1; j++) if (t <= S[j + 1].t) { i = j; break; }
    const a = S[i], c = S[i + 1], k = Math.min(1, (t - a.t) / Math.max(1e-6, c.t - a.t)), u = S.length === 2 ? weich(k) : k;
    const P = (f: (p: KPunkt) => THREE.Vector3) => { const p0 = f(S[Math.max(0, i - 1)]), p1 = f(a), p2 = f(c), p3 = f(S[Math.min(S.length - 1, i + 2)]);
      return new THREE.Vector3(...[0, 1, 2].map((q) => { const A = p0.getComponent(q), B = p1.getComponent(q), C = p2.getComponent(q), D = p3.getComponent(q);
        return 0.5 * (2 * B + (-A + C) * u + (2 * A - 5 * B + 4 * C - D) * u * u + (-A + 3 * B - 3 * C + D) * u * u * u); }) as [number, number, number]); };
    return { pos: P((p) => welt(p.pos)), ziel: P((p) => welt(p.ziel)), fov: (a.fov || 42) + ((c.fov || 42) - (a.fov || 42)) * u }; };
}
/** Kreisfahrt um einen Punkt: Stützpunkte für einen Shot (von Winkel w0 nach w1, Radius r, Kamerahöhe y, Blickhöhe zy) */
export function kreis(t0: number, t1: number, mx: number, mz: number, w0: number, w1: number, r: number, y: number, zy: number, fov = 40, n = 6): KPunkt[] {
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, w = w0 + (w1 - w0) * k; return { t: t0 + (t1 - t0) * k, pos: [mx + Math.sin(w) * r, y, mz + Math.cos(w) * r], ziel: [mx, zy, mz], fov }; }); }

/* ───────── Licht ───────── */
let himmelKuppel: THREE.Mesh | null = null, stimmungJetzt = "", stimmungHaken = false;
export type Stimmung = "abend" | "dramatisch" | "morgen" | "nacht";
const STIMMUNGEN: Record<Stimmung, { sonne: number; st: number; oben: number; unten: number; hs: number; zenit: string; horizont: string; nebel: string; richtung: [number, number, number]; belichtung?: number }> = {
  abend: { sonne: 0xffa45a, st: 3.1, oben: 0xffc69a, unten: 0x4a3426, hs: 0.75, zenit: "#5d7fb8", horizont: "#f6b47c", nebel: "#e9b08a", richtung: [-38, 14, 26] },
  dramatisch: { sonne: 0xfff0dc, st: 3.4, oben: 0x9fb4d6, unten: 0x2a2420, hs: 0.55, zenit: "#2b3a55", horizont: "#9fb0c6", nebel: "#8d9cb0", richtung: [30, 22, -34] },
  morgen: { sonne: 0xffcf9e, st: 2.5, oben: 0xd8d2ea, unten: 0x3e3a40, hs: 0.8, zenit: "#6d8fc4", horizont: "#f3c7a2", nebel: "#d9c3b8", richtung: [40, 12, -20] },
  nacht: { sonne: 0x9db6ff, st: 1.1, oben: 0x4a5c8c, unten: 0x0e1218, hs: 0.45, zenit: "#070d1f", horizont: "#22304f", nebel: "#1b2640", richtung: [-20, 40, -30], belichtung: 0.9 },
};
/** Stimmung setzen (auch mitten in der Szene umschaltbar): Sonne, Himmelslicht, Nebel, Himmelsverlauf, tiefe Sonne für lange Schatten */
export function stimmung(b: Buehne, art: Stimmung): void {
  const m = b.motor as unknown as { licht: THREE.DirectionalLight; himmelLicht: THREE.HemisphereLight; szene: THREE.Scene; r: THREE.WebGLRenderer; kamera: THREE.PerspectiveCamera; ziel: THREE.Vector3 };
  const A = STIMMUNGEN[art];
  if (!himmelKuppel) { himmelKuppel = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); himmelKuppel.renderOrder = -10; himmelKuppel.frustumCulled = false; m.szene.add(himmelKuppel); }
  if (stimmungJetzt !== art) { const g = himmelKuppel.geometry as THREE.BufferGeometry, farbe: number[] = [], o = new THREE.Color(A.zenit), u = new THREE.Color(A.horizont), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = Math.max(0, Math.min(1, p.getY(i) * 1.6 + 0.08)), c = u.clone().lerp(o, Math.pow(k, 0.8)); farbe.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(farbe, 3)); stimmungJetzt = art; }
  if (stimmungHaken) return; stimmungHaken = true; const belichtung0 = m.r ? m.r.toneMappingExposure : 1;
  b.vorBild.push(() => { const A = STIMMUNGEN[stimmungJetzt as Stimmung]; m.licht.color.setHex(A.sonne); m.licht.intensity = A.st; m.himmelLicht.color.setHex(A.oben); m.himmelLicht.groundColor.setHex(A.unten); m.himmelLicht.intensity = A.hs;
    const nb = new THREE.Color(A.nebel); m.szene.background = nb; if (m.szene.fog) (m.szene.fog as THREE.Fog).color.copy(nb); if (m.r) m.r.toneMappingExposure = belichtung0 * (A.belichtung || 1);
    m.licht.position.set(m.ziel.x + A.richtung[0], m.ziel.y + A.richtung[1], m.ziel.z + A.richtung[2]); m.licht.target.position.copy(m.ziel); m.licht.target.updateMatrixWorld();
    const k = m.kamera; himmelKuppel!.position.copy(k.position); himmelKuppel!.scale.setScalar(k.far * 0.5); /* hinter allem gezeichnet (renderOrder, ohne Tiefe): klein genug, dass die Fernebene sie nicht anschneidet */ });
}
/** Filmsequenzen: ohne Spiel-Einblendungen, außer ?ui=1 */
export function ohneEinblendungen(): void { if (new URLSearchParams(location.search).get("ui") === "1") return; const s = document.createElement("style");
  s.textContent = ".ez-splat,.ez-zahl3d,.ez-balken3d,.ez-name3d,.ez-blase3d,#ez-stufe,#ez-xpdrops,.ez-handel,#ez-dorf-hilfe{display:none!important}"; document.head.appendChild(s); }
/** Weißblende (Teleport): Element über der Bühne, Deckkraft setzt die Szene */
export function blende(farbe = "#eaf6ff"): HTMLDivElement { const d = document.createElement("div"); d.style.cssText = `position:absolute;inset:0;background:${farbe};opacity:0;pointer-events:none;z-index:5`; document.getElementById("buehne")!.appendChild(d); return d; }
/** Einen Ort vorladen (Sprung dorthin, warten bis gebaut) – für Szenen mit zwei Orten */
export async function vorladen(b: Buehne, x: number, z: number): Promise<void> { b.blick = { x, z }; b.motor.springen(x, z); const t0 = performance.now(); while (!b.motor.nahGebaut() && performance.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 150)); }

/* ───────── Teilchen ───────── */
let weichBild: THREE.Texture | null = null;
export function weich2(): THREE.Texture { if (weichBild) return weichBild; const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); weichBild = new THREE.CanvasTexture(c); weichBild.colorSpace = THREE.SRGBColorSpace; return weichBild; }
interface Teil { s: THREE.Sprite; v: THREE.Vector3; leben: number; alt: number; gr0: number; gr1: number; schwer: number; deck: number }
/** Teilchen-Effekte in Szenenzeit (laufen mit der Zeitlupe): Funken, Staub, Glanz */
export class Teilchen {
  private liste: Teil[] = [];
  constructor(private b: Buehne) {}
  private neu(p: THREE.Vector3, v: THREE.Vector3, farbe: number, leben: number, gr0: number, gr1: number, schwer: number, deck: number, additiv: boolean) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: weich2(), color: farbe, transparent: true, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: deck }));
    s.position.copy(p); s.scale.setScalar(gr0); this.b.motor.szene.add(s); this.liste.push({ s, v, leben, alt: 0, gr0, gr1, schwer, deck }); }
  /** Funkenregen beim Treffer (Metall auf Metall) */
  funken(p: THREE.Vector3, n = 26, richtung = new THREE.Vector3(0, 0.6, 0)) { const R = Math.random;
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3(R() - 0.5, R() * 0.9, R() - 0.5).normalize().multiplyScalar(2.5 + R() * 4).add(richtung); this.neu(p, v, i % 3 ? 0xffc760 : 0xfff1c4, 0.35 + R() * 0.45, 0.09 + R() * 0.05, 0.02, 9, 1, true); }
    this.neu(p, new THREE.Vector3(), 0xfff4d8, 0.18, 0.6, 1.6, 0, 0.9, true); /* Lichtblitz */ }
  /** Staubwolke am Boden (Schritt, Aufprall, Ansturm) */
  staub(x: number, z: number, n = 8, stark = 1) { const R = Math.random, y = this.b.motor.hoehe(x, z) + 0.15;
    for (let i = 0; i < n; i++) { const w = R() * 6.283, v = new THREE.Vector3(Math.cos(w) * (0.4 + R() * 0.8) * stark, 0.25 + R() * 0.5, Math.sin(w) * (0.4 + R() * 0.8) * stark); this.neu(new THREE.Vector3(x + (R() - 0.5) * 0.4, y, z + (R() - 0.5) * 0.4), v, 0xb9a283, 1.1 + R() * 0.8, 0.35 * stark, 1.4 * stark, -0.3, 0.55, false); } }
  /** Glanz, der über einen Punkt zieht (Klinge, Beute) */
  glanz(p: THREE.Vector3, farbe = 0xfff6da, gr = 0.9) { this.neu(p, new THREE.Vector3(), farbe, 0.5, gr * 0.2, gr, 0, 1, true); }
  /** je Bild mit der Szenenzeit */
  schritt(dt: number) { for (const q of [...this.liste]) { q.alt += dt; const k = q.alt / q.leben; if (k >= 1) { this.b.motor.szene.remove(q.s); q.s.material.dispose(); this.liste.splice(this.liste.indexOf(q), 1); continue; }
      q.v.y -= q.schwer * dt; q.s.position.addScaledVector(q.v, dt); if (q.schwer > 0) q.v.multiplyScalar(1 - 1.2 * dt); else q.v.multiplyScalar(1 - 1.8 * dt);
      q.s.scale.setScalar(q.gr0 + (q.gr1 - q.gr0) * k); q.s.material.opacity = q.deck * (1 - k * k); } }
  alleWeg() { for (const q of this.liste) { this.b.motor.szene.remove(q.s); q.s.material.dispose(); } this.liste = []; }
}
