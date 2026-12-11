/*
 * Mythara – Dorfbewohner der 3D-Welt als echte 3D-Modelle der Figuren-Fabrik (img/figuren-echt3d/, Bewegungen ruhe und gehen).
 *
 * Stehende Figuren: Wer in den Weltdaten steht (Chunk figuren[]) und hier ein Modell hat, steht als 3D-Modell da (die Wachen → stadtwache3d);
 *   alle anderen Figuren der Weltdaten werden nicht gezeigt (keine 2D-Figuren in der Welt).
 * Wandernde Figuren (WANDERER): gehören zu einem Haus, laufen darin zwischen zufälligen Stellen umher, bleiben immer wieder eine Weile stehen,
 *   treten ab und zu vor die Tür und gehen dann wieder hinein. Wege über die Wegsuche der Welt (Wände, Möbel).
 * Immer 3D (auch mit ?held3d=0): in der Welt gibt es keine 2D-Figuren mehr.
 */
import { schattenFleck } from "./fleck";
import { RUHE_TEMPO } from "./held3d";
import { reiseStelle, type Reise } from "../../../shared/reisende";
import { tierStelle, TIERARTEN, type Tierplatz } from "../../../shared/tiere";
import { PETS, petFolgen } from "../../../shared/pets";
import { gltfLader } from "./gltf";
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { vorlage } from "./held3d";
import { GEHEN_TEMPO } from "../../../shared/feld";

/** Figur der Weltdaten → 3D-Modell */
export const NPC3D: Record<string, string> = { wache: "stadtwache3d" };

type Feld = { x: number; z: number };
/** Wer wo umherläuft: drinnen = Felder im Haus (x0..x1, z0..x1 einschließlich), draussen = Felder vor der Tür */
export const WANDERER: { chunk: string; datei: string; drinnen: [number, number, number, number]; draussen: [number, number, number, number] | null }[] = [
  /* Nia in ihrem Salon an der Nordostecke des Marktplatzes der Waldmark (waldmark_salon_holz_01, Tür nach Süden bei 6465/6428; Stand Waldmark-Ordnung 12/2026) */
  { chunk: "201_200", datei: "npc.nia", drinnen: [6465, 6426, 6467, 6427], draussen: [6463, 6429, 6468, 6430] },
  /* der Bürgermeister im Erdgeschoss des Rathauses an der Westseite des Marktplatzes (waldmark_rathaus_holz_01, Tür nach Süden bei 6437–6439/6419); bleibt drinnen */
  { chunk: "201_200", datei: "npc.buergermeister_waldmark", drinnen: [6435, 6414, 6441, 6418], draussen: null },
  /* vier Leute schlendern über den gepflasterten Marktplatz der Waldmark (um den Brunnen) */
  ...(["npc.marktfrau", "npc.alter_bauer", "npc.junger_knecht", "npc.fischer"] as const) /* die Kräuterfrau steht jetzt am Tränkestand (shared/laeden.ts) */.map((datei, i) => ({ chunk: i < 2 ? "201_200" : "201_201", datei, drinnen: [6442, 6428, 6455, 6437] as [number, number, number, number], draussen: null })),
];

const HOEHE = 2.0, TEMPO = GEHEN_TEMPO; /* Felder je Sekunde: Bewohner gehen wie Helden 1 Feld je Tick („Felder und Schräge“) */
/** ein zufälliges freies Feld im Rechteck (Möbel, Brunnen und Wände sind gesperrt) */
const zufallFeld = (r: [number, number, number, number], frei?: (x: number, z: number) => boolean): Feld => { let f: Feld = { x: 0, z: 0 };
  for (let i = 0; i < 30; i++) { f = { x: r[0] + Math.floor(Math.random() * (r[2] - r[0] + 1)) + 0.5, z: r[1] + Math.floor(Math.random() * (r[3] - r[1] + 1)) + 0.5 }; if (!frei || frei(Math.floor(f.x), Math.floor(f.z))) break; } return f; };

