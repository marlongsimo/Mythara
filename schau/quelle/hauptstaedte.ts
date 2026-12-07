/* Szene „Die drei Hauptstädte“ (Video „Was ist Riftmere?“, Nutzer 7.12.): Überflug über Steinhag, Kielmund und Grauwacht, je 10 s mit geführter Kamera, weicher Schnitt dazwischen.
   Ohne Einblendungen (?ui=1 zeigt den Stadtnamen). */
import { ueberflug, type Ort } from "./ueberflug";
const fahrt = (r0: number, r1: number, h0: number, h1: number, a0: number, von: number, fov = 42) => {
  const pkt = [0, 1, 2, 3].map((i) => { const k = i / 3, a = a0 + k * 0.9, r = r0 + (r1 - r0) * k, h = h0 + (h1 - h0) * k; return { t: von + k * 10, pos: [Math.cos(a) * r, h, Math.sin(a) * r] as [number, number, number], ziel: [0, 2, 0] as [number, number, number], fov }; }); return pkt; };
const orte: Ort[] = [
  { name: "Steinhag", x: 6969, z: 5878, von: 0, bis: 10, stim: "abend", fahrt: fahrt(46, 24, 26, 12, 0.4, 0) },
  { name: "Kielmund", x: 6452, z: 7296, von: 10, bis: 20, stim: "morgen", fahrt: fahrt(48, 26, 24, 11, 2.4, 10) },
  { name: "Grauwacht", x: 6716, z: 5730, von: 20, bis: 30, stim: "dramatisch", fahrt: fahrt(46, 24, 26, 12, 4.4, 20) }];
ueberflug({ dauer: 30, orte, titel: "Hauptstädte" });
