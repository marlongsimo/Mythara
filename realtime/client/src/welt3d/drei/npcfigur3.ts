/*
 * NPC-Figur der three-Darstellung: Npc3D (npc3d.ts, Modelle der Figuren-Fabrik, Bewegungen ruhe und gehen) hinter der Figur-Schnittstelle (darsteller.ts).
 * Dorfbewohner, Händler, Bankmitarbeiter, Questfiguren und Kapitäne haben nur Blick, Ruhe/Gehen, Sichtbarkeit und eine Stelle – alles andere (Waffen, Angeln …) tut nichts.
 */
import type * as THREE from "three";
import { Npc3D } from "../npc3d";
import type { Figur, Zustand } from "../darsteller";

export class NpcFigur3 implements Figur {
  readonly npc: Npc3D;
  readonly werkzeug = false;
  constructor(private szene: THREE.Scene, datei: string, hoehe: number, private boden: (x: number, z: number) => number) { this.npc = new Npc3D(datei, undefined, hoehe); this.szene.add(this.npc.gruppe); }
  /** nur three: Tests und Fehlersuche lesen die Gruppe und die Zieldrehung (bank-ui, laden-ui) */
  get gruppe(): THREE.Group { return this.npc.gruppe; }
  get zielDreh(): number { return this.npc.zielDreh; }
  get blickWinkel(): number { return this.npc.dreh; }
  get geladen(): boolean { return this.npc.geladen; }
  stelle(x: number, _y: number, z: number): void { this.npc.gruppe.position.set(x, this.boden(x, z), z); }
  blick(wx: number, wz: number): void { this.npc.blick(wx, wz); }
  richten(wx: number, wz: number): void { this.npc.blick(wx, wz); }
  setze(z: Zustand): void { this.npc.spiele(z === "laufen" || z === "rennen" || z === "schild_laufen" ? "gehen" : "ruhe"); }
  /** Modell-Bewegung nach Namen („gehen“, „ruhe“ …) – wie bisher npc.spiele */
  spiele(name: string): void { this.npc.spiele(name); }
  angriff(): void { /* NPCs kämpfen nicht */ }
  bewegungEinmal(): void { /* … */ }
  spezialBewegung(): boolean { return false; }
  flugSetzen(): void { /* … */ }
  beilHieb(): number { return 0; }
  werken(): number { return 0; }
  beilWeg(): void { /* … */ }
  angeln(): boolean { return false; }
  aufladen(): void { /* … */ }
  trinken(): number { return 0; }
  sterben(): number { return 0; }
  teleport(): number { return 0; }
  ankunft(): void { /* … */ }
  ausruesten(): void { /* … */ }
  sichtbar(an: boolean): void { this.npc.gruppe.visible = an; }
  /** Zeit seit dem letzten Bild in Millisekunden (Schnittstelle); Npc3D rechnet in Sekunden */
  schritt(dtMs: number): void { this.npc.schritt(dtMs / 1000); }
  entfernen(): void { this.szene.remove(this.npc.gruppe); }
}
