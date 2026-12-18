/* Szene 3: Bergbau, Schmelzen, Schmieden als ein Ablauf in Lehmfurt. Echte Logik des Spiels: BergWelt (berg3d.ts / sammeln3d.ts: Spitzhacke aus dem Rucksack,
   beidhändiger Hieb, Splitter, Riss-Glühen, leere Ader) und HandwerkWelt (handwerk3d.ts: Esse ohne Werkzeug, Amboss mit dem Hammer). Die Nachrichten des
   Servers spielt die Szene im echten Takt nach (BERG_TAKT_MS, Rezept-Ticks × TICK_MS). Gelaufen wird über die Wegsuche des Spiels (motor.weg) im Gehtempo. */
import { seite, Buehne, Figur } from "./kern";
import { BergWelt } from "../../realtime/client/src/welt3d/berg3d";
import { HandwerkWelt } from "../../realtime/client/src/welt3d/handwerk3d";
import { BERG_TAKT_MS, RISS_FENSTER_MS, ADERN, erzader } from "../../realtime/shared/bergbau";
import { WERKSTAETTEN, TICK_MS, rezept, rezeptBeruf } from "../../realtime/shared/handwerk";
import { GEGENSTAENDE } from "../../realtime/shared/gegenstaende";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";
import { daecherAusSetzen } from "../../realtime/client/src/skills";
daecherAusSetzen(true); /* Wunsch des Nutzers: Dächer ganz weg – die Einstellung „Dächer ausblenden“ des Spiels */

const ADER = erzader("tiefe_senke_bei_lehmfurt_schwarzeisen_2")!, A = ADERN[ADER.art];
const ESSE = WERKSTAETTEN.find((w) => w.id === "esse_lehmfurt")!, AMBOSS = WERKSTAETTEN.find((w) => w.id === "amboss_lehmfurt")!;
const BARREN = rezept("barren_schwarzeisen")!, DOLCH = rezept("eiddolch")!;
/* Esse und Amboss stehen als Modelle in der Schmiede (bauten.ts), ihre Werkstatt-Stelle (shared/handwerk.ts) liegt aber gut 3 Felder südlich vor der Tür –
   im Spiel stellt sich der Held deshalb vor die Tür (gemeldet als Bug). Hier: Stelle = gemessene Mitte der Modelle; der Held geht durch die Tür bis davor. */
