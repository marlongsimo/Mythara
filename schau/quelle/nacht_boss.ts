/* Bosskampf (Hochkant, mit Oberfläche), ?boss=<Typ> (Standard frostwitwe; z. B. sandmutter, federmutter, grauer_hauptmann): Held in Steinvogt-Rüstung mit Eidzweihänder, Eisfeld und Frostnova (Ansagen des Boss-Baukastens), sie fällt, Beute leuchtet. Kein Etappe-1-Inhalt; abgeleitet von etappe1_werbung. Shot: boss */
/* TikTok-Werbung (Etappe 1, ab 14.12.): echtes Spielbild MIT Oberfläche (?ui=1: Trefferzahlen, Lebensbalken, Ansagefelder), Kameras für Hochkant (Aktion mittig).
   Shots (?shot=…):  boss  – Sandfürst im Lager der Karawanenräuber: Sandsturm-Feld, Ausweichen, Spezialangriff Wirbelwind, der Boss fällt, Beute leuchtet, der Held hebt sie auf
                     beute – Kill, seltene Beute leuchtet, aufheben, anlegen (Wechsel in die neue Rüstung mit Wüstenwind), Held posiert
   Etappe-1-Inhalte nur lokal in der Schau (kein Server): nicht vor dem 14.12. veröffentlichen. Keine Zahlen/Wahrscheinlichkeiten im Bild außer den Trefferzahlen der Kampfanzeige. */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { gegner, gegnerHoehe, ansageZeigen, splat, Balken, zahl } from "./kampf";
