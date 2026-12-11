/*
 * DreiDarsteller – die heutige three.js-Darstellung hinter der Darsteller-Schnittstelle (welt3d/darsteller.ts).
 * Auftrag Leitstelle 11.12. (Godot-Umstellung, Teil A): Spiellogik (spielwelt, Fach-Module) spricht nur noch mit dem Darsteller;
 * die App setzt stattdessen den GodotDarsteller ein. Hier wird nichts neu erfunden – nur umgehängt, das Web-Spiel verhält sich gleich.
 * Übergang: Was noch nicht umgezogen ist, erreicht die Logik über `motor` (nur noch hier und in welt3d/drei/ benutzen).
 */
import type { Darsteller, Figur, FigurArt, Punkt, StelleOptionen } from "../darsteller";
import { Welt3D } from "../motor";
import { Stellen3 } from "./stellen3";
import { NpcFigur3 } from "./npcfigur3";
import { heldenFigur3D, gegnerFigur3D } from "../held3d";
import { MODUL } from "../../modulfigur";
import type { Held } from "../../../../shared/aussehen";
import * as THREE from "three";

export class DreiDarsteller implements Darsteller {
  /** Übergang: der three-Motor – nur in DreiDarsteller und welt3d/drei/ verwenden */
  readonly motor = new Welt3D();
  private stellen = new Stellen3(this.motor);
  private markeMesh: THREE.Mesh | null = null;

