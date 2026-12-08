/*
 * Mythara – sichtbare Effekte der Spezialangriffe (Etappe 1, Wunsch des Nutzers 08.12.): Partikel und leuchtende Ringe in der 3D-Welt.
 * Die Bewegung der Figur kommt aus dem Modell (spezial_*), hier kommt alles dazu, was man im Bild sehen soll:
 *   wirbelwind   Schwung aus Staub und Gold, der sich spiralig um den Helden dreht und aufweitet, dazu ein Windring am Boden
 *   arkansiegel  violettes Siegel (Ringe mit Runenstrichen) am Gegner, aus dem Funken aufsteigen
 *   eisenschuss  heller Streifen vom Helden zum Gegner, dann ein Funkenschauer am Einschlag
 *   ranken       grüne Ranken-Partikel, die spiralig um den Gegner wachsen und welken
 *   bruch        Steinsplitter, die auf den Gegner herabregnen, mit glühendem Riss-Ring am Boden
 * Alles ist reine Darstellung (kein Einfluss auf Kampf oder Server), endet von selbst und räumt auf (alleWeg beim Verlassen).
 */
import * as THREE from "three";

export type SpezialFxArt = "wirbelwind" | "arkansiegel" | "eisenschuss" | "ranken" | "bruch";
export interface FxStelle { x: number; z: number; h: number }
interface Teil { an: THREE.Object3D; t: number; dauer: number; pt?: { pos: THREE.BufferAttribute; start: Float32Array; daten: Float32Array; punkte: THREE.Points }; schritt: (k: number, dt: number) => void }

