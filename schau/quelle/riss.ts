/* Filmsequenz „Der Riss“ (Werbevideo / Trailer, Nutzer 3.12.): Nacht in Weidenhain, der Held geht zum Bindestein im Steinring und legt die Hände auf,
   die Kristalle des Steins leuchten auf, Lichtsäule des Spiels (Held3D.teleport) – Weißblende – Morgengrauen in der Steppe der Glutsande: die Säule vergeht,
   er sieht sich um, die Kamera hebt sich über die fremde Gegend. Ohne Einblendungen (?ui=1 zeigt sie). Shots einzeln mit ?shot=… (Liste unten). */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { Teilchen, stimmung, kamerafahrt, kreis, blende, vorladen, ohneEinblendungen, weich2, type KPunkt } from "./film";
import { STATIONEN } from "../../realtime/shared/handwerk";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

ohneEinblendungen();
const ST = STATIONEN.bindestein, START = { x: ST.x + 5, y: ST.y - 3 }, STEH = { x: ST.x + 0.95, y: ST.y + 0.55 }, G = { x: 6760, y: 7060 }, SPRUNG = 18.2, DAUER = 34;
let bereit = false, held: Figur, T: Teilchen, ort = { ...START }, weiss: HTMLDivElement, glut: THREE.PointLight, kern: THREE.Sprite, saeule: THREE.Mesh, drueben = false, tele = false, an = false;
const DUMMY: number[][] = [[0, 0, 0.4, 10]];
const b = seite({ x: ST.x, z: ST.y, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: DAUER,
  shots: {
    nacht: { ab: 0, dauer: 6, kamera: DUMMY, inhalt: "Totale: Weidenhain bei Nacht, langsame Fahrt auf den Steinring zu" },
    gang: { ab: 6, dauer: 5, kamera: DUMMY, inhalt: "Halbnah: der Held geht zum Bindestein" },
    haende: { ab: 11, dauer: 4, kamera: DUMMY, inhalt: "Nah: er legt die Hände auf, die Kristalle leuchten auf" },
    saeule: { ab: 15, dauer: 3.6, kamera: DUMMY, inhalt: "Untersicht: Lichtsäule, Weißblende" },
    ankunft: { ab: 18.4, dauer: 5.6, kamera: DUMMY, inhalt: "Morgengrauen in der Glutsande-Steppe: die Säule vergeht, er sieht sich um" },
    weite: { ab: 24, dauer: 10, kamera: DUMMY, inhalt: "Kran über die fremde Gegend" } },
  async aufbauen(b) { held = b.held({ g: "mann", frisur: "langzopf", bart: "kurz", haar: "schwarz", haut: "mittel" }, ["ruestung.brust.frostmagier", "ruestung.beine.frostmagier", "waffe.stab.hirte"], "stab");
    const m = b.motor; T = new Teilchen(b); weiss = blende();
    glut = new THREE.PointLight(0xb07cff, 0, 9, 1.6); m.szene.add(glut);
    kern = new THREE.Sprite(new THREE.SpriteMaterial({ map: weich2(), color: 0xc9a4ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.szene.add(kern);
    saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.szene.add(saeule);
    await vorladen(b, G.x, G.y); await vorladen(b, ST.x, ST.y); stimmung(b, "nacht"); b.film = kamera(b); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { ort = { ...START }; drueben = tele = an = false; stimmung(b, "nacht"); (held as unknown as { ankunft?: () => void }).ankunft?.(); held.sichtbar(true); held.setze("ruhe"); weiss.style.opacity = "0"; T?.alleWeg();
    b.blick = { x: ST.x, z: ST.y }; if (Math.hypot(b.motor.held.x - ST.x, b.motor.held.z - ST.y) > 30) b.motor.springen(ST.x, ST.y); },
  schritt(b, dt, t) { if (!bereit) return; const m = b.motor; T.schritt(dt);
    if (b.laeuft) {
      /* zum Stein gehen (6–10,5 s) */ if (t > 6 && t < 11) { const dx = STEH.x - ort.x, dy = STEH.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 0.7 * dt; if (d > 0.03) { held.blick(dx, dy); held.setze("laufen"); if (d <= w) ort = { ...STEH }; else { ort.x += dx / d * w; ort.y += dy / d * w; } } else { held.setze("ruhe"); held.blick(ST.x - ort.x, ST.y - ort.y); } }
      /* Hände auf den Stein (11 s) */ if (t >= 11 && t < 11.1) { held.blick(ST.x - ort.x, ST.y - ort.y); held.bewegungEinmal?.("werk_ofen"); b.marke("haende"); }
      /* Kristalle leuchten (11,6–18 s) */ const k = Math.max(0, Math.min(1, (t - 11.6) / 4)) * (drueben ? 0 : 1), sp = new THREE.Vector3(ST.x, m.hoehe(ST.x, ST.y) + 1.0, ST.y);
      glut.position.copy(sp); glut.intensity = 12 * k * (0.85 + 0.15 * Math.sin(t * 13)); kern.position.copy(sp); kern.material.opacity = 0.8 * k; kern.scale.setScalar(0.4 + 1.4 * k);
      if (k > 0 && Math.random() < dt * (10 + 40 * k)) T.glanz(sp.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.6) * 1.4, (Math.random() - 0.5) * 1.2)), Math.random() < 0.6 ? 0xb07cff : 0xbfe9ff, 0.35);
      /* Lichtsäule (15,4 s) */ if (t >= 15.4 && !tele) { tele = true; b.marke("teleport"); (held as unknown as { teleport?: () => number }).teleport?.(); T.funken(sp, 30); }
      /* Weißblende und Sprung */ weiss.style.opacity = String(Math.max(0, Math.min(1, 1 - Math.abs(t - SPRUNG) / 0.5)));
      if (t >= SPRUNG && !drueben) { drueben = true; b.marke("sprung"); ort = { ...G }; stimmung(b, "morgen"); m.springen(G.x, G.y); }
      /* Ankunft (18,7 s) */ if (t >= SPRUNG + 0.5 && !an) { an = true; b.marke("ankunft"); (held as unknown as { ankunft?: () => void }).ankunft?.(); held.sichtbar(true); held.blick(0.3, 1); T.staub(G.x, G.y, 10, 1); for (let n = 0; n < 3; n++) T.glanz(new THREE.Vector3(G.x, m.hoehe(G.x, G.y) + 0.6 + n * 0.7, G.y), 0xbfe9ff, 1.8); }
      { const s = (t - SPRUNG - 0.5) / 1.6; saeule.visible = s >= 0 && s < 1; if (saeule.visible) { saeule.position.set(G.x, m.hoehe(G.x, G.y) + 3.5, G.y); saeule.scale.set(1 - s * 0.85, 1, 1 - s * 0.85); (saeule.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - s); } }
      /* umsehen (20,5–24 s) */ if (an && t > 20.5 && t < 24) { const w = Math.sin((t - 20.5) / 3.5 * Math.PI * 1.5) * 1.1; held.blick(Math.sin(w + 0.3), Math.cos(w + 0.3)); } if (an && t >= 24) held.blick(0.7, -0.7); }
    b.stelle(held, ort.x, ort.y); b.blick = drueben ? { x: G.x, z: G.y } : { x: ST.x, z: ST.y }; } });
function kamera(b: Buehne) { const S = ST, H = STEH, P = (x: number, y: number, z: number) => new THREE.Vector3(x, b.motor.hoehe(x, z) + y, z);
  const vorn: KPunkt[][] = [
    [{ t: 0, pos: [S.x - 15, 7, S.y + 8], ziel: [S.x, 1.2, S.y], fov: 40 }, { t: 6, pos: [S.x - 9.5, 4, S.y + 5], ziel: [S.x, 1.2, S.y], fov: 38 }],   /* über den Dorfplatz (dort steht kein Haus) */                       /* Nacht über Weidenhain, auf den Steinring zu */
    [{ t: 6, pos: [S.x - 2.6, 1.5, S.y + 3.2], ziel: [START.x, 1.2, START.y], fov: 40 }, { t: 11, pos: [S.x - 2.0, 1.4, S.y + 2.6], ziel: [H.x, 1.2, H.y], fov: 36 }],   /* er kommt über die Wiese heran, hinter ihm der Steinring */
    [{ t: 11, pos: [(S.x + H.x) / 2 - 1.0, 1.45, (S.y + H.y) / 2 + 1.75], ziel: [(S.x + H.x) / 2, 1.15, (S.y + H.y) / 2], fov: 34 }, { t: 15, pos: [(S.x + H.x) / 2 - 0.8, 1.35, (S.y + H.y) / 2 + 1.45], ziel: [(S.x + H.x) / 2, 1.15, (S.y + H.y) / 2], fov: 30 }],   /* von der Seite: Hände auf dem Stein */          /* nah: Hände auf dem Stein, Kristalle */
    [{ t: 15, pos: [H.x + 2.6, 0.35, H.y + 2.2], ziel: [H.x, 2.2, H.y], fov: 44 }, { t: SPRUNG, pos: [H.x + 2.2, 0.3, H.y + 1.8], ziel: [H.x, 3.4, H.y], fov: 48 }] ];             /* Untersicht: Lichtsäule */
  const vf = kamerafahrt(b, vorn);
  const hinten = kamerafahrt(b, [[{ t: SPRUNG, pos: [G.x + 3.2, 1.3, G.y + 3.6], ziel: [G.x, 1.4, G.y], fov: 36 }, { t: 24, pos: [G.x + 2.4, 1.5, G.y + 2.6], ziel: [G.x, 1.5, G.y], fov: 34 }],   /* Ankunft, halbnah */
    [{ t: 24, pos: [G.x + 2.6, 4.6, G.y + 3.0], ziel: [G.x, 1.2, G.y], fov: 40 }, { t: 29, pos: [G.x - 2, 10, G.y + 7], ziel: [G.x + 6, 0.5, G.y - 6], fov: 44 }, { t: DAUER, pos: [G.x - 8, 18, G.y + 12], ziel: [G.x + 16, 0, G.y - 16], fov: 46 }]]);   /* Kran von oben (über den Akazien), dann in die Weite */   /* nach Nordosten ist die Steppe offen */   /* über die Schulter, Kran in die Weite */
  void P; void kreis; return (t: number) => (t < SPRUNG ? vf(t) : hinten(t)); }
void b;
