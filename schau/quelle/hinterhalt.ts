/* Filmsequenz „Der Hinterhalt“ (Werbevideo / Trailer, Nutzer 3.12.): Held und Splitterfuchs auf dem Weg durch den Kreuzwald im Abendlicht, der Fuchs bleibt stehen
   und lauscht, drei Banditen brechen aus dem Waldrand, Kampf mit Zeitlupe und Funken bei den tödlichen Hieben, der letzte fällt, Beute glitzert, der Fuchs freut sich,
   kurze Ruhe. Echte Modelle und Bewegungen (Held3D, Banditen, PetFigur), Beute mit dem Modell des Spiels. Ohne Einblendungen (?ui=1 zeigt sie). Shots mit ?shot=… */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { gegner, gegnerHoehe, splat } from "./kampf";
import { Teilchen, stimmung, kamerafahrt, kreis, ohneEinblendungen, type KPunkt } from "./film";
import { PetFigur } from "../../realtime/client/src/welt3d/npc3d";
import { gltfLader } from "../../realtime/client/src/welt3d/gltf";
import { GEGENSTAENDE } from "../../realtime/shared/gegenstaende";
import { petFolgen } from "../../realtime/shared/pets";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

ohneEinblendungen();
const L = { x: 6550, y: 6584 }, W0 = { x: L.x - 11, y: L.y + 0.6 }, HS = { x: L.x - 1.3, y: L.y }, F0 = { x: HS.x - 2.0, y: HS.y + 1.3 }, DAUER = 33;
interface B { f: Figur; typ: string; start: { x: number; y: number }; platz: { x: number; y: number }; ort: { x: number; y: number }; treffer: number[]; i: number; lp: number; phase: "versteckt" | "anlauf" | "kampf" | "tot"; naechster: number; beute: string }
let bereit = false, held: Figur, pet: PetFigur, T: Teilchen, ort = { ...W0 }, banditen: B[] = [], tH = 0, angriff = false, beuten: THREE.Group[] = [], lauscht = false;
const DUMMY: number[][] = [[0, 0, 0.4, 10]];
const b = seite({ x: L.x, z: L.y, gieren: 1.6, neigen: 0.3, abstand: 8, dauer: DAUER,
  shots: {
    anmarsch: { ab: 0, dauer: 6, kamera: DUMMY, inhalt: "tief neben Fuchs und Held auf dem Weg durch den Kreuzwald" },
    lauschen: { ab: 6, dauer: 3, kamera: DUMMY, inhalt: "nah: der Fuchs bleibt stehen und lauscht" },
    ansturm: { ab: 9, dauer: 2.2, kamera: DUMMY, inhalt: "drei Banditen brechen aus dem Waldrand" },
    erster: { ab: 11.2, dauer: 3.4, kamera: DUMMY, inhalt: "Kreisfahrt: der erste fällt in Zeitlupe" },
    zuschauer: { ab: 13.6, dauer: 3.4, kamera: DUMMY, inhalt: "über den Fuchs hinweg auf den Kampf" },
    letzter: { ab: 17, dauer: 4.5, kamera: DUMMY, inhalt: "tief: der letzte Hieb in Zeitlupe, Funken" },
    ruhe: { ab: 21.5, dauer: 11.5, kamera: DUMMY, inhalt: "Beute glitzert, der Fuchs freut sich, Kran über die Lichtung" } },
  async aufbauen(b) { const m = b.motor; T = new Teilchen(b);
    held = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, ["kopf.helm.plattenpanzer", "ruestung.brust.plattenpanzer", "ruestung.beine.plattenpanzer", "waffe.eidschwert.episch", "schild.sternen"], "schwert");
    pet = new PetFigur(m, "splitterfuchs", W0.x - 1.5, W0.y + 1); m.szene.add(pet.npc.gruppe);
    const neu = (typ: string, dx: number, dy: number, px: number, py: number, treffer: number[], beute: string): B => ({ f: gegner(b, typ), typ, start: { x: L.x + dx, y: L.y + dy }, platz: { x: HS.x + px, y: HS.y + py }, ort: { x: 0, y: 0 }, treffer, i: 0, lp: 1, phase: "versteckt", naechster: 0, beute });
    banditen = [neu("bandit_dolch", 7, -3, 1.3, -0.8, [6, 9], "splitter"), neu("bandit_schlaeger", 7.5, 0.5, 1.45, 0.1, [7, 8], "splitter"), neu("bandit_dolch", 7, 3.5, 1.2, 0.95, [5, 6, 11], "kleiner_heiltrank")];
    stimmung(b, "abend"); b.film = kamera(b); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { b.zeitlupe = 1; ort = { ...W0 }; tH = 0; angriff = false; lauscht = false; T?.alleWeg(); for (const g of beuten) b.motor.szene.remove(g); beuten = []; pet.x = W0.x - 1.5; pet.z = W0.y + 1;
    for (const x of banditen) { x.ort = { ...x.start }; x.i = 0; x.lp = 1; x.phase = "versteckt"; x.f.sichtbar(false); x.f.setze("ruhe"); } held.setze("ruhe"); },
  schritt(b, dt, t) { if (!bereit) return; const m = b.motor; T.schritt(dt);
    if (b.laeuft) {
      /* Weg auf die Lichtung (0–6,2 s) */ { const dx = HS.x - ort.x, dy = HS.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 0.8 * dt; if (d > 0.03 && t < 7) { held.blick(dx, dy); held.setze("laufen"); if (d <= w) ort = { ...HS }; else { ort.x += dx / d * w; ort.y += dy / d * w; } } else if (!angriff) held.setze("ruhe"); }
      if (t > 6.6 && t < 11) held.blick(1, 0.15);
      /* Banditen brechen hervor (9 s) */ for (const x of banditen) {
        if (x.phase === "versteckt" && t >= 9) { x.phase = "anlauf"; x.f.sichtbar(true); T.staub(x.ort.x, x.ort.y, 6, 0.9); for (let n = 0; n < 4; n++) T.glanz(new THREE.Vector3(x.ort.x, m.hoehe(x.ort.x, x.ort.y) + 1.2, x.ort.y), 0x6b8f3a, 0.8); if (x === banditen[0]) b.marke("ansturm"); }
        if (x.phase === "anlauf") { const dx = x.platz.x - x.ort.x, dy = x.platz.y - x.ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 2.0 * dt; x.f.blick(dx, dy); x.f.setze("rennen"); if (Math.random() < dt * 8) T.staub(x.ort.x, x.ort.y, 2, 0.5);
          if (d <= w) { x.ort = { ...x.platz }; x.phase = "kampf"; x.naechster = t + 0.5 + Math.random(); x.f.setze("ruhe"); } else { x.ort.x += dx / d * w; x.ort.y += dy / d * w; } }
        if (x.phase === "kampf") { x.f.blick(ort.x - x.ort.x, ort.y - x.ort.y); if (t >= x.naechster) { x.naechster = t + 2.0; x.f.angriff(); b.spaeter(() => { if (x.phase === "kampf") splat(b, "held", () => ({ x: ort.x, z: ort.y, h: 2 }), Math.random() < 0.5 ? 0 : 2); }, 0.45); } } }
      /* Held: ein Ziel nach dem anderen, 1,5 s je Hieb (Eidschwert 3 Ticks) */
      const z = banditen.find((x) => x.phase === "kampf");
      if (z && t >= Math.max(tH, 11.3)) { tH = t + 1.5; angriff = true; held.blick(z.ort.x - ort.x, z.ort.y - ort.y); held.angriff(); b.spaeter(() => (angriff = false), 0.8);
        const n = z.treffer[z.i++], tod = z.i >= z.treffer.length;
        if (tod && z !== banditen[1]) { b.spaeter(() => (b.zeitlupe = 0.2), 0.22); b.spaeter(() => (b.zeitlupe = 1), 0.62); }   /* Zeitlupe beim ersten und beim letzten tödlichen Hieb */
        b.spaeter(() => { if (z.phase !== "kampf") return; splat(b, "b" + banditen.indexOf(z), () => ({ x: z.ort.x, z: z.ort.y, h: gegnerHoehe(z.typ) }), n);
          const p = new THREE.Vector3((z.ort.x + ort.x) / 2, m.hoehe(z.ort.x, z.ort.y) + 1.25, (z.ort.y + ort.y) / 2); T.funken(p, tod ? 42 : 16);
          if (!tod) { if (Math.random() < 0.7) z.f.bewegungEinmal?.("treffer"); return; }
          z.phase = "tot"; b.marke("faellt"); T.staub(z.ort.x, z.ort.y, 10, 1.2); const ms = z.f.sterben();
          b.spaeter(() => { z.f.sichtbar(false); const g = new THREE.Group(); g.position.set(z.ort.x, m.hoehe(z.ort.x, z.ort.y), z.ort.y); m.szene.add(g); beuten.push(g); T.glanz(g.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xffe9a8, 1.3);
            const G = GEGENSTAENDE[z.beute]; if (G && G.modell3d) gltfLader().loadAsync("../" + G.modell3d).then((q) => { const c = q.scene.clone(true), bx = new THREE.Box3().setFromObject(c), gr = Math.max(0.001, bx.max.x - bx.min.x, bx.max.y - bx.min.y, bx.max.z - bx.min.z); c.scale.setScalar(0.6 / gr); g.add(c); }).catch(() => {}); }, (ms || 1200) / 1000 + 0.5); }, 0.35); }
      for (const g of beuten) { g.rotation.y = b.echt * 0.6; if (Math.random() < dt * 2.5) T.glanz(g.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.2 + Math.random() * 0.4, (Math.random() - 0.5) * 0.4)), 0xfff1c4, 0.3); } }
    /* Fuchs: folgt, bleibt bei 6,2 s stehen und lauscht (Blick zum Waldrand), schaut dem Kampf zu, freut sich am Ende und läuft zum Helden */
    const g = pet.npc.gruppe, alleTot = banditen.every((x) => x.phase === "tot");
    if (t >= 6.2 && !alleTot) { if (!lauscht) { lauscht = true; b.marke("lauscht"); } const d = Math.hypot(F0.x - pet.x, F0.y - pet.z), w = 2.5 * dt; if (d > 0.05) { pet.x += (F0.x - pet.x) / d * Math.min(d, w); pet.z += (F0.y - pet.z) / d * Math.min(d, w); pet.npc.spiele("gehen"); } else pet.npc.spiele("ruhe");
      pet.npc.blick(t < 11 ? 1 : (banditen.find((x) => x.phase !== "tot")?.ort.x ?? L.x) - pet.x, t < 11 ? -0.1 : (banditen.find((x) => x.phase !== "tot")?.ort.y ?? L.y) - pet.z); }
    else { const s = petFolgen({ x: pet.x, y: pet.z }, alleTot ? { x: ort.x - 0.6, y: ort.y + 0.9 } : { x: ort.x, y: ort.y }, dt); pet.x = s.x; pet.z = s.y; pet.npc.blick(s.dx, s.dy); pet.npc.spiele(alleTot && t > 22.3 && t < 24.6 ? "freude" : s.tat); }
    pet.npc.schritt(dt); g.position.set(pet.x, m.hoehe(pet.x, pet.z), pet.z);
    b.stelle(held, ort.x, ort.y); for (const x of banditen) b.stelle(x.f, x.ort.x, x.ort.y); b.blick = { x: (ort.x + L.x) / 2, z: L.y }; } });