let punktTextur: THREE.Texture | null = null;
/** weicher runder Punkt (einmal gemalt), damit die Partikel nicht eckig aussehen */
function punkt(): THREE.Texture { if (punktTextur) return punktTextur; const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!;
  const v = g.createRadialGradient(16, 16, 0, 16, 16, 16); v.addColorStop(0, "rgba(255,255,255,1)"); v.addColorStop(0.4, "rgba(255,255,255,0.7)"); v.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = v; g.fillRect(0, 0, 32, 32);
  punktTextur = new THREE.CanvasTexture(c); return punktTextur; }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class SpezialFx3D {
  private teile: Teil[] = [];
  constructor(private szene: THREE.Scene, private hoehe: (x: number, z: number) => number) {}
  /** Wie viele Effekte laufen gerade (für Prüfungen) */
  get laufend(): number { return this.teile.length; }

  /** Ein Effekt: von = Stelle des Helden, ziel = Stelle des Gegners (falls bekannt) */
  start(art: SpezialFxArt | string, von: FxStelle, ziel?: FxStelle | null): void {
    switch (art) {
      case "wirbelwind": this.wirbelwind(von); break;
      case "arkansiegel": this.siegel(ziel || vor(von)); break;
      case "eisenschuss": this.schuss(von, ziel || vor(von)); break;
      case "ranken": this.ranken(ziel || vor(von)); break;
      case "bruch": this.bruch(ziel || vor(von)); break;
    } }

  /** Alle Effekte entfernen (Kampf verlassen) */
  alleWeg(): void { for (const t of this.teile) this.weg(t); this.teile = []; }
  schritt(dt: number): void { for (let i = this.teile.length - 1; i >= 0; i--) { const t = this.teile[i]; t.t += dt; const k = Math.min(1, t.t / t.dauer); t.schritt(k, dt); if (t.t >= t.dauer) { this.weg(t); this.teile.splice(i, 1); } } }

  private weg(t: Teil): void { this.szene.remove(t.an); t.an.traverse((o) => { const m = o as THREE.Mesh & THREE.Points; if (m.geometry) m.geometry.dispose(); const mat = m.material as THREE.Material | undefined; if (mat && typeof mat.dispose === "function") mat.dispose(); }); }
  private y(x: number, z: number): number { return this.hoehe(x, z); }

  /** Partikelwolke: n Punkte, Start je Punkt aus f(i) = [x, y, z, daten…]; Bewegung je Bild aus b(k, i, aus) */
  private wolke(mitte: FxStelle, n: number, farbe: number, groesse: number, dauer: number, anf: (i: number, aus: Float32Array) => void, bewegen: (k: number, i: number, p: Float32Array, d: Float32Array) => void, additiv = true): Teil {
    const pos = new Float32Array(n * 3), daten = new Float32Array(n * 4), start = new Float32Array(n * 3); for (let i = 0; i < n; i++) { anf(i, daten.subarray(i * 4, i * 4 + 4)); }
    const geo = new THREE.BufferGeometry(); const attr = new THREE.BufferAttribute(pos, 3); geo.setAttribute("position", attr);
    const mat = new THREE.PointsMaterial({ color: farbe, size: groesse, map: punkt(), transparent: true, opacity: 1, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
    const punkte = new THREE.Points(geo, mat); punkte.frustumCulled = false; const gruppe = new THREE.Group(); gruppe.position.set(mitte.x, this.y(mitte.x, mitte.z), mitte.z); gruppe.add(punkte); this.szene.add(gruppe);
    const teil: Teil = { an: gruppe, t: 0, dauer, pt: { pos: attr, start, daten, punkte }, schritt: (k, dt) => { for (let i = 0; i < n; i++) bewegen(k, i, pos.subarray(i * 3, i * 3 + 3), daten.subarray(i * 4, i * 4 + 4)); attr.needsUpdate = true; mat.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; void dt; } };
    this.teile.push(teil); return teil; }

  /** flacher leuchtender Ring am Boden; wächst von r0 auf r1 und blendet aus */
  private ring(mitte: FxStelle, farbe: number, r0: number, r1: number, dauer: number, dreh = 0, additiv = true): void {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.9, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; const g = new THREE.Group(); g.position.set(mitte.x, this.y(mitte.x, mitte.z) + 0.06, mitte.z); g.add(m); this.szene.add(g);
    this.teile.push({ an: g, t: 0, dauer, schritt: (k) => { const r = r0 + (r1 - r0) * k; m.scale.set(r, r, 1); m.rotation.z = dreh * k; (m.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k * k); } }); }

  private wirbelwind(v: FxStelle): void {
    this.wolke(v, 90, 0xd9a441, 0.28, 1.1, (i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.2, 1.6); d[2] = rnd(0.5, 1.1); d[3] = rnd(5, 9); },
      (k, _i, p, d) => { const a = d[0] + k * d[3], r = d[2] + k * 1.5; p[0] = Math.cos(a) * r; p[1] = 0.1 + d[1] * (0.3 + k * 0.9); p[2] = Math.sin(a) * r; }, false);
    this.wolke(v, 40, 0xffffff, 0.2, 0.9, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.5, 1.8); d[2] = rnd(0.3, 0.8); d[3] = rnd(-8, -5); },
      (k, _i, p, d) => { const a = d[0] + k * d[3], r = d[2] + k * 1.1; p[0] = Math.cos(a) * r; p[1] = d[1] * (0.4 + k * 0.6); p[2] = Math.sin(a) * r; });
    this.ring(v, 0xe8b64a, 0.4, 2.1, 0.8, 2.5, false); }

  private siegel(z: FxStelle): void {
    this.ring(z, 0x8a4dff, 0.3, 1.5, 1.6, 1.2, false); this.ring(z, 0x5b2bd6, 0.2, 1.1, 1.6, -2, false);
    // Runenstriche: kleine leuchtende Stäbe im Kreis, drehen sich mit
    const g = new THREE.Group(); g.position.set(z.x, this.y(z.x, z.z) + 0.08, z.z);
    for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.34), new THREE.MeshBasicMaterial({ color: 0x6b2fe0, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })); const a = (i / 8) * Math.PI * 2; s.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95); s.rotation.x = -Math.PI / 2; s.rotation.z = a; g.add(s); }
    this.szene.add(g); this.teile.push({ an: g, t: 0, dauer: 1.6, schritt: (k) => { g.rotation.y = k * 3; const s = 0.7 + 0.5 * Math.min(1, k * 3); g.scale.set(s, s, s); g.children.forEach((c) => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - k * k)); } });
    this.wolke(z, 60, 0x9a5cff, 0.2, 1.6, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.1, 0.95); d[2] = rnd(0.5, 1.6); d[3] = rnd(0, 0.5); },
      (k, _i, p, d) => { const a = d[0] + k * 2; p[0] = Math.cos(a) * d[1]; p[1] = 0.1 + ((k * d[2] * 2.4 + d[3]) % 2.2); p[2] = Math.sin(a) * d[1]; }, false); }

  private schuss(v: FxStelle, z: FxStelle): void {
    const y0 = this.y(v.x, v.z) + 1.3, y1 = this.y(z.x, z.z) + 1.0, dx = z.x - v.x, dz = z.z - v.z, dy = y1 - y0, l = Math.max(0.5, Math.hypot(dx, dy, dz));
    const streifen = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
    const g = new THREE.Group(); g.add(streifen); this.szene.add(g);
    this.teile.push({ an: g, t: 0, dauer: 0.35, schritt: (k) => { const kopf = Math.min(1, k * 2.4), schwanz = Math.max(0, k * 2.4 - 0.7), a = schwanz, b = kopf, len = Math.max(0.01, (b - a) * l);
      const mx = v.x + dx * (a + b) / 2, my = y0 + dy * (a + b) / 2, mz = v.z + dz * (a + b) / 2; g.position.set(mx, my, mz); streifen.scale.set(1, len, 1);
      streifen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); (streifen.material as THREE.MeshBasicMaterial).opacity = 1 - Math.max(0, k - 0.6) / 0.4; } });
    // Funken am Einschlag, beginnen verzögert (die Wolke ist von Anfang an da, die Punkte sitzen erst im Zentrum)
    this.wolke(z, 50, 0xfff2c0, 0.2, 0.9, (_i, d) => { const a = rnd(0, Math.PI * 2); d[0] = Math.cos(a) * rnd(1, 3.2); d[1] = rnd(0.8, 2.6); d[2] = Math.sin(a) * rnd(1, 3.2); d[3] = rnd(0.12, 0.2); },
      (k, _i, p, d) => { const s = Math.max(0, (k - d[3]) / (1 - d[3])); p[0] = d[0] * s * 0.6; p[1] = 1 + d[1] * s * 0.6 - s * s * 1.4; p[2] = d[2] * s * 0.6; });
    this.ring(z, 0xdfeaff, 0.2, 1.0, 0.5); }

  private ranken(z: FxStelle): void {
    this.wolke(z, 110, 0x2fae3c, 0.26, 2.4, (i, d) => { d[0] = (i % 5) * (Math.PI * 2 / 5) + rnd(-0.2, 0.2); d[1] = rnd(0, 1); d[2] = rnd(0.45, 0.8); d[3] = rnd(1.2, 2.2); },
      (k, _i, p, d) => { const wachs = Math.min(1, k * 2.2), welk = Math.max(0, (k - 0.75) / 0.25), h = d[1] * d[3] * wachs, a = d[0] + h * 2.4; const r = d[2] * (1 - welk * 0.6); p[0] = Math.cos(a) * r; p[1] = h * (1 - welk * 0.7); p[2] = Math.sin(a) * r; }, false);
    this.wolke(z, 30, 0x7ddc5a, 0.18, 2.4, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.2, 1.4); d[2] = rnd(0.3, 0.9); d[3] = rnd(0, 1); },
      (k, _i, p, d) => { const a = d[0] + k * 2; p[0] = Math.cos(a) * d[2]; p[1] = d[1] + Math.sin(k * 9 + d[3] * 6) * 0.1; p[2] = Math.sin(a) * d[2]; }, false);
    this.ring(z, 0x2fae3c, 0.3, 1.1, 0.9, 0, false); }

  private bruch(z: FxStelle): void {
    this.wolke(z, 70, 0x7a6a55, 0.3, 1.6, (_i, d) => { const a = rnd(0, Math.PI * 2); d[0] = Math.cos(a) * rnd(0, 0.9); d[1] = rnd(0, 0.5); d[2] = Math.sin(a) * rnd(0, 0.9); d[3] = rnd(0.3, 0.8); },
      (k, _i, p, d) => { const t = Math.min(1, Math.max(0, (k - d[1] * 0.4) / 0.6)); p[0] = d[0]; p[1] = 2.4 - 2.3 * t * t - (t > 0.98 ? 0 : 0); p[2] = d[2]; if (p[1] < 0.05) p[1] = 0.05; }, false);
    this.wolke(z, 40, 0xff7a1a, 0.2, 1.6, (_i, d) => { const a = rnd(0, Math.PI * 2); d[0] = a; d[1] = rnd(0.2, 1.2); d[2] = rnd(0.8, 1.6); d[3] = rnd(0, 1); },
      (k, _i, p, d) => { const s = Math.max(0, (k - 0.35) / 0.65); p[0] = Math.cos(d[0]) * d[1] * s * 1.1; p[1] = 0.1 + s * d[2] * 0.9 - s * s * 0.9; p[2] = Math.sin(d[0]) * d[1] * s * 1.1; }, false);
    this.ring(z, 0xe0620a, 0.2, 1.6, 1.1, 0, false); } }

/** keine Zielstelle bekannt: ein paar Felder vor dem Helden (Blick unbekannt: nach +x) */
const vor = (v: FxStelle): FxStelle => ({ x: v.x + 1.6, z: v.z, h: v.h });
