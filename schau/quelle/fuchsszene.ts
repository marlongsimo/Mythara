/* Szenen mit dem Gründer-Pet Splitterfuchs (Werbevideo B „Das Gründer-Pet“ und Trailer). Echtes Pet des Spiels (PetFigur, npc3d.ts; Modell pet.splitterfuchs_gruender
   mit den Bewegungen ruhe, gehen, laufen, freude), echte Welt (Weidenhain an der Linde mit dem Bindestein im Steinring, Kreuzwald). Filmisch: Abendlicht, geführte Kamera,
   Splitterleuchten (Teilchen in Splitter-Violett). Fünf Fassungen:
     erscheinen – der Fuchs erscheint aus einem Splitterleuchten neben dem Helden (Nahaufnahme)
     abend      – Fuchs und Held gehen im Abendlicht durch Weidenhain, Kamera tief neben dem Fuchs
     stein      – der Fuchs sitzt auf dem Bindestein, die Kamera kreist, Kristalle funkeln
     kampf      – der Fuchs folgt dem Helden in den Kampf und schaut zu, danach Freude
     schluss    – Held und Fuchs vor der Weite, oben und unten Platz für Text („Gründer-Begleiter – nur bis 31.12.“) */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { Teilchen, stimmung, kamerafahrt, kreis, type KPunkt } from "./film";
import { gegner, gegnerHoehe, splat, Balken } from "./kampf";
import { PetFigur } from "../../realtime/client/src/welt3d/npc3d";
import { STATIONEN } from "../../realtime/shared/handwerk";
import { petFolgen } from "../../realtime/shared/pets";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

export type FuchsArt = "erscheinen" | "abend" | "stein" | "kampf" | "schluss";
const VIOLETT = 0x9b5cff, ST = STATIONEN.bindestein, LINDE = { x: 6452.5, y: 6684.5 }, LICHTUNG = { x: 6550, y: 6584 };
const ORT: Record<FuchsArt, { x: number; y: number }> = { erscheinen: { x: ST.x + 2.6, y: ST.y + 2.2 }, abend: { x: 6444, y: 6701 }, stein: { x: ST.x + 0.9, y: ST.y + 0.7 }, kampf: { x: LICHTUNG.x - 1.3, y: LICHTUNG.y }, schluss: { x: 6760, y: 7060 } };   /* Schlussbild in der Steppe der Glutsande (Schirmakazien, weite Sicht) */
const DAUER: Record<FuchsArt, number> = { erscheinen: 12, abend: 18, stein: 14, kampf: 18, schluss: 12 };

