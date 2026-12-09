/* Szene „Kräuter und Kochen“ (Video „Was ist Riftmere?“, Nutzer 7.12.): Weidenhain am Abend. Die Kräuterkundlerin pflückt Lindenblüten an der Linde (echte Logik: KraeuterWelt –
   Tau-Moment, XP-Anzeige), geht über die Wegsuche des Spiels zum Feuer und brät dort einen Hasenbraten (HandwerkWelt: Garpunkt, XP). Server-Nachrichten im echten Takt nachgespielt.
   Kamera geführt (filmisch), Abendlicht. Ohne Einblendungen mit ?ui=0. */
import { seite, Buehne, Figur } from "./kern";
import { stimmung, kamerafahrt, type KPunkt } from "./film";
import { KraeuterWelt } from "../../realtime/client/src/welt3d/kraeuter3d";
import { HandwerkWelt } from "../../realtime/client/src/welt3d/handwerk3d";
import { KRAUTSTELLEN, KRAEUTER, KRAUT_TAKT_MS } from "../../realtime/shared/kraeuter";
import { STATIONEN, TICK_MS, rezept, rezeptBeruf } from "../../realtime/shared/handwerk";
import { GEGENSTAENDE } from "../../realtime/shared/gegenstaende";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const KRAUT = KRAUTSTELLEN.find((s) => s.id === "lindenbluete_1")!, D = KRAEUTER.lindenbluete, FEUER = STATIONEN.feuer, R = rezept("hasenbraten")!;
type Schritt = { t: number; tun: () => void };
let held: Figur, kraut: KraeuterWelt, werk: HandwerkWelt, ort = { x: 0, y: 0 }, start = { x: 0, y: 0 }, plan: Schritt[] = [], naechster = 0, weg: { x: number; z: number }[] = [];
const ereignis = (art: string, d: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-" + art, { detail: { t: art, ...d } }));
const liste = (gepfl: string[]) => dispatchEvent(new CustomEvent("ez-kraeuter", { detail: gepfl.map((id) => [id, Date.now() + 60000]) }));
function ablauf(b: Buehne): Schritt[] { const p: Schritt[] = [], T = KRAUT_TAKT_MS / 1000; let t = 0.8;
  p.push({ t, tun: () => ereignis("kraut", { tat: "start", id: KRAUT.id }) });
  for (let i = 0; i < 3; i++) { t += T; p.push({ t, tun: () => ereignis("kraut", { tat: "hieb", id: KRAUT.id }) }); p.push({ t: t + 0.05, tun: () => ereignis("kraut", { tat: "ernte", id: KRAUT.id, name: D.name, xp: D.xp, ...(i === 1 ? { tau: true } : {}), ...(i === 2 ? { aufstieg: 12 } : {}) }) }); }
  t += 0.8; p.push({ t, tun: () => { b.marke("gepfluckt"); liste([KRAUT.id]); ereignis("kraut", { tat: "stop", id: KRAUT.id, grund: "leer" }); } });
  t += 0.8; p.push({ t, tun: () => { b.marke("zumfeuer"); gehen(b, FEUER); } }); t += laenge(b, ort, FEUER) / GEHEN_TEMPO + 1.4;
  const tb = R.ticks * TICK_MS / 1000; p.push({ t, tun: () => (b.marke("feuer"), ereignis("handwerk", { tat: "start", rezept: R.id, station: "feuer", menge: 1, ms: R.ticks * TICK_MS })) });
  p.push({ t: t + tb * 0.55, tun: () => (b.marke("garpunkt"), ereignis("handwerk", { tat: "glut", rezept: R.id, ms: 1500 })) });
  t += tb; p.push({ t, tun: () => ereignis("handwerk", { tat: "fertig", rezept: R.id, name: GEGENSTAENDE[R.ergebnis].name, xp: Math.round(R.xp * 1.5), glut: true, beruf: rezeptBeruf(R), rest: 0 }) });
  t += 0.3; p.push({ t, tun: () => ereignis("handwerk", { tat: "stop", rezept: R.id }) });
  t += 7; p.push({ t, tun: () => { naechster = Infinity; b.spaeter(() => b.zuruecksetzen(), 0); } }); return p; }
function laenge(b: Buehne, a: { x: number; y: number }, z: { x: number; y: number }) { const w = b.motor.weg(a.x, a.y, z.x, z.y); let l = 0, p = { x: a.x, z: a.y }; for (const q of w) { l += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return l || Math.hypot(z.x - a.x, z.y - a.y); }
function gehen(b: Buehne, z: { x: number; y: number }) { const s = werk.stelle(z.x, z.y); const ziel = s ? { x: s.x, y: s.y } : { x: z.x, y: z.y + 1.2 }; weg = b.motor.weg(ort.x, ort.y, ziel.x, ziel.y); if (!weg.length) weg = [{ x: ziel.x, z: ziel.y }]; }
const b = seite({ dauer: 24, x: KRAUT.x, z: KRAUT.y, gieren: 0.5, neigen: 0.5, abstand: 9,
  async aufbauen(b) { held = b.held({ g: "frau", frisur: "knoten", bart: "ohne", haar: "dunkelbraun", haut: "hell" }, ["ruestung.brust.waldlaeufer", "ruestung.beine.waldlaeufer"], "schwert");
    ort.x = KRAUT.x - 1; ort.y = KRAUT.y + 0.5; kraut = new KraeuterWelt({ motor: b.motor, ort, figur: held }); werk = new HandwerkWelt({ motor: b.motor, ort, figur: held });
    const s = kraut.stelle(KRAUT.x, KRAUT.y); start = s ? { x: s.x, y: s.y } : { x: KRAUT.x - 1, y: KRAUT.y }; stimmung(b, "abend"); b.film = kamera(b); this.zuruecksetzen(b); },
  zuruecksetzen(b) { liste([]); ereignis("kraut", { tat: "stop", id: KRAUT.id }); ereignis("handwerk", { tat: "stop" }); ort.x = start.x; ort.y = start.y; weg = []; plan = ablauf(b); naechster = 0; held.blick(KRAUT.x - ort.x, KRAUT.y - ort.y); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return; kraut.schritt(dt);
    while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    let laeuft = false; if (weg.length) { const z = weg[0], dx = z.x - ort.x, dz = z.z - ort.y, d = Math.hypot(dx, dz), s = GEHEN_TEMPO * dt; laeuft = true; held.blick(dx, dz); if (d <= s) { ort.x = z.x; ort.y = z.z; weg.shift(); } else { ort.x += dx / d * s; ort.y += dz / d * s; } }
    if (laeuft) held.setze("laufen"); else if (!werk.aktiv && !kraut.aktiv) held.setze("ruhe");
    b.stelle(held, ort.x, ort.y); b.blick = { x: ort.x, z: ort.y }; } });
function kamera(b: Buehne) { const K = KRAUT, F = FEUER, P = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  const f: KPunkt[][] = [[{ t: 0, pos: P(K.x - 6, 5, K.y + 8), ziel: P(K.x, 1, K.y), fov: 42 }, { t: 3, pos: P(K.x - 3.4, 2.0, K.y + 4.6), ziel: P(K.x - 0.4, 1.0, K.y), fov: 38 }],   /* Totale, dann an die Pflückerin heran */
    [{ t: 3, pos: P(K.x - 2.6, 1.6, K.y + 3.4), ziel: P(K.x - 0.2, 0.8, K.y), fov: 34 }, { t: 6.5, pos: P(K.x - 1.8, 1.0, K.y + 2.4), ziel: P(K.x, 0.5, K.y), fov: 32 }],       /* Kraut und Hände */
    [{ t: 6.5, pos: P(K.x - 7, 3.5, K.y - 4), ziel: P(K.x - 5, 1.2, K.y + 3), fov: 42 }, { t: 13.5, pos: P(F.x + 4, 3.0, F.y - 5), ziel: P(F.x - 1, 1, F.y + 1), fov: 42 }],       /* Weg zum Feuer */
    [{ t: 13.5, pos: P(F.x + 3.2, 1.6, F.y + 3.6), ziel: P(F.x, 0.7, F.y + 0.8), fov: 36 }, { t: 19.5, pos: P(F.x + 2.2, 1.1, F.y + 2.8), ziel: P(F.x, 0.6, F.y + 0.8), fov: 32 }],   /* Feuer, Braten */
    [{ t: 19.5, pos: P(F.x + 2.2, 1.1, F.y + 2.8), ziel: P(F.x, 0.8, F.y + 0.8), fov: 34 }, { t: 24, pos: P(F.x - 5, 6, F.y + 8), ziel: P(F.x, 1, F.y), fov: 44 }]];            /* Kran zurück */
  return kamerafahrt(b, f); }
void b;
