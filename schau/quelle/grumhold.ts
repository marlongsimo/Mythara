/* Szene 4: Bosskampf in der Trollhalle (Erzberg-Bergwerk): Held in Löwenwacht (steinvogt_*) mit dem mythischen Eidzweihänder gegen Grumhold.
   Echte Teile: Welt (Halle im Untergrund mit Fackellicht), Grumhold-Modell mit seinen Bewegungen (angriff, stampfen, werfen, treffer, tod), Held3D (Zweihand-Hieb),
   Ansagen des Boss-Baukastens wie im Spiel (shared/bosse.ts, ansageFelder aus shared/boss.ts: Stampf-Ring um ihn, Felsbrocken als 3×3 am Ziel, Vorlauf 3 s),
   Hitsplats, Lebensbalken. Takt: Grumhold alle 6 Ticks, der Zweihänder nach seinen Ticks; jeder dritte Schlag ein Stampf-Ring. */
import { seite, Figur, Buehne, AUTO } from "./kern";
import { gegner, gegnerHoehe, splat, Balken, ansageZeigen, zahl } from "./kampf";
import { BOSSE, INSTANZEN } from "../../realtime/shared/bosse";
import { ansageFelder } from "../../realtime/shared/boss";
import { MONSTER } from "../../realtime/shared/config";
import { GEGENSTAENDE } from "../../realtime/shared/gegenstaende";
import { TICK } from "../../realtime/shared/kampfwerte";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const I = INSTANZEN.find((i) => i.id === "trollhalle")!, G = I.gegner[0], BOSS = { x: G.x, y: G.y }, M = MONSTER.grumhold as { lp: number; v2: { ticks: number } };
const [RING, FELS] = BOSSE.grumhold.phasen[0].ansagen!, HB = gegnerHoehe("grumhold"), WT = (GEGENSTAENDE.eidzweihaender_mythisch as { waffe: { ticks: number } }).waffe.ticks;
let held: Figur, boss: Figur, bb: Balken, hb: Balken, ort = { x: 0, y: 0 }, ziel = { x: 0, y: 0 }, lp = 1, hlp = 1, tHeld = 0, tBoss = 0, schlaege = 0, fels = 0, zz = 3, kampfBis = 0, tot = 0;
const zufall = () => ((zz = (zz * 16807) % 2147483647) / 2147483647);
const PLATZ = { x: BOSS.x + 0.3, y: BOSS.y + 2.0 }, AUSWEICH = { x: BOSS.x + 3.2, y: BOSS.y + 3.2 };
const wo = (f: "held" | "boss") => () => (f === "held" ? { x: ort.x, z: ort.y, h: 2.0 } : { x: BOSS.x, z: BOSS.y, h: HB });
function ansage(b: Buehne, A: typeof RING, zx: number, zy: number, dann: () => void) { b.marke(A.name.toLowerCase().replace(/[^a-z]/g, "")); const felder = ansageFelder(A, BOSS.x, BOSS.y, zx, zy) as [number, number][]; ansageZeigen(b, felder, (A.vorlauf ?? 2) * TICK); /* Vorlauf in Kampf-Ticks (shared/boss.ts) */ zahl(b, wo("boss")(), A.name + "!", "#ff7a5a");
  if ("bewegungEinmal" in boss) (boss as { bewegungEinmal(n: string): void }).bewegungEinmal(A.bewegung || "rundumschlag"); b.spaeter(dann, (A.vorlauf ?? 2) * TICK); }
