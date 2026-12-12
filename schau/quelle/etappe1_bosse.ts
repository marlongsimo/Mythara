/* Trailer „Die Wacht ruft“ (Etappe 1): die zwei neuen Bosse. Shots (?shot=…): sand_auftritt, sand_kampf (Sandfürst, Lager der Karawanenräuber, Glutsande),
   turm_auftritt, turm_kampf (Turmmeister am Grünen Turm). Echte Modelle (sandfuerst3d, turmmeister3d), Ansagefelder des Boss-Baukastens (shared/bosse.ts, boss.ts),
   Spezial-Effekte des Spiels (welt3d/spezialfx.ts). Der Etappe-1-Schalter gilt nur im Spiel; die Schau hat keinen Server, die Live-Welt bleibt unberührt.
   Mechanik wie im Spiel: Sandfürst – Sandsturm auf angezeigter Fläche (ausweichen); Turmmeister – wechselnder Schutz (Magie/Fern/Nah) und geladener Zauber. */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { gegner, gegnerHoehe, ansageZeigen } from "./kampf";
import { Teilchen, stimmung, kamerafahrt, ohneEinblendungen, type KPunkt, type Stimmung } from "./film";
import { SpezialFx3D } from "../../realtime/client/src/welt3d/spezialfx";
import { BOSSE } from "../../realtime/shared/bosse";
import { ansageFelder } from "../../realtime/shared/boss";
import { ETAPPE1_GEGNER } from "../../realtime/shared/etappe1_gegner";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

ohneEinblendungen();
const Q = new URLSearchParams(location.search), SHOT = ["sand_auftritt", "sand_kampf", "turm_auftritt", "turm_kampf"].includes(Q.get("shot") || "") ? Q.get("shot")! : "sand_kampf", SAND = SHOT.startsWith("sand"), KAMPF = SHOT.endsWith("kampf");
const ORT = ETAPPE1_GEGNER.find((g) => g.art === (SAND ? "sandfuerst" : "turmmeister"))!, B = { x: ORT.x, y: ORT.y };
const TYP = SAND ? "sandfuerst" : "turmmeister", A = BOSSE[TYP].phasen[0].ansagen![0], HB = gegnerHoehe(TYP), LICHT: Stimmung = SAND ? "abend" : "dramatisch";
const H0 = { x: B.x - 0.6, y: B.y + 5.2 }, H1 = { x: B.x - 0.4, y: B.y + 2.0 }, SEITE = { x: B.x + 3.4, y: B.y + 3.4 };
let held: Figur, boss: Figur, T: Teilchen, fx: SpezialFx3D, aura: THREE.Mesh, bereit = false, ort = { ...H0 }, ziel = { ...H0 }, plan: { t: number; tun: () => void }[] = [], n = 0, schutz = 0;
const DUMMY: number[][] = [[0, 0.3, 0.3, 8]];
const P = (b: Buehne, x: number, y: number, z: number) => new THREE.Vector3(x, b.motor.hoehe(x, z) + y, z);
const KAM: Record<string, KPunkt[][]> = {
  sand_auftritt: [[{ t: 0, pos: [B.x - 1.5, 0.35, B.y + 9], ziel: [B.x, 1.4, B.y], fov: 38 }, { t: 6.5, pos: [B.x + 0.6, 0.6, B.y + 4.6], ziel: [B.x, 1.8, B.y], fov: 38 }]],
  sand_kampf: [[{ t: 0, pos: [B.x + 6.5, 2.6, B.y + 8.5], ziel: [B.x, 1.2, B.y + 2], fov: 40 }, { t: 3.4, pos: [B.x + 5.2, 4.8, B.y + 7.2], ziel: [B.x, 0.2, B.y + 3.4], fov: 44 }],
    [{ t: 3.4, pos: [B.x + 4.4, 1.0, B.y + 3.2], ziel: [B.x - 0.4, 1.3, B.y + 2.6], fov: 36 }, { t: 9, pos: [B.x + 3.2, 1.5, B.y + 4.8], ziel: [B.x - 0.4, 1.3, B.y + 1.8], fov: 38 }]],
  turm_auftritt: [[{ t: 0, pos: [B.x + 1.0, 0.4, B.y + 9], ziel: [B.x, 1.5, B.y], fov: 38 }, { t: 6.5, pos: [B.x - 0.4, 0.8, B.y + 4.6], ziel: [B.x, 2.0, B.y], fov: 36 }]],
  turm_kampf: [[{ t: 0, pos: [B.x - 6.2, 2.4, B.y + 7.5], ziel: [B.x, 1.4, B.y + 1.6], fov: 40 }, { t: 4.0, pos: [B.x - 5.0, 1.6, B.y + 6.4], ziel: [B.x, 1.6, B.y + 1.2], fov: 38 }],
    [{ t: 4.0, pos: [B.x + 3.6, 1.3, B.y + 4.2], ziel: [B.x - 0.3, 1.5, B.y + 1.2], fov: 36 }, { t: 9, pos: [B.x + 2.4, 1.6, B.y + 4.0], ziel: [B.x - 0.3, 1.6, B.y + 1.4], fov: 38 }]] };