export interface Umgebung { szene: THREE.Scene; hoehe(x: number, z: number): number; gehbar(x: number, z: number): boolean; weg(ax: number, az: number, bx: number, bz: number, felder?: boolean): Feld[] }

/* ───────── Ladezeit (Auftrag 01.12.): Modelle nach Bedarf ─────────
   Früher lud jede Figur ihr Modell beim Anlegen – Bewohner, Händler, Questfiguren und Tiere der ganzen Welt (rund 60 Dateien, über 20 MB) vor „Welt bereit“.
   Jetzt baut sich eine Figur erst auf, wenn sie im Sichtradius des Helden steht (NAH_LADEN Felder, der Motor fragt je Bild).
   Nach „Welt bereit“ lädt der Browser die übrigen Modelldateien im Hintergrund vor (je REST_ZUGLEICH zugleich) – aufgebaut wird die Figur trotzdem erst in der Nähe,
   dann ohne Wartezeit (die Vorlage liegt schon im Speicher). */
export const NAH_LADEN = 64, REST_ZUGLEICH = 2;
const offen = new Set<Npc3D>(), vorgeladen = new Set<string>(); let restFrei = false, restLaeuft = 0, pruefen = 0, heldX = 0, heldZ = 0; const ort = new THREE.Vector3();
const abstand = (f: Npc3D): number => { if (!f.gruppe.parent) return Infinity; f.gruppe.getWorldPosition(ort); return Math.hypot(ort.x - heldX, ort.z - heldZ); };
/** Figuren, die in der Szene stehen und höchstens NAH_LADEN Felder vom Helden (x, z: Weltfelder) entfernt sind, jetzt aufbauen (höchstens alle 250 ms) */
export function npcNahLaden(x: number, z: number, jetzt = performance.now()): number { heldX = x; heldZ = z; if (jetzt < pruefen || !offen.size) return 0; pruefen = jetzt + 250; let n = 0;
  for (const f of [...offen]) if (abstand(f) <= NAH_LADEN) { void f.laden(); n++; } return n; }
/** Vor „Welt bereit“: alle Figuren im Sichtradius aufbauen und warten, bis sie stehen (keine Platzhalter, kein Aufploppen vor dem Spieler) */
export function npcNahBereit(x: number, z: number, weit = NAH_LADEN): Promise<void> { heldX = x; heldZ = z; const warten: Promise<void>[] = []; /* weit: am Handy nur, was sichtbar ist (Startpfad 02.12.) – der Rest lädt danach */
  for (const f of [...offen, ...laufend]) if (abstand(f) <= weit) warten.push(f.laden()); return Promise.all(warten).then(() => undefined); }
/** Figuren, deren Modell gerade geladen wird (für npcNahBereit) */
const laufend = new Set<Npc3D>();
/** Nach „Welt bereit“: die Modelldateien der übrigen Figuren im Hintergrund vorladen – die nächsten zuerst, damit sie da sind, bevor man hinläuft */
export function npcRestLaden(): void { restFrei = true; weiter(); }
/** wie viele Modelldateien noch nicht geladen sind (für Prüfungen) */
export const npcOffen = (): number => restLaeuft + new Set([...offen].map((f) => f.datei).filter((d) => !vorgeladen.has(d))).size;
function weiter(): void { while (restFrei && restLaeuft < REST_ZUGLEICH) { let d = "", best = Infinity; for (const f of offen) if (!vorgeladen.has(f.datei)) { const a = abstand(f); if (a < best || !d) { best = a; d = f.datei; } } if (!d) return;
  vorgeladen.add(d); restLaeuft++; void vorlage(d).then((v) => gpuVormerken(v.szene)).catch(() => undefined).finally(() => { restLaeuft--; weiter(); }); } }
