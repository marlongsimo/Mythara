/* Szene: Angeln am Steg des Schilfsees (Werbevideo A), Abendlicht. Echte Angel-Logik des Spiels (fischen3d.ts / sammeln3d.ts: Rute als Waffenteil,
   Bewegungen angeln / angeln_warten / angeln_einholen, Wellenkreise der Fangstellen, XP-Anzeige berufDrop) – die Nachrichten des Servers
   (start, stroemung, fang) spielt die Szene im Takt nach. Dazu Aufstieg mit dem Banner des Spiels. Kamera geführt: filmische Shots und Spielansicht gemischt. */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { stimmung, kamerafahrt, kreis, type KPunkt } from "./film";
import { FischWelt } from "../../realtime/client/src/welt3d/fischen3d";
import { stufenBanner, BERUF_ZEICHEN, BERUF_NAME } from "../../realtime/client/src/skills";
import { FISCHE, BERUF_FISCHEN, fangstelle } from "../../realtime/shared/fischen";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const Q = new URLSearchParams(location.search), STELLE = fangstelle(Q.get("stelle") || "schilfsee_steg_1")!, F = FISCHE[(Q.get("fisch") || "muehlbarsch") as keyof typeof FISCHE], STUFE = Number(Q.get("stufe") || 20);
let held: Figur, fisch: FischWelt, ort = { x: 0, y: 0 }, steh = { x: 0, y: 0 }, start = { x: 0, y: 0 }, plan: { t: number; tun: () => void }[] = [], naechster = 0;
const senden = (detail: Record<string, unknown>) => dispatchEvent(new CustomEvent("ez-fisch", { detail: { t: "fisch", ...detail } }));
function ablauf(b: Buehne) { const p: { t: number; tun: () => void }[] = [], id = STELLE.id;
  p.push({ t: 3.6, tun: () => { b.marke("auswerfen"); senden({ tat: "start", id, werkzeug: "angelrute" }); } });
  for (const [t, aufstieg] of [[9.2, 0], [15.4, 0], [20.6, STUFE]] as [number, number][]) {
    p.push({ t: t - 1.3, tun: () => senden({ tat: "stroemung", id, ms: 1200 }) });
    p.push({ t, tun: () => { b.marke("fang"); senden({ tat: "fang", id, name: F.name, xp: F.xp, n: 1, stroemung: true, ...(aufstieg ? { aufstieg } : {}) });
      if (aufstieg) { b.marke("aufstieg"); stufenBanner(`Du hast ${BERUF_NAME[BERUF_FISCHEN] || "Fischen"} Stufe ${aufstieg} erreicht!`, BERUF_ZEICHEN[BERUF_FISCHEN] || ""); } } }); }
  p.push({ t: 24.5, tun: () => senden({ tat: "stop", id }) }); p.push({ t: 26, tun: () => { naechster = Infinity; b.spaeter(() => b.zuruecksetzen(), 0); } }); return p; }  /* Schleife: erst im nächsten Bild zurück (sonst läuft die Liste in diesem Bild endlos) */
/* Höhe des Stegs (Leitstelle 4.12.: die Anglerin stand bis zur Hüfte im Steg): Treffer eines Strahls von oben auf die Welt-Modelle, die Figuren zählen nicht.
   Der Boden des Stegs ist die häufigste Trefferhöhe um den Angelplatz (das Geländer ist schmal); unterwegs gilt ein Treffer nahe dieser Höhe, sonst das Gelände. */
const stegCache = new Map<string, number>(), strahl = new THREE.Raycaster(); let stegBoden: number | null = null;
function treffer(b: Buehne, x: number, z: number): number[] { const m = b.motor, boden = m.hoehe(x, z); strahl.set(new THREE.Vector3(x, boden + 4, z), new THREE.Vector3(0, -1, 0)); strahl.far = 6; strahl.camera = m.kamera;
  const fig = new Set<THREE.Object3D>(); for (const f of b.figuren) { const g = (f as unknown as { bild?: { gruppe: THREE.Object3D } }).bild?.gruppe; if (g) g.traverse((o) => fig.add(o)); }
  return strahl.intersectObjects(m.szene.children, true).filter((t) => !fig.has(t.object) && !(t.object as unknown as THREE.Sprite).isSprite && t.object.visible).map((t) => t.point.y); }
function stegHoehe(b: Buehne, x: number, z: number): number { const m = b.motor, boden = m.hoehe(x, z);
  if (stegBoden === null) { const hs: number[] = []; for (let dx = -0.6; dx <= 0.61; dx += 0.3) for (let dz = -0.6; dz <= 0.61; dz += 0.3) hs.push(...treffer(b, steh.x + dx, steh.y + dz).filter((y) => y > m.hoehe(steh.x, steh.y) + 0.15));
    const zahl = new Map<number, number>(); for (const y of hs) { const k = Math.round(y * 20) / 20; zahl.set(k, (zahl.get(k) || 0) + 1); } stegBoden = [...zahl.entries()].sort((a, c) => c[1] - a[1])[0]?.[0] ?? boden; }
  const k = Math.round(x * 4) + ":" + Math.round(z * 4); let h = stegCache.get(k);
  if (h === undefined) { const nah = treffer(b, x, z).filter((y) => Math.abs(y - stegBoden!) < 0.3); h = nah.length ? stegBoden! : boden; stegCache.set(k, h); } return Math.max(h, boden); }
