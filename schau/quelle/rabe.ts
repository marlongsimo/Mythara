/* Szene 5: Der Oberste Rabenpriester im Thronsaal (Rabengrund). Magierin in Frostschleier (Modell Frostmagier) mit dem mythischen Sternenszepter – Kontrast zum Nahkampf.
   Echte Teile: Thronsaal (Welt, Untergrund-Licht), Boss-Modell mit seinen Bewegungen (doppelhieb, gehen, treffer, tod), Held3D (Zauber mit dem Stab), Zauberkugeln (Geschosse3D),
   Ansage „Rundumschlag“ (felder rundum, Vorlauf 2 Ticks), Phasen-Texte und Splitterbecken aus shared/bosse.ts. Takt: Szepter 5 Ticks, Flug 13 Felder/s, Reichweite 6; Boss 4 Ticks. */
import { seite, Figur, Buehne, AUTO } from "./kern";
import { gegner, gegnerHoehe, splat, Balken, Schuesse, ansageZeigen, zahl } from "./kampf";
import { BOSSE, INSTANZEN } from "../../realtime/shared/bosse";
import { ansageFelder } from "../../realtime/shared/boss";
import { MONSTER } from "../../realtime/shared/config";
import { GEGENSTAENDE } from "../../realtime/shared/gegenstaende";
import { TICK } from "../../realtime/shared/kampfwerte";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const I = INSTANZEN.find((i) => i.id === "thronsaal")!, G = I.gegner[0], M = MONSTER.oberster_rabenpriester as { lp: number; v2: { ticks: number } }, P = BOSSE.oberster_rabenpriester.phasen;
const RUND = P[0].ansagen![0], BECKEN = P[0].heilorte![0], HB = gegnerHoehe("oberster_rabenpriester"), W = (GEGENSTAENDE.sternenszepter_mythisch as { waffe: { ticks: number; flug: number; reich: number } }).waffe;
let held: Figur, boss: Figur, schuss: Schuesse, bb: Balken, hb: Balken, ort = { x: 0, y: 0 }, bz = { x: 0, y: 0 }, bossZiel: { x: number; y: number } | null = null, lp = 1, hlp = 1, tH = 0, tB = 0, n = 0, zz = 5, phase = 0, tot = false, warte = 0;
const zufall = () => ((zz = (zz * 16807) % 2147483647) / 2147483647);
const HSTART = { x: G.x - 5, y: G.y + 2 }, BSTART = { x: G.x, y: G.y };
const woH = () => ({ x: ort.x, z: ort.y, h: 2.0 }), woB = () => ({ x: bz.x, z: bz.y, h: HB });
const b = seite({ shots: {
    totale: { ab: 0, dauer: 6, kamera: [[0, -0.6, 0.65, 17], [6, -0.25, 0.5, 13]], inhalt: "Überblick: Thronsaal, Magierin und der Oberste Rabenpriester" },
    nah: { ab: 1, dauer: 6, kamera: [[0, -1.25, 0.15, 4.6], [6, -0.9, 0.18, 4.0]], inhalt: "Magierin halbnah: Zauber mit dem Sternenszepter" },
    erhebt: { ab: 8.2, dauer: 5, kamera: [[0, -0.4, 0.08, 8], [5, -0.15, 0.12, 9]], inhalt: "Höhepunkt: „erhebt sich!“ (8,9 s), er geht zum Splitterbecken und trinkt (10,4 s)" },
    rundum: { ab: 11.8, dauer: 4.5, kamera: [[0, -0.6, 0.9, 11], [4.5, -0.45, 0.8, 10]], inhalt: "Spezialangriff Rundumschlag: rote Felder um ihn (12,6 s), von oben" },
    tief: { ab: 15, dauer: 5, kamera: [[0, -0.2, 0.02, 7], [5, 0.1, 0.05, 6.5]], inhalt: "Untersicht auf den Obersten mit den Zwillingsklingen" },
    faellt: { ab: 22.5, dauer: 6, kamera: [[0, -0.3, 0.35, 10], [6, 0.05, 0.25, 8]], inhalt: "Höhepunkt: der Oberste fällt (24,0 s)" },
    film_zauber: { ab: 1.6, dauer: 6, kamera: [[0, 1.2, 0.05, 3.8], [6, 0.7, 0.08, 3.4]], zeitlupe: [2.4, 3.4, 0.3], inhalt: "filmisch: Magierin ganz nah von unten, eine Zauberkugel in Zeitlupe" },
    film_faellt: { ab: 23.2, dauer: 7, kamera: [[0, 0.5, 0.05, 7], [7, 1.7, 0.14, 6]], zeitlupe: [23.8, 25.2, 0.3], inhalt: "filmisch: der Oberste fällt in Zeitlupe, tiefe Kreisfahrt" } }, dauer: 30, fahrt: [[0,-0.5,0.45,12],[10,-1.0,0.4,9],[20,-0.2,0.5,11],[30,0.3,0.55,13]], x: G.x - 2, z: G.y + 2, gieren: -0.5, neigen: 0.45, abstand: 12,
  aufbauen(b) { held = b.held({ g: "frau", frisur: "wellen", bart: "ohne", haar: "grau", haut: "hell" }, ["kopf.helm.frostschleier", "ruestung.brust.frostschleier", "ruestung.beine.frostschleier", "waffe.sternenszepter.mythisch"], "stab");
    boss = gegner(b, "oberster_rabenpriester"); schuss = new Schuesse(b); bb = new Balken(true); hb = new Balken(false); this.zuruecksetzen(b); },
  zuruecksetzen() { ort = { ...HSTART }; bz = { ...BSTART }; bossZiel = null; lp = 1; hlp = 1; tH = 0.8; tB = 3; n = 0; zz = 5; phase = 0; tot = false; warte = 0; schuss.alleWeg(); boss.sichtbar(true); boss.setze("ruhe"); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return;
    /* Boss geht: zum Ziel (Becken) oder an die Magierin heran (Nahkampf, Reichweite 2,2) */
    const zum = bossZiel || (Math.hypot(ort.x - bz.x, ort.y - bz.y) > 2.0 ? ort : null); let geht = false;
    if (b.laeuft && !tot && warte <= 0 && zum) { const dx = zum.x - bz.x, dy = zum.y - bz.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 0.8 * dt, halt = bossZiel ? 0.05 : 1.9; if (d > halt) { geht = true; bz.x += dx / d * Math.min(w, d - halt); bz.y += dy / d * Math.min(w, d - halt); boss.blick(dx, dy); } else if (bossZiel) { bossZiel = null; warte = 2; b.marke("becken"); zahl(b, woB(), BECKEN.text!, "#b9a7ff"); lp = Math.min(1, lp + BECKEN.menge!); } }
    if (warte > 0) warte -= dt; else if (!geht) boss.blick(ort.x - bz.x, ort.y - bz.y);
    boss.setze(geht ? "laufen" : "ruhe"); b.stelle(boss, bz.x, bz.y); b.stelle(held, ort.x, ort.y); held.blick(bz.x - ort.x, bz.y - ort.y); b.blick = { x: (ort.x + bz.x) / 2, z: (ort.y + bz.y) / 2 };
    if (b.laeuft && !tot) {
      if (t >= tH && Math.hypot(bz.x - ort.x, bz.y - ort.y) <= W.reich) { tH = t + W.ticks * TICK; held.angriff(); const s = zufall() < 0.15 ? 0 : 8 + Math.floor(zufall() * 26);
        b.spaeter(() => schuss.schiessen("blitz", { ...ort }, { ...bz }, W.flug, () => { splat(b, "boss", woB, s); lp = Math.max(0.02, lp - s / M.lp * (AUTO ? 2.6 : 1.6)); if (s && zufall() < 0.3 && "bewegungEinmal" in boss) (boss as { bewegungEinmal(x: string): void }).bewegungEinmal("treffer"); }), 0.3); }
      if (t >= tB && !bossZiel && warte <= 0 && Math.hypot(ort.x - bz.x, ort.y - bz.y) <= 2.3) { tB = t + M.v2.ticks * TICK; n++;
        if (n % RUND.alle! === 0) { const vor = (RUND.vorlauf ?? 2) * TICK, f = ansageFelder(RUND, bz.x, bz.y, ort.x, ort.y) as [number, number][]; b.marke("rundumschlag"); ansageZeigen(b, f, vor); zahl(b, woB(), RUND.name + "!", "#ff7a5a"); boss.angriff();
          b.spaeter(() => { const drin = f.some(([x, y]) => Math.floor(x) === Math.floor(ort.x) && Math.floor(y) === Math.floor(ort.y)); if (drin) { const s = 8 + Math.floor(zufall() * 7); splat(b, "held", woH, s); hlp -= s / 99; } }, vor); }
        else { boss.angriff(); const s = zufall() < 0.4 ? 0 : 1 + Math.floor(zufall() * 12); b.spaeter(() => { splat(b, "held", woH, s); hlp = Math.max(0.15, hlp - s / 99); }, 0.4); } }
      if (phase === 0 && lp <= 0.6) { phase = 1; b.marke("erhebt"); zahl(b, woB(), "erhebt sich!", "#b9a7ff"); b.spaeter(() => zahl(b, { x: bz.x, z: bz.y, h: HB + 0.6 }, P[1].text!, "#ffe08a"), 0.6); bossZiel = { x: BECKEN.x - 2.2, y: BECKEN.y - 4.0 }; }
      if (lp <= 0.05) { tot = true; b.marke("faellt"); boss.sterben(); zahl(b, woB(), "Der Oberste fällt!", "#ffe08a"); b.spaeter(() => b.zuruecksetzen(), 6.5); } }
    schuss.schritt(dt); hlp = Math.min(1, hlp + dt * 0.006); bb.zeigen(b, bz.x, bz.y, HB, lp, b.laeuft && !tot); hb.zeigen(b, ort.x, ort.y, 2.0, hlp, b.laeuft); } });
void b;