import { Teilchen, stimmung, kamerafahrt, type KPunkt } from "./film";
import { SpezialFx3D } from "../../realtime/client/src/welt3d/spezialfx";
import { BOSSE } from "../../realtime/shared/bosse";
import { ansageFelder } from "../../realtime/shared/boss";
import { INSTANZEN } from "../../realtime/shared/bosse";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const SHOT = "boss", BOSS_ = true;
const TYP = new URLSearchParams(location.search).get("boss") || "frostwitwe", ORT = INSTANZEN.find((i) => i.gegner && i.gegner[0] && i.gegner[0].art === TYP)!.gegner[0], B = { x: ORT.x, y: ORT.y }, AN = BOSSE[TYP].phasen[0].ansagen!, A = AN[0], A2 = AN[1] || AN[0], HB = gegnerHoehe(TYP);
const H1 = { x: B.x - 0.3, y: B.y + 2.2 }, SEITE = { x: B.x + 3.0, y: B.y + 3.4 }, LOOT = { x: B.x + 0.4, y: B.y + 1.4 };
const ALT: string[] = [], NEU = ["kopf.helm.steinvogt", "ruestung.brust.steinvogt", "ruestung.beine.steinvogt", "waffe.eidzweihaender.mythisch"];
let alt: Figur, neu: Figur, boss: Figur, T: Teilchen, fx: SpezialFx3D, bb: Balken, hb: Balken, strahl: THREE.Group, bild: THREE.Sprite, bereit = false, ort = { ...H1 }, ziel = { ...H1 }, plan: { t: number; tun: () => void }[] = [], n = 0, lp = 1, hlp = 1, kampf = 0, tot = false, lootAn = false, gewechselt = false;
const DUMMY: number[][] = [[0, 0.3, 0.3, 8]];
const P = (b: Buehne, x: number, y: number, z: number) => new THREE.Vector3(x, b.motor.hoehe(x, z) + y, z);
const held = () => (gewechselt ? neu : alt), wo = (w: "h" | "b") => () => (w === "h" ? { x: ort.x, z: ort.y, h: 2.0 } : { x: B.x, z: B.y, h: HB });
const b = seite({ x: B.x, z: B.y + 2, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: 26,
  shots: { boss: { ab: 0, dauer: 26, kamera: DUMMY, zeitlupe: [12.4, 14.0, 0.3], inhalt: "Frostwitwe: Eisfeld, Frostnova, sie fällt, Beute (mit Oberfläche, Hochkant)" } },
  async aufbauen(b) { T = new Teilchen(b); fx = new SpezialFx3D(b.motor.szene, (x, z) => b.motor.hoehe(x, z)); bb = new Balken(true); hb = new Balken(false);
    alt = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, BOSS_ ? NEU : ALT, "schwert");
    neu = BOSS_ ? alt : b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, NEU, "schwert");
    boss = gegner(b, TYP); stimmung(b, "dramatisch");
    strahl = new THREE.Group(); const sm = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 6, 20, 1, true), sm); cyl.position.y = 3; strahl.add(cyl); const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.75, 32), sm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; strahl.add(ring); strahl.visible = false; b.motor.szene.add(strahl);
    bild = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.TextureLoader().load("../img/objekte3d/ausruestung/bilder/sternenszepter.webp"), transparent: true })); bild.scale.setScalar(0.8); bild.visible = false; b.motor.szene.add(bild);
    b.film = kamerafahrt(b, kameras(b)); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { n = 0; lp = BOSS_ ? 0.62 : 0.45; hlp = 0.8; kampf = 0; tot = false; lootAn = false; gewechselt = false; ort = { ...H1 }; ziel = { ...H1 }; strahl.visible = false; bild.visible = false; boss.sichtbar(true); boss.setze("ruhe"); alt.sichtbar(true); neu.sichtbar(!BOSS_ ? false : true); if (BOSS_) alt.sichtbar(true); fx?.alleWeg(); T?.alleWeg(); plan = ablauf(b); },
  schritt(b, dt, t) { if (!bereit) return; fx.schritt(dt); T.schritt(dt); const h = held();
    { const dx = ziel.x - ort.x, dy = ziel.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 1.8 * dt; if (d > 0.03) { h.blick(dx, dy); h.setze("rennen"); if (d <= w) ort = { ...ziel }; else { ort.x += dx / d * w; ort.y += dy / d * w; } } else { h.setze("ruhe"); if (!lootAn || tot === false) h.blick(B.x - ort.x, B.y - ort.y); } }
    for (const f of [alt, neu]) b.stelle(f, ort.x, ort.y); b.stelle(boss, B.x, B.y); if (!tot) boss.blick(ort.x - B.x, ort.y - B.y); b.blick = { x: (ort.x + B.x) / 2, z: (ort.y + B.y) / 2 };
    if (strahl.visible) { strahl.position.set(LOOT.x, b.motor.hoehe(LOOT.x, LOOT.y), LOOT.y); (strahl.children[0].material as THREE.MeshBasicMaterial).opacity = 0.28 + 0.1 * Math.sin(t * 6); bild.position.set(LOOT.x, b.motor.hoehe(LOOT.x, LOOT.y) + 1.1 + 0.12 * Math.sin(t * 3), LOOT.y); bild.material.rotation = 0; }
    kampf = Math.max(0, kampf - dt); bb.zeigen(b, B.x, B.y, HB, lp, kampf > 0 && !tot); hb.zeigen(b, ort.x, ort.y, 2.0, hlp, kampf > 0);
    while (b.laeuft && n < plan.length && t >= plan[n].t) plan[n++].tun(); } });
