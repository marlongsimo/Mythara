/*
 * Riftmere – Lichtergrotte in 3D (Etappe 2, Modelle von Figuren: img/objekte3d/lichtergrotte/*.glb, Kennungen siehe fabrik/lichtergrotte/LIESMICH.md).
 * Eigene kleine Szene im Fenster der Grotte (nicht in der Spielwelt): schräge Sicht von Süden, Lichter, Laternen, Bindesteine und Irrwisch als Modelle.
 * Der Server rechnet alles; hier nur Anzeige (grotte.ts gibt jeden Stand hinein) und Auswahl per Tippen. Fehlt ein Modell oder WebGL, bleibt die Draufsicht.
 */
import * as THREE from "three";
import { glbVorlage } from "./welt3d/weltglb";

const D = "img/objekte3d/lichtergrotte/";
export interface G3Karte { b: number; h: number; wasser: { x: number; y: number; rx: number; ry: number }[]; laternen: [number, number][]; steine: [number, number][] }
export interface G3Stand { held: { x: number; y: number; l: string[]; k: string[] }; lichter: { i: number; a: string; x: number; y: number; r: number; g: boolean }[]; laternen: { h: number; aus: boolean }[]; stein: number; vorlauf: number; wische: { l: number }[] }
const FARBE: Record<string, number> = { irrlicht: 0xc9ffe0, nebellicht: 0x6fe0c8, mondlicht: 0xcfe3ff, sternlicht: 0xffe9a8 };
const zufall = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

