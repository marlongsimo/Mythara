/* Filmsequenz „Der Aufbruch“ (Werbevideo / Trailer, Nutzer 3.12.): Morgengrauen über Weidenhain. Der Held kommt hinter seinem Haus hervor zur Jagdtafel,
   die Jagdmeisterin Runa reicht ihm einen Auftrag (Pergament), er nimmt ihn, der Splitterfuchs springt freudig heran, beide gehen über die Brücke aus dem Dorf
   in die Weite, die Kamera hebt sich in den Morgen. Echte Modelle (Held3D, npc.runa, Jagdtafel, Splitterfuchs), echte Welt. Ohne Einblendungen. Shots mit ?shot=… */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { Teilchen, stimmung, kamerafahrt, ohneEinblendungen, type KPunkt } from "./film";
import { Npc3D, PetFigur } from "../../realtime/client/src/welt3d/npc3d";
import { gltfLader } from "../../realtime/client/src/welt3d/gltf";
import { petFolgen } from "../../realtime/shared/pets";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

ohneEinblendungen();
const START = { x: 6450.2, y: 6671.2 }, TAFEL = { x: 6447.4, y: 6679.6 }, RUNA = { x: 6448.7, y: 6679.3 }, VOR = { x: 6448.0, y: 6681.5 }, FUCHS0 = { x: 6456, y: 6684.5 }, ZIEL = { x: 6474, y: 6701 }, DAUER = 36;
let bereit = false, held: Figur, runa: Npc3D, pet: PetFigur, tafel: THREE.Group, brief: THREE.Sprite, T: Teilchen, ort = { ...START }, weg: { x: number; z: number }[] = [], i = 0;
const DUMMY: number[][] = [[0, 0, 0.4, 10]];
const b = seite({ x: VOR.x, z: VOR.y, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: DAUER,
  shots: {
    morgen: { ab: 0, dauer: 6, kamera: DUMMY, inhalt: "Totale: Morgengrauen über Weidenhain" },
    hervor: { ab: 6, dauer: 5, kamera: DUMMY, inhalt: "Halbnah: der Held kommt hinter dem Haus hervor" },
    runa: { ab: 11, dauer: 4, kamera: DUMMY, inhalt: "Runa an der Jagdtafel, der Held tritt heran" },
    auftrag: { ab: 15, dauer: 4, kamera: DUMMY, inhalt: "nah über Runas Schulter: sie reicht ihm den Auftrag" },
    fuchs: { ab: 19, dauer: 4, kamera: DUMMY, inhalt: "tief: der Splitterfuchs springt freudig heran" },
    weg: { ab: 23, dauer: 13, kamera: DUMMY, inhalt: "über die Brücke aus dem Dorf, Kran in den Morgen" } },
  async aufbauen(b) { const m = b.motor; T = new Teilchen(b);
    held = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, ["ruestung.brust.waldlaeufer.legendaer", "ruestung.beine.waldlaeufer.legendaer", "waffe.mondbogen.kurz"], "bogen");
    runa = new Npc3D("npc.runa"); m.szene.add(runa.gruppe); runa.gruppe.position.set(RUNA.x, m.hoehe(RUNA.x, RUNA.y), RUNA.y);
    tafel = new THREE.Group(); tafel.position.set(TAFEL.x, m.hoehe(TAFEL.x, TAFEL.y), TAFEL.y); tafel.rotation.y = 0; m.szene.add(tafel);
    await gltfLader().loadAsync("../img/objekte3d/wahrzeichen/jagdtafel.glb").then((q) => { const c = q.scene, bx = new THREE.Box3().setFromObject(c), h = bx.max.y - bx.min.y; c.scale.setScalar(h > 0 ? 2.2 / h : 1); c.traverse((o) => { o.castShadow = true; }); tafel.add(c); }).catch(() => {});
    brief = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.TextureLoader().load("../img/objekte3d/schriften/symbole/hinweispergament.webp"), transparent: true, opacity: 0 })); brief.scale.setScalar(0.32); m.szene.add(brief);
    pet = new PetFigur(m, "splitterfuchs", FUCHS0.x, FUCHS0.y); m.szene.add(pet.npc.gruppe);
    const w = m.weg(VOR.x, VOR.y, ZIEL.x, ZIEL.y); weg = w.length ? w : [{ x: ZIEL.x, z: ZIEL.y }];
    stimmung(b, "morgen"); b.film = kamera(b); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen() { ort = { ...START }; i = 0; pet.x = FUCHS0.x; pet.z = FUCHS0.y; held.setze("ruhe"); held.blick(0, 1); T?.alleWeg(); },
  schritt(b, dt, t) { if (!bereit) return; const m = b.motor; T.schritt(dt);
    runa.blick(t > 10 ? ort.x - RUNA.x : 0.3, t > 10 ? ort.y - RUNA.y : 1); runa.spiele("ruhe"); runa.schritt(dt);
    if (b.laeuft) {
      /* hervor und zur Tafel (6,3–13 s) */ if (t > 6.3 && t < 15) { const dx = VOR.x - ort.x, dy = VOR.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 0.6 * dt; if (d > 0.03) { held.blick(dx, dy); held.setze("laufen"); if (d <= w) ort = { ...VOR }; else { ort.x += dx / d * w; ort.y += dy / d * w; } } else { held.setze("ruhe"); held.blick(RUNA.x - ort.x, RUNA.y - ort.y); } }
      /* der Auftrag: das Pergament wandert von Runa zum Helden (15,8–16,8 s), leuchtet kurz und ist eingesteckt */
      { const k = (t - 15.8) / 1.0, a = new THREE.Vector3(RUNA.x, m.hoehe(RUNA.x, RUNA.y) + 1.35, RUNA.y), z = new THREE.Vector3(ort.x, m.hoehe(ort.x, ort.y) + 1.3, ort.y);
        brief.material.opacity = k > -0.3 && k < 1.6 ? Math.min(1, (k + 0.3) * 3, (1.6 - k) * 3) : 0; brief.position.copy(a.lerp(z, Math.max(0, Math.min(1, k)))); brief.position.y += Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * 0.12;
        if (t > 16.8 && t < 16.85) { T.glanz(brief.position.clone(), 0xfff1c4, 0.8); b.marke("auftrag"); } }
      /* aus dem Dorf (ab 22 s) */ if (t > 22 && i < weg.length) { const z = weg[i], dx = z.x - ort.x, dy = z.z - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 0.85 * dt; if (d <= w) { ort = { x: z.x, y: z.z }; i++; } else { ort.x += dx / d * w; ort.y += dy / d * w; held.blick(dx, dy); } held.setze("laufen"); }
      else if (t > 22) held.setze("ruhe"); }
    /* der Fuchs: wartet an der Linde, springt ab 19 s heran (Freude), folgt dann */
    const s = t < 19 ? { x: pet.x, y: pet.z, dx: VOR.x - pet.x, dy: VOR.y - pet.z, tat: "ruhe" } : petFolgen({ x: pet.x, y: pet.z }, { x: ort.x, y: ort.y }, dt);
    pet.x = s.x; pet.z = s.y; pet.npc.blick(s.dx, s.dy); pet.npc.spiele(t > 20.2 && t < 21.8 ? "freude" : s.tat); pet.npc.schritt(dt); pet.npc.gruppe.position.set(pet.x, m.hoehe(pet.x, pet.z), pet.z);
    b.stelle(held, ort.x, ort.y); b.blick = { x: ort.x, z: ort.y }; } });