export function fuchs(art: FuchsArt) {
  const O = ORT[art]; let bereit = false, held: Figur, pet: PetFigur, T: Teilchen, ort = { ...O }, weg: { x: number; z: number }[] = [], i = 0, steinH = 0, feind: Figur | null = null, fb: Balken | null = null, flp = 1, tH = 0, tot = false;
  const fuchsGruppe = () => pet.npc.gruppe;
  const S = seite({ x: O.x, z: O.y, gieren: 0.6, neigen: 0.3, abstand: 7, dauer: DAUER[art],
    async aufbauen(b) { const m = b.motor;
      held = b.held({ g: "mann", frisur: "offen", bart: "kurz", haar: "dunkelbraun", haut: "mittel" }, ["ruestung.brust.waldlaeufer.legendaer", "ruestung.beine.waldlaeufer.legendaer", "waffe.eidschwert.legendaer"], "schwert");
      pet = new PetFigur(m, "splitterfuchs", O.x, O.y); m.szene.add(pet.npc.gruppe); T = new Teilchen(b);
      if (art === "abend") { const w = m.weg(O.x, O.y, ST.x - 1.5, ST.y + 3.5); weg = w.length ? w : [{ x: ST.x - 1.5, z: ST.y + 3.5 }]; }   /* über den Dorfplatz am Feuer vorbei zum Steinring */
      if (art === "stein") steinH = 0;   /* der Fuchs sitzt vor dem Bindestein am Boden (oben auf dem schmalen Stein sähe es verloren aus) */
      if (art === "kampf") { feind = gegner(b, "bandit_dolch"); fb = new Balken(true); document.getElementById("buehne")!.appendChild(fb.el); }
      stimmung(b, "abend"); b.film = kamera(b); bereit = true; this.zuruecksetzen(b); },
    zuruecksetzen(b) { ort = { ...O }; i = 0; tot = false; flp = 1; tH = 1.6; T?.alleWeg();
      pet.x = art === "stein" ? O.x : art === "kampf" ? O.x - 2.2 : O.x - 1.2; pet.z = art === "stein" ? O.y : art === "kampf" ? O.y + 1.6 : O.y + 0.9; fuchsGruppe().scale.setScalar(art === "erscheinen" ? 0.001 : 1);
      held.setze("ruhe"); held.blick(art === "schluss" ? 0.7 : 1, art === "schluss" ? -0.7 : 0);
      if (feind) { feind.sichtbar(true); feind.setze("ruhe"); } b.blick = { x: O.x, z: O.y }; },
    schritt(b, dt, t) { if (!bereit) return; T.schritt(dt); const m = b.motor, g = fuchsGruppe();
      let fz = { x: ort.x - 1.0, z: ort.y + 0.8 }, freu = false;
      if (art === "erscheinen") { /* 2,4–4,2 s: Splitter strömen spiralförmig zusammen, Blitz, der Fuchs wächst aus dem Licht */
        const p = new THREE.Vector3(pet.x, m.hoehe(pet.x, pet.z) + 0.4, pet.z);
        if (t > 2.4 && t < 3.9 && Math.random() < dt * 40) { const w = t * 9, r = 1.1 * (3.9 - t) / 1.5 + 0.1; T.glanz(p.clone().add(new THREE.Vector3(Math.cos(w) * r, 0.2 + Math.random() * 0.6, Math.sin(w) * r)), VIOLETT, 0.35); }
        if (t > 3.85 && t < 3.95) { T.funken(p, 30); for (let n = 0; n < 3; n++) T.glanz(p, 0xd9c2ff, 2.2); b.marke("erscheint"); }
        const k = Math.max(0, Math.min(1, (t - 3.9) / 0.45)); g.scale.setScalar(Math.max(0.001, k * (1 + 0.15 * Math.sin(k * Math.PI))));
        fz = { x: pet.x, z: pet.z }; freu = t > 4.6 && t < 7; if (t > 7.5) held.blick(pet.x - ort.x, pet.z - ort.y); }
      if (art === "abend" && b.laeuft && t > 0.8 && i < weg.length) { const z = weg[i], dx = z.x - ort.x, dy = z.z - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 0.85 * dt;
        if (d <= w) { ort = { x: z.x, y: z.z }; i++; } else { ort.x += dx / d * w; ort.y += dy / d * w; held.blick(dx, dy); } held.setze("laufen"); } else if (art === "abend") held.setze("ruhe");
      if (art === "stein") { fz = { x: O.x, z: O.y }; held.sichtbar(false);
        if (Math.random() < dt * 9) T.glanz(new THREE.Vector3(ST.x + (Math.random() - 0.5) * 1.4, m.hoehe(ST.x, ST.y) + 0.2 + Math.random() * 1.3, ST.y + (Math.random() - 0.5) * 1.4), Math.random() < 0.5 ? VIOLETT : 0xbfe9ff, 0.3); }
      if (art === "kampf" && feind) { const F = { x: LICHTUNG.x, y: LICHTUNG.y }; b.stelle(feind, F.x, F.y); feind.blick(ort.x - F.x, ort.y - F.y); fz = { x: O.x - 2.2, z: O.y + 1.6 };
        if (b.laeuft && !tot && t >= tH) { tH = t + 1.5; held.blick(F.x - ort.x, F.y - ort.y); held.angriff(); const n = [5, 0, 7, 9][Math.min(3, Math.floor((t - 1.6) / 1.5))];
          b.spaeter(() => { if (tot) return; splat(b, "f", () => ({ x: F.x, z: F.y, h: gegnerHoehe("bandit_dolch") }), n); flp = Math.max(0, flp - n / 21); if (n) T.funken(new THREE.Vector3((F.x + ort.x) / 2, m.hoehe(F.x, F.y) + 1.2, (F.y + ort.y) / 2), 14);
            if (flp <= 0) { tot = true; feind!.sterben(); b.marke("faellt"); b.spaeter(() => feind!.sichtbar(false), 2.2); } }, 0.35);
          if (Math.random() < 0.6) b.spaeter(() => { if (!tot) feind!.angriff(); }, 0.8); }
        fb!.zeigen(b, F.x, F.y, gegnerHoehe("bandit_dolch"), flp, !tot && t > 1);
        if (tot) { fz = { x: ort.x - 0.9, z: ort.y + 0.6 }; freu = t > 11 && t < 13.2; } else pet.npc.blick(F.x - pet.x, F.y - pet.z); }
      if (art === "schluss") { fz = { x: ort.x - 0.75, z: ort.y - 0.75 }; held.blick(0.7, -0.7); }
      /* Fuchs: folgt wie im Spiel (petFolgen), auf dem Stein sitzt er oben; Freude als eigene Bewegung */
      if (art === "stein") { pet.npc.blick(O.x - ST.x + Math.sin(t * 0.5) * 0.4, O.y - ST.y); pet.npc.spiele(t > 6 && t < 8.5 ? "freude" : "ruhe"); pet.npc.schritt(dt); g.position.set(O.x, m.hoehe(O.x, O.y), O.y); }
      else { const s = petFolgen({ x: pet.x, y: pet.z }, { x: fz.x, y: fz.z }, dt); if (art !== "erscheinen") { pet.x = s.x; pet.z = s.y; } if (!(art === "kampf" && !tot)) pet.npc.blick(art === "schluss" ? 0.7 : s.dx, art === "schluss" ? -0.7 : s.dy);
        pet.npc.spiele(freu ? "freude" : art === "erscheinen" ? "ruhe" : s.tat); pet.npc.schritt(dt); g.position.set(pet.x, m.hoehe(pet.x, pet.z), pet.z); }
      b.stelle(held, ort.x, ort.y); b.blick = { x: (ort.x + pet.x) / 2, z: (ort.y + pet.z) / 2 }; } });
  /* Kameras je Fassung */
  function kamera(b: Buehne) { const P = (x: number, y: number, z: number) => new THREE.Vector3(x, b.motor.hoehe(x, z) + y, z);
    if (art === "erscheinen") { const F = { x: O.x - 1.2, y: O.y + 0.9 };
      return kamerafahrt(b, [[{ t: 0, pos: [O.x + 3.8, 1.7, O.y - 4.2], ziel: [O.x - 0.5, 1.1, O.y + 0.4], fov: 38 }, { t: 2.3, pos: [O.x + 2.8, 1.3, O.y - 3.2], ziel: [O.x - 0.6, 1.0, O.y + 0.5], fov: 36 }]   /* von der Wiese östlich des Steinrings (dort steht kein Haus) */,
        [{ t: 2.3, pos: [F.x + 1.7, 0.45, F.y + 1.6], ziel: [F.x, 0.45, F.y], fov: 32 }, { t: 6.5, pos: [F.x + 1.2, 0.38, F.y + 1.2], ziel: [F.x, 0.4, F.y], fov: 28 }],
        [{ t: 6.5, pos: [F.x + 0.4, 0.5, F.y + 2.4], ziel: [F.x + 0.6, 0.9, F.y - 0.2], fov: 34 }, { t: 12, pos: [F.x + 1.4, 1.2, F.y + 3.8], ziel: [F.x + 0.6, 1.1, F.y - 0.2], fov: 36 }]]); }
    if (art === "abend") return (t: number) => { const f = new THREE.Vector3(pet.x, 0, pet.z), h = new THREE.Vector3(ort.x, 0, ort.y), r = h.clone().sub(f); const d = r.length() || 1; r.divideScalar(d);
      const quer = new THREE.Vector3(-r.z, 0, r.x), k = Math.min(1, t / 18); const pos = f.clone().addScaledVector(quer, 1.4 + 0.4 * k).addScaledVector(r, -1.3 + 0.5 * k);
      return { pos: P(pos.x, 0.45 + 0.15 * k, pos.z), ziel: P(f.x + r.x * 2.2, 0.7 + 0.3 * k, f.z + r.z * 2.2), fov: 44 }; };   /* tief neben und etwas hinter dem Fuchs, Held vorn im Bild */
    if (art === "stein") { const k = kreis(0, 14, (O.x + ST.x) / 2, (O.y + ST.y) / 2, 0.2, 2.2, 3.0, 0.75, 0.55, 36, 10); return kamerafahrt(b, [k]); }   /* um Fuchs und Bindestein, Kamera in Augenhöhe des Fuchses */
    if (art === "kampf") { const F = LICHTUNG, f0 = { x: O.x - 2.2, y: O.y + 1.6 }, mitte = { x: (O.x + F.x) / 2, y: O.y };
      const k1 = kamerafahrt(b, [[{ t: 0, pos: [f0.x - 2.6, 1.0, f0.y + 2.2], ziel: [mitte.x, 0.9, mitte.y], fov: 40 }, { t: 6, pos: [f0.x - 2.0, 0.8, f0.y + 1.8], ziel: [mitte.x, 0.9, mitte.y], fov: 38 }],   /* hinter dem Fuchs auf den Kampf */
        kreis(6, 10.5, mitte.x, mitte.y + 0.6, 1.4, 2.6, 4.6, 1.5, 0.8, 40, 6)]);
      return (t: number) => { if (t < 10.5) return k1(t); const M = b.blick, k = Math.min(1, (t - 10.5) / 7.5);    /* Freude: beide im Bild, tief von der Seite */
        return { pos: P(M.x + 0.8 - k * 0.6, 0.9 + k * 0.3, M.z + 3.4 - k * 0.5), ziel: P(M.x, 0.6, M.z), fov: 40 }; }; }
    /* schluss: hinter Held und Fuchs, tief, viel Himmel (oben Platz für Text), langsam höher */
    return kamerafahrt(b, [[{ t: 0, pos: [O.x - 3.2, 0.9, O.y + 4.4], ziel: [O.x + 6, 2.2, O.y - 6], fov: 38 }, { t: 12, pos: [O.x - 4.2, 1.6, O.y + 5.2], ziel: [O.x + 7, 2.0, O.y - 7], fov: 40 }]]);   /* hinter beiden, Blick nach Nordosten über die Steppe */
  }
  return S;
}
