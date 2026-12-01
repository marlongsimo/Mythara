/* Szene 2: Holzfällen mit Level-Up. Echte Holzfäller-Logik des Spiels (holz3d.ts / sammeln3d.ts: Beil aus dem Rucksack, Späne, Kernschlag-Glühen,
   Stumpf) – die Nachrichten des Servers (start, hieb, stamm, kern, stop, Baumliste) spielt die Szene im echten Takt nach (HOLZ_TAKT_MS).
   Aufstieg: das Banner des Spiels (skills.ts stufenBanner) und die XP-Anzeige (berufDrop). */
import { seite, Figur } from "./kern";
import { HolzWelt } from "../../realtime/client/src/welt3d/holz3d";
import { stufenBanner, BERUF_ZEICHEN, BERUF_NAME } from "../../realtime/client/src/skills";
import { HOLZ_TAKT_MS, KERN_FENSTER_MS, BAEUME, holzbaum } from "../../realtime/shared/holz";

const BAUM = holzbaum(new URLSearchParams(location.search).get("baum") || "baume_am_weg_fahle_weiten_3_eibe_2")!, D = BAEUME.eibe, STUFE = 30;
let held: Figur, holz: HolzWelt, ort = { x: 0, y: 0 }, plan: { t: number; tun: () => void }[] = [], naechster = 0;
const senden = (detail: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-holz", { detail: { t: "holz", ...detail } }));
const liste = (weg: string[]) => dispatchEvent(new CustomEvent("ez-baeume", { detail: weg.map((id) => [id, Date.now() + 60000]) }));
/* Ablauf (Sekunden ab Start): sieben Schläge im Takt, drei Stämme, einmal Kernschlag, beim dritten Stamm der Aufstieg, dann fällt die Eibe; nach 7 s wächst sie nach */
function ablauf() { const T = HOLZ_TAKT_MS / 1000, p: { t: number; tun: () => void }[] = [];
  p.push({ t: 0.6, tun: () => senden({ tat: "start", id: BAUM.id, werkzeug: "holzbeil_legendaer" }) });
  for (let i = 0; i < 7; i++) { const t = 0.6 + T * (i + 1); p.push({ t, tun: () => senden({ tat: "hieb", id: BAUM.id }) });
    if (i === 1 || i === 4) p.push({ t: t + 0.05, tun: () => senden({ tat: "stamm", id: BAUM.id, name: "Eibenstamm", xp: D.xp }) });
    if (i === 3) p.push({ t: t + 0.1, tun: () => senden({ tat: "kern", id: BAUM.id, ms: KERN_FENSTER_MS }) });
    if (i === 6) p.push({ t: t + 0.05, tun: () => { senden({ tat: "stamm", id: BAUM.id, name: "Eibenstamm", xp: D.xp, aufstieg: STUFE }); stufenBanner(`Du hast ${BERUF_NAME.holzfaellerei} Stufe ${STUFE} erreicht!`, BERUF_ZEICHEN.holzfaellerei || ""); } }); }
  const ende = 0.6 + T * 7 + 0.9; p.push({ t: ende, tun: () => { liste([BAUM.id]); senden({ tat: "stop", id: BAUM.id, grund: "gefallen" }); } });
  p.push({ t: ende + 7, tun: () => liste([]) }); p.push({ t: ende + 8.5, tun: () => { /* Schleife */ b.zuruecksetzen(); } }); return p; }
const b = seite({ dauer: 20, fahrt: [[0,-0.7,0.38,9],[6,-0.3,0.3,6.5],[11,-0.9,0.35,6],[14,-0.7,0.5,10],[20,-0.4,0.45,11]], x: BAUM.x - 1, z: BAUM.y, gieren: -0.7, neigen: 0.38, abstand: 8,
  aufbauen(b) { held = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, ["ruestung.brust.waldlaeufer.legendaer", "ruestung.beine.waldlaeufer.legendaer"], "schwert");
    ort.x = BAUM.x - 3; ort.y = BAUM.y + 0.5; holz = new HolzWelt({ motor: b.motor, ort, figur: held }); const s = holz.stelle(BAUM.x, BAUM.y); if (s) { ort.x = s.x; ort.y = s.y; } this.zuruecksetzen(b); },
  zuruecksetzen() { liste([]); senden({ tat: "stop", id: BAUM.id }); plan = ablauf(); naechster = 0; held.blick(BAUM.x - ort.x, BAUM.y - ort.y); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return; holz.schritt(dt); 
    while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    const v = holz.versatz(); b.stelle(held, ort.x + v.x, ort.y + v.y); b.blick = { x: ort.x + 0.6, z: ort.y }; } });