  /* ── Welt und Kamera ── */
  start(behaelter: HTMLElement, x: number, y: number): Promise<void> { return this.motor.start(behaelter, x, y); }
  springen(x: number, y: number): void { this.motor.springen(x, y); }
  mitte(x: number, y: number): void { this.motor.held.x = x; this.motor.held.z = y; }
  get gieren(): number { return this.motor.gieren; }
  get neigen(): number { return this.motor.neigen; }
  get abstand(): number { return this.motor.abstand; }
  hoehe(x: number, y: number): number { return this.motor.hoehe(x, y); }
  stimmung(ebene: string): void { this.motor.stimmung(ebene); }
  get ausbauDa(): (marke: string) => boolean { return this.motor.ausbauDa; }
  set ausbauDa(f: (marke: string) => boolean) { this.motor.ausbauDa = f; }
  ausbauNeu(): void { this.motor.ausbauNeu(); }
  bereit(radius: number): boolean { return this.motor.nahGebaut(radius); }
  /** heute spielwelt.uebersetzen/vorwaermen – zieht mit dem Ladeablauf um (Schritt 1b) */
  vorbereiten(_dateien?: string[]): Promise<void> { return Promise.resolve(); }
  get bildzeitKontext(): unknown | null { return this.motor.r ? this.motor.r.getContext() : null; }
  dachAus(_an: boolean): void { /* die three-Welt liest die Einstellung selbst (motor.ts) */ }
  get ladeschirm(): boolean { return this.motor.ladeschirm; }
  set ladeschirm(an: boolean) { this.motor.ladeschirm = an; }
  /* ── Bildschirm ── */
  boden(px: number, py: number): { x: number; z: number } | null { return this.motor.boden(px, py); }
  aufEbene(x: number, y: number, z: number): Punkt { return this.motor.aufEbene(x, y, z); }
  aufSeite(x: number, y: number, z: number): Punkt { return this.motor.bildschirm(x, y, z); }
  get schilder(): HTMLElement { return this.motor.schilder; }
  figurenAm(_px: number, _py: number): { art: string; id: string | number }[] { return []; /* folgt mit den Fach-Modulen (Schritt 2) */ }
  private bildFn: ((dt: number) => void) | null = null;
  get beimBild(): ((dt: number) => void) | null { return this.bildFn; }
  /** je Bild: zuerst die Logik (spielwelt), dann was nur der Darsteller tut (Laufmarke dreht sich – früher in spielwelt.ts) */
  set beimBild(f: ((dt: number) => void) | null) { this.bildFn = f; this.motor.beimBild = f ? (dt) => { f(dt); this.stellen.schritt(dt); if (this.markeMesh) this.markeMesh.rotation.z += dt; } : null; }
  get beimKlick(): ((x: number, z: number) => void) | null { return this.motor.beimKlick; }
  set beimKlick(f: ((x: number, z: number) => void) | null) { this.motor.beimKlick = f; }
  beimTipp: ((px: number, py: number) => void) | null = null; /* three: ungenutzt – spielwelt hört selbst auf die Zeiger der Leinwand */
  beimLang: ((px: number, py: number) => void) | null = null;
  /* ── Figuren ── */
  figur(_id: string, art: FigurArt, hoehe: number): Figur {
    const sz = this.motor.szene;
    /* Held3D und FigurLeinwand SIND die Figur der Schnittstelle (held3d.ts: gleiche Methoden) – kein Griff dazwischen, die Tests sehen die echten Objekte */
    if (art.art === "held") { const a = art as Extract<FigurArt, { art: "held" }> & { typ?: string; quelle?: (() => string[]) | null };
      const eigen = a.aussehen ? ({ aussehen: a.aussehen, waffe: a.waffe, ich: a.ich } as unknown as Held & { ich: boolean }) : null;
      return heldenFigur3D(sz, MODUL[a.typ || ""] || "held.krieger", hoehe, eigen, a.quelle ?? null) as unknown as Figur; }
    if (art.art === "gegner") return gegnerFigur3D(sz, art.typ, MODUL[art.typ] || "gegner.bandit.v003", hoehe) as unknown as Figur;
    if (art.art === "npc") return new NpcFigur3(sz, art.datei, hoehe, (x, z) => this.motor.hoehe(x, z));
    throw new Error("DreiDarsteller.figur: " + art.art + " folgt (pet/tier über npc3d)");
  }
  /* ── Dinge und Stellen (folgen in Schritt 3) ── */
  stelle(id: string, modell: string, x: number, y: number, o?: StelleOptionen): void { this.stellen.stelle(id, modell, x, y, o); }
  stelleZustand(id: string, z: { leer?: boolean; moment?: boolean; aktiv?: boolean }): void { this.stellen.stelleZustand(id, z); }
  stelleWeg(id: string): void { this.stellen.stelleWeg(id); }
  stelleGeladen(id: string): boolean { return this.stellen.geladen(id); }
  bodenDing(): void { throw new Error("DreiDarsteller.bodenDing folgt"); }
  bodenDingWeg(): void { throw new Error("DreiDarsteller.bodenDingWeg folgt"); }
  /** Laufmarke (früher spielwelt.ts this.marke) */
  marke(x: number, y: number): void { const m = this.markeAnlegen(); m.position.set(x, this.motor.hoehe(x, y) + 0.06, y); m.visible = true; }
  markeWeg(): void { if (this.markeMesh) this.markeMesh.visible = false; }
  markeAnlegen(): THREE.Mesh { if (!this.markeMesh) { const m = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 20), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.85, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; this.motor.szene.add(m); this.markeMesh = m; } return this.markeMesh; }
  /* ── Effekte (folgen in Schritt 4) ── */
  geschoss(): void { throw new Error("DreiDarsteller.geschoss folgt"); }
  effekt(art: string, x: number, y: number, o?: Record<string, unknown>): void {
    if (art === "spaene") { this.stellen.spaene(x, y, Number(o && o.hoch) || 0.5, Number(o && o.farbe) || 0xd9b27a); return; }
    throw new Error("DreiDarsteller.effekt " + art + " folgt"); }
  wackeln(staerke: number): void { this.motor.schuettle(staerke, 0.4); }
  wetter(): void { throw new Error("DreiDarsteller.wetter folgt"); }
  karteZeichnen(ziel: HTMLCanvasElement, felder: number, danach?: () => void): void { this.motor.karteZeichnen(ziel, felder, danach); }
  /** Stelle: Abstand Stamm → Standplatz (heute Raycast auf die Krone in sammeln3d) – folgt mit Schritt 3 */
  stelleVersatz(id: string, px = 0, py = 0): number | null { return this.stellen.stelleVersatz(id, px, py); }
}