const b = seite({ x: B.x, z: B.y + 2, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: KAMPF ? 9 : 6.5,
  shots: { sand_auftritt: { ab: 0, dauer: 6.5, kamera: DUMMY, inhalt: "Sandfürst: tiefe Kamera, er richtet sich auf (Abendgold, Glutsande)" },
    sand_kampf: { ab: 0, dauer: 9, kamera: DUMMY, zeitlupe: [5.3, 7.2, 0.3], inhalt: "Sandfürst: Sandsturm-Feld, der Held weicht aus und trifft mit Wirbelwind" },
    turm_auftritt: { ab: 0, dauer: 6.5, kamera: DUMMY, inhalt: "Turmmeister: tiefe Kamera, er hebt den Stab" },
    turm_kampf: { ab: 0, dauer: 9, kamera: DUMMY, zeitlupe: [6.2, 7.6, 0.3], inhalt: "Turmmeister: wechselnder Schutz, geladener Zauber, Unterbrechen" } },
  async aufbauen(b) { T = new Teilchen(b); fx = new SpezialFx3D(b.motor.szene, (x, z) => b.motor.hoehe(x, z));
    held = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, SAND ? ["ruestung.brust.goldadler", "ruestung.beine.goldadler", "waffe.speer.wuestenwind"] : ["ruestung.brust.plattenpanzer.legendaer", "ruestung.beine.plattenpanzer.legendaer", "waffe.sense.mondsichel"], "schwert");
    boss = gegner(b, TYP); stimmung(b, LICHT);
    aura = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 8, 40), new THREE.MeshBasicMaterial({ color: 0x66aaff, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); aura.rotation.x = Math.PI / 2; aura.visible = !SAND && KAMPF; b.motor.szene.add(aura);
    b.film = kamerafahrt(b, KAM[SHOT]); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { n = 0; ort = { ...(KAMPF ? H0 : { x: B.x - 7, y: B.y + 10 }) }; ziel = { ...ort }; schutz = 0; held.setze("ruhe"); boss.setze("ruhe"); fx?.alleWeg(); T?.alleWeg(); plan = ablauf(b); },
  schritt(b, dt, t) { if (!bereit) return; fx.schritt(dt); T.schritt(dt);
    { const dx = ziel.x - ort.x, dy = ziel.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 1.7 * dt; if (d > 0.03) { held.blick(dx, dy); held.setze("rennen"); if (d <= w) ort = { ...ziel }; else { ort.x += dx / d * w; ort.y += dy / d * w; } } else { held.setze("ruhe"); held.blick(B.x - ort.x, B.y - ort.y); } }
    b.stelle(held, ort.x, ort.y); b.stelle(boss, B.x, B.y); boss.blick(ort.x - B.x, ort.y - B.y); b.blick = { x: B.x, z: B.y + 2 };
    if (aura.visible) { const k = (schutz % 3), farbe = [0x5aa0ff, 0x6ee08a, 0xff6a4a][k]; (aura.material as THREE.MeshBasicMaterial).color.setHex(farbe); aura.position.set(B.x, b.motor.hoehe(B.x, B.y) + 0.12, B.y); aura.scale.setScalar(1 + 0.05 * Math.sin(t * 5)); }
    while (b.laeuft && n < plan.length && t >= plan[n].t) plan[n++].tun(); } });