const b = seite({ x: STELLE.x, z: STELLE.y, gieren: 0.6, neigen: 0.4, abstand: 9, dauer: 25,
  aufbauen(b) { held = b.held({ g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "orange", haut: "hell" }, ["ruestung.brust.waldlaeufer", "ruestung.beine.waldlaeufer"], "schwert");
    ort = { x: STELLE.x - 3, y: STELLE.y }; fisch = new FischWelt({ motor: b.motor, ort, figur: held }); dispatchEvent(new CustomEvent("ez-fanggruende", { detail: [] }));
    const s = fisch.stelle(STELLE.x, STELLE.y); steh = s ? { x: s.x, y: s.y } : { x: STELLE.x - 1.5, y: STELLE.y };
    const dx = steh.x - STELLE.x, dy = steh.y - STELLE.y, d = Math.hypot(dx, dy) || 1; start = { x: steh.x + dx / d * 4.5, y: steh.y + dy / d * 4.5 };
    stimmung(b, "abend"); b.film = filmKamera(b, dx / d, dy / d); this.zuruecksetzen(b); },
  zuruecksetzen(b) { senden({ tat: "stop", id: STELLE.id }); plan = ablauf(b); naechster = 0; ort.x = start.x; ort.y = start.y; held.setze("ruhe"); },
  schritt(b, dt, t) { if (!held) return; fisch.schritt(dt);
    while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    if (b.laeuft && t > 0.3) { const dx = steh.x - ort.x, dy = steh.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * dt; if (d > 0.02) { held.blick(dx, dy); held.setze("laufen"); if (d <= w) { ort.x = steh.x; ort.y = steh.y; } else { ort.x += dx / d * w; ort.y += dy / d * w; } } else if (t < 3.6) { held.setze("ruhe"); held.blick(STELLE.x - ort.x, STELLE.y - ort.y); } }
    const v = fisch.versatz(), x = ort.x + v.x, z = ort.y + v.y; held.stelle(x, stegHoehe(b, x, z), z);   /* auf den Brettern des Stegs, nicht im Gelände darunter (Leitstelle 4.12.) */ b.blick = { x: (ort.x + STELLE.x) / 2, z: (ort.y + STELLE.y) / 2 }; } });
/* Kamera: (ux, uy) zeigt vom Wasser zur Anglerin */
function filmKamera(b: Buehne, ux: number, uy: number) { const W = STELLE, S = steh, qx = -uy, qy = ux, m = { x: (S.x + W.x) / 2, y: (S.y + W.y) / 2 };
  const P = (x: number, y: number, h: number): [number, number, number] => [x, h, y];
  const shots: KPunkt[][] = [
    [{ t: 0, pos: P(W.x - ux * 6 + qx * 5, W.y - uy * 6 + qy * 5, 0.6), ziel: P(S.x, S.y, 1.2), fov: 38 }, { t: 3.6, pos: P(W.x - ux * 3.5 + qx * 3.2, W.y - uy * 3.5 + qy * 3.2, 0.45), ziel: P(S.x, S.y, 1.3), fov: 36 }],   /* tief über dem Wasser auf den Steg */
    [{ t: 3.6, pos: P(S.x + ux * 2.0 + qx * 0.4, S.y + uy * 2.0 + qy * 0.4, 2.6), ziel: P(W.x, W.y, 0.2), fov: 40 }, { t: 7.2, pos: P(S.x + ux * 2.4 + qx * 0.6, S.y + uy * 2.4 + qy * 0.6, 2.9), ziel: P(W.x, W.y, 0.1), fov: 38 }],   /* über die Schulter: Auswerfen, Wellenkreise */
    [{ t: 7.2, pos: P(m.x + ux * 5 + qx * 4, m.y + uy * 5 + qy * 4, 5.5), ziel: P(m.x, m.y, 0.6), fov: 42 }, { t: 12, pos: P(m.x + ux * 4 - qx * 4.5, m.y + uy * 4 - qy * 4.5, 5), ziel: P(m.x, m.y, 0.6), fov: 42 }],   /* Spielansicht: Strömung, Fang, XP */
    kreis(12, 17, S.x, S.y, Math.atan2(-ux, -uy) - 0.7, Math.atan2(-ux, -uy) + 0.5, 3.4, 1.6, 1.3, 34, 6),                                                                    /* Nahaufnahme, Kreisfahrt um die Anglerin */
    [{ t: 17, pos: P(W.x - ux * 2.2 - qx * 1.2, W.y - uy * 2.2 - qy * 1.2, 0.35), ziel: P(S.x, S.y, 1.4), fov: 34 }, { t: 21, pos: P(W.x - ux * 2.6 - qx * 0.6, W.y - uy * 2.6 - qy * 0.6, 0.5), ziel: P(S.x, S.y, 1.5), fov: 32 }],   /* vom Wasser aus: der dritte Fang, Aufstieg */
    [{ t: 21, pos: P(S.x + ux * 2 + qx * 2, S.y + uy * 2 + qy * 2, 2), ziel: P(W.x, W.y, 0.8), fov: 40 }, { t: 25, pos: P(S.x + ux * 9 + qx * 6, S.y + uy * 9 + qy * 6, 9), ziel: P(W.x - ux * 6, W.y - uy * 6, 0), fov: 44 }] ];   /* Kran über den See im Abendlicht */
  return kamerafahrt(b, shots); }
void b; void THREE;
