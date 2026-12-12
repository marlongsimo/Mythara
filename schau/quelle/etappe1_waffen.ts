/* Trailer „Die Wacht ruft“ (Etappe 1): die vier Nischenwaffen mit Spezialangriff, je ein Shot (?shot=sichel|speer|buch|bogen).
   Echte Teile: Held3D mit der Waffe (waffe.sense.mondsichel, waffe.speer.wuestenwind, waffe.buch.arkanum, waffe.bogen.eisenwacht), Spezial-Bewegung (spezial_*) und
   Spezial-Effekte des Spiels (welt3d/spezialfx.ts: Wirbelwind, Arkan-Siegel, Eisenschuss). Das Etappe-1-Gate des Servers gilt hier nicht: die Szene hat keinen Server,
   die Waffen werden nur lokal angelegt – die Live-Welt bleibt unberührt. Ohne Einblendungen (?ui=1 zeigt sie). Jeder Shot ist eigenständig, 9 s:
   0–3,6 s Nahaufnahme/Kreisfahrt um die Waffe in der Hand, 3,6–9 s der Spezialangriff (Zeitlupe um den Höhepunkt). */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { gegner } from "./kampf";
import { Teilchen, stimmung, kamerafahrt, kreis, ohneEinblendungen, type KPunkt, type Stimmung } from "./film";
import { SpezialFx3D } from "../../realtime/client/src/welt3d/spezialfx";

ohneEinblendungen();
const H = { x: 6447.5, y: 6436.5 }, Z = { x: 6447.5, y: 6439.2 }, M = { x: 6447.5, y: 6437.9 };
type W = { teile: string[]; waffe: "schwert" | "bogen" | "stab"; gegner: string; licht: Stimmung; rues: string; sonst?: string[] };
const WAFFEN: Record<string, W> = {
  sichel: { teile: ["waffe.sense.mondsichel"], waffe: "schwert", gegner: "rabenpriester_novize", licht: "nacht", rues: "rabenmoor" },
  speer: { teile: ["waffe.speer.wuestenwind"], waffe: "schwert", gegner: "karawanenraeuber_saebel", licht: "abend", rues: "goldadler" },
  buch: { teile: ["waffe.buch.arkanum"], waffe: "stab", gegner: "turmwaechter", licht: "dramatisch", rues: "magier.legendaer" },
  bogen: { teile: ["waffe.bogen.eisenwacht"], waffe: "bogen", gegner: "bandit_schlaeger", licht: "morgen", rues: "waldlaeufer.legendaer" } };
const Q = new URLSearchParams(location.search), SHOT = Q.get("shot") && WAFFEN[Q.get("shot")!] ? Q.get("shot")! : "sichel", S = WAFFEN[SHOT];
let held: Figur, ziel: Figur, T: Teilchen, fx: SpezialFx3D, bereit = false, plan: { t: number; tun: () => void }[] = [], n = 0;
const m0 = (b: Buehne, x: number, z: number) => b.motor.hoehe(x, z);
const DUMMY: number[][] = [[0, 0.3, 0.3, 8]];
const stelleH = (h = 1.0) => ({ x: H.x, z: H.y, h }), stelleZ = (h = 1.0) => ({ x: Z.x, z: Z.y, h });
const nah: Record<string, KPunkt[]> = {
  sichel: kreis(0, 3.6, H.x, H.y, 0.2, 1.9, 2.3, 1.15, 1.1, 32),
  speer: kreis(0, 3.6, H.x, H.y, 2.6, 0.6, 2.6, 0.9, 1.25, 34),
  buch: kreis(0, 3.6, H.x, H.y, -0.5, 1.2, 2.0, 1.25, 1.2, 30),
  bogen: kreis(0, 3.6, H.x, H.y, 1.3, 0.2, 2.5, 1.2, 1.2, 32) };
const spez: Record<string, KPunkt[]> = {
  sichel: [{ t: 3.6, pos: [M.x + 3.6, 0.8, M.y - 1.4], ziel: [M.x, 1.1, M.y], fov: 36 }, { t: 9, pos: [M.x + 2.8, 1.5, M.y - 0.2], ziel: [M.x, 1.1, M.y], fov: 38 }],
  speer: [{ t: 3.6, pos: [H.x + 4.2, 0.7, H.y - 1.2], ziel: [H.x, 1.0, H.y + 0.6], fov: 40 }, { t: 9, pos: [H.x + 3.0, 2.4, H.y + 2.6], ziel: [H.x, 0.9, H.y + 0.4], fov: 42 }],
  buch: [{ t: 3.6, pos: [M.x - 3.8, 1.0, M.y - 1.8], ziel: [M.x, 1.3, M.y], fov: 38 }, { t: 9, pos: [M.x - 3.0, 1.3, M.y - 1.0], ziel: [Z.x, 1.4, Z.y], fov: 36 }],
  bogen: [{ t: 3.6, pos: [H.x + 4.4, 1.3, M.y - 1.2], ziel: [M.x, 1.3, M.y], fov: 34 }, { t: 9, pos: [H.x + 3.4, 1.7, M.y + 0.8], ziel: [M.x, 1.3, M.y + 0.4], fov: 36 }] };
