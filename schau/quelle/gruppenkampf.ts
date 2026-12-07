/* Szene „Gruppenkampf gegen einen Boss“ (Video „Was ist Riftmere?“, Nutzer 7.12.): Trollhalle, Grumhold gegen drei Helden – Krieger (Eidzweihänder) hält den Boss,
   Magierin (Sternenszepter) und Bogenschützin (Mondbogen) schießen aus der Ferne. Stampf-Ring und Felsbrocken wie im Spiel (Ansagefelder), die Fernkämpfer weichen aus.
   Echte Teile wie bei „grumhold“ (Boss-Baukasten, Ansagen, Hitsplats, Balken). Kamera geführt (filmisch). Ohne Einblendungen mit ?ui=0. */
import { seite, Figur, Buehne } from "./kern";
import { gegner, gegnerHoehe, splat, Balken, Schuesse, ansageZeigen, zahl } from "./kampf";
import { stimmung, kamerafahrt, type KPunkt } from "./film";
import { BOSSE, INSTANZEN } from "../../realtime/shared/bosse";
import { ansageFelder } from "../../realtime/shared/boss";
import { MONSTER } from "../../realtime/shared/config";
import { TICK } from "../../realtime/shared/kampfwerte";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const I = INSTANZEN.find((i) => i.id === "trollhalle")!, G = I.gegner[0], BOSS = { x: G.x, y: G.y }, M = MONSTER.grumhold as { lp: number; v2: { ticks: number } };
const [RING, FELS] = BOSSE.grumhold.phasen[0].ansagen!, HB = gegnerHoehe("grumhold");
interface Held { f: Figur; ort: { x: number; y: number }; ziel: { x: number; y: number }; start: { x: number; y: number }; lp: number; bal: Balken; t: number; art: "nah" | "pfeil" | "blitz" }
let H: Held[] = [], boss: Figur, bb: Balken, lp = 1, tBoss = 0, schlaege = 0, fels = 0, zz = 3, kampfBis = 0, tot = 0, schuss: Schuesse;
const zufall = () => ((zz = (zz * 16807) % 2147483647) / 2147483647);
const wo = (h: Held) => () => ({ x: h.ort.x, z: h.ort.y, h: 2.0 }), woB = () => ({ x: BOSS.x, z: BOSS.y, h: HB });
const P = { krieger: { x: BOSS.x + 0.3, y: BOSS.y + 2.0 }, mag: { x: BOSS.x - 5.5, y: BOSS.y + 4.5 }, bogen: { x: BOSS.x + 6.0, y: BOSS.y + 4.8 } };
function ansage(b: Buehne, A: typeof RING, zx: number, zy: number, dann: () => void) { b.marke(A.name.toLowerCase().replace(/[^a-z]/g, "")); const felder = ansageFelder(A, BOSS.x, BOSS.y, zx, zy) as [number, number][]; ansageZeigen(b, felder, (A.vorlauf ?? 2) * TICK); zahl(b, woB(), A.name + "!", "#ff7a5a"); b.spaeter(dann, (A.vorlauf ?? 2) * TICK); }
const b = seite({ dauer: 30, x: BOSS.x, z: BOSS.y + 2, gieren: 0.9, neigen: 0.5, abstand: 12,
  async aufbauen(b) {
    const mk = (a: Parameters<Buehne["held"]>[0], teile: string[], w: "schwert" | "bogen" | "stab", start: { x: number; y: number }, art: Held["art"]): Held => ({ f: b.held(a, teile, w), ort: { ...start }, ziel: { ...start }, start, lp: 1, bal: new Balken(false), t: 0, art });
    H = [mk({ g: "mann", frisur: "undercut", bart: "spitzbart", haar: "schwarz", haut: "mittel" }, ["kopf.helm.steinvogt", "ruestung.brust.steinvogt", "ruestung.beine.steinvogt", "waffe.eidzweihaender.mythisch"], "schwert", P.krieger, "nah"),
      mk({ g: "frau", frisur: "wellen", bart: "ohne", haar: "grau", haut: "hell" }, ["kopf.helm.frostschleier", "ruestung.brust.frostschleier", "ruestung.beine.frostschleier", "waffe.sternenszepter.mythisch"], "stab", P.mag, "blitz"),
      mk({ g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "orange", haut: "oliv" }, ["kopf.helm.waldlaeufer", "ruestung.brust.waldlaeufer", "ruestung.beine.waldlaeufer", "waffe.mondbogen.kurz"], "bogen", P.bogen, "pfeil")];
    boss = gegner(b, "grumhold"); bb = new Balken(true); schuss = new Schuesse(b); stimmung(b, "dramatisch"); b.film = kamera(b); this.zuruecksetzen(b); },
  zuruecksetzen() { lp = 1; tBoss = 2.4; schlaege = 0; fels = 9; zz = 3; tot = 0; kampfBis = 0; schuss?.alleWeg(); H.forEach((h, i) => { h.ort = { ...h.start }; h.ziel = { ...h.start }; h.lp = 1; h.t = 1.0 + i * 0.7; h.f.setze("ruhe"); }); boss.sichtbar(true); boss.setze("ruhe"); },
  schritt(b, dt, t) { if (!H.length) return;
    for (const h of H) { const dx = h.ziel.x - h.ort.x, dy = h.ziel.y - h.ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 1.9 * dt; if (d > 0.02) { h.f.blick(dx, dy); h.f.setze("rennen"); if (d <= w) h.ort = { ...h.ziel }; else { h.ort.x += dx / d * w; h.ort.y += dy / d * w; } } else h.f.setze("ruhe"); b.stelle(h.f, h.ort.x, h.ort.y); }
    b.stelle(boss, BOSS.x, BOSS.y); boss.blick(H[0].ort.x - BOSS.x, H[0].ort.y - BOSS.y); b.blick = { x: (H[0].ort.x + BOSS.x) / 2, z: (H[0].ort.y + BOSS.y) / 2 };
    if (b.laeuft && !tot) { kampfBis = t + 3; const kr = H[0];
      for (const h of H) if (t >= h.t && h.ziel.x === h.start.x) { const still = Math.hypot(h.ort.x - h.start.x, h.ort.y - h.start.y) < 0.05; if (!still) continue;
        h.f.blick(BOSS.x - h.ort.x, BOSS.y - h.ort.y); h.f.angriff(); const n = zufall() < 0.12 ? 0 : h.art === "nah" ? 8 + Math.floor(zufall() * 17) : 10 + Math.floor(zufall() * 26);
        const trifft = () => { splat(b, "boss", woB, n); lp = Math.max(0.04, lp - n / M.lp * 0.6); if (n && "bewegungEinmal" in boss && zufall() < 0.25) (boss as unknown as { bewegungEinmal(x: string): void }).bewegungEinmal("treffer"); };
        h.t = t + (h.art === "nah" ? 3.0 : 2.2); if (h.art === "nah") b.spaeter(trifft, 0.35); else b.spaeter(() => schuss.schiessen(h.art === "pfeil" ? "pfeil" : "blitz", { ...h.ort }, { ...BOSS }, 14, trifft), 0.3); }
      if (t >= tBoss) { tBoss = t + M.v2.ticks * TICK; schlaege++;
        if (schlaege % 3 === 0) ansage(b, RING, kr.ort.x, kr.ort.y, () => { for (const h of H) { const im = Math.max(Math.abs(Math.floor(h.ort.x) - Math.floor(BOSS.x)), Math.abs(Math.floor(h.ort.y) - Math.floor(BOSS.y))) <= RING.weite; if (im) { const n = 18 + Math.floor(zufall() * 11); splat(b, "held", wo(h), n); h.lp = Math.max(0.2, h.lp - n / 99); } } });
        else { boss.angriff(); const n = zufall() < 0.35 ? 0 : 3 + Math.floor(zufall() * 12); b.spaeter(() => { splat(b, "held", wo(kr), n); kr.lp = Math.max(0.2, kr.lp - n / 99); }, 0.45); } }
      if (t >= fels) { fels = t + FELS.sek!; const ziel = H[2], zx = ziel.ort.x, zy = ziel.ort.y; ansage(b, FELS, zx, zy, () => { const getroffen = Math.abs(Math.floor(ziel.ort.x) - Math.floor(zx)) <= 1 && Math.abs(Math.floor(ziel.ort.y) - Math.floor(zy)) <= 1; if (getroffen) splat(b, "held", wo(ziel), 30); else zahl(b, wo(ziel)(), "ausgewichen", "#9be7a0"); ziel.ziel = { ...ziel.start }; });
        b.spaeter(() => { ziel.ziel = { x: ziel.start.x + 3.5, y: ziel.start.y - 1 }; }, 0.35); }
      if (t > 24) { tot = 1; lp = 0; b.marke("faellt"); boss.sterben(); zahl(b, woB(), "Grumhold fällt!", "#ffe08a"); b.spaeter(() => b.zuruecksetzen(), 6); } }
    schuss.schritt(dt); bb.zeigen(b, BOSS.x, BOSS.y, HB, lp, kampfBis > t && !tot); for (const h of H) { h.lp = Math.min(1, h.lp + dt * 0.01); h.bal.zeigen(b, h.ort.x, h.ort.y, 2.0, h.lp, kampfBis > t); } } });
