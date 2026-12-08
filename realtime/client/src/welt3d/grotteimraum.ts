/*
 * Riftmere – Lichtergrotte als Raum in der Spielwelt (Plan doku/konzepte/lichtergrotte-raum.md): was sich im Durchgang bewegt oder ändert, zeichnet dieses Stück
 * in die Weltszene: Seelenlichter, Irrwische, der leuchtende Bindestein, dunkle Laternen und der Lichtschein der Laternen. Die festen Dinge (Felsen, Becken, Steine,
 * Laternen) stehen als Weltobjekte im Raum (werkzeug/welt/lichtergrotte.py). Der Server rechnet; das Stück bekommt { t: "grotte", tat: "stand" } mit Feldwerten
 * (Feld + ox/oy = Weltstelle). Keine neuen Lichtquellen (das würde alle Shader neu übersetzen): der Schein sind Sprites.
 */
import * as THREE from "three";
import { glbSetzen, glbVorlage } from "./weltglb";

export interface RaumKarte { ox: number; oy: number; laternen: [number, number][]; steine: [number, number][] }
export interface RaumStand { laternen: { h: number; aus: boolean }[]; stein: number; vorlauf: number; lichter: { i: number; a: string; x: number; y: number; r: number; g: boolean }[]; wische: { l: number }[]; held: { x: number; y: number; k: string[]; l: string[] } }
interface Boden { hoehe(x: number, z: number): number; szene: THREE.Scene; kamera: THREE.Camera; r: THREE.WebGLRenderer }
const D = "img/objekte3d/lichtergrotte/", G = "img/objekte3d/grotte/";
const FARBE: Record<string, number> = { irrlicht: 0xc9ffe0, nebellicht: 0x6fe0c8, mondlicht: 0xcfe3ff, sternlicht: 0xffe9a8 };
let scheinTextur: THREE.Texture | null = null;
function schein(): THREE.Texture {
  if (scheinTextur) return scheinTextur; const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (scheinTextur = new THREE.CanvasTexture(c)); }
const sprite = (farbe: number): THREE.Sprite => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: schein(), color: farbe, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); s.renderOrder = 5; return s; };

