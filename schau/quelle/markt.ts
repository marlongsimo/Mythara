/* Szene 7: Markt der Waldmark – mehrere Spieler, Sprechblasen über den Köpfen (blase3d wie bei Mitspielern im Spiel), zwei handeln miteinander
   im echten Handelsfenster des Spiels (handel.ts, gesteuert über das Ereignis „ez-handel“ mit den Nachrichten des Servers: offen · fertig). */
import { seite, Buehne, Figur } from "./kern";
import { blase3d } from "../../realtime/client/src/welt3d/mitspieler";
import "../../realtime/client/src/handel";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

type Spieler = { name: string; f: Figur; x: number; y: number; runde?: [number, number][]; i: number; warte: number; blick: [number, number] };
const P: Spieler[] = []; let plan: { t: number; tun: () => void }[] = [], naechster = 0;
const handel = (d: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-handel", { detail: { t: "handel", ...d } }));
const sag = (b: Buehne, s: Spieler, text: string) => blase3d(b.motor, () => ({ x: s.x, y: b.motor.hoehe(s.x, s.y) + 2.0 + 0.9, z: s.y }), text);
const barren = { g: "barren_schwarzeisen", n: 10 }, preis = 1200;
function ablauf(b: Buehne) { const [ich, mira, sven, tilda, bram] = P, p: { t: number; tun: () => void }[] = [];
  const stand = (stufe: 1 | 2, ichP: unknown[], erS: number, ichOk: boolean, erOk: boolean) => handel({ tat: "offen", mit: mira.name, stufe, ich: { posten: ichP, splitter: 0, ok: ichOk }, er: { posten: [], splitter: erS, ok: erOk }, freiIch: 20, freiEr: 18 });
  p.push({ t: 1.0, tun: () => sag(b, sven, "Verkaufe Eibenstämme, 80 Splitter das Stück!") });
  p.push({ t: 3.2, tun: () => sag(b, tilda, "Wer kommt mit zum Grauen Hauptmann?") });
  p.push({ t: 5.0, tun: () => sag(b, mira, `${ich.name}, hast du noch Schwarzeisenbarren?`) });
  p.push({ t: 7.0, tun: () => sag(b, ich, "Zehn Stück. Für 1.200?") });
  p.push({ t: 8.8, tun: () => sag(b, mira, "Abgemacht!") });
  p.push({ t: 9.6, tun: () => { b.marke("handel"); stand(1, [], 0, false, false); } });
  p.push({ t: 11.0, tun: () => stand(1, [barren], 0, false, false) });
  p.push({ t: 12.6, tun: () => stand(1, [barren], preis, false, false) });
  p.push({ t: 14.0, tun: () => stand(1, [barren], preis, false, true) });
  p.push({ t: 15.0, tun: () => stand(2, [barren], preis, false, false) });
  p.push({ t: 16.6, tun: () => stand(2, [barren], preis, true, false) });
  p.push({ t: 17.8, tun: () => { b.marke("handel_fertig"); handel({ tat: "fertig" }); } });
  p.push({ t: 18.6, tun: () => sag(b, mira, "Danke! Jetzt wird geschmiedet.") });
  p.push({ t: 20.0, tun: () => sag(b, bram, "Gratuliere zum Handel :)") });
  p.push({ t: 21.6, tun: () => sag(b, ich, "Viel Glück am Amboss!") });
  p.push({ t: 27, tun: () => { naechster = Infinity; b.spaeter(() => b.zuruecksetzen(), 0); } }); return p; }
const b = seite({ shots: {
    totale: { ab: 0, dauer: 6, kamera: [[0, 0.2, 0.65, 16], [6, 0.4, 0.5, 11]], inhalt: "Überblick: Spieler am Markt, erste Sprechblasen" },
    gespraech: { ab: 4.5, dauer: 6, kamera: [[0, 0.1, 0.25, 6], [6, 0.35, 0.28, 5]], inhalt: "Arnulf und Mira verabreden den Handel (Sprechblasen)" },
    handel: { ab: 9.3, dauer: 8, kamera: [[0, 0.4, 0.45, 9], [8, 0.55, 0.42, 8.5]], inhalt: "Handelsfenster: Angebot, Zusammenfassung, Annehmen" },
    abschluss: { ab: 17.2, dauer: 6, kamera: [[0, 0.5, 0.3, 7], [6, 0.9, 0.35, 8]], inhalt: "Höhepunkt: Handel abgeschlossen (17,8 s), Dank und Glückwunsch" },
    orbit: { ab: 0, dauer: 8, kamera: [[0, -0.3, 0.38, 10], [8, 1.5, 0.38, 10]], inhalt: "Kreisfahrt über den Markt" } }, dauer: 25, fahrt: [[0,0.4,0.5,9],[9,0.2,0.4,7],[18,0.6,0.45,8],[25,1.0,0.55,11]], x: 6447, z: 6436, gieren: 0.4, neigen: 0.5, abstand: 9,
  aufbauen(b) {
    const neu = (name: string, a: Parameters<Buehne["held"]>[0], teile: string[], w: "schwert" | "bogen" | "stab", x: number, y: number, blick: [number, number], runde?: [number, number][]) => {
      const s: Spieler = { name, f: b.held(a, teile, w), x, y, runde, i: 0, warte: 0, blick }; P.push(s); return s; };
    neu("Arnulf", { g: "mann", frisur: "knoten", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, ["ruestung.brust.plattenpanzer.legendaer", "ruestung.beine.plattenpanzer.legendaer", "waffe.eidzweihaender.legendaer"], "schwert", 6446.2, 6437.2, [1, -0.2]);
    neu("Mira", { g: "frau", frisur: "dutt", bart: "ohne", haar: "orange", haut: "hell" }, ["ruestung.brust.frostschleier", "ruestung.beine.frostschleier", "waffe.sternenszepter.episch"], "stab", 6447.8, 6436.9, [-1, 0.2]);
    neu("Sven", { g: "mann", frisur: "stachel", bart: "kurz", haar: "hellbraun", haut: "oliv" }, ["ruestung.brust.waldlaeufer.episch", "ruestung.beine.waldlaeufer.episch"], "bogen", 6452.5, 6439.5, [-0.6, -1]);
    neu("Tilda", { g: "frau", frisur: "seitenzopf", bart: "ohne", haar: "schwarz", haut: "braun" }, ["ruestung.brust.waldlaeufer.legendaer", "ruestung.beine.waldlaeufer.legendaer", "waffe.seelenbogen"], "bogen", 6443, 6432, [0, 1], [[6443, 6432], [6452, 6431], [6454, 6437], [6445, 6440]]);
    neu("Bram", { g: "mann", frisur: "glatze", bart: "lang", haar: "grau", haut: "dunkel" }, ["ruestung.brust.plattenpanzer.selten", "ruestung.beine.plattenpanzer.selten"], "schwert", 6450.5, 6434, [-0.5, 1]);
    this.zuruecksetzen(b); },
  zuruecksetzen(b) { handel({ tat: "zu" }); plan = ablauf(b); naechster = 0; for (const s of P) { if (s.runde) { s.x = s.runde[0][0]; s.y = s.runde[0][1]; s.i = 1; s.warte = 0; } s.f.blick(...s.blick); s.f.setze("ruhe"); } },
  schritt(b, dt, t) { if (!P.length) return; while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    for (const s of P) { let laeuft = false;
      if (s.runde && b.laeuft) { if (s.warte > 0) s.warte -= dt; else { const [zx, zy] = s.runde[s.i], dx = zx - s.x, dy = zy - s.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * dt; laeuft = true; s.f.blick(dx, dy);
          if (d <= w) { s.x = zx; s.y = zy; s.i = (s.i + 1) % s.runde.length; s.warte = 1.5; } else { s.x += dx / d * w; s.y += dy / d * w; } } }
      s.f.setze(laeuft ? "laufen" : "ruhe"); b.stelle(s.f, s.x, s.y); }
    b.blick = { x: (P[0].x + P[1].x) / 2, z: (P[0].y + P[1].y) / 2 }; } });
void b;
