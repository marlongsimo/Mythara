/* Szene 1: Fernkämpfer in Sturmfeder-Rüstung (Modell Goldadler) mit dem Seelenbogen an der Zielscheibe der Waldmark.
   Echte Teile des Spiels: Held3D (Bewegung „bogen“ mit der Zughand an der Sehne), Zielscheibe (zielscheibe3d), Pfeile (Geschosse3D), Hitsplats und Balken.
   Takt wie im Spiel: Seelenbogen 4 Ticks × 0,5 s, Pfeilflug 18 Felder/s, Reichweite 5. Die Zielscheibe ist unverwundbar (Leben bleibt voll), zeigt aber den Schaden. */
import { seite, Figur } from "./kern";
import { gegner, gegnerHoehe, splat, Balken, Schuesse } from "./kampf";
import { GEGENSTAENDE } from "../../realtime/shared/gegenstaende";
import { TICK } from "../../realtime/shared/kampfwerte";

const W = (GEGENSTAENDE.seelenbogen as { waffe: { ticks: number; flug: number; reich: number } }).waffe, ZIEL = { x: 6418, y: 6430 }, HZ = gegnerHoehe("zielscheibe");
let held: Figur, scheibe: Figur, schuss: Schuesse, balken: Balken, ort = { x: 0, y: 0 }, naechst = 0, kampfBis = 0, zz = 1;
const zufall = () => ((zz = (zz * 16807) % 2147483647) / 2147483647);
const b = seite({ shots: {
    totale: { ab: 0, dauer: 6, kamera: [[0, 2.6, 0.45, 15], [6, 3.15, 0.38, 11]], inhalt: "Überblick: Schützin, Zielscheibe, Dorf der Waldmark" },
    nah: { ab: 1, dauer: 6, kamera: [[0, 3.7, 0.14, 4.4], [6, 3.35, 0.17, 3.7]], inhalt: "Schützin halbnah: Bogen spannen, Sehne, Schuss" },
    detail: { ab: 2.5, dauer: 5, kamera: [[0, 2.25, 0.12, 3.6, -2.5, 0], [5, 2.0, 0.15, 3.1, -2.5, 0]], inhalt: "Zielscheibe: Pfeile schlagen ein, Trefferzahlen" },
    orbit: { ab: 0, dauer: 8, kamera: [[0, 2.5, 0.3, 8.5], [8, 4.6, 0.3, 8.5]], inhalt: "langsame Kreisfahrt um die Schützin" },
    tief: { ab: 3, dauer: 6, kamera: [[0, 3.35, 0.03, 5.2], [6, 3.0, 0.06, 4.6]], inhalt: "Untersicht auf die Schützin beim Schießen" } }, dauer: 20, fahrt: [[0,3.0,0.3,9],[6,3.6,0.25,5],[12,4.4,0.3,6],[20,5.2,0.45,12]], x: ZIEL.x + 2.5, z: ZIEL.y, gieren: 3.0, neigen: 0.3, abstand: 9,
  aufbauen(b) { held = b.held({ g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "hellbraun", haut: "hell" }, ["kopf.helm.sturmfeder", "ruestung.brust.sturmfeder", "ruestung.beine.sturmfeder", "waffe.seelenbogen"], "bogen");
    scheibe = gegner(b, "zielscheibe"); b.stelle(scheibe, ZIEL.x, ZIEL.y); scheibe.blick(1, 0); schuss = new Schuesse(b); balken = new Balken(true);
    ort = [[W.reich, 0], [0, W.reich], [-W.reich, 0], [0, -W.reich]].map(([dx, dy]) => ({ x: ZIEL.x + dx, y: ZIEL.y + dy })).find((p) => b.motor.frei(p.x, p.y)) || { x: ZIEL.x + W.reich, y: ZIEL.y };
    this.zuruecksetzen(b); },
  zuruecksetzen() { naechst = 1.2; kampfBis = 0; zz = 7; schuss.alleWeg(); held.blick(ZIEL.x - ort.x, ZIEL.y - ort.y); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return; b.stelle(held, ort.x, ort.y); b.blick = { x: (ort.x + ZIEL.x) / 2, z: (ort.y + ZIEL.y) / 2 };
    if (b.laeuft && t >= naechst) { naechst += W.ticks * TICK; kampfBis = t + 3; held.blick(ZIEL.x - ort.x, ZIEL.y - ort.y); held.angriff();
      const n = zufall() < 0.15 ? 0 : 6 + Math.floor(zufall() * 27); schuss.schiessen("pfeil", ort, ZIEL, W.flug, () => splat(b, "scheibe", () => ({ x: ZIEL.x, z: ZIEL.y, h: HZ }), n)); }
    schuss.schritt(dt); balken.zeigen(b, ZIEL.x, ZIEL.y, HZ, 1, kampfBis > t); } });
void b;
