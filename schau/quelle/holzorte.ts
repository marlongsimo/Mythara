/* Szene „Holzfällen an verschiedenen Orten“ (Levelguide-Clips): ?art=eiche|tanne|eibe|moorweide|kernbaum|weltenbaum&x=&y=&stufe= – nächster Baum der Art bei Feld x|y. Abgeleitet von holz.ts (Szene 2: Holzfällen mit Level-Up). Echte Holzfäller-Logik des Spiels (holz3d.ts / sammeln3d.ts: Beil aus dem Rucksack, Späne, Kernschlag-Glühen,
   Stumpf) – die Nachrichten des Servers (start, hieb, stamm, kern, stop, Baumliste) spielt die Szene im echten Takt nach (HOLZ_TAKT_MS).
   Aufstieg: das Banner des Spiels (skills.ts stufenBanner) und die XP-Anzeige (berufDrop). */
import { seite, Figur } from "./kern";
import { kamerafahrt, type KPunkt } from "./film";
import { HolzWelt } from "../../realtime/client/src/welt3d/holz3d";
import { stufenBanner, BERUF_ZEICHEN, BERUF_NAME } from "../../realtime/client/src/skills";
import { HOLZ_TAKT_MS, KERN_FENSTER_MS, BAEUME, HOLZBAEUME } from "../../realtime/shared/holz";