function kamera(b: Buehne) { const B = BOSS, p = (x: number, y: number, z: number): [number, number, number] => [B.x + x, y, B.y + z];
  const f: KPunkt[][] = [[{ t: 0, pos: p(-9, 9, 14), ziel: p(0, 2, 2), fov: 44 }, { t: 6, pos: p(-4, 6, 13), ziel: p(0, 2, 2), fov: 40 }],        /* Totale: Gruppe und Boss */
    [{ t: 6, pos: p(7, 2.0, 9), ziel: p(0, 2.2, 1.5), fov: 36 }, { t: 12, pos: p(5, 2.5, 7), ziel: p(0, 2.4, 1.2), fov: 36 }],                       /* Krieger und Boss, Untersicht */
    [{ t: 12, pos: p(-9, 3.5, 6), ziel: p(-4, 1.6, 4), fov: 38 }, { t: 18, pos: p(-8, 3.0, 9), ziel: p(-3, 1.8, 3), fov: 38 }],                      /* Magierin und Schüsse */
    [{ t: 18, pos: p(0, 16, 9), ziel: p(0, 0, 2.5), fov: 46 }, { t: 24, pos: p(0, 14, 7), ziel: p(0, 0, 2.5), fov: 46 }],                            /* von oben: Felder */
    [{ t: 24, pos: p(5, 2.2, 8), ziel: p(0, 3, 0), fov: 40 }, { t: 30, pos: p(-6, 4, 11), ziel: p(0, 2, 1), fov: 42 }]];                             /* Grumhold fällt */
  return kamerafahrt(b, f); }
void b;