const b = seite({ shots: {
    totale: { ab: 0, dauer: 6, kamera: [[0, 0.8, 0.65, 19], [6, 1.15, 0.5, 14]], inhalt: "Überblick: Trollhalle, Held und Grumhold" },
    tief: { ab: 1.5, dauer: 6, kamera: [[0, 0.55, 0.02, 7.5], [6, 0.85, 0.05, 6.5]], inhalt: "Untersicht auf Grumhold beim Keulenhieb" },
    ring: { ab: 7.6, dauer: 4.5, kamera: [[0, 1.25, 0.95, 12], [4.5, 1.05, 0.85, 11]], inhalt: "Spezialangriff Stampf-Ring: rote Felder um Grumhold (8,3 s), von oben" },
    fels: { ab: 8.6, dauer: 5, kamera: [[0, 0.7, 0.55, 10], [5, 0.95, 0.48, 9.5]], inhalt: "Felsbrocken (9,0 s): rotes Feld am Held, er weicht aus" },
    nah: { ab: 12, dauer: 6, kamera: [[0, 1.85, 0.2, 5], [6, 1.5, 0.22, 4.5]], inhalt: "Held halbnah mit dem Eidzweihänder, Treffer" },
    faellt: { ab: 22.5, dauer: 6, kamera: [[0, 1.0, 0.35, 9.5], [6, 1.35, 0.25, 7]], inhalt: "Höhepunkt: Grumhold fällt (24,0 s)" },
    film_hieb: { ab: 12.2, dauer: 6, kamera: [[0, 2.3, 0.06, 4.2], [6, 1.5, 0.1, 3.6]], zeitlupe: [13.2, 14.4, 0.25], inhalt: "filmisch: Untersicht ganz nah am Held, ein Hieb mit dem Eidzweihänder in Zeitlupe" },
    film_faellt: { ab: 23.2, dauer: 7, kamera: [[0, 0.6, 0.05, 6.5], [7, 1.8, 0.12, 5.5]], zeitlupe: [23.8, 25.2, 0.3], inhalt: "filmisch: Grumhold fällt in Zeitlupe, tiefe Kreisfahrt" } }, dauer: 30, fahrt: [[0,0.9,0.5,12],[10,0.4,0.4,9],[20,1.4,0.45,10],[24,1.2,0.6,12],[30,1.0,0.55,13]], x: BOSS.x, z: BOSS.y + 1, gieren: 0.9, neigen: 0.5, abstand: 12,
  aufbauen(b) { held = b.held({ g: "mann", frisur: "undercut", bart: "spitzbart", haar: "schwarz", haut: "mittel" }, ["kopf.helm.steinvogt", "ruestung.brust.steinvogt", "ruestung.beine.steinvogt", "waffe.eidzweihaender.mythisch"], "schwert");
    boss = gegner(b, "grumhold"); bb = new Balken(true); hb = new Balken(false); this.zuruecksetzen(b); },
  zuruecksetzen() { lp = 1; hlp = 1; tHeld = 1.0; tBoss = 2.2; schlaege = 0; fels = 9; zz = 3; tot = 0; kampfBis = 0; ort = { ...PLATZ }; ziel = { ...PLATZ }; boss.sichtbar(true); boss.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return;
    /* gehen (Ausweichen) */ { const dx = ziel.x - ort.x, dy = ziel.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 1.9 * dt; if (d > 0.02) { held.blick(dx, dy); held.setze("rennen"); if (d <= w) { ort = { ...ziel }; } else { ort.x += dx / d * w; ort.y += dy / d * w; } } else { held.setze("ruhe"); } }
    b.stelle(held, ort.x, ort.y); b.stelle(boss, BOSS.x, BOSS.y); boss.blick(ort.x - BOSS.x, ort.y - BOSS.y); b.blick = { x: (ort.x + BOSS.x) / 2, z: (ort.y + BOSS.y) / 2 };
    if (b.laeuft && !tot) { const nah = Math.hypot(ort.x - BOSS.x, ort.y - BOSS.y) < 2.2 && Math.hypot(ziel.x - ort.x, ziel.y - ort.y) < 0.05; kampfBis = t + 3;
      if (t >= tHeld && nah) { tHeld = t + WT * TICK; held.blick(BOSS.x - ort.x, BOSS.y - ort.y); held.angriff(); const n = zufall() < 0.12 ? 0 : Math.round((14 + zufall() * 34) * 0.5) /* Nahkampf gegen Grumhold: halber Schaden (widerstand) */;
        b.spaeter(() => { splat(b, "boss", wo("boss"), n); lp = Math.max(0.05, lp - n / M.lp); if (n && "bewegungEinmal" in boss && zufall() < 0.3) (boss as { bewegungEinmal(n: string): void }).bewegungEinmal("treffer"); }, 0.35); }
      if (t >= tBoss) { tBoss = t + M.v2.ticks * TICK; schlaege++;
        if (schlaege % 3 === 0) ansage(b, RING, ort.x, ort.y, () => { const im = Math.max(Math.abs(Math.floor(ort.x) - Math.floor(BOSS.x)), Math.abs(Math.floor(ort.y) - Math.floor(BOSS.y))) === RING.weite; if (im) { const n = 30 + Math.floor(zufall() * 11); splat(b, "held", wo("held"), n); hlp = Math.max(0.1, hlp - n / 99); } });
        else if (nah) { boss.angriff(); const n = zufall() < 0.35 ? 0 : 3 + Math.floor(zufall() * 12); b.spaeter(() => { splat(b, "held", wo("held"), n); hlp = Math.max(0.1, hlp - n / 99); }, 0.45); } }
      if (t >= fels) { fels = t + FELS.sek!; const zx = ort.x, zy = ort.y; ansage(b, FELS, zx, zy, () => { const getroffen = Math.abs(Math.floor(ort.x) - Math.floor(zx)) <= 1 && Math.abs(Math.floor(ort.y) - Math.floor(zy)) <= 1; if (getroffen) splat(b, "held", wo("held"), 32 + Math.floor(zufall() * 13)); else zahl(b, wo("held")(), "ausgewichen", "#9be7a0"); ziel = { ...PLATZ }; });
        b.spaeter(() => { ziel = { ...AUSWEICH }; }, 0.35); }
      if (t > (AUTO ? 24 : 46)) { tot = 1; lp = 0; b.marke("faellt"); boss.sterben(); zahl(b, wo("boss")(), "Grumhold fällt!", "#ffe08a"); b.spaeter(() => b.zuruecksetzen(), 6); } }
    hlp = Math.min(1, hlp + dt * 0.004); bb.zeigen(b, BOSS.x, BOSS.y, HB, lp, kampfBis > t && !tot); hb.zeigen(b, ort.x, ort.y, 2.0, hlp, kampfBis > t); } });
void b;