const Q = new URLSearchParams(location.search), ART = (Q.get("art") || "eiche") as keyof typeof BAEUME, QX = Number(Q.get("x")) || 6499, QY = Number(Q.get("y")) || 6381, STUFE = Number(Q.get("stufe")) || 10;
const BAUM = HOLZBAEUME.filter((t) => t.art === ART).sort((a, c) => Math.hypot(a.x - QX, a.y - QY) - Math.hypot(c.x - QX, c.y - QY))[0], D = BAEUME[ART];
const STAMM: Record<string, string> = { eiche: "Eichenstamm", tanne: "Tannenstamm", eibe: "Eibenstamm", moorweide: "Moorweidenstamm", kernbaum: "Kernbaumstamm", weltenbaum: "Weltenbaumstamm" };
let held: Figur, holz: HolzWelt, ort = { x: 0, y: 0 }, plan: { t: number; tun: () => void }[] = [], naechster = 0;
const senden = (detail: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-holz", { detail: { t: "holz", ...detail } }));
const liste = (weg: string[]) => dispatchEvent(new CustomEvent("ez-baeume", { detail: weg.map((id) => [id, Date.now() + 60000]) }));
/* Ablauf (Sekunden ab Start): sieben Schläge im Takt, drei Stämme, einmal Kernschlag, beim dritten Stamm der Aufstieg, dann fällt die Eibe; nach 7 s wächst sie nach */
function ablauf() { const T = HOLZ_TAKT_MS / 1000, p: { t: number; tun: () => void }[] = [];
  p.push({ t: 0.6, tun: () => senden({ tat: "start", id: BAUM.id, werkzeug: "holzbeil_legendaer" }) });
  for (let i = 0; i < 7; i++) { const t = 0.6 + T * (i + 1); p.push({ t, tun: () => senden({ tat: "hieb", id: BAUM.id }) });
    if (i === 1 || i === 4) p.push({ t: t + 0.05, tun: () => senden({ tat: "stamm", id: BAUM.id, name: STAMM[ART], xp: D.xp }) });
    if (i === 3) p.push({ t: t + 0.1, tun: () => (b.marke("kernschlag"), senden({ tat: "kern", id: BAUM.id, ms: KERN_FENSTER_MS })) });
    if (i === 6) p.push({ t: t + 0.05, tun: () => { senden({ tat: "stamm", id: BAUM.id, name: STAMM[ART], xp: D.xp, aufstieg: STUFE }); b.marke("aufstieg"); stufenBanner(`Du hast ${BERUF_NAME.holzfaellerei} Stufe ${STUFE} erreicht!`, BERUF_ZEICHEN.holzfaellerei || ""); } }); }
  const ende = 0.6 + T * 7 + 0.9; p.push({ t: ende, tun: () => { b.marke("faellt"); liste([BAUM.id]); senden({ tat: "stop", id: BAUM.id, grund: "gefallen" }); } });
  p.push({ t: ende + 7, tun: () => liste([]) }); p.push({ t: ende + 8.5, tun: () => { /* Schleife: erst im nächsten Bild zurück (sonst läuft die Liste in diesem Bild endlos) */ naechster = Infinity; b.spaeter(() => b.zuruecksetzen(), 0); } }); return p; }
const b = seite({ shots: {
    totale: { ab: 0, dauer: 6, kamera: [[0, -1.0, 0.6, 17], [6, -0.55, 0.45, 12]], inhalt: "Überblick: Held geht an die Eibe, erste Schläge" },
    nah: { ab: 2, dauer: 6, kamera: [[0, -0.35, 0.16, 4.6], [6, -0.75, 0.2, 4.0]], inhalt: "Held halbnah, Beil und Späne" },
    detail: { ab: 5.6, dauer: 4.5, kamera: [[0, -1.25, 0.22, 3.4, 0.45, 0], [4.5, -1.0, 0.28, 3.0, 0.45, 0]], inhalt: "Kernschlag: die blauen Adern der Eibe glühen auf (6,7 s)" },
    aufstieg: { ab: 9.8, dauer: 6, kamera: [[0, -0.75, 0.3, 6.5], [6, -0.45, 0.42, 9]], inhalt: "Höhepunkt: Banner „Holzfällerei Stufe 30“ (11,2 s), die Eibe wird zum Stumpf (12,0 s)" },
    orbit: { ab: 1, dauer: 8, kamera: [[0, -1.7, 0.35, 8.5], [8, 0.1, 0.35, 8.5]], inhalt: "langsame Kreisfahrt um Held und Eibe" } }, dauer: 20, fahrt: [[0,-0.7,0.38,9],[6,-0.3,0.3,6.5],[11,-0.9,0.35,6],[14,-0.7,0.5,10],[20,-0.4,0.45,11]], x: BAUM.x - 1, z: BAUM.y, gieren: -0.7, neigen: 0.38, abstand: 8,
  aufbauen(b) { held = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, ["ruestung.brust.waldlaeufer.legendaer", "ruestung.beine.waldlaeufer.legendaer"], "schwert");
    ort.x = BAUM.x - 3; ort.y = BAUM.y + 0.5; holz = new HolzWelt({ motor: b.motor, ort, figur: held }); const s = holz.stelle(BAUM.x, BAUM.y); if (s) { ort.x = s.x; ort.y = s.y; } { const W = Number(Q.get("w")) || 0.6, RR = Number(Q.get("r")) || 4.6, CH = Number(Q.get("ch")) || 1.5, mx = (BAUM.x + ort.x) / 2, mz = (BAUM.y + ort.y) / 2, k: KPunkt[] = []; for (let i = 0; i <= 6; i++) { const w = W + 0.9 * i / 6; k.push({ t: i * 20 / 6, pos: [mx + Math.sin(w) * RR, CH, mz + Math.cos(w) * RR], ziel: [mx, 1.3, mz], fov: 54 }); } b.film = kamerafahrt(b, [k]); }
    this.zuruecksetzen(b); },
  zuruecksetzen() { liste([]); senden({ tat: "stop", id: BAUM.id }); plan = ablauf(); naechster = 0; held.blick(BAUM.x - ort.x, BAUM.y - ort.y); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return; holz.schritt(dt); 
    while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    const v = holz.versatz(); b.stelle(held, ort.x + v.x, ort.y + v.y); b.blick = { x: ort.x + 0.6, z: ort.y }; } });
