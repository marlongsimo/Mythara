/*
 * DreiDarsteller – die heutige three.js-Darstellung hinter der Darsteller-Schnittstelle (welt3d/darsteller.ts).
 * Auftrag Leitstelle 11.12. (Godot-Umstellung, Teil A): Spiellogik (spielwelt, Fach-Module) spricht nur noch mit dem Darsteller;
 * die App setzt stattdessen den GodotDarsteller ein. Hier wird nichts neu erfunden – nur umgehängt, das Web-Spiel verhält sich gleich.
 * Übergang: Was noch nicht umgezogen ist, erreicht die Logik über `motor` (nur noch hier und in welt3d/drei/ benutzen).
 */
import type { Darsteller, Figur, FigurArt, Punkt, Zustand } from "../darsteller";
import { Welt3D } from "../motor";
import { heldenFigur3D, gegnerFigur3D, type FigurArt as DreiFigurArt } from "../held3d";
import { MODUL } from "../../modulfigur";
import type { Held } from "../../../../shared/aussehen";
import * as THREE from "three";

/** Eine Figur der three-Darstellung: Griff mit den Methoden der Schnittstelle um Held3D/FigurLeinwand (held3d.ts) */
export class DreiFigur implements Figur {
  constructor(readonly f: DreiFigurArt, private szene: THREE.Scene) {}
  /** Held3D kann mehr als FigurLeinwand (Sprite-Figur): fehlende Methoden tun nichts – wie heute, wo die Aufrufer sie optional prüfen */
  private ruf<T>(name: string, sonst: T, ...a: unknown[]): T { const fn = (this.f as unknown as Record<string, unknown>)[name]; return typeof fn === "function" ? (fn as (...x: unknown[]) => T).apply(this.f, a) : sonst; }
  get blickWinkel(): number { return this.f.blickWinkel; }
  /** Ladestand (spielwelt wartet beim Start auf die eigene Figur; GodotDarsteller: „fertig“) */
  get geladen(): boolean { return Boolean((this.f as unknown as { geladen?: boolean }).geladen); }
  get vollstaendig(): boolean | undefined { return (this.f as unknown as { vollstaendig?: boolean }).vollstaendig; }
  stelle(x: number, y: number, z: number): void { this.f.stelle(x, y, z); }
  blick(wx: number, wz: number): void { this.f.blick(wx, wz); }
  richten(wx: number, wz: number): void { this.ruf("richten", undefined, wx, wz); }
  setze(z: Zustand): void { this.f.setze(z); }
  angriff(): void { this.f.angriff(); }
  bewegungEinmal(name: string, vorlauf?: number): void { this.ruf("bewegungEinmal", undefined, name, vorlauf); }
  spezialBewegung(name: string): boolean { return this.ruf("spezialBewegung", false, name); }
  flugSetzen(an: boolean): void { this.ruf("flugSetzen", undefined, an); }
  beilHieb(url: string, clipWahl?: string): number { return this.ruf("beilHieb", 0, url, clipWahl); }
  werken(wahl: string[], url?: string, links?: string): number { return this.ruf("werken", 0, wahl, url, links); }
  beilWeg(): void { this.ruf("beilWeg", undefined); }
  angeln(url: string, phase: "auswerfen" | "warten" | "einholen"): boolean { return this.ruf("angeln", false, url, phase); }
  aufladen(an: boolean, rest?: number): void { this.ruf("aufladen", undefined, an, rest); }
  trinken(): number { return this.ruf("trinken", 0); }
  sterben(): number { return this.ruf("sterben", 0); }
  teleport(): number { return this.ruf("teleport", 0); }
  ankunft(): void { this.ruf("ankunft", undefined); }
  sichtbar(an: boolean): void { this.ruf("sichtbar", undefined, an); }
  schritt(dtMs: number, gieren: number): void { this.f.schritt(dtMs, gieren); }
  entfernen(): void { this.f.entfernen(this.szene); }
  /** optional (kampf3d): Angriffsstil an der Figur */
  stil(nr: number): void { this.ruf("stil", undefined, nr); }
  /** angelegte Teile wechseln: die three-Figur liest sie selbst aus ihrer Quelle (angelegteEbenen) – hier nichts zu tun */
  teile(_teile: string[]): void { /* Held3D folgt der Quelle */ }
}

