/* Entwickler-Tagebuch (Hochkant): Bausteine für „Ich baue allein ein MMO“. Shots (?shot=…):
   modell        – Bandit in einer Kreisfahrt: ?alt=1 das alte Modell bandit3d.glb (34.431 Dreiecke), ohne das heutige bandit_baukasten3d (1.729 Dreiecke) = Vorher/Nachher, gleiche Kamera
   boss_modell   – Grumhold in der Trollhalle als Drahtgitter, danach mit Fläche (Kreisfahrt)
   boss_bewegung – Grumhold zeigt seine Bewegungen (Hieb, Stampfen, Wurf), Kreisfahrt
   Echte Modelle und Bewegungen des Spiels, ohne Einblendungen. Kein Etappe-1-Inhalt. */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { gegner } from "./kampf";
import { stimmung, kamerafahrt, kreis, ohneEinblendungen, type KPunkt } from "./film";
import { INSTANZEN } from "../../realtime/shared/bosse";
import { Held3D } from "../../realtime/client/src/welt3d/held3d";

ohneEinblendungen();
const Q = new URLSearchParams(location.search), SHOT = ["modell", "boss_modell", "boss_bewegung"].includes(Q.get("shot") || "") ? Q.get("shot")! : "modell", BOSS_ = SHOT !== "modell";
const I = INSTANZEN.find((i) => i.id === "trollhalle")!, G = I.gegner[0], ORT = BOSS_ ? { x: G.x, y: G.y } : { x: 6447.5, y: 6436.5 };
let fig: Figur, bereit = false, plan: { t: number; tun: () => void }[] = [], n = 0; const alt = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
const DUMMY: number[][] = [[0, 0.3, 0.3, 8]];
function draht(an: boolean) { const g = (fig as unknown as { bild: { gruppe: THREE.Object3D } }).bild.gruppe;
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return;
    if (an) { if (!alt.has(m)) alt.set(m, m.material); m.material = new THREE.MeshBasicMaterial({ color: 0x8fe8ff, wireframe: true }); } else if (alt.has(m)) m.material = alt.get(m)!; }); }
const b = seite({ x: ORT.x, z: ORT.y, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: 9,
  shots: { modell: { ab: 0, dauer: 9, kamera: DUMMY, inhalt: "Tagebuch: Gegnermodell in der Kreisfahrt (Vorher/Nachher über ?grafik=scharf bzw. fluessig)" },
    boss_modell: { ab: 0, dauer: 9, kamera: DUMMY, inhalt: "Tagebuch: Grumhold als Drahtgitter, dann mit Fläche, Kreisfahrt" },
    boss_bewegung: { ab: 0, dauer: 9, kamera: DUMMY, inhalt: "Tagebuch: Grumhold zeigt Hieb, Stampfen und Wurf" } },
  async aufbauen(b) { if (!BOSS_ && Q.get("alt") === "1") { fig = new Held3D(b.motor.szene, 2.0 * 88 / 96, null, null, { datei: "bandit3d", angriff: "stich", ersatz: "gegner.bandit.v003" } as never) as unknown as Figur; b.figuren.push(fig as never); } else fig = gegner(b, BOSS_ ? "grumhold" : "bandit_dolch"); stimmung(b, BOSS_ ? "dramatisch" : "abend");
    const r = BOSS_ ? 8.5 : 3.6, y = BOSS_ ? 2.0 : 1.1, zy = BOSS_ ? 1.6 : 0.95, f = BOSS_ ? 42 : 38; const k: KPunkt[] = kreis(0, SHOT === "modell" ? 18 : 9, ORT.x, ORT.y, SHOT === "boss_bewegung" ? 0.5 : 0.2, SHOT === "boss_bewegung" ? 1.6 : 2.4, r, y, zy, f, 8);
    b.film = kamerafahrt(b, [k]); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { n = 0; fig.setze("ruhe"); b.stelle(fig, ORT.x, ORT.y); fig.blick(0.3, 1); draht(false);
    plan = []; const bew = (t: number, a: string) => plan.push({ t, tun: () => (fig as unknown as { bewegungEinmal?: (n: string) => void }).bewegungEinmal?.(a) });
    if (SHOT === "boss_modell") { plan.push({ t: 0.01, tun: () => draht(true) }); plan.push({ t: 4.4, tun: () => draht(false) }); }
    if (SHOT === "boss_bewegung") { bew(1.0, "angriff"); bew(3.4, "stampfen"); bew(5.8, "werfen"); bew(7.6, "treffer"); }
    if (SHOT === "modell") { for (const t of [2.0, 5.5]) plan.push({ t, tun: () => (fig as unknown as { angriff(): void }).angriff() }); } },
  schritt(b, dt, t) { if (!bereit) return; b.stelle(fig, ORT.x, ORT.y); b.blick = { x: ORT.x, z: ORT.y }; while (b.laeuft && n < plan.length && t >= plan[n].t) plan[n++].tun(); } });
void b;