function kameras(b: Buehne): KPunkt[][] { const Mx = (H1.x + B.x) / 2, My = (H1.y + B.y) / 2;
  if (BOSS_) return [
    [{ t: 0, pos: [H1.x + 1.6, 4.4, H1.y + 5.4], ziel: [Mx, 0.6, My], fov: 54 }, { t: 3.0, pos: [H1.x + 1.0, 3.8, H1.y + 4.6], ziel: [Mx, 0.7, My], fov: 52 }],
    [{ t: 3.0, pos: [H1.x + 2.4, 1.0, H1.y + 1.6], ziel: [H1.x - 0.2, 1.3, H1.y - 0.4], fov: 52 }, { t: 5.2, pos: [H1.x + 1.8, 1.4, H1.y + 2.6], ziel: [Mx, 1.3, My], fov: 54 }],
    [{ t: 5.2, pos: [H1.x - 1.6, 4.2, H1.y + 5.2], ziel: [Mx, 0.6, My], fov: 54 }, { t: 8.0, pos: [H1.x - 1.2, 3.6, H1.y + 4.4], ziel: [Mx, 0.8, My], fov: 52 }],
    [{ t: 8.0, pos: [B.x + 3.4, 1.3, B.y - 3.2], ziel: [B.x, 1.3, B.y], fov: 56 }, { t: 10.5, pos: [B.x + 2.2, 1.6, B.y - 2.4], ziel: [B.x, 1.1, B.y], fov: 56 }],
    [{ t: 10.5, pos: [H1.x + 2.0, 4.0, H1.y + 5.0], ziel: [Mx, 0.7, My], fov: 54 }, { t: 12.4, pos: [H1.x + 1.4, 3.4, H1.y + 4.2], ziel: [Mx, 0.8, My], fov: 52 }],
    [{ t: 12.4, pos: [B.x + 3.4, 1.3, B.y - 3.2], ziel: [B.x, 1.3, B.y], fov: 56 }, { t: 14.8, pos: [B.x - 3.4, 1.8, B.y - 2.8], ziel: [B.x, 0.9, B.y], fov: 56 }],
    [{ t: 14.8, pos: [LOOT.x + 0.6, 4.6, LOOT.y + 3.2], ziel: [LOOT.x, 0.8, LOOT.y - 0.2], fov: 52 }, { t: 26, pos: [LOOT.x + 0.2, 3.2, LOOT.y + 3.6], ziel: [LOOT.x, 1.2, LOOT.y - 0.2], fov: 50 }]];
  return [
    [{ t: 0, pos: [H1.x + 1.4, 3.8, H1.y + 5.0], ziel: [Mx, 0.7, My], fov: 54 }, { t: 3.4, pos: [H1.x + 0.8, 3.2, H1.y + 4.2], ziel: [Mx, 0.8, My], fov: 52 }],
    [{ t: 3.4, pos: [B.x + 2.8, 1.1, B.y - 3.0], ziel: [B.x, 1.2, B.y], fov: 56 }, { t: 5.6, pos: [B.x - 2.8, 1.6, B.y - 2.6], ziel: [B.x, 0.9, B.y], fov: 56 }],
    [{ t: 5.6, pos: [LOOT.x + 0.5, 4.4, LOOT.y + 3.4], ziel: [LOOT.x, 0.8, LOOT.y - 0.4], fov: 52 }, { t: 9.2, pos: [LOOT.x + 0.3, 3.4, LOOT.y + 3.0], ziel: [LOOT.x, 0.9, LOOT.y - 0.2], fov: 50 }],
    [{ t: 9.2, pos: [H1.x + 1.0, 1.7, H1.y + 3.4], ziel: [H1.x, 1.2, H1.y], fov: 44 }, { t: 12.0, pos: [H1.x - 1.2, 1.5, H1.y + 2.6], ziel: [H1.x, 1.3, H1.y], fov: 40 }],
    [{ t: 12.0, pos: [H1.x - 2.6, 1.3, H1.y + 1.8], ziel: [H1.x, 1.3, H1.y], fov: 40 }, { t: 15.5, pos: [H1.x + 2.4, 1.6, H1.y + 2.4], ziel: [H1.x, 1.3, H1.y], fov: 42 }]]; }