function kamera(b: Buehne) { const V = VOR, R = RUNA, P = (x: number, y: number, z: number) => new THREE.Vector3(x, b.motor.hoehe(x, z) + y, z);
  const shots: KPunkt[][] = [
    [{ t: 0, pos: [V.x + 26, 18, V.y + 26], ziel: [V.x, 2, V.y], fov: 42 }, { t: 6, pos: [V.x + 16, 9, V.y + 15], ziel: [V.x, 1.5, V.y - 2], fov: 40 }],                          /* Morgengrauen, Weidenhain von oben */
    [{ t: 6, pos: [START.x + 3.2, 1.6, START.y + 6.5], ziel: [START.x, 1.3, START.y], fov: 36 }, { t: 11, pos: [V.x + 3.4, 1.5, V.y + 3.6], ziel: [V.x - 0.4, 1.3, V.y - 2], fov: 36 }],   /* er kommt hervor */
    [{ t: 11, pos: [R.x + 1.8, 1.5, R.y + 2.4], ziel: [TAFEL.x, 1.4, TAFEL.y], fov: 34 }, { t: 15, pos: [R.x + 1.5, 1.45, R.y + 2.0], ziel: [(R.x + V.x) / 2, 1.4, (R.y + V.y) / 2], fov: 32 }],   /* Runa an der Tafel */
    [{ t: 15, pos: [R.x + 0.85, 2.0, R.y - 1.35], ziel: [V.x, 1.45, V.y], fov: 34 }, { t: 19, pos: [R.x + 0.75, 1.95, R.y - 1.2], ziel: [V.x, 1.5, V.y], fov: 30 }],                    /* über Runas Schulter */
    [{ t: 19, pos: [V.x + 2.2, 0.5, V.y + 3.0], ziel: [FUCHS0.x - 2, 0.5, FUCHS0.y - 1], fov: 42 }, { t: 23, pos: [V.x + 1.8, 0.5, V.y + 2.8], ziel: [V.x + 0.4, 0.7, V.y + 0.6], fov: 40 }] ];   /* tief: der Fuchs springt heran */
  const kf = kamerafahrt(b, shots);
  return (t: number) => { if (t < 23) return kf(t); const H = b.blick, k = Math.min(1, (t - 23) / 13), s = k * k * (3 - 2 * k), e = weg.length ? weg[weg.length - 1] : { x: ZIEL.x, z: ZIEL.y }, dx = e.x - V.x, dz = e.z - V.y, d = Math.hypot(dx, dz) || 1;
    return { pos: P(H.x - dx / d * (4 + s * 4), 1.6 + s * 12, H.z - dz / d * (4 + s * 4)), ziel: P(H.x + dx / d * (6 + s * 20), 1.0, H.z + dz / d * (6 + s * 20)), fov: 40 + s * 4 }; }; }   /* hinter beiden aus dem Dorf, Kran in den Morgen */
void b;
