/* Szene „Splitterbinden am Bindestein“ (Video „Was ist Riftmere?“, Nutzer 7.12.): Nacht in Weidenhain. Die Magierin tritt an den Bindestein im Steinring und legt Splitter auf:
   echtes Handwerk des Spiels (HandwerkWelt, Rezept wegstein_laden), Resonanz-Moment („Resonanz! Schnell den Stein antippen“), Ladungen. Dazu Leuchten und Funken am Stein
   (Teilchen der Schau-Szenen). Kamera geführt (filmisch). Ohne Einblendungen mit ?ui=0. */
import * as THREE from "three";
import { seite, Buehne, Figur } from "./kern";
import { stimmung, kamerafahrt, Teilchen, type KPunkt } from "./film";
import { HandwerkWelt } from "../../realtime/client/src/welt3d/handwerk3d";
import { STATIONEN, TICK_MS, rezept, rezeptBeruf } from "../../realtime/shared/handwerk";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const ST = STATIONEN.bindestein, R = rezept("wegstein_laden")!;
type Schritt = { t: number; tun: () => void };
let held: Figur, werk: HandwerkWelt, T: Teilchen, glut: THREE.PointLight, ort = { x: 0, y: 0 }, start = { x: 0, y: 0 }, plan: Schritt[] = [], naechster = 0, weg: { x: number; z: number }[] = [], hell = 0, ziel = 0;
const hand = (d: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-handwerk", { detail: { t: "handwerk", ...d } }));
function ablauf(b: Buehne): Schritt[] { const p: Schritt[] = []; let t = 0.5;
  p.push({ t, tun: () => { const s = werk.stelle(ST.x, ST.y); const z = s ? { x: s.x, y: s.y } : { x: ST.x, y: ST.y + 1.2 }; weg = b.motor.weg(ort.x, ort.y, z.x, z.y); if (!weg.length) weg = [{ x: z.x, z: z.y }]; } }); t += 5.2;
  p.push({ t, tun: () => (b.marke("binden"), ziel = 0.6, hand({ tat: "start", rezept: R.id, station: "bindestein", menge: 3, ms: R.ticks * TICK_MS * 3 })) });
  const tb = Math.max(1.2, R.ticks * TICK_MS / 1000);
  for (let i = 0; i < 3; i++) { t += tb + 0.9; const n = i + 1; p.push({ t, tun: () => { ziel = 0.6 + n * 0.15; for (let k = 0; k < 18; k++) T.glanz(new THREE.Vector3(ST.x + (Math.random() - 0.5) * 1.4, b.motor.hoehe(ST.x, ST.y) + 0.4 + Math.random() * 1.6, ST.y + (Math.random() - 0.5) * 1.4), Math.random() < 0.6 ? 0xb07cff : 0xbfe9ff, 0.5);
      if (n === 2) { b.marke("resonanz"); hand({ tat: "glut", rezept: R.id, ms: 1500 }); } hand({ tat: "fertig", rezept: R.id, ladungen: 4 + n, stueck: n === 3 ? 2 : 1, xp: R.xp, beruf: rezeptBeruf(R), rest: 3 - n }); } }); }
  t += 0.6; p.push({ t, tun: () => { hand({ tat: "stop", rezept: R.id }); ziel = 0.25; } });
  t += 5; p.push({ t, tun: () => { naechster = Infinity; b.spaeter(() => b.zuruecksetzen(), 0); } }); return p; }
const b = seite({ dauer: 24, x: ST.x, z: ST.y, gieren: 0.5, neigen: 0.5, abstand: 9,
  async aufbauen(b) { held = b.held({ g: "frau", frisur: "wellen", bart: "ohne", haar: "grau", haut: "hell" }, ["kopf.helm.frostschleier", "ruestung.brust.frostschleier", "ruestung.beine.frostschleier", "waffe.sternenszepter.mythisch"], "stab");
    ort.x = ST.x + 6; ort.y = ST.y + 4; werk = new HandwerkWelt({ motor: b.motor, ort, figur: held }); T = new Teilchen(b); glut = new THREE.PointLight(0xb07cff, 0, 9, 1.6); b.motor.szene.add(glut);
    start = { x: ST.x + 6, y: ST.y + 4 }; stimmung(b, "nacht"); b.film = kamera(b); this.zuruecksetzen(b); },
  zuruecksetzen(b) { hand({ tat: "stop" }); ort.x = start.x; ort.y = start.y; weg = []; hell = 0; ziel = 0.15; plan = ablauf(b); naechster = 0; held.blick(ST.x - ort.x, ST.y - ort.y); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return; T.schritt(dt);
    while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    hell += (ziel - hell) * Math.min(1, dt * 2.5); const sp = new THREE.Vector3(ST.x, b.motor.hoehe(ST.x, ST.y) + 1.0, ST.y); glut.position.copy(sp); glut.intensity = 14 * hell * (0.9 + 0.1 * Math.sin(t * 11));
    if (b.laeuft && hell > 0.3 && Math.random() < dt * 14 * hell) T.glanz(sp.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.2)), 0xb07cff, 0.35);
    let laeuft = false; if (weg.length) { const z = weg[0], dx = z.x - ort.x, dz = z.z - ort.y, d = Math.hypot(dx, dz), s = GEHEN_TEMPO * dt; laeuft = true; held.blick(dx, dz); if (d <= s) { ort.x = z.x; ort.y = z.z; weg.shift(); } else { ort.x += dx / d * s; ort.y += dz / d * s; } }
    if (laeuft) held.setze("laufen"); else { if (!werk.aktiv) held.setze("ruhe"); if (naechster > 1) held.blick(ST.x - ort.x, ST.y - ort.y); }
    b.stelle(held, ort.x, ort.y); b.blick = { x: ST.x, z: ST.y }; } });
function kamera(b: Buehne) { const S = ST, P = (x: number, y: number, z: number): [number, number, number] => [S.x + x, y, S.y + z];
  const f: KPunkt[][] = [[{ t: 0, pos: P(-9, 6, 9), ziel: P(0, 1.2, 0), fov: 42 }, { t: 5.5, pos: P(-5, 3.2, 6), ziel: P(0.5, 1.0, 1), fov: 38 }],       /* Totale: sie geht zum Stein */
    [{ t: 5.5, pos: P(2.8, 1.5, 3.2), ziel: P(0.2, 1.1, 0.8), fov: 34 }, { t: 12, pos: P(2.0, 1.3, 2.6), ziel: P(0.1, 1.2, 0.6), fov: 30 }],                 /* halbnah: Hände am Stein */
    [{ t: 12, pos: P(-2.4, 0.5, 3.0), ziel: P(0.3, 1.1, 0.6), fov: 46 }, { t: 18, pos: P(-1.8, 0.45, 2.4), ziel: P(0.3, 1.5, 0.5), fov: 48 }],                      /* Untersicht: Resonanz */
    [{ t: 18, pos: P(-1.6, 0.8, 2.0), ziel: P(0, 1.5, 0), fov: 44 }, { t: 24, pos: P(-7, 7, 8), ziel: P(0, 1.2, 0), fov: 44 }]];                            /* Kran weg */
  return kamerafahrt(b, f); }
void b;
