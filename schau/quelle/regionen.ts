/* Szene „Regionen im Überflug“ (Video „Was ist Riftmere?“, Nutzer 7.12.): Glutsande (Morgenlicht), Hochlande im Schneetreiben, Smaragdküste am Leuchtturm, Rabenmoor im Nebel.
   Je 7 s mit geführter Kamera, ohne Einblendungen (?ui=1 zeigt den Namen). */
import { ueberflug, type Ort } from "./ueberflug";
const flug = (von: number, a0: number, r0: number, r1: number, h0: number, h1: number, fov = 44) => [0, 1, 2].map((i) => { const k = i / 2, a = a0 + k * 0.8, r = r0 + (r1 - r0) * k, h = h0 + (h1 - h0) * k; return { t: von + k * 7, pos: [Math.cos(a) * r, h, Math.sin(a) * r] as [number, number, number], ziel: [0, 2, 0] as [number, number, number], fov }; });
const orte: Ort[] = [
  { name: "Glutsande", x: 6760, z: 7060, von: 0, bis: 7, stim: "morgen", fahrt: flug(0, 0.8, 40, 20, 16, 7) },
  { name: "Hochlande", x: 7040, z: 5400, von: 7, bis: 14, stim: "abend", wetter: "schnee", fahrt: flug(7, 2.0, 36, 18, 14, 6) },
  { name: "Smaragdküste", x: 6176, z: 7035, von: 14, bis: 21, stim: "abend", fahrt: flug(14, 3.6, 40, 18, 15, 8) },
  { name: "Rabenmoor", x: 6312, z: 6705, von: 21, bis: 28, stim: "nacht", wetter: "nebel", fahrt: flug(21, 5.0, 34, 14, 12, 5) }];
ueberflug({ dauer: 28, orte, titel: "Regionen" });