/* Hochladen auf die Grafikkarte verteilt: die Bilder vorgeladener Modelle je Bild höchstens eins (npcGpuSchritt aus dem Motor), damit beim ersten Auftritt nichts ruckelt */
const gpuWarte: THREE.Texture[] = [], gpuGesehen = new WeakSet<THREE.Texture>();
/** die Bilder eines geladenen Modells vormerken (je Bild eins auf die Grafikkarte, npcGpuSchritt) */
export function gpuVormerken(o: THREE.Object3D): void { o.traverse((q) => { const m = (q as THREE.Mesh).material; if (!m) return; for (const mat of Array.isArray(m) ? m : [m]) for (const v of Object.values(mat)) if (v && (v as THREE.Texture).isTexture && !gpuGesehen.has(v as THREE.Texture)) { gpuGesehen.add(v as THREE.Texture); gpuWarte.push(v as THREE.Texture); } }); }
/** je Bild: höchstens ein Bild auf die Grafikkarte, und nur, wenn das letzte Bild nicht schon knapp war (dt in s) */
/** der Zeichner der Welt (für das Übersetzen der Shader neuer Figuren im Hintergrund, setzt der Motor) */
let zeichner: { r: THREE.WebGLRenderer; kamera: THREE.Camera; szene: THREE.Scene } | null = null;
export function npcZeichner(r: THREE.WebGLRenderer, kamera: THREE.Camera, szene: THREE.Scene): void { zeichner = { r, kamera, szene }; }
/** Shader eines neuen Modells übersetzen, bevor es zu sehen ist – mit compileAsync parallel und ohne den Hauptstrang anzuhalten (sonst ruckelt das erste Bild mit ihm) */
async function vorUebersetzen(o: THREE.Object3D): Promise<void> { const z = zeichner; if (!z) return; const r = z.r as THREE.WebGLRenderer & { compileAsync?: (o: THREE.Object3D, k: THREE.Camera, s?: THREE.Scene) => Promise<unknown> };
  if (!r.compileAsync) return; try { await Promise.race([r.compileAsync(o, z.kamera, z.szene), new Promise((ok) => setTimeout(ok, 3000))]); } catch { /* dann beim ersten Zeichnen */ } }
export function npcGpuSchritt(r: THREE.WebGLRenderer, dt: number): void { if (!gpuWarte.length || dt > 1 / 40) return; const t = gpuWarte.shift()!; try { r.initTexture(t); } catch { /* egal: dann beim ersten Zeichnen */ } }

/** Ein Dorfbewohner als 3D-Modell: gruppe steht in der Welt; ersatz (das Bild) wird ausgeblendet, sobald das Modell da ist */
export class Npc3D {
  readonly gruppe = new THREE.Group(); private mixer: THREE.AnimationMixer | null = null; private clips = new Map<string, THREE.AnimationClip>();
  private aktion: THREE.AnimationAction | null = null; private name = ""; private wurzel: THREE.Object3D | null = null; dreh = 0; private zielDreh = 0;
  private ladend: Promise<void> | null = null;
  /** Das Modell wird erst aufgebaut, wenn die Figur in die Nähe des Helden kommt (npcNahLaden) – Ladezeit 01.12. */
  constructor(readonly datei: string, private ersatz?: THREE.Object3D, private hoehe = HOEHE) { this.gruppe.userData.npc3d = this; offen.add(this); weiter(); schattenFleck(this.gruppe, hoehe / 1.8); } /* Handy: Fleck statt Schatten */
  /** jetzt laden (einmal) */
  laden(): Promise<void> { if (this.ladend) return this.ladend; offen.delete(this); vorgeladen.add(this.datei); laufend.add(this);
    return (this.ladend = vorlage(this.datei).then(async (v) => { const w = SkeletonUtils.clone(v.szene); w.scale.setScalar(this.hoehe / 1.8);
      w.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; } });
      await vorUebersetzen(w);
      this.wurzel = w; this.clips = v.clips; this.mixer = new THREE.AnimationMixer(w); this.gruppe.add(w); w.rotation.y = this.dreh;
      if (this.ersatz) this.ersatz.visible = false; this.spiele(this.soll || "ruhe"); }).catch((e) => console.warn("3D-Dorfbewohner:", e)).finally(() => { laufend.delete(this); })); }
  private soll = "";
  get geladen(): boolean { return Boolean(this.wurzel); }
  spiele(n: string) { this.soll = n; const c = this.clips.get(n), m = this.mixer; if (!c || !m || this.name === n) return;
    const a = m.clipAction(c); a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.time = Math.random() * c.duration; /* nicht alle im Gleichschritt */ a.timeScale = n === "ruhe" ? RUHE_TEMPO : 1; /* Ruhe doppelt so lang wie bei den Helden */
    if (this.aktion) a.crossFadeFrom(this.aktion, 0.2, false); a.play(); this.aktion = a; this.name = n; }
  /** Blick in Richtung (dx, dz) – das Modell schaut nach +z */
  blick(dx: number, dz: number) { if (Math.hypot(dx, dz) > 1e-3) this.zielDreh = Math.atan2(dx, dz); }
  schritt(dt: number) { let d = this.zielDreh - this.dreh; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; this.dreh += d * Math.min(1, dt * 8);
    if (this.wurzel) this.wurzel.rotation.y = this.dreh; if (this.mixer) this.mixer.update(dt); }
}