function ablauf(b: Buehne): { t: number; tun: () => void }[] { const p: { t: number; tun: () => void }[] = [], m = b.motor;
  const bew = (f: Figur, a: string) => (f as unknown as { bewegungEinmal?: (n: string) => void }).bewegungEinmal?.(a);
  const feld = (zx: number, zy: number, vorlauf: number) => { b.marke(A.name); ansageZeigen(b, ansageFelder(A, B.x, B.y, zx, zy) as [number, number][], vorlauf); };
  const funken = (y = 1.4) => T.funken(new THREE.Vector3(B.x, m.hoehe(B.x, B.y) + y, B.y), 26);
  if (!KAMPF) { p.push({ t: 0.1, tun: () => { ziel = { x: B.x - 7, y: B.y + 10 }; } }); p.push({ t: 3.2, tun: () => bew(boss, "angriff") }); return p; }
  if (SAND) {
    p.push({ t: 0.2, tun: () => { ziel = { ...H1 }; } }); p.push({ t: 1.4, tun: () => { held.angriff(); b.spaeter(() => funken(1.2), 0.3); } });
    p.push({ t: 2.2, tun: () => { bew(boss, "angriff"); } });
    p.push({ t: 2.7, tun: () => { feld(ort.x, ort.y, 2.5 * 0.6 * 1.6); const zx = ort.x, zy = ort.y; for (let i = 0; i < 5; i++) b.spaeter(() => T.staub(zx + (Math.random() - 0.5) * 2, zy + (Math.random() - 0.5) * 2, 10, 1.6), 0.6 + i * 0.5); } });
    p.push({ t: 3.2, tun: () => { ziel = { ...SEITE }; } });
    p.push({ t: 5.2, tun: () => { ziel = { x: B.x + 0.6, y: B.y + 1.7 }; } });
    p.push({ t: 5.5, tun: () => { (held as unknown as { spezialBewegung?: (n: string) => boolean }).spezialBewegung?.("spezial_speer"); } });
    p.push({ t: 5.8, tun: () => { b.marke("wirbelwind"); fx.start("wirbelwind", { x: ort.x, z: ort.y, h: 1 }, { x: B.x, z: B.y, h: HB }); } });
    p.push({ t: 6.2, tun: () => { bew(boss, "treffer"); funken(); } }); p.push({ t: 6.8, tun: () => { funken(); } });
  } else {
    p.push({ t: 0.2, tun: () => { ziel = { ...H1 }; } }); p.push({ t: 1.2, tun: () => { schutz = 1; } }); p.push({ t: 2.4, tun: () => { schutz = 2; held.angriff(); b.spaeter(() => funken(1.4), 0.3); } });
    p.push({ t: 3.3, tun: () => { bew(boss, "angriff"); b.marke("zauber"); feld(ort.x, ort.y, 3 * 0.6 * 1.6); } });
    p.push({ t: 4.0, tun: () => { ziel = { x: B.x + 1.0, y: B.y + 1.7 }; } });
    p.push({ t: 5.2, tun: () => { held.angriff(); b.spaeter(() => funken(1.4), 0.3); } });
    p.push({ t: 6.1, tun: () => { held.angriff(); b.spaeter(() => { funken(1.5); bew(boss, "treffer"); T.glanz(new THREE.Vector3(B.x, m.hoehe(B.x, B.y) + 1.8, B.y), 0xcfe6ff, 2.4); }, 0.3); } });
  }
  return p; }
void b;