function kamera(b: Buehne) { const H = HS, P = (x: number, y: number, z: number) => new THREE.Vector3(x, b.motor.hoehe(x, z) + y, z);
  const shots: KPunkt[][] = [
    [{ t: 6, pos: [F0.x + 1.0, 0.4, F0.y + 1.0], ziel: [F0.x, 0.5, F0.y], fov: 30 }, { t: 9, pos: [F0.x + 0.75, 0.38, F0.y + 0.85], ziel: [F0.x + 0.1, 0.55, F0.y], fov: 26 }],     /* nah: der Fuchs lauscht */
    [{ t: 9, pos: [H.x - 1.6, 0.5, H.y + 0.4], ziel: [L.x + 6, 1.2, L.y], fov: 56 }, { t: 11.2, pos: [H.x - 1.2, 0.45, H.y + 0.3], ziel: [L.x + 3, 1.1, L.y], fov: 58 }],          /* tief hinter dem Helden: Ansturm */
    kreis(11.2, 13.6, H.x + 0.6, H.y - 0.4, 0.6, 1.7, 3.4, 1.2, 1.1, 34, 6),                                                                                              /* Kreisfahrt, der erste fällt */
    [{ t: 13.6, pos: [F0.x - 1.4, 0.55, F0.y + 1.3], ziel: [H.x + 0.8, 1.0, H.y], fov: 38 }, { t: 17, pos: [F0.x - 1.1, 0.5, F0.y + 1.0], ziel: [H.x + 0.8, 1.0, H.y + 0.2], fov: 36 }],   /* über den Fuchs hinweg */
    kreis(17, 21.5, H.x + 0.7, H.y + 0.5, 2.6, 3.5, 3.6, 0.9, 1.1, 34, 6),                                                                                                /* tief, der letzte fällt */
    [{ t: 21.5, pos: [H.x + 1.6, 0.45, H.y + 2.6], ziel: [H.x - 0.3, 0.5, H.y + 0.6], fov: 34 }, { t: 25, pos: [H.x + 1.2, 0.6, H.y + 2.9], ziel: [H.x - 0.3, 0.6, H.y + 0.6], fov: 34 },
      { t: 29, pos: [H.x - 3, 4, H.y + 6], ziel: [H.x + 1, 0.8, H.y], fov: 40 }, { t: DAUER, pos: [H.x - 6, 8.5, H.y + 9], ziel: [H.x + 1.5, 0.8, H.y], fov: 42 }] ];          /* Freude, dann Kran */
  const kf = kamerafahrt(b, shots);
  return (t: number) => { if (t >= 6) return kf(t);   /* Anmarsch: tief neben dem Fuchs, der Held vorn */
    const f = new THREE.Vector3(pet.x, 0, pet.z), r = new THREE.Vector3(1, 0, -0.06).normalize(); return { pos: P(f.x + 0.6, 0.45, f.z + 1.6), ziel: P(f.x + r.x * 3, 0.9, f.z + r.z * 3), fov: 42 }; }; }
void b;