function ablauf(b: Buehne): { t: number; tun: () => void }[] { const p: { t: number; tun: () => void }[] = [], m = b.motor;
  const bew = (f: Figur, a: string) => (f as unknown as { bewegungEinmal?: (n: string) => void }).bewegungEinmal?.(a);
  const feld = (zx: number, zy: number, W = A) => { ansageZeigen(b, ansageFelder(W, B.x, B.y, zx, zy) as [number, number][], 1.5); };
  const treffer = (n: number) => { splat(b, "boss", wo("b"), n); kampf = 4; lp = Math.max(0.04, lp - n / 300); T.funken(new THREE.Vector3(B.x, m.hoehe(B.x, B.y) + 1.3, B.y), 18); };
  const loot = () => { lootAn = true; strahl.visible = true; bild.visible = true; T.glanz(new THREE.Vector3(LOOT.x, m.hoehe(LOOT.x, LOOT.y) + 0.6, LOOT.y), 0xffd27a, 1.8); b.marke("beute"); };
  if (BOSS_) {
    p.push({ t: 0.05, tun: () => { kampf = 4; bew(boss, A.bewegung || "angriff"); feld(ort.x, ort.y); } });
    p.push({ t: 0.5, tun: () => { ziel = { ...SEITE }; } });
    p.push({ t: 1.1, tun: () => { splat(b, "held", wo("h"), 0); } });
    p.push({ t: 2.0, tun: () => { ziel = { ...H1 }; } });
    p.push({ t: 2.4, tun: () => { held().angriff(); b.spaeter(() => treffer(41), 0.3); } });
    p.push({ t: 3.2, tun: () => { held().angriff(); b.spaeter(() => treffer(64), 0.3); } });
    p.push({ t: 3.9, tun: () => { bew(boss, A2.bewegung || "angriff"); feld(B.x, B.y, A2); } });
    p.push({ t: 4.4, tun: () => { held().angriff(); b.spaeter(() => treffer(71), 0.3); } });
    p.push({ t: 5.4, tun: () => { bew(boss, A.bewegung || "angriff"); feld(ort.x, ort.y); ziel = { ...SEITE }; } });
    p.push({ t: 6.6, tun: () => { ziel = { ...H1 }; } });
    p.push({ t: 7.0, tun: () => { held().angriff(); b.spaeter(() => { treffer(52); splat(b, "held", wo("h"), 9); hlp = 0.55; }, 0.3); } });
    p.push({ t: 8.4, tun: () => { bew(boss, A2.bewegung || "angriff"); feld(B.x, B.y, A2); ziel = { x: B.x + 4.2, y: B.y + 3.6 }; } });
    p.push({ t: 10.2, tun: () => { ziel = { ...H1 }; } });
    p.push({ t: 10.6, tun: () => { held().angriff(); b.spaeter(() => treffer(83), 0.3); } });
    p.push({ t: 11.4, tun: () => { held().angriff(); b.spaeter(() => treffer(77), 0.3); } });
    p.push({ t: 12.4, tun: () => { held().angriff(); b.spaeter(() => { treffer(119); lp = 0; tot = true; boss.sterben(); b.marke("faellt"); }, 0.3); } });
    p.push({ t: 15.0, tun: loot });
    p.push({ t: 16.0, tun: () => { ziel = { x: LOOT.x, y: LOOT.y + 0.5 }; } });
    p.push({ t: 17.4, tun: () => { strahl.visible = false; bild.visible = false; lootAn = false; T.glanz(new THREE.Vector3(ort.x, m.hoehe(ort.x, ort.y) + 1.4, ort.y), 0xfff1c4, 2.4); T.funken(new THREE.Vector3(ort.x, m.hoehe(ort.x, ort.y) + 1.6, ort.y), 30); } });
  } else {
    p.push({ t: 0.05, tun: () => { kampf = 4; bew(boss, "angriff"); } });
    p.push({ t: 0.6, tun: () => { held().angriff(); b.spaeter(() => treffer(24), 0.3); } });
    p.push({ t: 1.8, tun: () => { bew(boss, "angriff"); b.spaeter(() => splat(b, "held", wo("h"), 7), 0.4); } });
    p.push({ t: 2.4, tun: () => { held().angriff(); b.spaeter(() => treffer(31), 0.3); } });
    p.push({ t: 3.4, tun: () => { held().angriff(); b.spaeter(() => { treffer(38); lp = 0; tot = true; boss.sterben(); b.marke("faellt"); }, 0.3); } });
    p.push({ t: 5.6, tun: loot });
    p.push({ t: 6.4, tun: () => { ziel = { x: LOOT.x, y: LOOT.y + 0.5 }; } });
    p.push({ t: 7.8, tun: () => { strahl.visible = false; bild.visible = false; lootAn = false; T.glanz(new THREE.Vector3(ort.x, m.hoehe(ort.x, ort.y) + 1.4, ort.y), 0xfff1c4, 2.2); } });
    p.push({ t: 9.2, tun: () => { gewechselt = true; alt.sichtbar(false); neu.sichtbar(true); b.marke("anlegen"); T.glanz(new THREE.Vector3(ort.x, m.hoehe(ort.x, ort.y) + 1.2, ort.y), 0xffffff, 3.2); T.funken(new THREE.Vector3(ort.x, m.hoehe(ort.x, ort.y) + 1.3, ort.y), 40); ziel = { x: ort.x, y: ort.y }; } });
    p.push({ t: 10.0, tun: () => { neu.blick(0.3, 1); } });
  }
  return p; }
void b;
