/* Werbe-Clip „Zeig, was du trägst“ (Mitspieler sehen die angelegte Ausrüstung, #383): fünf Helden in unterschiedlichen Rüstungen und Waffen stehen auf einer freien Wiese in den Hochlanden,
   die Kamera fährt an ihnen entlang (jeder zeigt kurz seine Waffe, Glanz), am Ende Kran über die ganze Reihe. Nur lebende Gegenstände (keine Etappe-1-Waffen). Hochkant, ohne Einblendungen. */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { Teilchen, stimmung, kamerafahrt, ohneEinblendungen, type KPunkt } from "./film";

ohneEinblendungen();
const O = { x: 7765, y: 5775 }, DX = 2.3, N = 5, T0 = 0.6, DT = 3.6;
type Held = { g: "mann" | "frau"; frisur: string; bart: string; haar: string; haut: string };
const LEUTE: { a: Held; teile: string[]; waffe: "schwert" | "bogen" | "stab" }[] = [
  { a: { g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, teile: ["kopf.helm.steinvogt", "ruestung.brust.steinvogt", "ruestung.beine.steinvogt", "waffe.eidzweihaender.mythisch"], waffe: "schwert" },
  { a: { g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "schwarz", haut: "hell" }, teile: ["kopf.helm.magier.mythisch", "ruestung.brust.magier.mythisch", "ruestung.beine.magier.mythisch", "waffe.seelenfokus"], waffe: "stab" },
  { a: { g: "frau", frisur: "knoten", bart: "ohne", haar: "dunkelbraun", haut: "oliv" }, teile: ["kopf.helm.waldlaeufer.mythisch", "ruestung.brust.waldlaeufer.mythisch", "ruestung.beine.waldlaeufer.mythisch", "waffe.mondbogen.lang.mythisch"], waffe: "bogen" },
  { a: { g: "mann", frisur: "undercut", bart: "spitzbart", haar: "schwarz", haut: "dunkel" }, teile: ["kopf.helm.plattenpanzer.mythisch", "ruestung.brust.plattenpanzer.mythisch", "ruestung.beine.plattenpanzer.mythisch", "waffe.schwert.ritter.mythisch", "schild.sternen.mythisch"], waffe: "schwert" },
  { a: { g: "mann", frisur: "undercut", bart: "ohne", haar: "dunkelbraun", haut: "braun" }, teile: ["kopf.helm.goldadler", "ruestung.brust.goldadler", "ruestung.beine.goldadler", "waffe.eiddolch.mythisch"], waffe: "schwert" } ];
let helden: Figur[] = [], Tl: Teilchen, bereit = false, plan: { t: number; tun: () => void }[] = [], n = 0;
const X = (i: number) => O.x + (i - (N - 1) / 2) * DX, DUMMY: number[][] = [[0, 0.3, 0.3, 8]];
const b = seite({ x: O.x, z: O.y, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: 28,
  shots: { parade: { ab: 0, dauer: 28, kamera: DUMMY, inhalt: "Werbe-Clip: fünf Helden in verschiedenen Rüstungen, Kamerafahrt an der Reihe entlang, Kran am Ende" } },
  async aufbauen(b) { Tl = new Teilchen(b); stimmung(b, "abend"); LEUTE.forEach((l) => helden.push(b.held({ ...l.a } as never, l.teile, l.waffe)));
    const k: KPunkt[] = []; for (let i = 0; i < N; i++) { const t = T0 + i * DT, x = X(i); k.push({ t, pos: [x + 1.1, 1.3, O.y + 3.3], ziel: [x - 0.1, 1.1, O.y], fov: 48 }); k.push({ t: t + DT - 0.9, pos: [x + 1.5, 1.3, O.y + 3.1], ziel: [x + 0.2, 1.1, O.y], fov: 46 }); }
    const kran: KPunkt[] = [{ t: 18.6, pos: [X(N - 1) + 1.5, 1.4, O.y + 3.2], ziel: [X(N - 1), 1.1, O.y], fov: 48 }, { t: 24, pos: [O.x, 2.6, O.y + 12.5], ziel: [O.x, 1.2, O.y], fov: 54 }, { t: 28, pos: [O.x - 0.8, 3.0, O.y + 13.5], ziel: [O.x, 1.2, O.y], fov: 56 }];
    b.film = kamerafahrt(b, [...k.reduce<KPunkt[][]>((a, p, i) => { if (i % 2 === 0) a.push([p]); else a[a.length - 1].push(p); return a; }, []), kran]); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { n = 0; plan = []; helden.forEach((h, i) => { b.stelle(h, X(i), O.y); h.blick(0.15, 1); h.setze("ruhe"); });
    for (let i = 0; i < N; i++) { const t = T0 + i * DT + 0.5, x = X(i); plan.push({ t, tun: () => { helden[i].angriff(); Tl.glanz(new THREE.Vector3(x, b.motor.hoehe(x, O.y) + 1.3, O.y), 0xffe9a8, 1.8); } }); } },
  schritt(b, dt, t) { if (!bereit) return; Tl.schritt(dt); b.blick = { x: O.x, z: O.y }; while (b.laeuft && n < plan.length && t >= plan[n].t) plan[n++].tun(); } });
void b;
