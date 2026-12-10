/* Kochen an verschiedenen Feuerstellen (Hochkant, mit/ohne Oberfläche): ?ort=<id aus shared/kochstellen.json>&rezept=<id>, Shot-frei.
   Echte Logik wie kochen.ts: Held geht (Wegsuche des Spiels) zum Feuer, brät zweimal (HandwerkWelt: Kochbewegung, Garpunkt, XP). Orte: feuer_rabenmoor, feuer_ankerholm,
   feuer_moewenbucht, feuer_osthang, feuer_weidenhain. Kein Etappe-1-Inhalt. */
import { seite, Buehne, Figur } from "./kern";
import { stimmung, kamerafahrt, type KPunkt, type Stimmung } from "./film";
import { HandwerkWelt } from "../../realtime/client/src/welt3d/handwerk3d";
import { rezept, rezeptBeruf, TICK_MS } from "../../realtime/shared/handwerk";
import { GEGENSTAENDE } from "../../realtime/shared/gegenstaende";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";
import KOCH from "../../realtime/shared/kochstellen.json";
const STELLEN = (KOCH as unknown as { stellen: { id: string; x: number; y: number }[] }).stellen;

const Q = new URLSearchParams(location.search), STELLE = STELLEN.find((s) => s.id === Q.get("ort")) || STELLEN.find((s) => s.id === "feuer_rabenmoor")!;
const R = rezept(Q.get("rezept") || "fisch_bachling_gebraten")!, F = { x: STELLE.x, y: STELLE.y };
const LICHT: Stimmung = STELLE.id === "feuer_ankerholm" ? "morgen" : STELLE.id === "feuer_moewenbucht" ? "abend" : STELLE.id === "feuer_osthang" ? "dramatisch" : "abend";
type Schritt = { t: number; tun: () => void };
let held: Figur, werk: HandwerkWelt, ort = { x: 0, y: 0 }, plan: Schritt[] = [], naechster = 0, weg: { x: number; z: number }[] = [];
const ereignis = (art: string, d: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-" + art, { detail: { t: art, ...d } }));
function ablauf(b: Buehne): Schritt[] { const p: Schritt[] = [], tb = R.ticks * TICK_MS / 1000; let t = 0.4;
  p.push({ t, tun: () => { const s = werk.stelle(F.x, F.y), z = s ? { x: s.x, y: s.y } : { x: F.x, y: F.y + 1.2 }; weg = b.motor.weg(ort.x, ort.y, z.x, z.y); if (!weg.length) weg = [{ x: z.x, z: z.y }]; } });
  t += 2.2;
  for (let i = 0; i < 3; i++) { p.push({ t, tun: () => ereignis("handwerk", { tat: "start", rezept: R.id, station: "feuer", menge: 1, ms: R.ticks * TICK_MS }) });
    p.push({ t: t + tb * 0.55, tun: () => ereignis("handwerk", { tat: "glut", rezept: R.id, ms: 1500 }) });
    t += tb; p.push({ t, tun: () => ereignis("handwerk", { tat: "fertig", rezept: R.id, name: GEGENSTAENDE[R.ergebnis].name, xp: Math.round(R.xp * 1.5), glut: true, beruf: rezeptBeruf(R), rest: 0 }) }); t += 0.25; }
  p.push({ t, tun: () => ereignis("handwerk", { tat: "stop", rezept: R.id }) }); return p; }
const b = seite({ dauer: 14, x: F.x, z: F.y, gieren: 0.5, neigen: 0.5, abstand: 9,
  async aufbauen(b) { held = b.held({ g: "frau", frisur: "knoten", bart: "ohne", haar: "dunkelbraun", haut: "hell" }, ["ruestung.brust.waldlaeufer", "ruestung.beine.waldlaeufer"], "schwert");
    ort.x = F.x - 3.2; ort.y = F.y + 2.6; werk = new HandwerkWelt({ motor: b.motor, ort, figur: held }); stimmung(b, LICHT); b.film = kamera(b); this.zuruecksetzen(b); },
  zuruecksetzen(b) { ereignis("handwerk", { tat: "stop" }); ort.x = F.x - 3.2; ort.y = F.y + 2.6; weg = []; plan = ablauf(b); naechster = 0; held.blick(F.x - ort.x, F.y - ort.y); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return; while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    let laeuft = false; if (weg.length) { const z = weg[0], dx = z.x - ort.x, dz = z.z - ort.y, d = Math.hypot(dx, dz), s = GEHEN_TEMPO * dt; laeuft = true; held.blick(dx, dz); if (d <= s) { ort.x = z.x; ort.y = z.z; weg.shift(); } else { ort.x += dx / d * s; ort.y += dz / d * s; } }
    if (laeuft) held.setze("laufen"); else if (!werk.aktiv) { held.setze("ruhe"); held.blick(F.x - ort.x, F.y - ort.y); }
    b.stelle(held, ort.x, ort.y); b.blick = { x: F.x, z: F.y }; } });
function kamera(b: Buehne) { const P = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  const f: KPunkt[][] = [[{ t: 0, pos: P(F.x + 2.6, 1.8, F.y + 7.0), ziel: P(F.x - 1.0, 1.0, F.y + 1.6), fov: 58 }, { t: 2.6, pos: P(F.x + 1.6, 1.6, F.y + 5.4), ziel: P(F.x - 0.9, 1.0, F.y + 0.9), fov: 58 }],   /* Anlauf zum Feuer */
    [{ t: 2.6, pos: P(F.x + 1.4, 1.5, F.y + 4.9), ziel: P(F.x - 0.9, 0.95, F.y + 0.7), fov: 56 }, { t: 14, pos: P(F.x + 0.6, 1.2, F.y + 4.2), ziel: P(F.x - 0.9, 0.9, F.y + 0.7), fov: 54 }]];   /* Kochen aus der Nähe */
  return kamerafahrt(b, f); }
void b;