const b = seite({ x: M.x, z: M.y, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: 9,
  shots: { sichel: { ab: 0, dauer: 9, kamera: DUMMY, zeitlupe: [4.3, 6.4, 0.3], inhalt: "Mondsichel: Kreisfahrt, dann drei Hiebe, der letzte in Zeitlupe (Nacht)" },
    speer: { ab: 0, dauer: 9, kamera: DUMMY, zeitlupe: [4.3, 6.4, 0.3], inhalt: "Wüstenwind: Nahaufnahme, Spezialangriff Wirbelwind mit Effekt in Zeitlupe (Abendgold)" },
    buch: { ab: 0, dauer: 9, kamera: DUMMY, zeitlupe: [4.3, 6.4, 0.3], inhalt: "Arkanum: Nahaufnahme, Spezialangriff Arkan-Siegel in Zeitlupe" },
    bogen: { ab: 0, dauer: 9, kamera: DUMMY, zeitlupe: [4.3, 6.4, 0.3], inhalt: "Eisenwacht-Schildbogen: Nahaufnahme, Spezialangriff Eisenschuss in Zeitlupe (Morgen)" } },
  async aufbauen(b) { T = new Teilchen(b); fx = new SpezialFx3D(b.motor.szene, (x, z) => b.motor.hoehe(x, z));
    held = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, [`ruestung.brust.${S.rues}`, `ruestung.beine.${S.rues}`, ...S.teile], S.waffe);
    ziel = gegner(b, S.gegner); stimmung(b, S.licht);
    if (S.licht === "nacht") { const l = new THREE.PointLight(0xb8cfff, 55, 14, 1.6); l.position.set(H.x + 1.5, m0(b, H.x, H.y) + 3.2, H.y - 1.5); b.motor.szene.add(l); const l2 = new THREE.PointLight(0xffd9a0, 22, 10, 1.6); l2.position.set(Z.x - 1.5, m0(b, Z.x, Z.y) + 2.4, Z.y + 1); b.motor.szene.add(l2); } /* Mondlicht auf den Helden, Kontur vom Gegner */
    const sp = spez[SHOT], k = kamerafahrt(b, [nah[SHOT], sp]); b.film = k; bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { n = 0; held.setze("ruhe"); held.blick(0, 1); ziel.setze("ruhe"); ziel.blick(0, -1); b.stelle(held, H.x, H.y); b.stelle(ziel, Z.x, Z.y); fx?.alleWeg(); T?.alleWeg(); plan = ablauf(b); },
  schritt(b, dt, t) { if (!bereit) return; fx.schritt(dt); T.schritt(dt); b.blick = { x: M.x, z: M.y };
    while (b.laeuft && n < plan.length && t >= plan[n].t) plan[n++].tun();
    ziel.blick(H.x - Z.x, H.y - Z.y); } });
function ablauf(b: Buehne): { t: number; tun: () => void }[] { const p: { t: number; tun: () => void }[] = [], m = b.motor;
  const treffer = () => { (ziel as unknown as { bewegungEinmal?: (n: string) => void }).bewegungEinmal?.("treffer"); T.funken(new THREE.Vector3(Z.x, m.hoehe(Z.x, Z.y) + 1.1, Z.y), 22); };
  const sp = (anim: string) => (held as unknown as { spezialBewegung?: (n: string) => boolean }).spezialBewegung?.(anim);
  if (SHOT === "sichel") { for (const t of [4.0, 5.0, 5.9]) p.push({ t, tun: () => { held.angriff(); b.spaeter(treffer, 0.3); } }); }
  if (SHOT === "speer") { p.push({ t: 4.2, tun: () => { sp("spezial_speer"); } }); p.push({ t: 4.6, tun: () => { b.marke("wirbelwind"); fx.start("wirbelwind", stelleH(), stelleZ()); } }); p.push({ t: 5.0, tun: treffer }); p.push({ t: 5.8, tun: treffer }); }
  if (SHOT === "buch") { p.push({ t: 4.2, tun: () => { sp("spezial_buch"); } }); p.push({ t: 4.9, tun: () => { b.marke("arkansiegel"); fx.start("arkansiegel", stelleH(), stelleZ()); } }); p.push({ t: 5.3, tun: treffer }); }
  if (SHOT === "bogen") { p.push({ t: 4.2, tun: () => { sp("spezial_schildbogen"); } }); p.push({ t: 4.8, tun: () => { b.marke("eisenschuss"); fx.start("eisenschuss", stelleH(), stelleZ()); } }); p.push({ t: 5.3, tun: treffer }); }
  return p; }
void b;
