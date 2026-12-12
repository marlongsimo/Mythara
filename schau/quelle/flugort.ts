/* Überflug über einen Ort (Hochkant, Tagebuch Welt-Umbau): ?x=&z=&r=<Radius>&h=<Höhe> – Kreisfahrt, die sich zum Ort hin senkt. Ohne Einblendungen, ohne Figuren. Kein Etappe-1-Inhalt. */
import { seite } from "./kern";
import { stimmung, kamerafahrt, ohneEinblendungen, type KPunkt, type Stimmung } from "./film";

ohneEinblendungen();
const Q = new URLSearchParams(location.search), X = Number(Q.get("x")) || 7735, Z = Number(Q.get("z")) || 5586, R = Number(Q.get("r")) || 26, H = Number(Q.get("h")) || 15, W0 = Number(Q.get("w")) || 0.6;
const LICHT = (Q.get("licht") || "abend") as Stimmung, DUMMY: number[][] = [[0, 0.3, 0.3, 8]];
const b = seite({ x: X, z: Z, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: 9,
  shots: { flug: { ab: 0, dauer: 9, kamera: DUMMY, inhalt: "Überflug über einen Ort (?x=&z=)" } },
  async aufbauen(b) { stimmung(b, LICHT); const k: KPunkt[] = []; for (let i = 0; i <= 8; i++) { const f = i / 8, w = W0 + 1.5 * f, r = R * (1 - 0.35 * f), y = H * (1 - 0.45 * f);
      k.push({ t: i * 9 / 8, pos: [X + Math.sin(w) * r, y, Z + Math.cos(w) * r], ziel: [X, 1.5, Z], fov: 55 }); }
    b.film = kamerafahrt(b, [k]); },
  zuruecksetzen() {}, schritt(b) { b.blick = { x: X, z: Z }; } });
void b;
