/* Szene: Die Welt im Abendlicht (Werbevideo A) – ruhige Kamerafahrten über den Markt der Waldmark und über Weidenhain bis zur Linde.
   Echte Welt des Spiels (Gelände, Häuser, Bäume, Bewohner, Reisende, Tiere), dazu vier Helden, die unterwegs sind (Wege des Spiels: motor.weg).
   Beide Orte werden vor dem Start geladen; zwischen ihnen ein harter Schnitt. Kamera geführt, Abendlicht mit tiefer Sonne. */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { stimmung, kamerafahrt, type KPunkt } from "./film";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const WM = { x: 6447, y: 6438 }, WH = { x: 6452.5, y: 6684.5 }, SCHNITT = 12.5;
interface Gast { f: Figur; weg: { x: number; z: number }[]; i: number; ort: { x: number; y: number }; start: { x: number; y: number }; ziel: { x: number; y: number }; tempo: number; ab: number }
let bereit = false, gaeste: Gast[] = [];
const warte = async (b: Buehne, x: number, z: number) => { b.blick = { x, z }; b.motor.springen(x, z); const t0 = performance.now(); while (!b.motor.nahGebaut() && performance.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 150)); };
const b = seite({ x: WM.x, z: WM.y, gieren: 0.5, neigen: 0.5, abstand: 14, dauer: 25,
  async aufbauen(b) { const m = b.motor;
    const gast = (aussehen: Parameters<Buehne["held"]>[0], teile: string[], waffe: "schwert" | "bogen" | "stab", start: { x: number; y: number }, ziel: { x: number; y: number }, tempo = 1, ab = 0): Gast =>
      ({ f: b.held(aussehen, teile, waffe), weg: [], i: 0, ort: { ...start }, start, ziel, tempo, ab });
    gaeste = [
      gast({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, ["kopf.helm.waldlaeufer", "ruestung.brust.waldlaeufer", "ruestung.beine.waldlaeufer", "waffe.mondbogen.kurz"], "bogen", { x: WM.x - 9, y: WM.y + 6 }, { x: WM.x + 8, y: WM.y - 2 }),
      gast({ g: "frau", frisur: "wellen", bart: "ohne", haar: "schwarz", haut: "oliv" }, ["kopf.helm.magier", "ruestung.brust.magier", "ruestung.beine.magier", "waffe.sternenszepter"], "stab", { x: WM.x - 10, y: WM.y + 7.2 }, { x: WM.x + 7, y: WM.y - 0.8 }),
      gast({ g: "mann", frisur: "knoten", bart: "lang", haar: "grau", haut: "hell" }, ["kopf.helm.plattenpanzer", "ruestung.brust.plattenpanzer", "ruestung.beine.plattenpanzer", "waffe.eidzweihaender"], "schwert", { x: WH.x + 2, y: WH.y + 16 }, { x: WH.x + 1.5, y: WH.y + 2.2 }, 1, SCHNITT),
      gast({ g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "orange", haut: "hell" }, ["ruestung.brust.goldadler", "ruestung.beine.goldadler", "waffe.eidschwert.legendaer", "schild.sternen"], "schwert", { x: WH.x + 3.2, y: WH.y + 17 }, { x: WH.x + 2.8, y: WH.y + 2.8 }, 1, SCHNITT)];
    await warte(b, WH.x, WH.y + 6); await warte(b, WM.x, WM.y);
    for (const g of gaeste) { const w = m.weg(g.start.x, g.start.y, g.ziel.x, g.ziel.y); g.weg = w.length ? w : [{ x: g.ziel.x, z: g.ziel.y }]; }
    stimmung(b, "abend"); b.film = filmKamera(b); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { for (const g of gaeste) { g.ort = { ...g.start }; g.i = 0; g.f.setze("ruhe"); } b.blick = { x: WM.x, z: WM.y }; if (Math.hypot(b.motor.held.x - WM.x, b.motor.held.z - WM.y) > 30) b.motor.springen(WM.x, WM.y); },
  schritt(b, dt, t) { if (!bereit) return; const drueben = t >= SCHNITT;
    if (b.laeuft && drueben && Math.hypot(b.motor.held.x - WH.x, b.motor.held.z - WH.y) > 30) { b.marke("schnitt"); b.motor.springen(WH.x, WH.y + 6); }
    for (const g of gaeste) { const hier = (g.ab >= SCHNITT) === drueben; g.f.sichtbar(hier);
      if (b.laeuft && hier && t >= g.ab && g.i < g.weg.length) { const z = g.weg[g.i], dx = z.x - g.ort.x, dy = z.z - g.ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 0.75 * g.tempo * dt;
        if (d <= w) { g.ort = { x: z.x, y: z.z }; g.i++; } else { g.ort.x += dx / d * w; g.ort.y += dy / d * w; g.f.blick(dx, dy); } g.f.setze("laufen"); } else g.f.setze("ruhe");
      b.stelle(g.f, g.ort.x, g.ort.y); }
    b.blick = drueben ? { x: WH.x, z: WH.y + 6 } : { x: WM.x, z: WM.y }; } });
function filmKamera(b: Buehne) { const M = WM, H = WH, g0 = () => gaeste[0].ort, g2 = () => gaeste[2].ort;
  const shots: KPunkt[][] = [
    [{ t: 0, pos: [M.x - 26, 22, M.y + 24], ziel: [M.x, 1, M.y], fov: 42 }, { t: 6.5, pos: [M.x - 18, 9, M.y + 16], ziel: [M.x - 2, 1, M.y + 2], fov: 40 }] ];      /* hoch über dem Markt der Waldmark, langsam herab */
  const vf = kamerafahrt(b, shots), P = (x: number, y: number, z: number) => new THREE.Vector3(x, b.motor.hoehe(x, z) + y, z);
  const spaet: KPunkt[][] = [
    [{ t: SCHNITT, pos: [H.x - 30, 24, H.y + 30], ziel: [H.x, 2, H.y + 4], fov: 42 }, { t: 18.5, pos: [H.x - 16, 13, H.y + 22], ziel: [H.x + 1, 2, H.y + 6], fov: 40 }] ];   /* über die Dächer von Weidenhain auf die Linde */
  const sf = kamerafahrt(b, spaet);
  return (t: number) => { if (t < 6.5) return vf(t);
    if (t < SCHNITT) { const k = (t - 6.5) / (SCHNITT - 6.5), p = g0(); return { pos: P(p.x - 2.6 + k * 1.2, 1.3 + k * 0.4, p.y + 3.6 - k * 0.6), ziel: P(p.x + 1.2, 1.4, p.y), fov: 34 }; }   /* tief neben den beiden auf dem Markt */
    if (t < 18.5) return sf(t);
    const k = Math.min(1, (t - 18.5) / 6.5), s = k * k * (3 - 2 * k), p = g2(); return { pos: P(p.x - 5.5 - s * 4, 2.4 + s * 10, p.y + 6.5 + s * 6), ziel: P(H.x, 2.6 - s * 1, H.y), fov: 40 + s * 4 }; };   /* zur Linde, dann Kran ins Abendlicht */
}
void b;
