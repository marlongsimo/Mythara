/* Szene 6: Held mit Pet (Steinbert), das hinterherläuft – Runde um den Marktplatz der Waldmark. Pet = PetFigur des Spiels (npc3d.ts, Folgen wie im Spiel). */
import { seite, Buehne, Figur } from "./kern";
import { PetFigur } from "../../realtime/client/src/welt3d/npc3d";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const RUNDE = [[6448, 6446], [6468, 6446], [6474, 6428], [6458, 6414], [6436, 6418], [6426, 6434]];
let held: Figur, pet: PetFigur, weg: { x: number; z: number }[] = [], pos = { x: 0, z: 0 }, i = 0, ruhe = 0;
const START = { x: 6446, z: 6447 };
function pfad(b: Buehne) { weg = []; let a = START; for (const [x, z] of [...RUNDE, [START.x, START.z]]) { const p = b.motor.weg(a.x, a.z, x, z); weg.push(...(p.length ? p : [{ x, z }])); a = { x, z }; } }
const b = seite({ shots: {
    totale: { ab: 0, dauer: 6, kamera: [[0, -0.6, 0.65, 16], [6, -0.2, 0.5, 12]], inhalt: "Überblick über den Waldmark-Markt, Held und Steinbert losgehen" },
    nah: { ab: 3, dauer: 6, kamera: [[0, 0.3, 0.18, 5], [6, 0.7, 0.2, 4.5]], inhalt: "Held halbnah beim Gehen, Steinbert folgt" },
    detail: { ab: 6, dauer: 5, kamera: [[0, 1.2, 0.08, 3.6], [5, 1.5, 0.1, 3.4]], inhalt: "Steinbert nah (tief, an der Seite des Helden)" },
    orbit: { ab: 9, dauer: 8, kamera: [[0, 1.0, 0.32, 8], [8, 2.8, 0.32, 8]], inhalt: "Kreisfahrt um die beiden auf dem Markt" } }, dauer: 25, fahrt: [[0,-0.35,0.45,10],[8,0.4,0.4,8],[16,1.2,0.35,6],[25,2.0,0.5,9]], x: START.x, z: START.z, gieren: -0.35, neigen: 0.45, abstand: 8,
  aufbauen(b) { held = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, ["kopf.helm.sturmfeder", "ruestung.brust.sturmfeder", "ruestung.beine.sturmfeder", "waffe.seelenbogen"], "bogen");
    pet = new PetFigur(b.motor, "steinbert", START.x, START.z); b.motor.szene.add(pet.npc.gruppe); this.zuruecksetzen(b); },
  zuruecksetzen(b) { pos = { ...START }; i = 0; ruhe = 1.5; pfad(b); pet.x = START.x - 1.2; pet.z = START.z + 0.8; b.stelle(held, pos.x, pos.z); held.blick(1, 0); held.setze("ruhe"); },
  schritt(b, dt) {
    if (!held) return; let laeuft = false;
    if (b.laeuft) { if (ruhe > 0) ruhe -= dt; else if (i < weg.length) { const z = weg[i], dx = z.x - pos.x, dz = z.z - pos.z, d = Math.hypot(dx, dz), s = GEHEN_TEMPO * dt;
        if (d <= s) { pos = { x: z.x, z: z.z }; i++; } else { pos.x += dx / d * s; pos.z += dz / d * s; held.blick(dx, dz); } laeuft = true; }
      else { i = 0; ruhe = 3; pfad(b); } }
    held.setze(laeuft ? "laufen" : "ruhe"); b.stelle(held, pos.x, pos.z); b.blick = { x: pos.x, z: pos.z }; pet.schritt(dt, { x: pos.x, z: pos.z }); } });
void b;