/** Reisende auf der Südstraße (#126, shared/reisende.ts): die Stelle kommt aus der Uhr, die Figur geht nur, solange sie nah ist (motor.ts) */
export class ReisenderFigur {
  readonly npc: Npc3D; x = 0; z = 0;
  private karren: THREE.Group | null = null; private kdx = 0; private kdy = 1;
  constructor(private u: Umgebung, readonly r: Reise) { this.npc = new Npc3D(r.datei);
    if (r.karren) { const g = new THREE.Group(); this.karren = g; this.npc.gruppe.add(g); gltfLader().loadAsync("../" + r.karren).then((m) => { m.scene.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); g.add(m.scene); }).catch((e) => console.warn("Karren:", e)); }
    this.schritt(0); }
  schritt(dt: number) { const p = reiseStelle(this.r, Date.now() / 1000); this.x = p.x; this.z = p.y;
    this.npc.gruppe.position.set(p.x, this.u.hoehe(p.x, p.y), p.y); if (!p.steht) this.npc.blick(p.dx, p.dy); this.npc.spiele(p.steht ? "ruhe" : "gehen"); this.npc.schritt(dt);
    if (this.karren) { if (!p.steht) { const l = Math.hypot(p.dx, p.dy) || 1; this.kdx = p.dx / l; this.kdy = p.dy / l; } /* der Karren rollt 1,8 Felder hinter dem Händler, die Deichsel zu ihm */
      const kx = p.x - this.kdx * 1.8, kz = p.y - this.kdy * 1.8; this.karren.position.set(kx - p.x, this.u.hoehe(kx, kz) - this.u.hoehe(p.x, p.y), kz - p.y); this.karren.rotation.y = Math.atan2(this.kdx, this.kdy); } }
}

/** Ein Tier zur Stimmung (Phase 11, shared/tiere.ts): die Stelle kommt aus der Uhr; gehen, sonst fressen oder Männchen machen. Kein Kampf */
export class TierFigur {
  readonly npc: Npc3D; x = 0; z = 0;
  constructor(private u: Umgebung, readonly p: Tierplatz, readonly i: number) { const A = TIERARTEN[p.art]; this.npc = new Npc3D(A.datei, undefined, A.hoehe); this.schritt(0); }
  schritt(dt: number) { const s = tierStelle(this.p, this.i, Date.now() / 1000, (x, z) => this.u.gehbar(Math.floor(x), Math.floor(z))); /* gehbar erwartet ganze Felder */ this.x = s.x; this.z = s.y;
    this.npc.gruppe.position.set(s.x, this.u.hoehe(s.x, s.y), s.y); this.npc.blick(s.dx, s.dy); this.npc.spiele(s.geht ? "gehen" : TIERARTEN[this.p.art].pause); this.npc.schritt(dt); }
}