export class GrotteImRaum {
  private wurzel = new THREE.Group(); private lichter = new Map<number, { g: THREE.Group; s: THREE.Sprite }>(); private wische: THREE.Group[] = []; private ray = new THREE.Raycaster();
  private steinHell: THREE.Object3D | null = null; private steinSchein = sprite(0x7fe0a8); private laternenAus: (THREE.Object3D | null)[] = []; private laternenSchein: THREE.Sprite[] = [];
  private stand: RaumStand | null = null; private weg = false; private liste: THREE.Object3D[] = [];
  constructor(private B: Boden, private karte: RaumKarte) {
    B.szene.add(this.wurzel); this.wurzel.add(this.steinSchein); this.steinSchein.visible = false;
    karte.steine.forEach(() => void 0);
    this.steinHell = glbSetzen(this.wurzel, this.liste, G + "grotten_bindestein_hell.glb", 0, 0, 0, 0.47, 0); this.steinHell.visible = false;
    karte.laternen.forEach(([x, y], i) => { const [wx, wy] = this.welt(x, y); this.laternenAus[i] = glbSetzen(this.wurzel, this.liste, G + "grotten_laterne_aus.glb", wx, B.hoehe(wx, wy), wy, 0.43 * 1.02, 0); this.laternenAus[i]!.visible = false;
      const s = sprite(0xffb347); s.position.set(wx, B.hoehe(wx, wy) + 0.7, wy); this.wurzel.add(s); this.laternenSchein[i] = s; });
    for (const a of Object.keys(FARBE)) { void glbVorlage(D + "seelenlicht_" + a + ".glb"); } void glbVorlage(D + "irrwisch.glb");
  }
  private welt(x: number, y: number): [number, number] { return [x + this.karte.ox, y + this.karte.oy]; }
  /** Neuer Stand des Servers */
  setze(s: RaumStand): void {
    if (this.weg) return; this.stand = s; const B = this.B, k = this.karte;
    s.laternen.forEach((l, i) => { const o = this.laternenAus[i], sp = this.laternenSchein[i]; if (o) o.visible = l.aus; if (sp) { sp.visible = !l.aus; const f = l.h / 100; sp.scale.setScalar(1.2 + 2.2 * f); (sp.material as THREE.SpriteMaterial).opacity = 0.2 + 0.4 * f; } });
    const [sx, sy] = this.welt(k.steine[s.stein][0], k.steine[s.stein][1]); if (this.steinHell) { this.steinHell.position.set(sx, B.hoehe(sx, sy), sy); this.steinHell.visible = true; }
    this.steinSchein.position.set(sx, B.hoehe(sx, sy) + 0.6, sy); this.steinSchein.visible = true; this.steinSchein.scale.setScalar(2.4);
    const da = new Set<number>();
    for (const l of s.lichter) { da.add(l.i); let e = this.lichter.get(l.i);
      if (!e) { const g = new THREE.Group(), sp = sprite(FARBE[l.a] || 0xffffff); sp.scale.setScalar(1.0); g.add(sp); this.wurzel.add(g); e = { g, s: sp }; this.lichter.set(l.i, e);
        void glbVorlage(D + "seelenlicht_" + l.a + (l.g ? "_gesperrt" : "") + ".glb").then((v) => { if (!v || this.weg || !e!.g.parent) return; const c = v.obj.clone(true); c.position.y -= v.unten; const h = new THREE.Group(); h.add(c); h.scale.setScalar(1.0); h.position.y = 0.1; e!.g.add(h); }); }
      const [wx, wy] = this.welt(l.x, l.y); e.g.position.set(wx, B.hoehe(wx, wy) + 0.7 + Math.sin(performance.now() / 500 + l.i) * 0.15, wy); e.g.scale.setScalar(Math.max(0.3, Math.min(1, l.r / 8))); }
    for (const [i, e] of this.lichter) if (!da.has(i)) { this.wurzel.remove(e.g); this.lichter.delete(i); }
    while (this.wische.length < s.wische.length) { const g = new THREE.Group(); this.wische.push(g); this.wurzel.add(g); void glbVorlage(D + "irrwisch.glb").then((v) => { if (!v || this.weg) return; const c = v.obj.clone(true); c.position.y -= v.unten; c.scale.setScalar(0.8); g.add(c); }); }
    this.wische.forEach((g, i) => { const w = s.wische[i]; g.visible = Boolean(w); if (w) { const [lx, ly] = this.welt(k.laternen[w.l][0], k.laternen[w.l][1]), t = performance.now() / 1000; g.position.set(lx + Math.sin(t * 2) * 0.5, B.hoehe(lx, ly) + 0.6, ly + 1.4 + Math.cos(t * 2.4) * 0.3); g.userData.i = i; } });
  }
  /** Antippen: liegt ein Irrwisch unter dem Finger? Liefert seinen Index oder -1 */
  wisch(cx: number, cy: number): number {
    if (!this.stand || !this.stand.wische.length) return -1; const r = this.B.r.domElement.getBoundingClientRect(); if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return -1;
    this.ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.B.kamera);
    let best = -1, bd = 1e9; this.wische.forEach((g, i) => { if (!g.visible) return; const hit = this.ray.ray.distanceToPoint(g.position); if (hit < 1.1 && hit < bd) { bd = hit; best = i; } }); return best; }
  /** Pro Bild: Lichter schweben, Schein flackert */
  schritt(): void { if (!this.stand) return; const t = performance.now() / 1000;
    for (const [i, e] of this.lichter) e.g.position.y += Math.sin(t * 3 + i) * 0.002; this.laternenSchein.forEach((s, i) => { if (s.visible) s.material.opacity *= 0.98 + 0.02 * Math.sin(t * 7 + i * 2); }); }
  abbauen(): void { this.weg = true; this.B.szene.remove(this.wurzel); }
}

/** Der Lichtschweif (Beute der Lichtkiste, nur Zierde): ein leuchtender Streifen hinter dem Helden, solange er unterwegs ist. Das Modell läuft in −z; es zeigt entgegen der Gehrichtung */
export class LichtschweifSpur {
  private g = new THREE.Group(); private da = false; private zuletzt = { x: NaN, y: NaN }; private dreh = 0; private bewegt = 0; private geladen = false;
  constructor(private B: Pick<Boden, "hoehe" | "szene">) { this.g.visible = false; B.szene.add(this.g); }
  private laden(): void { if (this.geladen) return; this.geladen = true; void glbVorlage(D + "lichtschweif.glb").then((v) => { if (!v) return; const c = v.obj.clone(true); c.position.y -= v.unten; this.g.add(c); }); }
  /** besitzt: liegt der Lichtschweif beim Spieler? x/y: Weltstelle des Helden */
  schritt(dt: number, x: number, y: number, besitzt: boolean): void {
    if (besitzt && !this.da) { this.da = true; this.laden(); } if (!besitzt) { this.g.visible = false; return; }
    const dx = x - this.zuletzt.x, dy = y - this.zuletzt.y; this.zuletzt = { x, y };
    if (Number.isFinite(dx) && Math.hypot(dx, dy) > 0.002) { const ziel = Math.atan2(-dx, -dy) + Math.PI; /* −z des Modells soll gegen die Gehrichtung zeigen */ let d = ziel - this.dreh; d = Math.atan2(Math.sin(d), Math.cos(d)); this.dreh += d * Math.min(1, dt * 8); this.bewegt = 0.6; } else this.bewegt = Math.max(0, this.bewegt - dt);
    this.g.visible = this.bewegt > 0; this.g.position.set(x, this.B.hoehe(x, y) + 0.05, y); this.g.rotation.y = this.dreh; }
  abbauen(): void { this.B.szene.remove(this.g); }
}