export class DreiDarsteller implements Darsteller {
  /** Übergang: der three-Motor – nur in DreiDarsteller und welt3d/drei/ verwenden */
  readonly motor = new Welt3D();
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
  set beimBild(f: ((dt: number) => void) | null) { this.bildFn = f; this.motor.beimBild = f ? (dt) => { f(dt); if (this.markeMesh) this.markeMesh.rotation.z += dt; } : null; }
  get beimKlick(): ((x: number, z: number) => void) | null { return this.motor.beimKlick; }
  set beimKlick(f: ((x: number, z: number) => void) | null) { this.motor.beimKlick = f; }
  beimLang: ((px: number, py: number) => void) | null = null;
  /* ── Figuren ── */
  figur(_id: string, art: FigurArt, hoehe: number): Figur {
    const sz = this.motor.szene;
    if (art.art === "held") { const a = art as Extract<FigurArt, { art: "held" }> & { typ?: string; quelle?: (() => string[]) | null };
      const eigen = a.aussehen ? ({ aussehen: a.aussehen, waffe: a.waffe, ich: a.ich } as unknown as Held & { ich: boolean }) : null;
      return new DreiFigur(heldenFigur3D(sz, MODUL[a.typ || ""] || "held.krieger", hoehe, eigen, a.quelle ?? null), sz); }
    if (art.art === "gegner") return new DreiFigur(gegnerFigur3D(sz, art.typ, MODUL[art.typ] || "gegner.bandit.v003", hoehe), sz);
    throw new Error("DreiDarsteller.figur: " + art.art + " folgt (npc/pet/tier über npc3d)");
  }
  /* ── Dinge und Stellen (folgen in Schritt 3) ── */
  stelle(): void { throw new Error("DreiDarsteller.stelle folgt"); }
  stelleZustand(): void { throw new Error("DreiDarsteller.stelleZustand folgt"); }
  stelleWeg(): void { throw new Error("DreiDarsteller.stelleWeg folgt"); }
  bodenDing(): void { throw new Error("DreiDarsteller.bodenDing folgt"); }
  bodenDingWeg(): void { throw new Error("DreiDarsteller.bodenDingWeg folgt"); }
  /** Laufmarke (früher spielwelt.ts this.marke) */
  marke(x: number, y: number): void { const m = this.markeAnlegen(); m.position.set(x, this.motor.hoehe(x, y) + 0.06, y); m.visible = true; }
  markeWeg(): void { if (this.markeMesh) this.markeMesh.visible = false; }
  markeAnlegen(): THREE.Mesh { if (!this.markeMesh) { const m = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 20), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.85, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; this.motor.szene.add(m); this.markeMesh = m; } return this.markeMesh; }
  /* ── Effekte (folgen in Schritt 4) ── */
  geschoss(): void { throw new Error("DreiDarsteller.geschoss folgt"); }
  effekt(): void { throw new Error("DreiDarsteller.effekt folgt"); }
  wackeln(staerke: number): void { this.motor.schuettle(staerke, 0.4); }
  wetter(): void { throw new Error("DreiDarsteller.wetter folgt"); }
  karteZeichnen(ziel: HTMLCanvasElement, felder: number, danach?: () => void): void { this.motor.karteZeichnen(ziel, felder, danach); }
  /** Stelle: Abstand Stamm → Standplatz (heute Raycast auf die Krone in sammeln3d) – folgt mit Schritt 3 */
  stelleVersatz(_id: string): number | null { return null; }
}