/** #170: ein Skilling-Pet, das seinem Spieler folgt (shared/pets.ts petFolgen; Modelle von Figuren mit ruhe, gehen, laufen, freude) */
export class PetFigur {
  readonly npc: Npc3D; x: number; z: number; private freudeT = 0;
  constructor(private u: Umgebung, readonly id: string, x: number, z: number) { this.npc = new Npc3D(PETS[id] ? PETS[id].datei : "pet.nagbert", undefined, 1.8); this.npc.gruppe.userData.ohneKarte = true; /* Pets nie auf der Minikarte (Wunsch 08.12.) */ this.x = x + 1; this.z = z + 1; this.setzen(); }
  private setzen() { this.npc.gruppe.position.set(this.x, this.u.hoehe(this.x, this.z), this.z); }
  /** Freude beim Fund: einmal die Bewegung „freude“ (1 s) */
  freude() { this.freudeT = 1; }
  schritt(dt: number, ziel: { x: number; z: number }) { const s = petFolgen({ x: this.x, y: this.z }, { x: ziel.x, y: ziel.z }, dt); this.x = s.x; this.z = s.y; this.setzen();
    this.npc.blick(s.dx, s.dy); if (this.freudeT > 0) { this.freudeT -= dt; this.npc.spiele("freude"); } else this.npc.spiele(s.tat); this.npc.schritt(dt); }
}

/** Ein Bewohner, der in seinem Haus umhergeht, stehen bleibt und ab und zu vor die Tür tritt */
export class Wanderer {
  /** welches Modell (Quests finden den Bürgermeister daran) */ get datei(): string { return this.w.datei; }
  readonly npc: Npc3D; x: number; z: number; private pfad: Feld[] = []; private warten = 1 + Math.random() * 3; private draussen = false;
  constructor(private u: Umgebung, private w: (typeof WANDERER)[number]) {
    const s = zufallFeld(w.drinnen, (x, z) => u.gehbar(x, z)); this.x = s.x; this.z = s.z; this.npc = new Npc3D(w.datei); this.npc.blick(0, 1); this.setzen(); }
  private setzen() { this.npc.gruppe.position.set(this.x, this.u.hoehe(this.x, this.z), this.z); }
  private neuesZiel() {
    /* wer draußen war, geht wieder hinein; drinnen meist eine andere Stelle im Haus, etwa jedes vierte Mal vor die Tür */
    const raus = Boolean(this.w.draussen) && !this.draussen && Math.random() < 0.2, z = zufallFeld(raus && this.w.draussen ? this.w.draussen : this.w.drinnen, (x, zz) => this.u.gehbar(x, zz));
    const p = this.u.weg(this.x, this.z, z.x, z.z, true); if (!p.length) { this.warten = 1.5; return; } this.pfad = p; this.draussen = raus; }
  schritt(dt: number) {
    if (!this.pfad.length) { this.npc.spiele("ruhe"); this.warten -= dt; if (this.warten <= 0) this.neuesZiel(); this.npc.schritt(dt); return; }
    const z = this.pfad[0], dx = z.x - this.x, dz = z.z - this.z, d = Math.max(Math.abs(dx), Math.abs(dz)), s = TEMPO * dt; /* von Feldmitte zu Feldmitte, schräg zählt wie gerade */
    if (d <= s) { this.x = z.x; this.z = z.z; this.pfad.shift(); if (!this.pfad.length) this.warten = this.draussen ? 2 + Math.random() * 4 : 2.5 + Math.random() * 7; }
    else { this.x += dx / d * s; this.z += dz / d * s; }
    this.npc.blick(dx, dz); this.npc.spiele("gehen"); this.setzen(); this.npc.schritt(dt); }
}