ESSE.x = 6465.9; ESSE.y = 7239.45; AMBOSS.x = 6469.25; AMBOSS.y = 7239.45;
const TUER = [{ x: 6469.5, y: 7242.6 }, { x: 6469.5, y: 7241.5 }], AN_ESSE = { x: 6467.25, y: 7240.4 }, AN_AMBOSS = { x: 6469.25, y: 7240.45 };
type Schritt = { t: number; tun: () => void };
let held: Figur, berg: BergWelt, werk: HandwerkWelt, ort = { x: 0, y: 0 }, plan: Schritt[] = [], naechster = 0, weg: { x: number; z: number }[] = [], start = { x: 0, y: 0 };
const berg_ = (d: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-berg", { detail: { t: "berg", ...d } }));
const hand = (d: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-handwerk", { detail: { t: "handwerk", ...d } }));
const adern = (leer: string[]) => dispatchEvent(new CustomEvent("ez-adern", { detail: leer.map((id) => [id, Date.now() + 60000]) }));
/** Standplatz vor einer Werkstatt: wie im Spiel (HandwerkWelt.stelle: vor die Station auf der Seite des Helden, bei einer Wand das nächste erreichbare Feld) */
function vor(_b: Buehne, S: { x: number; y: number }, von: { x: number; y: number }) { const alt = { ...ort }; ort.x = von.x; ort.y = von.y; const s = werk.stelle(S.x, S.y); ort.x = alt.x; ort.y = alt.y; return s ? { x: s.x, y: s.y } : { x: S.x, y: S.y + 1.2 }; }
function ablauf(b: Buehne): Schritt[] { const p: Schritt[] = [], T = BERG_TAKT_MS / 1000; let t = 0.6;
  /* 1) abbauen: acht Schläge, vier Erz, einmal Riss, dann ist die Ader leer */
  p.push({ t, tun: () => berg_({ tat: "start", id: ADER.id, werkzeug: "spitzhacke_legendaer" }) });
  for (let i = 0; i < 6; i++) { t += T; const k = t; p.push({ t: k, tun: () => berg_({ tat: "hieb", id: ADER.id }) });
    if ([1, 2, 4, 5].includes(i)) p.push({ t: k + 0.05, tun: () => berg_({ tat: "erz", id: ADER.id, name: GEGENSTAENDE[A.ertrag].name, xp: A.xp, ...(i === 4 ? { splitter: 9 } : {}) }) });
    if (i === 3) p.push({ t: k + 0.1, tun: () => (b.marke("riss"), berg_({ tat: "riss", id: ADER.id, ms: RISS_FENSTER_MS })) }); }
  t += 0.8; p.push({ t, tun: () => { adern([ADER.id]); berg_({ tat: "stop", id: ADER.id, grund: "leer" }); } });
  /* 2) zur Esse gehen */
  t += 0.8; p.push({ t, tun: () => { gehen(b, TUER[0]); weg.push({ x: TUER[1].x, z: TUER[1].y }, { x: AN_ESSE.x, z: AN_ESSE.y }); } }); t += (laenge(b, ort, TUER[0]) + 1.1 + 2.5) / GEHEN_TEMPO + 0.6; const e = AN_ESSE;
  /* 3) schmelzen: zwei Schwarzeisenbarren */
  const tb = BARREN.ticks * TICK_MS / 1000; p.push({ t, tun: () => (b.marke("esse"), hand({ tat: "start", rezept: BARREN.id, station: "esse", menge: 2, ms: BARREN.ticks * TICK_MS })) });
  for (let i = 0; i < 2; i++) { t += tb; p.push({ t, tun: () => hand({ tat: "fertig", rezept: BARREN.id, name: GEGENSTAENDE[BARREN.ergebnis].name, xp: BARREN.xp, beruf: rezeptBeruf(BARREN), rest: 1 - i }) }); }
  t += 0.3; p.push({ t, tun: () => hand({ tat: "stop", rezept: BARREN.id }) });
  /* 4) zum Amboss, schmieden: ein Eiddolch (mit Glut) */
  t += 0.6; p.push({ t, tun: () => { weg = [{ x: AN_AMBOSS.x, z: AN_AMBOSS.y }]; } }); t += 1.6;
  const td = DOLCH.ticks * TICK_MS / 1000; p.push({ t, tun: () => (b.marke("amboss"), hand({ tat: "start", rezept: DOLCH.id, station: "amboss", menge: 1, ms: DOLCH.ticks * TICK_MS })) });
  p.push({ t: t + td * 0.45, tun: () => (b.marke("glut"), hand({ tat: "glut", rezept: DOLCH.id, ms: 1500 })) });
  t += td; p.push({ t, tun: () => hand({ tat: "fertig", rezept: DOLCH.id, name: GEGENSTAENDE[DOLCH.ergebnis].name, xp: Math.round(DOLCH.xp * 1.5), glut: true, gespart: true, beruf: rezeptBeruf(DOLCH), rest: 0 }) });
  t += 0.3; p.push({ t, tun: () => hand({ tat: "stop", rezept: DOLCH.id }) });
  t += 4; p.push({ t, tun: () => { naechster = Infinity; b.spaeter(() => b.zuruecksetzen(), 0); } }); return p; }
function laenge(b: Buehne, a: { x: number; y: number }, z: { x: number; y: number }) { const w = b.motor.weg(a.x, a.y, z.x, z.y); let l = 0, p = { x: a.x, z: a.y }; for (const q of w) { l += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return l || Math.hypot(z.x - a.x, z.y - a.y); }
function gehen(b: Buehne, z: { x: number; y: number }) { weg = b.motor.weg(ort.x, ort.y, z.x, z.y); if (!weg.length) weg = [{ x: z.x, z: z.y }]; }
const b = seite({ shots: {
    totale: { ab: 0, dauer: 6, kamera: [[0, 0.2, 0.75, 17], [6, 0.55, 0.6, 12]], inhalt: "Überblick: Senke bei Lehmfurt, Held an der Schwarzeisenader" },
    abbau: { ab: 2, dauer: 6, kamera: [[0, 0.95, 0.18, 4.6], [6, 0.6, 0.22, 4.0]], inhalt: "Held halbnah: Hiebe mit der legendären Spitzhacke, Splitter" },
    riss: { ab: 5.8, dauer: 4.5, kamera: [[0, 0.4, 0.3, 3.2], [4.5, 0.65, 0.34, 3.0]], inhalt: "Riss: die Ader glüht auf (6,7 s), danach ist sie leer" },
    esse: { ab: 18.8, dauer: 5, kamera: [[0, 0.25, 1.05, 7.5], [5, 0.5, 0.9, 5.5]], inhalt: "in der Schmiede ohne Dach: Barren an der glühenden Esse (ab 19,4 s)" },
    amboss: { ab: 24.4, dauer: 4.6, kamera: [[0, 0.65, 0.85, 5], [4.6, 0.4, 0.7, 3.8]], inhalt: "Höhepunkt: Hammer am Amboss, die Glut (26,5 s), der Eiddolch ist fertig" } }, dauer: 29, fahrt: [[0,0.5,0.6,10],[9,0.9,0.5,8],[13,0.5,0.75,11],[19,0.2,0.95,9],[29,0.6,0.9,8]], x: ADER.x, z: ADER.y, gieren: 0.5, neigen: 0.75, abstand: 11,
  aufbauen(b) { held = b.held({ g: "mann", frisur: "knoten", bart: "lang", haar: "dunkelbraun", haut: "oliv" }, ["ruestung.brust.plattenpanzer.episch", "ruestung.beine.plattenpanzer.episch"], "schwert");
    ort.x = ADER.x + 3; ort.y = ADER.y; berg = new BergWelt({ motor: b.motor, ort, figur: held }); werk = new HandwerkWelt({ motor: b.motor, ort, figur: held });
    const s = berg.stelle(ADER.x, ADER.y); start = s ? { x: s.x, y: s.y } : { x: ADER.x + 1, y: ADER.y }; this.zuruecksetzen(b); },
  zuruecksetzen(b) { adern([]); berg_({ tat: "stop", id: ADER.id }); hand({ tat: "stop" }); ort.x = start.x; ort.y = start.y; weg = []; plan = ablauf(b); naechster = 0;
    held.blick(ADER.x - ort.x, ADER.y - ort.y); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return; berg.schritt(dt);
    while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    let laeuft = false; if (weg.length) { const z = weg[0], dx = z.x - ort.x, dz = z.z - ort.y, d = Math.hypot(dx, dz), s = GEHEN_TEMPO * dt; laeuft = true; held.blick(dx, dz);
      if (d <= s) { ort.x = z.x; ort.y = z.z; weg.shift(); } else { ort.x += dx / d * s; ort.y += dz / d * s; } }
    if (laeuft) held.setze("laufen"); else if (!werk.aktiv && !berg.aktiv) held.setze("ruhe");
    b.stelle(held, ort.x, ort.y); b.blick = { x: ort.x, z: ort.y }; } });
void b;