export class Grotte3D {
  readonly cv: HTMLCanvasElement; private r: THREE.WebGLRenderer; private szene = new THREE.Scene(); private kamera: THREE.PerspectiveCamera; private ray = new THREE.Raycaster();
  private lichter = new Map<number, THREE.Object3D>(); private laternen: THREE.Object3D[][] = []; private steine: THREE.Object3D[][] = []; private wische: THREE.Object3D[] = []; private krist: THREE.Object3D[] = []; private held = new THREE.Group();
  private mixer: THREE.AnimationMixer[] = []; private uhr = new THREE.Clock(); private heldZiel = new THREE.Vector3(); private karte: G3Karte; private ground: THREE.Mesh; private laternenLichter: THREE.PointLight[] = []; private steinLicht = new THREE.PointLight(0x7fe0a8, 2, 7);
  private vor: Record<string, THREE.Object3D | null> = {}; private weg = false;
  constructor(karte: G3Karte) {
    this.karte = karte; this.cv = document.createElement("canvas"); this.r = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true }); this.r.setClearColor(0x050c0e);
    this.kamera = new THREE.PerspectiveCamera(50, karte.b / karte.h, 0.5, 80); this.kamera.position.set(karte.b / 2, 20, karte.h + 3); this.kamera.lookAt(karte.b / 2, 0, karte.h / 2 - 0.5);
    this.szene.add(new THREE.AmbientLight(0x6f8f9a, 0.9)); const d = new THREE.DirectionalLight(0x9fc4d0, 0.5); d.position.set(5, 12, 8); this.szene.add(d);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(karte.b + 2, karte.h + 2), new THREE.MeshLambertMaterial({ color: 0x1d3034 })); this.ground.rotation.x = -Math.PI / 2; this.ground.position.set(karte.b / 2, 0, karte.h / 2); this.szene.add(this.ground);
    for (const w of karte.wasser) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshLambertMaterial({ color: 0x0a3a46, emissive: 0x04202a, transparent: true, opacity: 0.92 })); m.rotation.x = -Math.PI / 2; m.scale.set(w.rx, w.ry, 1); m.position.set(w.x + 0.5, 0.03, w.y + 0.5); this.szene.add(m); }
    this.szene.add(this.held); const koerper = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.4, 12), new THREE.MeshLambertMaterial({ color: 0xe8d9a8 })), kopf = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), new THREE.MeshLambertMaterial({ color: 0xf0e2bf }));
    koerper.position.y = 0.7; kopf.position.y = 1.65; this.held.add(koerper, kopf); this.held.position.set(karte.b / 2, 0, karte.h - 1.5); this.heldZiel.copy(this.held.position);
    this.steinLicht.position.y = 2; this.szene.add(this.steinLicht); void this.aufbauen();
  }
  private async modell(id: string): Promise<THREE.Object3D | null> { if (this.vor[id] !== undefined) return this.vor[id]; const v = await glbVorlage(D + id + ".glb"); if (!v) return (this.vor[id] = null); const c = v.obj; (c as THREE.Object3D & { _u: number })._u = v.unten; (c as THREE.Object3D & { _c: THREE.AnimationClip[] })._c = v.clips; return (this.vor[id] = c); }
  /** Klon eines Modells (Unterkante auf 0), Clip „leben“ läuft */
  private async neu(id: string): Promise<THREE.Object3D | null> { const v = await this.modell(id); if (!v || this.weg) return null; const g = new THREE.Group(), c = v.clone(true); c.position.y -= (v as unknown as { _u: number })._u; g.add(c);
    const clips = (v as unknown as { _c: THREE.AnimationClip[] })._c; if (clips && clips.length) { const m = new THREE.AnimationMixer(c), a = m.clipAction(clips[0]); a.play(); m.setTime(Math.random() * clips[0].duration); this.mixer.push(m); } return g; }
  private async aufbauen(): Promise<void> {
    const k = this.karte, zu = zufall(11);
    const stell = async (id: string, x: number, y: number, s = 1, dreh = 0) => { const o = await this.neu(id); if (!o) return null; o.position.set(x, 0, y); o.scale.setScalar(s); o.rotation.y = dreh; this.szene.add(o); return o; };
    for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283, x = k.b / 2 + Math.cos(t) * (k.b / 2 + 0.6), y = k.h / 2 + Math.sin(t) * (k.h / 2 + 0.4); if (Math.abs(x - k.b / 2) < 2.2 && y > k.h - 3) continue;
      void stell(i % 3 === 0 ? "fels_gross" : i % 3 === 1 ? "fels_mittel" : "fels_klein", x, y, 0.8 + zu() * 0.4, zu() * 6.28); }
    for (let i = 0; i < 12; i++) { const x = zu() < 0.5 ? 0.8 + zu() * 2 : k.b - 0.8 - zu() * 2; void stell(["pilz_klein", "pilz_gruppe", "pilz_gross", "moos"][i % 4], x, 1.5 + zu() * (k.h - 3), 0.9, zu() * 6.28); }
    void stell("lichtkiste", k.b / 2 + 3, k.h - 1.2, 1, -0.4);
    k.laternen.forEach(async ([x, y], i) => { const z = await Promise.all(["laterne_hell", "laterne_schwach", "laterne_aus"].map((id) => this.neu(id))); this.laternen[i] = z.filter(Boolean) as THREE.Object3D[]; for (const o of this.laternen[i]) { o.position.set(x + 0.5, 0, y + 0.5); o.scale.setScalar(1.8); this.szene.add(o); } this.zustand(i, 100, false);
      const L = new THREE.PointLight(0xffb347, 1.5, 9); L.position.set(x + 0.5, 1.6, y + 0.9); this.szene.add(L); this.laternenLichter[i] = L; });
    k.steine.forEach(async ([x, y], i) => { const z = await Promise.all(["bindestein_dunkel", "bindestein_glimmt", "bindestein_hell"].map((id) => this.neu(id))); this.steine[i] = z.filter(Boolean) as THREE.Object3D[]; for (const o of this.steine[i]) { o.position.set(x + 0.5, 0, y + 0.5); o.scale.setScalar(1.9); this.szene.add(o); } this.steinZeigen(i, 0); });
    void this.neu("irrwisch").then(() => 0); for (const a of ["irrlicht", "nebellicht", "mondlicht", "sternlicht"]) { void this.modell("seelenlicht_" + a); void this.modell("kristall_" + a); } for (const a of ["nebellicht", "mondlicht", "sternlicht"]) void this.modell("seelenlicht_" + a + "_gesperrt");
  }
  private zustand(i: number, h: number, aus: boolean): void { const z = this.laternen[i]; if (!z || z.length < 3) return; const w = aus ? 2 : h < 40 ? 1 : 0; z.forEach((o, n) => (o.visible = n === w)); const L = this.laternenLichter[i]; if (L) L.intensity = aus ? 0 : 0.3 + 1.5 * (h / 100); }
  private steinZeigen(i: number, w: number): void { const z = this.steine[i]; if (z && z.length >= 3) z.forEach((o, n) => (o.visible = n === w)); }
  /** Neuer Stand des Servers */
  stand(s: G3Stand): void {
    this.heldZiel.set(s.held.x + 0.5, 0, s.held.y + 0.5);
    s.laternen.forEach((l, i) => this.zustand(i, l.h, l.aus)); this.karte.steine.forEach((_, i) => this.steinZeigen(i, i === s.stein ? 2 : i === s.vorlauf ? 1 : 0));
    const [sx, sy] = this.karte.steine[s.stein]; this.steinLicht.position.set(sx + 0.5, 1.6, sy + 0.5);
    const da = new Set<number>(); for (const l of s.lichter) { da.add(l.i); let o = this.lichter.get(l.i); if (!o) { const id = "seelenlicht_" + l.a + (l.g ? "_gesperrt" : ""); const g = new THREE.Group(); this.lichter.set(l.i, (o = g)); this.szene.add(g); void this.neu(id).then((m) => { if (m) g.add(m); }); }
      o.position.set(l.x + 0.5, 0.9 + Math.sin(performance.now() / 500 + l.i) * 0.15, l.y + 0.5); o.scale.setScalar(Math.min(1, l.r / 8) * 1.2); }
    for (const [i, o] of this.lichter) if (!da.has(i)) { this.szene.remove(o); this.lichter.delete(i); }
    while (this.wische.length < s.wische.length) { const g = new THREE.Group(); this.wische.push(g); this.szene.add(g); void this.neu("irrwisch").then((m) => { if (m) { m.scale.setScalar(1.3); g.add(m); } }); }
    this.wische.forEach((g, i) => { const w = s.wische[i]; g.visible = Boolean(w); if (w) { const [lx, ly] = this.karte.laternen[w.l], t = performance.now() / 1000; g.position.set(lx + 0.5 + Math.sin(t * 2) * 0.5, 0.6, ly + 1.8 + Math.cos(t * 2.4) * 0.3); g.userData.i = i; } });
    const tr = [...s.held.l.map((a) => ["l", a]), ...s.held.k.map((a) => ["k", a])].slice(0, 12); this.krist.forEach((o) => this.held.remove(o)); this.krist = [];
    tr.forEach(([art, a], n) => { const m = new THREE.Mesh(new THREE.SphereGeometry(art === "k" ? 0.14 : 0.09, 8, 6), new THREE.MeshBasicMaterial({ color: FARBE[a] || 0xffffff })); m.userData.n = n; this.held.add(m); this.krist.push(m); });
  }
  /** Was liegt unter dem Finger: ein Irrwisch (Index) oder ein Feld */
  waehlen(cx: number, cy: number): { wisch?: number; feld?: [number, number] } | null {
    const r = this.cv.getBoundingClientRect(); const p = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); this.ray.setFromCamera(p, this.kamera);
    const w = this.ray.intersectObjects(this.wische.filter((g) => g.visible), true)[0]; if (w) { let o: THREE.Object3D | null = w.object; while (o && o.userData.i === undefined) o = o.parent; if (o) return { wisch: o.userData.i as number }; }
    const h = this.ray.intersectObject(this.ground)[0]; return h ? { feld: [Math.floor(h.point.x), Math.floor(h.point.z)] } : null; }
  groesse(b: number, h: number): void { this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.setSize(b, h, false); this.cv.style.width = b + "px"; this.cv.style.height = h + "px"; this.kamera.aspect = b / h; this.kamera.updateProjectionMatrix(); }
  zeichnen(): void { const dt = Math.min(0.1, this.uhr.getDelta()), t = performance.now() / 1000; for (const m of this.mixer) m.update(dt); this.held.position.lerp(this.heldZiel, 0.25);
    this.krist.forEach((o, n) => { const w = (n / Math.max(1, this.krist.length)) * 6.283 + t * 1.2; o.position.set(Math.cos(w) * 0.8, 1.1 + Math.sin(t * 2 + n) * 0.1, Math.sin(w) * 0.8); }); this.r.render(this.szene, this.kamera); }
  abbauen(): void { this.weg = true; this.r.dispose(); }
}
export const webglDa = (): boolean => { try { const c = document.createElement("canvas"); return Boolean(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } };
